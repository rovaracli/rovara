// @vitest-environment jsdom
// Beta 2026-12-08: one open tab of a server without live updates ticked every minute and re-read every active query at once (about 63 Cloud requests, about 165 Code calls).
//   (a) a tick re-reads only a short list (nav, home, decisions and the screen's current read), staggered by a random 0 to 30 s per tab, still skipping hidden tabs;
//   (a2) the task list (Needs-you rows and the badge) is read again by a tick only when the decisions waiting on the person changed;
//   (b) a session page opens ONE realtime client;
//   (f) an open page asks `/app/version` every few minutes; when the build differs it stops ticking and says to reload.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryObserver } from "@tanstack/react-query";
import { act, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { createNoticeInvalidator, TICK_MIN_AGE_MS } from "../../packages/ui/src/realtime/invalidate.js";
import { readTask, type ReadTask } from "../../packages/ui/src/api/work-read.js";
import { needsYouOf } from "../../packages/ui/src/api/needs-you.js";
import { REALTIME_OFF_JITTER_MS, REALTIME_OFF_REFRESH_MS, appIsStale, createRealtimeClient, markAppStale } from "../../packages/ui/src/realtime/client.js";
import { VERSION_CHECK_JITTER_MS, VERSION_CHECK_MS, VersionBanner } from "../../packages/ui/src/shell/VersionBanner.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

beforeEach(() => { vi.spyOn(Math, "random").mockReturnValue(0); });
afterEach(() => { vi.useRealTimers();vi.restoreAllMocks(); });
const settle = () => vi.advanceTimersByTimeAsync(0);
const notFound = () => new ApiError(404, "NOT_FOUND", "x");

// The reads of a Home tab like beta's: the frame, Home, Live, decisions, the inbox, projects with their overviews, and a task page's reads.
const SCREEN_READS: unknown[][] = [["nav"], ["home"], ["live"], ["decisions"], ["inbox", "badge"], ["inbox", "list"], ["me"], ["agents"], ["projects"], ["environment"], ["work", "tasks"],
 ["project", "payments", "overview"], ["project", "billing", "overview"], ["project", "search", "overview"], ["session", "ses_a"], ["session", "ses_a", "events"], ["session", "ses_a", "messages"]];
function screenReads() {
 const query = createQueryClient(), calls: string[] = [];
 const observers = SCREEN_READS.map(queryKey => new QueryObserver(query, { queryKey, queryFn: () => { calls.push(JSON.stringify(queryKey));return Promise.resolve({ queryKey }); }, retry: false }).subscribe(() => undefined));
 return { query, calls, stop: () => { for (const unsubscribe of observers) unsubscribe();query.clear(); } };
}

describe("(a) a tick re-reads only the listed queries", () => {
 async function made(run: (query: ReturnType<typeof screenReads>["query"]) => void) {
  vi.useFakeTimers();vi.setSystemTime(new Date("2026-12-08T12:00:00Z"));
  const view = screenReads();await vi.advanceTimersByTimeAsync(10);expect(view.calls).toHaveLength(SCREEN_READS.length);
  await vi.advanceTimersByTimeAsync(REALTIME_OFF_REFRESH_MS);view.calls.length = 0;run(view.query);await vi.advanceTimersByTimeAsync(10);
  const calls = [...view.calls];view.stop();return calls;
 }
 it("the Home tick reads nav, home and decisions and nothing else; a task page adds its own task, not its events or messages", async () => {
  expect(await made(query => createNoticeInvalidator(query).tick())).toEqual([["nav"], ["home"], ["decisions"]].map(key => JSON.stringify(key)));
  const session = await made(query => createNoticeInvalidator(query).tick([{ queryKey: ["session", "ses_a"], exact: true }]));
  expect(session.sort()).toEqual([["decisions"], ["home"], ["nav"], ["session", "ses_a"]].map(key => JSON.stringify(key)));
 });
 it("requests of one tick: 17 before (every active query), 3 after on Home and 4 on a task page", async () => {
  const before = await made(query => { void query.invalidateQueries({ refetchType: "active" }); });
  const home = await made(query => createNoticeInvalidator(query).tick());
  const task = await made(query => createNoticeInvalidator(query).tick([{ queryKey: ["session", "ses_a"], exact: true }]));
  expect([before.length, home.length, task.length]).toEqual([SCREEN_READS.length, 3, 4]);
 });
 it("a read made a moment ago is not made again by the tick", async () => {
  const calls = await made(query => { createNoticeInvalidator(query).tick(); });
  expect(calls).toHaveLength(3);
  vi.useFakeTimers();const view = screenReads();await vi.advanceTimersByTimeAsync(10);view.calls.length = 0;
  createNoticeInvalidator(view.query).tick();await vi.advanceTimersByTimeAsync(10);
  expect(view.calls).toEqual([]);expect(TICK_MIN_AGE_MS).toBeGreaterThan(0);view.stop();
 });
 it("the client's timer calls onTick (never onReset) after this tab's random offset, and skips hidden tabs", async () => {
  vi.useFakeTimers();vi.spyOn(Math, "random").mockReturnValue(0.5);
  const f = fakeHost();f.realtimeToken.mockRejectedValue(notFound());
  const onTick = vi.fn(), onReset = vi.fn(), client = createRealtimeClient(f.host, { onNotice: vi.fn(), onStatus: vi.fn(), onTick, onReset });client.start();await settle();
  const offset = Math.floor(0.5 * REALTIME_OFF_JITTER_MS);
  await vi.advanceTimersByTimeAsync(REALTIME_OFF_REFRESH_MS + offset - 1);expect(onTick).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);expect(onTick).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(REALTIME_OFF_REFRESH_MS);expect(onTick).toHaveBeenCalledTimes(2);expect(onReset).not.toHaveBeenCalled();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  await vi.advanceTimersByTimeAsync(REALTIME_OFF_REFRESH_MS * 3);expect(onTick).toHaveBeenCalledTimes(2);
  client.stop();
 });
 it("two tabs of one deployment do not tick together: the offsets differ", async () => {
  vi.useFakeTimers();
  const ticks: number[] = [];
  for (const random of [0.1, 0.9]) {
   vi.spyOn(Math, "random").mockReturnValue(random);
   const f = fakeHost();f.realtimeToken.mockRejectedValue(notFound());
   const start = Date.now(), client = createRealtimeClient(f.host, { onNotice: vi.fn(), onStatus: vi.fn(), onTick: () => { ticks.push(Date.now() - start); } });client.start();await settle();
   await vi.advanceTimersByTimeAsync(REALTIME_OFF_REFRESH_MS + REALTIME_OFF_JITTER_MS);client.stop();
  }
  expect(ticks).toHaveLength(2);expect(ticks[1]! - ticks[0]!).toBeGreaterThan(20_000);
 });
});

describe("(a2) a new waiting decision re-reads the task list once; an unchanged tick does not", () => {
 const now = new Date("2026-12-08T12:00:00Z");
 const task = (id: string, patch: Record<string, unknown> = {}): ReadTask => readTask({ taskId: id, title: "Task " + id, project: "web", status: "RUNNING", updatedAt: now.toISOString(), createdAt: now.toISOString(), sessionId: "ses_" + id.padEnd(20, "a"), pullRequests: [], ...patch })!;
 const review = task("pr1", { workflow: { stage: "WAIT_FOR_MERGE", state: "WAITING", path: "STANDARD" }, pullRequests: [{ repository: "acme/web", number: 9, url: "https://github.com/acme/web/pull/9", state: "open" }] });
 /** A focused Home tab: the frame, Home, the decisions and the task list on screen, each read counted. */
 async function homeTab() {
  vi.useFakeTimers();vi.setSystemTime(now);
  const query = createQueryClient(), state = { decisions: [] as unknown[], tasks: [task("r1")] }, reads = { tasks: 0, decisions: 0 };
  const read = (queryKey: unknown[]) => () => { if (queryKey[0] === "decisions") { reads.decisions += 1;return Promise.resolve(state.decisions); } if (queryKey[0] === "work") { reads.tasks += 1;return Promise.resolve(state.tasks); } return Promise.resolve({}); };
  const observers = [["nav"], ["home"], ["decisions"], ["work", "tasks"]].map(queryKey => new QueryObserver(query, { queryKey, queryFn: read(queryKey), retry: false }).subscribe(() => undefined));
  await vi.advanceTimersByTimeAsync(10);
  const invalidator = createNoticeInvalidator(query);
  const badge = () => needsYouOf({ tasks: query.getQueryData<ReadTask[]>(["work", "tasks"]) ?? [], decisions: [], homeCards: [], homeTotal: 0, batches: [], now }).count;
  const tick = async () => { await vi.advanceTimersByTimeAsync(REALTIME_OFF_REFRESH_MS);invalidator.tick();await vi.advanceTimersByTimeAsync(10); };
  return { state, reads, badge, tick, stop: () => { invalidator.stop();for (const unsubscribe of observers) unsubscribe();query.clear(); } };
 }
 it("a new decision waiting on the person shows in Needs-you and the badge within one tick", async () => {
  const tab = await homeTab();
  expect(tab.badge()).toBe(0);
  await tab.tick();
  expect(tab.reads.tasks).toBe(1);
  // A review starts waiting on the person: the decisions list names it, and the task list now holds its row.
  tab.state.decisions = [{ card: { id: "review_code:pr1", status: "pending" } }];
  tab.state.tasks = [task("r1"), review];
  await tab.tick();
  expect(tab.reads.decisions).toBe(3);
  expect(tab.reads.tasks).toBe(2);
  expect(tab.badge()).toBe(1);
  // The same decision on the next tick: the task list is not read again.
  await tab.tick();
  expect(tab.reads.tasks).toBe(2);
  tab.stop();
 });
 it("an unchanged tick does not re-read the task list", async () => {
  const tab = await homeTab();
  tab.state.decisions = [];
  for (let n = 0; n < 3; n += 1) await tab.tick();
  expect(tab.reads.decisions).toBe(4);
  expect(tab.reads.tasks).toBe(1);
  tab.stop();
 });
});

describe("(b) a session page opens one realtime client", () => {
 function mount(path: string) {
  const live = workspaceFixture();
  const f = fakeHost(async r => {
   if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
   if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
   if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
   if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
   if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
   if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
   return { status: 200, body: { session: live } };
  });
  const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: [path] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
  return { ...f, close() { ui.unmount();router.dispose();query.clear(); } };
 }
 for (const [name, search] of [["the task page", ""], ["the older details page (?view=details&legacy=1, SessionScreen)", "?view=details&legacy=1"]] as const) it(`${name} asks for one live token and opens one socket (the page wakes its client as it starts it: that is no second attempt)`, async () => {
  const f = mount("/s/" + SESSION_FIXTURE_ID + search);
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 150)); });
  expect(f.realtimeToken).toHaveBeenCalledTimes(1);expect(f.sockets).toHaveLength(1);
  f.close();
  expect(f.sockets.every(({ socket }) => socket.closed)).toBe(true);
 });
});

describe("(f) the version check", () => {
 function bannerHost(newer: () => Promise<boolean>) {
  const f = fakeHost();(f.host as { newerAppAvailable?: () => Promise<boolean> }).newerAppAvailable = newer;
  (f.host as { navigate: (url: string) => void }).navigate = vi.fn();
  return f;
 }
 it("asks every few minutes and, when the build differs, stops ticking and says to reload", async () => {
  vi.useFakeTimers();
  const newer = vi.fn(async () => false), f = bannerHost(newer);
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(VersionBanner, {}) }));
  await act(async () => { await vi.advanceTimersByTimeAsync(VERSION_CHECK_JITTER_MS);await settle(); });
  expect(newer).toHaveBeenCalledTimes(1);expect(screen.queryByRole("status")).toBeNull();
  // The page's own realtime client is ticking on a timer.
  f.realtimeToken.mockRejectedValue(notFound());
  const onTick = vi.fn(), client = createRealtimeClient(f.host, { onNotice: vi.fn(), onStatus: vi.fn(), onTick });client.start();await settle();
  await vi.advanceTimersByTimeAsync(REALTIME_OFF_REFRESH_MS + REALTIME_OFF_JITTER_MS);expect(onTick).toHaveBeenCalledTimes(1);
  newer.mockResolvedValue(true);
  await act(async () => { await vi.advanceTimersByTimeAsync(VERSION_CHECK_MS);await settle(); });
  expect(appIsStale(f.host)).toBe(true);
  expect(screen.getByRole("status").textContent).toContain("A new version is available. Reload to update.");
  const ticked = onTick.mock.calls.length;
  await vi.advanceTimersByTimeAsync(REALTIME_OFF_REFRESH_MS * 5);expect(onTick).toHaveBeenCalledTimes(ticked);
  // It asks no more once it knows.
  const asked = newer.mock.calls.length;await vi.advanceTimersByTimeAsync(VERSION_CHECK_MS * 3);expect(newer).toHaveBeenCalledTimes(asked);
  client.stop();ui.unmount();
 });
 it("a failed or hidden check changes nothing", async () => {
  vi.useFakeTimers();
  const f = bannerHost(vi.fn(async () => { throw new Error("offline"); }));
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(VersionBanner, {}) }));
  await act(async () => { await vi.advanceTimersByTimeAsync(VERSION_CHECK_JITTER_MS + VERSION_CHECK_MS * 2);await settle(); });
  expect(appIsStale(f.host)).toBe(false);expect(screen.queryByRole("status")).toBeNull();ui.unmount();
 });
 it("marking a host stale tells the banner at once", async () => {
  const f = bannerHost(async () => false);
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(VersionBanner, {}) }));
  act(() => { markAppStale(f.host); });
  expect(screen.getByRole("status").textContent).toContain("Reload to update");ui.unmount();
 });
});
