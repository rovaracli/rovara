// @vitest-environment jsdom
// W-STOP (G1206-270, 268): after a decision the page asks for the task until it changes (at most 30 s) and says what happened; "Reconnecting" needs two failed reads in a row (or 45 s), and not while setup owns the page.
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BEHIND_FAILED_READS, BEHIND_NOTE_MS, FOLLOW_UP_EVERY_MS, FOLLOW_UP_MOVED_MS, FOLLOW_UP_MS, useDecisionFollowUp, useFailedReadsInARow, useReadsBehind } from "../../packages/ui/src/screens/session/stream/keep-fresh.js";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it("after a decision the task is asked for every 1.5 s until it changes, then 'moved' for a moment", () => {
 const ask = vi.fn();
 const view = renderHook(({ signature }) => useDecisionFollowUp(ask, signature, true), { initialProps: { signature: "needs_person|PLAN|BLOCKED|16" } });
 expect(view.result.current.state).toBe("idle");
 act(() => { view.result.current.begin(); });
 expect(view.result.current.state).toBe("waiting");
 act(() => { vi.advanceTimersByTime(FOLLOW_UP_EVERY_MS * 3 + 10); });
 expect(ask).toHaveBeenCalledTimes(3);
 view.rerender({ signature: "running|PLAN|RUNNING|17" });
 expect(view.result.current.state).toBe("moved");
 act(() => { vi.advanceTimersByTime(FOLLOW_UP_EVERY_MS * 5); });
 expect(ask).toHaveBeenCalledTimes(3);
 act(() => { vi.advanceTimersByTime(FOLLOW_UP_MOVED_MS + 10); });
 expect(view.result.current.state).toBe("idle");
});

it("a task that never changes is asked for at most 30 s, then the page says it has not caught up", () => {
 const ask = vi.fn();
 const view = renderHook(() => useDecisionFollowUp(ask, "same", true));
 act(() => { view.result.current.begin(); });
 act(() => { vi.advanceTimersByTime(FOLLOW_UP_MS + 10); });
 expect(view.result.current.state).toBe("late");
 const asked = ask.mock.calls.length;
 expect(asked).toBeLessThanOrEqual(Math.ceil(FOLLOW_UP_MS / FOLLOW_UP_EVERY_MS));
 act(() => { vi.advanceTimersByTime(FOLLOW_UP_EVERY_MS * 4); });
 expect(ask).toHaveBeenCalledTimes(asked);
 act(() => { view.result.current.stop(); });
 expect(view.result.current.state).toBe("idle");
});

it("a hidden page does not ask", () => {
 const ask = vi.fn();
 const view = renderHook(() => useDecisionFollowUp(ask, "same", false));
 act(() => { view.result.current.begin(); });
 act(() => { vi.advanceTimersByTime(FOLLOW_UP_EVERY_MS * 4); });
 expect(ask).not.toHaveBeenCalled();
});

const failing = async (client: QueryClient, key: string[]) => { await act(async () => { await client.fetchQuery({ queryKey: key, queryFn: () => Promise.reject(new Error("down")), retry: false, staleTime: 0 }).catch(() => undefined); }); };
const answering = async (client: QueryClient, key: string[]) => { await act(async () => { await client.fetchQuery({ queryKey: key, queryFn: () => Promise.resolve("ok"), retry: false, staleTime: 0 }); }); };

it("one failed read of the task is not 'reconnecting'; two in a row are; an answer resets it", async () => {
 vi.useRealTimers();
 const client = new QueryClient(), key = ["session", "ses_x"];
 const view = renderHook(() => useFailedReadsInARow(client, key));
 expect(BEHIND_FAILED_READS).toBe(2);
 await failing(client, key);
 expect(view.result.current).toBe(1);
 await failing(client, key);
 expect(view.result.current).toBe(2);
 await answering(client, key);
 expect(view.result.current).toBe(0);
 await failing(client, key);
 expect(view.result.current).toBe(1);
});

it("a part of the page is behind after two failed reads in a row, or after 45 s, and not after one failed read", async () => {
 vi.useRealTimers();
 const client = new QueryClient(), key = ["session", "ses_x", "events"];
 await answering(client, key);
 const stopWatching = new QueryObserver(client, { queryKey: key, queryFn: () => Promise.resolve("ok"), enabled: false }).subscribe(() => undefined);
 const view = renderHook(() => useReadsBehind(client, [key], true));
 expect(view.result.current).toBe(false);
 await failing(client, key);
 await act(async () => { await new Promise(resolve => setTimeout(resolve, 5_100)); });
 expect(view.result.current).toBe(false);
 await failing(client, key);
 await act(async () => { await new Promise(resolve => setTimeout(resolve, 5_100)); });
 expect(view.result.current).toBe(true);
 stopWatching();
 expect(BEHIND_NOTE_MS).toBe(45_000);
}, 20_000);
