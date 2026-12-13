// @vitest-environment jsdom
// JOURNEY-CLOUD 1213 (Fable review J1, J2, J6, J13, J17, J19): "Code decides, Cloud renders". The task page draws every action the view lists, with the form Code sent (`fields`), and knows no action id: Rovara's questions with their options and
// their own words, Stop and Close beside the others, Close's discard choice (from the confirm), a finding's Fix or Accept, the plan card's "Also approving", the Today row's inline form, and the onboarding table that no longer says "Waiting for setup".
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { parseTaskView, type OneTaskView, type TaskViewAction } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { TodayScreen } from "../../packages/ui/src/screens/today/TodayScreen.js";
import { formFieldsOf, checkForm, initialAnswers } from "../../packages/ui/src/screens/task-view/form-spec.js";
import { STAGES, stageMarks, statusLine } from "../../packages/ui/src/screens/task-view/words.js";
import { STAGE_LABEL, STATUS_LABEL, statusWordOf } from "@agentx/contracts/web";
import { alsoApprovingOf } from "../../packages/ui/src/screens/task-view/plan-card.js";
import { BulkProgressTable } from "../../packages/ui/src/screens/onboarding/steps/BulkProgressTable.js";
import { FakeDocs } from "../../packages/ui/src/screens/project/environment/FakeDocs.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { NOW, rowFixture, viewFixture } from "./support/today-fixture.js";
import { FIXTURE_DEVELOPER, navFixture, meFixture } from "./support/fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const view = (name: string, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS[name], ...over });if (read === undefined) throw new Error(name + " does not read");return read; };
type Answer = { status: number; body: unknown };
function draw(shown: OneTaskView, reply: (request: { method: string; path: string; body?: unknown }) => Answer = request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} }), open?: { action: string; answer?: string }) {
 const fake = fakeHost(async request => reply(request)), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-11T20:00:00.000Z"), ...(open === undefined ? {} : { open }) } as never)))));
 return fake;
}
const posts = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && request.path.includes("/actions/"));
const box = () => screen.getByTestId("task-view-box");

// What Code sends for the questions of a task that waits for answers (JOURNEY-CODE 3): a choice for each (its options and a last "your call") and its own words.
const QUESTION_FIELDS: NonNullable<TaskViewAction["fields"]> = [
 { kind: "choice", id: "q1", label: "Should the export include cancelled orders?", required: false, options: [{ value: "yes", label: "Yes (recommended)" }, { value: "no", label: "No" }, { value: "your_call", label: "Your call (Rovara decides)" }] },
 { kind: "text", id: "q1_text", label: "q1: in your own words (optional)", required: false, max: 2000, multiline: true },
 { kind: "choice", id: "q2", label: "Which date format?", required: false, options: [{ value: "iso", label: "2026-12-13" }, { value: "us", label: "12/13/2026" }, { value: "your_call", label: "Your call (Rovara decides)" }] },
];
const ANSWER: TaskViewAction = { id: "task.answer", label: "Answer", allowed: true, fields: QUESTION_FIELDS };
const askingView = (over: Record<string, unknown> = {}) => view("mock-08-working", { status: "needs_you", stage: "plan", headline: "Rovara asks 2 questions before it plans.", move: { who: "you" }, wait: { code: "QUESTION", questions: [] }, action: ANSWER, secondary: [], ...over });

describe("Rovara's questions on the task page (J1)", () => {
 it("opens the questions as a form with each one's options and its own words, and presses task.answer with one value for each", async () => {
  const fake = draw(askingView());
  expect(screen.queryByTestId("task-view-message")).toBeNull();
  fireEvent.click(within(box()).getByRole("button", { name: "Answer" }));
  const form = screen.getByTestId("task-view-form");
  expect(within(form).getAllByRole("radio").map(radio => (radio as HTMLInputElement).value)).toEqual(["yes", "no", "your_call", "iso", "us", "your_call"]);
  expect(within(form).getByRole("textbox", { name: /in your own words/u })).toBeTruthy();
  fireEvent.click(within(form).getAllByRole("radio")[0]!);
  fireEvent.click(within(form).getAllByRole("radio")[4]!);
  fireEvent.change(within(form).getByRole("textbox"), { target: { value: "Only the last 30 days." } });
  fireEvent.click(within(box()).getByRole("button", { name: "Answer" }));
  await waitFor(() => { expect(posts(fake)).toHaveLength(1); });
  expect(posts(fake)[0]!.path).toBe(`/v1/app/sessions/${SESSION}/actions/task.answer`);
  expect(posts(fake)[0]!.body).toMatchObject({ values: { q1: "yes", q1_text: "Only the last 30 days.", q2: "us" } });
 });
 it("opens at once with the option the address named (?action=task.answer&answer=No), and sends nothing until the person presses", () => {
  const fake = draw(askingView(), undefined, { action: "task.answer", answer: "No" });
  const form = screen.getByTestId("task-view-form");
  expect((within(form).getAllByRole("radio")[1] as HTMLInputElement).checked).toBe(true);
  expect(posts(fake)).toHaveLength(0);
 });
 it("an answer Code refuses (every question needs one) is said beside the button and the form stays", async () => {
  draw(askingView(), request => (request.method === "POST" ? { status: 400, body: { error: { code: "TASK_ACTION_NEEDS_INPUT", message: "Answer every question." } } } : { status: 200, body: {} }));
  fireEvent.click(within(box()).getByRole("button", { name: "Answer" }));
  fireEvent.click(within(box()).getByRole("button", { name: "Answer" }));
  expect((await screen.findByRole("alert")).textContent).toMatch("Answer every question.");
  expect(screen.getByTestId("task-view-form")).toBeTruthy();
 });
});

describe("Stop and Close, and every other listed action (J2)", () => {
 it("draws every action the view lists (a stop's own action, the view's action and each secondary one: Stop and Close included), and a working task shows its Stop and Close", () => {
  const secondary = [{ id: "task.stop", label: "Stop", allowed: true, confirm: "Stop this task? The change so far is kept." }, { id: "task.close", label: "Close", allowed: true, confirm: "Close this task?" }, { id: "pull-request.open", label: "Open the pull request", allowed: true, href: "https://github.com/acme/orders-web/pull/8" }];
  draw(view("mock-08-working", { secondary }));
  expect(within(screen.getByTestId("task-view-box")).getAllByRole("button").map(button => button.textContent)).toEqual(["Stop", "Close", "Open the pull request"]);
  cleanup();
  const stopped = view("mock-09-stopped", { action: { id: "work.send-back", label: "Send back", allowed: true }, secondary });
  draw(stopped);
  expect(within(screen.getByTestId("task-view-box")).getAllByRole("button").map(button => button.textContent)).toEqual([stopped.stop!.action.label, "Send back", "Stop", "Close", "Open the pull request"]);
 });
 it("Close's confirm takes its own line beside Stop in a box with no card, so it never sits over the Stop button (beta 12-13)", () => {
  draw(view("mock-08-working", { secondary: [{ id: "task.stop", label: "Stop", allowed: true }, { id: "task.close", label: "Close", allowed: true, confirm: "Close this task?" }] }));
  fireEvent.click(within(screen.getByTestId("task-view-box")).getByRole("button", { name: "Close" }));
  const confirm = screen.getByTestId("task-view-confirm-box"), own = confirm.closest<HTMLElement>("[data-asking]");
  expect(own).not.toBeNull();
  expect(own!.style.flex).toBe("1 1 100%");
  expect(within(screen.getByTestId("task-view-box")).getByRole("button", { name: "Stop" })).toBeTruthy();
 });
 it("Close with unpublished work: Code's confirm carries the discard choice, a change asks Code again with the values, and the yes goes with the last digest and the same values", async () => {
  const first = "a".repeat(32), second = "b".repeat(32);
  const discard = { kind: "choice", id: "discard", label: "Unpublished work in this task's workspace", required: true, options: [{ value: "discard", label: "Discard it and close" }] };
  let call = 0;
  const fake = draw(view("mock-08-working", { secondary: [{ id: "task.close", label: "Close", allowed: true }] }), request => {
   if (request.method !== "POST") return { status: 200, body: {} };
   call += 1;
   if (call === 1) return { status: 200, body: { pending: { kind: "confirm", words: "This task has work that was never published.", digest: first, title: "Close with unpublished work", fields: [discard] } } };
   if (call === 2) return { status: 200, body: { pending: { kind: "confirm", words: "The unpublished work will be discarded.", digest: second, fields: [discard] } } };
   return { status: 200, body: { done: true } };
  });
  fireEvent.click(within(box()).getByRole("button", { name: "Close" }));
  const confirm = await screen.findByTestId("task-view-confirm-box");
  expect(within(confirm).getByText("Close with unpublished work")).toBeTruthy();
  // The field's own label heads the tick (the tick itself says "Discard it and close").
  expect(within(confirm).getByText("Unpublished work in this task's workspace")).toBeTruthy();
  // The press is not made while the choice the confirm asks for has no answer: the page says so beside the button.
  fireEvent.click(within(confirm).getByTestId("task-view-confirm"));
  expect((await within(confirm).findByRole("alert")).textContent).toMatch("Answer first: Discard it and close");
  expect(posts(fake)).toHaveLength(1);
  fireEvent.click(within(confirm).getByRole("checkbox"));
  await waitFor(() => { expect(posts(fake)).toHaveLength(2); });
  expect(posts(fake)[1]!.body).toMatchObject({ values: { discard: "discard" } });
  expect(posts(fake)[1]!.body).not.toHaveProperty("confirmed");
  await waitFor(() => { expect(screen.getByText("The unpublished work will be discarded.")).toBeTruthy(); });
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(posts(fake)).toHaveLength(3); });
  expect(posts(fake)[2]!.body).toMatchObject({ confirmed: true, confirmDigest: second, values: { discard: "discard" } });
 });
});

describe("one generic form for every kind of field (J13)", () => {
 const FINDINGS = { kind: "per-item", id: "findings", label: "Each problem the review found", items: [{ id: "f1", text: "The export ignores the time zone." }, { id: "f2", text: "No test for an empty table." }], choices: [{ value: "fix", label: "Fix" }, { value: "accept", label: "Accept" }], noteRequiredFor: "accept", noteMax: 400 };
 it("reads a spec tolerantly: a field it cannot draw is left out, a choice with one option is a tick, pick-many starts with its selected options", () => {
  const fields = formFieldsOf({ id: "x", fields: [FINDINGS, { kind: "future-kind", id: "z", label: "Z" }, { kind: "choice", id: "one", label: "I saw it", required: true, options: [{ value: "2", label: "I saw 2 findings" }] }, { kind: "pick-many", id: "checks", label: "Optional checks", min: 0, max: 2, options: [{ value: "a", label: "A", selected: true }, { value: "b", label: "B" }] }, { id: "no-kind" }] });
  expect(fields.map(field => field.kind)).toEqual(["per-item", "tick", "pick-many"]);
  expect(initialAnswers(fields)).toEqual({ checks: ["a"] });
  expect(checkForm(fields, initialAnswers(fields))).toEqual({ missing: "Answer first: The export ignores the time zone." });
 });
 it("Fix or Accept for each finding: Accept asks for a note, and the press sends each choice and its note", async () => {
  const fake = draw(view("mock-08-working", { status: "needs_you", move: { who: "you" }, action: { id: "findings.resolve", label: "Resolve the findings", allowed: true, fields: [FINDINGS] }, secondary: [] }));
  fireEvent.click(within(box()).getByRole("button", { name: "Resolve the findings" }));
  const form = screen.getByTestId("task-view-form");
  const radios = within(form).getAllByRole("radio");
  fireEvent.click(radios[0]!);
  fireEvent.click(radios[3]!);
  fireEvent.click(within(box()).getByRole("button", { name: "Resolve the findings" }));
  expect((await screen.findByRole("alert")).textContent).toMatch("Say why: No test for an empty table.");
  expect(posts(fake)).toHaveLength(0);
  fireEvent.change(within(form).getByRole("textbox"), { target: { value: "Covered by the integration test." } });
  fireEvent.click(within(box()).getByRole("button", { name: "Resolve the findings" }));
  await waitFor(() => { expect(posts(fake)).toHaveLength(1); });
  expect(posts(fake)[0]!.body).toMatchObject({ values: { f1: "fix", f2: "accept", "f2#note": "Covered by the integration test." } });
 });
 it("a list to tick from (the optional checks of a retry) starts with the options Code selected and sends the ticked values as a list", async () => {
  const fields = [{ kind: "pick-many", id: "checks", label: "Optional checks to run", min: 0, max: 3, options: [{ value: "lint", label: "Lint", selected: true }, { value: "types", label: "Type check", selected: true }, { value: "e2e", label: "End to end" }] }];
  const fake = draw(view("mock-09-stopped", { stop: { ...(VIEWS["mock-09-stopped"]!["stop"] as object), action: { id: "step.retry", label: "Choose checks and retry", allowed: true, fields } } }));
  fireEvent.click(within(box()).getByRole("button", { name: "Choose checks and retry" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "End to end" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Lint" }));
  fireEvent.click(within(box()).getByRole("button", { name: "Choose checks and retry" }));
  await waitFor(() => { expect(posts(fake)).toHaveLength(1); });
  expect(posts(fake)[0]!.body).toMatchObject({ values: { checks: ["types", "e2e"] } });
 });
 it("an action with no form is one plain button: the page does not guess a field from the action's id", async () => {
  const fake = draw(view("mock-08-working", { status: "needs_you", move: { who: "you" }, action: { id: "plan.reject", label: "Reject", allowed: true }, secondary: [] }));
  fireEvent.click(within(box()).getByRole("button", { name: "Reject" }));
  await waitFor(() => { expect(posts(fake)).toHaveLength(1); });
  expect(posts(fake)[0]!.body).not.toHaveProperty("values");
 });
});

describe("the plan card's Also approving (J17)", () => {
 const groups = [
  { kind: "sign_up_setup", title: "Sign-up setup for the signed-in checks", lines: ["Admin: npm run seed:admin", "Member: sign up through the form"], after: "Approving the plan approves these commands." },
  { kind: "fakes", title: "Fake services drafted from their docs", lines: ["Payments: 3 operations, from docs.example.com/api"] },
 ];
 it("draws what the approval covers beside the plan, one compact group each, and nothing when Code sends none", () => {
  const shown = view("plan-approval-card");
  shown.card!.alsoApproving = groups as never;
  draw(shown);
  const also = screen.getByTestId("plan-card-also-approving");
  expect(within(also).getByText("Also approving")).toBeTruthy();
  expect(within(also).getAllByTestId("plan-card-also-group").map(group => group.getAttribute("data-kind"))).toEqual(["sign_up_setup", "fakes"]);
  expect(within(also).getByText("Admin: npm run seed:admin")).toBeTruthy();
  expect(within(also).getByText("Approving the plan approves these commands.")).toBeTruthy();
  cleanup();
  draw(view("plan-approval-card"));
  expect(screen.queryByTestId("plan-card-also-approving")).toBeNull();
 });
 it("draws every line of a group (up to Code's eight): approving approves them, so none hides behind \"and N more\"", () => {
  const shown = view("plan-approval-card"), lines = Array.from({ length: 8 }, (_, index) => `Command ${String(index + 1)}`);
  shown.card!.alsoApproving = [{ kind: "sign_up_setup", title: "Sign-up setup", lines }] as never;
  draw(shown);
  const also = screen.getByTestId("plan-card-also-approving");
  expect(within(also).getAllByRole("listitem").map(item => item.textContent)).toEqual(lines);
  expect(also.textContent).not.toMatch(/more in the full plan/u);
 });
 it("reads the groups tolerantly: a group with no title or no lines is left out", () => {
  expect(alsoApprovingOf({ alsoApproving: [{ title: "", lines: ["a"] }, { title: "T", lines: [] }, 3, { title: "Ok", lines: ["x", 4] }] } as never)).toEqual([{ kind: "other", title: "Ok", lines: ["x"] }]);
 });
});

describe("the Today row draws the question's form (J1)", () => {
 const question = () => viewFixture("t4", { status: "needs_you", stage: "plan", title: "Rename the billing settings page", headline: "Rovara asks 2 questions.", move: { who: "you" }, wait: { code: "QUESTION" }, action: ANSWER, secondary: [{ id: "task.stop", label: "Stop", allowed: true }, { id: "task.close", label: "Close", allowed: true }] as never });
 function mount(reply: (request: { method: string; path: string; body?: unknown }) => Answer) {
  const f = fakeHost(async request => {
   const path = request.path.split("?")[0]!;
   if (path === "/v1/app/sessions") return { status: 200, body: { tasks: [rowFixture("t4aaaaaaaaaaaaaaaaaa", question())] } };
   if (path === "/v1/app/me") return { status: 200, body: meFixture() };
   if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
   return reply(request);
  }), query = createQueryClient();
  query.setQueryData(["nav"], navFixture());
  renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app"], children: h(Routes, {}, h(Route, { path: "/app", element: h(TodayScreen, {}) })) }) }) }));
  return f;
 }
 it("opens the questions under the row, answers them through the task's one action door, and lists Stop and Close beside it", async () => {
  expect(NOW).toBeGreaterThan(0);
  const f = mount(request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} }));
  const row = await screen.findByTestId("today-row");
  expect(within(row).queryByTestId("today-answers")).toBeNull();
  expect(within(row).getByRole("link", { name: "Stop" })).toBeTruthy();
  expect(within(row).getByRole("link", { name: "Close" })).toBeTruthy();
  fireEvent.click(within(row).getByTestId("today-action-form"));
  const form = await screen.findByTestId("today-row-form");
  fireEvent.click(within(form).getAllByRole("radio")[1]!);
  fireEvent.click(within(form).getAllByRole("radio")[3]!);
  fireEvent.click(within(form).getByRole("button", { name: "Answer" }));
  await waitFor(() => { expect(posts(f)).toHaveLength(1); });
  expect(posts(f)[0]!.path).toBe("/v1/app/sessions/ses_t4aaaaaaaaaaaaaaaaaa/actions/task.answer");
  expect(posts(f)[0]!.body).toMatchObject({ version: 3, values: { q1: "no", q2: "iso" } });
 });
});

describe("the onboarding table says where each project's setup is (J19)", () => {
 const status = (run: Record<string, unknown>) => ({ project: "api", viewer: { companyRole: "owner", projectAdmin: false, canSkip: true }, progress: { done: 2, total: 8, percent: 25, nextRequired: "setupRun" }, repos: { state: "done", count: 1, items: [{ name: "api", fullName: "acme/api", defaultBranch: "main" }] },
  setupRun: run, evalConfirm: { state: "needs_you", report: "none", blockedBy: "setupRun" }, aiAndSpend: { state: "done", source: "default", companyModelSaved: false, modelBudgetUsd: null }, slackChannel: { state: "optional", channels: [] }, linear: { state: "optional", team: null }, invites: { state: "optional" }, firstTask: { state: "needs_you", hasTask: false, canStart: false } });
 const says = async (answer: { status: number; body: unknown }, words: string) => {
  const f = fakeHost(async request => (request.path === "/v1/app/projects/api/setup-status" ? answer : { status: 200, body: {} })), client = createQueryClient();
  renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client, children: h(MemoryRouter, null, h(BulkProgressTable, { rows: [{ repository: "acme/api", outcome: "created", project: "api" }], busy: false, onRetry: () => undefined, onPickAgain: () => undefined, onSetUp: () => undefined })) }) }));
  await waitFor(() => { expect(screen.getByTestId("bulk-setup-state").textContent).toBe(words); });
  expect(document.body.textContent).not.toMatch("Waiting for setup");
  expect(document.body.textContent).not.toMatch("Setup hasn't started");
  cleanup();
 };
 const run = (over: Record<string, unknown>) => status({ approval: "none", startedAt: "2026-12-13T10:00:00.000Z", elapsedMs: 1000, commandsRun: 0, commandsFound: { setup: 0, tests: 0 }, ...over });
 it("says the run is going, ready or failed from the project's own setup status, and never says it waits for setup", async () => {
  await says({ status: 200, body: run({ state: "running", status: "running" }) }, "Getting ready now");
  await says({ status: 200, body: run({ state: "done", status: "ready", testOutcome: "passed" }) }, "Ready");
  await says({ status: 200, body: run({ state: "failed", status: "failed", testOutcome: "failed", failure: "A test command failed." }) }, "Setup needs a look");
  await says({ status: 404, body: { error: { code: "NOT_FOUND", message: "no" } } }, "Rovara sets this project up by itself");
 });
});

describe("one status vocabulary and one step table, read from Code's contracts (J14)", () => {
 it("the pill, the stage row and Today say Code's words, and a finished task ticks only the steps it reached", () => {
  expect(STAGES.map(entry => entry.label)).toEqual(["Plan", "Build", "Proof", "Pull request"]);
  expect(STAGES.map(entry => entry.label)).toEqual((["plan", "build", "proof", "pull_request"] as const).map(stage => STAGE_LABEL[stage]));
  for (const status of ["queued", "working", "needs_you", "waiting", "stopped"] as const) expect(statusLine({ status, move: { who: "rovara" } })).toBe(STATUS_LABEL[status]);
  expect(statusLine({ status: "done", outcome: "merged", move: { who: "rovara" } })).toBe(statusWordOf({ status: "done", outcome: "merged" }));
  expect(stageMarks({ stage: "done", status: "done" })).toEqual(["done", "done", "done", "done"]);
  expect(stageMarks({ stage: "done", status: "done", reached: "plan" } as never)).toEqual(["done", "next", "next", "next"]);
  expect(stageMarks({ stage: "done", status: "done", reached: "pull_request" } as never)).toEqual(["done", "done", "done", "done"]);
 });
 it("prints the plan check's own verdict, never a count of its own, above the lines it was counted from", () => {
  const shown = view("plan-approval-card");
  (shown.card as unknown as { planCheck: unknown }).planCheck = { lines: [{ text: "Requirement 3 has no check.", blocking: false }], verdict: "No blocking problems, 1 note." };
  draw(shown);
  expect(screen.getByTestId("plan-card-banner").textContent).toBe("Plan check: No blocking problems, 1 note.");
 });
 it("failed checks on an open pull request (Code's CHECKS_FAILING gate) offer Close and the message box that asks for the fix", () => {
  draw(view("ready-to-merge", { status: "needs_you", wait: { code: "CHECKS_FAILING" }, headline: "The pull request's checks are failing. Write what to fix below.", action: { id: "task.close", label: "Close the task", allowed: true, confirm: "Close this task?" }, secondary: [], canMessage: true }));
  expect(screen.getByRole("button", { name: "Close the task" })).toBeTruthy();
  expect(screen.getByTestId("task-view-message")).toBeTruthy();
 });
});

describe("the proof's caveats and the merge tick, from Code's own words (integration check, issue 1)", () => {
 it("draws a requirement's notes beside its verdict, one small line each, and none when Code sends none", () => {
  const shown = view("mock-06-ready-to-merge");
  const requirements = shown.proof.requirements.map((item, index) => (index === 0 ? { ...item, notes: ["the page check couldn't run: the app did not start", "a fake answered for the payments service"] } : item));
  draw({ ...shown, proof: { ...shown.proof, requirements } });
  fireEvent.click(screen.getByRole("tab", { name: "Proof" }));
  expect(screen.getAllByTestId("proof-requirement-note").map(note => note.textContent)).toEqual(["the page check couldn't run: the app did not start", "a fake answered for the payments service"]);
  cleanup();
  draw(shown);
  fireEvent.click(screen.getByRole("tab", { name: "Proof" }));
  expect(screen.queryByTestId("proof-requirement-note")).toBeNull();
 });
 it("the not-proven tick is Code's own tick: its label and its value (the sum Code counted) go with the merge press", async () => {
  const merge = { id: "task.merge", label: "Merge pull request #8", allowed: true };
  const fake = draw(view("mock-06-ready-to-merge", { action: merge, mergeApproval: { couldNotCheck: 0, notProvenCount: 2, failed: 0, fields: [{ id: "accept_unchecked", kind: "tick", label: "I accept that these 2 requirements are not proven", required: true, value: "2" }] } }));
  fireEvent.click(within(box()).getByRole("button", { name: "Merge pull request #8" }));
  expect((await screen.findByRole("alert")).textContent).toMatch("Answer first: I accept that these 2 requirements are not proven");
  expect(posts(fake)).toHaveLength(0);
  fireEvent.click(screen.getByRole("checkbox", { name: /these 2 requirements are not proven/u }));
  // The red "Answer first" line goes as soon as the tick is set, before the button is pressed again (beta 12-13: it stayed under the button).
  await waitFor(() => { expect(screen.queryByRole("alert")).toBeNull(); });
  fireEvent.click(within(box()).getByRole("button", { name: "Merge pull request #8" }));
  await waitFor(() => { expect(posts(fake).length).toBeGreaterThan(0); });
  expect(JSON.stringify(posts(fake).at(-1)!.body)).toMatch(/"accept_unchecked":"2"/u);
 });
});

describe("the fake approval pieces (integration check, issue 3)", () => {
 const fixture = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, unknown> };
 it("Today lists the fakes waiting for a person with the page's own decision card, and lists nothing when none wait", async () => {
  const f = fakeHost(async request => {
   const path = request.path.split("?")[0]!;
   if (path === "/v1/app/sessions") return { status: 200, body: { tasks: [] } };
   if (path === "/v1/app/me") return { status: 200, body: meFixture() };
   if (path === "/v1/app/decisions") return { status: 200, body: fixture.views["approve_fixture_set"] };
   return { status: 200, body: { notices: [], next: "settled" } };
  }), query = createQueryClient();
  query.setQueryData(["nav"], navFixture({ me: { developerId: FIXTURE_DEVELOPER, name: "Priya", orgRole: "admin" } }));
  renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app"], children: h(Routes, {}, h(Route, { path: "/app", element: h(TodayScreen, {}) })) }) }) }));
  const section = await screen.findByTestId("today-fakes");
  expect(within(section).getByText("Fakes waiting for you")).toBeTruthy();
  expect(within(section).getByRole("button", { name: /Approve/u })).toBeTruthy();
 });
 it("Today shows a fake to a project's administrator who is not a company admin (Code's nav marks them a maintainer), and asks nobody else", async () => {
  const f = fakeHost(async request => {
   const path = request.path.split("?")[0]!;
   if (path === "/v1/app/sessions") return { status: 200, body: { tasks: [] } };
   if (path === "/v1/app/me") return { status: 200, body: meFixture() };
   if (path === "/v1/app/decisions") return { status: 200, body: fixture.views["approve_fixture_set"] };
   return { status: 200, body: { notices: [], next: "settled" } };
  }), query = createQueryClient();
  query.setQueryData(["nav"], navFixture({ me: { developerId: FIXTURE_DEVELOPER, name: "Sam", orgRole: "member" }, projects: [{ name: "payments", agents: [], myRole: "maintainer" }] }));
  renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app"], children: h(Routes, {}, h(Route, { path: "/app", element: h(TodayScreen, {}) })) }) }) }));
  expect(within(await screen.findByTestId("today-fakes")).getByRole("button", { name: /Approve/u })).toBeTruthy();
 });
 it("the Environment tab names the services Rovara saw and saves the documentation address of one, through the one generic form", async () => {
  let saved: unknown;
  const f = fakeHost(async request => {
   if (request.path === "/v1/app/projects/payments/fake-docs") {
    if (request.method === "PUT") { saved = request.body;return { status: 200, body: { canEdit: true, services: [{ host: "api.stripe.example", name: "Stripe" }], docs: [{ host: "api.stripe.example", url: "https://docs.stripe.example/api", at: "2026-12-13T10:00:00.000Z" }] } }; }
    return { status: 200, body: { canEdit: true, services: [{ host: "api.stripe.example", name: "Stripe" }], docs: [] } };
   }
   return { status: 200, body: {} };
  }), query = createQueryClient();
  renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, null, h(FakeDocs, { project: "payments" })) }) }));
  expect((await screen.findByTestId("fake-docs-services")).textContent).toMatch("Stripe");
  fireEvent.click(screen.getByTestId("fake-docs-save"));
  expect((await screen.findByRole("alert")).textContent).toMatch("Answer first");
  fireEvent.change(screen.getByRole("textbox", { name: /API host/u }), { target: { value: "api.stripe.example" } });
  fireEvent.change(screen.getByRole("textbox", { name: /documentation/u }), { target: { value: "https://docs.stripe.example/api" } });
  fireEvent.click(screen.getByTestId("fake-docs-save"));
  await waitFor(() => { expect(saved).toEqual({ host: "api.stripe.example", url: "https://docs.stripe.example/api" }); });
  expect((await screen.findByTestId("fake-docs-named")).textContent).toMatch("docs.stripe.example/api");
 });
});
