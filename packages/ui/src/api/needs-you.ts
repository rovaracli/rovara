/**
 * "Needs you", one list for Home, Inbox and the sidebar's Home badge. It is built from the same reads each of them already makes, so the three never disagree:
 * the person's own tasks that are asking for them (a decision card, an Understand question, a stopped or failed task, a spec to review, a pull request waiting for them),
 * Code's own Home cards that are not about one of those tasks, the cards Code's Home counted beyond the ones it sent, and each project's lessons waiting for review.
 * A card about a task already in the list is that task, not a second item.
 */
import { useMemo, useState } from "react";
import type { LessonInboxBatch } from "@agentx/contracts/code-contract-v0";
import { useHome, type ReadHomeCard } from "./home.js";
import { useDecisions } from "./decisions-read.js";
import { useLessonInbox } from "./learned-read.js";
import { useWorkTasks, workRows, type ReadTask, type WorkRow } from "./work-read.js";
import type { ReadDecision } from "./decisions.js";
import { ApiError } from "./errors.js";

export interface NeedsYou {
 /** The person's tasks that ask for them, in the Work page's order. */
 rows: WorkRow[];
 /** Code's Home cards about something that is not one of those tasks (a card for a task is the task's row). */
 cards: ReadHomeCard[];
 /** Cards Code's Home counted but did not send (it sends a fixed number). */
 hidden: number;
 /** Projects with lessons waiting for review. */
 batches: LessonInboxBatch[];
 /**
  * Pending decision cards no row carries: about a task beyond the task list's first page (Work reads one page; Code's slow list, 2026-12-04), or about no task. Home draws every pending card,
  * so each one is counted once, never dropped from the number because its task was not on the page.
  */
 decisions: ReadDecision[];
 /** The number every screen says: rows, cards, hidden cards, decisions no row carries and batches. */
 count: number;
}
const covered = (rows: readonly WorkRow[], sessionId: string | undefined): boolean => sessionId !== undefined && rows.some(row => row.task.sessionId === sessionId);

export function needsYouOf({ tasks, decisions, homeCards, homeTotal, batches, now }: { tasks: readonly ReadTask[]; decisions: readonly ReadDecision[]; homeCards: readonly ReadHomeCard[]; homeTotal: number; batches: readonly LessonInboxBatch[]; now: Date }): NeedsYou {
 const rows = workRows(tasks, decisions, now).filter(row => row.group === "you");
 const cards = homeCards.filter(card => !covered(rows, card.sessionId));
 // Cards beyond the ones Code sent can't be matched to a task: they are counted as sent. A task's row and its card are one item, so only the unsent remainder is added.
 const hidden = Math.max(0, homeTotal - homeCards.length);
 const carried = new Set(rows.flatMap(row => row.decision === undefined ? [] : [row.decision.card.id]));
 const unpaired = decisions.filter(decision => decision.card.status === "pending" && !carried.has(decision.card.id));
 return { rows, cards, hidden, batches: [...batches], decisions: unpaired, count: rows.length + cards.length + hidden + unpaired.length + batches.length };
}

/** The decision cards waiting on the person, the one that started waiting most recently first (an old test task never sits above today's, G1204-107). Equal times keep the order Code sent. */
export const newestDecisionsFirst = (decisions: readonly ReadDecision[]): ReadDecision[] => [...decisions].sort((a, b) => Date.parse(b.card.createdAt) - Date.parse(a.card.createdAt) || 0);
/** The Home cards that still show as Home's own cards: a task that has a decision card or an open question is shown by that card, so its Home card is not drawn a second time. */
export function homeCardsToDraw(cards: readonly ReadHomeCard[], rows: readonly WorkRow[]): ReadHomeCard[] {
 return cards.filter(card => !rows.some(row => row.task.sessionId !== undefined && row.task.sessionId === card.sessionId && (row.decision !== undefined || row.need === "Answer questions")));
}

/** The rows Home draws as plain lines (the ones its decision cards, questions and Home cards do not already show). */
export function otherRowsToDraw(rows: readonly WorkRow[], homeCards: readonly ReadHomeCard[]): WorkRow[] {
 return rows.filter(row => row.decision === undefined && row.need !== "Answer questions" && !homeCards.some(card => card.sessionId !== undefined && card.sessionId === row.task.sessionId));
}

/** A task list that failed for a reason other than "this install does not serve it" (404, or Cloud's 501 NOT_ON_CODE_YET): that one is not an error the person can act on, any other is. */
export const tasksUnread = (tasks: { isError: boolean; error: unknown }): boolean => tasks.isError && !(tasks.error instanceof ApiError && (tasks.error.status === 404 || tasks.error.status === 501));

/**
 * The count and the lists, once the reads behind them have settled (a read that failed counts as empty, and its screen says so). `ready` is false until then, so a badge never flashes a partial number.
 * After that the list is steady (G1204-78): it changes only when none of the three reads is in flight, so a read that has landed before the others (a new Home total beside an old task list) never shows as
 * a number of its own, and a read that fails keeps the answer it last had instead of counting as empty.
 */
export function useNeedsYou(enabled = true) {
 const tasks = useWorkTasks(enabled), decisions = useDecisions(enabled), home = useHome(enabled), lessons = useLessonInbox(enabled);
 // Lessons do not hold the number back: they are a slow read of their own, and the projects' batches join the count as soon as they arrive.
 // Once the three reads have settled once the list stays: a read that is tried again (after an error it reads as pending again) must not make the screens that draw it come and go.
 const [settled, setSettled] = useState(false), [steady, setSteady] = useState<NeedsYou | undefined>(undefined);
 if (!settled && enabled && !tasks.isPending && !decisions.isPending && !home.isPending) setSettled(true);
 // A failed read keeps the data it last had (react-query holds it), so it still counts: only a read that never answered counts as empty.
 const candidate = useMemo<NeedsYou | undefined>(() => settled ? needsYouOf({
  tasks: tasks.data ?? [], decisions: decisions.data ?? [], homeCards: home.data?.cards ?? [], homeTotal: home.data?.total ?? 0,
  batches: lessons.data?.state === "on" ? lessons.data.batches : [], now: new Date(),
 }) : undefined, [settled, tasks.data, decisions.data, home.data, lessons.data]);
 const inFlight = tasks.isFetching || decisions.isFetching || home.isFetching;
 let needs = steady;
 if (candidate !== undefined && candidate !== steady && (steady === undefined || !inFlight)) { needs = candidate;setSteady(candidate); }
 return { needs, ready: needs !== undefined, tasks, decisions, home, lessons };
}
