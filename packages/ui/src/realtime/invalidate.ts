import { LIVE_REFETCH_DEBOUNCE_MS, NAV_REFETCH_MIN_INTERVAL_MS } from "../constants.js";
import type { QueryClient } from "@tanstack/react-query";
import type { RealtimeNotice } from "@agentx/contracts/web";
export function queryKeysFor(notice: RealtimeNotice): unknown[][] {
 switch (notice.type) {
 // "work" is the task page's and the Work page's reads (plan, proof, build activity, comments): they change when the session does.
 case "session.updated": return [["session", notice.sessionId], ["live"], ["work"]];
 case "session.event": return [["session", notice.sessionId, "events"], ["session", notice.sessionId, "messages"]];
 case "home.changed": return [["home"], ["environment"]];
 default: return [];
 }
}
/**
 * Reads that fan out one request per project (or per integration) and change over days, not minutes: the "read everything again" of `reset()` leaves them to their own freshness (a visit, a window focus, a save that invalidates them).
 * Beta 2026-12-08: Home's finish-setup, welcome and inbox cards made 17 `setup-status` reads on every 30-second tick of a server without live updates, a large share of the calls that tripped API Gateway's throttle in front of Code.
 */
export const RESET_LEAVES_ALONE: ReadonlySet<unknown> = new Set(["setup-checklist", "slack", "linear", "github", "g5-account-setup"]);
/** What `reset()` invalidates: every read some screen is showing right now (`refetchType: "active"`, so a read nobody watches is only marked stale, never fetched), except the ones above. */
const resetFilter = { refetchType: "active" as const, predicate: (entry: { queryKey: readonly unknown[] }) => !RESET_LEAVES_ALONE.has(entry.queryKey[0]) };
/**
 * What one tick of a server without live updates reads: the frame (nav), Home's cards and what waits on a person. A screen adds its own current read (a task page its task, a project page its overview).
 * Beta 2026-12-08: a tick that read every open query made about 63 Cloud requests and about 165 Code calls in 3 to 4 seconds, which broke API Gateway's throttle in front of Code (about 15% of calls answered 429).
 */
export const TICK_READS: ReadonlyArray<{ queryKey: readonly unknown[]; exact?: true }> = [{ queryKey: ["nav"] }, { queryKey: ["home"] }, { queryKey: ["decisions"] }];
/** A read made less than this long ago is not made again by a tick (two screens, or a visit and a tick, never double a read). */
export const TICK_MIN_AGE_MS = 5000;
/** The ids of the decisions waiting on the person in a `["decisions"]` answer, in one comparable string; undefined when the answer is not a list of cards. */
export function waitingDecisionIds(data: unknown): string | undefined {
 if (!Array.isArray(data)) return undefined;
 const ids: string[] = [];
 for (const entry of data as Array<{ card?: { id?: unknown; status?: unknown } }>) if (entry?.card?.status === "pending" && typeof entry.card.id === "string") ids.push(entry.card.id);
 return JSON.stringify(ids.sort());
}
export function createNoticeInvalidator(query: QueryClient) {
 let last = -Infinity, stopped = false;
 let liveTimer: ReturnType<typeof setTimeout> | undefined;
 const queued = new Set<string>();
 // The tick reads `decisions`, not the task list (that one is about 16 Code calls). The person's Needs-you rows and the sidebar badge are made from the task list, so when the decisions waiting on the person
 // change (a new question, review or plan approval), the task list is read once more; an unchanged tick reads it not at all.
 let waiting = waitingDecisionIds(query.getQueryData(["decisions"]));
 const unsubscribe = query.getQueryCache().subscribe(event => {
  if (stopped || event.type !== "updated" || event.action.type !== "success") return;
  const changedQuery = query.getQueryCache().find({ queryKey: ["decisions"], exact: true });
  if (changedQuery === undefined || event.query !== changedQuery) return;
  const now = waitingDecisionIds(changedQuery.state.data);
  if (now === undefined) return;
  const changed = waiting !== undefined && now !== waiting;
  waiting = now;
  if (changed) void query.invalidateQueries({ queryKey: ["work", "tasks"], exact: true, refetchType: "active" });
 });
 return {
 notice(notice: RealtimeNotice) {
 if (stopped) return;
 for (const queryKey of queryKeysFor(notice)) {
 if (queryKey[0] === "live" || queryKey[0] === "work") { queued.add(String(queryKey[0]));if (liveTimer === undefined) liveTimer = setTimeout(() => { liveTimer = undefined;const keys = [...queued];queued.clear();for (const key of keys) void query.invalidateQueries({ queryKey: [key] }); }, LIVE_REFETCH_DEBOUNCE_MS); }
 else void query.invalidateQueries({ queryKey });
 }
 if ((notice.type === "session.updated" || notice.type === "home.changed") && Date.now() - last >= NAV_REFETCH_MIN_INTERVAL_MS) { last = Date.now();void query.invalidateQueries({ queryKey: ["nav"] }); }
 },
 reset() { if (stopped) return;clearTimeout(liveTimer);liveTimer = undefined;queued.clear();void query.invalidateQueries(resetFilter); },
 /** The no-live-updates tick: only the reads listed (`TICK_READS` and the screen's own `extra`), only those a screen is showing, and not one made a moment ago. */
 tick(extra: ReadonlyArray<{ queryKey: readonly unknown[]; exact?: true }> = []) {
 if (stopped) return;
 for (const { queryKey, exact } of [...TICK_READS, ...extra]) void query.invalidateQueries({ queryKey, ...(exact === true ? { exact: true } : {}), refetchType: "active", predicate: entry => Date.now() - entry.state.dataUpdatedAt >= TICK_MIN_AGE_MS });
 },
 stop() { stopped = true;unsubscribe();last = Infinity;clearTimeout(liveTimer);liveTimer = undefined;queued.clear(); },
 };
}
