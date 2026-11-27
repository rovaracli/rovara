// The stage CLI of Cloud's release pipeline (#381; infra/lib/cloud-release-pipeline.ts):
//   node ops/pipeline/stage.ts <beta|production> <preflight|web-app|proof|summary|last-good|rollback-plan> [flags]
// Run by a CodeBuild action in the Cloud repo checkout, at the trunk commit beta's preflight pinned (the pipeline tree; the tag being released is the candidate, built in
// a worktree of its own). Node runs this file directly: erasable TypeScript, node: imports only.
// It releases Cloud's web and app stacks from the tag the run was started from, and reads nothing of Rovara Code's: Code and the model gateway have their own release.
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { dirname } from "node:path";
import { loadConfig, loadGatePolicy } from "./config.ts";
import type { PipelineConfig } from "./config.ts";
import { createRealPorts } from "./ports.ts";
import { codeUrlFor, contextArgs, loadSwitches, rowFor, SWITCHES_ENVIRONMENTS } from "./switches.ts";
import type { SwitchesFile } from "./switches.ts";
import { EXIT, StageError } from "./types.ts";
import type { Gate, PipelineEnv, Ports, StepName } from "./types.ts";
import { accountSource } from "./lib/account.ts";
import { errorText } from "./lib/context.ts";
import type { Inputs, StepContext } from "./lib/context.ts";
import { discoverGates } from "./lib/gates.ts";
import { readLastGood, renderLastGood } from "./lib/lastgood.ts";
import { planRollback } from "./lib/rollbackplan.ts";
import { parseManifest } from "./lib/manifest.ts";
import { runStep } from "./lib/run.ts";
import type { StepFunction } from "./lib/run.ts";
import { buildSummary, renderSummary } from "./lib/summary.ts";
import { preflight } from "./steps/preflight.ts";
import { proofStep } from "./steps/proof.ts";
import { webAppStep } from "./steps/web-app.ts";

const RUN_STEPS: Record<StepName, StepFunction> = { preflight, "web-app": webAppStep, proof: proofStep };
const READ_ONLY_STEPS = ["summary", "last-good", "rollback-plan"] as const;
type ReadOnlyStep = (typeof READ_ONLY_STEPS)[number];

/**
 * Inputs this pipeline refuses outright: the Code facts, gateway image, ref and production switch that Code's single release pipeline used to hand the Cloud steps. Nothing
 * sets them now; one that is set anyway (a hand-edited action, a leftover variable, an old pipeline still calling this CLI) stops the stage before anything is read, rather than
 * being silently ignored.
 */
export const REFUSED_INPUTS: readonly string[] = [
  "CODE_CTX", "CODE_RELEASE", "CODE_SHA", "CODE_LIVE_SHA", "CODE_LIVE_FACTS", "CODE_ROLLBACK_TARGET", "PIPELINE_SUPERSEDES", "GATEWAY_DIGEST", "CLOUD_PROD", "CLOUD_REF",
  "ROVARA_CODE_REPO", "ROVARA_PIPELINE_PROFILE", "PIPELINE_SOURCE",
];

export const USAGE = `usage: node ops/pipeline/stage.ts <${SWITCHES_ENVIRONMENTS.join("|")}> <${[...Object.keys(RUN_STEPS), ...READ_ONLY_STEPS].join("|")}> [flags]
flags (env var): --exec-id (EXEC_ID) --manifest (PIPELINE_MANIFEST) --out (PIPELINE_OUT, default out) --cloud-source-commit (CLOUD_SOURCE_COMMIT: the commit the run was started from)
  --adopt (PIPELINE_ADOPT=1, or PIPELINE_MODE=adopt: the check-only run; PIPELINE_MODE=release is the default; PIPELINE_MODE=rollback declares a rollback) --dry-run (PIPELINE_DRY_RUN=1)
  --expected-account (ROVARA_EXPECTED_DEPLOY_ACCOUNT, required: the account this stage deploys into, through its CDK bootstrap roles; from a pipeline variable, never git)
  rollback-plan only: --target last-good|previous (default last-good)
other env: AWS_REGION (required), PIPELINE_WORK
`;

const VALUE_FLAGS = ["exec-id", "manifest", "out", "cloud-source-commit", "expected-account", "target"];
const BOOLEAN_FLAGS = ["adopt", "dry-run", "help"];

export interface Parsed { env: PipelineEnv; step: StepName | ReadOnlyStep; flags: Record<string, string | true> }

export function parseArgs(argv: readonly string[]): Parsed {
  const flags: Record<string, string | true> = {};
  const positional: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (!arg.startsWith("--")) { positional.push(arg); continue; }
    const name = arg.slice(2);
    if (BOOLEAN_FLAGS.includes(name)) flags[name] = true;
    else if (VALUE_FLAGS.includes(name)) {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) throw new StageError("USAGE", `--${name} needs a value`);
      flags[name] = value;
      i += 1;
    } else throw new StageError("USAGE", `unknown flag --${name}`);
  }
  if (flags.help === true) throw new StageError("USAGE", "help");
  const [env, step, extra] = positional;
  if (extra !== undefined || env === undefined || step === undefined) throw new StageError("USAGE", "give an environment and a step");
  if (!(SWITCHES_ENVIRONMENTS as readonly string[]).includes(env)) throw new StageError("USAGE", `unknown environment ${env}`);
  if (!(step in RUN_STEPS) && !(READ_ONLY_STEPS as readonly string[]).includes(step)) throw new StageError("USAGE", `unknown step ${step}`);
  return { env: env as PipelineEnv, step: step as StepName | ReadOnlyStep, flags };
}

export function buildInputs(flags: Record<string, string | true>, env: Record<string, string | undefined>): Inputs {
  const given = REFUSED_INPUTS.filter((name) => env[name] !== undefined && env[name] !== "");
  if (given.length > 0) throw new StageError("REFUSED", `this pipeline reads nothing of Code's and releases only the tag the run was started from, but ${given.join(", ")} ${given.length === 1 ? "is" : "are"} set`);
  const pick = (flag: string, name: string): string | null => {
    const v = flags[flag] !== undefined && flags[flag] !== true ? flags[flag] : env[name];
    return v === undefined || v === "" ? null : v;
  };
  const execId = pick("exec-id", "EXEC_ID");
  if (execId === null) throw new StageError("USAGE", "EXEC_ID is not set (the pipeline execution id; locally pass --exec-id local-<something>)");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u.test(execId) && !/^local-[a-z0-9-]{1,32}$/u.test(execId)) throw new StageError("USAGE", "EXEC_ID is not a pipeline execution id");
  // The run's mode: PIPELINE_MODE=release|adopt|rollback. PIPELINE_ADOPT=1 and --adopt stay; a contradiction between them is refused.
  const mode = env.PIPELINE_MODE === undefined || env.PIPELINE_MODE === "" ? null : env.PIPELINE_MODE;
  if (mode !== null && mode !== "release" && mode !== "adopt" && mode !== "rollback") throw new StageError("USAGE", "PIPELINE_MODE must be release, adopt or rollback");
  const adoptRequested = flags.adopt === true || env.PIPELINE_ADOPT === "1";
  if ((mode === "release" || mode === "rollback") && adoptRequested) throw new StageError("USAGE", `PIPELINE_MODE=${mode} contradicts --adopt / PIPELINE_ADOPT=1`);
  const expectedAccount = pick("expected-account", "ROVARA_EXPECTED_DEPLOY_ACCOUNT");
  if (expectedAccount !== null && !/^[0-9]{12}$/u.test(expectedAccount)) throw new StageError("USAGE", "ROVARA_EXPECTED_DEPLOY_ACCOUNT must be a 12-digit account id");
  return {
    execId,
    cloudSourceCommit: pick("cloud-source-commit", "CLOUD_SOURCE_COMMIT"),
    declaredRollback: mode === "rollback",
    adopt: mode === "adopt" || adoptRequested,
    target: typeof flags.target === "string" ? flags.target : null,
    expectedAccount,
    dryRun: flags["dry-run"] === true || env.PIPELINE_DRY_RUN === "1",
    region: env.AWS_REGION ?? null,
    manifestPath: pick("manifest", "PIPELINE_MANIFEST"),
    outDir: pick("out", "PIPELINE_OUT") ?? "out",
    workDir: env.PIPELINE_WORK !== undefined && env.PIPELINE_WORK !== "" ? env.PIPELINE_WORK : `${tmpdir()}/rovara-pipeline-${execId.slice(0, 8)}`,
  };
}

export interface Deps {
  config?: PipelineConfig;
  switchesFile?: SwitchesFile;
  gates?: readonly Gate[];
  requiredGates?: Record<string, string[]>;
  makePorts?: (args: { env: PipelineEnv; region: string; exec8: string; deployAccount: string }) => Ports;
  out?: (line: string) => void;
}

/** The testable entry: returns the exit code, never calls process.exit. */
export async function main(argv: readonly string[], envVars: Record<string, string | undefined>, deps: Deps = {}): Promise<number> {
  const out = deps.out ?? ((line: string) => { process.stdout.write(`${line}\n`); });
  let where = "stage";
  try {
    const parsed = parseArgs(argv);
    where = `${parsed.env} ${parsed.step}`;
    const inputs = buildInputs(parsed.flags, envVars);
    const config = deps.config ?? loadConfig();
    const switchesFile = deps.switchesFile ?? loadSwitches();
    const row = rowFor(parsed.env, switchesFile);
    if (inputs.region === null) throw new StageError("REFUSED", "AWS_REGION is not set");
    if (inputs.region !== row.region) throw new StageError("REFUSED", `AWS_REGION is ${inputs.region}; ${parsed.env} is ${row.region} (switches.json)`);
    if (inputs.expectedAccount === null) throw new StageError("REFUSED", "ROVARA_EXPECTED_DEPLOY_ACCOUNT is not set: the stage must be told, from outside git, which account it deploys into");
    const exec8 = inputs.execId.slice(0, 8);
    const ports = (deps.makePorts ?? ((a) => createRealPorts({ ...a, config, cwd: process.cwd() })))({ env: parsed.env, region: inputs.region, exec8, deployAccount: inputs.expectedAccount });
    if (inputs.execId.startsWith("local-")) out("warning: a local execution id; change sets are named after it");
    const here = dirname(fileURLToPath(import.meta.url));
    const gates = deps.gates ?? await discoverGates(ports, `${here}/gates`);
    const requiredGates = deps.requiredGates ?? loadGatePolicy().required;
    const ctx: StepContext = {
      env: parsed.env, step: (parsed.step in RUN_STEPS ? parsed.step : "preflight") as StepName, config, row,
      contextFor: () => contextArgs(parsed.env, switchesFile, accountSource(ctx)), codeUrl: codeUrlFor(parsed.env, switchesFile), account: null,
      inputs, ports, gates, requiredGates, pipelineDir: process.cwd(), log: out,
    };
    if ((READ_ONLY_STEPS as readonly string[]).includes(parsed.step)) return await readOnly(parsed.step as ReadOnlyStep, ctx, out);
    await runStep(ctx, RUN_STEPS[parsed.step as StepName]);
    return EXIT.OK;
  } catch (error) {
    if (error instanceof StageError) {
      if (error.exitName === "USAGE") out(error.message === "help" ? USAGE : `${error.message}\n${USAGE}`);
      else out(`STAGE-FAILED ${where} ${error.exitName}: ${error.message}`);
      return error.message === "help" ? EXIT.OK : EXIT[error.exitName];
    }
    out(`STAGE-FAILED ${where} FAILED: ${errorText(error)}`);
    return EXIT.FAILED;
  }
}

async function readOnly(step: ReadOnlyStep, ctx: StepContext, out: (line: string) => void): Promise<number> {
  const { ports, config, env, inputs } = ctx;
  if (step === "last-good") {
    out(renderLastGood(await readLastGood(ports, config, env)).trimEnd());
    return EXIT.OK;
  }
  if (step === "rollback-plan") {
    const target = inputs.target ?? "last-good";
    if (target !== "last-good" && target !== "previous") throw new StageError("USAGE", "--target must be last-good or previous");
    for (const line of await planRollback({ ports, config, env, which: target, pipelineDir: ctx.pipelineDir })) out(line);
    return EXIT.OK;
  }
  if (inputs.manifestPath === null) throw new StageError("REFUSED", "summary needs --manifest");
  const manifest = parseManifest(ports.fs.readText(inputs.manifestPath));
  const stage = manifest.stages[env];
  if (stage === undefined) throw new StageError("REFUSED", `the manifest has no ${env} stage`);
  out(renderSummary(buildSummary(manifest, env, stage)).trimEnd());
  return EXIT.OK;
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = await main(process.argv.slice(2), process.env);
}
