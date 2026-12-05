/**
 * "Needs you", one list for Home, Inbox and the sidebar's Home badge. It is built from the same reads each of them already makes, so the three never disagree:
 * the person's own tasks that are asking for them (a decision card, an Understand question, a stopped or failed task, a spec to review, a pull request waiting for them),
 * Code's own Home cards that are not about one of those tasks, the cards Code's Home counted beyond the ones it sent, and each project's lessons waiting for review.
 * A card about a task already in the list is that task, not a second item.
 */
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { LessonInboxBatch } from "@agentx/contracts/code-contract-v0";
import { useHome, type ReadHomeCard } from "./home.js";
import { useDecisions } from "./decisions-read.js";
import { useLessonInbox } from "./learned-read.js";
import { useWorkTasks, workRows, type ReadTask, type WorkRow } from "./work-read.js";
import type { ReadDecision } from "./decisions.js";
import { ApiError } from "./errors.js";
import { hideKeyOf } from "./inbox-hide-key.js";
import { useHiddenInbox } from "./inbox-hide.js";

export interface NeedsYou {
 /** The person's tasks that ask for them, in the Work page's order. */
 rows: WorkRow[];
 /** Code's Home cards about something that is not one of those tasks (a card for a task is the task's row). */
 cards: ReadHomeCard[];
 /** The "Needs you" tasks the person hid (dismissed, or snoozed until later): out of `rows` and the count, and their Home cards are not drawn either. */
 hiddenRows: WorkRow[];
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

export function needsYouOf({ tasks, decisions, homeCards, homeTotal, batches, now, hiddenKeys }: { tasks: readonly ReadTask[]; decisions: readonly ReadDecision[]; homeCards: readonly ReadHomeCard[]; homeTotal: number; batches: readonly LessonInboxBatch[]; now: Date; /** The ids the person hid (inbox-hide-key.ts): a row hidden for them leaves the list and the count, and is not counted again as its decision or its Home card. */ hiddenKeys?: ReadonlySet<string> }): NeedsYou {
 const asking = workRows(tasks, decisions, now).filter(row => row.group === "you");
 const hiddenRows = hiddenKeys === undefined || hiddenKeys.size === 0 ? [] : asking.filter(row => hiddenKeys.has(hideKeyOf(row))), rows = hiddenRows.length === 0 ? asking : asking.filter(row => !hiddenRows.includes(row));
 // A hidden task still "covers" its Home card and its decision card, so neither comes back as an item of its own.
 const cards = homeCards.filter(card => !covered(asking, card.sessionId));
 // Cards beyond the ones Code sent can't be matched to a task: they are counted as sent. A task's row and its card are one item, so only the unsent remainder is added.
 const hidden = Math.max(0, homeTotal - homeCards.length);
 const carried = new Set(asking.flatMap(row => row.decision === undefined ? [] : [row.decision.card.id]));
 const unpaired = decisions.filter(decision => decision.card.status === "pending" && !carried.has(decision.card.id));
 return { rows, hiddenRows, cards, hidden, batches: [...batches], decisions: unpaired, count: rows.length + cards.length + hidden + unpaired.length + batches.length };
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

/** What makes two lists the same list: what the screens draw from them (not the minute-old ages, which each screen computes at its own moment), so a second screen's equal list never replaces the shared one and a changed title or line still does. */
const needsKey = (needs: NeedsYou): string => JSON.stringify([needs.count, needs.rows.map(row => ({ ...row, age: undefined, minutes: undefined })), needs.cards, needs.hidden, needs.decisions, needs.batches, needs.hiddenRows.map(row => row.id)]);
const slots = new WeakMap<QueryClient, { value: NeedsYou | undefined; listeners: Set<() => void> }>();
/** The one steady list of this QueryClient, shared by every screen that draws "Needs you" (the sidebar badge, Home, Inbox). */
function steadySlot(client: QueryClient) {
 let held = slots.get(client);
 if (held === undefined) { held = { value: undefined, listeners: new Set() };slots.set(client, held); }
 const slot = held;
 return { get: () => slot.value, subscribe: (listener: () => void) => { slot.listeners.add(listener);return () => { slot.listeners.delete(listener); }; }, set: (value: NeedsYou) => { if (slot.value !== undefined && needsKey(slot.value) === needsKey(value)) return;slot.value = value;for (const listener of [...slot.listeners]) listener(); } };
}

/**
 * The count and the lists, once the reads behind them have settled (a read that failed counts as empty, and its screen says so). `ready` is false until then, so a badge never flashes a partial number.
 * After that the list is steady (G1204-78): it changes only when none of the three reads is in flight, so a read that has landed before the others (a new Home total beside an old task list) never shows as
 * a number of its own, and a read that fails keeps the answer it last had instead of counting as empty.
 */
export function useNeedsYou(enabled = true) {
 const tasks = useWorkTasks(enabled), decisions = useDecisions(enabled), home = useHome(enabled), lessons = useLessonInbox(enabled), hiddenList = useHiddenInbox(enabled), hiddenKeys = hiddenList.keys;
 // Lessons do not hold the number back: they are a slow read of their own, and the projects' batches join the count as soon as they arrive.
 // Once the three reads have settled once the list stays: a read that is tried again (after an error it reads as pending again) must not make the screens that draw it come and go.
 // The steady list is kept ONCE per QueryClient, not per screen (G1204-189): the sidebar badge and Home read the same object, so one can never say 0 while the other lists six.
 const client = useQueryClient(), slot = useMemo(() => steadySlot(client), [client]);
 const steady = useSyncExternalStore(slot.subscribe, slot.get, slot.get), [settled, setSettled] = useState(false);
 if (!settled && enabled && !tasks.isPending && !decisions.isPending && !home.isPending) setSettled(true);
 // A failed read keeps the data it last had (react-query holds it), so it still counts: only a read that never answered counts as empty.
 const candidate = useMemo<NeedsYou | undefined>(() => settled ? needsYouOf({
  tasks: tasks.data ?? [], decisions: decisions.data ?? [], homeCards: home.data?.cards ?? [], homeTotal: home.data?.total ?? 0,
  batches: lessons.data?.state === "on" ? lessons.data.batches : [], now: new Date(), hiddenKeys,
 }) : undefined, [settled, tasks.data, decisions.data, home.data, lessons.data, hiddenKeys]);
 const inFlight = tasks.isFetching || decisions.isFetching || home.isFetching;
 const next = candidate !== undefined && (steady === undefined || (!inFlight && needsKey(candidate) !== needsKey(steady))) ? candidate : steady;
 // What no read has ever answered (every read failed) is not a list worth keeping for the other screens: it is shown by this screen only, as before.
 const answered = tasks.data !== undefined || decisions.data !== undefined || home.data !== undefined;
 useEffect(() => { if (answered && next !== undefined && next !== steady) slot.set(next); });
 const needs = next;
 return { needs, ready: needs !== undefined, tasks, decisions, home, lessons };
}

/** The tasks the person hid from "Needs you" (dismissed, or snoozed until later), for the Home lists that draw a task's own decision card or questions: a hidden task is not drawn there either. */
const NO_TASKS: ReadonlySet<string> = new Set();
export function useHiddenTaskIds(): ReadonlySet<string> {
 const { needs } = useNeedsYou(), rows = needs?.hiddenRows;
 return useMemo(() => (rows === undefined || rows.length === 0 ? NO_TASKS : new Set(rows.map(row => row.task.taskId))), [rows]);
}
