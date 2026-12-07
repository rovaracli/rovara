// The stop record of a task Code has blocked, read the one way every surface reads it (the Now bar's card, the notice at the top): Code's own `blocked` (its reason, next step, moves and failed checks) when the task read has it,
// else the workflow's raw block reason. It never comes out blank. Code adds fields to `blocked` over time (kind, primary, detail, keepGoing); they are read when present and an older Code simply has none of them.
import { plainFailure } from "../../text/failure-words.js";
import { taskWords } from "../../text/task-words.js";

/** What the page needs of a task to read its stop. `blocked` and `workflow.stop` are Code's (typed loosely here: a field a newer Code adds is read only when it is the shape expected). */
export interface StopFacts {
 status?: string | undefined; closedAt?: unknown; hasThread?: boolean | undefined;
 workflow?: { state?: string | undefined; stage?: string | undefined; blockReason?: string | undefined; stop?: { limit?: string | undefined } | undefined } | undefined;
 blocked?: Readonly<Record<string, unknown>> | undefined;
}
export interface StopRecord {
 /** Code's kind of stop (`plan_format`, `checks_failed`, `paused_at_limit`, ...), when it sent one. A kind this build does not know reads like none. */
 kind: string | undefined;
 /** The one sentence that says why. Never empty. */
 reason: string;
 /** What to do next, in words. */
 next: string | undefined;
 /** The moves Code names, the main one first. */
 actions: readonly string[];
 /** The failed checks and the last lines of their output. */
 detail: ReadonlyArray<{ label: string | undefined; output: string | undefined }>;
 /** The task is paused at its own limit and waits for "Keep going": not failed, nothing to retry. */
 paused: boolean;
 /** Who has to answer "Keep going", when Code says and the viewer may answer it (a viewer who may not is told who can by the next step, so the line is not said twice). Code names only the task's owner. */
 answerer: "task_owner" | undefined;
}

/** Every kind of stop Code names (code-api `BLOCKED_KINDS`). */
export const STOP_KINDS = ["plan_format", "checks_failed", "check_disputed", "review_block", "paused_at_limit", "step_failed", "setup", "needs_reapproval"] as const;
/** The typed limits Code holds a BLOCKED workflow at as "paused at its limit" (its `pausedAtLimit`, keep-going.ts): a pause, not a failure. Read from the typed word, never from the stop's sentence. */
export const PAUSED_AT_LIMIT_STOPS: ReadonlySet<string> = new Set(["keep_going", "planning", "task", "project_task"]);
/** What a person who is neither the task's owner nor a co-owner reads in place of Code's "Choose Keep going ...": they may do neither. */
export const PAUSED_NOT_YOURS_WORDS = "The task's owner or a co-owner can choose Keep going or close it.";
/** What the card says when Code gave no reason at all and the workflow has none either. */
export const NO_REASON_WORDS = "This task is blocked and needs you. Rovara didn't say why.";
export const NO_NEXT_WORDS = "Retry the step if you can, or close the task.";

const str = (value: unknown): string | undefined => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined);
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Whether the task is blocked and still open (a closed or cancelled task is at no step, whatever workflow state it kept). */
export const isOpenBlocked = (task: StopFacts | undefined): boolean =>
 task?.workflow?.state === "BLOCKED" && task.status !== "CLOSED" && task.status !== "CANCELLED" && task.closedAt === undefined;

/** The stop record of a blocked task, or undefined for a task that is not blocked. */
export function stopRecordOf(task: StopFacts | undefined, mayAnswer = true): StopRecord | undefined {
 if (task === undefined || !isOpenBlocked(task)) return undefined;
 const blocked: Readonly<Record<string, unknown>> = isObject(task.blocked) ? task.blocked : {};
 const kindWord = str(blocked["kind"]), kind = kindWord !== undefined && (STOP_KINDS as readonly string[]).includes(kindWord) ? kindWord : undefined;
 const limit = task.workflow?.stop?.limit, paused = kind === "paused_at_limit" || (limit !== undefined && PAUSED_AT_LIMIT_STOPS.has(limit));
 const raw = str(task.workflow?.blockReason);
 const fallback = raw === undefined ? undefined : plainFailure(taskWords(raw.split(/\r?\n/u)[0] ?? raw, task.hasThread === true)).words;
 const reason = str(blocked["reason"]) ?? fallback ?? (paused ? "This task is paused at its limit." : NO_REASON_WORDS);
 const given = Array.isArray(blocked["actions"]) ? (blocked["actions"] as unknown[]).filter((id): id is string => typeof id === "string" && id !== "") : [];
 const primary = str(blocked["primary"]);
 // A limit Rovara could not read has one main move: ask again. It comes first whatever order Code named the moves in.
 const first = primary !== undefined && given.includes(primary) ? primary : given.includes("check_again") ? "check_again" : undefined;
 const actions = first !== undefined ? [first, ...given.filter(id => id !== first)] : given;
 const detailed = Array.isArray(blocked["detail"]) ? (blocked["detail"] as unknown[]).filter(isObject).map(item => ({ label: str(item["label"]), output: str(item["output"]) })).filter(item => item.label !== undefined || item.output !== undefined) : [];
 const failed = isObject(blocked["failedCheck"]) ? { label: str(blocked["failedCheck"]["name"]), output: str(blocked["failedCheck"]["output"]) } : undefined;
 const detail = detailed.length > 0 ? detailed : failed !== undefined && (failed.label !== undefined || failed.output !== undefined) ? [failed] : [];
 const keepGoing = isObject(blocked["keepGoing"]) ? str(blocked["keepGoing"]["answerer"]) : undefined;
 const next = paused && !mayAnswer ? PAUSED_NOT_YOURS_WORDS : str(blocked["next"]) ?? (paused ? "Choose Keep going to add more, or close the task." : undefined);
 return { kind, reason, next, actions, detail, paused, answerer: paused && mayAnswer && keepGoing === "task_owner" ? keepGoing : undefined };
}

/** The moves the server lists for the person, without Retry while the task is paused at its limit: there is nothing to retry (Keep going or Close is its answer), whatever an older Cloud lists. */
export const withoutRetryWhilePaused = (actions: readonly string[], task: StopFacts | undefined): readonly string[] => stopRecordOf(task)?.paused === true ? actions.filter(id => id !== "retry") : actions;

/** What a retry says while it starts, by the step that was blocked. */
const RETRYING: Record<string, string> = { UNDERSTAND: "Retrying the questions…", PLAN: "Retrying planning…", PLAN_CRITIQUE: "Retrying the plan check…", IMPLEMENT: "Retrying the coding…", VERIFY: "Running the checks again…", REVIEW: "Retrying the review…", PULL_REQUEST: "Retrying the pull request…" };
export const retryingWords = (stage: string | undefined): string => (stage === undefined ? undefined : RETRYING[stage]) ?? "Retrying the step…";
/** The label of the Retry button, by the step that was blocked. */
const RETRY_LABEL: Record<string, string> = { PLAN: "Retry planning", PLAN_CRITIQUE: "Retry the plan check", IMPLEMENT: "Retry coding", VERIFY: "Run the checks again", REVIEW: "Retry the review", PULL_REQUEST: "Retry the pull request" };
export const retryLabelFor = (stage: string | undefined): string => (stage === undefined ? undefined : RETRY_LABEL[stage]) ?? "Retry the step";
