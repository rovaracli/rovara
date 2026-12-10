// ONE-PLAN 1210 (PLAN.md 5.3, 7.2, Appendix C.1 and C.2): how the task page SAYS what Code's task view already decided. Nothing here chooses a status, an action or who must move (P1): each
// function turns one field of the view into words, and the six status words are the only status words the page uses. Pure, so the list, the page and the tests share one table.
import type { NotCheckedItem, OneTaskView, ProofCheck, ProofLevel, ProofSummary, StopFixer, TaskSourceKind, TaskViewStage, TaskViewStatus } from "@agentx/contracts/web";

/** The six status words (section 5.3). Nothing else is ever a task's status on screen. */
export const STATUS_WORDS: Readonly<Record<TaskViewStatus, string>> = {
 queued: "Queued", working: "Working", needs_you: "Needs you", waiting: "Waiting on someone", done: "Done", stopped: "Stopped",
};
const OUTCOME_WORDS = { merged: "Merged", answered: "Answered", closed: "Closed" } as const;

/** The hue a status is drawn in. Status colour only for status; red only for a stop THIS reader can fix (7.11); a person-closed task is neutral. */
export type StatusTone = "neutral" | "attention" | "ok" | "bad";
export function statusTone(view: Pick<OneTaskView, "status" | "outcome" | "move">): StatusTone {
 if (view.status === "needs_you") return "attention";
 if (view.status === "done") return view.outcome === "closed" ? "neutral" : "ok";
 if (view.status === "stopped") return view.move.who === "you" ? "bad" : "neutral";
 return "neutral";
}

/** Who a gate or a stop waits on, as a phrase ("an admin", "Dana"), from the view's `move`. Undefined when it is this reader, Rovara or nobody. */
export function waitingOn(move: OneTaskView["move"]): string | undefined {
 if (move.who === "person") return move.person?.name;
 if (move.who === "role") return move.role;
 return undefined;
}

/** The status line as the pill shows it: "Done · Merged", "Stopped · waiting on an admin", "Waiting on Dana", or the word alone. */
export function statusLine(view: Pick<OneTaskView, "status" | "outcome" | "move">): string {
 const word = STATUS_WORDS[view.status];
 if (view.status === "done" && view.outcome !== undefined) return `${word} · ${OUTCOME_WORDS[view.outcome]}`;
 const other = waitingOn(view.move);
 if (view.status === "stopped" && other !== undefined) return `${word} · waiting on ${other}`;
 if (view.status === "waiting" && other !== undefined) return `Waiting on ${other}`;
 return word;
}

/** The four stages, in order (7.6: "Four stages, one row"). `done` is the end, not a stage of its own. */
export const STAGES: ReadonlyArray<{ stage: Exclude<TaskViewStage, "done">; label: string }> = [
 { stage: "plan", label: "Plan" }, { stage: "build", label: "Build" }, { stage: "proof", label: "Proof" }, { stage: "pull_request", label: "Pull request" },
];
export type StageMark = "done" | "current" | "stopped" | "next";
/** Each stage's mark, from the view's stage and status alone: before the current stage done, the current one current (or stopped), after it next; a done task has every stage done. */
export function stageMarks(view: Pick<OneTaskView, "stage" | "status">): StageMark[] {
 if (view.stage === "done") return STAGES.map(() => "done");
 const at = STAGES.findIndex(entry => entry.stage === view.stage);
 return STAGES.map((_, index) => (index < at ? "done" : index > at ? "next" : view.status === "stopped" ? "stopped" : "current"));
}
export const STAGE_MARK_WORDS: Readonly<Record<StageMark, string>> = { done: "done", current: "now", stopped: "stopped here", next: "not yet" };

/** Where the task came from, as a person says it. A kind a newer Code adds (read as "unknown") is left out rather than guessed. */
export function sourceWords(kind: TaskSourceKind | "unknown"): string | undefined {
 return ({ web: "on the web", slack: "in Slack", linear: "in Linear", github: "on GitHub", api: "through the API" } as Record<string, string>)[kind];
}

/** Dollars with cents, tabular. */
export const usd = (value: number): string => "$" + value.toFixed(2);
/** "$0.62 of $5.00", or undefined when the view carried no cost (a malformed cost is left out, never guessed). */
export function moneyLine(cost: OneTaskView["cost"]): string | undefined {
 return cost === undefined ? undefined : `${usd(cost.spentUsd)} of ${usd(cost.limitUsd)}`;
}

/** The four proof words (7.2). */
export const PROOF_WORDS: Readonly<Record<ProofLevel, string>> = { proven: "Proven", partly_proven: "Partly proven", not_proven: "Not proven", could_not_run: "Couldn't check" };

const plural = (count: number, one: string, many: string): string => `${String(count)} ${count === 1 ? one : many}`;
/** The proof in one line: "Proven 3 of 3", "Not proven: no check covers 2 requirements". Counts come from the record's own requirements; the word is the record's level. */
export function proofLine(proof: ProofSummary): string {
 const total = proof.requirements.length, proven = proof.requirements.filter(item => item.status === "proven").length;
 if (proof.level === "not_proven" && total > 0 && proven === 0) return `Not proven: no check covers ${plural(total, "requirement", "requirements")}`;
 if (proof.level === "could_not_run") return total === 0 ? "Couldn't check" : `Couldn't check ${plural(total, "requirement", "requirements")}`;
 return total === 0 ? PROOF_WORDS[proof.level] : `${PROOF_WORDS[proof.level]} ${String(proven)} of ${String(total)}`;
}
/** "2 things not checked", or undefined when the list is empty. */
export const notCheckedLine = (items: readonly NotCheckedItem[]): string | undefined => (items.length === 0 ? undefined : `${plural(items.length, "thing", "things")} not checked`);

/** One check's result in plain words. Without a stored baseline Code sends `fail` for an old failure too: its `reason` says so. */
export const CHECK_WORDS: Readonly<Record<ProofCheck["result"], string>> = { pass: "Passed", fail: "Failed", failing_before: "Failing before", could_not_run: "Couldn't run" };
/** "Passed 4 · Failing before 1 · Couldn't run 0", in the order a reader looks for trouble last. */
export function checkCounts(checks: readonly ProofCheck[]): string {
 const count = (result: ProofCheck["result"]) => checks.filter(check => check.result === result).length;
 const parts = [`Passed ${String(count("pass"))}`];
 if (count("fail") > 0) parts.push(`Failed ${String(count("fail"))}`);
 if (count("failing_before") > 0) parts.push(`Failing before ${String(count("failing_before"))}`);
 parts.push(`Couldn't run ${String(count("could_not_run"))}`);
 return parts.join(" · ");
}

/** Who can fix a stop, said for this reader: "you" when the view says the move is this reader's, else the role in plain words. */
export function fixerWords(fixer: StopFixer, move: OneTaskView["move"]): string {
 if (move.who === "you") return "you";
 return ({ requester: "the person who asked", admin: "an admin", owner: "the company owner", rovara: "Rovara (it retries first)", outside: "someone outside Rovara, on GitHub" } as const)[fixer];
}

/** "Rovara tried twice." for a stop that carries its attempts; nothing for one or none. */
export function attemptsLine(attempts: number | undefined): string | undefined {
 if (attempts === undefined || attempts < 2) return undefined;
 return `Rovara tried ${attempts === 2 ? "twice" : `${String(attempts)} times`}.`;
}

/** A time as "25 min ago" under a day, else the date in the reader's zone (copy rule 4). The time is the view's `updatedAt`: when the thing happened, never when the page read it (rule 5). */
export function agoWords(iso: string, now: Date = new Date()): string {
 const at = Date.parse(iso);
 if (Number.isNaN(at)) return "";
 const minutes = Math.max(0, Math.round((now.getTime() - at) / 60_000));
 if (minutes < 1) return "just now";
 if (minutes < 60) return `${String(minutes)} min ago`;
 if (minutes < 24 * 60) return `${String(Math.round(minutes / 60))} h ago`;
 return new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** The proof line is worth showing beside the action: from Build on, or whenever the record has something in it. A plan waiting for approval has nothing proven yet, and says so by saying nothing. */
export const showsProof = (view: Pick<OneTaskView, "stage" | "proof">): boolean =>
 view.stage === "proof" || view.stage === "pull_request" || view.stage === "done" || view.proof.requirements.length > 0 || view.proof.checks.length > 0;
