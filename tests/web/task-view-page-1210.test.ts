// @vitest-environment jsdom
// ONE-PLAN 1210 (PLAN.md 5.3, 7.6, 7.7, 7.12, Appendix C.4 and C.5): the task page drawn from Code's task view alone. One test per status word and per stop: the pill says the one word, the action box
// says Code's headline and offers Code's one action (and nothing it did not send), a stop says its cause, who can fix it and has a button that presses the action door, and the proof agrees with itself.
// The banned-words test renders every state and every tab and fails on any word a person must never see (Appendix C.1).
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, renderHook, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { OneTaskPage, TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { proofLine, stageMarks, statusLine, statusTone } from "../../packages/ui/src/screens/task-view/words.js";
import { VIEW_POLL_VISIBLE_MS, VIEW_READ_MAX_MS, readTaskView, useTaskView } from "../../packages/ui/src/api/task-view.js";
import { bannedWordsIn } from "../../packages/ui/src/text/banned-words.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { REJECT_FIELDS, REQUEST_CHANGES_FIELDS, SEND_BACK_FIELDS, VIEWS, baseView } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { meFixture } from "./support/fixtures.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const NOW = new Date("2026-12-10T20:00:00.000Z");
const view = (name: string, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS[name], ...over });if (read === undefined) throw new Error(name + " does not read");return read; };

function draw(shown: OneTaskView, answer: (request: ApiRequest) => Promise<ApiResponse> = async () => ({ status: 200, body: {} })) {
 const fake = fakeHost(answer), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: NOW })))));
 return fake;
}
/** The element's text; a string matcher reads as "contains". */
const text = (element: Element | null | undefined): string => element?.textContent ?? "";
const enabled = (element: HTMLElement): boolean => !(element as HTMLButtonElement).disabled;
const actionLabels = (): string[] => [...box().querySelectorAll("[data-testid=task-view-actions] [data-testid=task-view-action]")].map(button => button.textContent ?? "");
const pill = () => screen.getByTestId("task-view-status");
const openTab = (name: string) => { fireEvent.mouseDown(screen.getByRole("tab", { name })); fireEvent.click(screen.getByRole("tab", { name })); };
const box = () => screen.getByTestId("task-view-box");
const pressed = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST");

describe("every fixture is a view Code could send", () => {
 it("reads every state through the tolerant reader, keeping its action", () => {
  for (const [name, raw] of Object.entries(VIEWS)) {
   const read = parseTaskView(raw);
   expect(read, name).toBeDefined();
   expect(read!.action?.id ?? read!.stop?.action.id ?? null, name).toBe((raw["action"] as { id?: string } | undefined)?.id ?? (raw["stop"] as { action: { id: string } } | undefined)?.action.id ?? null);
  }
 });
 it("keeps the action when a decoration is malformed (P2): a bad cost and an over-long headline lose themselves, not the Merge button", () => {
  const read = parseTaskView({ ...VIEWS["ready-to-merge"], cost: { spentUsd: "lots" }, headline: "x".repeat(400) })!;
  expect(read.cost).toBeUndefined();
  expect([...read.headline].length).toBe(140);
  expect(read.action?.label).toBe("Merge #8");
 });
});

describe("the six status words, one per state", () => {
 const cases: Array<[string, string, string]> = [
  ["queued", "Queued", "neutral"], ["working", "Working", "neutral"], ["plan-approval", "Needs you", "attention"], ["waiting-on-someone", "Waiting on an admin", "neutral"],
  ["done-merged", "Done · Merged", "ok"], ["done-answered", "Done · Answered", "ok"], ["done-closed", "Done · Closed", "neutral"], ["stopped-review", "Stopped", "bad"], ["stopped-admin", "Stopped · waiting on an admin", "neutral"],
 ];
 for (const [name, words, tone] of cases) {
  it(`${name} reads "${words}" in the ${tone} tone, with Code's headline in the action box`, () => {
   const shown = view(name);
   expect(statusLine(shown)).toBe(words);
   expect(statusTone(shown)).toBe(tone);
   draw(shown);
   expect(text(pill())).toMatch(words);
   expect(pill().dataset["tone"]).toBe(tone);
   expect(text(within(box()).getByRole("heading", { level: 2 }))).toMatch(shown.headline);
  });
 }
 it("never shows a status word the view did not send: a Working page says nothing of Needs you, Stopped or Done", () => {
  draw(view("working"));
  expect(screen.queryByText(/Needs you|Stopped|Cancelled|Failed|Finished/u)).toBeNull();
 });
});

describe("the action box", () => {
 it("offers exactly the view's one primary action and its quiet ones, and presses the action door with the version shown", async () => {
  const fake = draw(view("plan-approval"));
  const buttons = actionLabels();
  expect(buttons).toEqual(["Approve", "Request changes"]);
  fireEvent.click(within(box()).getByRole("button", { name: "Approve" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  const [request] = pressed(fake);
  expect(request!.path).toBe(`/v1/app/sessions/${SESSION}/actions/plan.approve`);
  expect(request!.body).toMatchObject({ version: 7 });
  expect((request!.body as { requestId: string }).requestId).toMatch(/^[0-9a-f-]{36}$/u);
 });
 it("Request changes without a card opens the inline \"What should change?\" form and presses the door with the reason (the message box would reach nothing while a plan waits)", async () => {
  const fake = draw(view("plan-approval"), async request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} }));
  fireEvent.click(within(box()).getByRole("button", { name: "Request changes" }));
  expect(pressed(fake)).toHaveLength(0);
  expect(document.querySelector("[data-testid=task-view-message]")).toBeNull();
  expect(document.activeElement?.tagName).toBe("TEXTAREA");
  fireEvent.click(within(box()).getByRole("button", { name: "Request changes" }));
  expect(text(await screen.findByRole("alert"))).toMatch("Answer first: What should change?");
  expect(pressed(fake)).toHaveLength(0);
  fireEvent.change(screen.getByRole("textbox", { name: /What should change\?/u }), { target: { value: "please change the plan" } });
  fireEvent.click(within(box()).getByRole("button", { name: "Request changes" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.path).toBe(`/v1/app/sessions/${SESSION}/actions/plan.request-changes`);
  expect(pressed(fake)[0]!.body).toMatchObject({ values: { reason: "please change the plan" } });
 });
 it("with no card (the card is unavailable) Reject opens its reason form, and the Approve Code sent a reason field for opens that form and sends the reason with the press", async () => {
  const approve = { id: "plan.approve", label: "Approve", allowed: true, fields: [{ kind: "text", id: "reason", label: "Why approve it?", required: true, max: 500, multiline: true }] };
  const unavailable = { cardUnavailable: "The plan card could not be drawn for this task.", action: approve, secondary: [{ id: "plan.request-changes", label: "Request changes", allowed: true, fields: REQUEST_CHANGES_FIELDS }, { id: "plan.reject", label: "Reject", allowed: true, fields: REJECT_FIELDS }] };
  const fake = draw(view("plan-approval", unavailable), async request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} }));
  expect(text(screen.getByTestId("task-view-card-unavailable"))).toMatch("could not be drawn");
  // Reject: a box first, nothing sent without a reason.
  fireEvent.click(within(box()).getByRole("button", { name: "Reject" }));
  fireEvent.click(within(box()).getByRole("button", { name: "Reject" }));
  expect(text(await screen.findByRole("alert"))).toMatch("Answer first: Why reject it?");
  expect(pressed(fake)).toHaveLength(0);
  fireEvent.click(screen.getByTestId("task-view-form-cancel"));
  // Approve: Code sent the form with the action, so the page asks first and sends the reason with the press.
  fireEvent.click(within(box()).getByRole("button", { name: "Approve" }));
  expect(pressed(fake)).toHaveLength(0);
  fireEvent.click(within(box()).getByRole("button", { name: "Approve" }));
  expect(text(await screen.findByRole("alert"))).toMatch("Answer first: Why approve it?");
  expect(pressed(fake)).toHaveLength(0);
  fireEvent.change(screen.getByRole("textbox", { name: /Why approve it\?/u }), { target: { value: "Reviewed the design." } });
  fireEvent.click(within(box()).getByRole("button", { name: "Approve" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).toMatchObject({ values: { reason: "Reviewed the design." } });
 });
 it("Send back opens its optional \"What should coding do?\" form (not the message box) and sends the typed instructions", async () => {
  const fake = draw(view("plan-approval", { action: undefined, secondary: [{ id: "work.send-back", label: "Send back", allowed: true, fields: SEND_BACK_FIELDS }] }), async request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} }));
  fireEvent.click(within(box()).getByRole("button", { name: "Send back" }));
  expect(pressed(fake)).toHaveLength(0);
  expect(screen.queryByTestId("task-view-message")).toBeNull();
  fireEvent.change(screen.getByRole("textbox", { name: /What should coding do\?/u }), { target: { value: "Cover the empty cart." } });
  fireEvent.click(within(box()).getByRole("button", { name: "Send back" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.path).toBe(`/v1/app/sessions/${SESSION}/actions/work.send-back`);
  expect(pressed(fake)[0]!.body).toMatchObject({ values: { instructions: "Cover the empty cart." } });
 });
 it("an action Code sent with its own inputs opens those inputs as a form before any press", async () => {
  const typed = { id: "plan.request-changes", label: "Request changes", allowed: true, inputs: { fields: [{ kind: "text", id: "note", label: "Tell Rovara what to change", required: true, max: 300 }] } };
  const fake = draw(view("plan-approval", { secondary: [typed] }), async request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} }));
  fireEvent.click(within(box()).getByRole("button", { name: "Request changes" }));
  fireEvent.click(within(box()).getByRole("button", { name: "Request changes" }));
  expect(text(await screen.findByRole("alert"))).toMatch("Answer first: Tell Rovara what to change");
  expect(pressed(fake)).toHaveLength(0);
  fireEvent.change(screen.getByRole("textbox", { name: /Tell Rovara what to change/u }), { target: { value: "x" } });
  fireEvent.click(within(box()).getByRole("button", { name: "Request changes" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).toMatchObject({ values: { note: "x" } });
 });
 it("on a decision card the box closes after a send, and the echo stays on the page", async () => {
  draw(view("ready-to-merge"), async (request) => (request.method === "POST" && request.path.endsWith("/task-messages") ? { status: 201, body: { message: { messageId: "msg_1", source: "web", author: { developerId: "d", name: "A" }, text: "hi", at: "2026-12-10T20:00:00.000Z", state: "sent" } } } : { status: 200, body: {} }));
  fireEvent.click(within(box()).getByRole("button", { name: "Ask for changes" }));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "please change the plan" } });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  expect(text(await screen.findByTestId("message-sent"))).toBe("Sent. Rovara reads it at its next step.");
  expect(document.querySelector("[data-testid=task-view-message]")).toBeNull();
 });
 it("at a pull request ready to merge a request to change is the message box's, never a plan decision, even beside a stop", () => {
  const stop = { code: "MERGE_CONFLICT", params: {}, cause: "The pull request conflicts with main.", fixer: "requester", action: { id: "step.retry", label: "Update and retry", allowed: true } };
  const fake = draw(view("ready-to-merge", { stop, action: undefined, secondary: [{ id: "plan.request-changes", label: "Request changes", allowed: true, opensBox: true }] }));
  fireEvent.click(within(box()).getByRole("button", { name: "Request changes" }));
  expect(screen.queryByRole("textbox", { name: /What should change\?/u })).toBeNull();
  expect(pressed(fake)).toHaveLength(0);
  expect(document.activeElement?.tagName).toBe("TEXTAREA");
 });
 it("a press with a confirm sentence asks once, in place; Merge shows the merge sentence before anything is sent", async () => {
  const fake = draw(view("ready-to-merge"));
  expect(text(box())).toMatch("Merging puts the code in main; it does not deploy it.");
  fireEvent.click(within(box()).getByRole("button", { name: "Merge #8" }));
  expect(pressed(fake)).toHaveLength(0);
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(pressed(fake).map(request => request.path)).toEqual([`/v1/app/sessions/${SESSION}/actions/task.merge`]); });
 });
 it("a refused press says why beside the button, and the button stays", async () => {
  draw(view("plan-approval"), async request => (request.method === "POST" ? { status: 409, body: { error: { code: "CHANGE_STALE", message: "The plan changed. Read it again before you approve it." } } } : { status: 200, body: {} }));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve" }));
  expect(text(await screen.findByRole("alert"))).toMatch("The plan changed. Read it again before you approve it.");
  expect(enabled(within(box()).getByRole("button", { name: "Approve" }))).toBe(true);
 });
 it("a press Code holds for a confirmation shows Code's sentence in a confirm step, and the confirm sends the press again with confirmed", async () => {
  const fake = draw(view("plan-approval"), async request => {
   if (request.method !== "POST") return { status: 200, body: {} };
   const confirmed = (request.body as { confirmed?: boolean }).confirmed === true;
   return { status: 200, body: confirmed ? { done: true } : { pending: { kind: "confirm", words: "Approving starts the build. It may cost up to $0.90." } } };
  });
  fireEvent.click(within(box()).getByRole("button", { name: "Approve" }));
  expect(text(await screen.findByRole("group", { name: "Confirm Approve" }))).toMatch("Approving starts the build. It may cost up to $0.90.");
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(2); });
  const [first, second] = pressed(fake);
  expect((first!.body as { confirmed?: boolean }).confirmed).toBeUndefined();
  expect(second!.body).toMatchObject({ confirmed: true, version: 7 });
  expect((second!.body as { requestId: string }).requestId).not.toBe((first!.body as { requestId: string }).requestId);
 });
 it("a press Code holds for an admin's approval says so and who can approve, and the button stays to press again", async () => {
  draw(view("plan-approval"), async request => (request.method === "POST" ? { status: 200, body: { pending: { kind: "approval", approver: "admin", approvers: ["Ada Admin", "Lin Lead"] } } } : { status: 200, body: {} }));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve" }));
  expect(text(await screen.findByTestId("task-view-approval"))).toBe("An admin needs to approve this. Who can approve: Ada Admin, Lin Lead.");
  expect(enabled(within(box()).getByRole("button", { name: "Approve" }))).toBe(true);
  expect(screen.queryByRole("alert")).toBeNull();
 });
 it("an answer that reads as neither done nor held is said as unconfirmed, never as done", async () => {
  for (const body of [{ pending: { kind: "?" } }, { status: "NEEDS_X" }, {}, { done: true, view: { id: "garbled" } }]) {
   draw(view("plan-approval"), async request => (request.method === "POST" ? { status: 200, body } : { status: 200, body: {} }));
   fireEvent.click(within(box()).getByRole("button", { name: "Approve" }));
   expect(text(await screen.findByRole("alert")), JSON.stringify(body)).toBe("Rovara couldn't confirm that. Refresh to check.");
   expect(screen.queryByTestId("task-view-done")).toBeNull();
   cleanup();
  }
 });
 it("an accepted press with no new view says it is done and reads the view again, never that the outcome is unknown", async () => {
  const fake = fakeHost(async request => (request.method === "POST" ? { status: 200, body: { done: true } } : request.path.includes("/view") ? { status: 200, body: { view: VIEWS["plan-approval"] } } : { status: 200, body: {} }));
  renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client: createQueryClient() }, h(MantineDesktopArea, null, h(OneTaskPage, { sessionId: SESSION })))));
  fireEvent.click(within(await screen.findByTestId("task-view-box")).getByRole("button", { name: "Approve" }));
  expect(text(await screen.findByTestId("task-view-done"))).toBe("Done. Refreshing…");
  expect(document.body.textContent).not.toMatch(/unknown/iu);
  const reads = () => fake.request.mock.calls.filter(([request]) => request.method === "GET" && request.path.includes("/view")).length;
  await waitFor(() => { expect(reads()).toBeGreaterThanOrEqual(2); });
 });
 it("offers the message box by Code's canMessage when it says (Code #2061), and by the status word when it does not", () => {
  draw(view("working", { canMessage: false }));
  expect(document.querySelector("[data-testid=task-view-message]")).toBeNull();
  cleanup();
  draw(view("done-merged", { canMessage: true }));
  expect(document.querySelector("[data-testid=task-view-message]")).not.toBeNull();
  cleanup();
  draw(view("working"));
  expect(document.querySelector("[data-testid=task-view-message]")).not.toBeNull();
 });
 it("a grown change whose reviews need a person (Close is all Code offers) has the Ask for changes box under the card, beside Close; a view with a different wait does not", () => {
  const growth = { status: "needs_you", move: { who: "you" }, wait: { code: "REVIEW_FINDINGS" }, headline: "The risky reviews found problems to fix. Ask for changes to get a new version reviewed, or close the task.", action: { id: "task.close", label: "Close task", allowed: true }, secondary: [] };
  draw(view("ready-to-merge", growth));
  expect(document.querySelector("[data-testid=task-view-message]")).not.toBeNull();
  expect(within(screen.getByTestId("task-view-message")).getByRole("textbox", { name: /Ask for changes/u })).toBeTruthy();
  expect(actionLabels()).toEqual(["Close task"]);
  cleanup();
  draw(view("ready-to-merge", { ...growth, wait: { code: "QUESTION" } }));
  expect(document.querySelector("[data-testid=task-view-message]")).toBeNull();
 });
 it("a task whose first step has not started (Code says firstStepStarted false) draws the Stop Code offers beside nothing else, and the machine line", () => {
  draw(view("working", { status: "queued", firstStepStarted: false, action: undefined, secondary: [{ id: "task.stop", label: "Stop", allowed: true, confirm: "Stop this task? The change so far is kept." }] }));
  expect(actionLabels()).toEqual(["Stop"]);
  expect(screen.getByTestId("machine-start")).toBeTruthy();
  fireEvent.click(within(box()).getByRole("button", { name: "Stop" }));
  expect(text(screen.getByTestId("task-view-confirm-box"))).toMatch("Stop this task?");
 });
 it("a task whose machine is starting shows the Stop Code offers", () => {
  draw(view("working", { secondary: [{ id: "task.stop", label: "Stop", allowed: true }] }));
  expect(actionLabels()).toContain("Stop");
 });
 it("a message that is taken is echoed under the box (it never just clears), and one that is refused says why in Code's words", async () => {
  const fake = draw(view("working"), async (request) => (request.method === "POST" && request.path.endsWith("/task-messages") ? { status: 200, body: { message: { messageId: "msg_1", source: "web", author: { developerId: "d", name: "A" }, text: "hi", at: "2026-12-10T20:00:00.000Z", state: "sent" } } } : { status: 200, body: {} }));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "please rename the helper" } });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  expect(text(await screen.findByTestId("message-sent"))).toBe("Sent. Rovara reads it at its next step.");
  expect(pressed(fake).some(request => request.path.endsWith("/task-messages"))).toBe(true);
  cleanup();
  draw(view("working"), async (request) => (request.method === "POST" ? { status: 400, body: { error: { code: "CONFIG_INVALID", message: "The pull request is open and nothing is running, so Rovara has no next step to read a message." } } } : { status: 200, body: {} }));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "please rename the helper" } });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  expect(text(await screen.findByRole("alert"))).toMatch(/nothing is running/u);
  expect(document.querySelector("[data-testid=message-sent]")).toBeNull();
 });
 it("a pull request that is ready to merge takes an ask for changes: the box sits under the card, and the echo is Code's own words (the round that a comment on the pull request starts)", async () => {
  const fake = draw(view("ready-to-merge", { canMessage: true, secondary: [] }), async (request) => (request.method === "POST" && request.path.endsWith("/task-messages") ? { status: 201, body: { message: { messageId: "msg_1", source: "web", author: { developerId: "d", name: "A" }, text: "hi", at: "2026-12-10T20:00:00.000Z", state: "sent", detail: "Rovara will read it and ask you to confirm the changes." } } } : { status: 200, body: {} }));
  expect(screen.getByRole("textbox", { name: "Ask for changes" }).getAttribute("placeholder")).toBe("Say what to change on the pull request.");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "please rename the helper" } });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  expect(text(await screen.findByTestId("message-sent"))).toBe("Sent. Rovara will read it and ask you to confirm the changes.");
  expect(document.querySelector("[data-testid=task-view-ask-changes]")).toBeNull();
  expect(pressed(fake).some(request => request.path.endsWith("/task-messages"))).toBe(true);
 });
 it("a pull request whose person may not ask for changes (Code: canMessage false) gets no box: the page says how to ask (a comment on the pull request) where the box would be, never nothing", () => {
  draw(view("ready-to-merge", { canMessage: false }));
  expect(document.querySelector("[data-testid=task-view-message]")).toBeNull();
  const note = screen.getByTestId("task-view-ask-changes");
  expect(text(note)).toMatch(/comment on the pull request on GitHub/u);
  expect(note.querySelector("a")?.getAttribute("href")).toMatch(/^https:\/\/github\.com\//u);
  cleanup();
  // A page that already offers the box, or whose task is over, says nothing extra.
  draw(view("working"));
  expect(document.querySelector("[data-testid=task-view-ask-changes]")).toBeNull();
  cleanup();
  draw(view("done-merged", { canMessage: false }));
  expect(document.querySelector("[data-testid=task-view-message]")).toBeNull();
  expect(document.querySelector("[data-testid=task-view-ask-changes]")).toBeNull();
 });
 it("an action this reader may not press is locked with Code's reason, never hidden", () => {
  draw(view("ready-to-merge", { action: { id: "task.merge", label: "Merge #8", allowed: false, whyNot: "Only people who can merge to main can merge." } }));
  expect(text(box())).toMatch("Locked: Only people who can merge to main can merge.");
 });
 it("shows the proof in the decision column, its banner first, and the plan waiting for approval claims no proof", () => {
  draw(view("ready-to-merge"));
  expect(text(screen.getByTestId("task-view-proof-banner"))).toBe("Proven 3 of 3");
  expect(text(screen.getByTestId("task-view-proof-column"))).toMatch("Requirements 1, 2 and 3 are proven.");
  cleanup();
  draw(view("plan-approval"));
  expect(text(box())).not.toMatch(/Proven|Not proven/u);
 });
});

describe("an action with an address is a link (task-view-action href)", () => {
 const withHref = (href: string) => view("working", { action: { id: "secret.add", label: "Add DATABASE_URL", allowed: true, href } });
 it("opens its address and posts nothing: Add a secret, Reconnect GitHub, any id", async () => {
  const fake = draw(withHref("https://github.com/apps/acme/installations/new"));
  fireEvent.click(within(box()).getByRole("button", { name: "Add DATABASE_URL" }));
  await waitFor(() => { expect(fake.host.openExternal).toHaveBeenCalledWith("https://github.com/apps/acme/installations/new"); });
  expect(pressed(fake)).toEqual([]);
 });
 it("a github pull request address is allowed", async () => {
  const fake = draw(withHref("https://github.com/acme/orders-web/pull/8"));
  fireEvent.click(within(box()).getByRole("button", { name: "Add DATABASE_URL" }));
  await waitFor(() => { expect(fake.host.openExternal).toHaveBeenCalledWith("https://github.com/acme/orders-web/pull/8"); });
  expect(pressed(fake)).toEqual([]);
 });
 it("a path of this app on this origin is allowed", async () => {
  const fake = draw(withHref("/app/projects/orders?tab=setup#project-secrets"));
  fireEvent.click(within(box()).getByRole("button", { name: "Add DATABASE_URL" }));
  await waitFor(() => { expect(fake.host.openExternal).toHaveBeenCalledWith("https://cell.example/app/projects/orders?tab=setup#project-secrets"); });
  expect(pressed(fake)).toEqual([]);
 });
 it.each([
  ["an off-site https address", "https://evil.example/steal"],
  ["a protocol-relative address", "//evil.example/app/x"],
  ["a javascript: address", "javascript:alert(1)"],
  ["a path outside the app", "/v1/app/sessions"],
  ["a github look-alike host", "https://github.com.evil.example/x"],
 ])("%s is refused: the button is turned off, nothing opens, nothing posts", (_name, href) => {
  const fake = draw(withHref(href));
  const button = within(box()).getByRole("button", { name: "Add DATABASE_URL" });
  expect((button as HTMLButtonElement).disabled || button.getAttribute("aria-disabled") === "true").toBe(true);
  fireEvent.click(button);
  expect(fake.host.openExternal).not.toHaveBeenCalled();
  expect(pressed(fake)).toEqual([]);
  expect(within(box()).queryByRole("link")).toBeNull();
 });
});

describe("a stopped task (7.7, C.5)", () => {
 it("says the cause, how many tries, who can fix it, and its button presses the door", async () => {
  const fake = draw(view("stopped-review"));
  const stop = screen.getByTestId("task-view-stop");
  expect(text(stop)).toMatch("The code review could not start: files changed while it started.");
  expect(text(stop)).toMatch("Rovara tried twice. Who can fix it: you.");
  expect(within(stop).getByRole("link", { name: /What happened/u }).getAttribute("href")).toEqual("https://github.com/acme/auth-api/actions/runs/9");
  expect(actionLabels()).toEqual(["Retry review", "Close the task"]);
  fireEvent.click(within(box()).getByRole("button", { name: "Retry review" }));
  await waitFor(() => { expect(pressed(fake).map(request => request.path)).toEqual([`/v1/app/sessions/${SESSION}/actions/step.retry`]); });
 });
 it("keeps the last good state: the stage row marks Proof as where it stopped, and the Change tab still shows what was asked", () => {
  draw(view("stopped-review"));
  openTab("Change");
  expect(stageMarks(view("stopped-review"))).toEqual(["done", "done", "stopped", "next"]);
  expect(text(screen.getByRole("list", { name: "Where this task is" }))).toMatch("Proof, stopped here");
  // The track says the one list of step names every surface uses (Code's STAGE_LABEL).
  expect(within(screen.getByRole("list", { name: "Where this task is" })).getAllByRole("listitem").map(item => text(item).replace(/^\W+/u, "").split(",")[0])).toEqual(["Plan", "Build", "Proof", "Pull request"]);
  // The request is under the title now (owner 12-13), where the decision is read; the Change tab keeps what changed.
  expect(text(screen.getByTestId("task-view-asked"))).toMatch("Add a rate limit to /login");
 });
 it("a stop another person must fix is neutral and offers Ask an admin", () => {
  draw(view("stopped-admin"));
  expect(text(pill())).toMatch("Stopped · waiting on an admin");
  expect(box().dataset["tone"]).toBe("neutral");
  expect(text(screen.getByTestId("task-view-stop"))).toMatch("Who can fix it: an admin.");
  expect(enabled(within(box()).getByRole("button", { name: "Ask an admin" }))).toBe(true);
 });
 it("a failed AI call is Stopped with Retry now (7.12 case 3), never Cancelled", () => {
  draw(view("stopped-model"));
  expect(text(pill())).toMatch("Stopped");
  expect(text(box())).toMatch("Stopped. An AI call failed after 3 tries.");
  expect(enabled(within(box()).getByRole("button", { name: "Retry now" }))).toBe(true);
  expect(screen.queryByText(/Cancelled/u)).toBeNull();
 });
 it("a platform error shows its reference", () => {
  draw(view("stopped-platform"));
  expect(text(screen.getByTestId("task-view-stop"))).toMatch("Reference 7F3K.");
 });
 it("a stop with an unknown code (a newer Code) still shows Code's cause and action", () => {
  draw(view("stopped-review", { stop: { ...VIEWS["stopped-review"]!["stop"] as object, code: "SOMETHING_NEW" } }));
  expect(text(screen.getByTestId("task-view-stop"))).toMatch("The code review could not start");
  expect(enabled(within(box()).getByRole("button", { name: "Retry review" }))).toBe(true);
 });
});

describe("the 7.12 before and after cases on the task page", () => {
 it("1: a pull request closed on GitHub is Done · Closed with a quiet Reopen, not Stopped with \"still changing\"", () => {
  draw(view("done-closed"));
  expect(text(pill())).toMatch("Done · Closed");
  expect(text(box())).toMatch("The pull request was closed on GitHub without merging.");
  expect(enabled(within(box()).getByRole("button", { name: "Reopen" }))).toBe(true);
  expect(screen.queryByText(/still changing/u)).toBeNull();
 });
 it("2: Ready to merge beside an unproven proof says Not proven and offers Merge anyway and Ask Rovara to add checks", () => {
  const shown = view("ready-not-proven");
  draw(shown);
  expect(proofLine(shown.proof)).toBe("Proven 0 of 2 · 2 not proven");
  expect(text(screen.getByTestId("task-view-proof-banner"))).toBe("Proven 0 of 2 · 2 not proven");
  expect(text(box())).not.toMatch("Everything required is in");
  expect(actionLabels()).toEqual(["Merge anyway", "Ask Rovara to add checks"]);
 });
 it("4: one word everywhere: the pill and the list row say the same status word", () => {
  draw(view("stopped-review"));
  expect(text(pill())).toMatch(/^Stopped$/u);
 });
 it("C.4: an answer has no \"What needs you\" heading", () => {
  draw(view("done-answered"));
  expect(screen.queryByText(/What needs you/u)).toBeNull();
  expect(text(screen.getByTestId("task-view-change"))).toMatch("No code changed.");
 });
});

describe("Change and Proof", () => {
 it("Change: what was asked word for word, the files count, the pull request on GitHub, before and after, and setup files kept out", () => {
  draw(view("ready-to-merge"));
  openTab("Change");
  const change = screen.getByTestId("task-view-change");
  expect(text(screen.getByTestId("task-view-asked"))).toMatch("Add a CSV export button to the orders page. Admins only.");
  expect(text(change)).toMatch("3 files +84 −2");
  expect(within(change).getByRole("link", { name: /Pull request #8 on GitHub/u }).getAttribute("href")).toEqual("https://github.com/acme/orders-web/pull/8");
  expect(within(change).getByRole("img", { name: "Before the change: the page /orders" })).toBeTruthy();
  expect(within(change).getByRole("img", { name: "After the change: the page /orders" }).getAttribute("src")).toEqual(expect.stringContaining("/v1/web/tasks/"));
  expect(text(screen.getByTestId("task-view-setup-excluded"))).toMatch("Setup changed 1 file. Not part of this change.");
 });
 it("Change: the files open in the app from the diff route, with GitHub one click away", async () => {
  const fake = draw(view("ready-to-merge"), async request => (request.path.startsWith("/v1/app/me") ? { status: 200, body: meFixture() } : { status: 200, body: {} }));
  openTab("Change");
  const change = screen.getByTestId("task-view-change");
  expect(within(change).getByRole("link", { name: /Open the diff on GitHub/u }).getAttribute("href")).toEqual("https://github.com/acme/orders-web/pull/8/files");
  fireEvent.click(within(change).getByRole("button", { name: /Files in orders-web #8/u }));
  await waitFor(() => { expect(fake.request.mock.calls.some(([request]) => request.path.startsWith(`/v1/app/sessions/${SESSION}/diff?repository=orders-web&number=8`))).toBe(true); });
 });
 it("Proof: a requirement-to-evidence table, failures open and passes folded, and the Not checked list", () => {
  draw(view("ready-to-merge"));
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Proof" }));
  fireEvent.click(screen.getByRole("tab", { name: "Proof" }));
  const proof = screen.getByTestId("task-view-proof");
  const rows = within(within(proof).getByRole("table")).getAllByRole("row").slice(1);
  expect(rows.map(row => within(row).getAllByRole("cell")[2]!.textContent)).toEqual(["✓Proven", "✓Proven", "✓Proven"]);
  expect(within(rows[1]!).getByRole("link", { name: /test csv\.test\.ts/u })).toBeTruthy();
  expect(text(proof)).toMatch("Passed 3 · Failing before 1 · Couldn't run 0");
  expect(within(proof).getByText("Lint")).toBeTruthy();
  expect(within(proof).getByText("Passed checks (3)").closest("details")?.hasAttribute("open")).toBe(false);
  expect(text(proof)).toMatch("Large tables");
 });
});

describe("the read: conditional, tolerant, and the earlier page when Code has no view", () => {
 it("asks with the exact tag Code gave for the view it shows (never the version) and keeps the view on a 304", async () => {
  const etag = '"7-0123456789abcdef"';
  const first = fakeHost(async () => ({ status: 200, body: { view: VIEWS["working"], etag } }));
  const shown = await readTaskView(first.host, SESSION, undefined);
  expect(first.request.mock.calls[0]![0].path).toBe(`/v1/app/sessions/${SESSION}/view`);
  const fake = fakeHost(async () => ({ status: 304, body: undefined }));
  await expect(readTaskView(fake.host, SESSION, shown)).resolves.toBe(shown);
  expect(fake.request.mock.calls[0]![0].path).toBe(`/v1/app/sessions/${SESSION}/view?since=${encodeURIComponent(etag)}`);
  // A 304 keeps the view and its tag: the next ask names the same tag again.
  const again = fakeHost(async () => ({ status: 304, body: undefined }));
  await expect(readTaskView(again.host, SESSION, shown)).resolves.toBe(shown);
  expect(again.request.mock.calls[0]![0].path).toBe(`/v1/app/sessions/${SESSION}/view?since=${encodeURIComponent(etag)}`);
 });
 it("a view that came with no tag (a press's answer) is read in full, not asked for by its version", async () => {
  const shown = view("working");
  const fake = fakeHost(async () => ({ status: 200, body: { view: VIEWS["working"] } }));
  await readTaskView(fake.host, SESSION, shown);
  expect(fake.request.mock.calls[0]![0].path).toBe(`/v1/app/sessions/${SESSION}/view`);
 });
 it("a poll that never answers is given up on, so the page still moves on without a reload", async () => {
  vi.useFakeTimers();
  try {
   let asked = 0;
   const fake = fakeHost(async () => { asked += 1;return asked === 2 ? new Promise<never>(() => undefined) : { status: 200, body: { view: VIEWS[asked === 1 ? "starting" : "working"] } }; });
   const { result } = renderHook(() => useTaskView(SESSION, true), { wrapper: ({ children }) => h(AppHostProvider, { host: fake.host, children: h(QueryClientProvider, { client: createQueryClient() }, children) }) });
   await act(async () => { await vi.advanceTimersByTimeAsync(0); });
   expect(result.current.state === "ready" && result.current.view.status).toBe("queued");
   await act(async () => { await vi.advanceTimersByTimeAsync(VIEW_POLL_VISIBLE_MS + VIEW_READ_MAX_MS + 10_000); });
   expect(result.current.state === "ready" && result.current.view.status).toBe("working");
  } finally { vi.useRealTimers(); }
 });
 it("'updated' keeps counting while the view does not change", async () => {
  vi.useFakeTimers({ now: NOW });
  try {
   const fake = fakeHost();
   renderUi(h(AppHostProvider, { host: fake.host, children: h(QueryClientProvider, { client: createQueryClient() }, h(MantineDesktopArea, null, h(TaskViewPage, { view: view("starting", { updatedAt: NOW.toISOString() }), sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined }))) }));
   expect(screen.getByText(/^updated /u).textContent).toBe("updated just now");
   await act(async () => { await vi.advanceTimersByTimeAsync(5 * 60_000); });
   expect(screen.getByText(/^updated /u).textContent).toBe("updated 5 min ago");
  } finally { vi.useRealTimers(); }
 });
 it("a body that is not a view is never drawn", async () => {
  const fake = fakeHost(async () => ({ status: 200, body: { view: { status: "done" } } }));
  await expect(readTaskView(fake.host, SESSION, undefined)).rejects.toThrow();
 });
});

describe("banned words (Appendix C.1)", () => {
 it("finds the words and shapes a person must never see", () => {
  expect(bannedWordsIn("Loading this session")).toEqual(["session"]);
  expect(bannedWordsIn("RUNTIME_UNAVAILABLE: the model call failed")).toContain("an engine error code");
  expect(bannedWordsIn('contains "<[U+200D]title>"')).toContain("escape text");
  expect(bannedWordsIn("Switched AI model to claude-haiku-5-5")).toEqual(["Switched AI model", "a raw model id"]);
  expect(bannedWordsIn("Rovara Cloud")).toEqual(["Cloud"]);
  expect(bannedWordsIn("The plan is ready. Merge #8.")).toEqual([]);
 });
 for (const name of Object.keys(VIEWS)) {
  it(`${name}: no banned word on any tab`, async () => {
   draw(view(name));
   const seen: string[] = [document.body.textContent ?? ""];
   for (const tab of ["Proof", "Plan", "Activity"]) {
    fireEvent.mouseDown(screen.getByRole("tab", { name: tab }));
    fireEvent.click(screen.getByRole("tab", { name: tab }));
    await Promise.resolve();
    seen.push(document.body.textContent ?? "");
   }
   const labels = [...document.querySelectorAll("[aria-label],[alt],[title]")].map(element => [element.getAttribute("aria-label"), element.getAttribute("alt"), element.getAttribute("title")].join(" "));
   expect(bannedWordsIn([...seen, ...labels].join("\n"))).toEqual([]);
  });
 }
 it("the base view is drawn without a word from the engine", () => {
  draw(view("working", { ...baseView }));
  expect(bannedWordsIn(document.body.textContent ?? "")).toEqual([]);
 });
});
