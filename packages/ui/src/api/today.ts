// Today (PLAN.md 7.4): one "Needs you" list, then Working, then Recently done. Every row is Code's task view for this reader (P1): the status word, the headline and the one primary action
// are Code's, never worked out here. It is built from ONE read, the person's task list (`/v1/app/sessions`, whose rows carry the view): no per-row reads, so the page can draw at once.
import { useMemo } from "react";
import type { OneTaskView, TaskViewAction, TaskViewStatus } from "@agentx/contracts/web";
import { useWorkTasks, type ReadTask } from "./work-read.js";

/** How long a finished task stays under "Recently done". */
export const RECENTLY_DONE_DAYS = 7;
/** How often the list is read again while the page is visible (PLAN.md 5.7: one batched read every 10 s; a hidden tab is not read, react-query's default). */
export const TODAY_REFRESH_MS = 10_000;
const DAY_MS = 864e5;

/** The six status words, as a person reads them (PLAN.md 5.3, D8). Done carries its outcome. */
export const STATUS_WORDS: Readonly<Record<TaskViewStatus, string>> = Object.freeze({ queued: "Queued", working: "Working", needs_you: "Needs you", waiting: "Waiting on someone", done: "Done", stopped: "Stopped" });
const OUTCOME_WORDS: Readonly<Record<string, string>> = Object.freeze({ merged: "Merged", answered: "Answered", closed: "Closed" });
const PROOF_WORDS: Readonly<Record<string, string>> = Object.freeze({ proven: "Proven", partly_proven: "Partly proven", not_proven: "Not proven", could_not_run: "Couldn't check" });

export interface TodayRow {
 id: string;
 title: string;
 project: string;
 status: TaskViewStatus;
 /** The status word, with the outcome for a finished task ("Done · Merged"). */
 word: string;
 headline: string;
 /** The one primary action Code offers this reader, if any. */
 action?: TaskViewAction | undefined;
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
 /** Tasks whose row carries no task view (a Code that does not send it yet): listed by title only, with no status word, never one Cloud made up. */
 unread: TodayRow[];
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

function rowOf(task: ReadTask, view: OneTaskView): TodayRow {
 const word = view.status === "done" && view.outcome !== undefined ? `${STATUS_WORDS.done} · ${OUTCOME_WORDS[view.outcome] ?? ""}` : STATUS_WORDS[view.status];
 const merging = view.wait?.code === "READY_TO_MERGE" || view.prs.some(pr => pr.state === "open");
 return {
  id: task.taskId, title: view.title.trim() === "" ? task.title : view.title, project: view.project.name, status: view.status, word, headline: view.headline,
  ...(view.action === undefined ? {} : { action: view.action }),
  ...(view.status === "needs_you" && merging ? { proofLine: proofLine(view) } : {}),
  updatedAt: view.updatedAt, to: taskPath(task),
 };
}
const newestFirst = (a: TodayRow, b: TodayRow) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt);

/** The three lists. A task the person cannot act on is never in "Needs you": a stop someone else must fix stays, because its row says who and offers "Ask an admin" (PLAN.md 5.3). */
export function todayOf(tasks: readonly ReadTask[], now: Date): Today {
 const needsYou: TodayRow[] = [], working: TodayRow[] = [], done: TodayRow[] = [], unread: TodayRow[] = [];
 for (const task of tasks) {
  const view = task.view;
  if (view === undefined) {
   if (now.getTime() - Date.parse(task.updatedAt) < RECENTLY_DONE_DAYS * DAY_MS) unread.push({ id: task.taskId, title: task.title, project: task.project, status: "working", word: "", headline: "", updatedAt: task.updatedAt, to: taskPath(task) });
   continue;
  }
  const row = rowOf(task, view);
  if (view.status === "needs_you" || view.status === "stopped") needsYou.push(row);
  else if (view.status === "done") { if (now.getTime() - Date.parse(view.updatedAt) < RECENTLY_DONE_DAYS * DAY_MS) done.push(row); }
  else working.push(row);
 }
 // Needs you: what this reader can act on now first (a gate), then stops; newest first within each.
 needsYou.sort((a, b) => Number(a.status === "stopped") - Number(b.status === "stopped") || newestFirst(a, b));
 return { needsYou, working: working.sort(newestFirst), waitingOnSomeone: working.filter(row => row.status === "waiting").length, done: done.sort(newestFirst), unread: unread.sort(newestFirst) };
}

/** Today's lists from the one task-list read, read again every TODAY_REFRESH_MS while the page is visible. `count` is the one "Needs you" number the sidebar says too. */
export function useToday(enabled = true) {
 const tasks = useWorkTasks(enabled, TODAY_REFRESH_MS);
 const today = useMemo(() => tasks.data === undefined ? undefined : todayOf(tasks.data, new Date()), [tasks.data]);
 return { today, count: today?.needsYou.length, tasks };
}
