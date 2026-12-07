import { useCallback, useEffect, useRef, useState } from "react";
import type { InvalidateQueryFilters, QueryClient } from "@tanstack/react-query";

/** A background refresh (a read of something already on screen) in flight this long is taken to be stuck (a connection that stalled and never answers): the next ask starts it again instead of joining it. A first load is never restarted. */
export const STUCK_READ_MS = 60_000;
/** A first load taking longer than this says so, instead of showing only the spinner. */
export const SLOW_LOAD_MS = 8_000;
/** The page says it is reconnecting when what it shows was last read this long ago (or the last ask failed), while the task is open and the page is in view. */
export const BEHIND_NOTE_MS = 45_000;
const CHECK_MS = 5_000;

/**
 * The page's own asks for new lines, the task and what waits on a person. An ask joins a read that is already in flight (so a slow read is not restarted by every poll), but a read that has been
 * in flight longer than STUCK_READ_MS never ends by itself: joining it would pin that part of the page for good, so such an ask cancels it and reads again. Only a refresh is treated so: a read that
 * has not answered yet for a query with nothing on screen is the first load, and it is always allowed to finish, however slow.
 */
export function useAskAgain(client: QueryClient): (filters: InvalidateQueryFilters) => void {
 const began = useRef(new WeakMap<object, number>());
 useEffect(() => client.getQueryCache().subscribe(event => { if (event.type === "updated" && event.action.type === "fetch") began.current.set(event.query, Date.now()); }), [client]);
 return useCallback((filters: InvalidateQueryFilters) => {
  const now = Date.now();
  const stuck = client.getQueryCache().findAll(filters).some(entry => {
   if (entry.state.fetchStatus !== "fetching" || entry.state.data === undefined) return false;
   const since = began.current.get(entry) ?? now;
   began.current.set(entry, since);
   return now - since > STUCK_READ_MS;
  });
  void client.invalidateQueries(filters, { cancelRefetch: stuck });
 }, [client]);
}

/** True once `waiting` has held for `ms` without a break (a first load that is taking longer than usual). */
export function useAfter(waiting: boolean, ms: number): boolean {
 const [late, setLate] = useState(false);
 useEffect(() => {
  if (!waiting) return;
  const timer = setTimeout(() => { setLate(true); }, ms);
  return () => { clearTimeout(timer);setLate(false); };
 }, [waiting, ms]);
 return waiting && late;
}

/** How many reads in a row must fail before the page says it is reconnecting: one failed read is a blip (a slow moment, a task being set up), two are not. */
export const BEHIND_FAILED_READS = 2;

/** Counts, from the cache's own events, the reads of each query that failed in a row (each try counts, the query's own quiet retries included); a read that answers puts the count back to 0. Only counts are kept, never an error. */
function trackFailedReads(client: QueryClient, onChange: () => void): { runs: Map<string, number>; stop: () => void } {
 const runs = new Map<string, number>();
 const stop = client.getQueryCache().subscribe(event => {
  if (event.type !== "updated") return;
  if (event.action.type === "error" || event.action.type === "failed") { runs.set(event.query.queryHash, (runs.get(event.query.queryHash) ?? 0) + 1);onChange(); }
  else if (event.action.type === "success" && runs.delete(event.query.queryHash)) onChange();
 });
 return { runs, stop };
}

/** How many reads of one query have failed in a row (see BEHIND_FAILED_READS). 0 once one answers, and for a key the cache does not hold yet. */
export function useFailedReadsInARow(client: QueryClient, queryKey: readonly unknown[]): number {
 const wanted = JSON.stringify(queryKey);
 const [seen, setSeen] = useState<{ wanted: string; runs: number }>({ wanted, runs: 0 });
 useEffect(() => {
  const hash = hashKey(JSON.parse(wanted) as unknown[]);
  const tracker = trackFailedReads(client, () => { setSeen({ wanted, runs: tracker.runs.get(hash) ?? 0 }); });
  return tracker.stop;
 }, [client, wanted]);
 return seen.wanted === wanted ? seen.runs : 0;
}
const hashKey = (queryKey: readonly unknown[]): string => JSON.stringify(queryKey);

/** Whether a part of the page is behind: its last BEHIND_FAILED_READS asks all failed, or it has not been read for BEHIND_NOTE_MS. Only while `watching`. */
export function useReadsBehind(client: QueryClient, keys: readonly (readonly unknown[])[], watching: boolean): boolean {
 const [behind, setBehind] = useState(false);
 const wanted = JSON.stringify(keys);
 useEffect(() => {
  if (!watching) return;
  const since = Date.now(), list = JSON.parse(wanted) as unknown[][];
  const tracker = trackFailedReads(client, () => undefined);
  const check = () => setBehind(list.some(queryKey => {
   const found = client.getQueryCache().findAll({ queryKey }).filter(entry => entry.getObserversCount() > 0);
   return found.length > 0 && found.every(entry => (tracker.runs.get(entry.queryHash) ?? 0) >= BEHIND_FAILED_READS || Date.now() - Math.max(entry.state.dataUpdatedAt, since) > BEHIND_NOTE_MS);
  }));
  check();
  const timer = setInterval(check, CHECK_MS);
  return () => { clearInterval(timer);tracker.stop(); };
 }, [client, wanted, watching]);
 return watching && behind;
}

/** After a person's decision the page asks for the task this often, and gives up (and says so) after FOLLOW_UP_MS. */
export const FOLLOW_UP_EVERY_MS = 1_500;
export const FOLLOW_UP_MS = 30_000;
/** How long "Rovara moved on" stays once the task has changed after a decision. */
export const FOLLOW_UP_MOVED_MS = 5_000;
export type FollowUp = "idle" | "waiting" | "late" | "moved";

/**
 * After a decision (an approval, Keep going, a retry) the task is read again every FOLLOW_UP_EVERY_MS until what the page shows has changed (`signature`: the status and the workflow's step, state and revision), for at most
 * FOLLOW_UP_MS. "waiting" while it asks; "moved" for a moment once the task changed; "late" when it never did in time (the answer was sent, the page has not caught up: the person can check again).
 */
export function useDecisionFollowUp(ask: () => void, signature: string, visible: boolean): { state: FollowUp; begin: () => void; stop: () => void } {
 const [from, setFrom] = useState<{ signature: string; late: boolean } | undefined>(), [moved, setMoved] = useState(false);
 const waiting = from !== undefined && from.signature === signature;
 if (from !== undefined && from.signature !== signature) { setFrom(undefined);setMoved(true); }
 useEffect(() => {
  if (!waiting || from.late) return;
  const every = setInterval(() => { if (visible) ask(); }, FOLLOW_UP_EVERY_MS);
  const give = setTimeout(() => { setFrom(old => old === undefined ? old : { ...old, late: true }); }, FOLLOW_UP_MS);
  return () => { clearInterval(every);clearTimeout(give); };
 }, [waiting, from?.late, visible, ask]);
 useEffect(() => {
  if (!moved) return;
  const gone = setTimeout(() => { setMoved(false); }, FOLLOW_UP_MOVED_MS);
  return () => { clearTimeout(gone); };
 }, [moved]);
 return { state: waiting ? (from.late ? "late" : "waiting") : moved ? "moved" : "idle", begin: () => { setMoved(false);setFrom({ signature, late: false }); }, stop: () => { setFrom(undefined);setMoved(false); } };
}
