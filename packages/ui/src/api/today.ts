// Today (PLAN.md 7.4): one "Needs you" list, then Working, then Recently done. Every row is Code's task view for this reader (P1): the status word, the headline and the one primary action
// are Code's, never worked out here. It is built from ONE read, the person's task list (`/v1/app/sessions`, whose rows carry the view): no per-row reads, so the page can draw at once.
// Ship order: a Code that does not send the view yet still gets the "Needs you" it had. While any row lacks a view, the old count (useNeedsYou: the decision cards, Home cards and lessons too)
// says what needs the person, and its rows without a view are listed under "Needs you" in its words. Nothing is listed with a status Cloud made up.
import { useMemo, useState } from "react";
import type { OneTaskView, TaskViewAction, TaskViewStatus } from "@agentx/contracts/web";
import { useNeedsYou, type NeedsYou } from "./needs-you.js";
import { useWorkTasks, waitsInLine, type ReadTask } from "./work-read.js";
import { homeExtras, type ApprovedBy } from "./home-extras.js";
import { taskMerged } from "./task-merged.js";
import { queueNoteLine, queueRowLine, type QueueRowLine } from "../text/queue-line.js";
import { MACHINE_START_WORDS } from "../text/machine-start.js";

/** How long a finished task stays under "Recently done". */
export const RECENTLY_DONE_DAYS = 7;
/** How often Today's page reads the list again while it is visible (PLAN.md 5.7: one batched read every 10 s; a hidden tab is not read, react-query's default). Only the Today page polls: the sidebar reads once. */
export const TODAY_REFRESH_MS = 10_000;
/** While a row lacks a view (an older Code: its list re-reads each running task, and the old count reads three more lists), the Today page reads again only this often. */
export const TODAY_LEGACY_REFRESH_MS = 30_000;
const DAY_MS = 864e5;

/** The six status words, as a person reads them (PLAN.md 5.3, D8). Done carries its outcome. */
export const STATUS_WORDS: Readonly<Record<TaskViewStatus, string>> = Object.freeze({ queued: "Queued", working: "Working", needs_you: "Needs you", waiting: "Waiting on someone", done: "Done", stopped: "Stopped" });
const OUTCOME_WORDS: Readonly<Record<string, string>> = Object.freeze({ merged: "Merged", answered: "Answered", closed: "Closed" });
const PROOF_WORDS: Readonly<Record<string, string>> = Object.freeze({ proven: "Proven", partly_proven: "Partly proven", not_proven: "Not proven", could_not_run: "Couldn't check" });

/** The four proof states a merge row counts (mocks 12-11 frame 01): Proven, Not proven, Couldn't check, Failed. */
export interface ProofCounts { proven: number; notProven: number; couldNotCheck: number; failed: number }
export interface TodayRow {
 id: string;
 /** What is asked, in a few words ("Approve the plan", "Merge pull request #41", "Stopped: the pull request conflicts with main"): from the gate or stop Code sent. Absent on a row that asks nothing. */
 ask?: string | undefined;
 /** Why it came to this reader (Code's sentence, when it sends one). */
 reason?: string | undefined;
 /** Who decided (the Tasks list says who can decide; Home does not). */
 approvedBy?: ApprovedBy | undefined;
 /** A task waiting in line: its place and why, as one line. */
 queue?: QueueRowLine | undefined;
 /** The machine is starting: the row counts under Running and says "Starting". */
 starting?: boolean | undefined;
 /** The one action may be pressed on the row (Code says it is low risk); else it opens the task. */
 direct?: boolean | undefined;
 /** The other actions Code offers (at most two), each opens the task at that action. */
 secondary?: readonly TaskViewAction[] | undefined;
 proofCounts?: ProofCounts | undefined;
 /** Cloud's session id and the view's version: what pressing the one action on the row sends. */
 sessionId?: string | undefined;
 version?: number | undefined;
 /** The pull request this row asks about, for its address. */
 pullRequest?: { number: number; url: string } | undefined;
 title: string;
 project: string;
 status: TaskViewStatus;
 /** The status word, with the outcome for a finished task ("Done · Merged"). */
 word: string;
 headline: string;
 /** The one primary action Code offers this reader, if any. */
 action?: TaskViewAction | undefined;
 /** A question's answer options, when Code sends them (`needs.options`): the row shows them as buttons. Without them the row keeps "Answer the question". */
 answers?: readonly string[] | undefined;
 /** The proof in one line, on a row that asks for a merge ("Proven 2 of 2 · 1 not checked"). */
 proofLine?: string | undefined;
 updatedAt: string;
 /** The task page. */
 to: string;
}
export interface Today {
 needsYou: TodayRow[];
 /** Queued, Working and Waiting on someone, newest first. */
 working: TodayRow[];
 /** How many of `working` wait on someone else. */
 waitingOnSomeone: number;
 /** Finished in the last RECENTLY_DONE_DAYS days, newest first. */
 done: TodayRow[];
 /** What "Needs you" counts that no row here shows: the old count's decision cards, Home cards and lessons, while a row lacks a view. 0 once every row has one. */
 more: number;
}

/** The task page of a row: the Cloud session when there is one, else Code's task address (which opens its session). */
export const taskPath = (task: Pick<ReadTask, "sessionId" | "taskId">): string => task.sessionId !== undefined ? "/app/sessions/" + encodeURIComponent(task.sessionId) : "/t/" + encodeURIComponent(task.taskId);

/** The proof in one line, from the proof record: "Proven 2 of 2 · 1 not checked". Empty when there is nothing to say. */
export function proofLine(view: Pick<OneTaskView, "proof">): string | undefined {
 const { level, requirements, notChecked } = view.proof, proven = requirements.filter(requirement => requirement.status === "proven").length;
 const parts = [requirements.length === 0 ? PROOF_WORDS[level] : `${PROOF_WORDS[level] ?? "Proof"} ${String(proven)} of ${String(requirements.length)}`];
 if (notChecked.length > 0) parts.push(`${String(notChecked.length)} not checked`);
 return parts.filter((part): part is string => part !== undefined && part !== "").join(" · ") || undefined;
}

/** A row with no view that the old reading says needs the person: its own words ("Approve the plan"), as the Work page says them. */
function legacyRow(task: ReadTask, need: string | undefined, line: string): TodayRow {
 return { id: task.taskId, title: task.title, project: task.project, status: "needs_you", word: "Needs you", headline: need === undefined ? line : line === "" ? need : `${need} · ${line}`, updatedAt: task.updatedAt, to: taskPath(task) };
}

/** The proof as four counts: requirements proven and not proven, what could not be checked, and checks that failed. Undefined when there is nothing to count. */
export function proofCounts(view: Pick<OneTaskView, "proof">): ProofCounts | undefined {
 const { requirements, checks, notChecked } = view.proof;
 const counts = { proven: requirements.filter(one => one.status === "proven").length, notProven: requirements.filter(one => one.status === "not_proven").length, couldNotCheck: notChecked.length + requirements.filter(one => one.status === "not_checked").length, failed: checks.filter(check => check.result === "fail" || check.result === "failing_before").length };
 return counts.proven + counts.notProven + counts.couldNotCheck + counts.failed === 0 ? undefined : counts;
}

const lowerFirst = (value: string) => value.slice(0, 1).toLowerCase() + value.slice(1);
const WAIT_ASK: Readonly<Record<string, string>> = Object.freeze({ PLAN_APPROVAL: "Approve the plan", QUESTION: "Answer a question", REVIEW_FINDINGS: "Look at the review findings", RISK_ACCEPT: "Decide about a risk", TASK_LIMIT_REACHED: "Raise the limit or stop the task", TEAMMATE_REVIEW: "Review the pull request on GitHub" });
/** What a row asks, in a few words, from the gate or the stop Code sent. A merge names its pull request. */
export function askOf(view: OneTaskView): string | undefined {
 if (view.status === "stopped") return view.stop === undefined ? "Stopped" : `Stopped: ${lowerFirst(view.stop.cause.trim().replace(/\.$/u, ""))}`;
 if (view.status !== "needs_you") return undefined;
 const pull = view.prs.find(one => one.state === "open" || one.state === "draft");
 if (view.wait?.code === "READY_TO_MERGE") return pull === undefined ? "Merge the pull request" : `Merge pull request #${String(pull.number)}`;
 if (view.wait?.code === "TEAMMATE_REVIEW" && pull !== undefined) return `Review pull request #${String(pull.number)} on GitHub`;
 return view.wait === undefined ? undefined : WAIT_ASK[view.wait.code];
}
/** The sentence under the ask: Code's headline without the ask repeated at its start ("Approve the plan · 3 files" under "Approve the plan" reads "3 files"). */
export function bodyOf(headline: string, ask: string | undefined): string {
 const trimmed = headline.trim();
 if (ask === undefined || !trimmed.toLowerCase().startsWith(ask.toLowerCase())) return trimmed;
 return trimmed.slice(ask.length).replace(/^[\s.\u00b7:,-]+/u, "");
}

function rowOf(task: ReadTask, view: OneTaskView): TodayRow {
 const extras = homeExtras(view), starting = (task.status === "STARTING" || extras.starting === true) && !waitsInLine(task) && view.status !== "needs_you" && view.status !== "stopped" && view.status !== "done";
 const word = view.status === "done" && view.outcome !== undefined ? `${STATUS_WORDS.done} · ${OUTCOME_WORDS[view.outcome] ?? ""}` : starting ? "Starting" : view.status === "queued" ? "Waiting to start" : STATUS_WORDS[view.status];
 const merging = view.wait?.code === "READY_TO_MERGE" || view.prs.some(pr => pr.state === "open");
 const ask = askOf(view), queue = view.status === "queued" || waitsInLine(task) ? queueRowLine(task) ?? queueNoteLine(extras.queue) : undefined, pull = view.prs.find(one => one.state === "open" || one.state === "draft"), counts = view.status === "needs_you" && merging ? proofCounts(view) : undefined;
 return {
  id: task.taskId, title: view.title.trim() === "" ? task.title : view.title, project: view.project.name, status: view.status, word, headline: starting ? MACHINE_START_WORDS : bodyOf(view.headline, ask),
  ...(ask === undefined ? {} : { ask }),
  ...(view.action === undefined ? {} : { action: view.action }),
  ...(view.secondary.length === 0 ? {} : { secondary: view.secondary }),
  ...(view.status === "needs_you" && merging ? { proofLine: proofLine(view) } : {}),
  ...(counts === undefined ? {} : { proofCounts: counts }),
  ...(view.wait?.code === "QUESTION" && extras.needs?.options !== undefined ? { answers: extras.needs.options } : {}),
  ...(extras.reason === undefined ? {} : { reason: extras.reason }),
  ...(extras.approvedBy === undefined ? {} : { approvedBy: extras.approvedBy }),
  ...(extras.direct === true ? { direct: true } : {}),
  ...(queue === undefined ? {} : { queue }),
  ...(starting ? { starting: true } : {}),
  ...(task.sessionId === undefined ? {} : { sessionId: task.sessionId, version: view.version }),
  ...(pull === undefined ? {} : { pullRequest: { number: pull.number, url: pull.url } }),
  updatedAt: view.updatedAt, to: taskPath(task),
 };
}
const newestFirst = (a: TodayRow, b: TodayRow) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt);

/**
 * The three lists. A task the person cannot act on is never in "Needs you": a stop someone else must fix stays, because its row says who and offers "Ask an admin" (PLAN.md 5.3).
 * `legacy` is the old count, read only while a row lacks a view: its rows without a view join "Needs you", and what it counts beyond rows is `more`. A row with no view it does not list is left out.
 */
export function todayOf(tasks: readonly ReadTask[], now: Date, legacy?: NeedsYou): Today {
 const needsYou: TodayRow[] = [], working: TodayRow[] = [], done: TodayRow[] = [];
 const asked = new Map((legacy?.rows ?? []).filter(row => row.task.view === undefined).map(row => [row.id, row] as const));
 for (const task of tasks) {
  const view = task.view;
  if (view === undefined) {
   const old = asked.get(task.taskId);
   if (old !== undefined) needsYou.push(legacyRow(task, old.need, old.line));
   continue;
  }
  const row = rowOf(task, view);
  if (view.status === "needs_you" || view.status === "stopped") needsYou.push(row);
  else if (view.status === "done") { if (now.getTime() - Date.parse(view.updatedAt) < RECENTLY_DONE_DAYS * DAY_MS) done.push(row); }
  else working.push(row);
 }
 // Needs you: what this reader can act on now first (a gate), then stops; newest first within each.
 needsYou.sort((a, b) => Number(a.status === "stopped") - Number(b.status === "stopped") || newestFirst(a, b));
 const more = legacy === undefined ? 0 : Math.max(0, legacy.count - legacy.rows.length);
 return { needsYou, working: working.sort(newestFirst), waitingOnSomeone: working.filter(row => row.status === "waiting").length, done: done.sort(newestFirst), more };
}

/**
 * Whether any row still lacks Code's task view and could still need a person. A finished task (closed, cancelled, merged, succeeded, failed or interrupted) has no view and nothing to ask, so it never brings the old reads in.
 */
export function lackingView(tasks: readonly ReadTask[] | undefined): boolean {
 const finished = new Set<string | undefined>(["CLOSED", "CANCELLED", "SUCCEEDED", "FAILED", "INTERRUPTED"]);
 return tasks?.some(task => task.view === undefined && !finished.has(task.status) && !taskMerged(task)) ?? false;
}

/**
 * Today's lists from the one task-list read. `poll` (the Today page only) reads it again every TODAY_REFRESH_MS while visible; the sidebar reads it once and shares the result.
 * `count` is the one "Needs you" number the sidebar says too. While a row lacks a view, the old count's reads join in (and only then), and the lists wait for them.
 */
export function useToday(enabled = true, poll = false) {
 const [legacy, setLegacy] = useState(false);
 const tasks = useWorkTasks(enabled, poll ? (legacy ? TODAY_LEGACY_REFRESH_MS : TODAY_REFRESH_MS) : undefined);
 // A finished task has no view (Code sends none for it) and nothing to ask: only a row that could still need a person brings the old reads in.
 const lacking = lackingView(tasks.data);
 if (lacking !== legacy) setLegacy(lacking);
 const old = useNeedsYou(enabled && lacking);
 const today = useMemo(() => tasks.data === undefined || (lacking && old.needs === undefined) ? undefined : todayOf(tasks.data, new Date(), lacking ? old.needs : undefined), [tasks.data, lacking, old.needs]);
 return { today, count: today === undefined ? undefined : today.needsYou.length + today.more, tasks };
}
