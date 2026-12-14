// @vitest-environment jsdom
// ONE-PLAN 1210 mocks, review fixes and the owner's overrides (12-11): the Stopped pill with its reason, the message box that opens only on "Ask for changes", "What Rovara tried", "Release the hold" (a reason and a tick, then Code's danger confirm), the recorded
// "Approved anyway" and "Hold released" lines, and a refusal that carries Code's own `said`.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { apiError } from "../../packages/ui/src/api/errors.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { statusLine } from "../../packages/ui/src/screens/task-view/words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const view = (name: string, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS[name], ...over });if (read === undefined) throw new Error(name + " does not read");return read; };
function draw(shown: OneTaskView, answers: Array<{ status: number; body: unknown }> = []) {
 const queue = [...answers], fake = fakeHost(async request => (request.method === "POST" && queue.length > 0 ? queue.shift()! : { status: 200, body: {} })), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-11T20:00:00.000Z") } as never)))));
 return fake;
}
const actionPosts = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && request.path.includes("/actions/"));

describe("review fixes", () => {
 it("the Stopped pill and the stage row carry the stop's short reason, and What Rovara tried is a bulleted list", () => {
  expect(statusLine({ status: "stopped", move: { who: "you" }, stop: { short: "a check still fails" } })).toBe("Stopped · a check still fails");
  expect(statusLine({ status: "stopped", move: { who: "role", role: "an admin" } })).toBe("Stopped · waiting on an admin");
  draw(view("mock-09-stopped"));
  expect(screen.getByTestId("task-view-status").textContent).toBe("Stopped · a check still fails");
  expect(screen.getByTestId("task-view-stage-why").textContent).toMatch("a check still fails");
  const tried = screen.getByTestId("task-view-tried");
  expect(within(tried).getByText("What Rovara tried")).toBeTruthy();
  expect(within(tried).getAllByRole("listitem").map(item => item.textContent)).toHaveLength(3);
 });
 it("the message box is not on a pull request that is ready to merge until Ask for changes is pressed, then it opens under the card", async () => {
  draw(view("mock-06-ready-to-merge"));
  expect(screen.queryByTestId("task-view-message")).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Ask for changes" }));
  expect(await screen.findByTestId("task-view-message")).toBeTruthy();
 });
 it("Ask for changes on a plan card opens the reason form of the action, never the message box", () => {
  draw(view("mock-01-plan-approval"));
  expect(screen.queryByRole("textbox")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Ask for changes" }));
  expect(screen.queryByTestId("task-view-message")).toBeNull();
  expect(screen.getByTestId("plan-card-field-changes-reason")).toBeTruthy();
 });
 it("a Working task with nothing to decide keeps its message box", () => {
  draw(view("mock-08-working"));
  expect(screen.getByTestId("task-view-message")).toBeTruthy();
 });
});

const HOLD_INPUTS = [
 { kind: "text", id: "override_reason", label: "Why go past this? (at least 10 characters; your name and this reason go on the record)", required: true, min: 10, max: 400, multiline: true },
 { kind: "choice", id: "findings_seen", label: "I saw 2 findings that hold this build", required: true, checkbox: true, heading: "Rovara found:", lines: ["src/dev-login.ts: sets a switch that skips sign-in", "src/auth/session-helper.ts: is named like a test sign-in helper"], options: [{ value: "2", label: "I saw 2 findings that hold this build" }] },
];
const HOLD = { id: "hold.release", label: "Release the hold", allowed: true, fields: HOLD_INPUTS };
const HELD = { who: "you" as const };
const heldView = (over: Record<string, unknown> = {}) => view("mock-09-stopped", { stop: { ...(VIEWS["mock-09-stopped"]!["stop"] as object), action: { id: "work.send-back", label: "Send back with instructions", allowed: true } }, secondary: [HOLD], move: HELD, ...over });

describe("Release the hold", () => {
 it("sits beside Send back, asks for a reason and the tick, then shows Code's danger confirm and sends both", async () => {
  const confirm = { status: 200, body: { pending: { kind: "confirm", words: "Release the hold", digest: "a".repeat(32), lines: { title: "Release the hold", lines: ["Rovara held this build because of a way to skip sign-in.", "- src/dev-login.ts: sets a switch that skips sign-in"], button: "Release the hold", danger: true } } } };
  const fake = draw(heldView(), [confirm, { status: 200, body: { done: true } }]);
  expect(screen.getByRole("button", { name: "Send back with instructions" })).toBeTruthy();
  fireEvent.click(screen.getByTestId("hold-release-open"));
  const form = screen.getByTestId("task-view-override-form");
  expect(within(form).getByText("Rovara found:")).toBeTruthy();
  expect(within(form).getByText(/src\/dev-login\.ts/u)).toBeTruthy();
  fireEvent.click(within(form).getByRole("button", { name: "Release the hold" }));
  expect((await within(form).findByRole("alert")).textContent).toMatch("Answer first");
  expect(actionPosts(fake)).toHaveLength(0);
  fireEvent.change(within(form).getByRole("textbox"), { target: { value: "too short" } });
  fireEvent.click(within(form).getByRole("checkbox"));
  fireEvent.click(within(form).getByRole("button", { name: "Release the hold" }));
  expect((await within(form).findByRole("alert")).textContent).toMatch("at least 10 characters");
  fireEvent.change(within(form).getByRole("textbox"), { target: { value: "The flag is the existing staging switch, reviewed by security." } });
  fireEvent.click(within(form).getByRole("button", { name: "Release the hold" }));
  const box = await screen.findByTestId("task-view-confirm-box");
  expect(box.getAttribute("data-danger")).toBe("");
  expect(within(box).getByText("sets a switch that skips sign-in", { exact: false })).toBeTruthy();
  await waitFor(() => { expect(actionPosts(fake)).toHaveLength(1); });
  expect(actionPosts(fake)[0]!.path).toMatch(/\/actions\/hold\.release$/u);
  expect(JSON.stringify(actionPosts(fake)[0]!.body)).toMatch(/"override_reason":"The flag is the existing staging switch, reviewed by security\."/u);
  expect(JSON.stringify(actionPosts(fake)[0]!.body)).toMatch(/"findings_seen":"2"/u);
  fireEvent.click(within(box).getByTestId("task-view-confirm"));
  await waitFor(() => { expect(actionPosts(fake)).toHaveLength(2); });
  expect(actionPosts(fake)[1]!.body).toMatchObject({ confirmed: true, confirmDigest: "a".repeat(32), values: { findings_seen: "2" } });
 });
 it("a hold that is not allowed for this reader is a locked button with Code's reason", () => {
  draw(heldView({ secondary: [{ ...HOLD, allowed: false, whyNot: "Only the person who asked, a project maintainer or a company admin can release this hold." }] }));
  expect(screen.queryByTestId("hold-release-open")).toBeNull();
  expect(screen.getByRole("button", { name: /Release the hold/u }).getAttribute("aria-disabled") ?? screen.getByRole("button", { name: /Release the hold/u }).hasAttribute("disabled")).toBeTruthy();
 });
 it("an action that came with no form is a plain button: the page invents no field for it (Code decides what a move needs)", () => {
  draw(heldView({ secondary: [{ id: "hold.release", label: "Release the hold", allowed: true }] }));
  expect(screen.queryByTestId("hold-release-open")).toBeNull();
  expect(screen.getByRole("button", { name: "Release the hold" })).toBeTruthy();
 });
});

describe("the recorded override lines and Code's own refusal words", () => {
 it("shows 'Approved anyway by ...' and 'Hold released by ...' from view.overrides, oldest first", () => {
  draw(view("mock-06-ready-to-merge", { overrides: [
   { kind: "plan_check", by: "Dana", at: "2026-12-11T18:00:00.000Z", reason: "The missing check is covered by the billing suite." },
   { kind: "login_bypass", by: "Sam", at: "2026-12-11T19:00:00.000Z", reason: "The flag is the staging switch." },
  ] }));
  expect(screen.getAllByTestId("task-view-override-line").map(line => line.textContent)).toEqual(["Approved anyway by Dana: The missing check is covered by the billing suite.", "Hold released by Sam: The flag is the staging switch."]);
 });
 it("shows Code's K4 record lines for an accepted finding and an accepted security finding, in Code's words", () => {
  draw(view("mock-06-ready-to-merge", { overrides: [
   { kind: "finding_accept", by: "Dana", at: "2026-12-13T18:00:00.000Z", reason: "Tracked in LIN-482." },
   { kind: "security_finding_accept", by: "Sam", at: "2026-12-13T19:00:00.000Z", reason: "Behind the company gate." },
  ] }));
  expect(screen.getAllByTestId("task-view-override-line").map(line => [line.getAttribute("data-kind"), line.textContent])).toEqual([["finding_accept", "Finding accepted by Dana: Tracked in LIN-482."], ["security_finding_accept", "Security finding accepted by Sam: Behind the company gate."]]);
 });
 it("the old fallbacks are gone: an approval reason or overrideLines that looks like an override line is not shown", () => {
  draw(view("mock-06-ready-to-merge", { approvedBy: { by: { id: "u1", name: "Dana" }, reason: "Approved anyway by Dana: x reason here." }, overrideLines: ["Hold released by Dana: another reason."] }));
  expect(screen.queryByTestId("task-view-override-line")).toBeNull();
 });
 it("an override that does not read is left out, the rest are shown", () => {
  draw(view("mock-06-ready-to-merge", { overrides: [{ kind: "something_else", by: "Dana", at: "x", reason: "no" }, { kind: "plan_check", by: "Dana", at: "2026-12-11T18:00:00.000Z", reason: "Covered elsewhere in the suite." }] }));
  expect(screen.getAllByTestId("task-view-override-line").map(line => line.textContent)).toEqual(["Approved anyway by Dana: Covered elsewhere in the suite."]);
 });
 it("a refusal's `said` is the sentence shown, and the plain message is the fallback", () => {
  const body = (extra: object) => ({ error: { code: "TOO_MANY_REQUESTS", message: "the admins were reminded less than an hour ago", ...extra } });
  expect(apiError(429, body({ said: "The admins were reminded less than an hour ago. You can remind them again at 14:05 UTC." }), "https://cell.example").message).toBe("The admins were reminded less than an hour ago. You can remind them again at 14:05 UTC.");
  expect(apiError(429, body({}), "https://cell.example").message).toBe("the admins were reminded less than an hour ago");
 });
});

describe("Approve anyway", () => {
 it("is offered beside Ask for changes while the plan check locks Approve; its reason and tick open on press, then Code's danger confirm lists the problems", async () => {
  const confirm = { status: 200, body: { pending: { kind: "confirm", words: "Approve anyway", digest: "b".repeat(32), lines: { title: "Approve anyway", lines: ["The plan check found problems that would stop the build.", "- Requirement 3 is a permission rule and has no check."], button: "Approve anyway", danger: true },
   // Code repeats the move's whole form with its confirm: the two inputs the person already answered must not be asked a second time (beta 12-13: a second stacked form, and the press never confirmed).
   fields: [{ kind: "text", id: "override_reason", label: "Why go past this?", required: true, multiline: true }, { kind: "choice", id: "problems_seen", label: "Problems the plan check found", required: true, checkbox: true, options: [{ value: "2", label: "I saw 2 problems" }] }] } } };
  const fake = draw(view("mock-02b-approve-anyway"), [confirm, { status: 200, body: { done: true } }]);
  const column = screen.getByTestId("task-view-decision");
  // No Approve at all; Ask for changes is the primary button; the override's own fields are not drawn until Approve anyway is pressed.
  expect(within(column).queryByRole("button", { name: /^Approve and build$/u })).toBeNull();
  expect(within(column).getByRole("button", { name: "Ask for changes" })).toBeTruthy();
  expect(screen.queryByTestId("plan-card-field-override_reason")).toBeNull();
  fireEvent.click(within(column).getByTestId("plan-card-approve-anyway-open"));
  const reason = within(screen.getByTestId("plan-card-field-override_reason")).getByRole("textbox");
  expect(reason.getAttribute("maxlength")).toBe("400");
  fireEvent.click(within(column).getByRole("button", { name: "Approve anyway" }));
  expect((await within(column).findByRole("alert")).textContent).toMatch("Answer first");
  expect(actionPosts(fake)).toHaveLength(0);
  fireEvent.change(reason, { target: { value: "too short" } });
  fireEvent.click(within(screen.getByTestId("plan-card-field-problems_seen")).getByRole("checkbox"));
  fireEvent.click(within(column).getByRole("button", { name: "Approve anyway" }));
  expect((await within(column).findByRole("alert")).textContent).toMatch("at least 10 characters");
  fireEvent.change(reason, { target: { value: "The billing edit is a known follow-up Dana approved in the thread." } });
  fireEvent.click(within(column).getByRole("button", { name: "Approve anyway" }));
  const box = await screen.findByTestId("task-view-confirm-box");
  expect(box.getAttribute("data-danger")).toBe("");
  expect(within(box).getByText("Requirement 3 is a permission rule and has no check.")).toBeTruthy();
  expect(within(box).queryByTestId("task-view-confirm-form")).toBeNull();
  expect(screen.getAllByRole("textbox")).toHaveLength(1);
  await waitFor(() => { expect(actionPosts(fake)).toHaveLength(1); });
  expect(actionPosts(fake)[0]!.path).toMatch(/\/actions\/plan\.approve-anyway$/u);
  expect(actionPosts(fake)[0]!.body).toMatchObject({ values: { override_reason: "The billing edit is a known follow-up Dana approved in the thread.", problems_seen: "2" } });
  fireEvent.click(within(box).getByTestId("task-view-confirm"));
  await waitFor(() => { expect(actionPosts(fake)).toHaveLength(2); });
  expect(actionPosts(fake)[1]!.body).toMatchObject({ confirmed: true, confirmDigest: "b".repeat(32), values: { override_reason: "The billing edit is a known follow-up Dana approved in the thread.", problems_seen: "2" } });
 });
 it("an ordinary approval never draws or sends the override's two inputs", async () => {
  const card = VIEWS["mock-01-plan-approval"]!["card"] as { approval?: object };
  const fields = [{ id: "override_reason", kind: "text", label: "Why go past this?", required: true }, { id: "problems_seen", kind: "tick", label: "I saw 1 problem", required: true, value: "1" }];
  draw(view("mock-01-plan-approval", { card: { ...card, approval: { ...(card.approval ?? { state: "needs_you" }), fields } } }));
  expect(screen.queryByTestId("plan-card-field-override_reason")).toBeNull();
  expect(screen.queryByTestId("plan-card-field-problems_seen")).toBeNull();
 });
});
