// The session's activity as Rovara Code serves it (`/v1/app/sessions/{id}/activity`): read a page at a time after the last cursor. The task page's Activity tab draws it (screens/task-view/activity.tsx).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SESSION_ACTIVITY_POLL_MAX_MS, SESSION_ACTIVITY_POLL_MIN_MS, sessionActivityView, type ActivityEvent, type ActivityOperation, type SessionActivityItem } from "@agentx/contracts/web";
import { ApiError } from "../../api/errors.js";
import { firstAnswer, type FirstAnswer } from "../../api/first-answer.js";
import { createSessionActivityApi, type ActivityPage } from "../../api/session-activity.js";
import { useAppHost } from "../../host.js";
import { withoutRepeatedPlanNotes, withRepeatedStepsNamed } from "./stream/rail-words.js";

/** The most events the panel keeps; the oldest go first (a tool whose start went still shows how it ended). */
export const ACTIVITY_EVENTS_KEPT = 5_000;

type Load = "loading" | "ready" | "unavailable" | "hidden";
/** `retrying`: a read failed for a moment and the panel asks again; `stopped`: a read was refused and the panel waits for Try again. */
type Trouble = "none" | "retrying" | "stopped";
interface State { operations: ActivityOperation[]; events: ActivityEvent[]; active: boolean; load: Load; trouble: Trouble }

/** The events kept after a new page: the old ones, then the new ones not already kept (by operation and sequence), at most ACTIVITY_EVENTS_KEPT. */
export function keepEvents(kept: readonly ActivityEvent[], page: readonly ActivityEvent[]): ActivityEvent[] {
 const seen = new Set(kept.map(event => event.operationId + "\u0000" + String(event.sequence)));
 const fresh = page.filter(event => !seen.has(event.operationId + "\u0000" + String(event.sequence)));
 const all = fresh.length === 0 ? [...kept] : [...kept, ...fresh];
 return all.length > ACTIVITY_EVENTS_KEPT ? all.slice(all.length - ACTIVITY_EVENTS_KEPT) : all;
}

/**
 * The formatter's items with a heading for every step in `operations`, in the order the steps ran: a step that has sent no events yet (or whose events are gone) still shows its heading and status.
 * A step's items stay together; items of a step `operations` does not list follow at the end, as they came.
 */
export function withEveryStep(items: readonly SessionActivityItem[], operations: readonly ActivityOperation[]): SessionActivityItem[] {
 const groups = new Map<string, SessionActivityItem[]>();
 for (const item of items) { const group = groups.get(item.operationId);if (group === undefined) groups.set(item.operationId, [item]);else group.push(item); }
 const listed = new Set(operations.map(operation => operation.operationId));
 return [
  ...operations.flatMap((operation): SessionActivityItem[] => groups.get(operation.operationId) ?? [{ kind: "step", operationId: operation.operationId, sequence: 0, at: operation.createdAt, label: operation.step ?? operation.kind, ...(operation.name === undefined ? {} : { name: operation.name }), status: operation.status }]),
  ...items.filter(item => !listed.has(item.operationId)),
 ];
}

/** How long to wait before the next read: at once after a full page, soon after new events, then less often while nothing happens. */
export function nextWait(page: Pick<ActivityPage, "events" | "full">, wait: number, live = false): number {
 if (page.full) return 0;
 const least = live ? SESSION_ACTIVITY_LIVE_POLL_MIN_MS : SESSION_ACTIVITY_POLL_MIN_MS;
 return page.events.length > 0 ? least : Math.min(SESSION_ACTIVITY_POLL_MAX_MS, Math.max(least, Math.round(wait * 1.5)));
}
/** The shortest wait between two activity reads while the live connection is up (a notice then says when something new came in); without it the contract's own 1 s floor stands. */
export const SESSION_ACTIVITY_LIVE_POLL_MIN_MS = 3_000;

/** Once the panel has shown activity, a read of it with no answer for this long is asked again beside it (a stalled connection never answers, and the loop waits on each read): the panel says it is retrying, the old read is not cancelled, and whichever answers first is used. The first read is never given up on. */
export const ACTIVITY_READ_MAX_MS = 60_000;
const STUCK = Symbol("stuck");
function readWithin<T>(read: Promise<T>, ms: number | undefined): Promise<T | typeof STUCK> {
 if (ms === undefined) return read;
 return new Promise((resolve, reject) => {
  const timer = setTimeout(() => { resolve(STUCK); }, ms);
  read.then(value => { clearTimeout(timer);resolve(value); }, (error: unknown) => { clearTimeout(timer);reject(error instanceof Error ? error : new Error("Read failed")); });
 });
}

/** Code (or Cloud) with no activity route yet. */
const notServed = (error: unknown): boolean => error instanceof ApiError && ((error.status === 501 && error.code === "NOT_ON_CODE_YET") || (error.status === 404 && error.code === "NOT_FOUND" && error.message === "route not found"));
/** The person can't see the session (or it is gone): the page itself says so; the panel shows nothing. */
const notYours = (error: unknown): boolean => error instanceof ApiError && (error.status === 403 || error.status === 404);
/** A failure worth asking again for: the network, or Code or Cloud for a moment. */
const passing = (error: unknown): boolean => !(error instanceof ApiError) || error.status === 0 || error.status === 429 || error.status >= 500;


/**
 * The session's activity as it comes in: polls Rovara Code's activity route a page at a time after the last cursor while `visible`, stops when the session has ended or the route
 * refuses, and says how the reading is going. The task page's Activity tab draws from it (screens/task-view/activity.tsx).
 */
export function useSessionActivity(id: string, visible: boolean, live = false) {
 const host = useAppHost(), api = useMemo(() => createSessionActivityApi(host), [host]);
 const [state, setState] = useState<State>({ operations: [], events: [], active: true, load: "loading", trouble: "none" });
 const cursor = useRef<string | undefined>(undefined), shown = useRef(false), [retry, setRetry] = useState(0), liveNow = useRef(live);
 useEffect(() => { liveNow.current = live; }, [live]);
 // A tab opened in the background (a link opened in a new tab, a browser driven from another window) still reads the first page, so the panel never sits on "Loading the activity…"; only the polling after it waits for the tab to come back.
 const seenNow = useRef(visible);
 useEffect(() => { seenNow.current = visible; }, [visible]);
 const ended = !state.active, stopped = state.load === "unavailable" || state.load === "hidden" || state.trouble === "stopped";
 useEffect(() => {
  if ((!visible && shown.current) || ended || stopped) return;
  let gone = false, timer: ReturnType<typeof setTimeout> | undefined, wait = SESSION_ACTIVITY_POLL_MIN_MS, reads: FirstAnswer<ActivityPage> | undefined;
  const tick = async (): Promise<void> => {
   try {
    // A read that is stuck is not cancelled: the next ask is added beside it and the first answer is used. Nothing is given up on before the first answer.
    const ask = api.read(id, cursor.current);
    if (reads === undefined) { const mine = firstAnswer(ask);reads = mine;const clear = () => { if (reads === mine) reads = undefined; };mine.promise.then(clear, clear); } else reads.add(ask);
    const page = await readWithin(reads.promise, shown.current ? ACTIVITY_READ_MAX_MS : undefined);
    if (gone) return;
    if (page === STUCK) { setState(old => ({ ...old, trouble: "retrying" }));timer = setTimeout(() => { void tick(); }, SESSION_ACTIVITY_POLL_MAX_MS);return; }
    shown.current = true;
    cursor.current = page.cursor ?? cursor.current;
    // A full page means more is waiting, so the panel reads on even when the session has ended.
    setState(old => ({ operations: page.operations.length > 0 ? page.operations : old.operations, events: keepEvents(old.events, page.events), active: page.active || page.full, load: "ready", trouble: "none" }));
    if (!page.active && !page.full) return;
    wait = nextWait(page, wait, liveNow.current);
   } catch (error) {
    if (gone) return;
    if (notServed(error)) { setState(old => ({ ...old, load: "unavailable" })); return; }
    if (notYours(error)) { setState(old => ({ ...old, load: "hidden" })); return; }
    if (!passing(error)) { setState(old => ({ ...old, trouble: "stopped" })); return; }
    setState(old => ({ ...old, trouble: "retrying" }));
    wait = SESSION_ACTIVITY_POLL_MAX_MS;
   }
   if (!seenNow.current) return;
   timer = setTimeout(() => { void tick(); }, wait);
  };
  void tick();
  return () => { gone = true;if (timer !== undefined) clearTimeout(timer); };
 }, [api, id, visible, ended, stopped, retry]);

 // A step's own status ("Step running.") is on its heading already; the line itself says nothing a person needs.
 const items = useMemo(() => withRepeatedStepsNamed(withoutRepeatedPlanNotes(withEveryStep(sessionActivityView(state.events, state.operations).filter(item => item.kind !== "status"), state.operations))), [state.events, state.operations]);
 const again = useCallback(() => { setState(old => ({ ...old, trouble: "none" }));setRetry(n => n + 1); }, []);
 return { state, items, ended, retry: again };
}
