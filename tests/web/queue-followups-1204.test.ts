// @vitest-environment jsdom
// Queue follow-ups (web): a long Running or Waiting group on the project page shows its first six cards and a "Show all N" button that opens the rest in place ("Show fewer" folds it back, keyboard focus stays on the
// button, nothing at all for six or fewer); a task that started from the line under a limit lowered while it waited says so on its page and card, in Code's own words, and says nothing when Code sent none.
import { afterEach, expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { createMemoryRouter, MemoryRouter, RouterProvider, Routes, Route } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { TILE_GROUP_VISIBLE } from "../../packages/ui/src/screens/project/CollapsibleTiles.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { SessionTile } from "../../packages/ui/src/screens/live/SessionTile.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { projectFixture } from "./support/project-fixture.js";
import { liveFixture } from "./support/live-fixture.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { readTask, workRows } from "../../packages/ui/src/api/work.js";
import { rowDetail } from "../../packages/ui/src/screens/work/WorkPreviewList.js";
import { NOW, task as workTaskFixture } from "./support/work-fixture.js";
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const letters = (n: number): string => String.fromCharCode(97 + Math.floor(n / 26) % 26) + String.fromCharCode(97 + (n % 26));
const sessionId = (n: number): string => "ses_bbbbbbbbbbbbbbbbbb" + letters(n);
const running = (n: number) => liveFixture({ sessionId: sessionId(n), title: `Running task ${String(n)}`, status: "running", statusWords: "Running", actions: ["watch", "stop"] });
const waiting = (n: number) => liveFixture({ sessionId: sessionId(100 + n), title: `Waiting task ${String(n)}`, status: "waiting", statusWords: "Queued", queuePosition: n, actions: ["watch", "stop"] });

const needsPerson = (n: number) => liveFixture({ sessionId: sessionId(200 + n), title: `Blocked task ${String(n)}`, status: "needs_person", statusWords: "Waiting for you", step: "Needs a person", actions: ["watch", "comment", "close"] });

function mountProject(going: number, line: number, blocked = 0) {
  const body = projectFixture({ running: [...Array.from({ length: going }, (_, i) => running(i + 1)), ...Array.from({ length: blocked }, (_, i) => needsPerson(i + 1)), ...Array.from({ length: line }, (_, i) => waiting(i + 1))] });
  const f = fakeHost(async request => request.path === "/v1/app/me" ? { status: 200, body: meFixture() } : request.path === "/v1/app/changes" ? { status: 200, body: { notices: [], next: "settled" } } : request.path.endsWith("/start-preview") ? { status: 200, body: { state: "disabled" } } : { status: 200, body });
  const query = createQueryClient(), ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/projects/payments"], children: h(Announcer, { children: h(Routes, {}, h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) })) }) }) }) }));
  return { close() { ui.unmount();query.clear(); } };
}
const cards = (group: string) => within(screen.getByTestId(group)).queryAllByRole("article");

it("a group of more than six shows the first six and Show all N, opens in place, and Show fewer folds it back with focus kept on the button", async () => {
  const view = mountProject(9, 8);
  await screen.findByTestId("tasks-running");
  // Running: 9 tasks, 6 shown. Waiting: 8 tasks, 6 shown, in order.
  expect(cards("tasks-running")).toHaveLength(TILE_GROUP_VISIBLE);
  expect(cards("tasks-waiting")).toHaveLength(TILE_GROUP_VISIBLE);
  expect(within(screen.getByTestId("tasks-waiting")).queryByText("Waiting task 7")).toBeNull();
  const running9 = within(screen.getByTestId("tasks-running")).getByRole("button", { name: "Show all 9" });
  const waiting8 = within(screen.getByTestId("tasks-waiting")).getByRole("button", { name: "Show all 8" });
  expect(running9.getAttribute("aria-expanded")).toBe("false");
  expect(waiting8.getAttribute("aria-controls")).toBeTruthy();
  // Opening one group leaves the other alone.
  running9.focus();
  fireEvent.click(running9);
  expect(cards("tasks-running")).toHaveLength(9);
  expect(cards("tasks-waiting")).toHaveLength(6);
  const fewer = within(screen.getByTestId("tasks-running")).getByRole("button", { name: "Show fewer" });
  expect(fewer).toBe(running9);
  expect(fewer.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(fewer);
  fireEvent.click(fewer);
  expect(cards("tasks-running")).toHaveLength(6);
  expect(document.activeElement).toBe(fewer);
  expect(fewer.textContent).toBe("Show all 9");
  // Waiting opens in its place order.
  fireEvent.click(waiting8);
  expect(cards("tasks-waiting").map(card => within(card).getByRole("heading").textContent)).toEqual(Array.from({ length: 8 }, (_, i) => `Waiting task ${String(i + 1)}`));
  view.close();
});

it("a task that needs a person is listed under Needs a person, never under Running (G1204-80)", async () => {
  const view = mountProject(1, 0, 2);
  await screen.findByTestId("tasks-needs-person");
  expect(cards("tasks-running").map(card => within(card).getByRole("heading").textContent)).toEqual(["Running task 1"]);
  expect(cards("tasks-needs-person").map(card => within(card).getByRole("heading").textContent)).toEqual(["Blocked task 1", "Blocked task 2"]);
  expect(within(screen.getByTestId("tasks-needs-person")).getAllByText("Needs a person").length).toBeGreaterThan(0);
  view.close();
  // With nothing running, the blocked tasks stand alone and no empty Running group is drawn.
  const only = mountProject(0, 0, 1);
  await screen.findByTestId("tasks-needs-person");
  expect(screen.queryByTestId("tasks-running")).toBeNull();
  only.close();
});

it("six or fewer tasks in a group have no button at all, and seven has one", async () => {
  const six = mountProject(6, 1);
  await screen.findByTestId("tasks-running");
  expect(cards("tasks-running")).toHaveLength(6);
  expect(screen.queryByRole("button", { name: /Show all|Show fewer/u })).toBeNull();
  six.close();
  const seven = mountProject(7, 0);
  await screen.findByTestId("tasks-running");
  expect(cards("tasks-running")).toHaveLength(6);
  expect(screen.getByRole("button", { name: "Show all 7" })).toBeTruthy();
  seven.close();
});

function tile(over: Record<string, unknown>) {
  const f = fakeHost(async r => r.path === "/v1/app/me" ? { status: 200, body: meFixture() } : { status: 200, body: {} });
  const query = createQueryClient(), router = createMemoryRouter([{ path: "/", element: h(SessionTile, { tile: liveFixture(over as never), onChanged: async () => undefined, projectCard: true }) }]);
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
  return { close() { ui.unmount();router.dispose();query.clear(); } };
}

it("a card of a task that started under a lowered limit says so in Code's short line, and a card without one says nothing", () => {
  const lowered = tile({ status: "running", statusWords: "Running", limitLoweredWords: "Limit lowered to $2.50 while it waited" });
  expect(screen.getByTestId("tile-limit-lowered").textContent).toBe("Limit lowered to $2.50 while it waited");
  lowered.close();
  const plain = tile({ status: "running", statusWords: "Running" });
  expect(screen.queryByTestId("tile-limit-lowered")).toBeNull();
  plain.close();
});

function mountTask(extra: Record<string, unknown>) {
  const session = workspaceFixture({ status: "running" }, { status: "RUNNING", queuedStart: { queuedAt: "2026-12-03T10:00:00.000Z" }, ...extra });
  const f = fakeHost(async r => {
    if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
    if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
    if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
    if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
    if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
    if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
    return { status: 200, body: { session } };
  });
  const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
  return { close() { ui.unmount();router.dispose();query.clear(); } };
}

it("the task page says the limit changed while it waited, in Code's own sentence, next to the started notice", async () => {
  const words = "The limit changed to $2.50 while it waited; it runs under $2.50.";
  const view = mountTask({ limitLoweredWhileQueued: { at: "2026-12-03T10:00:00.000Z", limitMicros: 2_500_000, words, cardWords: "Limit lowered to $2.50 while it waited" } });
  expect((await screen.findByTestId("task-limit-lowered")).textContent).toBe(words);
  expect(screen.getByTestId("task-queued-started")).toBeTruthy();
  view.close();
});

it("the task page says nothing about a lowered limit when Code sent no sentence for it, or no field", async () => {
  const none = mountTask({});
  await screen.findByTestId("task-queued-started");
  expect(screen.queryByTestId("task-limit-lowered")).toBeNull();
  none.close();
  const bare = mountTask({ limitLoweredWhileQueued: { at: "2026-12-03T10:00:00.000Z", limitMicros: 2_500_000 } });
  await screen.findByTestId("task-queued-started");
  expect(screen.queryByTestId("task-limit-lowered")).toBeNull();
  bare.close();
});

it("a Work list row of a task that started under a lowered limit says so under its title: with the amount as Code sent it, without one for a reader who may not see money, and nothing otherwise", () => {
  const id = "aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa";
  const rowOf = (extra: Record<string, unknown>) => workRows([readTask({ ...workTaskFixture(id, "Retry", {}, "IMPLEMENT", "RUNNING"), ...extra })!], [], NOW)[0]!;
  expect(rowDetail(rowOf({ limitLoweredWords: "Limit lowered to $2.50 while it waited" }), false)).toContain("Limit lowered to $2.50 while it waited");
  const plain = rowDetail(rowOf({ limitLoweredWords: "Limit lowered while it waited" }), false);
  expect(plain).toContain("Limit lowered while it waited");
  expect(plain).not.toMatch(/\$|\d/u);
  expect(rowDetail(rowOf({}), false)).not.toContain("Limit lowered");
  // A line that is not a plain sentence is not used.
  expect(readTask({ ...workTaskFixture(id, "Odd", {}, "IMPLEMENT", "RUNNING"), limitLoweredWords: "x\u202ey" })!.limitLoweredWords).toBeUndefined();
});
