// @vitest-environment jsdom
// Code 1.21 (queue, web): a task made while every one of the person's open-task places is taken waits in line. Its page says "Queued: starts when one of your tasks finishes (2nd in line)" with the
// tasks ahead and Cancel, says nothing is spent while it waits (never "Setting up" and never a cost "updating"), its list row says the same, and a task that was stopped or started from the line says so.
import { expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider, type ApiRequest } from "../../packages/ui/src/host.js";
import { SessionStreamScreen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { CANCEL_FAILED_WORDS, aheadWords } from "../../packages/ui/src/screens/session/QueuedTask.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { involvedRows, readTask, workRows } from "../../packages/ui/src/api/work.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID, sessionFixture } from "./support/session-fixture.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { NOW, task } from "./support/work-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { liveFixture } from "./support/live-fixture.js";
import { SessionTile } from "../../packages/ui/src/screens/live/SessionTile.js";

type Session = ReturnType<typeof workspaceFixture>;
const QUEUE = { position: 2, aheadOf: ["Add a retry", "Fix duplicate refunds"] };
const waiting = (task: Record<string, unknown> = {}, actions = ["watch", "comment", "stop"]): Session => {
 const base = workspaceFixture({ status: "waiting", step: undefined as never }, { status: "STARTING", workflow: undefined, queue: QUEUE, ...task });
 return { ...base, you: { ...base.you, actions } } as Session;
};

function mount(session: Session, options: { stop?: (request: ApiRequest) => { status: number; body: unknown } } = {}) {
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
  if (r.path.endsWith("/stop") && r.method === "POST") return options.stop?.(r) ?? { status: 200, body: { session: sessionFixture({ sessionId: SESSION_FIXTURE_ID }) } };
  return { status: 200, body: { session } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, query, close() { ui.unmount();router.dispose();query.clear(); } };
}

it("shows Queued with the place in line, the tasks ahead and Cancel on the task page, and never says it is setting up", async () => {
 const f = mount(waiting());
 expect((await screen.findByTestId("task-queued-line")).textContent).toBe("Queued: starts when one of your tasks finishes (2nd in line)");
 expect(screen.getByTestId("task-queued-ahead").textContent).toBe("Ahead of it: Add a retry, Fix duplicate refunds");
 expect(screen.getByTestId("session-status").textContent).toContain("Queued");
 expect(screen.getByTestId("session-status").textContent).not.toMatch(/Setting up|Needs you|Waiting for you/u);
 expect(screen.getByTestId("session-dock").textContent).toContain("Nothing needs you. It starts by itself.");
 expect(document.body.textContent).not.toMatch(/Setting up the workspace/u);
 f.close();
});

it("reads Code's words on a list row as the row's line, and the old line without them", () => {
 const words = "Waiting for a free run slot (2nd in line). Starts automatically.";
 expect(readTask({ ...task("aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa", "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queue: { position: 2, words, aheadOf: [] } })!.queueLine).toBe(words);
 expect(readTask({ ...task("aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa", "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queue: { position: 2, aheadOf: [] } })!.queueLine).toBe("Queued: starts when one of your tasks finishes (2nd in line)");
 expect(readTask({ ...task("aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa", "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queue: { position: 2, words: "x\u202ey", aheadOf: [] } })!.queueLine).toBe("Queued: starts when one of your tasks finishes (2nd in line)");
});

it("shows Code's own words for the place in line as sent, in the same line, and the old line when Code sent none", async () => {
 const words = "Waiting for a free run slot (2nd in line). Starts automatically.";
 const f = mount(waiting({ queue: { ...QUEUE, words } }));
 expect((await screen.findByTestId("task-queued-line")).textContent).toBe(words);
 expect(screen.getAllByTestId("task-queued-line")).toHaveLength(1);
 expect(screen.getByTestId("task-queued-ahead").textContent).toBe("Ahead of it: Add a retry, Fix duplicate refunds");
 f.close();
 const base = waiting({ queue: { ...QUEUE, words } });
 const other = mount({ ...base, you: { ...base.you, owner: false } });
 expect((await screen.findByTestId("task-queued-line")).textContent).toBe(words);
 other.close();
 const old = mount(waiting({ queue: QUEUE }));
 expect((await screen.findByTestId("task-queued-line")).textContent).toBe("Queued: starts when one of your tasks finishes (2nd in line)");
 old.close();
});

it("shows the cause and the tasks that hold the places as links, from the task read's own fields (a released Code's `queue` shape beside them), to its owner only", async () => {
 const words = "Queued (2nd in line). Your company has reached its limit of 50 open tasks; an admin can raise it in Settings.";
 const holders = [{ taskId: "11111111-1111-4111-8111-111111111111", sessionId: "ses_aaaaaaaaaaaaaaaaaaaa", title: "Fix duplicate refunds", needsPerson: true }];
 const patch = { queue: { ...QUEUE, words }, queueReason: "company_full", queueHolders: holders };
 const f = mount(waiting(patch));
 expect((await screen.findByTestId("task-queued-line")).textContent).toBe(words);
 expect(screen.getByTestId("queued-holder-open").getAttribute("href")).toBe("/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa");
 expect(screen.getByTestId("queued-company-settings").getAttribute("href")).toBe("/app/admin/settings");
 f.close();
 const base = waiting(patch);
 const other = mount({ ...base, you: { ...base.you, owner: false } });
 expect((await screen.findByTestId("task-queued-line")).textContent).toBe(words);
 expect(screen.queryByTestId("queued-holders")).toBeNull();
 other.close();
 // An older Code names the holders in `queue.holding`, with no cause and no session: they are listed without a link and no Settings pointer is made up.
 const old = mount(waiting({ queue: { ...QUEUE, holding: [{ taskId: holders[0]!.taskId, title: "Fix duplicate refunds", needsPerson: true }] } }));
 expect((await screen.findByTestId("queued-holders")).textContent).toContain("Fix duplicate refunds");
 expect(screen.queryByTestId("queued-holder-open")).toBeNull();
 expect(screen.queryByTestId("queued-company-settings")).toBeNull();
 old.close();
});

it("says nothing about 'your' tasks to someone reading another person's queued task", async () => {
 const base = waiting();
 const f = mount({ ...base, you: { ...base.you, owner: false } });
 expect((await screen.findByTestId("task-queued-line")).textContent).toBe("Queued: starts when a place frees up (2nd in line)");
 expect(screen.getByTestId("task-queued").textContent).not.toMatch(/\byour\b|you were shown/iu);
 f.close();
 const ran = workspaceFixture({ status: "running" }, { status: "RUNNING", queuedStart: { queuedAt: "2026-12-03T10:00:00.000Z" } });
 const started = mount({ ...ran, you: { ...ran.you, owner: false } });
 expect((await screen.findByTestId("task-queued-started")).textContent).toBe("This queued task started. It waited in line for a free place.");
 started.close();
});

it("shows no cost line while it waits (the card says nothing is spent), never a cost Code has not measured", async () => {
 const f = mount(waiting());
 expect(screen.queryByTestId("session-cost-line")).toBeNull();
 f.close();
});

it("Cancel on the task page sends the one stop press and the page reads the task again", async () => {
 const stops: ApiRequest[] = [];
 const f = mount(waiting(), { stop: request => { stops.push(request);return { status: 200, body: { session: sessionFixture({ sessionId: SESSION_FIXTURE_ID }) } }; } });
 await screen.findByTestId("task-queued");
 fireEvent.click(within(screen.getByTestId("task-queued")).getByRole("button", { name: "Cancel" }));
 await waitFor(() => expect(stops).toHaveLength(1));
 expect(stops[0]).toMatchObject({ method: "POST", path: "/v1/app/sessions/" + SESSION_FIXTURE_ID + "/stop", body: { requestId: expect.stringMatching(/^[0-9a-f-]{36}$/u) as unknown } });
 f.close();
});

it("a Cancel that does not go through says so and the task keeps its place", async () => {
 const f = mount(waiting(), { stop: () => ({ status: 500, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "x" } } }) });
 await screen.findByTestId("task-queued");
 fireEvent.click(within(screen.getByTestId("task-queued")).getByRole("button", { name: "Cancel" }));
 expect((await screen.findByTestId("queued-cancel-error")).textContent).toBe(CANCEL_FAILED_WORDS);
 expect(screen.getByTestId("task-queued")).toBeTruthy();
 f.close();
});

it("offers no Cancel to someone who may not stop the task, and shows no queue on a task that is not waiting", async () => {
 const watcher = mount(waiting({}, ["watch", "comment"]));
 await screen.findByTestId("task-queued");
 expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
 watcher.close();
 const running = mount(workspaceFixture({ status: "running" }, { status: "RUNNING" }));
 await screen.findByTestId("session-stream");
 expect(screen.queryByTestId("task-queued")).toBeNull();
 running.close();
});

it("says why a queued task was stopped before it started, and that a task started from the line", async () => {
 const stopped = mount(waiting({ queue: undefined, status: "CLOSED", queueStopped: "the project's spending limit is reached" }, ["watch", "comment"]));
 const notice = await screen.findByTestId("task-queue-stopped");
 expect(notice.textContent).toContain("Didn't start: the project's spending limit is reached");
 expect(notice.textContent).toContain("Nothing was spent.");
 // Start again opens the project's start box; Code does not send the request text, so nothing is filled in.
 expect(within(notice).getByRole("link", { name: "Start again" }).getAttribute("href")).toMatch(/^\/app\/projects\/[^?]+$/u);
 expect(screen.queryByTestId("task-queued")).toBeNull();
 // The header says it did not start, not that it was stopped; nothing was made, so no link to changes, proof or a pull request, and the stage row's plan, changes and proof have nothing.
 expect(screen.getByTestId("session-status").textContent).toContain("Didn't start");
 expect(screen.queryByRole("link", { name: "See the changes, proof and pull request" })).toBeNull();
 expect(notice.textContent).toContain("A project admin, or a company owner or admin, can raise the limit in Settings.");
 const row = screen.getByTestId("stage-row");
 for (const name of ["plan", "changes", "checks", "pull-request"]) expect([name, row.querySelector(`[data-rail-item="${name}"]`)!.hasAttribute("data-unserved")]).toEqual([name, true]);
 stopped.close();
 const started = mount(workspaceFixture({ status: "running" }, { status: "RUNNING", queuedStart: { queuedAt: "2026-12-03T10:00:00.000Z" } }));
 expect((await screen.findByTestId("task-queued-started")).textContent).toBe("Your queued task started. It waited in line for a free place.");
 started.close();
});

it("names at most three tasks ahead and counts the rest", () => {
 expect(aheadWords([])).toBeUndefined();
 expect(aheadWords(["A", "B", "C", "D", "E"])).toBe("Ahead of it: A, B, C and 2 more");
 expect(aheadWords(["x".repeat(80)])).toBe("Ahead of it: " + "x".repeat(57) + "...");
});

it("the task list says Queued with Code's own words and the place, in the running group, and never 'Starting'", () => {
 const queued = readTask({ ...task("aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa", "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queue: { position: 3, aheadOf: [] } })!;
 expect(queued.queueLine).toBe("Queued: starts when one of your tasks finishes (3rd in line)");
 expect(queued.queuePosition).toBe(3);
 expect(readTask({ ...task("eeeeeeee-1111-4111-8111-eeeeeeeeeeee", "No place", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queuePosition: 0 })!.queuePosition).toBeUndefined();
 const [row] = workRows([queued], [], NOW);
 expect(row).toMatchObject({ group: "run", tone: "idle", line: "Queued: starts when one of your tasks finishes (3rd in line)" });
 // A list row carries Code's own line.
 const listed = readTask({ ...task("bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb", "Waits too", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queueLine: "Queued: starts when one of your tasks finishes (2nd in line)" })!;
 expect(workRows([listed], [], NOW)[0]!.line).toBe("Queued: starts when one of your tasks finishes (2nd in line)");
 // A task someone else owns (one the person is involved in) never says "your tasks": the line names no owner.
 expect(involvedRows([listed], NOW)[0]).toMatchObject({ group: "involved", line: "Queued: starts when a place frees up (2nd in line)" });
 // A task that is not waiting never reads queued, whatever else it carries.
 const plain = readTask({ ...task("cccccccc-1111-4111-8111-cccccccccccc", "Starts", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined })!;
 expect(plain.queueLine).toBeUndefined();
 expect(workRows([plain], [], NOW)[0]!.line).toBe("Starting");
 // A line that is not a plain sentence is not used.
 expect(readTask({ ...task("dddddddd-1111-4111-8111-dddddddddddd", "Odd", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queueLine: "x‮y" })!.queueLine).toBeUndefined();
});

// The card on a project's page: a running task offers Stop alone (Close task comes once it has stopped or finished) and says its cost is updating, not unavailable, until Code has a figure; elsewhere the tile is unchanged.
function tile(projectCard: boolean, over: Record<string, unknown>) {
 const f = fakeHost(async r => r.path === "/v1/app/me" ? { status: 200, body: meFixture() } : { status: 200, body: {} });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/", element: h(SessionTile, { tile: liveFixture(over as never), onChanged: async () => undefined, projectCard }) }]);
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { close() { ui.unmount();router.dispose();query.clear(); } };
}
it("a project's running card says its cost is updating and offers Stop without Close task; a stopped card without a figure shows no cost line and keeps Close task; other pages are unchanged", () => {
 const running = { status: "running", statusWords: "Running", money: undefined, actions: ["watch", "stop", "close"] };
 let view = tile(true, running);
 expect(screen.getByText("Cost so far: updating\u2026")).toBeDefined();
 expect(screen.queryByText("Cost unavailable")).toBeNull();
 expect(screen.queryByRole("button", { name: "Close task" })).toBeNull();
 expect(screen.getByRole("button", { name: "Stop" })).toBeDefined();
 view.close();
 view = tile(false, running);
 expect(screen.getByText("Cost unavailable")).toBeDefined();
 view.close();
 view = tile(true, { ...running, status: "stopped", statusWords: "Stopped" });
 expect(screen.queryByText("Cost unavailable")).toBeNull();
 expect(screen.queryByText(/Cost so far/u)).toBeNull();
 expect(screen.getByRole("button", { name: "Close task" })).toBeDefined();
 view.close();
});

it("draws Code's words as plain text: markup in them is shown as typed, never added to the page", async () => {
 const words = "Waiting <img src=x onerror=alert(1)> <b>now</b> (2nd in line)";
 const f = mount(waiting({ queue: { ...QUEUE, words } }));
 const line = await screen.findByTestId("task-queued-line");
 expect(line.textContent).toBe(words);
 expect(line.querySelector("img, b, script")).toBeNull();
 expect(line.children).toHaveLength(0);
 f.close();
});

it("reads a list row's words only when they are text of at most 200 characters, else the old line", () => {
 const row = (words: unknown) => readTask({ ...task("aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa", "Waits", {}, "IMPLEMENT", "RUNNING"), status: "STARTING", workflow: undefined, queue: { position: 2, words, aheadOf: [] } })!.queueLine;
 const OLD = "Queued: starts when one of your tasks finishes (2nd in line)";
 expect(row("y".repeat(200))).toBe("y".repeat(200));
 expect(row("y".repeat(201))).toBe(OLD);
 expect(row(null)).toBe(OLD);
 expect(row({ text: "x" })).toBe(OLD);
});
