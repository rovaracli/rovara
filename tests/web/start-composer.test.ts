// @vitest-environment jsdom
// UI-COMPOSER-1: one "start a task" box. The same StartComposer is mounted on /app/sessions/new (variant "page") and on the project page (variant "compact"):
// every journey below runs through both entry points, so a behaviour that only one of them has fails here.
import { expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { PICK_CHOSEN_WORDS, PICK_UNSIZED_WORDS, PICK_WORDS } from "../../packages/ui/src/screens/session/StartComposer.js";
import { pickPath } from "./support/pick.js";
import { NewSessionScreen } from "../../packages/ui/src/screens/session/NewSessionScreen.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { AGENT_FIXTURE_ID, agentDirectory } from "./support/agent-fixture.js";
import { fakeHost } from "./support/fake-host.js";
import { navFixture, meFixture } from "./support/fixtures.js";
import { h } from "./support/h.js";
import { projectFixture } from "./support/project-fixture.js";
import { renderUi } from "./support/render.js";
import { taskFixture } from "./support/session-fixture.js";
import { quoteFixture } from "./support/start-preview-fixture.js";

const SESSION = "ses_bbbbbbbbbbbbbbbbbbbb", CODE = "/v1/app/projects/payments/code";
const started = (): ApiResponse => ({ status: 202, body: { task: taskFixture({ sessionId: SESSION }), sessionId: SESSION, sessionUrl: "https://cell.example/s/" + SESSION } });
const NOT_SET_UP: ApiResponse = { status: 200, body: { kind: "unknown", classifier: "unavailable", pick: "answer" } };
const ENTRIES = ["page", "compact"] as const;
type Entry = (typeof ENTRIES)[number];
type Options = { gate?: Promise<void>; overviewStatus?: number; rosterStatus?: number; initial?: string; overview?: ReturnType<typeof projectFixture>; roster?: unknown; reply?: (request: ApiRequest) => Promise<ApiResponse> | ApiResponse; preview?: () => Promise<ApiResponse> };

function mount(entry: Entry, options: Options = {}) {
 const overview = options.overview ?? projectFixture();
 const f = fakeHost(async request => {
  const path = request.path;
  if (request.method === "GET") {
   if (path === "/v1/app/me") return { status: 200, body: meFixture() };
   if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
   if (path.startsWith("/v1/app/agents?")) return { status: options.rosterStatus ?? 200, body: options.roster ?? agentDirectory() };
   if (path === "/v1/app/projects") throw new Error("Give work must not read the projects list (W1211-03)");
   if (path.endsWith("/machine-size")) return { status: 501, body: { status: "not_set_up", message: "Machine size suggestions are not set up on Rovara Code yet." } };
   if (path.endsWith("/setup-agent/limits")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
   await options.gate;
   if (options.overviewStatus !== undefined && path.includes("/overview")) return { status: options.overviewStatus, body: { error: { code: "PROJECT_NOT_FOUND", message: "Project not found." } } };
   return { status: 200, body: overview };
  }
  if (path.endsWith("/start-preview")) return options.preview?.() ?? { status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "disabled" } };
  if (path.endsWith("/code/suggest")) return (await options.reply?.(request)) ?? NOT_SET_UP;
  return (await options.reply?.(request)) ?? started();
 });
 const query = createQueryClient();
 // The nav says nothing about answers: the composer must not need it. It does carry each project's role: Give work lists the projects it may start in from it (W1211-03), never from the slow projects list.
 query.setQueryData(["nav"], navFixture({ projects: ["payments", "checkout"].map(name => ({ name, agents: [], ...(overview.you.canStartWork ? { myRole: "contributor" as const } : {}) })) }));
 const initial = options.initial ?? (entry === "page" ? "/app/sessions/new?project=payments" : "/app/projects/payments");
 const routes = h(Routes, {}, h(Route, { path: "/app/sessions/new", element: h(NewSessionScreen, {}) }), h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }));
 const router = h(MemoryRouter, { initialEntries: [initial], children: h(Announcer, { children: routes }) });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: router }) }));
 const posts = (suffix?: string) => f.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && (suffix === undefined ? !request.path.endsWith("/start-preview") && !request.path.endsWith("/code/suggest") : request.path.endsWith(suffix)));
 return { ...f, ...ui, query, posts, close() { ui.unmount(); query.clear(); } };
}
const box = () => screen.findByRole("textbox", { name: /^What should .* do\?$/u });
const submit = () => screen.getByTestId<HTMLButtonElement>("start-work-submit");
// The page variant shows its box at once and starts only after the project's overview says the person may: wait for that.
const type = async (value: string) => { fireEvent.change(await box(), { target: { value } }); await waitFor(() => expect(submit().getAttribute("data-disabled")).toBeNull()); await screen.findByTestId("start-path"); };
const line = () => screen.getByTestId("start-path-line").textContent ?? "";

for (const entry of ENTRIES) {
 it(entry + ": the box is the one StartComposer, and it carries Rovara's pick line (never Quick or Full) and the cost preview slot (no process line until the page can name the process)", async () => {
  const f = mount(entry);
  const composer = await screen.findByTestId("start-composer");
  expect(composer.getAttribute("data-variant")).toBe(entry);
  expect(screen.getAllByTestId("start-composer")).toHaveLength(1);
  expect(within(await screen.findByTestId("start-path")).getByText(PICK_UNSIZED_WORDS)).toBeTruthy();
  expect(screen.queryAllByRole("radio")).toHaveLength(0);
  expect(composer.textContent).not.toMatch(/\b(Quick|Full)\b/u);
  expect(screen.queryByText(/^Runs: /u)).toBeNull();
  expect(screen.queryByText(/this project's process/u)).toBeNull();
  f.close();
 });

 it(entry + ": the way the person switched to is what is sent, and no suggestion is asked", async () => {
  const f = mount(entry);
  await type("Rebuild the billing module");
  pickPath("full");
  expect(line()).toContain(PICK_WORDS.full.line);
  expect(line()).toContain(PICK_CHOSEN_WORDS);
  fireEvent.click(submit());
  await waitFor(() => expect(f.posts(CODE)).toHaveLength(1));
  expect(f.posts(CODE)[0]).toMatchObject({ path: CODE, body: { path: "full", input: { text: "Rebuild the billing module" } } });
  expect(f.posts("/code/suggest")).toHaveLength(0);
  f.close();
 });

 it(entry + ": untouched, a Rovara with no classifier set up starts exactly as before (no path in the body) and opens the session", async () => {
  const f = mount(entry), navigate = vi.spyOn(f.host, "navigate");
  await type("Fix the typo");
  fireEvent.click(submit());
  await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + SESSION));
  expect(f.posts("/code/suggest")).toHaveLength(1);
  expect(Object.keys(f.posts(CODE)[0]!.body as object).sort()).toEqual(["input", "requestId"]);
  f.close();
 });

 const QUESTION = { kind: "question", classifier: "ok", pick: "answer" }, ANSWER = { answerId: "a1234567890", threadId: "t-1234", outcome: "answered", text: "Refunds last thirty days.", unconfirmed: [], honesty: "I checked the code.", wikiPages: [], sources: [], action: { kind: "quick_task", label: "Start a Quick task", title: "Change the refund window" } };
 const answering = (request: ApiRequest): ApiResponse => request.path.endsWith("/code/suggest") ? { status: 200, body: QUESTION } : request.path.endsWith("/answers") ? { status: 200, body: ANSWER } : started();

 it(entry + ": Start on a question starts a Quick task at once, never stopping at an answer (G1205-245)", async () => {
  const f = mount(entry, { reply: answering }), navigate = vi.spyOn(f.host, "navigate");
  await type("How do refunds work?");
  fireEvent.click(submit());
  await waitFor(() => expect(f.posts(CODE)).toHaveLength(1));
  expect(f.posts(CODE)[0]).toMatchObject({ body: { path: "quick", input: { text: "How do refunds work?" } } });
  await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + SESSION));
  expect(f.posts("/answers")).toHaveLength(0);
  f.close();
 });

 it(entry + ": the instant answer is a side hint as the text is typed, has no start button of its own, and Start still starts the task exactly once (G1205-245)", async () => {
  const f = mount(entry, { reply: answering }), navigate = vi.spyOn(f.host, "navigate");
  await type("How do refunds work?");
  expect(await screen.findByTestId("answer", {}, { timeout: 4000 })).toBeTruthy();
  expect(screen.getByText("Refunds last thirty days.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Start a Quick task" })).toBeNull();
  expect(f.posts(CODE)).toHaveLength(0);
  // Three presses (the owner's repro): the first starts the task and the box stays locked, so the work is never sent twice and nothing is asked again.
  fireEvent.click(submit());fireEvent.click(submit());fireEvent.click(submit());
  await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + SESSION));
  expect(f.posts(CODE)).toHaveLength(1);
  expect(f.posts("/answers")).toHaveLength(1);
  // The hint's read of the text is reused by Start: one suggestion, so a hint never uses up the allowance Start needs.
  expect(f.posts("/code/suggest")).toHaveLength(1);
  f.close();
 });

 it(entry + ": with an answer showing, Start sends the way the person switched to", async () => {
  const f = mount(entry, { reply: answering });
  await type("How do refunds work?");
  await screen.findByTestId("answer", {}, { timeout: 4000 });
  pickPath("full");
  fireEvent.click(submit());
  await waitFor(() => expect(f.posts(CODE)).toHaveLength(1));
  expect(f.posts(CODE)[0]).toMatchObject({ body: { path: "full" } });
  f.close();
 });

 it(entry + ": a larger change: Rovara's pick says plan first and why before Start, and Start does what the line says (one-plan D5)", async () => {
  const f = mount(entry, { reply: request => request.path.endsWith("/code/suggest") ? { status: 200, body: { kind: "large_change", classifier: "ok", pick: "full" } } : started() });
  await type("Rewrite the billing module");
  await waitFor(() => expect(line()).toBe(PICK_WORDS.full.line + " " + PICK_WORDS.full.why), { timeout: 4000 });
  expect(screen.getByTestId("start-path-switch").textContent).toBe(PICK_WORDS.full.switchTo);
  expect(f.posts(CODE)).toHaveLength(0);
  fireEvent.click(submit());
  await waitFor(() => expect(f.posts(CODE)).toHaveLength(1));
  expect(f.posts("/code/suggest")).toHaveLength(1);
  expect((f.posts(CODE)[0]!.body as { path?: string }).path).toBe("full");
  f.close();
 });

 it(entry + ": the spending preview is asked only after the first keystroke, once for the same text, and shown beside Start", async () => {
  const f = mount(entry, { preview: async () => ({ status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "captured", effectiveStopMicrousd: 750000 } }) });
  const field = await box();
  await new Promise(resolve => setTimeout(resolve, 60));
  expect(f.posts("/start-preview")).toHaveLength(0);
  fireEvent.change(field, { target: { value: "F" } });
  expect(await screen.findByText(/Effective spending stop: \$0.75/u)).toBeTruthy();
  fireEvent.change(field, { target: { value: "F" } });
  await new Promise(resolve => setTimeout(resolve, 60));
  expect(f.posts("/start-preview")).toHaveLength(1);
  expect(f.posts(CODE)).toHaveLength(0);
  f.close();
 });

 it(entry + ": a refused start keeps the text, and the retry reuses the same request id", async () => {
  let refuse = true;
  const f = mount(entry, { reply: request => request.path === CODE && refuse ? { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "x" } } } : request.path.endsWith("/code/suggest") ? NOT_SET_UP : started() });
  const field = await box();
  await type("Fix the duplicate refunds");
  fireEvent.click(submit());
  await screen.findByText("Rovara can't start work right now. Try again shortly.");
  expect(field).toHaveProperty("value", "Fix the duplicate refunds");
  refuse = false;
  fireEvent.click(submit());
  await waitFor(() => expect(f.posts(CODE)).toHaveLength(2));
  const [first, second] = f.posts(CODE);
  expect((first!.body as { requestId: string }).requestId).toMatch(/^[0-9a-f-]{36}$/u);
  expect(second!.body).toEqual(first!.body);
  f.close();
 });

 it(entry + ": the agent picker appears only when the project has more than Rovara's own process", async () => {
  const many = mount(entry);
  await box();
  expect(await screen.findByRole("combobox", { name: "Workflow: Rovara" })).toBeTruthy();
  many.close();
  const only = mount(entry, { roster: { agents: [] } });
  await box();
  await waitFor(() => expect(only.request.mock.calls.some(([request]) => request.path.startsWith("/v1/app/agents?"))).toBe(true));
  await new Promise(resolve => setTimeout(resolve, 30));
  expect(screen.queryByRole("combobox", { name: /^Workflow/u })).toBeNull();
  only.close();
 });

 it(entry + ": a Code that does not serve the suggestion route starts as before (no path, no choice card)", async () => {
  const f = mount(entry, { reply: request => request.path.endsWith("/code/suggest") ? { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Answers aren't available on this Rovara yet." } } } : started() }), navigate = vi.spyOn(f.host, "navigate");
  await type("Fix the typo");
  fireEvent.click(submit());
  await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + SESSION));
  expect(screen.queryByTestId("start-choice-card")).toBeNull();
  expect(Object.keys(f.posts(CODE)[0]!.body as object).sort()).toEqual(["input", "requestId"]);
  f.close();
 });

 it(entry + ": other suggestion failures never block the work: Start starts it small (one-plan 7.5)", async () => {
  const f = mount(entry, { reply: request => request.path.endsWith("/code/suggest") ? { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "x" } } } : started() });
  await type("Fix the typo");
  fireEvent.click(submit());
  await waitFor(() => expect(f.posts(CODE)).toHaveLength(1));
  expect(f.posts(CODE)[0]).toMatchObject({ body: { path: "quick" } });
  expect(screen.queryByTestId("start-choice-card")).toBeNull();
  f.close();
 });

 it(entry + ": a project the person cannot start work on hides the box", async () => {
  const f = mount(entry, { overview: projectFixture({ you: { role: "viewer", canStartWork: false, canEditSettings: false, canViewSpend: false } }) });
  if (entry === "compact") await screen.findByRole("heading", { name: "payments" });
  else await screen.findByText("No projects where you can start work are available.");
  expect(screen.queryByRole("textbox", { name: /^What should/u })).toBeNull();
  expect(screen.queryByTestId("start-work-submit")).toBeNull();
  expect(f.posts()).toHaveLength(0);
  f.close();
 });
}

it("the project picker is only on the page variant, and the machine placeholder is gone", async () => {
 const page = mount("page");
 expect(await screen.findByRole("combobox", { name: "Project: payments" })).toBeTruthy();
 expect(screen.queryByRole("combobox", { name: /^Machine/u })).toBeNull();
 page.close();
 const compact = mount("compact");
 await box();
 expect(screen.queryByRole("combobox", { name: /^Project:/u })).toBeNull();
 compact.close();
});

// The workflow menu is a Mantine Combobox that jsdom cannot open (its dropdown stays display:none), so the other agent is chosen the way a link does: /app/sessions/new?agent=.
// Both variants send through the same function; the picker's own journey is in the browser specs.
it("starting with another agent sends the run to that agent, without Quick/Full or a suggestion", async () => {
 const f = mount("page", { initial: "/app/sessions/new?project=payments&agent=" + AGENT_FIXTURE_ID, reply: request => request.path === "/v1/app/agents/" + AGENT_FIXTURE_ID + "/runs" ? { status: 202, body: { task: taskFixture({ sessionId: SESSION }) } } : started() }), navigate = vi.spyOn(f.host, "navigate");
 fireEvent.change(await screen.findByRole("textbox", { name: "What should Payments Expert do?" }), { target: { value: "Investigate refunds" } });
 expect(screen.queryByTestId("start-path")).toBeNull();
 await waitFor(() => expect(submit().getAttribute("data-disabled")).toBeNull());
 fireEvent.click(submit());
 await waitFor(() => expect(navigate).toHaveBeenCalledWith("/s/" + SESSION));
 expect(f.posts().map(request => request.path)).toEqual(["/v1/app/agents/" + AGENT_FIXTURE_ID + "/runs"]);
 expect(f.posts("/code/suggest")).toHaveLength(0);
 f.close();
});

it("RR1214-7: the page variant's box takes focus once it is on the screen, even when focus had been left on the page; the compact box never takes it", async () => {
 const page = mount("page");
 const pageBox = await box();
 await waitFor(() => expect(document.activeElement).toBe(pageBox));
 page.close();
 const compact = mount("compact");
 const compactBox = await box();
 expect(document.activeElement).not.toBe(compactBox);
 compact.close();
});

it("RR1214-7: a person who has moved on to another control is not pulled back into the box", async () => {
 const page = mount("page");
 const pageBox = await box();
 await waitFor(() => expect(document.activeElement).toBe(pageBox));
 const other = document.createElement("button");
 document.body.append(other);
 other.focus();
 expect(document.activeElement).toBe(other);
 await new Promise(resolve => setTimeout(resolve, 50));
 expect(document.activeElement).toBe(other);
 other.remove();
 page.close();
});

it("the page variant grabs focus on arrival and limits the text to the route's maximum; the compact one does neither", async () => {
 const page = mount("page");
 const pageBox = await box();
 expect(pageBox.hasAttribute("data-page-focus")).toBe(true);
 expect(pageBox.getAttribute("maxlength")).toBe("4000");
 page.close();
 const compact = mount("compact");
 const compactBox = await box();
 expect(compactBox.hasAttribute("data-page-focus")).toBe(false);
 expect(compactBox.hasAttribute("maxlength")).toBe(false);
 compact.close();
});

it("the compact variant has a labelled Start button that says it is busy while sending; the page keeps the arrow", async () => {
 let finish: (response: ApiResponse) => void = () => undefined;
 const compact = mount("compact", { reply: request => request.path.endsWith("/code/suggest") ? NOT_SET_UP : new Promise<ApiResponse>(resolve => { finish = resolve; }) });
 await type("Fix the typo");
 const start = screen.getByRole<HTMLButtonElement>("button", { name: /^Start(,|$)/ });
 expect(start.textContent).toContain("Start");
 expect(screen.queryByRole("button", { name: "Start session" })).toBeNull();
 fireEvent.click(start);
 await waitFor(() => expect(start.getAttribute("aria-busy")).toBe("true"));
 finish(started());
 compact.close();
 const page = mount("page");
 await box();
 expect(screen.getByRole("button", { name: "Start" })).toBeTruthy();
 page.close();
});

it("the text field never points at an element that is not drawn", async () => {
 const f = mount("page", { initial: "/app/sessions/new?project=payments&agent=" + AGENT_FIXTURE_ID });
 const field = await screen.findByRole("textbox", { name: "What should Payments Expert do?" });
 for (const id of (field.getAttribute("aria-describedby") ?? "").split(/\s+/u).filter(Boolean)) expect(document.getElementById(id), id).not.toBeNull();
 f.close();
});

// UX-GAPS-1: Start showed only a spinner for seconds, and the cost estimate came late with no word that it was coming.
it("compact: says what Start is doing while the work starts, and that the cost estimate is being worked out", async () => {
 let release: (() => void) | undefined, releaseEstimate: (() => void) | undefined;
 const f = mount("compact", {
  reply: request => request.path.endsWith("/code/suggest") ? NOT_SET_UP : new Promise<ApiResponse>(resolve => { release = () => { resolve(started()); }; }),
  preview: () => new Promise<ApiResponse>(resolve => { releaseEstimate = () => { resolve({ status: 200, body: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", project: "payments", kind: "disabled" } }); }; }),
 });
 await type("Fix the typo");
 expect((await screen.findByTestId("start-estimating")).textContent).toBe("Working out the cost estimate.");
 releaseEstimate!();
 await waitFor(() => expect(screen.queryByTestId("start-estimating")).toBeNull());
 fireEvent.click(submit());
 expect((await screen.findByTestId("start-working")).textContent).toBe("Starting your task. This can take a few seconds.");
 release!();
 await waitFor(() => expect(screen.queryByTestId("start-working")).toBeNull());
 f.close();
});

// UX-WAIT-ENV-SIGNIN-1202: the Start button itself says what it is doing, not a bare spinner.
it("compact: the Start button says 'Starting your task...' while the work starts, and 'Start' again after", async () => {
 let release: (() => void) | undefined;
 const f = mount("compact", { reply: request => request.path.endsWith("/code/suggest") ? NOT_SET_UP : new Promise<ApiResponse>(resolve => { release = () => { resolve({ status: 500, body: { error: { code: "INTERNAL", message: "Try again." } } }); }; }) });
 await type("Fix the typo");
 expect(submit().textContent).toBe("Start");
 fireEvent.click(submit());
 await waitFor(() => expect(submit().textContent).toBe("Starting your task..."));
 expect(submit().disabled).toBe(true);
 release!();
 await waitFor(() => expect(submit().textContent).toBe("Start"));
 f.close();
});

it("compact: a Cloud with no project workflow list (501) is asked once per page load, and the box still starts work", async () => {
 const f = mount("compact", { rosterStatus: 501, roster: { error: { code: "NOT_ON_CODE_YET", message: "A project's agent list isn't available yet." } } });
 await type("Fix the typo");
 await waitFor(() => expect(f.request.mock.calls.filter(([request]) => request.path.startsWith("/v1/app/agents?")).length).toBe(1));
 expect(screen.queryByRole("combobox", { name: /^Workflow/u })).toBeNull();
 expect(submit().getAttribute("data-disabled")).toBeNull();
 f.close();});

it("the page's Start says the most it should cost, like the project's Start box", async () => {
 const page = mount("page", { preview: async () => ({ status: 200, body: { ...quoteFixture(), project: "payments", asOf: new Date().toISOString(), expiresAt: new Date(Date.now() + 60_000).toISOString() } }) });
 await type("Fix the typo");
 // The estimate is asked after a keystroke made once the project is known.
 fireEvent.change(await box(), { target: { value: "Fix the typo now" } });
 await screen.findByRole("region", { name: "Cost estimates" });
 const start = await screen.findByRole<HTMLButtonElement>("button", { name: "Start, typically about $1.00 to $3.00" });
 expect(start.getAttribute("data-testid")).toBe("start-work-submit");
 pickPath("full");
 expect((await screen.findByRole("button", { name: /^Start, typically about \$4\.00 to \$10\.00$/u })).textContent).toContain("about $4.00 to $10.00");
 page.close();
});

it("the page shows Rovara's pick line before a project is chosen, and its switch waits for one", async () => {
 const page = mount("page", { initial: "/app/sessions/new" });
 await box();
 const choice = await screen.findByTestId("start-path");
 expect(choice).toBeTruthy();
 expect(screen.getByTestId<HTMLButtonElement>("start-path-switch").disabled).toBe(true);
 page.close();
});

// U1 review: the sidebar's role draws the box early, but a project read that refuses (no role here any more) takes it away: Start is never left usable on the older read.
it("page: a project read that refuses takes Start away even though the sidebar still lists the project", async () => {
 const f = mount("page", { overviewStatus: 404 });
 fireEvent.change(await box(), { target: { value: "Fix the refund bug" } });
 expect(await screen.findByText("You can't start work on this project. Choose another project.")).toBeTruthy();
 expect(submit().getAttribute("data-disabled")).toBe("true");
 expect(screen.queryByText(/Couldn't check whether you can start work/u)).toBeNull();
 expect(f.posts()).toHaveLength(0);
 f.close();
});

// UI gaps 1207 (3), then U1 (the front door, 12-13): the pick line and the box show at once, and Start is usable the moment there is text: the sidebar's read already says the person may start work here, so the project's own
// (slow) read is not waited for. When it arrives it is still the final word.
it("page: the box and Start are usable while the project's own read is still out", async () => {
 let release = () => undefined as void;
 const gate = new Promise<void>(resolve => { release = resolve; });
 const f = mount("page", { gate });
 const start = await screen.findByTestId("start-path");
 expect(screen.getByTestId("start-path-switch")).toBeTruthy();
 fireEvent.change(await box(), { target: { value: "Fix the refund bug" } });
 await waitFor(() => expect(submit().getAttribute("data-disabled")).toBeNull());
 expect(screen.queryByTestId("start-path-checking")).toBeNull();
 release();
 await waitFor(() => expect(submit().getAttribute("data-disabled")).toBeNull());
 expect(start.isConnected).toBe(true);
 f.close();
});
