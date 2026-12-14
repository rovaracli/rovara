// @vitest-environment jsdom
// Work list tests carried over from the deleted work-inbox-unit.test.ts (owner 12-13): the Work page itself stays, so what it checked still holds; the Inbox cases and the peek cases went with the Inbox and the Tasks peek.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { WorkPreviewScreen as WorkScreen } from "../../packages/ui/src/screens/work/WorkPreviewScreen.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { CARDS, EVENTS, ID, PLAN, PROOF, QUESTION_SESSION, NOW, TASKS, decisionsView, task } from "./support/work-fixture.js";
import { expectNoAxeViolations } from "./support/axe.js";

beforeEach(() => { vi.setSystemTime(NOW); });
afterEach(() => { vi.useRealTimers();localStorage.clear(); });
const fail = (status = 403): ApiResponse => ({ status, body: { error: { code: "FORBIDDEN", message: "Read refused." } } });
function mount(path = "/app/live", initial: Record<string, ApiResponse> = {}) {
 const replies: Record<string, ApiResponse> = {
  "/v1/app/me": { status: 200, body: meFixture() },
  "/v1/app/sessions": { status: 200, body: { tasks: TASKS } },
  "/v1/app/decisions": { status: 200, body: decisionsView() },
  "/v1/app/involved": { status: 200, body: { tasks: [] } },
  "/v1/app/home": { status: 200, body: { cards: [], total: 0 } },
  "/v1/app/lessons/inbox": { status: 200, body: { state: "on", batches: [], unavailable: [] } },
  "/v1/app/inbox": { status: 200, body: { items: [], unread: 0 } },
  "/v1/app/inbox/project-notices": { status: 200, body: { items: [] } },
  "/v1/app/nav": { status: 200, body: navFixture({ projects: [] }) },
  ...initial,
 };
 const f = fakeHost(async request => replies[request.path.split("?")[0]!] ?? (request.path.endsWith("/documents/plan") ? { status: 200, body: PLAN } : request.path.endsWith("/evidence") ? { status: 200, body: PROOF } : request.path.endsWith("/events") ? { status: 200, body: EVENTS } : request.path.endsWith("/comments") ? { status: 200, body: { comments: [] } } : { status: 404, body: { error: { code: "NOT_FOUND", message: "not served" } } }));
 const query = createQueryClient(), where = { current: "" };
 function Where() { const location = useLocation();where.current = location.pathname + location.search;return null; }
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [path], children: h(Announcer, { children: h("div", {}, h(Where), h(Routes, {}, h(Route, { path: "/app/live", element: h(WorkScreen) }))) }) }) }) }));
 return { ...f, ...view, query, replies, where, close() { view.unmount();query.clear(); } };
}

it("Work filters loaded tasks, searches without changing unrelated parameters, and clears no-matches", async () => {
 const f = mount("/app/live?keep=yes");await screen.findByRole("button", { name: /^Working/u });
 fireEvent.click(screen.getByRole("button", { name: /^Working/u }));
 expect(document.querySelectorAll("button[data-task-id]")).toHaveLength(1);
 expect(document.querySelector("button[data-task-id]")?.textContent).toContain("Speed up");
 fireEvent.change(screen.getByRole("searchbox", { name: "Search work" }), { target: { value: "absent" } });
 // The address follows the box after a short pause (WorkSearchField), so the list narrows then.
 expect(await screen.findByText("No tasks match this filter")).toBeTruthy();expect(f.where.current).toContain("keep=yes");expect(f.where.current).toContain("q=absent");
 fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));expect(document.querySelectorAll("button[data-task-id]").length).toBeGreaterThan(1);f.close();
});
it("Work Waiting on someone includes waiting tasks and Finished includes served completion only (Code's status words)", async () => {
 const f = mount();f.close();const w = mount("/app/live");await screen.findByRole("button", { name: /^Waiting on someone/u });
 fireEvent.click(screen.getByRole("button", { name: /^Waiting on someone/u }));
 expect(document.querySelector(`button[data-task-id="${ID.waiting}"]`)).toBeTruthy();
 expect(document.querySelector(`button[data-task-id="${ID.running}"]`)).toBeNull();
 fireEvent.click(screen.getByRole("button", { name: /^Done/u }));expect(document.querySelectorAll("button[data-task-id]")).toHaveLength(1);w.close();
});
it("Work unknown selection never substitutes an unrelated task", async () => {
 const f = mount("/app/live?task=missing");expect(await screen.findByTestId("work-selection-unavailable")).toBeTruthy();
 expect(screen.queryByTestId("pane-title")).toBeNull();expect(f.where.current).toContain("task=missing");f.close();
});
it("Work empty loaded rows never claim that the complete queue is empty", async () => {
 const f = mount("/app/live", { "/v1/app/sessions": { status: 200, body: { tasks: [] } }, "/v1/app/decisions": { status: 200, body: decisionsView([]) } });
 expect(await screen.findByTestId("work-empty")).toBeTruthy();expect(screen.getByTestId("work").textContent).toContain("Start a task from a project");f.close();
});
for (const theme of ["light", "dark"] as const) it("has accessible Work filters in " + theme, async () => {
 const f = mount();document.documentElement.dataset.theme = theme;await screen.findByRole("button", { name: /Add a retry/u });await expectNoAxeViolations(f.container);f.close();
 const w = mount("/app/live");await screen.findByRole("button", { name: /^Working/u });await expectNoAxeViolations(w.container);w.close();
});

it("Work Running includes served running work and a starting task (labelled Starting); All keeps unread work distinguishable", async () => {
 const queuedId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", unreadId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
 const f = mount("/app/live?filter=running", { "/v1/app/sessions": { status: 200, body: { tasks: [TASKS[1], task(queuedId, "Queued work", { status: "STARTING", workflow: undefined }), task(unreadId, "Unread work", { status: "SUCCEEDED", workflow: undefined, detail: "unread" })] } } });
 try {
  await waitFor(() => expect(document.querySelector(`button[data-task-id="${ID.running}"]`)).toBeTruthy());
  // A starting task counts under Running (mocks 12-11, G1203-62) and says "Starting"; unread work does not.
  expect(document.querySelector(`button[data-task-id="${queuedId}"]`)).toBeTruthy();
  expect(screen.getAllByTestId("work-status-starting")[0]?.textContent).toBe("Starting");
  expect(document.querySelector(`button[data-task-id="${unreadId}"]`)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /^All/u }));
  const queued = document.querySelector<HTMLButtonElement>(`button[data-task-id="${queuedId}"]`)!;
  const unread = document.querySelector<HTMLButtonElement>(`button[data-task-id="${unreadId}"]`)!;
  // Starting without a queue line is a machine getting ready, not a wait in line.
  expect(queued.textContent).toContain("Getting ready");
  expect(queued.textContent).not.toContain("In the queue");
  expect(unread.textContent).toContain("Open it to see its step");
  // A click opens the task page (the Tasks peek is deleted, owner 12-13).
  fireEvent.click(unread);
  await waitFor(() => expect(f.where.current).toBe("/app/sessions/" + unreadId));
 } finally { f.close(); }
});

// Owner 12-13: the Tasks peek is deleted; a saved `?task=<id>` link opens the task page itself, at the served session or task address.
for (const [name, taskId, sessionId] of [["session", ID.question, QUESTION_SESSION], ["task", ID.plan, ID.plan]] as const) it("a saved Work link opens the task page at the served " + name + " destination, with no write", async () => {
 const f = mount("/app/live?task=" + taskId);
 try {
  await waitFor(() => expect(f.where.current).toBe("/app/sessions/" + sessionId));
  expect(f.request.mock.calls.every(([request]) => request.method === "GET")).toBe(true);
 } finally { f.close(); }
});

// Composition proof: removing the shared table/chips or wiring to the wrong URL breaks these assertions.
it("Work composes a shared selectable table and current status without claiming readiness", async () => {
 const f = mount("/app/live?filter=running");
 try {
  const table = await screen.findByRole("table", { name: "Work tasks" });
  expect(within(screen.getByRole("region", { name: "Work list" })).queryByRole("button", { name: /^(Approve|Request changes|Reject|Choose|Merge|Stop(?!ped)|Send|Keep|Edit|Drop)/u })).toBeNull();
  const row = within(table).getByRole("row", { name: /Speed up the search index/u });
  expect(within(row).getByRole("img", { name: "Running" })).toBeTruthy();
  fireEvent.keyDown(row, { key: "Enter" });
  await waitFor(() => expect(f.where.current).toBe("/app/sessions/" + ID.running));
  expect(f.request.mock.calls.every(([r]) => r.method === "GET")).toBe(true);
 } finally { f.close(); }
});
it("R1 latest task refusal withdraws the table", async () => {
 const f = mount("/app/live");
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  f.replies["/v1/app/sessions"] = fail();
  await act(async () => { await f.query.invalidateQueries({ queryKey: ["work", "tasks"] }); });
  await waitFor(() => expect(screen.queryByRole("table", { name: "Work tasks" })).toBeNull());
  expect(screen.queryByTestId("pane-title")).toBeNull();
  expect(screen.queryByRole("img", { name: "Running" })).toBeNull();
 } finally { f.close(); }
});

it("R4 a decision sentence saying Merged never becomes merge evidence", async () => {
 const f = mount("/app/live", { "/v1/app/sessions": { status: 200, body: { tasks: [TASKS[0]] } }, "/v1/app/decisions": { status: 200, body: decisionsView([{ ...CARDS[0]!, next: { ...CARDS[0]!.next, text: "Merged" } }]) } });
 try {
  const table = await screen.findByRole("table", { name: "Work tasks" });
  expect(within(table).getByRole("img", { name: "Needs you" })).toBeTruthy();
  expect(within(table).queryByRole("img", { name: "Merged" })).toBeNull();
 } finally { f.close(); }
});
it("R4 a bare success without a current step says Done (its own line says Finished), never Checking", async () => {
 const f = mount("/app/live", { "/v1/app/sessions": { status: 200, body: { tasks: [task(ID.running, "Step not served", { status: "SUCCEEDED", workflow: undefined })] } }, "/v1/app/decisions": { status: 200, body: decisionsView([]) } });
 try {
  const table = await screen.findByRole("table", { name: "Work tasks" });
  expect(within(table).getAllByRole("img", { name: "Done" })).toHaveLength(1);
  expect(within(table).queryByRole("img", { name: "Checking" })).toBeNull();
 } finally { f.close(); }
});

// Reworked screens (boards 2a-2f, 10b): counts, the short peek, the 4e error block and Work wording.
it("Work tabs count only the served rows, and a failed list has no counts", async () => {
 const f = mount("/app/live");
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  expect(screen.getByRole("button", { name: "All · 7" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Working · 1" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Done · 1" })).toBeTruthy();
  f.replies["/v1/app/sessions"] = fail();
  await act(async () => { await f.query.invalidateQueries({ queryKey: ["work", "tasks"] }); });
  await screen.findByTestId("load-error");
  await waitFor(() => expect(screen.getByRole("button", { name: "All" })).toBeTruthy());
  expect(screen.getByRole("button", { name: "Working" })).toBeTruthy();
 } finally { f.close(); }
});
it("Work uses Work wording, with no Inbox sentence under a row", async () => {
 const f = mount("/app/live?filter=running");
 try {
  await screen.findByRole("table", { name: "Work tasks" });
  expect(screen.getByTestId("work").textContent).not.toMatch(/No attention items shown|Nothing shown needs you/u);
  expect(screen.getByTestId("work").textContent).not.toContain("Checked on commit");
 } finally { f.close(); }
});
it("/app/live access lost wipes every earlier row and shows the shared error block in full", async () => {
 const f = mount("/app/live");
 try {
  await waitFor(() => expect(document.querySelector("button[data-task-id]")).toBeTruthy());
  f.replies["/v1/app/sessions"] = fail();
  await act(async () => { await f.query.invalidateQueries({ queryKey: ["work", "tasks"] }); });
  const block = await waitFor(() => { const found = document.querySelector<HTMLElement>(".rv-qp-error"); if (found === null) throw new Error("no block"); return found; });
  for (const word of ["What happened", "What is safe", "What to do"]) expect(block.textContent).toContain(word);
  expect(block.textContent).toContain("Nothing from before is shown");
  expect(block.querySelector("svg")).toBeTruthy();
  expect(block.querySelector(".rv-button-primary")).toBeTruthy();
  expect(block.textContent).toMatch(/Ref [A-Z-]+/u);
  expect(within(block).getByRole("button", { name: "Copy reference" })).toBeTruthy();
  await waitFor(() => expect(document.querySelector("button[data-task-id]")).toBeNull());
  expect(screen.queryByTestId("pane-title")).toBeNull();
  expect(document.querySelector("[data-state=unknown]")).toBeNull(); // no Unknown chip stands in for the error, in the header or the block
 } finally { f.close(); }
});
