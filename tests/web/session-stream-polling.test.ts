// @vitest-environment jsdom
// The stream asked for the same things far too often (782 /v1/web requests in 12 minutes in one tab). While the live connection is up a missed notice is rare, so the page asks less
// often; with no live connection it asks as before. A watching page also asks who you are less often.
import { createElement } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SessionStreamScreen, SESSION_LIVE_POLL_MS, SESSION_POLL_MS, STREAM_LIVE_POLL_MS, STREAM_POLL_MS } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { nextWait, SESSION_ACTIVITY_LIVE_POLL_MIN_MS } from "../../packages/ui/src/screens/session/ActivityPanel.js";
import { SESSION_ACTIVITY_POLL_MIN_MS } from "@agentx/contracts/web";
import { useSessionIdentity } from "../../packages/ui/src/api/session-safety.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(() => { vi.restoreAllMocks(); });

function mount() {
 const f = fakeHost(async r => {
  const path = r.path.split("?", 1)[0]!;
  if (path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (path.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (path.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "c1" } };
  if (path === "/v1/app/decisions") return { status: 404, body: {} };
  return { status: 200, body: { session: workspaceFixture({ status: "running" }, { status: "RUNNING" }) } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, close() { ui.unmount();router.dispose();query.clear(); } };
}

it("asks for new lines every 4 s and the task every 15 s without a live connection, and every 10 s and 30 s with one", async () => {
 const delays: number[] = [], real = globalThis.setInterval;
 vi.spyOn(globalThis, "setInterval").mockImplementation(((fn: () => void, ms?: number, ...rest: unknown[]) => { if (typeof ms === "number") delays.push(ms);return (real as unknown as (...args: unknown[]) => unknown)(fn, ms, ...rest); }) as typeof setInterval);
 expect([STREAM_POLL_MS, SESSION_POLL_MS, STREAM_LIVE_POLL_MS, SESSION_LIVE_POLL_MS]).toEqual([4_000, 15_000, 10_000, 30_000]);
 const f = mount();
 try {
  await screen.findByTestId("session-stream");
  await vi.waitFor(() => expect(delays).toContain(STREAM_POLL_MS));
  expect(delays).toContain(SESSION_POLL_MS);
  // (10 s is also some other timer's, so it is counted: the live pace adds one.)
  expect(delays).not.toContain(SESSION_LIVE_POLL_MS);
  const tens = delays.filter(ms => ms === STREAM_LIVE_POLL_MS).length;
  // The live connection comes up.
  await vi.waitFor(() => expect(f.sockets.length).toBeGreaterThan(0));
  f.sockets[0]!.socket.open();f.sockets[0]!.socket.message({ type: "connection_ack", connectionTimeoutMs: 900_000 });
  await vi.waitFor(() => expect(delays).toContain(SESSION_LIVE_POLL_MS));
  expect(delays.filter(ms => ms === STREAM_LIVE_POLL_MS).length).toBe(tens + 1);
  // What waits on a person is still asked for every 15 s with the connection up (it can drop without saying so), so a new card is never more than that late.
  expect(delays.slice(delays.lastIndexOf(SESSION_LIVE_POLL_MS))).toContain(SESSION_POLL_MS);
 } finally { f.close(); }
});

it("waits at least 3 s between reads of the agent's activity while the live connection is up, 1 s otherwise", () => {
 expect(SESSION_ACTIVITY_LIVE_POLL_MIN_MS).toBe(3_000);
 expect(nextWait({ events: [{} as never], full: false }, 5_000)).toBe(SESSION_ACTIVITY_POLL_MIN_MS);
 expect(nextWait({ events: [{} as never], full: false }, 5_000, true)).toBe(3_000);
 expect(nextWait({ events: [], full: false }, 1_000, true)).toBe(3_000);
 expect(nextWait({ events: [], full: false }, 4_000, true)).toBe(5_000);
 expect(nextWait({ events: [], full: true }, 5_000, true)).toBe(0);
});

it("a watching page keeps who you are for 30 s; a page that opens a composer reads it fresh on every mount", async () => {
 const count = async (stale: number) => {
  const f = fakeHost(async () => ({ status: 200, body: meFixture() })), query = createQueryClient();
  const Probe = () => { const identity = useSessionIdentity(f.host, true, stale);return createElement("span", { "data-testid": "who" }, identity.data === undefined ? "unread" : "read"); };
  const tree = () => h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: createElement(Probe) }) });
  const first = renderUi(tree());await vi.waitFor(() => expect(screen.getByTestId("who").textContent).toBe("read"));first.unmount();
  const second = renderUi(tree());await vi.waitFor(() => expect(screen.getByTestId("who").textContent).toBe("read"));await new Promise(resolve => setTimeout(resolve, 50));second.unmount();query.clear();
  return f.request.mock.calls.filter(([r]) => r.path === "/v1/app/me").length;
 };
 expect(await count(30_000)).toBe(1);
 expect(await count(0)).toBe(2);
});
