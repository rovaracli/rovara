// The stage CLI of Cloud's release pipeline (#381), step by step on fakes: it releases Cloud's web and app stacks from the run's own tag, beta then production, reads
// nothing of Code's, keeps its records under /rovara-cloud/<env>/cloud-release/, and fails closed at every step.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadGatePolicy } from "../../ops/pipeline/config.ts";
import { gate as integrity } from "../../ops/pipeline/gates/change-set-integrity.gate.ts";
import { buildLastGood, parseLastGood } from "../../ops/pipeline/lib/lastgood.ts";
import { parseManifest } from "../../ops/pipeline/lib/manifest.ts";
import { resolvePushedTag } from "../../ops/pipeline/lib/refs.ts";
import { runStep } from "../../ops/pipeline/lib/run.ts";
import type { StepFunction } from "../../ops/pipeline/lib/run.ts";
import { buildSummary, renderExports, renderSummary } from "../../ops/pipeline/lib/summary.ts";
import { REFUSED_INPUTS, buildInputs, main, parseArgs } from "../../ops/pipeline/stage.ts";
import { preflight } from "../../ops/pipeline/steps/preflight.ts";
import { proofStep } from "../../ops/pipeline/steps/proof.ts";
import { webAppStep } from "../../ops/pipeline/steps/web-app.ts";
import type { Gate, Manifest, PipelineEnv, StepName } from "../../ops/pipeline/types.ts";
import type { Inputs } from "../../ops/pipeline/lib/context.ts";
import { CDK_METADATA, EXEC8, EXEC_ID, FAKE_ACCOUNT, MODIFY_FUNCTION, OTHER_ACCOUNT, config, fakeSwitches, liveStack, makeCtx, makePorts, newState, row, seedLastGood, sha, stackFor } from "./pipeline-stage-fakes.ts";
import type { FakeState } from "./pipeline-stage-fakes.ts";

const NAME = `rovara-pipeline-${EXEC8}`;
const LAST_GOOD = (env: PipelineEnv): string => `/rovara-cloud/${env}/cloud-release/last-good`;
const STEPS: Record<StepName, StepFunction> = { preflight, "web-app": webAppStep, proof: proofStep };
const ORDER: readonly StepName[] = ["preflight", "web-app", "proof"];
const NO_GATES: Record<string, string[]> = { preflight: [], "change-sets": ["change-set-integrity"], proof: [] };
const pass = (name: string, phase: Gate["phases"][number]): Gate => ({ name, phases: [phase], run: () => Promise.resolve({ result: "pass" }) });

/**
 * Beta and production each run v0.13.9 (sha 3) and have a last-good record; v0.13.10 (sha 4) is the pushed tag. Executing a web change set makes the stack say it runs the
 * release. No gateway stack exists at all: nothing here may need one.
 */
function world(over: Partial<FakeState> = {}): FakeState {
  const state = newState({ plan: { RovaraCloudApp: [CDK_METADATA], RovaraCloudWeb: [MODIFY_FUNCTION] }, ...over });
  for (const env of ["beta", "production"] as const) {
    liveStack(state, stackFor(env, "web"), { outputs: { CloudUrl: `https://${env}.cloud.example.test/app`, DeployedCloudSha: sha("3") } });
    liveStack(state, stackFor(env, "app"));
    seedLastGood(state, env);
  }
  state.onExecute = (stack) => { if (stack.endsWith("-web")) state.stacks[stack]!.outputs.DeployedCloudSha = sha("4"); };
  return state;
}

interface Run { state: FakeState; logs: string[]; gates: Gate[]; required: Record<string, string[]>; inputs: Partial<Inputs> }
const newRun = (state: FakeState, over: Partial<Run> = {}): Run => ({ state, logs: [], gates: [integrity], required: NO_GATES, inputs: {}, ...over });

/** Runs one step like a CodeBuild action: the previous action's manifest is the input artifact. */
async function step(run: Run, env: PipelineEnv, name: StepName, inputs: Partial<Inputs> = {}): Promise<void> {
  const previous = run.state.files["out/manifest.json"];
  if (previous !== undefined) run.state.files["/in/manifest.json"] = previous;
  const ctx = makeCtx(run.state, env, name, { inputs: { manifestPath: previous === undefined ? null : "/in/manifest.json", ...run.inputs, ...inputs }, gates: run.gates, required: run.required, logs: run.logs });
  await runStep(ctx, STEPS[name]);
}
const stage = async (run: Run, env: PipelineEnv, inputs: Partial<Inputs> = {}): Promise<void> => { for (const name of ORDER) await step(run, env, name, inputs); };
const manifestOf = (state: FakeState): Manifest => parseManifest(state.files["out/manifest.json"]!);
const executes = (state: FakeState): string[] => state.calls.filter((c) => c.startsWith("cfn execute")).map((c) => c.split(" ")[2]!);
const failsWith = async (promise: Promise<unknown>, exitName: string, text?: RegExp): Promise<void> => {
  await expect(promise).rejects.toMatchObject({ exitName });
  if (text !== undefined) await expect(promise).rejects.toThrow(text);
};

describe("a release, beta then production", () => {
  it("preflight resolves the pushed tag, previews web and app (never executes), captures the rollback record and writes the outputs", async () => {
    const run = newRun(world());
    await step(run, "beta", "preflight");
    const m = manifestOf(run.state);
    expect(m).toMatchObject({ mode: "release", executionId: EXEC_ID, exec8: EXEC8, cloud: { tag: "v0.13.10", sha: sha("4"), ref: "pushed-tag", trunk: "cloud/next", liveSha: { beta: sha("3"), production: null } } });
    const stage = m.stages.beta!;
    expect(stage.completed).toEqual(["preflight"]);
    expect(stage.changeSets.map((c) => [c.part, c.changeSetName, c.noChanges])).toEqual([["app", NAME, false], ["web", NAME, false]]);
    expect(executes(run.state)).toEqual([]);
    expect(stage.rollback).toMatchObject({ env: "beta", cloud: { tag: "v0.13.9", sha: sha("3") }, stacks: { web: { status: "UPDATE_COMPLETE" }, app: { status: "UPDATE_COMPLETE" } } });
    expect(Object.keys(stage.rollback!.stacks)).toEqual(["web", "app"]);
    expect(stage.account).toBe(FAKE_ACCOUNT);
    const cdk = run.state.calls.find((c) => c.startsWith("cdk "))!;
    expect(cdk).toContain("RovaraCloudApp,RovaraCloudWeb");
    expect(cdk).toContain("agentxAccount");
    expect(cdk).toContain("rovaraCloudSha");
    expect(cdk).toContain("params=rovara-cloud-beta-app:CodeUrl=https://beta-code.example.test,rovara-cloud-beta-web:CodeUrl=https://beta-code.example.test");
    expect(run.state.calls.filter((c) => c.startsWith("exec bash -c")).map((c) => c.slice("exec bash -c ".length))).toEqual(["npm ci", "npx tsc -b infra", "npx tsc -b packages/cloud-server", "[ ! -d packages/model-gateway ] || npx tsc -b packages/model-gateway", "npm run build:web"]);
    expect(run.state.files["out/summary.txt"]).toMatch(/^PROMOTION SUMMARY beta {2}execution 1a2b3c4d {2}mode release\n {2}Cloud {2}: v0\.13\.10 /u);
    expect(run.state.files["out/exports.env"]).toBe(`export CLOUD_TAG='v0.13.10'\nexport CLOUD_SHA='${sha("4")}'\nexport CLOUD_MODE='release'\nexport SUMMARY_LINE='v0.13.10 ${sha("4").slice(0, 12)} mode=release'\n`);
  });

  it("walks both environments: web and app only, last-good under its own prefix, nothing of Code's or the gateway's", async () => {
    const run = newRun(world());
    await stage(run, "beta");
    await stage(run, "production");
    const m = manifestOf(run.state);
    expect(m.stages.beta!.completed).toEqual(["preflight", "web-app", "proof"]);
    expect(m.stages.production!.completed).toEqual(["preflight", "web-app", "proof"]);
    expect(executes(run.state)).toEqual(["rovara-cloud-beta-app", "rovara-cloud-beta-web", "rovara-cloud-production-app", "rovara-cloud-production-web"]);
    // Production has no deploy account of its own in the row: no agentxAccount for it.
    expect(run.state.cdkRuns!.map((r) => r.context.agentxAccount)).toEqual([FAKE_ACCOUNT, undefined]);
    expect(run.state.calls.filter((c) => /gateway|RovaraModelGateway|ROVARA_CODE_REPO/u.test(c) && !c.includes("packages/model-gateway"))).toEqual([]);
    for (const env of ["beta", "production"] as const) {
      expect(parseLastGood(run.state.ssm[LAST_GOOD(env)]!)).toMatchObject({ env, mode: "release", cloud: { tag: "v0.13.10", sha: sha("4") }, previous: { cloudTag: "v0.13.9", cloudSha: sha("3") } });
      expect(m.stages[env]!.releaseCheck).toMatchObject({ base: `https://${env}.cloud.example.test`, failures: [] });
    }
    expect(Object.keys(run.state.ssm).filter((k) => !k.includes("/cloud-release/"))).toEqual([]);
  });

  it("goes to production only after a real beta proof in the same execution", async () => {
    const run = newRun(world());
    await step(run, "beta", "preflight");
    await step(run, "beta", "web-app");
    await failsWith(step(run, "production", "preflight"), "REFUSED", /after beta's proof/u);
  });

  it("production deploys what beta resolved: a different source commit is refused", async () => {
    const run = newRun(world());
    await stage(run, "beta");
    await failsWith(step(run, "production", "preflight", { cloudSourceCommit: sha("3") }), "REFUSED", /not the release Beta resolved/u);
  });

  it("does not write last-good when a proof gate fails", async () => {
    const run = newRun(world(), { gates: [integrity, { name: "p-bad", phases: ["proof"], run: () => Promise.resolve({ result: "fail", failures: ["no answer"] }) }] });
    await step(run, "beta", "preflight");
    await step(run, "beta", "web-app");
    const before = JSON.stringify(run.state.ssm);
    await failsWith(step(run, "beta", "proof"), "GATE_FAILED", /p-bad/u);
    expect(JSON.stringify(run.state.ssm)).toBe(before);
    expect(manifestOf(run.state).stages.beta!.completed).not.toContain("proof");
  });

  it("a proof gate that gives no proof either way holds last-good where it is", async () => {
    const holding: Gate = { name: "p-hold", phases: ["proof"], run: () => Promise.resolve({ result: "skipped", skippedReason: "inconclusive", data: { holdsLastGood: true } }) };
    const run = newRun(world(), { gates: [integrity, holding] });
    await stage(run, "beta");
    expect(parseLastGood(run.state.ssm[LAST_GOOD("beta")]!).cloud.tag).toBe("v0.13.9");
    expect(manifestOf(run.state).stages.beta!.warnings.join(" ")).toMatch(/did NOT move: p-hold/u);
  });
});

describe("failing closed", () => {
  it("a failing preflight gate stops before any change set is created, and still writes the manifest and verdicts", async () => {
    const run = newRun(world(), { gates: [integrity, { name: "g-bad", phases: ["preflight"], run: () => Promise.resolve({ result: "fail", failures: ["drift"] }) }] });
    await failsWith(step(run, "beta", "preflight"), "GATE_FAILED");
    expect(run.state.calls.some((c) => c.startsWith("cdk "))).toBe(false);
    expect(run.state.files["out/gates/preflight-g-bad.json"]).toBeDefined();
    expect(manifestOf(run.state).stages.beta!.completed).toEqual([]);
  });

  it("a change-set gate failure deletes the previewed change sets and executes nothing", async () => {
    const run = newRun(world(), { gates: [integrity, { name: "cs-bad", phases: ["change-sets"], run: () => Promise.resolve({ result: "fail", failures: ["no"] }) }] });
    await failsWith(step(run, "beta", "preflight"), "GATE_FAILED", /cs-bad/u);
    expect(executes(run.state)).toEqual([]);
    expect(run.state.calls.filter((c) => c.startsWith("cfn delete")).sort()).toEqual([`cfn delete rovara-cloud-beta-app ${NAME}`, `cfn delete rovara-cloud-beta-web ${NAME}`]);
  });

  it("a missing change set after a successful cdk call stops the step (exit 30), and nothing reaches last-good", async () => {
    const run = newRun(world({ plan: { RovaraCloudApp: [CDK_METADATA] } }));
    const before = JSON.stringify(run.state.ssm);
    await failsWith(step(run, "beta", "preflight"), "CHANGE_SET_MISMATCH", /does not exist/u);
    expect(JSON.stringify(run.state.ssm)).toBe(before);
  });

  it("a missing required gate is exit GATE_MISSING", async () => {
    const run = newRun(world(), { required: { ...NO_GATES, preflight: ["own-key-backfill"] } });
    await failsWith(step(run, "beta", "preflight"), "GATE_MISSING", /own-key-backfill/u);
  });

  it("with the committed gate policy and the real protected gate, a protected replacement stops the preflight before any execute", async () => {
    const { gate: protectedGate } = await import("../../ops/pipeline/gates/protected.gate.ts");
    const LIST_PATH = new URL("../../ops/pipeline/protected.json", import.meta.url).pathname;
    const others = ["own-key-backfill", "gitleaks", "contract-drift", "rollback-floor"].map((name) => pass(name, "preflight"));
    const state = world({ plan: { RovaraCloudApp: [CDK_METADATA], RovaraCloudWeb: [row("Modify", "State1C20CC9A", "AWS::DynamoDB::GlobalTable", "Conditional")] } });
    state.files[LIST_PATH] = readFileSync(LIST_PATH, "utf8");
    const run = newRun(state, { gates: [integrity, protectedGate, ...others], required: { ...loadGatePolicy().required, proof: [] } });
    await failsWith(step(run, "beta", "preflight"), "GATE_FAILED", /protected/u);
    expect(executes(run.state)).toEqual([]);
    expect(JSON.parse(run.state.files["out/gates/change-sets-protected.json"]!)).toMatchObject({ result: "fail" });
  });

  it("refuses a step whose predecessor has not completed, and is a no-op for a step that already completed", async () => {
    const run = newRun(world());
    await step(run, "beta", "preflight");
    await failsWith(step(run, "beta", "proof"), "REFUSED", /comes after web-app/u);
    await step(run, "beta", "web-app");
    const before = run.state.calls.length;
    await step(run, "beta", "web-app");
    expect(run.state.calls.length).toBe(before);
    expect(run.logs.some((l) => /already completed/u.test(l))).toBe(true);
  });

  it("refuses a manifest from another execution", async () => {
    const run = newRun(world());
    await step(run, "beta", "preflight");
    await failsWith(step(run, "beta", "web-app", { execId: "1a2b3c4d-0000-4000-8000-0000000000ff" }), "REFUSED", /belongs to execution/u);
  });

  it("refuses the wrong region or account before anything is read or written", async () => {
    const wrongAccount = newRun(world({ account: OTHER_ACCOUNT }));
    await failsWith(step(wrongAccount, "beta", "preflight"), "REFUSED", /does not match the expected deploy account/u);
    expect(wrongAccount.state.calls.some((c) => c.startsWith("cdk "))).toBe(false);
    await failsWith(step(newRun(world()), "beta", "preflight", { region: "us-west-2" }), "REFUSED", /AWS_REGION is us-west-2/u);
    const unset = newRun(world());
    await failsWith(step(unset, "beta", "preflight", { expectedAccount: null }), "REFUSED", /expected deploy account.*not set/u);
    expect(unset.state.calls.some((c) => c.startsWith("cdk "))).toBe(false);
  });

  it("a release check failure fails web-app even though the deploy succeeded", async () => {
    const run = newRun(world());
    await step(run, "beta", "preflight");
    run.state.http = (url) => (url.endsWith("/app") ? 502 : 401);
    await failsWith(step(run, "beta", "web-app"), "RELEASE_CHECK_FAILED", /\/app 502/u);
    expect(executes(run.state)).toHaveLength(2);
    expect(manifestOf(run.state).stages.beta!.completed).not.toContain("web-app");
  });
});

describe("the tag", () => {
  it("is the one vX.Y.Z tag on the run's source commit, on the trunk", async () => {
    expect(await resolvePushedTag(makePorts(newState()), config, sha("4"))).toEqual({ tag: "v0.13.10", sha: sha("4"), ref: "pushed-tag", trunk: "cloud/next" });
  });

  it("refuses a commit with no release tag, with two, off the trunk, or a missing commit, with no fallback of any kind", async () => {
    const untagged = newState({ history: [sha("1"), sha("2"), sha("3"), sha("4"), sha("5")] });
    await expect(resolvePushedTag(makePorts(untagged), config, sha("5"))).rejects.toThrow(/carries no vX.Y.Z release tag/u);
    const twice = newState();
    twice.tags["v0.13.11"] = sha("4");
    await expect(resolvePushedTag(makePorts(twice), config, sha("4"))).rejects.toThrow(/carries 2 release tags/u);
    await expect(resolvePushedTag(makePorts(newState()), config, sha("9"))).rejects.toThrow(/not known to git|not on cloud\/next/u);
    await expect(resolvePushedTag(makePorts(newState()), config, null)).rejects.toThrow(/CLOUD_SOURCE_COMMIT/u);
    await expect(resolvePushedTag(makePorts(newState()), config, "v0.13.10")).rejects.toThrow(/CLOUD_SOURCE_COMMIT/u);
  });

  it("never rolls Cloud back on a pushed tag: an older tag is refused unless the run declares a rollback", async () => {
    await failsWith(step(newRun(world()), "beta", "preflight", { cloudSourceCommit: sha("2") }), "ROLLBACK_REFUSED", /PIPELINE_MODE=rollback/u);
    const run = newRun(world());
    await step(run, "beta", "preflight", { cloudSourceCommit: sha("2"), declaredRollback: true });
    expect(manifestOf(run.state)).toMatchObject({ mode: "rollback", cloud: { tag: "v0.13.2" } });
    await failsWith(step(newRun(world()), "beta", "preflight", { cloudSourceCommit: sha("3"), declaredRollback: true }), "ROLLBACK_REFUSED", /changes nothing/u);
    await failsWith(step(newRun(world()), "beta", "preflight", { declaredRollback: true }), "ROLLBACK_REFUSED", /never moves Cloud forward/u);
  });

  it("production proves for itself that a rollback does not move its Cloud forward", async () => {
    const state = world();
    state.stacks[stackFor("production", "web")]!.outputs.DeployedCloudSha = sha("1");
    const run = newRun(state);
    await stage(run, "beta", { cloudSourceCommit: sha("2"), declaredRollback: true });
    await failsWith(step(run, "production", "preflight", { cloudSourceCommit: sha("2"), declaredRollback: true }), "ROLLBACK_REFUSED", /never moves Cloud forward/u);
  });
});

describe("the first run is an adoption run", () => {
  const unadopted = (): FakeState => { const state = world({ plan: { RovaraCloudApp: null, RovaraCloudWeb: null } }); state.ssm = {}; for (const env of ["beta", "production"] as const) state.stacks[stackFor(env, "web")]!.outputs.DeployedCloudSha = sha("4"); return state; };

  it("refuses a release or rollback run in an environment with no last-good record (exit 42), before any build or change set", async () => {
    const state = unadopted();
    await failsWith(step(newRun(state), "beta", "preflight"), "ADOPTION_REQUIRED", /beta has no last-good record/u);
    expect(state.calls.some((c) => c.startsWith("cdk ") || c.startsWith("exec bash"))).toBe(false);
    // A record of the old single release pipeline does not count: it is not this pipeline's.
    state.ssm["/rovara-cloud/beta/release/last-good"] = JSON.stringify({ schema: 1, env: "beta", recordedAt: "x", executionId: "e", mode: "release", cloud: { tag: "v0.13.10", sha: sha("4") } });
    await failsWith(step(newRun(state), "beta", "preflight"), "ADOPTION_REQUIRED");
  });

  it("adopts the tag already live in both environments, changing nothing, and records it as last good", async () => {
    const state = unadopted();
    const run = newRun(state);
    await stage(run, "beta", { adopt: true });
    await stage(run, "production", { adopt: true });
    expect(executes(state)).toEqual([]);
    for (const env of ["beta", "production"] as const) expect(parseLastGood(state.ssm[LAST_GOOD(env)]!)).toMatchObject({ mode: "adoption", cloud: { tag: "v0.13.10" }, previous: null });
  });

  it("refuses to adopt a tag that is not what is live, or any real row", async () => {
    const live = unadopted();
    live.stacks[stackFor("beta", "web")]!.outputs.DeployedCloudSha = sha("3");
    await failsWith(step(newRun(live), "beta", "preflight", { adopt: true }), "REFUSED", /not what is live/u);
    const changing = unadopted();
    changing.plan = { RovaraCloudApp: null, RovaraCloudWeb: [MODIFY_FUNCTION] };
    await failsWith(step(newRun(changing), "beta", "preflight", { adopt: true }), "GATE_FAILED", /change-set-integrity/u);
    expect(executes(changing)).toEqual([]);
  });

  it("production without its own record is refused too, even when beta has one", async () => {
    const state = world();
    delete state.ssm[LAST_GOOD("production")];
    const run = newRun(state);
    await stage(run, "beta");
    await failsWith(step(run, "production", "preflight"), "ADOPTION_REQUIRED", /production has no last-good record/u);
  });
});

describe("a dry run is never proof, and never mixed with a real one", () => {
  it("creates and executes nothing, writes no last-good, and is not proof for production", async () => {
    const run = newRun(world(), { inputs: { dryRun: true } });
    await stage(run, "beta");
    expect(run.state.calls.some((c) => c.startsWith("cdk ") || c.startsWith("cfn execute") || c.startsWith("ssm put"))).toBe(false);
    expect(manifestOf(run.state).stages.beta!.dryRun).toBe(true);
    await failsWith(step(run, "production", "preflight"), "REFUSED", /dry run/u);
    await failsWith(step(run, "beta", "web-app", { dryRun: false }), "REFUSED", /cannot be mixed/u);
  });
});

describe("records", () => {
  const manifest = (): Manifest => parseManifest(JSON.stringify({ schema: 1, executionId: EXEC_ID, exec8: EXEC8, createdAt: "t", mode: "release", cloud: { tag: "v1.0.0", sha: sha("a"), ref: "pushed-tag", trunk: "cloud/next", liveSha: { beta: sha("9") } } }));

  it("reads a manifest tolerantly (extra keys, missing optionals) and refuses a wrong schema, a missing value or a ref this pipeline does not make", () => {
    const base = { schema: 1, executionId: EXEC_ID, exec8: EXEC8, createdAt: "t", mode: "release", cloud: { tag: "v1.0.0", sha: sha("a"), ref: "pushed-tag", trunk: "cloud/next", futureKey: 1 }, newTopLevel: {} };
    expect(parseManifest(JSON.stringify(base)).cloud.liveSha).toEqual({ beta: null, production: null });
    expect(() => parseManifest("nope")).toThrow(/not JSON/u);
    expect(() => parseManifest(JSON.stringify({ ...base, schema: 2 }))).toThrow(/schema 1/u);
    expect(() => parseManifest(JSON.stringify({ ...base, executionId: "" }))).toThrow(/executionId/u);
    expect(() => parseManifest(JSON.stringify({ ...base, mode: "other" }))).toThrow(/mode/u);
    // A manifest of the old single release pipeline (its ref was CLOUD_REF, from-trigger, ...) is never continued.
    expect(() => parseManifest(JSON.stringify({ ...base, cloud: { ...base.cloud, ref: "from-trigger" } }))).toThrow(/not one of this pipeline's/u);
  });

  it("reads last-good tolerantly, and an unreadable record is an error, never 'none'", () => {
    expect(() => parseLastGood("not json")).toThrow(/not JSON/u);
    expect(() => parseLastGood(JSON.stringify({ schema: 2 }))).toThrow(/schema 1/u);
    expect(() => parseLastGood(JSON.stringify({ schema: 1, env: "beta" }))).toThrow(/missing required/u);
    const record = buildLastGood(manifest(), "beta", ["web-live"], null, new Date(0));
    expect(parseLastGood(JSON.stringify({ ...record, extra: 1 }))).toEqual(record);
    expect(Object.keys(record).sort()).toEqual(["cloud", "env", "executionId", "mode", "previous", "proofGates", "recordedAt", "schema"]);
  });

  it("pins the summary lines and the exports (quotes are stripped so a sourced file cannot run anything)", () => {
    const m = manifest();
    const stage = { env: "beta" as const, startedAt: "t", skipped: null, dryRun: false, account: null, completed: [], gates: [{ name: "g", phase: "preflight", result: "pass", skippedReason: null }, { name: "k", phase: "preflight", result: "skipped", skippedReason: "why" }] as never, changeSets: [{ part: "web", stack: "s", noChanges: false, counts: { add: 0, modify: 3, remove: 0, replace: 1 } }, { part: "app", stack: "s2", noChanges: true, counts: { add: 0, modify: 0, remove: 0, replace: 0 } }] as never, rollback: null, releaseCheck: null, summary: null, warnings: ["w"] };
    expect(renderSummary(buildSummary(m, "beta", stage))).toBe([
      "PROMOTION SUMMARY beta  execution 1a2b3c4d  mode release",
      `  Cloud  : v1.0.0 ${"a".repeat(12)}  (live: ${"9".repeat(12)})`,
      "  Change sets: web  +0 ~3 -0 r1 | app  no changes",
      "  Gates  : pass g | skipped k (why)",
      "  WARN   : w", "",
    ].join("\n"));
    m.cloud.tag = "v1.0.0'; rm -rf /; echo '";
    expect(renderExports(m)).toContain("export CLOUD_TAG='v1.0.0; rm -rf /; echo '");
    expect(renderExports(m).split("\n").every((l) => l === "" || /^export [A-Z_]+='[^']*'$/u.test(l))).toBe(true);
  });
});

describe("command line and exit codes", () => {
  const baseEnv = { EXEC_ID, AWS_REGION: "us-east-1", ROVARA_EXPECTED_DEPLOY_ACCOUNT: FAKE_ACCOUNT, CLOUD_SOURCE_COMMIT: sha("4") };
  const run = (argv: string[], env: Record<string, string | undefined>, state = world(), extra: { gates?: Gate[] } = {}) => {
    const lines: string[] = [];
    const exit = main(argv, env, { config, switchesFile: fakeSwitches, gates: extra.gates ?? [integrity], requiredGates: NO_GATES, makePorts: () => makePorts(state, argv[0] as PipelineEnv), out: (l) => lines.push(l) });
    return exit.then((code) => ({ code, lines, state }));
  };

  it("reads nothing of Code's: every Code input, a gateway digest, CLOUD_PROD and CLOUD_REF are refused before anything is read", async () => {
    for (const name of REFUSED_INPUTS) {
      expect(() => buildInputs({}, { ...baseEnv, [name]: "x" }), name).toThrow(new RegExp(`reads nothing of Code's.*${name}`, "u"));
      const r = await run(["beta", "preflight"], { ...baseEnv, [name]: "x" });
      expect(r.code, name).toBe(3);
      expect(r.state.calls, name).toEqual([]);
    }
  });

  it("parses flags, rejects unknown ones and bad values; the Code and gateway steps and flags are gone", () => {
    expect(parseArgs(["beta", "preflight", "--adopt", "--cloud-source-commit", sha("4")])).toEqual({ env: "beta", step: "preflight", flags: { adopt: true, "cloud-source-commit": sha("4") } });
    for (const flag of ["--nope", "--cloud-ref", "--code-release", "--gateway-digest", "--cloud-prod"]) expect(() => parseArgs(["beta", "preflight", flag, "x"]), flag).toThrow(/unknown flag/u);
    expect(() => parseArgs(["beta", "preflight", "--cloud-source-commit"])).toThrow(/needs a value/u);
    expect(() => parseArgs(["staging", "preflight"])).toThrow(/unknown environment/u);
    for (const step of ["image", "gateway", "gateway-check", "ref", "deploy"]) expect(() => parseArgs(["beta", step]), step).toThrow(/unknown step/u);
    expect(() => parseArgs(["beta"])).toThrow(/environment and a step/u);
  });

  it("builds inputs from env vars, with flags winning, and refuses bad values", () => {
    const i = buildInputs({ "cloud-source-commit": sha("2") }, { ...baseEnv, PIPELINE_ADOPT: "1", PIPELINE_WORK: "/w" });
    expect(i).toEqual({ execId: EXEC_ID, cloudSourceCommit: sha("2"), declaredRollback: false, adopt: true, target: null, expectedAccount: FAKE_ACCOUNT, dryRun: false, region: "us-east-1", manifestPath: null, outDir: "out", workDir: "/w" });
    expect(buildInputs({}, { ...baseEnv, PIPELINE_MODE: "rollback" })).toMatchObject({ declaredRollback: true, adopt: false });
    expect(buildInputs({}, { ...baseEnv, PIPELINE_MODE: "adopt" })).toMatchObject({ declaredRollback: false, adopt: true });
    expect(() => buildInputs({}, { ...baseEnv, PIPELINE_MODE: "other" })).toThrow(/release, adopt or rollback/u);
    expect(() => buildInputs({ adopt: true }, { ...baseEnv, PIPELINE_MODE: "rollback" })).toThrow(/contradicts/u);
    expect(() => buildInputs({}, {})).toThrow(/EXEC_ID is not set/u);
    expect(() => buildInputs({}, { EXEC_ID: "bad id" })).toThrow(/not a pipeline execution id/u);
    expect(() => buildInputs({}, { ...baseEnv, ROVARA_EXPECTED_DEPLOY_ACCOUNT: "12345" })).toThrow(/12-digit/u);
    expect(buildInputs({}, { EXEC_ID: "local-test1" }).execId).toBe("local-test1");
  });

  it("exits 2 on usage errors, 0 on help, 3 for the wrong region or no deploy account, 40 for a commit with no tag", async () => {
    expect((await run(["beta", "nope"], baseEnv)).code).toBe(2);
    expect((await run(["beta", "preflight", "--help"], baseEnv)).code).toBe(0);
    expect((await run(["beta", "preflight"], {})).code).toBe(2);
    const wrong = await run(["beta", "preflight"], { ...baseEnv, AWS_REGION: "eu-west-1" });
    expect(wrong.code).toBe(3);
    expect(wrong.lines.at(-1)).toMatch(/^STAGE-FAILED beta preflight REFUSED: AWS_REGION is eu-west-1/u);
    const noAccount = await run(["beta", "preflight"], { ...baseEnv, ROVARA_EXPECTED_DEPLOY_ACCOUNT: undefined });
    expect(noAccount.code).toBe(3);
    expect(noAccount.state.calls).toEqual([]);
    const noTag = await run(["beta", "preflight"], baseEnv, world({ tags: {} }));
    expect(noTag.code).toBe(40);
    expect(noTag.lines.at(-1)).toMatch(/^STAGE-FAILED beta preflight REF_FAILED/u);
  });

  it("exits 42 for a release run in an environment that has never been adopted, 20 when a gate fails, 0 for a good preflight", async () => {
    const state = world();
    state.ssm = {};
    expect((await run(["beta", "preflight"], baseEnv, state)).code).toBe(42);
    const bad: Gate = { name: "bad", phases: ["preflight"], run: () => Promise.resolve({ result: "fail", failures: ["x"] }) };
    expect((await run(["beta", "preflight"], baseEnv, world(), { gates: [integrity, bad] })).code).toBe(20);
    expect((await run(["beta", "preflight"], baseEnv)).code).toBe(0);
  });

  it("last-good prints the record or none (and refuses an unreadable one), summary re-prints", async () => {
    const state = world();
    const shown = await run(["beta", "last-good"], baseEnv, state);
    expect(JSON.parse(shown.lines.join("\n"))).toMatchObject({ env: "beta", cloud: { tag: "v0.13.9" } });
    state.ssm = {};
    expect((await run(["beta", "last-good"], baseEnv, state)).lines).toEqual(["none"]);
    state.ssm[LAST_GOOD("beta")] = "garbage";
    expect((await run(["beta", "last-good"], baseEnv, state)).code).toBe(3);
    seedLastGood(state, "beta");
    await run(["beta", "preflight"], baseEnv, state);
    state.files["/in/manifest.json"] = state.files["out/manifest.json"]!;
    const summary = await run(["beta", "summary", "--manifest", "/in/manifest.json"], baseEnv, state);
    expect(summary.lines[0]).toMatch(/^PROMOTION SUMMARY beta/u);
  });
});
