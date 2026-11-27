// Step preflight: resolve the release (the one tag on the run's source commit), check out and build the candidate, capture the rollback record, run the preflight gates,
// preview the web and app change sets (never executed here), run the change-set gates on them, print the promotion summary. Read-only but for the change sets it previews.
import { changeSetNameFor, releaseTagRegex, stackName } from "../config.ts";
import { StageError } from "../types.ts";
import type { Manifest, PipelineEnv } from "../types.ts";
import { buildCandidate } from "../lib/candidate.ts";
import type { StepContext } from "../lib/context.ts";
import { discardChangeSets, previewChangeSets } from "../lib/changesets.ts";
import { newStageRecord, stageOf } from "../lib/manifest.ts";
import { decideMode, readLiveCloudSha, resolvePushedTag } from "../lib/refs.ts";
import { captureRollbackRecord } from "../lib/rollback.ts";
import { readLastGood } from "../lib/lastgood.ts";
import { gatePhase, requireManifest } from "../lib/run.ts";
import type { State } from "../lib/run.ts";

export async function previewWebApp(ctx: StepContext, state: State, dir: string): Promise<void> {
  const manifest = requireManifest(state);
  const stage = stageOf(manifest, ctx.env);
  if (ctx.inputs.dryRun) { stage.warnings.push("dry run: no change sets were created"); return; }
  const stacks = (["app", "web"] as const).map((part) => ({ part, stack: stackName(ctx.config, ctx.env, part), stackId: ctx.config.stackIds[part] }));
  stage.changeSets = await previewChangeSets({
    ports: ctx.ports, dir, changeSetName: changeSetNameFor(manifest.exec8), stacks,
    context: { ...ctx.contextFor(), rovaraCloudSha: manifest.cloud.sha }, parameters: { CodeUrl: ctx.codeUrl }, log: ctx.log,
  });
}

/**
 * A first release must go through an explicit adoption run: a release or rollback run in an environment with NO last-good record is refused (exit 42), because
 * nothing says what is live there and the adoption run is the one that proves a no-op against it.
 */
export async function requireLastGoodUnlessAdoption(ctx: StepContext, mode: Manifest["mode"]): Promise<void> {
  if (mode === "adoption") return;
  if ((await readLastGood(ctx.ports, ctx.config, ctx.env)) === null) {
    throw new StageError("ADOPTION_REQUIRED", `${ctx.env} has no last-good record: its first run must be an adoption run (PIPELINE_MODE=adopt, started on the tag already live), not a ${mode} run`);
  }
}

async function createManifest(ctx: StepContext, state: State): Promise<Manifest> {
  const { ports, config, inputs } = ctx;
  const resolved = await resolvePushedTag(ports, config, inputs.cloudSourceCommit);
  ctx.log(`Cloud release: ${resolved.tag} at ${resolved.sha.slice(0, 12)} (on ${resolved.trunk})`);
  const live = await readLiveCloudSha(ports, stackName(config, ctx.env, "web"));
  const decision = await decideMode(ports, { resolved, liveSha: live.sha, adopt: inputs.adopt, env: ctx.env, declared: inputs.declaredRollback });
  await requireLastGoodUnlessAdoption(ctx, decision.mode);
  const manifest: Manifest = {
    schema: 1, executionId: inputs.execId, exec8: inputs.execId.slice(0, 8), createdAt: ports.clock.now().toISOString(), mode: decision.mode,
    cloud: { tag: resolved.tag, sha: resolved.sha, ref: resolved.ref, trunk: resolved.trunk, liveSha: { beta: null, production: null } },
    stages: {},
  };
  manifest.cloud.liveSha[ctx.env] = live.sha;
  const stage = newStageRecord(ctx.env, ports.clock.now(), inputs.dryRun);
  stage.warnings.push(...live.warnings, ...decision.warnings);
  manifest.stages[ctx.env] = stage;
  state.manifest = manifest;
  return manifest;
}

/**
 * A rollback never moves a stage's Cloud forward. Beta's preflight proves it for Beta (decideMode); production may lag Beta, so production proves it for itself: its live Cloud,
 * when known and different, must descend from the manifest's Cloud sha. Not provable (the commit is unknown to git) = refused. An unknown live sha is a warning.
 */
async function requireNoForwardMove(ctx: StepContext, manifest: Manifest, liveSha: string | null): Promise<string[]> {
  if (manifest.mode !== "rollback") return [];
  if (liveSha === null) return [`${ctx.env}'s live Cloud sha is unknown, so it is not proven that this rollback leaves ${ctx.env}'s Cloud where it is or moves it back`];
  if (liveSha === manifest.cloud.sha) return [];
  let older = false;
  try { older = await ctx.ports.git.isAncestor(manifest.cloud.sha, liveSha); } catch { /* unknown to git: not proven, refused below */ }
  if (!older) throw new StageError("ROLLBACK_REFUSED", `this is a rollback, but ${manifest.cloud.tag} (${manifest.cloud.sha.slice(0, 9)}) is not the Cloud ${ctx.env} runs (${liveSha.slice(0, 9)}) or older than it: a rollback never moves Cloud forward`);
  return [];
}

async function joinManifest(ctx: StepContext, state: State): Promise<Manifest> {
  // Production: the run is already decided in Beta's preflight; this stage reads its own live state.
  const manifest = requireManifest(state);
  const { ports, config, inputs } = ctx;
  // Production starts only from a beta that finished its proof in THIS execution, for real.
  const beta = manifest.stages.beta;
  if (ctx.env === "production" && beta?.completed.includes("proof") !== true) throw new StageError("REFUSED", "production preflight comes after beta's proof, which has not completed in this execution");
  if (ctx.env === "production" && beta?.dryRun !== false) throw new StageError("REFUSED", "beta's proof in this execution was a dry run (or does not say it was real): it is not proof for production");
  // Production deploys what Beta resolved, never something re-resolved.
  if (!releaseTagRegex(config).test(manifest.cloud.tag) || !/^[0-9a-f]{40}$/u.test(manifest.cloud.sha)) throw new StageError("REFUSED", "Beta left no resolved Cloud release (tag and commit) in this execution's manifest: Production never resolves one itself");
  if (inputs.cloudSourceCommit !== null && inputs.cloudSourceCommit !== manifest.cloud.sha) throw new StageError("REFUSED", `the run's source commit ${inputs.cloudSourceCommit.slice(0, 9)} is not the release Beta resolved in this execution (${manifest.cloud.tag}): ${ctx.env} deploys what Beta deployed`);
  await requireLastGoodUnlessAdoption(ctx, manifest.mode);
  const live = await readLiveCloudSha(ports, stackName(config, ctx.env, "web"));
  manifest.cloud.liveSha[ctx.env] = live.sha;
  const warnings = await requireNoForwardMove(ctx, manifest, live.sha);
  const stage = newStageRecord(ctx.env, ports.clock.now(), inputs.dryRun);
  stage.warnings.push(...live.warnings, ...warnings);
  manifest.stages[ctx.env] = stage;
  return manifest;
}

export async function preflight(ctx: StepContext, state: State): Promise<void> {
  const first = state.manifest === null;
  if (first && ctx.env !== "beta") throw new StageError("REFUSED", `${ctx.env} preflight needs the manifest of the earlier stage`);
  const manifest = first ? await createManifest(ctx, state) : await joinManifest(ctx, state);
  const stage = stageOf(manifest, ctx.env);
  const dir = await buildCandidate(ctx, manifest.cloud.sha, true);
  stage.rollback = await captureRollbackRecord(ctx.ports, ctx.config, ctx.env, ctx.inputs, manifest.cloud.liveSha[ctx.env]);
  await gatePhase(ctx, state, stage, "preflight", [], dir, ctx.inputs.workDir);
  await previewWebApp(ctx, state, dir);
  try {
    if (!ctx.inputs.dryRun) await gatePhase(ctx, state, stage, "change-sets", stage.changeSets, dir, ctx.inputs.workDir);
  } catch (error) {
    // The change-set gates refused: nothing will execute these change sets, so they are deleted, not left for the next run to find.
    await discardChangeSets(ctx.ports, (["app", "web"] as const).map((part) => stackName(ctx.config, ctx.env, part)), changeSetNameFor(manifest.exec8), ctx.log);
    throw error;
  }
}

export type { PipelineEnv };
