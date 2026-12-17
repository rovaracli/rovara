// @vitest-environment jsdom
// Batch A (DEEP-CHECK-1215 item 32): a press of Start is never silent. The general test: every press ends in exactly one of a task created, a task waiting in line,
// or a visible message (an error, a notice or a prompt), and the person's text is kept. The table covers every path out of the press.
import { expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { NewSessionScreen } from "../../packages/ui/src/screens/session/NewSessionScreen.js";
import { NO_START_WORDS, noStartWords, startBlock, type StartBlock } from "../../packages/ui/src/screens/session/start-blocked.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { agentDirectory } from "./support/agent-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { h } from "./support/h.js";
import { projectFixture } from "./support/project-fixture.js";
import { pickPath } from "./support/pick.js";
import { renderUi } from "./support/render.js";
import { taskFixture } from "./support/session-fixture.js";
import { quoteFixture } from "./support/start-preview-fixture.js";

// ---- Part 1: every reason a press can stop before it sends anything, in the order the box checks them ----
const READY: Parameters<typeof startBlock>[0] = { inFlight: false, alreadyStarted: false, text: "Fix it", tooLong: false, hasProject: true, projectAllowsStart: true, projectRefused: false, projectError: false, workflowFound: true, workflowGone: false, heldBack: false };
const BLOCKS: ReadonlyArray<[string, Partial<Parameters<typeof startBlock>[0]>, StartBlock | undefined, boolean]> = [
 // [name, change to a ready press, the reason, whether a press adds its own words (false: the box already shows the reason)]
 ["ready", {}, undefined, false],
 ["a request is in flight", { inFlight: true }, "in_flight", false],
 ["the task was already accepted", { alreadyStarted: true }, "already_started", false],
 ["no text", { text: "" }, "no_text", true],
 ["only spaces", { text: "   \n" }, "no_text", true],
 ["text too long", { tooLong: true }, "too_long", true],
 ["no project chosen", { hasProject: false }, "no_project", true],
 ["the project list is still loading", { hasProject: false, projectsLoading: true }, "loading_projects", true],
 ["the project list could not be read", { hasProject: false, projectsLoading: false, projectsFailed: true }, "projects_failed", false],
 ["no text while the project list could not be read", { hasProject: false, projectsFailed: true, text: "" }, "no_text", true],
 ["no text while the project list is loading", { hasProject: false, projectsLoading: true, text: "" }, "no_text", true],
 ["project still being checked", { projectAllowsStart: false }, "checking_project", true],
 ["project refused", { projectAllowsStart: false, projectRefused: true }, "project_unavailable", false],
 ["project check failed", { projectAllowsStart: false, projectError: true }, "project_check_failed", false],
 ["workflow not found", { workflowFound: false }, "no_workflow", true],
 ["workflow gone or its list failed", { workflowFound: false, workflowGone: true }, "workflow_unavailable", false],
 ["a limit holds Start back", { heldBack: true }, "held_back", false],
];
it.each(BLOCKS)("startBlock: %s", (_name, change, block, adds) => {
 expect(startBlock({ ...READY, ...change })).toBe(block);
 if (block !== undefined) expect(noStartWords(block) !== undefined).toBe(adds);
});
it("every block that adds words has words of its own, none empty", () => {
 for (const words of Object.values(NO_START_WORDS)) expect(words.length).toBeGreaterThan(10);
});

// ---- Part 2: the component, every path from a press to an ending ----
const SESSION = "ses_bbbbbbbbbbbbbbbbbbbb", CODE = "/v1/app/projects/payments/code";
const started = (): ApiResponse => ({ status: 202, body: { task: taskFixture({ sessionId: SESSION }), sessionId: SESSION, sessionUrl: "https://cell.example/s/" + SESSION } });
const queuedReply = (): ApiResponse => ({ status: 202, body: { task: taskFixture({ sessionId: SESSION }), queued: true, position: 2, aheadOf: ["Fix the login"], sessionId: SESSION, sessionUrl: "https://cell.example/s/" + SESSION } });
const NOT_SET_UP: ApiResponse = { status: 200, body: { kind: "unknown", classifier: "unavailable", pick: "answer" } };
type Options = { navLoading?: boolean; navFails?: boolean; initial?: string; canStartWork?: boolean; overviewStatus?: number; preview?: () => Promise<ApiResponse> | ApiResponse; suggest?: (request: ApiRequest) => Promise<ApiResponse> | ApiResponse; send?: (request: ApiRequest) => Promise<ApiResponse> | ApiResponse };
const entries = ["page", "compact"] as const;
type Entry = (typeof entries)[number];

const NAV_DOWN: ApiResponse = { status: 500, body: { error: { code: "INTERNAL", message: "The project list is down." } } };
function mount(entry: Entry, options: Options = {}) {
 const failNavReads: Array<() => void> = [];let navDown = false;
 const overview = options.canStartWork === false ? projectFixture({ you: { ...projectFixture().you, canStartWork: false } }) : projectFixture();
 const f = fakeHost(async request => {
  const path = request.path;
  if (request.method === "GET") {
   if (path === "/v1/app/nav" && options.navFails === true) return NAV_DOWN;
   if (path === "/v1/app/nav" && options.navLoading === true) return navDown ? NAV_DOWN : new Promise<ApiResponse>(resolve => { failNavReads.push(() => { resolve(NAV_DOWN); }); });
   if (path === "/v1/app/me") return { status: 200, body: meFixture() };
   if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
   if (path.startsWith("/v1/app/agents?")) return { status: 200, body: agentDirectory() };
   if (path.endsWith("/machine-size")) return { status: 501, body: { status: "not_set_up", message: "Machine size suggestions are not set up on Rovara Code yet." } };
   if (path.endsWith("/setup-agent/limits")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
   if (options.overviewStatus !== undefined && path.includes("/overview")) return { status: options.overviewStatus, body: { error: { code: "PROJECT_NOT_FOUND", message: "Project not found." } } };
   return { status: 200, body: overview };
  }
  if (path.endsWith("/start-preview")) return (await options.preview?.()) ?? { status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "disabled" } };
  if (path.endsWith("/code/suggest")) return (await options.suggest?.(request)) ?? NOT_SET_UP;
  return (await options.send?.(request)) ?? started();
 });
 const query = createQueryClient();
 if (options.navLoading !== true && options.navFails !== true) query.setQueryData(["nav"], navFixture({ projects: ["payments", "checkout"].map(name => ({ name, agents: [], myRole: "contributor" as const })) }));
 const initial = options.initial ?? (entry === "page" ? "/app/sessions/new?project=payments" : "/app/projects/payments");
 const routes = h(Routes, {}, h(Route, { path: "/app/sessions/new", element: h(NewSessionScreen, {}) }), h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }));
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: [initial], children: h(Announcer, { children: routes }) }) }) }));
 const navigate = vi.spyOn(f.host, "navigate");
 const sent = () => f.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && request.path === CODE);
 return { ...f, ...ui, query, navigate, sent, failNav: () => { navDown = true;failNavReads.forEach(fail => { fail(); }); }, close() { ui.unmount(); query.clear(); } };
}
const box = () => screen.findByRole<HTMLTextAreaElement>("textbox", { name: /^What should .* do\?$/u });
const submit = () => screen.getByTestId<HTMLButtonElement>("start-work-submit");
const composer = () => screen.getByTestId("start-composer");
const outcome = () => composer().getAttribute("data-start-outcome");
const type = async (value: string) => { const field = await box(); fireEvent.change(field, { target: { value } }); await screen.findByTestId("start-path"); return field; };
const typeReady = async (value: string) => { const field = await type(value); await waitFor(() => expect(submit().getAttribute("data-disabled")).toBeNull()); return field; };
const press = () => fireEvent.click(submit());
const pressKey = (field: Element) => fireEvent.keyDown(field, { key: "Enter", metaKey: true });
const settled = () => waitFor(() => expect(["idle", "working"]).not.toContain(outcome()), { timeout: 4000 });
const quote = (high: number, state = { v: 0 }) => ({ status: 200, body: { ...quoteFixture(), options: quoteFixture().options.map(q => state.v > 0 ? { ...q, range: { state: "available", value: { lowMicros: 2_000_000, highMicros: high } }, stages: q.stages.map(s => ({ ...s, range: { state: "available", value: { lowMicros: 2_000_000, highMicros: high } } })) } : q), project: "payments", inputsDigest: (state.v > 0 ? "b" : "a").repeat(64), asOf: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } });

/**
 * THE INVARIANT. After a press has settled, exactly one of three things is true: a task was created (the page opened it), a task waits in line (its card is on screen), or a message
 * is on screen (an error, a notice or a prompt). Never none, never two. The composer's own `data-start-outcome` agrees with what the DOM shows.
 */
function expectOneEnding(f: ReturnType<typeof mount>, kind: "task" | "queued" | "message", text?: string) {
 const task = f.navigate.mock.calls.length > 0 || screen.queryByText(/^Work was accepted\./u) !== null;
 const queued = screen.queryByTestId("start-queued") !== null;
 const messages = ["start-work-error", "start-estimate-prompt", "start-not-started", "start-small-talk"].filter(id => screen.queryByTestId(id) !== null).length
  + screen.queryAllByRole("alert").filter(node => !["start-estimate-prompt", "start-work-error", "start-not-started"].includes(node.getAttribute("data-testid") ?? "")).length
  + (screen.queryByText(/^Waiting for (you to confirm|administrator approval)/u) !== null ? 1 : 0);
 expect({ task, queued, message: messages > 0 }).toEqual({ task: kind === "task", queued: kind === "queued", message: kind === "message" });
 expect(outcome()).not.toBe("idle");
 expect(outcome()).not.toBe("working");
 if (text !== undefined) expect(screen.getByTestId<HTMLTextAreaElement>("start-work-text").value).toBe(text);
}

for (const entry of entries) {
 it(entry + ": the estimate changed between the page and the press: a prompt names both figures, nothing is sent, and Start anyway starts once", async () => {
  const state = { v: 0 }, f = mount(entry, { preview: () => quote(5_000_000, state) });
  await typeReady("Fix it");
  await screen.findByRole("region", { name: "Cost estimates" });
  state.v = 1;press();
  const prompt = await screen.findByTestId("start-estimate-prompt");
  expect(prompt.textContent).toMatch(/^The estimate changed from .*\$1\.00 to \$3\.00.* to .*\$2\.00 to \$5\.00/u);
  expect(prompt.getAttribute("data-reason")).toBe("estimate_changed");
  expect(document.activeElement).toBe(prompt);
  expect(f.sent()).toHaveLength(0);
  expectOneEnding(f, "message", "Fix it");
  expect(outcome()).toBe("prompt");
  fireEvent.click(screen.getByTestId("start-anyway"));
  await waitFor(() => expect(f.navigate).toHaveBeenCalledWith("/s/" + SESSION));
  expect(f.sent()).toHaveLength(1);
  expect(screen.queryByTestId("start-estimate-prompt")).toBeNull();
  f.close();
 });

 it(entry + ": Review on the estimate prompt keeps the text, shows the new estimate, and the next Start starts once", async () => {
  const state = { v: 0 }, f = mount(entry, { preview: () => quote(5_000_000, state) });
  await typeReady("Fix it");
  await screen.findByRole("region", { name: "Cost estimates" });
  state.v = 1;press();
  await screen.findByTestId("start-estimate-prompt");
  fireEvent.click(screen.getByTestId("start-review"));
  expect(screen.queryByTestId("start-estimate-prompt")).toBeNull();
  expect(screen.getByText(/The estimate changed from .* Review before starting\./u)).toBeTruthy();
  expect(outcome()).toBe("message");
  expect(f.sent()).toHaveLength(0);
  expect(screen.getByTestId<HTMLTextAreaElement>("start-work-text").value).toBe("Fix it");
  press();
  await waitFor(() => expect(f.navigate).toHaveBeenCalledWith("/s/" + SESSION));
  expect(f.sent()).toHaveLength(1);
  f.close();
 });

 it(entry + ": Plan first chosen before its estimate was on screen: the press ends in a prompt, never quietly", async () => {
  const f = mount(entry, { preview: () => quote(3_000_000) });
  await typeReady("Fix");
  await screen.findByRole("region", { name: "Cost estimates" });
  pickPath("full");
  const field = await box();
  fireEvent.change(field, { target: { value: "Fix it" } });
  press();
  const prompt = await screen.findByTestId("start-estimate-prompt");
  expect(prompt.getAttribute("data-reason")).toBe("plan_first");
  expect(f.sent()).toHaveLength(0);
  expectOneEnding(f, "message", "Fix it");
  fireEvent.click(screen.getByTestId("start-anyway"));
  await waitFor(() => expect(f.sent()).toHaveLength(1));
  expect(f.sent()[0]).toMatchObject({ body: { path: "full" } });
  f.close();
 });

 it(entry + ": the refresh of the estimate cannot be read: Start goes on without it and a task is created", async () => {
  let calls = 0;
  const f = mount(entry, { preview: () => ++calls === 1 ? quote(3_000_000) : { status: 503, body: {} } });
  await typeReady("Fix it");
  await screen.findByRole("region", { name: "Cost estimates" });
  press();
  await waitFor(() => expect(f.navigate).toHaveBeenCalledWith("/s/" + SESSION));
  expectOneEnding(f, "task");
  f.close();
 });

 it(entry + ": a blank box pressed with the keyboard says to describe the work", async () => {
  const f = mount(entry);
  const field = await type("Fix it");
  fireEvent.change(field, { target: { value: "" } });
  pressKey(field);
  expect((await screen.findByTestId("start-not-started")).textContent).toBe(NO_START_WORDS.no_text);
  expectOneEnding(f, "message", "");
  expect(f.sent()).toHaveLength(0);
  f.close();
 });

 it(entry + ": text over the limit pressed with the keyboard says it is too long and keeps the text", async () => {
  const f = mount(entry), long = "x".repeat(4001);
  const field = await type(long);
  pressKey(field);
  expect((await screen.findByTestId("start-not-started")).textContent).toBe(NO_START_WORDS.too_long);
  expectOneEnding(f, "message", long.slice(0, field.value.length));
  expect(f.sent()).toHaveLength(0);
  f.close();
 });

 it(entry + ": the task could not be created (server error): the reason shows and the text is kept", async () => {
  const f = mount(entry, { send: () => ({ status: 500, body: { error: { code: "INTERNAL", message: "The server could not start this." } } }) });
  await typeReady("Fix it");
  press();
  expect((await screen.findByTestId("start-work-error")).textContent).toMatch(/\S/u);
  await settled();
  expectOneEnding(f, "message", "Fix it");
  expect(f.navigate).not.toHaveBeenCalled();
  f.close();
 });

 it(entry + ": the network fails during the start: a message shows, the text is kept, and a retry reuses the request id", async () => {
  let attempt = 0;
  const f = mount(entry, { send: () => { if (++attempt === 1) throw new Error("network down"); return started(); } });
  await typeReady("Fix it");
  press();
  expect((await screen.findByTestId("start-work-error")).textContent).toMatch(/\S/u);
  await settled();
  expectOneEnding(f, "message", "Fix it");
  press();
  await waitFor(() => expect(f.navigate).toHaveBeenCalledWith("/s/" + SESSION));
  const ids = f.sent().map(request => (request.body as { requestId: string }).requestId);
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBe(ids[1]);
  f.close();
 });

 it(entry + ": a task that must wait in line shows its queue card", async () => {
  const f = mount(entry, { send: queuedReply });
  await typeReady("Fix it");
  press();
  expect(await screen.findByTestId("start-queued")).toBeTruthy();
  expectOneEnding(f, "queued");
  expect(f.navigate).not.toHaveBeenCalled();
  f.close();
 });

 it(entry + ": a start that needs an administrator shows what it waits for", async () => {
  const f = mount(entry, { send: () => ({ status: 202, body: { status: "NEEDS_ADMIN_APPROVAL", spendRequestId: "spend-1", message: "An administrator must approve this spend." } }) });
  await typeReady("Fix it");
  press();
  expect(await screen.findByText("Waiting for administrator approval")).toBeTruthy();
  expectOneEnding(f, "message");
  expect(outcome()).toBe("waiting_for_confirmation");
  f.close();
 });

 it(entry + ": the answer carries no session id: it says the work was accepted, and sends it once", async () => {
  const f = mount(entry, { send: () => { const task: Record<string, unknown> = { ...taskFixture({ sessionId: SESSION }) };delete task.sessionId;return { status: 202, body: { task } }; } });
  await typeReady("Fix it");
  press();
  expect(await screen.findByText(/^Work was accepted\./u)).toBeTruthy();
  expect(f.sent()).toHaveLength(1);
  expect(outcome()).toBe("task");
  f.close();
 });

 it(entry + ": the classifier is rate limited on the first press: its words show and the text is kept", async () => {
  const f = mount(entry, { suggest: () => ({ status: 429, body: { error: { code: "TOO_MANY_REQUESTS", message: "slow down" } } }) });
  await typeReady("Fix it");
  press();
  await waitFor(() => expect(outcome()).not.toBe("idle"));
  await settled();
  expectOneEnding(f, "message", "Fix it");
  expect(f.sent()).toHaveLength(0);
  f.close();
 });

 it(entry + ": small talk is answered beside the box and the text is kept", async () => {
  const f = mount(entry, { suggest: () => ({ status: 200, body: { kind: "small_talk", smallTalk: "greeting", classifier: "ok", pick: "answer" } }) });
  await typeReady("Hello there Rovara");
  press();
  expect(await screen.findByTestId("start-small-talk")).toBeTruthy();
  await settled();
  expectOneEnding(f, "message", "Hello there Rovara");
  f.close();
 });

 it(entry + ": pressing again while the first press is working sends once and shows that it is working", async () => {
  let finish: ((value: ApiResponse) => void) | undefined;
  const f = mount(entry, { send: () => new Promise<ApiResponse>(resolve => { finish = resolve; }) });
  const field = await typeReady("Fix it");
  press();
  await waitFor(() => expect(outcome()).toBe("working"));
  press();pressKey(field);
  expect(screen.getByTestId("start-working")).toBeTruthy();
  await waitFor(() => expect(f.sent()).toHaveLength(1));
  await new Promise(resolve => setTimeout(resolve, 30));
  expect(f.sent()).toHaveLength(1);
  finish?.(started());
  await waitFor(() => expect(f.navigate).toHaveBeenCalledWith("/s/" + SESSION));
  expectOneEnding(f, "task");
  f.close();
 });
}

it("page: no project chosen, the keyboard press says to choose one and keeps the text", async () => {
 const f = mount("page", { initial: "/app/sessions/new" });
 const field = await type("Fix it");
 pressKey(field);
 expect((await screen.findByTestId("start-not-started")).textContent).toBe(NO_START_WORDS.no_project);
 expectOneEnding(f, "message", "Fix it");
 expect(f.sent()).toHaveLength(0);
 f.close();
});

it("page: a project the person may not start work on keeps its refusal on screen; a press sends nothing", async () => {
 const f = mount("page", { overviewStatus: 404 });
 const field = await box();
 fireEvent.change(field, { target: { value: "Fix it" } });
 await screen.findByText("You can't start work on this project. Choose another project.");
 pressKey(field);
 expectOneEnding(f, "message", "Fix it");
 expect(f.sent()).toHaveLength(0);
 f.close();
});

it("page: a project that loaded but may not be started on: the keyboard press adds no 'still checking' words beside the refusal", async () => {
 const f = mount("page", { canStartWork: false });
 const field = await box();
 fireEvent.change(field, { target: { value: "Fix it" } });
 await screen.findByText("You can't start work on this project. Choose another project.");
 pressKey(field);
 await new Promise(resolve => setTimeout(resolve, 30));
 expect(screen.queryByTestId("start-not-started")).toBeNull();
 expectOneEnding(f, "message", "Fix it");
 expect(f.sent()).toHaveLength(0);
 f.close();
});

it("the outcome follows the latest press: a task waiting in line from before does not hide a later error", async () => {
 let attempt = 0;
 const f = mount("page", { send: () => ++attempt === 1 ? queuedReply() : { status: 500, body: { error: { code: "INTERNAL", message: "The server could not start this." } } } });
 await typeReady("Fix it");
 press();
 expect(await screen.findByTestId("start-queued")).toBeTruthy();
 expect(outcome()).toBe("queued");
 await typeReady("Fix that too");
 press();
 await screen.findByTestId("start-work-error");
 await settled();
 expect(outcome()).toBe("message");
 f.close();
});

// ---- Part 3: a CLICK on Start while it is blocked (the button is not natively disabled then, so the press runs and says why) ----
const blockedByAttribute = () => { expect(submit().disabled).toBe(false); expect(submit().getAttribute("data-disabled")).toBe("true"); expect(submit().getAttribute("aria-disabled")).toBe("true"); };

it("page: a click on Start while the project list is still loading says so, sends nothing and keeps the text", async () => {
 const f = mount("page", { navLoading: true });
 const field = await type("Fix it");
 blockedByAttribute();
 press();
 expect((await screen.findByTestId("start-not-started")).textContent).toBe(NO_START_WORDS.loading_projects);
 expect(outcome()).toBe("message");
 expect(field.value).toBe("Fix it");
 expect(f.sent()).toHaveLength(0);
 expect(f.request.mock.calls.some(([request]) => request.path.endsWith("/code/suggest"))).toBe(false);
 f.close();
});

it("page: a click on Start with no project chosen says to choose one", async () => {
 const f = mount("page", { initial: "/app/sessions/new" });
 await type("Fix it");
 blockedByAttribute();
 press();
 expect((await screen.findByTestId("start-not-started")).textContent).toBe(NO_START_WORDS.no_project);
 expect(outcome()).toBe("message");
 expect(f.sent()).toHaveLength(0);
 f.close();
});

for (const entry of entries) {
 it(entry + ": a click on Start with an empty box says to describe the work", async () => {
  const f = mount(entry);
  const field = await type("Fix it");
  fireEvent.change(field, { target: { value: "" } });
  blockedByAttribute();
  press();
  expect((await screen.findByTestId("start-not-started")).textContent).toBe(NO_START_WORDS.no_text);
  expectOneEnding(f, "message", "");
  expect(f.sent()).toHaveLength(0);
  f.close();
 });

 it(entry + ": a click on Start with text over the limit says it is too long and keeps the text", async () => {
  const f = mount(entry), long = "x".repeat(4001);
  const field = await type(long);
  blockedByAttribute();
  press();
  expect((await screen.findByTestId("start-not-started")).textContent).toBe(NO_START_WORDS.too_long);
  expectOneEnding(f, "message", long.slice(0, field.value.length));
  expect(f.sent()).toHaveLength(0);
  f.close();
 });

 it(entry + ": a click on Start while a start is in flight sends nothing more (the button is really disabled)", async () => {
  let release: (() => void) | undefined;
  const f = mount(entry, { send: () => new Promise<ApiResponse>(resolve => { release = () => { resolve(started()); }; }) });
  await typeReady("Fix it");
  press();
  await waitFor(() => expect(f.sent()).toHaveLength(1));
  expect(submit().disabled).toBe(true);
  press();press();
  await new Promise(resolve => setTimeout(resolve, 30));
  expect(f.sent()).toHaveLength(1);
  expect(screen.queryByTestId("start-not-started")).toBeNull();
  release!();
  await waitFor(() => expect(f.navigate).toHaveBeenCalledWith("/s/" + SESSION));
  expect(f.sent()).toHaveLength(1);
  f.close();
 });
}

it("page: the 'still loading' words go away once the project list has arrived", async () => {
 const f = mount("page", { navLoading: true });
 await type("Fix it");
 press();
 await screen.findByTestId("start-not-started");
 f.query.setQueryData(["nav"], navFixture({ projects: ["payments", "checkout"].map(name => ({ name, agents: [], myRole: "contributor" as const })) }));
 await waitFor(() => expect(screen.queryByTestId("start-not-started")).toBeNull());
 f.close();
});

it("page: when the project list cannot be read, Start shows that (never 'still loading' for ever), keeps the text and sends nothing", async () => {
 const f = mount("page", { navFails: true });
 const field = await type("Fix it");
 const alert = await screen.findByTestId("start-projects-failed", {}, { timeout: 4000 });
 expect(alert.textContent).toContain("Couldn't load your projects.");
 expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
 blockedByAttribute();
 press();
 await new Promise(resolve => setTimeout(resolve, 30));
 expect(screen.queryByTestId("start-not-started")).toBeNull();
 expect(screen.queryByText(NO_START_WORDS.loading_projects)).toBeNull();
 expect(outcome()).toBe("message");
 expect(field.value).toBe("Fix it");
 expect(f.sent()).toHaveLength(0);
 f.close();
});

it("page: a 'still loading' line left by an earlier press goes away when the project list read then fails", async () => {
 const f = mount("page", { navLoading: true });
 await type("Fix it");
 press();
 await screen.findByTestId("start-not-started");
 f.failNav();
 await waitFor(() => expect(screen.queryByTestId("start-not-started")).toBeNull(), { timeout: 4000 });
 expect(await screen.findByTestId("start-projects-failed", {}, { timeout: 4000 })).toBeTruthy();
 f.close();
});
