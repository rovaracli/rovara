// The promotion summary: what an approver reads before approving production's deploy (beta's deploy needs no approval; the log carries the same lines).
import type { Manifest, PipelineEnv, PromotionSummary, StageRecord } from "../types.ts";

const short = (sha: string | null): string => (sha === null ? "none" : sha.slice(0, 12));

export function buildSummary(manifest: Manifest, env: PipelineEnv, stage: StageRecord): PromotionSummary {
  return {
    schema: 1,
    env,
    executionId: manifest.executionId,
    mode: manifest.mode,
    cloud: { tag: manifest.cloud.tag, sha: manifest.cloud.sha, liveSha: manifest.cloud.liveSha[env] },
    changeSets: stage.changeSets.map((cs) => ({ part: cs.part, stack: cs.stack, noChanges: cs.noChanges, counts: cs.counts })),
    gates: stage.gates.map((g) => ({ name: g.name, phase: g.phase, result: g.result, skippedReason: g.skippedReason })),
    warnings: [...stage.warnings],
  };
}

/** What the summary may say about a rollback: the preflight proved the change is no move forward whenever the live sha is known (it refuses otherwise); unknown = not proven. */
const rollbackClaim = (summary: PromotionSummary): string =>
  summary.cloud.liveSha === null ? "the live Cloud is unknown, so whether it rolls back is not proven" : "Cloud rolls back";

export function renderSummary(summary: PromotionSummary): string {
  const lines: string[] = [];
  lines.push(`PROMOTION SUMMARY ${summary.env}  execution ${summary.executionId.slice(0, 8)}  mode ${summary.mode}`);
  lines.push(`  Cloud  : ${summary.cloud.tag} ${short(summary.cloud.sha)}  (live: ${summary.cloud.liveSha === null ? "unknown" : short(summary.cloud.liveSha)})`);
  const sets = summary.changeSets.map((cs) => (cs.noChanges ? `${cs.part}  no changes` : `${cs.part}  +${cs.counts.add} ~${cs.counts.modify} -${cs.counts.remove} r${cs.counts.replace}`));
  lines.push(`  Change sets: ${sets.length === 0 ? "none yet" : sets.join(" | ")}`);
  const gates = summary.gates.map((g) => (g.result === "skipped" ? `skipped ${g.name} (${g.skippedReason ?? ""})` : `${g.result} ${g.name}`));
  lines.push(`  Gates  : ${gates.length === 0 ? "none yet" : gates.join(" | ")}`);
  if (summary.mode === "rollback") lines.push(`  NOTE   : rollback run: ${rollbackClaim(summary)}`);
  for (const warning of summary.warnings) lines.push(`  WARN   : ${warning}`);
  return `${lines.join("\n")}\n`;
}

/** The KEY=value lines CodeBuild exports from the preflight (the approval names SUMMARY_LINE). Values are quoted so a `.` of the file cannot run anything. */
export function renderExports(manifest: Manifest): string {
  const quote = (value: string): string => `'${value.replaceAll("'", "")}'`;
  return [
    `export CLOUD_TAG=${quote(manifest.cloud.tag)}`,
    `export CLOUD_SHA=${quote(manifest.cloud.sha)}`,
    `export CLOUD_MODE=${quote(manifest.mode)}`,
    `export SUMMARY_LINE=${quote(`${manifest.cloud.tag} ${manifest.cloud.sha.slice(0, 12)} mode=${manifest.mode}`)}`,
  ].join("\n") + "\n";
}
