// What the reviews of the task's current code found, as plain data for the task page. Serious findings (`blocking`, the reviewer's own call; a HIGH finding or any security finding is always serious) send
// the work back to Build; the rest are notes added to the pull request. In a follow-up round the reviewers say, for each earlier serious finding, whether it is fixed (with evidence). A task that stopped with serious
// findings still open says so, and with the round count when the engine reports it; nothing here ever says "clean" for work that has serious findings open.
import { findingAccepted, findingBlocks } from "@agentx/contracts/web";
import type { ReadTask } from "./workspace-types.js";

export type ReviewRole = "CRITIC" | "SECURITY";
export type ResultFinding = { role: ReviewRole; text: string; file?: string | undefined; line?: number | undefined; accepted: boolean };
export type EarlierResult = { role: ReviewRole; n: number; status: "fixed" | "not_fixed"; evidence: string; text?: string | undefined; file?: string | undefined; line?: number | undefined };
export type ReviewResultsModel = {
 /** The review round these results are of: from the engine's own count when it reports one, else 1 (no earlier verdicts) or 2. */
 round: number;
 mustFix: ResultFinding[];
 notes: ResultFinding[];
 earlier: EarlierResult[];
 /** A review of this code gave no answer, so the lists may be incomplete. */
 unfinished: boolean;
 /** The task is stopped at review with serious findings still open. `rounds` is the engine's count of finished review rounds, set only when it reports one. */
 stopped?: { rounds?: number | undefined; atLimit: boolean } | undefined;
};

/** The word for the review a finding came from. */
export const roleWords = (role: ReviewRole): string => (role === "SECURITY" ? "Security review" : "Code review");
export const MUST_FIX = "Must fix (sent back to Build)", STILL_OPEN = "Still open", NOTES = "Notes (added to the pull request)";
/** The plain sentence for a task stopped with serious findings open. Without the engine's round count it makes no claim about rounds. */
export const stoppedWords = (rounds: number | undefined): string => rounds === undefined ? "Stopped: serious review findings are still open" : `Stopped: serious review findings were still open after ${String(rounds)} ${rounds === 1 ? "round" : "rounds"}`;

const sameText = (text: string) => text.trim().toLowerCase().replace(/\s+/gu, " ");

/** The results of the reviews of the code the task holds now; undefined when there is nothing to show (no findings, no earlier verdicts, not stopped), so the page says nothing it cannot back. */
export function reviewResults(task: ReadTask): ReviewResultsModel | undefined {
 const workflow = task.workflow;
 if (workflow === undefined) return undefined;
 const digest = workflow.candidate?.digest, reports = (workflow.reviews ?? []).filter(report => digest === undefined || report.candidateDigest === digest);
 if (reports.length === 0) return undefined;
 const accepted = workflow.acceptedFindings, mustFix: ResultFinding[] = [], notes: ResultFinding[] = [], seen = new Set<string>(), earlier: EarlierResult[] = [];
 const shown = (workflow as { earlierReview?: { findings: Array<{ role: ReviewRole; text: string; file?: string | undefined; line?: number | undefined }> } }).earlierReview?.findings ?? [];
 let unfinished = false;
 for (const report of reports) {
  // A word this page does not know (a newer Code's role or status) is never read as an answer: the review counts as unfinished.
  if (report.failureReason !== undefined || (report.status !== "PASS" && report.status !== "FINDINGS") || (report.role !== "CRITIC" && report.role !== "SECURITY")) { unfinished = true;continue; }
  const role = report.role;
  for (const finding of report.findings) {
   const key = JSON.stringify([role, finding.text, finding.file ?? "", finding.line ?? 0]);
   if (seen.has(key)) continue;
   seen.add(key);
   const entry: ResultFinding = { role, text: finding.text, file: finding.file, line: finding.line, accepted: findingAccepted(finding, role, report.candidateDigest, accepted) };
   (finding.origin === "INTRODUCED" && findingBlocks(finding, role) ? mustFix : notes).push(entry);
  }
  const was = shown.filter(one => one.role === role);
  for (const verdict of report.earlier ?? []) if (verdict.status === "fixed" || verdict.status === "not_fixed") earlier.push({ role, n: verdict.n, status: verdict.status, evidence: verdict.evidence, ...(was[verdict.n - 1] === undefined ? {} : { text: was[verdict.n - 1]!.text, file: was[verdict.n - 1]!.file, line: was[verdict.n - 1]!.line }) });
 }
 // A serious finding the reviewers already judged against an earlier one (Fixed or Not fixed) is listed once, under Earlier; Must fix lists only the new ones. Whether the task is stopped counts every serious finding.
 const judged = new Set(earlier.flatMap(item => item.text === undefined ? [] : [item.role + "\u0000" + sameText(item.text)]));
 const open = mustFix.filter(finding => !finding.accepted), step = workflow.programStepId;
 const fresh = mustFix.filter(finding => !judged.has(finding.role + "\u0000" + sameText(finding.text)));
 const rounds = step === undefined ? undefined : workflow.programRounds?.[step], limit = step === undefined ? undefined : workflow.program?.steps.find(one => one.id === step)?.onFindings?.maxRounds;
 const stopped = workflow.stage === "REVIEW" && workflow.state === "BLOCKED" && open.length > 0 ? { rounds, atLimit: rounds !== undefined && limit !== undefined && rounds >= limit } : undefined;
 if (fresh.length === 0 && notes.length === 0 && earlier.length === 0 && stopped === undefined) return undefined;
 return { round: rounds ?? (earlier.length > 0 ? 2 : 1), mustFix: fresh, notes, earlier, unfinished, stopped };
}
