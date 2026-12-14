import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { INBOX_HIDDEN_FOR_YOU_WORDS, INBOX_HIDE_NOT_AVAILABLE_TEXT, INBOX_POLL_MS, InboxHiddenPageReaderSchema, InboxHideResponseReaderSchema, InboxUnhideResponseReaderSchema, type InboxHideMode } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { createReadClient } from "./read-client.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";
import { noteInboxChanged } from "./inbox-changed.js";
import { INBOX_LIST_KEY } from "./inbox-read.js";

/**
 * Snooze and dismiss on Today (Batch 1204AD, rebuilt for Today 12-13). A person hides the update Code keeps about a task (a row of Code's own inbox list, by exactly the id Code gave it) for THEMSELVES: the task and its pull request
 * never change, and nobody else's list does. Code keeps the hidden items per person; the page keeps the person's hidden list in one query (`["inbox","hidden"]`) so a hidden row leaves Today at once and the badge drops with it.
 * What Code allows per row is Code's (`allowed`): a spending-limit stop (`paused`) allows neither, an item that waits on a decision (`needs_you`) allows Snooze only (a Code change makes it both, and the page then offers both with no
 * change of its own), everything else allows both. Anything new on the task brings a hidden row back (Code's rule: a hide holds only for the exact item), and a dismiss ends by itself after 90 days.
 * Everything here is optional on the install: a Code without it answers 404 or 501 (Cloud's 501 NOT_ON_CODE_YET), which turns the controls off.
 */
export const HIDDEN_KEY = ["inbox", "hidden"] as const;
export interface HiddenEntry {
 id: string; kind: string; title: string; status: string; at: string; read: boolean; open: string;
 hidden: { mode: string; until?: string | undefined; since: string };
}
export interface HiddenState { available: boolean; items: HiddenEntry[] }
/** What a row needs to be hidden and, until Code's list has it, to be drawn in the Hidden fold. */
export interface HideTarget { key: string; kind: string; title: string; status: string; at: string; open: string; /** Whether the row was read when it was hidden: hiding never changes that. */ read: boolean }
/** What a row may be hidden by, as Code says per row (`allowed`): a limit stop allows neither, a row that still waits for the person allows Snooze only, a notice allows both. Code silent: neither (nothing is guessed from the kind). */
export const hideActionsOf = (item: { allowed?: { dismiss: boolean; snooze: boolean } | undefined }): { dismiss: boolean; snooze: boolean } => ({ dismiss: item.allowed?.dismiss === true, snooze: item.allowed?.snooze === true });
/** A row that still waits for the person even while hidden: its Hidden line says so. */
export const stillWaits = (entry: { kind: string }): boolean => entry.kind === "needs_you";
/** An inbox row (the id is Code's own, as the inbox list gave it) as what Dismiss and Snooze hide. */
export const hideTargetOf = (item: { id: string; kind: string; title: string; status: string; at: string; open: string; read: boolean }): HideTarget => ({ key: item.id, kind: item.kind, title: item.title, status: item.status, at: item.at, open: item.open, read: item.read });
/** An update of Code's own inbox list, as far as hiding needs it. */
export interface InboxNotice { id: string; kind: string; title: string; status: string; at: string; read: boolean; open: string; allowed?: { dismiss: boolean; snooze: boolean } | undefined }
/** How a Today row finds the inbox update about its task: by the session id (the id of an update starts with it) or by where the update opens. */
export interface HideRef { sessionIds: readonly string[]; opens: readonly string[] }
export const sameTask = (entry: { id: string; open: string }, ref: HideRef): boolean => ref.sessionIds.some(sessionId => entry.id.startsWith(sessionId + ".")) || ref.opens.includes(entry.open);

/** Code, or Cloud for it, says this install has no hiding yet: 501, NOT_ON_CODE_YET, or a bare 404 with no error body (a route nobody serves). A 404 NOT_FOUND is about an item, never this. */
export const hideNotAvailable = (error: unknown): boolean => error instanceof ApiError && (error.status === 501 || error.code === "NOT_ON_CODE_YET" || (error.status === 404 && error.code === "REQUEST_FAILED"));
/** Code says the item is no longer in the person's inbox as it was shown (a 404 NOT_FOUND that is about the item, not the route): the controls stay. */
export const hideItemGone = (error: unknown): boolean => error instanceof ApiError && error.status === 404 && error.code === "NOT_FOUND";

export function createInboxHideApi(host: AppHost) {
 const read = createReadClient(host), write = createApiClient(host);
 return {
  hidden: () => read.get("/v1/app/inbox?view=hidden", InboxHiddenPageReaderSchema),
  hide: (body: { requestId: string; ids: string[]; mode: InboxHideMode; until?: string }) => write.sendAnswer("POST", "/v1/app/inbox/hide", body, InboxHideResponseReaderSchema),
  unhide: (body: { requestId: string; ids: string[] }) => write.sendAnswer("POST", "/v1/app/inbox/unhide", body, InboxUnhideResponseReaderSchema),
 };
}

/** The ids that are hidden now: a dismissed one, and a snoozed one until its time. */
export const activeHidden = (items: readonly HiddenEntry[], now: number): HiddenEntry[] => items.filter(entry => entry.hidden.mode !== "snooze" || entry.hidden.until === undefined || Date.parse(entry.hidden.until) > now);

/**
 * The person's hidden list. `canHide` is false until Code has answered, and for good when it says it has no hiding (the controls and the Hidden tab then do not draw). A failed read keeps the last list,
 * and a person whose read has never answered still gets the controls: a hide that Code refuses says so in words.
 */
export function useHiddenInbox(enabled = true, poll = false) {
 const host = useAppHost(), api = useMemo(() => createInboxHideApi(host), [host]), web = host.kind === "web";
 const query = useQuery({
  enabled: enabled && web, queryKey: HIDDEN_KEY, retry: false, refetchOnWindowFocus: false,
  queryFn: async (): Promise<HiddenState> => {
   try { return { available: true, items: (await api.hidden()).items }; }
   catch (error) { if (hideNotAvailable(error)) return { available: false, items: [] };throw error; }
  },
  refetchInterval: current => (!poll || current.state.data?.available === false ? false : INBOX_POLL_MS),
 });
 const data = query.data;
 // Recounted whenever the list is read again, so a snooze that has ended stops hiding its row.
 const items = useMemo(() => (data === undefined ? [] : activeHidden(data.items, new Date().getTime())), [data, query.dataUpdatedAt]); // eslint-disable-line react-hooks/exhaustive-deps
 const keys = useMemo(() => new Set(items.map(entry => entry.id)), [items]);
 return { query, items, keys, canHide: web && (data !== undefined ? data.available : query.isError) };
}

/** The three snooze choices for a moment `now`, in the person's own clock: later today (3 hours on, to the half hour, only while it is still today), tomorrow 9:00 AM, next Monday 9:00 AM. */
export interface SnoozeChoice { key: "later" | "tomorrow" | "week"; label: string; until: Date; /** The time as the menu says it ("9:00 AM", "Mon 9:00 AM"). */ time: string }
const clock = (date: Date): string => date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const sameDay = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
export function snoozeChoices(now: Date): SnoozeChoice[] {
 const later = new Date(now.getTime() + 3 * 36e5);later.setSeconds(0, 0);later.setMinutes(later.getMinutes() <= 30 ? (later.getMinutes() === 0 ? 0 : 30) : 60);
 const tomorrow = new Date(now);tomorrow.setDate(now.getDate() + 1);tomorrow.setHours(9, 0, 0, 0);
 const week = new Date(now);week.setDate(now.getDate() + (((1 - now.getDay() + 7) % 7) || 7));week.setHours(9, 0, 0, 0);
 return [
  ...(sameDay(later, now) ? [{ key: "later" as const, label: "Later today", until: later, time: clock(later) }] : []),
  { key: "tomorrow", label: "Tomorrow", until: tomorrow, time: clock(tomorrow) },
  { key: "week", label: "Next week", until: week, time: `${week.toLocaleDateString("en-US", { weekday: "short" })} ${clock(week)}` },
 ];
}
/** When a snooze ends, in words: "Today 3:30 PM", "Tomorrow 9:00 AM", "Mon 9:00 AM" within the week, otherwise "Dec 14 9:00 AM". */
export function whenWords(until: Date, now: Date): string {
 if (sameDay(until, now)) return `Today ${clock(until)}`;
 const next = new Date(now);next.setDate(now.getDate() + 1);
 if (sameDay(until, next)) return `Tomorrow ${clock(until)}`;
 return until.getTime() - now.getTime() < 6 * 864e5 ? `${until.toLocaleDateString("en-US", { weekday: "short" })} ${clock(until)}` : `${until.toLocaleDateString("en-US", { month: "short", day: "numeric" })} ${clock(until)}`;
}

const TOLD_KEY = "rovara.inbox-hide-told", TOAST_MS = 10_000, SNOOZED_KEY = "rovara.today-snoozed";
/** The task a hidden update belongs to: the first part of Code's id (`<session>.<kind>.<time>`). */
export const sessionOfInboxId = (id: string): string => id.split(".")[0] ?? id;
/**
 * What this browser remembers of the snoozes it made (task, until when), only so a row that comes back on its snooze time can say "Back from snooze". It holds no task text, and a snooze older than three days past its time is dropped.
 * `snoozeReturned` is the tasks whose time has arrived; `forgetSnooze` ends the note (the row was opened, or hidden again).
 */
export function rememberSnooze(host: AppHost, id: string, until: string): void {
 try { host.storage.set(SNOOZED_KEY, JSON.stringify({ ...readSnoozes(host), [sessionOfInboxId(id)]: until })); } catch { /* A blocked store only loses the note. */ }
}
export function forgetSnooze(host: AppHost, id: string): void {
 try { const next = readSnoozes(host);delete next[sessionOfInboxId(id)];host.storage.set(SNOOZED_KEY, JSON.stringify(next)); } catch { /* A blocked store only loses the note. */ }
}
function readSnoozes(host: AppHost): Record<string, string> {
 try {
  const raw = JSON.parse(host.storage.get(SNOOZED_KEY) ?? "{}") as unknown, now = Date.now();
  return typeof raw === "object" && raw !== null ? Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === "string" && Date.parse(entry[1]) + 3 * 864e5 > now)) : {};
 } catch { return {}; }
}
export const snoozeReturned = (host: AppHost, id: string, now: number): boolean => { const until = readSnoozes(host)[sessionOfInboxId(id)];return until !== undefined && Date.parse(until) <= now; };
const setState = (client: QueryClient, change: (state: HiddenState) => HiddenState) => { client.setQueryData<HiddenState>(HIDDEN_KEY, old => change(old ?? { available: true, items: [] })); };
const without = (state: HiddenState, id: string): HiddenState => ({ ...state, items: state.items.filter(entry => entry.id !== id) });
const entryOf = (target: HideTarget, mode: InboxHideMode, until: string | undefined, now: Date): HiddenEntry => ({ id: target.key, kind: target.kind, title: target.title, status: target.status, at: target.at, read: target.read, open: target.open, hidden: { mode, ...(until === undefined ? {} : { until }), since: now.toISOString() } });
/** Cloud's sentence for a refusal, or ours when it is not one of Cloud's. */
const failureWords = (error: unknown, fallback: string): string => (hideNotAvailable(error) ? INBOX_HIDE_NOT_AVAILABLE_TEXT : error instanceof ApiError ? error.message : fallback);

/**
 * Hide, undo and restore. A hide takes the row out of the shared list at once (the hidden list in the query cache is changed first), then asks Code; if Code refuses the row comes back and a sentence says why
 * (and a Code with no hiding turns the controls off). The toast carries Undo, which asks Code to bring the row back the same way. The sentence "Hidden for you only..." is said once, in the first toast.
 */
export function useHideActions() {
 const host = useAppHost(), api = useMemo(() => createInboxHideApi(host), [host]), client = useQueryClient();
 const [toast, setToast] = useState<{ message: string; undo: () => void } | undefined>(), [failure, setFailure] = useState<string>();
 const inFlight = useRef(new Map<string, Promise<unknown>>());
 // The toast stays long enough to Undo, then goes.
 useEffect(() => { if (toast === undefined) return;const timer = setTimeout(() => { setToast(undefined); }, TOAST_MS);return () => { clearTimeout(timer); }; }, [toast]);
 const settle = useCallback(() => { noteInboxChanged();void client.invalidateQueries({ queryKey: HIDDEN_KEY });void client.invalidateQueries({ queryKey: INBOX_LIST_KEY }); }, [client]);
 const turnOff = useCallback(() => { setState(client, () => ({ available: false, items: [] })); }, [client]);
 const restore = useCallback(async (entry: HiddenEntry) => {
  setFailure(undefined);setToast(undefined);setState(client, state => without(state, entry.id));
  try { await inFlight.current.get(entry.id)?.catch(() => undefined);await api.unhide({ requestId: crypto.randomUUID(), ids: [entry.id] });settle(); }
  catch (error) {
   if (hideNotAvailable(error)) turnOff();else setState(client, state => ({ ...state, items: [entry, ...without(state, entry.id).items] }));
   setFailure(`${failureWords(error, "Couldn't bring this back.")} "${entry.title}" is still hidden.`);
  }
 }, [api, client, settle, turnOff]);
 const hide = useCallback(async (target: HideTarget, mode: InboxHideMode, choice?: { until: Date; words: string }) => {
  const now = new Date(), until = choice?.until.toISOString(), entry = entryOf(target, mode, until, now);
  setFailure(undefined);void client.cancelQueries({ queryKey: HIDDEN_KEY });setState(client, state => ({ ...state, items: [entry, ...without(state, entry.id).items] }));
  const told = host.storage.get(TOLD_KEY) === "1";
  setToast({ message: `${mode === "dismiss" ? "Dismissed" : `Snoozed until ${choice?.words ?? ""}`}${told ? "" : ". " + INBOX_HIDDEN_FOR_YOU_WORDS}`, undo: () => { void restore(entry); } });
  const sent = api.hide({ requestId: crypto.randomUUID(), ids: [target.key], mode, ...(until === undefined ? {} : { until }) });
  inFlight.current.set(target.key, sent);
  // Said once: it is remembered only after Code accepted the hide, so a refused one saves nothing.
  try { await sent;if (!told) host.storage.set(TOLD_KEY, "1");if (mode === "snooze" && until !== undefined) rememberSnooze(host, target.key, until);settle(); }
  catch (error) {
   setToast(undefined);
   if (hideNotAvailable(error)) turnOff();else setState(client, state => without(state, entry.id));
   // An item that has moved on is not "back in your list": the list is read again and drops it.
   if (hideItemGone(error)) void client.invalidateQueries({ queryKey: INBOX_LIST_KEY });
   setFailure(hideItemGone(error) ? failureWords(error, "That item has moved on.") : `${failureWords(error, "Couldn't hide this.")} "${target.title}" is back in your list.`);
  } finally { inFlight.current.delete(target.key); }
 }, [api, client, host, restore, settle, turnOff]);
 return { hide, restore, toast, clearToast: () => { setToast(undefined); }, failure };
}
export type HideActions = ReturnType<typeof useHideActions>;
