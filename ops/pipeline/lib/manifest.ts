// The whole-run manifest: created by the Beta preflight, read and rewritten by every later action, handed on as the action's output artifact.
// Read tolerantly (rule 8): extra keys are ignored, a missing optional value is null; only a wrong schema or a missing required value refuses.
import { StageError } from "../types.ts";
import type { Manifest, PipelineEnv, StageRecord, StepName } from "../types.ts";

const isObject = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);
const need = (value: unknown, what: string): string => {
  const found = text(value);
  if (found === null) throw new StageError("REFUSED", `the manifest is missing ${what}`);
  return found;
};

export function newStageRecord(env: PipelineEnv, now: Date, dryRun: boolean): StageRecord {
  return { env, startedAt: now.toISOString(), skipped: null, dryRun, account: null, completed: [], gates: [], changeSets: [], rollback: null, releaseCheck: null, summary: null, warnings: [] };
}

export function parseManifest(raw: string): Manifest {
  let file: unknown;
  try { file = JSON.parse(raw); } catch { throw new StageError("REFUSED", "the manifest is not JSON"); }
  if (!isObject(file) || file.schema !== 1) throw new StageError("REFUSED", "the manifest has no schema 1");
  const cloud = isObject(file.cloud) ? file.cloud : {};
  const live = isObject(cloud.liveSha) ? cloud.liveSha : {};
  const mode = file.mode;
  if (mode !== "release" && mode !== "rollback" && mode !== "adoption") throw new StageError("REFUSED", "the manifest has no mode");
  const stages: Manifest["stages"] = {};
  const rawStages = isObject(file.stages) ? file.stages : {};
  for (const env of ["beta", "production"] as const) {
    const stage = rawStages[env];
    if (stage === undefined) continue;
    if (!isObject(stage)) throw new StageError("REFUSED", `the manifest's ${env} stage is not an object`);
    stages[env] = {
      env,
      startedAt: need(stage.startedAt, `${env}.startedAt`),
      skipped: text(stage.skipped),
      dryRun: typeof stage.dryRun === "boolean" ? stage.dryRun : null,
      account: text(stage.account),
      completed: Array.isArray(stage.completed) ? (stage.completed.filter((step) => typeof step === "string") as StepName[]) : [],
      gates: Array.isArray(stage.gates) ? (stage.gates as StageRecord["gates"]) : [],
      changeSets: Array.isArray(stage.changeSets) ? (stage.changeSets as StageRecord["changeSets"]) : [],
      rollback: isObject(stage.rollback) ? (stage.rollback as unknown as StageRecord["rollback"]) : null,
      releaseCheck: isObject(stage.releaseCheck) ? (stage.releaseCheck as unknown as StageRecord["releaseCheck"]) : null,
      summary: isObject(stage.summary) ? (stage.summary as unknown as StageRecord["summary"]) : null,
      warnings: Array.isArray(stage.warnings) ? stage.warnings.filter((w) => typeof w === "string") : [],
    };
  }
  if (cloud.ref !== "pushed-tag") throw new StageError("REFUSED", "the manifest's release was not chosen from the run's own tag: it is not one of this pipeline's");
  return {
    schema: 1,
    executionId: need(file.executionId, "executionId"),
    exec8: need(file.exec8, "exec8"),
    createdAt: need(file.createdAt, "createdAt"),
    mode,
    cloud: {
      tag: need(cloud.tag, "cloud.tag"),
      sha: need(cloud.sha, "cloud.sha"),
      ref: "pushed-tag",
      trunk: need(cloud.trunk, "cloud.trunk"),
      liveSha: { beta: text(live.beta), production: text(live.production) },
    },
    stages,
  };
}

export function serializeManifest(manifest: Manifest): string {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

export function stageOf(manifest: Manifest, env: PipelineEnv): StageRecord {
  const stage = manifest.stages[env];
  if (stage === undefined) throw new StageError("REFUSED", `the manifest has no ${env} stage: run ${env} preflight first`);
  return stage;
}

/** A step may run only after its predecessor completed in this execution (preflight has none). */
const PREDECESSOR: Record<StepName, StepName | null> = { preflight: null, "web-app": "preflight", proof: "web-app" };

export function requirePredecessor(stage: StageRecord, step: StepName): void {
  const before = PREDECESSOR[step];
  if (before !== null && !stage.completed.includes(before)) throw new StageError("REFUSED", `${step} comes after ${before}, which has not completed in this execution`);
}

export function markCompleted(stage: StageRecord, step: StepName): void {
  if (!stage.completed.includes(step)) stage.completed.push(step);
}

