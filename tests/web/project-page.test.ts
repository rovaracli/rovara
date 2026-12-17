// @vitest-environment jsdom
import { expect, it, vi, afterEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { createRunApi } from "../../packages/ui/src/api/runs.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { projectFixture } from "./support/project-fixture.js";
import { meFixture } from "./support/fixtures.js";
import { taskFixture } from "./support/session-fixture.js";
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const id = "ses_bbbbbbbbbbbbbbbbbbbb";
// The start box (StartComposer) asks POST .../start-preview only after the person starts typing (never on load); a project page that is not testing the spending stop answers it "disabled" and does not count it as a start or a write.
function setup(value = projectFixture(), options: { path?: string; theme?: "light" | "dark" } = {}) {
 let body: unknown = value, status = 200;
 const f = fakeHost(async request => request.path === "/v1/app/me" ? { status: 200, body: meFixture() } : request.path === "/v1/app/changes" ? { status: 200, body: { notices: [], next: "settled" } } : request.path.endsWith("/start-preview") ? { status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "disabled" } } : request.method === "GET" ? { status, body } : { status: 202, body: { task: taskFixture({ sessionId: id }) } });
 const query = createQueryClient(), ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [options.path ?? "/app/projects/payments"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }) }) }) }) }), { theme: options.theme ?? "light" });
 return { ...f, ...ui, query, answer(next: unknown, code = 200) { body = next;status = code; }, close() { ui.unmount();query.clear(); } };
}
it("shows the actual project, workflows, budget, running work and no visibility claim", async () => {
 const f = setup();await screen.findByRole("heading", { name: "payments" });expect(screen.getByText("Keep customer payments dependable.")).toBeTruthy();expect(screen.getByText("acme/payments")).toBeTruthy();expect(screen.queryByText("Setup checked")).toBeNull();expect(screen.queryByText(/can see its sessions/u)).toBeNull();expect(screen.queryByText(/Everyone on this project/u)).toBeNull();expect(await screen.findByRole("heading", { name: "Your tasks" })).toBeTruthy();expect(screen.queryByRole("heading", { name: "Running now" })).toBeNull();expect(screen.queryByRole("heading", { name: "Saved environment" })).toBeNull();expect(screen.getByText("$812.00")).toBeTruthy();expect(screen.getByText("$2,000.00")).toBeTruthy();expect(screen.getByText(/per merged pull request/u)).toBeTruthy();expect(screen.getByRole("heading", { name: "Fix duplicate refunds" })).toBeTruthy();expect(screen.getByRole("link", { name: "Payments expert" }).getAttribute("href")).toBe("/app/agents/agt_aaaaaaaaaaaaaaaaaaaa");f.close();
});
it("offers reload through the host when its overview detects a newer app", async () => {
 const f = setup();await screen.findByRole("heading", { name: "payments" });
 const request = f.host.transport.request.bind(f.host.transport), navigate = vi.spyOn(f.host, "navigate");
 f.host.transport.request = async input => { if (input.path.includes("/overview")) throw new (await import("../../packages/ui/src/api/errors.js")).ApiError(502, "INVALID_RESPONSE", "Rovara Cloud was updated. Reload this page to continue.");return request(input); };
 await f.query.invalidateQueries({ queryKey: ["project", "payments", "overview"] });
 expect(await screen.findByText("Rovara Cloud was updated. Reload this page to continue.")).toBeTruthy();
 fireEvent.click(screen.getByRole("button", { name: "Reload Rovara" }));expect(navigate).toHaveBeenCalledWith(f.host.currentPath());f.close();
});
it("does not offer Start work, settings or spend without their server capabilities", async () => {
 const f = setup(projectFixture({ you: { role: "viewer", canStartWork: false, canEditSettings: false, canViewSpend: false }, project: { ...projectFixture().project, setup: { status: "failed", failedStep: "bootstrap" } } }));await screen.findByRole("heading", { name: "payments" });expect(screen.queryByRole("region", { name: "Start work" })).toBeNull();expect(screen.queryByText("Setup needs attention")).toBeNull();expect(screen.queryByText("$812.00")).toBeNull();f.close();
});
it("does not display cached project details or controls after access is refused", async () => {
 const f = setup();await screen.findByRole("heading", { name: "payments" });f.answer({ error: { code: "PROJECT_NOT_FOUND", message: "Not found." } }, 404);await f.query.invalidateQueries({ queryKey: ["project", "payments", "overview"] });await screen.findByRole("heading", { name: "Not found" });expect(screen.queryByRole("region", { name: "Start work" })).toBeNull();expect(screen.queryByText("Keep customer payments dependable.")).toBeNull();f.close();
});
it("validates start identities before transport", async () => {
 const f = fakeHost(), api = createRunApi(f.host);await expect(async () => api.startWork("../outside", { project: "payments", text: "Fix it" })).rejects.toThrow();await expect(async () => api.startWork("agt_aaaaaaaaaaaaaaaaaaaa", { project: "../outside", text: "Fix it" })).rejects.toThrow();await expect(async () => api.startWork("agt_aaaaaaaaaaaaaaaaaaaa", { project: "payments", text: "   " })).rejects.toThrow();await expect(async () => api.startWork("agt_aaaaaaaaaaaaaaaaaaaa", { project: "payments", text: "x".repeat(4001) })).rejects.toThrow();expect(f.request).not.toHaveBeenCalled();
});
for (const theme of ["light", "dark"] as const) it("has an accessible project overview in " + theme, async () => { const f = setup(undefined, { theme });await screen.findByRole("heading", { name: "payments" });await expectNoAxeViolations(f.container);f.close(); });
it("keeps an unrecognized future agent readable without inventing a profile or start target", async () => {
 const value = projectFixture();value.agents[0]!.agentId = "future-builtin";const f = setup(value);await screen.findByRole("heading", { name: "payments" });expect(screen.getByText("Payments expert", { selector: ".rv-project-agents span" })).toBeTruthy();expect(screen.queryByRole("link", { name: "Payments expert" })).toBeNull();expect(f.request.mock.calls.every(([request]) => request.method === "GET" || request.path.endsWith("/start-preview"))).toBe(true);f.close();
});

it("refreshes running work on an authenticated session update without leaving the project", async () => {
 const f = setup();await screen.findByText("Planning");await waitFor(() => expect(f.sockets).toHaveLength(1));const socket = f.sockets[0]!.socket;socket.open();socket.message({ type: "connection_ack", connectionTimeoutMs: 900_000 });const subscription = socket.sent.find(frame => frame.type === "subscribe")!;
 const next = projectFixture();next.running[0]!.step = "Building";f.answer(next);socket.message({ type: "data", id: subscription.id, event: [JSON.stringify({ type: "session.updated", sessionId: next.running[0]!.sessionId, revision: 2 })] });await screen.findByText("Building");expect(screen.getByRole("heading", { name: "payments" })).toBeTruthy();f.close();expect(socket.closed).toBe(true);
});

it("hides project data and controls after a non-404 permission refusal too", async () => {
 const f = setup();await screen.findByRole("heading", { name: "payments" });f.answer({ error: { code: "FORBIDDEN", message: "Your project access ended." } }, 403);await f.query.invalidateQueries({ queryKey: ["project", "payments", "overview"] });await screen.findByText("Your project access ended.");expect(screen.queryByText("Keep customer payments dependable.")).toBeNull();expect(screen.queryByRole("region", { name: "Start work" })).toBeNull();f.close();
});
it("does not invent a per-merge cost before any pull request merged this month", async () => {
 const value = projectFixture();value.budget = { month: "2026-10", spentUsd: 812, limitUsd: 2000, mergedPullRequests: 0 };const f = setup(value);await screen.findByText("No merged pull requests yet this month");expect(screen.queryByText("$3.90")).toBeNull();f.close();
});
it("starts through the canonical runs API with a fresh default request id for each new intent", async () => {
 const f = fakeHost(async () => ({ status: 202, body: { task: taskFixture({ sessionId: id }) } })), api = createRunApi(f.host);
 const result = await api.startWork("agt_aaaaaaaaaaaaaaaaaaaa", { project: "payments", text: "Investigate refunds" });await api.startWork("agt_aaaaaaaaaaaaaaaaaaaa", { project: "payments", text: "Investigate refunds" });expect(result.kind).toBe("done");
 const writes = f.request.mock.calls.map(([request]) => request.body as { requestId: string });expect(writes.every(body => /^[0-9a-f-]{36}$/u.test(body.requestId))).toBe(true);expect(new Set(writes.map(body => body.requestId)).size).toBe(2);expect(f.request.mock.calls.every(([request]) => request.path === "/v1/app/agents/agt_aaaaaaaaaaaaaaaaaaaa/runs")).toBe(true);
});
it("focuses the loaded project heading once and leaves an active form alone during refresh", async () => {
 const f = setup();const heading = await screen.findByRole("heading", { name: "payments" });await waitFor(() => expect(document.activeElement).toBe(heading));const focus = vi.spyOn(heading, "focus");const input = screen.getByRole("textbox", { name: "What should Rovara do?" });input.focus();f.answer(projectFixture({ project: { ...projectFixture().project, description: "Updated project purpose" } }));await f.query.invalidateQueries({ queryKey: ["project", "payments", "overview"] });await screen.findByText("Updated project purpose");expect(document.activeElement).toBe(input);expect(focus).not.toHaveBeenCalled();f.close();
});

it("has no address editor on the project page: allowing a site is done where the run asks for it (the Environment tab)", async () => {
 const f = setup({ ...projectFixture(), orgId: "org_aaaaaaaaaaaaaaaaaaaa" });
 await screen.findByRole("heading", { name: "payments" });
 expect(screen.queryByRole("button", { name: "Edit allowed addresses" })).toBeNull();
 expect(screen.queryByRole("navigation", { name: "Administration" })).toBeNull();f.close();
});
it("does not offer the Sources tab (no route anywhere), and ?tab=sources opens Tasks", async () => {
 const f = setup(undefined, { path: "/app/projects/payments?tab=sources" });
 await screen.findByRole("heading", { name: "payments" });
 expect(screen.queryByRole("tab", { name: "Sources" })).toBeNull();
 expect(screen.getByRole("tab", { name: "Tasks" }).getAttribute("aria-selected")).toBe("true");
 expect(f.request.mock.calls.some(([request]) => request.path.includes("/record/sources"))).toBe(false);f.close();
});

it("the running list says Tasks, not Your tasks, when it shows someone else's task (an admin reading the project)", async () => {
 const mine = projectFixture();
 const theirs = projectFixture({ running: mine.running.map((tile) => ({ ...tile, owner: { developerId: "b".repeat(64), name: "Sam" } })) });
 const own = setup(mine);
 expect(await screen.findByRole("heading", { name: "Your tasks" })).toBeTruthy();
 own.close();
 const other = setup(theirs);
 expect(await screen.findByRole("heading", { name: "Tasks" })).toBeTruthy();
 expect(screen.queryByRole("heading", { name: "Your tasks" })).toBeNull();
 other.close();
 const none = setup(projectFixture({ running: [] }));
 expect(await screen.findByText("None of your tasks in this project are running right now.")).toBeTruthy();
 none.close();
});

// U1, the front door (12-13): the page and its Give work box draw from the project's frame; the person's tasks come after, a page at a time, and their cost comes in behind the tiles.
it("draws the project and a usable Give work box while the tasks are still being read, then the tasks, then their cost", async () => {
 const { liveFixture } = await import("./support/live-fixture.js");
 let release = () => undefined as void;
 const gate = new Promise<void>(resolve => { release = resolve; });
 const tile = liveFixture(), priced = { ...tile, costUsd: 2.5 };
 const frame = projectFixture({ running: [] });
 const f = fakeHost(async request => {
  if (request.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (request.path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
  if (request.path.endsWith("/start-preview")) return { status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "disabled" } };
  if (request.path.startsWith("/v1/app/projects/payments/overview")) return { status: 200, body: frame };
  if (request.path === "/v1/app/projects/payments/tasks") { await gate; return { status: 200, body: { running: [tile] } }; }
  if (request.path === "/v1/app/projects/payments/tasks?money=1") return { status: 200, body: { running: [priced] } };
  return { status: 200, body: { notices: [] } };
 });
 const query = createQueryClient(), ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/projects/payments"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }) }) }) }) }));
 await screen.findByRole("heading", { name: "payments" });
 const box = await screen.findByRole("textbox", { name: /^What should .* do\?$/u });
 expect(await screen.findByLabelText("Loading your tasks")).toBeTruthy();
 fireEvent.change(box, { target: { value: "Fix the refund bug" } });
 await waitFor(() => expect(screen.getByTestId("start-work-submit").getAttribute("data-disabled")).toBeNull());
 release();
 await screen.findByText(tile.title);
 expect(screen.queryByLabelText("Loading your tasks")).toBeNull();
 await waitFor(() => expect(f.request.mock.calls.some(([request]) => request.path === "/v1/app/projects/payments/tasks?money=1")).toBe(true));
 expect(f.request.mock.calls.some(([request]) => request.path === "/v1/app/projects/payments/overview?tasks=0")).toBe(true);
 ui.unmount();query.clear();
});
