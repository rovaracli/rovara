// What the reviews of the task's current code found, as plain data for the task page. Serious findings (`blocking`, the reviewer's own call; a HIGH finding or any security finding is always serious) send
// the work back to Build; the rest are notes added to the pull request. In a follow-up round the reviewers say, for each earlier serious finding, whether it is fixed (with evidence). A task that stopped with serious
// findings still open says so, and with the round count when the engine reports it; nothing here ever says "clean" for work that has serious findings open.
import { findingAccepted, findingBlocks } from "@agentx/contracts/web";
import type { ReadReviewGate } from "../../api/work.js";
import type { ReadTask } from "./workspace-types.js";

export type ReviewRole = "CRITIC" | "SECURITY";
export type ResultFinding = { role: ReviewRole; text: string; file?: string | undefined; line?: number | undefined; accepted: boolean };
export type EarlierResult = { role: ReviewRole; n: number; status: "fixed" | "not_fixed"; evidence: string; text?: string | undefined; file?: string | undefined; line?: number | undefined };
export type GatedReview = { role: ReviewRole; heading: string; line: string; notes: ResultFinding[] };
export type ReviewResultsModel = {
 /** The review round these results are of: from the engine's own count when it reports one, else 1 (no earlier verdicts) or 2. */
 round: number;
 mustFix: ResultFinding[];
 notes: ResultFinding[];
 earlier: EarlierResult[];
 /** Reviews whose model is not rated to block (Code: no silent weak gate): their findings are notes only, listed apart from Must fix, with Code's own words on what to change. */
 gated: GatedReview[];
 /** A review of this code gave no answer, so the lists may be incomplete. */
 unfinished: boolean;
 /** The task is stopped at review with serious findings still open. `rounds` is the engine's count of finished review rounds, set only when it reports one. */
 stopped?: { rounds?: number | undefined; atLimit: boolean } | undefined;
};

/** The word for the review a finding came from. */
export const roleWords = (role: ReviewRole): string => (role === "SECURITY" ? "Security review" : "Code review");
/** "Notes - <model> isn't rated to block <job>": the heading of a review that cannot block. */
export const gatedHeading = (role: ReviewRole, model: string): string => `Notes - ${model} isn't rated to block ${role === "SECURITY" ? "security review" : "code review"}`;
export const MUST_FIX = "Must fix (sent back to Build)", STILL_OPEN = "Still open", NOTES = "Notes (added to the pull request)";
/** The plain sentence for a task stopped with serious findings open. Without the engine's round count it makes no claim about rounds. */
export const stoppedWords = (rounds: number | undefined): string => rounds === undefined ? "Stopped: serious review findings are still open" : `Stopped: serious review findings were still open after ${String(rounds)} ${rounds === 1 ? "round" : "rounds"}`;

const sameText = (text: string) => text.trim().toLowerCase().replace(/\s+/gu, " ");

/** The results of the reviews of the code the task holds now; undefined when there is nothing to show (no findings, no earlier verdicts, not stopped), so the page says nothing it cannot back. */
export function reviewResults(task: ReadTask, gates: readonly ReadReviewGate[] = []): ReviewResultsModel | undefined {
 const workflow = task.workflow;
 if (workflow === undefined) return undefined;
 const digest = workflow.candidate?.digest, reports = (workflow.reviews ?? []).filter(report => digest === undefined || report.candidateDigest === digest);
 if (reports.length === 0) return undefined;
 const accepted = workflow.acceptedFindings, mustFix: ResultFinding[] = [], notes: ResultFinding[] = [], seen = new Set<string>(), earlier: EarlierResult[] = [];
 const shown = (workflow as { earlierReview?: { findings: Array<{ role: ReviewRole; text: string; file?: string | undefined; line?: number | undefined }> } }).earlierReview?.findings ?? [];
 let unfinished = false;
 const gatedOf = (role: ReviewRole): ReadReviewGate | undefined => gates.find(gate => gate.role === (role === "SECURITY" ? "security" : "code"));
 const gated = new Map<ReviewRole, GatedReview>();
 for (const report of reports) {
  // A word this page does not know (a newer Code's role or status) is never read as an answer: the review counts as unfinished.
  if (report.failureReason !== undefined || (report.status !== "PASS" && report.status !== "FINDINGS") || (report.role !== "CRITIC" && report.role !== "SECURITY")) { unfinished = true;continue; }
  const role = report.role;
  for (const finding of report.findings) {
   const key = JSON.stringify([role, finding.text, finding.file ?? "", finding.line ?? 0]);
   if (seen.has(key)) continue;
   seen.add(key);
   const entry: ResultFinding = { role, text: finding.text, file: finding.file, line: finding.line, accepted: findingAccepted(finding, role, report.candidateDigest, accepted) };
   const gate = gatedOf(role);
   // A review by a model that is not rated to block never sends work back: its findings are notes, whatever their severity.
   if (gate !== undefined) { const kept = gated.get(role) ?? { role, heading: gatedHeading(role, gate.model), line: gate.line, notes: [] }; kept.notes.push(entry); gated.set(role, kept); continue; }
   (finding.origin === "INTRODUCED" && findingBlocks(finding, role) ? mustFix : notes).push(entry);
  }
  // A gated review with no findings still says it cannot block.
  const gate = gatedOf(role);
  if (gate !== undefined && !gated.has(role)) gated.set(role, { role, heading: gatedHeading(role, gate.model), line: gate.line, notes: [] });
  const was = shown.filter(one => one.role === role);
  for (const verdict of report.earlier ?? []) if (verdict.status === "fixed" || verdict.status === "not_fixed") earlier.push({ role, n: verdict.n, status: verdict.status, evidence: verdict.evidence, ...(was[verdict.n - 1] === undefined ? {} : { text: was[verdict.n - 1]!.text, file: was[verdict.n - 1]!.file, line: was[verdict.n - 1]!.line }) });
 }
 // A serious finding the reviewers already judged against an earlier one (Fixed or Not fixed) is listed once, under Earlier; Must fix lists only the new ones. Whether the task is stopped counts every serious finding.
 const judged = new Set(earlier.flatMap(item => item.text === undefined ? [] : [item.role + "\u0000" + sameText(item.text)]));
 const open = mustFix.filter(finding => !finding.accepted), step = workflow.programStepId;
 const fresh = mustFix.filter(finding => !judged.has(finding.role + "\u0000" + sameText(finding.text)));
 const rounds = step === undefined ? undefined : workflow.programRounds?.[step], limit = step === undefined ? undefined : workflow.program?.steps.find(one => one.id === step)?.onFindings?.maxRounds;
 const stopped = workflow.stage === "REVIEW" && workflow.state === "BLOCKED" && open.length > 0 ? { rounds, atLimit: rounds !== undefined && limit !== undefined && rounds >= limit } : undefined;
 if (fresh.length === 0 && notes.length === 0 && earlier.length === 0 && stopped === undefined && gated.size === 0) return undefined;
 return { round: rounds ?? (earlier.length > 0 ? 2 : 1), mustFix: fresh, notes, gated: [...gated.values()], earlier, unfinished, stopped };
}

/** What `workflow.flow.securityReview` says (Code: the security review is scaled by what the change touches): the level and why. Read tolerantly; a value this page cannot read says nothing. */
export type SecurityTier = { level: "light" | "normal" | "full"; reason: string };
export function securityTierOf(task: ReadTask): SecurityTier | undefined {
 const workflow = task.workflow as { candidate?: { digest?: string }; flow?: { securityReview?: unknown } } | undefined, record = workflow?.flow?.securityReview;
 if (record === null || typeof record !== "object") return undefined;
 const { level, reason, candidateDigest } = record as { level?: unknown; reason?: unknown; candidateDigest?: unknown };
 if ((level !== "light" && level !== "normal" && level !== "full") || typeof reason !== "string" || reason.trim() === "") return undefined;
 // Decided for one candidate: once the code changed, an older decision says nothing about it.
 const digest = workflow?.candidate?.digest;
 if (typeof candidateDigest === "string" && digest !== undefined && candidateDigest !== digest) return undefined;
 return { level, reason: reason.trim().slice(0, 200) };
}
/** "Security review: light - docs-only change". */
export const securityTierWords = (tier: SecurityTier): string => `Security review: ${tier.level} - ${tier.reason}`;
