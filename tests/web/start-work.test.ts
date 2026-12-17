import { restrictPreviewV2, parsePreviewV2 } from "../../packages/contracts/src/start-estimates.js";
// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { PROCESS_START_REFUSED_MESSAGE, memberPreview } from "@agentx/contracts/web";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { createRunApi } from "../../packages/ui/src/api/runs.js";
import { createCodeApi } from "../../packages/ui/src/api/code.js";
import { howWeWorkKey } from "../../packages/ui/src/api/how-we-work.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { renderUi } from "./support/render.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { projectFixture } from "./support/project-fixture.js";
import { taskFixture, sessionFixture } from "./support/session-fixture.js";
import { LAYER, howWeWorkView } from "./support/how-we-work-view.js";
import { liveFixture } from "./support/live-fixture.js";
import { meFixture } from "./support/fixtures.js";
import { pressWhenEnabled } from "./support/close-dialog.js";
import { TOO_MANY_WORDS } from "../../packages/ui/src/screens/session/StartComposer.js";
import { DEFAULT_ESTIMATE_WORDS } from "../../packages/ui/src/screens/project/StartEstimateComparison.js";
import { pickPath, shownPath } from "./support/pick.js";
import { CANCEL_FAILED_WORDS } from "../../packages/ui/src/screens/session/QueuedTask.js";
const id = "ses_bbbbbbbbbbbbbbbbbbbb", CODE = "/v1/app/projects/payments/code";
const started = () => ({ status: 202, body: { task: taskFixture({ sessionId: id }), sessionId: id, sessionUrl: "https://cell.example/s/" + id } });
// Match json-reply.ts, including gateway overwrite of a route's own requestId.
function gatewayHost(...args: Parameters<typeof fakeHost>) {
 const f = fakeHost(...args);
 f.host.transport.request = async input => {
  const response = await f.request(input), body = response.body;
  return response.status === 200 && !input.path.endsWith("/code/suggest") && body !== null && typeof body === "object" && !Array.isArray(body) ? { ...response, body: { ...body, requestId: "mock-gateway-request" } } : response;
 };
 return f;
}
function setup(value = projectFixture(), options: { theme?: "light" | "dark"; send?: (request: ApiRequest) => Promise<ApiResponse>; seed?: unknown; preview?: () => Promise<ApiResponse>; suggest?: ApiResponse; get?: (request: ApiRequest) => ApiResponse | undefined } = {}) {
 const f = gatewayHost(async request => request.path.endsWith("/code/suggest") ? options.suggest ?? { status: 200, body: { kind: "unknown", classifier: "unavailable", pick: "answer" } } : request.path.endsWith("/start-preview") ? options.preview?.() ?? { status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "disabled" } } : request.path === "/v1/app/changes" ? { status: 200, body: { notices: [], next: "settled" } } : request.path.endsWith("/machine-size") ? { status: 501, body: { status: "not_set_up", message: "Machine size suggestions are not set up on Rovara Code yet." } } : request.path.endsWith("/setup-agent/limits") ? { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } } : request.method === "GET" ? (options.get?.(request) ?? { status: 200, body: value }) : options.send ? options.send(request) : started());
 const query = createQueryClient();
 if (options.seed !== undefined) query.setQueryData([...howWeWorkKey("payments"), "view"], options.seed);
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/projects/payments"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }) }) }) }) }), { theme: options.theme ?? "light" });
 return { ...f, ...ui, query, close() { ui.unmount();query.clear(); } };
}
const posts = (f: ReturnType<typeof setup>) => f.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && !request.path.endsWith("/start-preview") && !request.path.endsWith("/code/suggest"));
const box = () => screen.findByRole("textbox", { name: "What should Rovara do?" });
it("posts the text to the project's code route and opens the returned session", async () => {
 const f = setup(), navigate = vi.spyOn(f.host, "navigate");
 fireEvent.change(await box(), { target: { value: "Fix the duplicate refunds" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + id));
 expect(posts(f)).toHaveLength(1);expect(posts(f)[0]).toMatchObject({ path: CODE, body: { input: { text: "Fix the duplicate refunds" }, requestId: expect.stringMatching(/^[0-9a-f-]{36}$/u) as unknown } });
 expect(Object.keys(posts(f)[0]!.body as object).sort()).toEqual(["input", "requestId"]);f.close();
});
it("opens the started session in this same tab, never a new one, and says it is opening while the page changes", async () => {
 const f = setup(), navigate = vi.spyOn(f.host, "navigate"), open = vi.spyOn(window, "open").mockImplementation(() => null);
 const input = await box();fireEvent.change(input, { target: { value: "Fix the duplicate refunds" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + id));
 expect(navigate).toHaveBeenCalledOnce();expect(open).not.toHaveBeenCalled();
 expect((await screen.findByTestId("session-opening")).textContent).toBe("Opening your task...");
 expect(screen.queryByText(/new tab/u)).toBeNull();
 open.mockRestore();f.close();
});
for (const modifier of ["metaKey", "ctrlKey"] as const) it("submits with " + modifier + "+Enter but not with a bare Enter", async () => {
 const f = setup(), navigate = vi.spyOn(f.host, "navigate"), input = await box();
 fireEvent.change(input, { target: { value: "Add a retry" } });fireEvent.keyDown(input, { key: "Enter" });expect(posts(f)).toHaveLength(0);
 fireEvent.keyDown(input, { key: "Enter", [modifier]: true });await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + id));expect(posts(f)).toHaveLength(1);f.close();
});
it("sends once while a start is in flight and disables the box", async () => {
 let finish: ((value: ApiResponse) => void) | undefined;const send = vi.fn(async () => new Promise<ApiResponse>(resolve => { finish = resolve; }));
 const f = setup(undefined, { send }), navigate = vi.spyOn(f.host, "navigate"), input = await box();fireEvent.change(input, { target: { value: "Add a retry" } });
 const start = screen.getByRole<HTMLButtonElement>("button", { name: /^Start(,|$)/ });fireEvent.click(start);fireEvent.click(start);fireEvent.keyDown(input, { key: "Enter", metaKey: true });
 expect((input as HTMLTextAreaElement).disabled).toBe(true);expect(start.disabled).toBe(true);await waitFor(() => expect(send).toHaveBeenCalledTimes(1));await new Promise(resolve => setTimeout(resolve, 30));expect(send).toHaveBeenCalledTimes(1);
 finish?.(started());await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + id));f.close();
});
it("counts characters and cannot submit text over 4,000 characters or blank text", async () => {
 const f = setup(), input = await box(), start = screen.getByRole<HTMLButtonElement>("button", { name: /^Start(,|$)/ });
 expect(start.getAttribute("data-disabled")).toBe("true");expect(screen.getByText("0 / 4000")).toBeTruthy();
 fireEvent.change(input, { target: { value: "   " } });expect(start.getAttribute("data-disabled")).toBe("true");
 fireEvent.change(input, { target: { value: "x".repeat(4000) } });expect(screen.getByText("4000 / 4000")).toBeTruthy();expect(start.getAttribute("data-disabled")).toBeNull();
 fireEvent.change(input, { target: { value: "x".repeat(4001) } });expect(screen.getByText("4001 / 4000")).toBeTruthy();expect(start.getAttribute("data-disabled")).toBe("true");
 fireEvent.click(start);fireEvent.keyDown(input, { key: "Enter", metaKey: true });expect(posts(f)).toHaveLength(0);f.close();
});
it("shows no box to a viewer", async () => {
 const f = setup(projectFixture({ you: { role: "viewer", canStartWork: false, canEditSettings: false, canViewSpend: false } }));await screen.findByRole("heading", { name: "payments" });
 expect(screen.queryByRole("textbox", { name: "What should Rovara do?" })).toBeNull();expect(screen.queryByRole("button", { name: /^Start(,|$)/ })).toBeNull();expect(screen.queryByText(/^Runs:/u)).toBeNull();f.close();
});
it("shows PROCESS_UNAVAILABLE's message and does not navigate", async () => {
 const f = setup(undefined, { send: async () => ({ status: 400, body: { error: { code: "PROCESS_UNAVAILABLE", message: PROCESS_START_REFUSED_MESSAGE } } }) }), navigate = vi.spyOn(f.host, "navigate");
 fireEvent.change(await box(), { target: { value: "Fix it" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 expect((await screen.findByRole("alert")).textContent).toBe(PROCESS_START_REFUSED_MESSAGE);expect(navigate).not.toHaveBeenCalled();
 expect((await box() as HTMLTextAreaElement).value).toBe("Fix it");f.close();
});
it("maps the route's fixed codes to plain messages, whatever message came with them", async () => {
 const cases: Array<[number, string, string | RegExp]> = [[400, "PROCESS_UNAVAILABLE", PROCESS_START_REFUSED_MESSAGE], [404, "PROJECT_NOT_FOUND", /wasn't found/u], [403, "FORBIDDEN", /permission/u], [400, "CONFIG_INVALID", /4000/u], [409, "IDEMPOTENCY_CONFLICT", /different/u], [503, "RUNTIME_UNAVAILABLE", /right now/u]];
 for (const [status, code, expected] of cases) {
  const f = gatewayHost(async () => ({ status, body: { error: { code, message: "raw server words" } } })), api = createCodeApi(f.host);
  const failure = await api.startCode("payments", "Fix it").then(() => undefined, (error: unknown) => error as Error);
  expect(failure?.message, code).toMatch(expected instanceof RegExp ? expected : new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"), "u"));expect(failure?.message).not.toContain("raw server words");
 }
});
it("startCode returns the session id and url from the route's answer", async () => {
 const f = gatewayHost(async () => started()), api = createCodeApi(f.host), result = await api.startCode("payments", "Fix it");
 expect(result).toMatchObject({ kind: "done", value: { sessionId: id } });expect(f.request.mock.calls[0]![0]).toMatchObject({ method: "POST", path: CODE });
});
it("routes every Rovara Code call of the runs API to the code route", async () => {
 const f = gatewayHost(async () => started()), api = createRunApi(f.host);
 const result = await api.startWork("rovara-code", { project: "payments", text: "Fix it" });expect(result.kind).toBe("done");
 expect(f.request.mock.calls.map(([request]) => request.path)).toEqual([CODE]);expect(f.request.mock.calls[0]![0].body).toMatchObject({ input: { text: "Fix it" } });
 await expect(async () => api.startWork("rovara-code", { project: "payments", text: "   " })).rejects.toThrow();await expect(async () => api.startWork("rovara-code", { project: "../x", text: "Fix it" })).rejects.toThrow();expect(f.request).toHaveBeenCalledTimes(1);
});
it("says which process runs when How we work is loaded, and says nothing of it when the read gives nothing", async () => {
 // Never quietly unverified: the box reads How we work once (the page's own read, shared) for the Check step's coverage; a read that gives nothing leaves no "Runs:" line.
 const bare = setup();await box();expect(screen.queryByText(/^Runs: /u)).toBeNull();expect(bare.request.mock.calls.filter(([request]) => request.path.includes("how-we-work")).length).toBeLessThanOrEqual(1);bare.close();
 const layer = projectFixture();layer.agents.push({ agentId: LAYER, name: "Payments process", description: "How payments work", running: 0 });
 const named = setup(layer, { seed: howWeWorkView() });expect(await screen.findByText("Runs: Payments process")).toBeTruthy();named.close();
 // The built-in process is the default: no "Runs:" line names it (one-plan C.1: no engine name on screen).
 const builtin = setup(undefined, { seed: howWeWorkView({ process: { kind: "builtin", agentId: "rovara-code" } }) });await box();await new Promise(resolve => setTimeout(resolve, 30));expect(screen.queryByText(/^Runs: /u)).toBeNull();builtin.close();
});
it("warns before Start, in the owner's words, when the project has no tests or checks Rovara can run, and only then (never quietly unverified)", async () => {
 const seeded = (coverage?: { runnable?: boolean; unread: string[] }) => { const view = howWeWorkView();return { ...view, stages: view.stages.map(stage => stage.id !== "check" ? stage : { ...stage, ...(coverage === undefined ? {} : { checkCoverage: coverage }) }) }; };
 const none = setup(undefined, { seed: seeded({ runnable: false, unread: [] }) });
 expect((await screen.findByTestId("start-no-checks")).textContent).toContain("No checks are set up for this project, so Rovara can't verify results automatically. During the task it will look for the repo's tests and run them, and add tests for the change if there are none.");
 expect(screen.getByTestId("start-set-up-checks").getAttribute("href")).toBe("/app/projects/payments?tab=setup");
 expect(screen.getByRole("button", { name: /^Start(,|$)/ })).toBeTruthy();none.close();
 const viewer = setup(projectFixture({ you: { role: "contributor", canStartWork: true, canEditSettings: false, canViewSpend: false } }), { seed: seeded({ runnable: false, unread: [] }) });
 expect((await screen.findByTestId("start-no-checks")).textContent).toContain("No checks are set up for this project");expect(screen.queryByTestId("start-set-up-checks")).toBeNull();viewer.close();
 for (const coverage of [{ runnable: true, unread: [] }, { unread: [] }, undefined]) {
  const quiet = setup(undefined, { seed: seeded(coverage) });await box();expect(screen.queryByTestId("start-no-checks")).toBeNull();quiet.close();
 }
});
it("shows a process name safely and never as markup", async () => {
 const layer = projectFixture();layer.agents.push({ agentId: LAYER, name: "<b>Evil</b>‮", description: "x", running: 0 });
 const f = setup(layer, { seed: howWeWorkView() });const line = await screen.findByText(/^Runs: /u);expect(line.querySelector("b")).toBeNull();expect(line.textContent).toContain("[U+202E]");f.close();
});
for (const theme of ["light", "dark"] as const) it("has an accessible start box in " + theme, async () => { const f = setup(undefined, { theme });await box();await expectNoAxeViolations(f.container);f.close(); });

const LIMIT = { status: 409, body: { error: { code: "WORKSPACE_LIMIT", message: "you have reached the limit of 3 open workspaces per person; close a task with agentx_close_task." } } };
const OPEN = (...ids: string[]) => ids.map((sessionId, index) => liveFixture({ sessionId, title: "Open task " + String(index + 1), actions: ["watch", "close"] }));
it("answers a full workspace limit with the person's open tasks as links with a Close button, never the AI-tool command, and starts again once one is closed", async () => {
 const first = "ses_cccccccccccccccccccc", second = "ses_dddddddddddddddddddd";
 let open = OPEN(first, second), refuse = true;
 const send = vi.fn(async (request: ApiRequest): Promise<ApiResponse> => request.path === CODE ? (refuse ? LIMIT : started()) : request.path.endsWith("/close") ? { status: 200, body: { closed: true, session: { ...sessionFixture({ sessionId: first }) } } } : { status: 500, body: {} });
 const f = setup(undefined, { send, get: request => {
  if (request.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (request.path === "/v1/app/sessions/" + first) { const current = sessionFixture({ sessionId: first });return { status: 200, body: { session: { ...current, you: { ...current.you, actions: [...current.you.actions, "close"] } } } }; }
  return request.path.startsWith("/v1/app/live") ? { status: 200, body: { tiles: open } } : undefined;
 } }), navigate = vi.spyOn(f.host, "navigate");
 fireEvent.change(await box(), { target: { value: "Fix the duplicate refunds" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 expect((await screen.findByRole("alert")).textContent).toBe(TOO_MANY_WORDS);
 expect(document.body.textContent).not.toContain("agentx_close_task");
 const list = await screen.findByRole("list", { name: "Your open tasks" });
 expect(within(list).getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")])).toEqual([["Open task 1", "/s/" + first], ["Open task 2", "/s/" + second]]);
 // Close the first: the dialog asks, and only its button closes.
 fireEvent.click(within(list).getAllByRole("button", { name: "Close" })[0]!);
 expect(await screen.findByRole("dialog", { name: "Close this task?" })).toBeTruthy();
 expect(send.mock.calls.some(([request]) => request.path.endsWith("/close"))).toBe(false);
 open = OPEN(second);refuse = false;
 await pressWhenEnabled(async () => within(screen.getByRole("dialog")).getByRole("button", { name: "Close and delete the machine" }));
 await waitFor(() => expect(send.mock.calls.filter(([request]) => request.path === "/v1/app/sessions/" + first + "/close")).toHaveLength(1));
 const calls = f.request.mock.calls.map(([request]) => request), closeIndex = calls.findIndex(request => request.path.endsWith("/close"));
 expect(calls.slice(0, closeIndex).some(request => request.method === "GET" && request.path === "/v1/app/me")).toBe(true);
 expect(calls.slice(0, closeIndex).some(request => request.method === "GET" && request.path === "/v1/app/sessions/" + first)).toBe(true);
 expect(send.mock.calls.find(([request]) => request.path.endsWith("/close"))![0]).toMatchObject({ method: "POST", body: { requestId: expect.stringMatching(/^[0-9a-f-]{36}$/u) as unknown } });
 // The refusal is gone, so the same text can be started again.
 await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
 fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + id));f.close();
});
const queuedStart = (position: number, aheadOf: string[]) => ({ status: 202, body: { task: taskFixture({ sessionId: id }), queued: true, position, aheadOf, sessionId: id, sessionUrl: "https://cell.example/s/" + id } });
const stopped = () => ({ status: 200, body: { session: sessionFixture({ sessionId: id }) } });
it("Code 1.21: a start that waits in line says Queued with its place and Cancel, does not open the task page, and Cancel frees the box for another start", async () => {
 let waiting = true;
 const send = vi.fn(async (request: ApiRequest): Promise<ApiResponse> => request.path === CODE ? (waiting ? queuedStart(2, ["First task"]) : started()) : request.path === "/v1/app/sessions/" + id + "/stop" ? stopped() : { status: 404, body: {} });
 const f = setup(undefined, { send }), navigate = vi.spyOn(f.host, "navigate");
 fireEvent.change(await box(), { target: { value: "Fix the duplicate refunds" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 expect((await screen.findByTestId("start-queued-line")).textContent).toBe("Queued, 2nd in line");
 expect(screen.getByTestId("start-queued-ahead").textContent).toBe("Ahead of it: First task");
 expect(screen.getByTestId("start-queued").textContent).toContain("It starts by itself when one of your tasks finishes. Nothing is spent while it waits.");
 expect(navigate).not.toHaveBeenCalled();expect(screen.queryByText(/Work was accepted/u)).toBeNull();
 expect(within(screen.getByTestId("start-queued")).getByRole("link", { name: "Open task" }).getAttribute("href")).toBe("/s/" + id);
 // Nothing was cancelled by showing it.
 expect(send.mock.calls.some(([request]) => request.path.endsWith("/stop"))).toBe(false);
 // The box is empty and ready for the next task while this one waits.
 expect((await box() as HTMLTextAreaElement).value).toBe("");
 expect(screen.getByRole<HTMLButtonElement>("button", { name: /^Start(,|$)/ }).getAttribute("data-disabled")).toBe("true");
 waiting = false;
 fireEvent.click(within(screen.getByTestId("start-queued")).getByRole("button", { name: "Cancel" }));
 await waitFor(() => expect(screen.queryByTestId("start-queued")).toBeNull());
 expect(send.mock.calls.filter(([request]) => request.path === "/v1/app/sessions/" + id + "/stop")).toHaveLength(1);
 expect(send.mock.calls.find(([request]) => request.path.endsWith("/stop"))![0]).toMatchObject({ method: "POST", body: { requestId: expect.stringMatching(/^[0-9a-f-]{36}$/u) as unknown } });
 // Starting another task opens it.
 fireEvent.change(await box(), { target: { value: "Fix the duplicate refunds" } });
 await waitFor(() => expect((screen.getByRole<HTMLButtonElement>("button", { name: /^Start(,|$)/ })).getAttribute("data-disabled")).toBeNull());
 fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + id));f.close();
});
it("Code 1.21: a start refused because the waiting line is full says so as a notice with the real number and lists only the waiting tasks, in order, each with Cancel", async () => {
 const ids = ["ses_cccccccccccccccccccc", "ses_dddddddddddddddddddd", "ses_eeeeeeeeeeeeeeeeeeee"];
 const tiles = [
  liveFixture({ sessionId: ids[1]!, title: "Second in line", status: "waiting", statusWords: "Queued", queuePosition: 2, actions: ["watch", "stop"] }),
  liveFixture({ sessionId: ids[0]!, title: "First in line", status: "waiting", statusWords: "Queued", queuePosition: 1, actions: ["watch", "stop"] }),
  liveFixture({ sessionId: ids[2]!, title: "A finished one", actions: ["watch", "close"] }),
 ];
 const full = { status: 409, body: { error: { code: "WORKSPACE_LIMIT", message: "you already have 5 tasks waiting to start; cancel one, or wait for a task to finish" } } };
 const send = vi.fn(async (request: ApiRequest): Promise<ApiResponse> => request.path === CODE ? full : { status: 404, body: { error: { code: "NOT_FOUND", message: "x" } } });
 const f = setup(undefined, { send, get: request => request.path.startsWith("/v1/app/live") ? { status: 200, body: { tiles } } : undefined });
 fireEvent.change(await box(), { target: { value: "Fix it" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 const notice = await screen.findByTestId("start-work-error");
 expect(notice.textContent).toBe("You already have 5 tasks waiting to start, the most allowed. Cancel one to queue this task.");
 // A neutral notice, not an alert.
 expect(notice.getAttribute("role")).toBe("status");expect(screen.queryByRole("alert")).toBeNull();
 const list = await screen.findByRole("list", { name: "Your waiting tasks" });
 expect(within(list).getAllByRole("link").map(link => link.textContent)).toEqual(["First in line", "Second in line"]);
 expect(within(list).getAllByRole("button").map(button => button.textContent)).toEqual(["Cancel", "Cancel"]);f.close();
});
it("Code 1.21: a Cancel that does not go through says so and the task keeps waiting", async () => {
 const send = vi.fn(async (request: ApiRequest): Promise<ApiResponse> => request.path === CODE ? queuedStart(1, []) : { status: 500, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "x" } } });
 const f = setup(undefined, { send });
 fireEvent.change(await box(), { target: { value: "Fix it" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 expect((await screen.findByTestId("start-queued-line")).textContent).toBe("Queued, 1st in line");expect(screen.queryByTestId("start-queued-ahead")).toBeNull();
 fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
 expect((await screen.findByTestId("queued-cancel-error")).textContent).toBe(CANCEL_FAILED_WORDS);expect(screen.getByTestId("start-queued")).toBeTruthy();f.close();
});
it("Code 1.21: when the line is full the refusal says so and lists the waiting tasks with Cancel beside the open ones with Close", async () => {
 const waiting = "ses_cccccccccccccccccccc", open = "ses_dddddddddddddddddddd";
 const tiles = [liveFixture({ sessionId: waiting, title: "Waiting task", status: "waiting", statusWords: "Queued", actions: ["watch", "stop"] }), liveFixture({ sessionId: open, title: "Open task", actions: ["watch", "close"] })];
 const send = vi.fn(async (request: ApiRequest): Promise<ApiResponse> => request.path === CODE ? LIMIT : request.path === "/v1/app/sessions/" + waiting + "/stop" ? { status: 200, body: { session: sessionFixture({ sessionId: waiting }) } } : { status: 404, body: {} });
 const f = setup(undefined, { send, get: request => request.path.startsWith("/v1/app/live") ? { status: 200, body: { tiles } } : undefined });
 fireEvent.change(await box(), { target: { value: "Fix it" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 expect((await screen.findByRole("alert")).textContent).toBe(TOO_MANY_WORDS);
 const list = await screen.findByRole("list", { name: "Your open tasks" });
 expect(within(list).getAllByRole("link").map(link => link.textContent)).toEqual(["Waiting task", "Open task"]);
 expect(within(list).getAllByRole("button").map(button => button.textContent)).toEqual(["Cancel", "Close"]);
 fireEvent.click(within(list).getByRole("button", { name: "Cancel" }));
 await waitFor(() => expect(send.mock.calls.filter(([request]) => request.path === "/v1/app/sessions/" + waiting + "/stop")).toHaveLength(1));f.close();
});
it("G1203-49 when the open-task list cannot be read it says so with a link to Live, and asks for the person's own tasks", async () => {
 const seen: string[] = [];
 const f = setup(undefined, { send: async () => LIMIT, get: request => { if (request.path.startsWith("/v1/app/live")) { seen.push(request.path);return { status: 500, body: {} }; } return undefined; } });
 fireEvent.change(await box(), { target: { value: "Fix it" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 const failed = await screen.findByText(/Couldn't load your open tasks\./u);
 expect(within(failed.closest("p")!).getByRole("link", { name: "Open Live" }).getAttribute("href")).toBe("/app/live");
 expect(seen.length).toBeGreaterThan(0);expect(seen[0]).toContain("filter=mine");f.close();
});
it("a start refused because no model the company's AI sources offer can run it shows Code's words and a link to Change a model", async () => {
 const words = "This company's model isn't offered by its AI sources now. Choose another model.";
 const f = setup(undefined, { send: async () => ({ status: 403, body: { error: { code: "MODEL_NOT_ALLOWED", message: words } } }) });
 fireEvent.change(await box(), { target: { value: "Fix it" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 const alert = await screen.findByTestId("start-work-error");
 expect(alert.textContent).toContain(words);
 expect(within(alert).getByRole("link", { name: "Change a model" }).getAttribute("href")).toBe("/app/admin/ai-spending#ai-models");f.close();
});
it("offers no Close for a task the person does not own, and says so when none can be closed from here", async () => {
 const f = setup(undefined, { send: async () => LIMIT, get: request => request.path.startsWith("/v1/app/live") ? { status: 200, body: { tiles: [liveFixture({ actions: ["watch"] })] } } : undefined });
 fireEvent.change(await box(), { target: { value: "Fix it" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
 expect(await screen.findByText("No task of yours can be closed from here. Ask an admin to free a place.")).toBeTruthy();expect(screen.queryByRole("button", { name: "Close" })).toBeNull();f.close();
});

it("shows the confirmed effective spending stop before work starts", async () => {
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "captured", effectiveStopMicrousd: 750000 } }) });
 try { fireEvent.change(await box(), { target: { value: "Fix it" } });expect(await screen.findByText(/Effective spending stop: \$0.75/)).toBeTruthy();expect(posts(f)).toHaveLength(0); } finally { f.close(); }
});
const previews = (f: ReturnType<typeof setup>) => f.request.mock.calls.map(([request]) => request).filter(request => request.path.endsWith("/start-preview"));
it("sends no start-preview POST when the page loads, only after the person starts typing, and once", async () => {
 const f = setup();
 try {
  const field = await box();await screen.findByRole("heading", { name: "payments" });await new Promise(resolve => setTimeout(resolve, 50));
  expect(previews(f)).toHaveLength(0);
  fireEvent.change(field, { target: { value: "F" } });await waitFor(() => expect(previews(f)).toHaveLength(1));
  fireEvent.change(field, { target: { value: "Fi" } });await new Promise(resolve => setTimeout(resolve, 50));
  expect(previews(f)).toHaveLength(1);expect(previews(f)[0]?.method).toBe("POST");
 } finally { f.close(); }
});
it("says plainly that the spending stop is not shown yet when the preview answers unknown, and still starts work", async () => {
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "unknown" } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix it" } });
  expect(await screen.findByText("Spending stop: not shown yet. It is checked when work starts.")).toBeTruthy();
  expect(screen.queryByText(/Effective spending stop:/)).toBeNull();expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));await waitFor(() => expect(posts(f)).toHaveLength(1));
 } finally { f.close(); }
});
it("an unknown preview for another project shows nothing", async () => {
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "other", kind: "unknown" } }) });
 try { fireEvent.change(await box(), { target: { value: "Fix it" } });await new Promise(resolve => setTimeout(resolve, 50));expect(screen.queryByText(/Spending stop:/)).toBeNull(); } finally { f.close(); }
});
for (const result of [{ status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "disabled" } }, { status: 503, body: {} }, { status: 200, body: { kind: "captured", effectiveStopMicrousd: "bad" } }]) it(`unclear preview ${JSON.stringify(result)} never blocks Start`, async () => {
 const f = setup(undefined, { preview: async () => result });
 try { fireEvent.change(await box(), { target: { value: "Fix it" } });fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));await waitFor(() => expect(posts(f)).toHaveLength(1));expect(screen.queryByText(/Effective spending stop:/)).toBeNull(); } finally { f.close(); }
});
it("a pending preview never disables Start", async () => {
 const f = setup(undefined, { preview: async () => new Promise<ApiResponse>(() => undefined) });
 try { fireEvent.change(await box(), { target: { value: "Fix it" } });expect(screen.getByRole<HTMLButtonElement>("button", { name: /^Start(,|$)/ }).getAttribute("data-disabled")).toBeNull();fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));await waitFor(() => expect(posts(f)).toHaveLength(1)); } finally { f.close(); }
});

it("opts in after typing and shows Quick/Full estimates with planning exposure and partial limits", async () => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js");
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...quoteFixture(), project: "payments", asOf: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix it" } });
  expect(await screen.findByRole("region", { name: "Cost estimates" })).toBeTruthy();
  expect(screen.getByText(/Just do it: typically about \$1.00 to \$3.00/)).toBeTruthy();
  expect(screen.getByText(/Plan first: typically about \$4.00 to \$10.00/)).toBeTruthy();
  expect(screen.getAllByText(/not model-priced/).length).toBeGreaterThan(0);
  expect(screen.getByText(/No money is reserved/)).toBeTruthy();
  expect(previews(f)[0]?.body).toEqual({ quoteVersion: 2, inputText: "Fix it", scopeLabels: true });
  expect(posts(f)).toHaveLength(0);
 } finally { f.close(); }
});
it("refreshes changed quotes and discloses the cost change before starting", async () => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js");
 let refreshed = false;
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...quoteFixture(), options: quoteFixture().options.map(q => refreshed ? { ...q, range: { state: "available", value: { lowMicros: 2_000_000, highMicros: 5_000_000 } }, stages: q.stages.map(s => ({ ...s, range: { state: "available", value: { lowMicros: 2_000_000, highMicros: 5_000_000 } } })) } : q), project: "payments", inputsDigest: (refreshed ? "b" : "a").repeat(64), asOf: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix it" } });
  await screen.findByRole("region", { name: "Cost estimates" });
  refreshed = true;fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
  expect(await screen.findByText(/The estimate changed from .* to .*\./)).toBeTruthy();
  expect(screen.getByTestId("start-estimate-prompt")).toBeTruthy();
  expect(posts(f)).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
  await waitFor(() => expect(posts(f)).toHaveLength(1));
 } finally { f.close(); }
});

it("typing twice with equal ranges never reports a cost change, even with new digests", async () => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js"); let revision = 0;
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...quoteFixture(), project: "payments", inputsDigest: (++revision % 2 ? "a" : "b").repeat(64), asOf: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } }) });
 try {
  const field = await box(); fireEvent.change(field, { target: { value: "Fix" } });
  await screen.findByRole("region", { name: "Cost estimates" });
  fireEvent.change(field, { target: { value: "Fix it" } });
  await waitFor(() => expect(previews(f)).toHaveLength(2));
  await screen.findByRole("region", { name: "Cost estimates" });
  expect(screen.queryByText(/Cost estimate changed/)).toBeNull();
  expect(screen.getAllByText("How this is worked out")).toHaveLength(1);
  expect(document.body.textContent).not.toMatch(/partial|engine day|next call|legacy_aggregate/);
 } finally { f.close(); }
});
it("starts once after refreshing an expired quote with equal ranges", async () => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js"); let revision = 0; const now = Date.now(); const clock = vi.spyOn(Date, "now").mockReturnValue(now);
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...quoteFixture(), project: "payments", inputsDigest: (++revision % 2 ? "a" : "b").repeat(64), asOf: revision === 1 ? new Date(now - 1000).toISOString() : new Date(now + 120_000).toISOString(), expiresAt: revision === 1 ? new Date(now + 60_000).toISOString() : new Date(now + 180_000).toISOString() } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix it" } }); await screen.findByRole("region", { name: "Cost estimates" });
  clock.mockReturnValue(now + 120_000); fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ })); await waitFor(() => expect(posts(f)).toHaveLength(1));
  expect(screen.queryByText(/Cost estimate changed/)).toBeNull();
 } finally { clock.mockRestore(); f.close(); }
});


it.each([[true, "Blocked by a spending limit"], [false, "Fits the budget"], [null, "We'll check the budget when the task runs"]] as const)("shows restricted budget status %s without company figures", async (blocked, message) => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js");
 const raw = restrictPreviewV2(parsePreviewV2(quoteFixture())!);
 for (const q of raw.options) Object.assign(q, { firstBindingLimit: { state: "available", value: { scope: "RESTRICTED", blocked } } });
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...raw, project: "payments", asOf: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix it" } });
  await screen.findByRole("region", { name: "Cost estimates" });
  expect(screen.getAllByText(message)).toHaveLength(2);
  if (blocked !== false) expect(screen.queryByText("Fits the budget")).toBeNull();
  expect(screen.queryByText(/Initial hold|available;/)).toBeNull();
 } finally { f.close(); }
});

it.each([
 ["company_month", "company monthly limit"], ["project_month", "project monthly limit"],
 ["project_task", "project task limit"], ["engine_task", "task limit on this install"],
 ["engine_day", "daily limit on this install"], ["gateway_task", "AI task limit"],
])("names a member's blocking %s without budget figures", async (bindingScope, words) => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js"); const raw = restrictPreviewV2(parsePreviewV2(quoteFixture())!);
 for (const q of raw.options) Object.assign(q, { firstBindingLimit: { state: "available", value: { scope: "RESTRICTED", blocked: true, bindingScope } } });
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...raw, project: "payments", asOf: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix it" } });
  await screen.findByRole("region", { name: "Cost estimates" });
  expect(screen.getAllByText("Blocked by " + words)).toHaveLength(2);
  expect(screen.queryByText(/Initial hold|available;/)).toBeNull();
 } finally { f.close(); }
});
it("starts Full in one step when its estimate was already on screen and has not changed, and the button names the most it should cost", async () => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js");
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...quoteFixture(), project: "payments", asOf: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } }), suggest: { status: 200, body: { kind: "large_change", classifier: "ok", pick: "full" } } });
 try {
  fireEvent.change(await box(), { target: { value: "Rewrite the module" } }); await screen.findByRole("region", { name: "Cost estimates" });
  // Rovara's pick (plan first) shows before Start, and the button names the most it should cost; the switch moves both.
  expect(await screen.findByRole("button", { name: "Start, typically about $4.00 to $10.00" }, { timeout: 4000 })).toBeTruthy();
  pickPath("quick");
  expect(screen.getByRole("button", { name: "Start, typically about $1.00 to $3.00" })).toBeTruthy();
  pickPath("full");
  expect(screen.getByRole("button", { name: "Start, typically about $4.00 to $10.00" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Start, typically about $4.00 to $10.00" }));
  await waitFor(() => expect(posts(f).filter(r => r.path === CODE)).toHaveLength(1));
  expect(screen.queryByText("Plan first selected. Review before starting.")).toBeNull();
  expect(screen.queryByText(/Cost estimate changed/)).toBeNull();
  expect(posts(f).find(r => r.path === CODE)?.body).toMatchObject({ path: "full" });
 } finally { f.close(); }
});


it("shows the member's own estimate and task maximum in the start box without supporting money", async () => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js");
 const raw = quoteFixture();
 for (const q of raw.options) Object.assign(q, { limits: [{ scope: "engine_task", maximumMicros: { state: "available", value: 12_000_000 }, availableMicros: { state: "available", value: 8_100_013 }, heldMicros: { state: "available", value: 7_100_017 }, resetAt: { state: "unavailable", reason: "not_measured" } }] });
 const member = restrictPreviewV2(parsePreviewV2(raw)!);
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...member, project: "payments", asOf: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix it" } });
  const region = await screen.findByRole("region", { name: "Cost estimates" });
  expect(region.textContent).toContain("Just do it: about $1.00 to $3.00");
  expect(region.textContent).toContain("Plan first: about $4.00 to $10.00");
  expect(region.textContent).toContain("Task limit: $12.00");
  expect(region.textContent).not.toMatch(/Planning allowance|Initial hold|past tasks|8\.10|7\.10/);
 } finally { f.close(); }
});

// PRICING-CLOUD-A-1202 (D6): a quote that says "Blocked by company monthly limit" holds Start back, with the reason, instead of refusing a moment after the press.
const blockedQuote = (paths: Array<"QUICK" | "FULL">, blocked: boolean | null = true) => async () => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js");
 const member = restrictPreviewV2(parsePreviewV2(quoteFixture())!);
 for (const q of member.options) if (paths.includes(q.path)) Object.assign(q, { firstBindingLimit: { state: "available", value: { scope: "RESTRICTED", blocked, bindingScope: "company_month" } } });
 return { status: 200, body: { ...member, project: "payments", asOf: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } } as ApiResponse;
};
it("disables Start and says why when the quote says both paths are blocked, and a fresh quote clears it", async () => {
 let blocked = true;
 const f = setup(undefined, { preview: async () => (blocked ? await blockedQuote(["QUICK", "FULL"])() : await blockedQuote([], null)()) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix it" } });
  const note = await screen.findByTestId("start-held-back");
  expect(note.textContent).toContain("Blocked by company monthly limit. Start waits until this clears.");
  expect(screen.getByRole<HTMLButtonElement>("button", { name: /^Start(,|$)/ }).getAttribute("data-disabled")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: /^Start(,|$)/ }));
  expect(posts(f)).toHaveLength(0);
  blocked = false;
  fireEvent.click(screen.getByRole("button", { name: "Check again" }));
  await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", { name: /^Start(,|$)/ }).getAttribute("data-disabled")).toBeNull());
  expect(screen.queryByTestId("start-held-back")).toBeNull();
 } finally { f.close(); }
});
it("keeps Start open when only the path that is not chosen yet is blocked", async () => {
 const f = setup(undefined, { preview: blockedQuote(["FULL"]) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix it" } });
  await screen.findByRole("region", { name: "Cost estimates" });
  expect(screen.queryByTestId("start-held-back")).toBeNull();
  expect(screen.getByRole<HTMLButtonElement>("button", { name: /^Start(,|$)/ }).getAttribute("data-disabled")).toBeNull();
 } finally { f.close(); }
});

// Per-plan pricing (Code PR 1832): a Full task commits at Start only to its planning; the rest is priced from the plan. Quick is priced whole, from the files the text names, so its quote follows the text.
const freshDates = () => ({ project: "payments", asOf: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() });
it("shows a Full task's planning price and says the rest is priced from the plan, with no whole-task figure for Full", async () => {
 const { plannedQuoteFixture } = await import("./support/start-preview-fixture.js");
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...plannedQuoteFixture(), ...freshDates() } }), suggest: { status: 200, body: { kind: "large_change", classifier: "ok", pick: "full" } } });
 try {
  fireEvent.change(await box(), { target: { value: "Rewrite the module" } });
  const region = await screen.findByRole("region", { name: "Cost estimates" });
  expect(region.textContent).toContain("Planning: up to about $0.60");
  expect(region.textContent).toContain("The rest is priced from the plan, before any code changes.");
  expect(region.textContent).toContain("Just do it: typically about $1.00 to $3.00");
  expect(region.textContent).not.toMatch(/Plan first: usually about|Plan first: typically about|Plan first: about/);
  // The starting limit is shown where the box shows limits (the details), not as a whole-task figure.
  expect(region.textContent).toContain("Plan first: the task starts with a limit of $1.20 for planning. Once you approve the plan, its limit is set from the plan.");
  // One explanation per path, from the quote's own numbers; the old "initial hold" figure is never told, and "Planning allowance" is not a second name for the limit.
  expect(region.textContent).toContain("Just do it: the task starts with a limit of $");
  expect(region.textContent).toContain("for the whole run.");
  expect(region.textContent).not.toMatch(/Initial hold|Planning allowance|\$0\.01/);
  expect(region.textContent).toContain("Building: priced from the plan");
  // Full has no whole-task up-to figure, so its button names what it does commit to, the planning (G1204-83); Quick keeps its own.
  pickPath("full");
  expect(screen.getByRole("button", { name: "Start, planning up to $0.60" })).toBeTruthy();
  pickPath("quick");
  expect(screen.getByRole("button", { name: "Start, typically about $1.00 to $3.00" })).toBeTruthy();
 } finally { f.close(); }
});
it("G1204-84: the starting limit is on the page beside the estimate, with why it is more than the up-to figure", async () => {
 const { plannedQuoteFixture } = await import("./support/start-preview-fixture.js");
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...plannedQuoteFixture(), ...freshDates() } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix the typo" } });
  await screen.findByRole("region", { name: "Cost estimates" });
  const lines = screen.getAllByTestId("start-limit").map(line => line.textContent ?? "");
  expect(lines.some(line => /^Just do it: the task starts with a limit of \$[\d.]+ for the whole run\. This is the project.s task limit, not worked out from the estimate/u.test(line))).toBe(true);
  // W1211-28: a default estimate says plainly that it does not size the request yet.
  expect(screen.getByTestId("start-default-estimate").textContent).toBe(DEFAULT_ESTIMATE_WORDS);
  expect(lines.some(line => line.startsWith("Plan first: the task starts with a limit of $1.20 for planning."))).toBe(true);
 } finally { f.close(); }
});
it("G1204-83: the form keeps Plan first after a start that waits in line, instead of going back to Just do it", async () => {
 const { plannedQuoteFixture } = await import("./support/start-preview-fixture.js");
 const send = vi.fn(async (request: ApiRequest): Promise<ApiResponse> => request.path === CODE ? queuedStart(1, []) : { status: 404, body: {} });
 const f = setup(undefined, { send, preview: async () => ({ status: 200, body: { ...plannedQuoteFixture(), ...freshDates() } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Rewrite the module" } });
  await screen.findByRole("region", { name: "Cost estimates" });
  pickPath("full");
  fireEvent.click(await screen.findByRole("button", { name: /^Start, planning up to/ }));
  await screen.findByTestId("start-queued-line");
  expect(shownPath()).toBe("full");
 } finally { f.close(); }
});
it("tells a member the Full price is set from the plan, with no planning dollars, and keeps their Quick figure", async () => {
 const { plannedQuoteFixture } = await import("./support/start-preview-fixture.js");
 const full = parsePreviewV2(plannedQuoteFixture())!, member = memberPreview(restrictPreviewV2(full), full);
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...member, ...freshDates() } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Rewrite the module" } });
  const region = await screen.findByRole("region", { name: "Cost estimates" });
  expect(region.textContent).toContain("Just do it: about $1.00 to $3.00");
  expect(region.textContent).toContain("Plan first: priced from the plan.");
  expect(region.textContent).not.toMatch(/Planning|0\.60|1\.20|Initial hold/);
 } finally { f.close(); }
});
it("keeps the old shape working: a quote with every stage included reads as before, and no planning words appear", async () => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js");
 const f = setup(undefined, { preview: async () => ({ status: 200, body: { ...quoteFixture(), ...freshDates() } }) });
 try {
  fireEvent.change(await box(), { target: { value: "Fix it" } });
  const region = await screen.findByRole("region", { name: "Cost estimates" });
  expect(region.textContent).toContain("Plan first: typically about $4.00 to $10.00");
  expect(region.textContent).not.toMatch(/Planning: up to|priced from the plan/);
  expect(region.textContent).toContain("Plan first: the task starts with a limit of $6.00 for planning.");
 } finally { f.close(); }
});
it("refreshes the quote when the request text changes (debounced), and does not call that a cost change to review", async () => {
 const { plannedQuoteFixture } = await import("./support/start-preview-fixture.js");
 const f = setup(undefined, { preview: async () => {
  const text = (previews(f).at(-1)?.body as { inputText?: string } | undefined)?.inputText ?? "";
  return { status: 200, body: { ...plannedQuoteFixture(text.includes("src/a.ts") ? 6_000_000 : 3_000_000), ...freshDates() } };
 } });
 try {
  const field = await box();
  fireEvent.change(field, { target: { value: "Fix it" } });
  expect((await screen.findByRole("region", { name: "Cost estimates" })).textContent).toContain("Just do it: typically about $1.00 to $3.00");
  fireEvent.change(field, { target: { value: "Fix it in src/a.ts" } });fireEvent.change(field, { target: { value: "Fix it in src/a.ts and more" } });
  await waitFor(() => expect(screen.getByRole("region", { name: "Cost estimates" }).textContent).toContain("Just do it: typically about $2.00 to $6.00"));
  // Two quick edits are one debounced request, each asked for its own text; the stale figure never stands for the new text.
  expect(previews(f).map(request => (request.body as { inputText: string }).inputText)).toEqual(["Fix it", "Fix it in src/a.ts and more"]);
  expect(screen.queryByText(/Cost estimate changed/)).toBeNull();
 } finally { f.close(); }
});

// LIMIT-001: a per-task limit below the task's estimate is said before Start, and Start becomes the deliberate "Start anyway".
const withTaskLimit = async (limitMicros: number | undefined, restricted = false) => {
 const { quoteFixture } = await import("./support/start-preview-fixture.js"); const quote = quoteFixture();
 const av = (value: number) => ({ state: "available", value }), un = { state: "unavailable", reason: "not_measured" };
 if (limitMicros !== undefined) for (const option of quote.options) Object.assign(option, { firstBindingLimit: av2({ scope: "project_task", appliesAt: "start", requiredMicros: av(Math.min(limitMicros, 2_000_000)), availableMicros: limitMicros, blocked: limitMicros === 0 ? true : false, reason: "tightest_known" }), limits: [{ scope: "project_task", maximumMicros: av(limitMicros), availableMicros: av(limitMicros), heldMicros: av(0), resetAt: un }] });
 return restricted ? restrictPreviewV2(parsePreviewV2(quote)!) : quote;
};
const av2 = (value: unknown) => ({ state: "available", value });
const LIMIT_WARNING = "This project's per-task limit is $1.00, below this task's estimate (up to $3.00). The task will likely stop early. A project admin, or a company owner or admin, can raise it in Settings.";
const memberProject = () => projectFixture({ you: { role: "contributor", canStartWork: true, canEditSettings: false, canViewSpend: false } });
const warned = async (body: unknown, project = projectFixture()) => {
 const f = setup(project, { preview: async () => ({ status: 200, body: { ...(body as object), project: "payments", asOf: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } }) });
 fireEvent.change(await box(), { target: { value: "Fix it" } });
 await screen.findByRole("region", { name: "Cost estimates" });
 return f;
};

it("warns before Start when the project's per-task limit is below the estimate: the limit, the estimate, 'stop early', who can raise it, a Settings link, and 'Start anyway'", async () => {
 const f = await warned(await withTaskLimit(1_000_000));
 try {
  const notice = screen.getByTestId("start-limit-warning");
  expect(notice.textContent).toBe(LIMIT_WARNING);
  expect(within(notice).getByRole("link", { name: "Settings" }).getAttribute("href")).toBe("/app/projects/payments?tab=settings");
  expect(screen.getByRole("button", { name: "Start anyway" })).toBeTruthy();
  // Inside the box, directly above the Start button, as an amber notice with the limit and the estimate in bold.
  expect(notice.parentElement!.contains(screen.getByTestId("start-work-text"))).toBe(true);
  expect(notice.compareDocumentPosition(screen.getByRole("button", { name: "Start anyway" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect([...notice.querySelectorAll("b")].map(bold => bold.textContent)).toEqual(["$1.00", "$3.00"]);
  expect(screen.queryByRole("button", { name: /^Start, typically about/ })).toBeNull();
  expect(screen.queryByText("Fits the budget")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Start anyway" }));
  await waitFor(() => expect(posts(f)).toHaveLength(1));
 } finally { f.close(); }
});
it("Start anyway is the secondary button; a plain Start stays the primary one", async () => {
 const below = await warned(await withTaskLimit(1_000_000));
 const anyway = screen.getByRole("button", { name: "Start anyway" });
 const classOf = anyway.className, variant = anyway.getAttribute("data-variant");
 below.close();
 const fits = await warned(await withTaskLimit(5_000_000));
 try {
  const start = screen.getByRole("button", { name: "Start, typically about $1.00 to $3.00" });
  expect(start.className !== classOf || start.getAttribute("data-variant") !== variant).toBe(true);
  expect(variant).toBe("default");
 } finally { fits.close(); }
});
it.each([[3_000_000, "equal to the estimate"], [3_000_001, "just above it"], [50_000_000, "far above it"], [0, "$0, which already blocks Start and says so"], [undefined, "unknown"]] as const)("does not warn when the limit is %s (%s)", async (...[limit]) => {
 const f = await warned(await withTaskLimit(limit));
 try {
  expect(screen.queryByTestId("start-limit-warning")).toBeNull();
  expect(screen.queryByRole("button", { name: "Start anyway" })).toBeNull();
  expect(screen.queryByText("The task limit is below the estimate, so the task may stop early")).toBeNull();
 } finally { f.close(); }
});
it("warns one micro below the estimate, never at it", async () => {
 const f = await warned(await withTaskLimit(2_999_999));
 try { expect(screen.getByTestId("start-limit-warning").textContent).toContain("below this task's estimate"); } finally { f.close(); }
});
it("a person who can't edit the project's settings reads the same words with no Settings link", async () => {
 const f = await warned(await withTaskLimit(1_000_000), memberProject());
 try {
  const notice = screen.getByTestId("start-limit-warning");
  expect(notice.textContent).toBe(LIMIT_WARNING);
  expect(within(notice).queryByRole("link")).toBeNull();
 } finally { f.close(); }
});
it("a member's restricted quote carries the limit, and the warning shows the same", async () => {
 const f = await warned(await withTaskLimit(1_000_000, true), memberProject());
 try {
  expect(screen.getByTestId("start-limit-warning").textContent).toBe(LIMIT_WARNING);
  expect(screen.getByRole("button", { name: "Start anyway" })).toBeTruthy();
  // The restricted view's budget line no longer says the budget is fine.
  expect(screen.getAllByText("The task limit is below the estimate, so the task may stop early")).toHaveLength(2);
  expect(screen.queryByText("Fits the budget")).toBeNull();
 } finally { f.close(); }
});
