import { afterEach, expect, it, vi } from "vitest";
import { QueryObserver } from "@tanstack/react-query";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { createNoticeInvalidator } from "../../packages/ui/src/realtime/invalidate.js";
import { REALTIME_OFF_REFRESH_MS } from "../../packages/ui/src/realtime/client.js";
afterEach(() => { vi.useRealTimers(); });
// Beta 2026-12-08: a server without live updates makes every open screen read itself again on a timer. This counts the requests of one such tick for a Home like beta's
// (3 projects' finish-setup cards + welcome + inbox attention = 17 setup-status reads, plus the screen's own reads), against the old "invalidate everything".
const PROJECTS = Array.from({ length: 17 }, (_, index) => "project-" + index);
const SCREEN_READS: unknown[][] = [["nav"], ["home"], ["live"], ["decisions"], ["inbox", "badge"], ["inbox", "list"], ["me"], ["agents"], ["projects"], ["environment"], ["work", "tasks"], ["session", "ses_a"], ["session", "ses_a", "events"], ["slack", "workspace"], ["linear", "status"], ["github", "connections"], ["g5-account-setup"]];
function screen() {
 const query = createQueryClient(), calls: string[] = [], fetchJson = (key: unknown[]) => { calls.push(JSON.stringify(key));return Promise.resolve({ key }); };
 const observers = [...SCREEN_READS, ...PROJECTS.map(project => ["setup-checklist", project])].map(queryKey => { const observer = new QueryObserver(query, { queryKey, queryFn: () => fetchJson(queryKey), retry: false });return observer.subscribe(() => undefined); });
 // A read nobody is showing (an earlier screen's cache): stale-marked at most, never fetched.
 query.setQueryData(["session", "ses_gone"], { cached: true });query.setQueryData(["project", "old", "overview"], { cached: true });
 return { query, calls, stop: () => { for (const unsubscribe of observers) unsubscribe();query.clear(); } };
}
async function oneTick(run: (query: ReturnType<typeof screen>["query"]) => void) {
 vi.useFakeTimers();const view = screen();await vi.advanceTimersByTimeAsync(10);const settled = view.calls.length;expect(settled).toBe(SCREEN_READS.length + PROJECTS.length);
 await vi.advanceTimersByTimeAsync(REALTIME_OFF_REFRESH_MS);view.calls.length = 0;run(view.query);await vi.advanceTimersByTimeAsync(10);
 const made = [...view.calls];view.stop();return made;
}
it("one no-live-updates tick reads the open screen's own reads and none of the per-project setup reads (34 requests before, 13 after, in this model of a Home with 17 setup reads)", async () => {
 const before = await oneTick(query => { void query.invalidateQueries(); });
 const invalidator = (query: Parameters<Parameters<typeof oneTick>[0]>[0]) => createNoticeInvalidator(query).reset();
 const after = await oneTick(invalidator);
 expect(before).toHaveLength(SCREEN_READS.length + PROJECTS.length);
 expect(after.filter(call => call.startsWith('["setup-checklist"'))).toEqual([]);
 for (const key of [["nav"], ["home"], ["live"], ["decisions"], ["inbox", "list"], ["session", "ses_a"]]) expect(after).toContain(JSON.stringify(key));
 expect(after).toHaveLength(SCREEN_READS.length - 4);
 expect(after.length).toBeLessThan(before.length / 2);
 expect(after).not.toContain(JSON.stringify(["session", "ses_gone"]));
});
it("the tick interval is a minute, so a visible tab reads half as often as the 30 second timer did", () => {
 expect(REALTIME_OFF_REFRESH_MS).toBe(60_000);
});
