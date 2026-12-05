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

/** Whether a part of the page is behind: the last ask of it failed, or it has not been read for BEHIND_NOTE_MS. Only while `watching`. */
export function useReadsBehind(client: QueryClient, keys: readonly (readonly unknown[])[], watching: boolean): boolean {
 const [behind, setBehind] = useState(false);
 const wanted = JSON.stringify(keys);
 useEffect(() => {
  if (!watching) return;
  const since = Date.now(), list = JSON.parse(wanted) as unknown[][];
  const check = () => setBehind(list.some(queryKey => {
   const found = client.getQueryCache().findAll({ queryKey }).filter(entry => entry.getObserversCount() > 0);
   return found.length > 0 && found.every(entry => entry.state.status === "error" || Date.now() - Math.max(entry.state.dataUpdatedAt, since) > BEHIND_NOTE_MS);
  }));
  check();
  const timer = setInterval(check, CHECK_MS);
  return () => { clearInterval(timer); };
 }, [client, wanted, watching]);
 return watching && behind;
}
