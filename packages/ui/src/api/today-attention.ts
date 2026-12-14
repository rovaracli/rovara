// What waits for a person, as Today and the sidebar's one badge both count it (C2 and C3 of the 12-13 Today design). Both screens call this one hook, so the badge and the page's summary line are the same numbers
// from the same reads and cannot disagree. It joins four reads, each its own query shared by key: the task list (the page's first paint, Code's task view per row), the inbox's first page (to pair each row with the
// update Code keeps about its task: what can be hidden and whether it is new), the person's hidden list (what they snoozed or dismissed) and, for a person who administers something, the project notices.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useToday, type TodayRow } from "./today.js";
import { useInboxList, useInboxOlder, type InboxRow } from "./inbox-read.js";
import { activeHidden, hideActionsOf, hideTargetOf, sameTask, useHiddenInbox, type HiddenEntry, type HideRef, type HideTarget } from "./inbox-hide.js";
import { useProjectNotices } from "./project-notices.js";

/** What Code keeps about one Today row's task: the update to hide, what Code allows on it, and whether the person has read it. */
export interface RowInbox {
 target: HideTarget;
 allowed: { dismiss: boolean; snooze: boolean };
 /** Code's own unread mark for this person on the update: "new". */
 isNew: boolean;
 /** A spending-limit stop: it can never be hidden, the task cannot spend until someone answers. */
 paused: boolean;
 id: string;
}

/** Where to find the update about a Today row's task: by its session id, or by where the update opens (Cloud's session address, or Code's own task address). */
export const hideRefOf = (row: Pick<TodayRow, "id" | "sessionId">): HideRef => ({
 sessionIds: row.sessionId === undefined ? [] : [row.sessionId],
 opens: [...(row.sessionId === undefined ? [] : ["/s/" + row.sessionId, "/app/sessions/" + row.sessionId]), "/t/" + row.id.toLowerCase()],
});

/** The update Code keeps about a row's task. A spending-limit stop wins (nothing may hide it); otherwise the newest update of the task. */
export function inboxOfRow(row: Pick<TodayRow, "id" | "sessionId">, items: readonly InboxRow[]): RowInbox | undefined {
 const ref = hideRefOf(row), same = items.filter(item => sameTask(item, ref));
 const item = same.find(one => one.kind === "paused") ?? [...same].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
 if (item === undefined) return undefined;
 return { target: hideTargetOf(item), allowed: hideActionsOf(item), isNew: !item.read, paused: item.kind === "paused", id: item.id };
}
/** A hidden entry about a row's task. */
export const hiddenOfRow = (row: Pick<TodayRow, "id" | "sessionId">, hidden: readonly HiddenEntry[]): HiddenEntry | undefined => { const ref = hideRefOf(row);return hidden.find(entry => sameTask(entry, ref)); };

const subscribeVisible = (listener: () => void) => { document.addEventListener("visibilitychange", listener);return () => { document.removeEventListener("visibilitychange", listener); }; };
/** Whether this tab is on screen: a hidden tab marks nothing as seen. */
export const usePageVisible = (): boolean => useSyncExternalStore(subscribeVisible, () => document.visibilityState !== "hidden", () => true);

/** The tab-title count and the badge say a number up to 99, then "99+" (the count is the list's own length, so it can be exact). */
export const badgeNumber = (count: number): string => (count > 99 ? "99+" : String(count));

export type ProjectNoticeRow = NonNullable<ReturnType<typeof useProjectNotices>["data"]>["items"][number];
export type HideState = "checking" | "unavailable" | "ready";
export interface TodayAttention {
 today: ReturnType<typeof useToday>["today"];
 tasks: ReturnType<typeof useToday>["tasks"];
 /** The clock the page's ages and snoozes are read against, moved on every 30 s. */
 now: number;
 /** "Needs you" without what the person hid (snoozed or dismissed). */
 needs: TodayRow[];
 /** Recently done without what the person hid. */
 done: TodayRow[];
 /** Hidden entries to draw in the Hidden fold, and how many of each kind. */
 hidden: HiddenEntry[];
 canHide: boolean;
 /** The update Code keeps about a row's task, when the inbox read has answered. `inbox` says where that read stands. */
 inboxOf: (row: TodayRow) => RowInbox | undefined;
 /** Whether the two reads hiding needs (the inbox page and the hidden list) have answered: "checking" until they do, "unavailable" when Code says it has none (or the inbox read failed). */
 hideState: HideState;
 /** Project notices an admin must act on (0 for a person who administers nothing), and whether that read failed. */
 adminCount: number;
 adminFailed: boolean;
 notices: { items: ProjectNoticeRow[]; failed: boolean; retry: () => void };
 /** The one badge: "Needs you" not hidden, plus the admin's projects. */
 count: number | undefined;
 /** How many of the "Needs you" rows are new (unread, per person, from Code); and of the done rows. */
 newCount: number;
 newDone: number;
 /** The updates (ids) the person has not read among the rows that are drawn, for the 2 s mark. */
 unread: (rows: readonly TodayRow[]) => string[];
}

/**
 * `administers`: the person administers something (Code's own nav), so the project notices are asked. `poll` (Today only) reads the lists again while visible; the sidebar reads once.
 * `count` is undefined until the task list has answered, so a badge never flashes a partial number.
 */
export function useTodayAttention(enabled: boolean, poll: boolean, administers: boolean): TodayAttention {
 const { today, tasks } = useToday(enabled, poll), inbox = useInboxList(enabled, poll), hiddenList = useHiddenInbox(enabled, poll), notices = useProjectNotices(enabled && administers, poll);
 // A snooze that has ended stops hiding its row: the clock is looked at every 30 s (and whenever a list is read again).
 const [clock, setClock] = useState(() => Date.now());
 useEffect(() => { if (!enabled) return undefined;const timer = setInterval(() => { setClock(Date.now()); }, 30_000);return () => { clearInterval(timer); }; }, [enabled]);
 const listed = useMemo(() => inbox.data?.items ?? [], [inbox.data]);
 // Today (poll) looks further back for the update of a row the first page did not hold, so a finished row can be dismissed; the badge and the tab title never do.
 const unpaired = poll && today !== undefined && [...today.needsYou, ...today.done].some(row => inboxOfRow(row, listed) === undefined);
 const older = useInboxOlder(inbox.data, unpaired);
 const items = useMemo(() => (older.data === undefined ? listed : [...listed, ...older.data]), [listed, older.data]);
 const live = useMemo(() => activeHidden(hiddenList.query.data?.items ?? [], clock), [hiddenList.query.data, clock]);
 return useMemo<TodayAttention>(() => {
  const hiddenOf = (row: TodayRow) => hiddenOfRow(row, live);
  const needs = today?.needsYou.filter(row => hiddenOf(row) === undefined) ?? [], done = today?.done.filter(row => hiddenOf(row) === undefined) ?? [];
  const inboxOf = (row: TodayRow) => inboxOfRow(row, items);
  const adminCount = administers && !notices.isError ? notices.data?.items.length ?? 0 : 0;
  const unread = (rows: readonly TodayRow[]): string[] => [...new Set(rows.flatMap(row => { const pair = inboxOf(row);return pair?.isNew === true ? [pair.id] : []; }))];
  const hideState: HideState = inbox.data?.available === false || (inbox.isError && inbox.data === undefined) || hiddenList.query.data?.available === false ? "unavailable" : inbox.data === undefined || (hiddenList.query.data === undefined && !hiddenList.query.isError) ? "checking" : "ready";
  return {
   today, tasks, now: clock, needs, done, hidden: live, canHide: hiddenList.canHide, inboxOf, hideState,
   adminCount, adminFailed: administers && notices.isError,
   notices: { items: administers && !notices.isError ? notices.data?.items ?? [] : [], failed: administers && notices.isError, retry: () => { void notices.refetch(); } },
   count: today === undefined ? undefined : needs.length + adminCount,
   newCount: unread(needs).length, newDone: unread(done).length, unread,
  };
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [today, tasks, clock, items, live, hiddenList.canHide, hiddenList.query.data, hiddenList.query.isError, inbox.data, inbox.isError, notices.data, notices.isError, administers]);
}
