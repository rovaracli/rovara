// The rollback plan: which release to go back to and the one command that starts the run that does it. Read-only: SSM (last-good), git and the web stack's outputs.
// The target is the record the operator names (default: last-good). It never falls back to another record, and an unreadable record is an error, not "none".
import { stackName } from "../config.ts";
import type { PipelineConfig } from "../config.ts";
import { StageError } from "../types.ts";
import type { PipelineEnv, Ports } from "../types.ts";
import { judgeRef, loadFloors } from "./floors.ts";
import { readLastGood } from "./lastgood.ts";
import { readLiveCloudSha, resolveTag, tagOfSha } from "./refs.ts";

export type PlanTarget = "last-good" | "previous";

/** The pipeline's name (infra/lib/cloud-release-pipeline.ts CLOUD_RELEASE_PIPELINE_NAME; a contract test holds the two equal). */
export const CLOUD_RELEASE_PIPELINE_NAME = "rovara-cloud-release";
/** The pipeline's source action (CLOUD_RELEASE_SOURCE_ACTION there): a hand-started run names the tag to release as this action's source revision. */
export const CLOUD_RELEASE_SOURCE_ACTION = "GitHub";

const refuse = (message: string): StageError => new StageError("ROLLBACK_REFUSED", message);

/**
 * The tag to go back to (last-good, or the record it replaced), checked against the trunk, the live Cloud and the rollback floors, and the command that starts the run. That run
 * deploys web and app only, beta first, each environment after its own approval; its preflight checks all of this again.
 */
export async function planRollback(args: { ports: Ports; config: PipelineConfig; env: PipelineEnv; which: PlanTarget; pipelineDir: string }): Promise<string[]> {
  const { ports, config, env } = args;
  const record = await readLastGood(ports, config, env);
  if (record === null) throw refuse(`${env} has no last-good record: there is nothing recorded to go back to (start a rollback run by hand with the tag you choose; the floors still apply)`);
  const recorded = `recorded ${record.recordedAt} by execution ${record.executionId.slice(0, 8)}, mode ${record.mode}`;
  let target: { tag: string; sha: string; what: string };
  if (args.which === "last-good") target = { tag: record.cloud.tag, sha: record.cloud.sha, what: `last-good, ${recorded}` };
  else {
    // After a rollback run, the record last-good replaced is the release that was rolled away from: never a target.
    if (record.mode === "rollback") throw refuse("last-good was written by a rollback run, so its previous record is the release that was rolled away from: not a rollback target");
    if (record.previous === null) throw refuse("last-good has no previous record to go back to");
    target = { tag: record.previous.cloudTag, sha: record.previous.cloudSha, what: `previous of the last-good ${recorded}` };
  }
  const resolved = await resolveTag(ports, config, target.tag);
  if (resolved.sha !== target.sha) throw refuse(`${target.tag} now points at ${resolved.sha.slice(0, 12)} but was recorded at ${target.sha.slice(0, 12)}: release tags must not move`);
  const warnings: string[] = [];
  const live = await readLiveCloudSha(ports, stackName(config, env, "web"));
  warnings.push(...live.warnings);
  if (live.sha === target.sha) throw refuse(`${target.tag} is already what ${env} runs${args.which === "last-good" ? ": use --target previous to go one release further back" : ""}`);
  if (live.sha !== null) {
    let older: boolean;
    try { older = await ports.git.isAncestor(target.sha, live.sha); } catch { warnings.push(`the live Cloud sha ${live.sha.slice(0, 12)} is not in this repository, so the run cannot be proven a rollback`); older = true; }
    if (!older) throw refuse(`${target.tag} is not older than what ${env} runs (${live.sha.slice(0, 12)}): that is a release, not a rollback`);
  }
  let floors;
  try { floors = loadFloors(ports, args.pipelineDir); } catch (error) { throw refuse(error instanceof Error ? error.message : String(error)); }
  const verdict = await judgeRef(ports, floors, target);
  if (verdict.failures.length > 0) throw refuse(`the rollback floor refuses ${target.tag}: ${verdict.failures.join("; ")}`);
  if (record.proofSkipped !== undefined && record.proofSkipped.length > 0) warnings.push(`the target was recorded without proof from: ${record.proofSkipped.join(", ")}`);
  const liveTag = live.sha === null ? null : await tagOfSha(ports, config, live.sha);
  const lines = [
    `ROLLBACK PLAN ${env}  (read-only: nothing was changed)`,
    `  Live   : ${live.sha === null ? "unknown" : `${liveTag ?? "no release tag"} ${live.sha.slice(0, 12)}`}`,
    `  Target : ${target.tag} ${target.sha.slice(0, 12)}  (${target.what})`,
    `  Floors : ${floors.floors.length} checked, none below`,
    "  Start the run (beta first, then production, each after its own approval; web and app only):",
    // CodePipeline names a source revision by commit (there is no tag revision type); the stage CLI releases the one release tag on that commit.
    `    aws codepipeline start-pipeline-execution --name ${CLOUD_RELEASE_PIPELINE_NAME} --source-revisions actionName=${CLOUD_RELEASE_SOURCE_ACTION},revisionType=COMMIT_ID,revisionValue=${target.sha} --variables name=PIPELINE_MODE,value=rollback   (${target.tag})`,
  ];
  for (const warning of warnings) lines.push(`  WARN   : ${warning}`);
  return lines;
}
