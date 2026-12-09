// How a task ended, and the one word for it. Pure (no React), so the notice, the page header, the Work list's rows and cards, Home and Inbox all read the same rule and cannot name one ending two ways:
// a task waiting for a person is "Stopped" everywhere, and only a task that truly failed is "Failed".
/** What the ending is read from: the task as the page has it (the Work list's row, or the session's own read), which both carry these fields. */
export interface EndingFacts {
 status?: string | undefined; workflow?: { state?: string | undefined; blockReason?: string | undefined } | undefined; advisoryPlanFailure?: string | undefined; hasThread?: boolean | undefined;
 /** The checks that failed, as Code serves them (its verification report, else the rows of its Testing view): named at the top of the notice. */
 verificationReport?: { failed: ReadonlyArray<{ label: string; summary: string }> } | undefined;
 testing?: { rows: ReadonlyArray<{ label: string; status: string }> } | undefined;
 /** Code API 1.34: why a Blocked task is blocked and what to do next (`blocked` on the task read): Code's own sentences, as sent. */
 blocked?: BlockedWhy | undefined;
}
/** The task read's `blocked` member: one plain reason, the next step in words and as action ids, and the failed check's name and output tail. A missing secret never blocks a task (it reads "Couldn't run: needs secret NAME" on the check), so no secret is read here. */
export interface BlockedWhy {
 /** Code API 1.40: the kind of stop (`paused_at_limit` for a task its own limit paused: not failed, nothing to retry). */
 kind?: string | undefined;
 reason?: string | undefined; next?: string | undefined; actions?: readonly string[] | undefined; failedCheck?: { name?: string | undefined; output?: string | undefined } | undefined;
 /** A review block (Code 1.39): the blocking findings, how many more there are, and who can accept them (Code's sentence). */
 findings?: ReadonlyArray<{ title?: string | undefined; role?: string | undefined; risk?: boolean | undefined; file?: string | undefined; line?: number | undefined }> | undefined; moreFindings?: number | undefined; acceptBy?: string | undefined;
}
/** Whether Code says this block is a review block: it names a move only a review block has. */
export const isReviewBlock = (blocked: BlockedWhy | undefined): boolean => blocked?.actions?.some(id => id === "findings.accept" || id === "task.send_back") === true;
/** A check that failed: its name, and its output summary when Code serves one. */
export type FailedCheck = { label: string; summary: string | undefined };
export type TaskEnding = { kind: "failed" | "stopped"; /** The task was cancelled: it says so once, with no block reason or failed check from before (those would say "blocked" over a "Cancelled" header). */ cancelled?: boolean; reason: string | undefined; checks?: readonly FailedCheck[]; /** Code's own words for a Blocked task (reason, next step), when it sent them. */ blocked?: BlockedWhy };

/** The checks Code says failed on this task (the report's failed list first, else the failed rows of the Testing view); empty when none is served. */
export function failedChecksOf(task: EndingFacts | undefined): FailedCheck[] {
 const reported = (task?.verificationReport?.failed ?? []).map(item => ({ label: item.label, summary: item.summary.trim() === "" ? undefined : item.summary.trim() }));
 if (reported.length > 0) return reported;
 return (task?.testing?.rows ?? []).filter(row => row.status === "failed").map(row => ({ label: row.label, summary: undefined }));
}

/**
 * How the task ended, when it ended badly: failed (the session or the task says failed) or stopped (stopped, cancelled, interrupted or blocked on a step).
 * A failed advisory plan check on a task that is still going is not an ending; neither is a finished, merged or closed task. The reason is Code's own, as served.
 */
export function taskEnding(sessionStatus: string | undefined, task: EndingFacts | undefined): TaskEnding | undefined {
 if (task !== undefined && (task.workflow?.state === "COMPLETE" || task.status === "SUCCEEDED" || task.status === "CLOSED")) return undefined;
 // A cancelled task is over, whatever step its workflow was held at: one state, "cancelled". Its old block reason and failed checks are not shown (they say "blocked" and offer a Retry that no longer applies).
 if (sessionStatus === "cancelled" || task?.status === "CANCELLED") return { kind: "stopped", cancelled: true, reason: undefined };
 const reason = task?.workflow?.blockReason?.trim() || undefined, found = failedChecksOf(task), checks = found.length === 0 ? {} : { checks: found };
 const blocked = task?.workflow?.state === "BLOCKED" && task.blocked?.reason !== undefined && task.blocked.reason.trim() !== "" ? { blocked: task.blocked } : {};
 // A task whose workflow is open and BLOCKED is waiting for a person, not failed: its last run ended FAILED (a limit stop does), the workflow did not end. It reads as stopped, with Code's words.
 const waitsForPerson = task?.workflow?.state === "BLOCKED";
 // An interrupted task is "stopped" too, though the server serves its session status as `failed` (it has no word of its own for it): the task's own status tells them apart, as the Work list does.
 const interrupted = task?.status === "INTERRUPTED";
 if (!waitsForPerson && !interrupted && (sessionStatus === "failed" || (task?.status === "FAILED" && task.advisoryPlanFailure === undefined))) return { kind: "failed", reason, ...checks };
 if (sessionStatus === "stopped" || sessionStatus === "cancelled" || task?.status === "INTERRUPTED" || task?.status === "CANCELLED" || task?.workflow?.state === "BLOCKED") return { kind: "stopped", reason, ...checks, ...blocked };
 return undefined;
}


/** The one word for how a task ended: "Failed" only when it truly failed, "Stopped" for every other ending (waiting for a person, interrupted, cancelled). */
export type EndingWord = "Failed" | "Stopped";
export const endingWord = (ending: TaskEnding): EndingWord => ending.kind === "failed" ? "Failed" : "Stopped";
/** The chip state that says the same word as `endingWord`. */
export const endingChip = (ending: TaskEnding): "failed" | "stopped" => ending.kind === "failed" ? "failed" : "stopped";
