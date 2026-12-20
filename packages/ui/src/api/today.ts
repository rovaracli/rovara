// Today (PLAN.md 7.4): one "Needs you" list, then Working, then Recently done. Every row is Code's row view for this reader (P1): the status word, the headline and the one primary action
// are Code's, never worked out here. It is built from ONE read, the person's task list (`/v1/app/sessions`, whose rows carry the row view): no per-row reads and no second count, so the page draws at once
// and the sidebar's number is this list's (W1211-01/02/09: the old count's extra reads made the page wait about 12 s and let the badge say 15 while the page said 0). A row with no view is not listed.
import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { statusWordOf, type TaskRowProof, type TaskRowView, type TaskViewAction, type TaskViewStatus } from "@agentx/contracts/web";
import { acceptWorkTasks, readTaskPage, waitsInLine, type ReadTask } from "./work-read.js";
import { createReadClient } from "./read-client.js";
import { useAppHost } from "../host.js";
import { homeExtras, type ApprovedBy } from "./home-extras.js";
import { quietMergeOf } from "./merge-quiet.js";
import { queueNoteLine, queueRowLine, type QueueRowLine } from "../text/queue-line.js";
import { MACHINE_START_WORDS } from "../text/machine-start.js";

/** How long a finished task stays under "Recently done". */
export const RECENTLY_DONE_DAYS = 7;
/** How often Today's page reads the list again while it is visible (PLAN.md 5.7: one batched read every 10 s; a hidden tab is not read, react-query's default). Only the Today page polls: the sidebar reads once. */
export const TODAY_REFRESH_MS = 10_000;
const DAY_MS = 864e5;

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
 /** The words of the button that opens the task for a merge that is not fully proven ("Review and merge"): Code's merge ask table. Absent: the action's own label. */
 openLabel?: string | undefined;
 /** The other actions Code offers (at most two), each opens the task at that action. */
 secondary?: readonly TaskViewAction[] | undefined;
 /** Cloud's session id and the view's version: what pressing the one action on the row sends. */
 sessionId?: string | undefined;
 version?: number | undefined;
 /** The proof of a row that waits to be merged (W1211 D5): Code's own counts, as the task page's proof summary has them. */
 proof?: TaskRowProof["counts"] | undefined;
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
 /** A waiting row only: Code's sentence for who it waits on and for what ("Waiting on Dana to approve the plan"), without its stop. */
 waitingOn?: string | undefined;
 /** A waiting row only: Code's "Remind the admins" action when this reader is offered it, and when the admins were last reminded. */
 remind?: TaskViewAction | undefined;
 remindedAt?: string | undefined;
 /** A question's answer options, when Code sends them (`needs.options`): the row shows them as buttons. Without them the row keeps "Answer the question". */
 answers?: readonly string[] | undefined;
 updatedAt: string;
 /** The task page. */
 to: string;
}
export interface Today {
 needsYou: TodayRow[];
 /** Queued and Working, newest first. */
 working: TodayRow[];
 /** "Waiting on others" (Code's `waiting`: a gate only someone else can decide), oldest first so the most stuck is on top. */
 waiting: TodayRow[];
 /** Finished in the last RECENTLY_DONE_DAYS days, newest first. */
 done: TodayRow[];
}

/** The task page of a row: the Cloud session when there is one, else Code's task address (which opens its session). */
export const taskPath = (task: Pick<ReadTask, "sessionId" | "taskId">): string => task.sessionId !== undefined ? "/app/sessions/" + encodeURIComponent(task.sessionId) : "/t/" + encodeURIComponent(task.taskId);

const lowerFirst = (value: string) => value.slice(0, 1).toLowerCase() + value.slice(1);
const WAIT_ASK: Readonly<Record<string, string>> = Object.freeze({ PLAN_APPROVAL: "Approve the plan", QUESTION: "Answer a question", REVIEW_FINDINGS: "Look at the review findings", RISK_ACCEPT: "Decide about a risk", TASK_LIMIT_REACHED: "Raise the limit or stop the task", TEAMMATE_REVIEW: "Review the pull request on GitHub" });
/** The first sentence of Code's headline, without its stop. */
const firstSentence = (headline: string): string | undefined => { const first = headline.trim().split(/(?<=[.!?])\s/u)[0]?.replace(/[.!?]$/u, "").trim(); return first === undefined || first === "" ? undefined : first; };
/** What a row asks, in a few words, from the gate or the stop Code sent. A merge names its pull request. */
export function askOf(view: TaskRowView, task: Pick<ReadTask, "pullRequests">): string | undefined {
 // A stop says what stopped in a few words (Code's `short`); its full cause is the line under it, said once (`rowOf`).
 if (view.status === "stopped") return view.stop === undefined ? "Stopped" : `Stopped: ${lowerFirst((view.stop.short ?? view.stop.cause).trim().replace(/\.$/u, ""))}`;
 if (view.status !== "needs_you") return undefined;
 const pull = openPull(task);
 // A pull request that is not fully proven asks for a review in Code's merge ask table's words, never "Merge" (`view.mergeAsk`); a fully proven one, or an older Code that sends none, keeps the routine ask.
 if (view.wait?.code === "READY_TO_MERGE") return view.mergeAsk !== undefined && !view.mergeAsk.oneTap ? view.mergeAsk.ask : pull === undefined ? "Merge the pull request" : `Merge pull request #${String(pull.number)}`;
 if (view.wait?.code === "TEAMMATE_REVIEW" && pull !== undefined) return `Review pull request #${String(pull.number)} on GitHub`;
 // A gate this table does not know (a newer Code's) asks in Code's own first sentence; the table is the one known leftover of "Code decides, Cloud renders" on this page.
 return view.wait === undefined ? undefined : WAIT_ASK[view.wait.code] ?? firstSentence(view.headline);
}
/** The sentence under the ask: Code's headline without the ask repeated at its start ("Approve the plan · 3 files" under "Approve the plan" reads "3 files"). */
export function bodyOf(headline: string, ask: string | undefined): string {
 const trimmed = headline.trim();
 if (ask === undefined || !trimmed.toLowerCase().startsWith(ask.toLowerCase())) return trimmed;
 return trimmed.slice(ask.length).replace(/^[\s.\u00b7:,-]+/u, "");
}

/** The row's open or draft pull request, from the task row itself (the row view carries none). */
const openPull = (task: Pick<ReadTask, "pullRequests">): { number: number; url: string } | undefined => {
 const pull = task.pullRequests.find(one => (one.state === "open" || one.state === "draft") && one.number !== undefined && one.url !== undefined);
 return pull === undefined ? undefined : { number: pull.number!, url: pull.url! };
};

const REMIND_ADMINS = /^task\.remind-admins$/u;
/** What a waiting row says of who it waits on (Code's headline, first sentence) and the Remind Code offers, if any: never worked out here. */
function waitingParts(view: TaskRowView): Pick<TodayRow, "waitingOn" | "remind" | "remindedAt"> {
 const waitingOn = firstSentence(view.headline), remind = [view.action, ...view.secondary].find(one => one !== undefined && REMIND_ADMINS.test(one.id) && one.allowed), at = view.adminWait?.lastRemindedAt;
 return { ...(waitingOn === undefined ? {} : { waitingOn }), ...(remind === undefined ? {} : { remind }), ...(at === undefined ? {} : { remindedAt: at }) };
}
function rowOf(task: ReadTask, view: TaskRowView): TodayRow {
 const extras = homeExtras(view), starting = (task.status === "STARTING" || extras.starting === true) && !waitsInLine(task) && view.status !== "needs_you" && view.status !== "stopped" && view.status !== "done";
 // The status word is Code's one vocabulary (`statusWordOf`: "Done · Merged", "Needs you", "Queued" ...); the one refinement is a working task whose machine is still starting.
 const word = starting ? "Starting" : statusWordOf(view);
 const ask = askOf(view, task), queue = view.status === "queued" || waitsInLine(task) ? queueRowLine(task) ?? queueNoteLine(extras.queue) : undefined, pull = openPull(task);
 // The line under the ask: a stop's cause (its headline only repeats it), the machine-start note, or Code's headline without the ask repeated at its start.
 const body = starting ? MACHINE_START_WORDS : view.status === "stopped" && view.stop !== undefined ? view.stop.cause.trim() : bodyOf(view.headline, ask);
 return {
  id: task.taskId, title: task.title, project: task.project, status: view.status, word, headline: body,
  ...(ask === undefined ? {} : { ask }),
  ...(view.action === undefined ? {} : { action: quietMergeOf(view.action, view.mergeAsk) }),
  ...(view.status === "waiting" ? waitingParts(view) : {}),
  ...(view.secondary.length === 0 ? {} : { secondary: view.secondary }),
  ...(view.wait?.code === "QUESTION" && extras.needs?.options !== undefined ? { answers: extras.needs.options } : {}),
  ...(extras.reason === undefined ? {} : { reason: extras.reason }),
  ...(extras.approvedBy === undefined ? {} : { approvedBy: extras.approvedBy }),
  // One press from Today only for a fully proven pull request (Code's merge ask table): anything else opens the task, where the proof and the accept tick are.
  ...(extras.direct === true && view.mergeAsk?.oneTap !== false ? { direct: true } : {}),
  ...(view.mergeAsk !== undefined && !view.mergeAsk.oneTap ? { openLabel: view.mergeAsk.openLabel } : {}),
  ...(queue === undefined ? {} : { queue }),
  ...(starting ? { starting: true } : {}),
  ...(task.sessionId === undefined ? {} : { sessionId: task.sessionId, version: view.version }),
  ...(pull === undefined ? {} : { pullRequest: pull }),
  ...(view.rowProof === undefined ? {} : { proof: view.rowProof.counts }),
  updatedAt: task.updatedAt, to: taskPath(task),
 };
}
const newestFirst = (a: TodayRow, b: TodayRow) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
const oldestFirst = (a: TodayRow, b: TodayRow) => Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
/** The order of "Needs you", so a cap of five always shows the best five: what this reader can decide now first, then merges (the fully proven first), then stops; newest first inside each. */
const needsRank = (row: TodayRow): number => row.status === "stopped" ? 2 : row.proof === undefined ? 0 : 1;
const fullyProven = (row: TodayRow): number => row.proof === undefined || (row.proof.notProven === 0 && row.proof.couldNotCheck === 0 && row.proof.failed === 0 && (row.proof.checking ?? 0) === 0) ? 0 : 1;

/** The three lists. A task the person cannot act on is never in "Needs you": a stop someone else must fix stays, because its row says who and offers "Ask an admin" (PLAN.md 5.3). A row with no view is left out. */
export function todayOf(tasks: readonly ReadTask[], now: Date): Today {
 const needsYou: TodayRow[] = [], working: TodayRow[] = [], waiting: TodayRow[] = [], done: TodayRow[] = [];
 for (const task of tasks) {
  const view = task.view;
  if (view === undefined) continue;
  const row = rowOf(task, view);
  if (view.status === "needs_you" || view.status === "stopped") needsYou.push(row);
  else if (view.status === "done") { if (now.getTime() - Date.parse(task.updatedAt) < RECENTLY_DONE_DAYS * DAY_MS) done.push(row); }
  else if (view.status === "waiting") waiting.push(row);
  else working.push(row);
 }
 needsYou.sort((a, b) => needsRank(a) - needsRank(b) || (needsRank(a) === 1 ? fullyProven(a) - fullyProven(b) : 0) || newestFirst(a, b));
 return { needsYou, working: working.sort(newestFirst), waiting: waiting.sort(oldestFirst), done: done.sort(newestFirst) };
}

/**
 * How many rows Today asks Code for. Today draws at most MOST_ROWS (20) of a list and Code spends about 150 ms a row on the list's row views, so the page of 50 took 7 to 8 s on beta (12-14); 20 rows come back in about 3 s.
 * Sent as `?limit=` on the task list (Cloud caps it at 50). The Tasks page and the other readers of the list keep the page of 50.
 */
export const TODAY_LIST_ROWS = 20;
/**
 * Today's own read of the list, under its own key: the Tasks page and the sidebar's active list read the page of 50 under ["work", "tasks"], and a shorter page must never replace theirs (or theirs Today's).
 * The key still starts with ["work", "tasks"], so a decision settled in place, "any work read is stale" and "the list is being read" reach it as they did.
 */
export const TODAY_TASKS_KEY = ["work", "tasks", "today"] as const;
export function useTodayTasks(enabled = true, /** Today's page reads the list again on this interval while visible (react-query does not read a hidden tab). */ refetchInterval?: number) {
 const host = useAppHost(), api = useMemo(() => createReadClient(host), [host]), query = useQueryClient();
 return useQuery({
  queryKey: TODAY_TASKS_KEY, retry: false, enabled, ...(refetchInterval === undefined ? {} : { refetchInterval }),
  queryFn: async () => acceptWorkTasks(query.getQueryData<ReadTask[]>(TODAY_TASKS_KEY), (await api.get("/v1/app/sessions?limit=" + String(TODAY_LIST_ROWS), { parse: readTaskPage })).tasks),
 });
}

/**
 * Today's lists from the one task-list read. `poll` (the Today page only) reads it again every TODAY_REFRESH_MS while visible; the sidebar reads it once and shares the result.
 * `count` is the one "Needs you" number the sidebar says too: the length of this list, so the two can never differ.
 */
export function useToday(enabled = true, poll = false) {
 const tasks = useTodayTasks(enabled, poll ? TODAY_REFRESH_MS : undefined);
 const today = useMemo(() => tasks.data === undefined ? undefined : todayOf(tasks.data, new Date()), [tasks.data]);
 return { today, count: today?.needsYou.length, tasks };
}
