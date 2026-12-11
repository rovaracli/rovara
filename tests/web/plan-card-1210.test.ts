// @vitest-environment jsdom
// ONE-PLAN 1210 (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 sections 3.5 to 3.8): the plan card. While a plan waits for approval the action box IS the plan: "You asked" and "Rovara will", each requirement beside how it will be
// proved, the four rows (Changes, Won't touch, Risk, Cost), "Approve and build" and "Ask for changes", and "Nothing merges without you.". Cloud draws what Code served and computes none of it.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { PLAN_CARD_WORDS, planCardOf, readPlanCard } from "../../packages/ui/src/screens/task-view/plan-card.js";
import { bannedWordsIn } from "../../packages/ui/src/text/banned-words.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

beforeEach(() => { Element.prototype.scrollIntoView = () => undefined; });
afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const view = (name: string, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS[name], ...over });if (read === undefined) throw new Error(name + " does not read");return read; };
function draw(shown: OneTaskView, answer: (request: ApiRequest) => Promise<ApiResponse> = async () => ({ status: 200, body: {} })) {
 const fake = fakeHost(answer);
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client: createQueryClient() }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-10T20:00:00.000Z") })))));
 return fake;
}
const box = () => screen.getByTestId("task-view-box");
const text = (element: Element | null | undefined): string => element?.textContent ?? "";
const pressed = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST");
const card = (): Record<string, unknown> => VIEWS["plan-approval-card"]!["card"] as Record<string, unknown>;

describe("the card is read as Code sent it (Code API 1.47: the view's `card`)", () => {
 it("reads the whole card, in the order sent", () => {
  const read = planCardOf(view("plan-approval-card"))!;
  expect(read.label).toBe("Plan to approve");
  expect(read.requirements.map(item => item.id)).toEqual(["1", "2", "3", "4"]);
  expect(read.requirements[3]).toMatchObject({ countsWith: "1", signedIn: true, baseExpectation: "fails_today" });
  expect(read.risk).toEqual({ word: "Medium", reason: "it changes what a role can see" });
  expect(read.rows.cost).toBe("About $0.40 to $0.90 of your $5.00 limit · 10 to 20 minutes");
  expect(read.approval).toEqual({ state: "needs_you", waitingOn: undefined, fields: [] });
 });
 it("drops a malformed requirement, not the card, and reads no card without its restatement, risk, rows or approval state", () => {
  const read = readPlanCard({ ...card(), requirements: [{ id: "1", text: "ok", how: "Test: x." }, { id: "2", how: "no text" }, 7, { id: "3", text: "bad enums", how: "", baseExpectation: "sometimes" }] })!;
  expect(read.requirements.map(item => item.text)).toEqual(["ok", "bad enums"]);
  expect(read.requirements[1]!.baseExpectation).toBe("none");
  expect(readPlanCard({ ...card(), willDo: "" })).toBeUndefined();
  expect(readPlanCard({ ...card(), risk: { word: "Spicy", reason: "x" } })).toBeUndefined();
  expect(readPlanCard({ ...card(), rows: { changes: "x" } })).toBeUndefined();
  expect(readPlanCard({ ...card(), approval: { state: "approved" } })).toBeUndefined();
  expect(readPlanCard("a card")).toBeUndefined();
 });
 it("is only the view's `card` member: no card on a view without one, whatever its stage", () => {
  expect(planCardOf(view("plan-approval-card"))).toBeDefined();
  expect(planCardOf(view("plan-approval"))).toBeUndefined();
  expect(planCardOf(view("working"))).toBeUndefined();
  expect(planCardOf(view("plan-approval-card", { card: undefined }))).toBeUndefined();
 });
});

describe("the card on the task page", () => {
 it("has the headline, the restatement, the two columns, the four rows, the two buttons and the promise", () => {
  draw(view("plan-approval-card"));
  expect(text(within(box()).getByRole("heading", { level: 2 }))).toBe("Plan to approve");
  expect(text(screen.getByTestId("plan-card-asked"))).toBe("Add a CSV export to the orders page, admins only.");
  expect(text(screen.getByTestId("plan-card-will"))).toBe("Add an Export CSV button to the orders page that downloads the table. Only admins see it.");
  expect(text(box())).toMatch("You asked");
  expect(text(box())).toMatch("Rovara will");
  const table = within(box()).getByRole("table");
  expect(within(table).getAllByRole("columnheader").map(cell => text(cell)).filter(words => words !== "Number")).toEqual(["When it's done", "How we'll prove it"]);
  expect(text(screen.getByTestId("plan-card-changes"))).toBe("Changes3 files: web/src/pages/Orders.tsx, web/src/lib/csv.ts, web/src/lib/csv.test.ts");
  expect(text(screen.getByTestId("plan-card-wont-touch"))).toBe("Won't touchThe refund flow · the orders API · who counts as an admin");
  expect(text(screen.getByTestId("plan-card-risk"))).toBe("RiskMedium: it changes what a role can see");
  expect(text(screen.getByTestId("plan-card-cost"))).toBe("CostAbout $0.40 to $0.90 of your $5.00 limit · 10 to 20 minutes");
  expect([...box().querySelectorAll(".rv-tv-actions [data-testid=task-view-action]")].map(button => button.textContent)).toEqual(["Approve and build", "Ask for changes"]);
  expect(text(screen.getByTestId("plan-card-after"))).toBe("After you approve, Rovara writes the code and opens a pull request. Nothing merges without you.");
 });
 it("pairs each requirement with how it will be proved, as Code worded it, and says out loud when no check can", () => {
  draw(view("plan-approval-card"));
  const rows = screen.getAllByTestId("plan-card-requirement").map(row => within(row).getAllByRole("cell").map(cell => text(cell)));
  expect(rows[0]).toEqual(["1", "An admin sees an \"Export CSV\" button on the orders page", "Test: shows the orders page to an admin and finds the button. Fails today, must pass after."]);
  expect(rows[2]).toEqual(["3", "The button matches the page's other buttons", "⚠ No check can prove this. You'll get before and after pictures to judge."]);
  expect(screen.getAllByTestId("plan-card-no-check")).toHaveLength(1);
 });
 it("counts a negative case together with the requirement it needs, and says the sandbox line once for a signed-in browser check", () => {
  draw(view("plan-approval-card"));
  const rows = screen.getAllByTestId("plan-card-requirement").map(row => within(row).getAllByRole("cell").map(cell => text(cell)));
  expect(rows[3]).toEqual(["4", "A member does not see the button", "Browser check on /orders: the button is not there. Counts together with 1."]);
  expect(text(screen.getByTestId("plan-card-sandbox-note"))).toBe("Signed in with accounts Rovara made in its own sandbox. Not your live site.");
  cleanup();
  draw(view("plan-approval-card", { card: { ...card(), requirements: [(card()["requirements"] as unknown[])[0]] } }));
  expect(screen.queryByTestId("plan-card-sandbox-note")).toBeNull();
 });
 it("says the keeps-holding line, no line for 'no prediction', how many more requirements there are, and the too-big sentence", () => {
  const requirements = [{ id: "1", text: "Existing exports still work", proof: "test", how: "Test: the old export test.", baseExpectation: "keeps_passing" }, { id: "2", text: "Copy reads well", proof: "not_planned", how: "No check planned. This will read Not proven.", baseExpectation: "none", noCheck: "other" }, { id: "3", text: "Nothing predicted", proof: "check", how: "Check: lint.", baseExpectation: "none" }];
  draw(view("plan-approval-card", { card: { ...card(), tooBig: true, requirements, requirementsMore: 2 } }));
  const rows = screen.getAllByTestId("plan-card-requirement").map(row => text(within(row).getAllByRole("cell")[2]));
  expect(rows).toEqual(["Test: the old export test. Passes today, must keep passing.", "⚠ No check planned. This will read Not proven.", "Check: lint."]);
  expect(text(screen.getByTestId("plan-card-more"))).toBe("and 2 more");
  expect(text(screen.getByTestId("plan-card-too-big"))).toBe("This plan is longer than one screen. Consider asking for it in smaller pieces.");
 });
 it("draws the next step as Code sent it, and leaves out a row Code did not send", () => {
  const raw = { ...card(), nextStep: "After you approve, Rovara moves on to the design. Nothing merges without you.", rows: { changes: "3 files", risk: "Medium: it changes what a role can see" } };
  draw(view("plan-approval-card", { card: raw }));
  expect(text(screen.getByTestId("plan-card-after"))).toBe("After you approve, Rovara moves on to the design. Nothing merges without you.");
  expect(screen.queryByTestId("plan-card-wont-touch")).toBeNull();
  expect(screen.queryByTestId("plan-card-cost")).toBeNull();
  expect(screen.getByTestId("plan-card-risk")).toBeTruthy();
 });
 it("has no word a person must never see, and no count headline or version number as a heading", () => {
  draw(view("plan-approval-card"));
  expect(bannedWordsIn(document.body.textContent ?? "")).toEqual([]);
  expect(text(within(box()).getByRole("heading", { level: 2 }))).not.toMatch(/files ·|Plan v\d/u);
 });
});

describe("the buttons are the view's own actions", () => {
 it("Approve and build presses Code's approve action with the version shown, through the one action door", async () => {
  const fake = draw(view("plan-approval-card"));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  const [request] = pressed(fake);
  expect(request!.path).toBe(`/v1/app/sessions/${SESSION}/actions/plan.approve`);
  expect(request!.body).toMatchObject({ version: 7 });
 });
 it("Ask for changes opens the message box under the card, in place, and posts nothing to the door", () => {
  const fake = draw(view("plan-approval-card"));
  fireEvent.click(within(box()).getByRole("button", { name: "Ask for changes" }));
  expect(pressed(fake)).toHaveLength(0);
  expect(document.activeElement?.tagName).toBe("TEXTAREA");
  expect(box().nextElementSibling?.className).toContain("rv-tv-message");
 });
 it("a button this reader may not press stays, locked with Code's reason, and shows no button Code did not send", () => {
  draw(view("plan-approval-card", { action: { id: "plan.approve", label: "Approve", allowed: false, whyNot: "A requester may not approve their own plan." }, secondary: [] }));
  expect(text(box())).toMatch("Locked: A requester may not approve their own plan.");
  expect(screen.queryByRole("button", { name: "Ask for changes" })).toBeNull();
 });
 it("a refused press says why beside the button, and the button stays", async () => {
  draw(view("plan-approval-card"), async request => (request.method === "POST" ? { status: 409, body: { error: { code: "CHANGE_STALE", message: "The plan changed. Read it again before you approve it." } } } : { status: 200, body: {} }));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("alert"))).toMatch("The plan changed. Read it again before you approve it.");
  expect(within(box()).getByRole("button", { name: "Approve and build" })).toBeTruthy();
 });
 it("Show the full plan opens the Plan tab", () => {
  draw(view("plan-approval-card"));
  fireEvent.click(within(box()).getByRole("button", { name: /Show the full plan/u }));
  expect(screen.getByRole("tab", { name: "Plan" }).getAttribute("aria-selected")).toBe("true");
 });
});

describe("the approval's form and the confirm's digest (Code API 1.46)", () => {
 const DIGEST = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
 const reason = () => within(screen.getByTestId("plan-card-field-reason")).getByRole("textbox");
 it("a card that lists a reason asks for a line on why, and sends nothing until it is given", async () => {
  const fake = draw(view("plan-approval-card-high"));
  expect(text(screen.getByTestId("plan-card-field-reason"))).toMatch("A line on why you approve this high risk plan");
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("alert"))).toBe("Answer first: A line on why you approve this high risk plan");
  expect(pressed(fake)).toHaveLength(0);
 });
 it("sends the form's answers as the press's values: the reason and the parts left out", async () => {
  const fake = draw(view("plan-approval-card-high"));
  fireEvent.change(reason(), { target: { value: "Reviewed the risk with the team." } });
  fireEvent.click(within(screen.getByTestId("plan-card-field-left_out_ack")).getByRole("checkbox"));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).toMatchObject({ version: 7, values: { reason: "Reviewed the risk with the team.", left_out_ack: "yes" } });
  expect(pressed(fake)[0]!.body).not.toHaveProperty("confirmed");
 });
 it("holds the press for the missing acceptance, naming it", async () => {
  const fake = draw(view("plan-approval-card-high"));
  fireEvent.change(reason(), { target: { value: "Reviewed." } });
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("alert"))).toBe("Answer first: I accept that these parts are left out");
  expect(pressed(fake)).toHaveLength(0);
 });
 it("sends the confirm's digest and the same values with the yes, and shows a changed confirm as changed", async () => {
  let n = 0;
  const fake = draw(view("plan-approval-card-high"), async request => {
   if (request.method !== "POST") return { status: 200, body: {} };
   n += 1;
   return { status: 200, body: n === 1 ? { pending: { kind: "confirm", words: "Risk: high.", digest: DIGEST } } : n === 2 ? { pending: { kind: "confirm", words: "Risk: high, and a file changed.", digest: "fedcba9876543210", changed: true } } : { done: true } };
  });
  fireEvent.change(reason(), { target: { value: "Reviewed the risk." } });
  fireEvent.click(within(screen.getByTestId("plan-card-field-left_out_ack")).getByRole("checkbox"));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("group", { name: "Confirm Approve and build" }))).toMatch("Risk: high.");
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(2); });
  expect(pressed(fake)[1]!.body).toMatchObject({ confirmed: true, confirmDigest: DIGEST, values: { reason: "Reviewed the risk.", left_out_ack: "yes" } });
  expect(text(await screen.findByTestId("task-view-confirm-changed"))).toBe("What you were asked to confirm has changed. Read it again.");
  expect(text(screen.getByRole("group", { name: "Confirm Approve and build" }))).toMatch("a file changed");
  // Never auto-retried: the new confirm waits for the person's yes.
  await new Promise(resolve => setTimeout(resolve, 60));
  expect(pressed(fake)).toHaveLength(2);
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(3); });
  expect(pressed(fake)[2]!.body).toMatchObject({ confirmed: true, confirmDigest: "fedcba9876543210" });
 });
 it("approve arriving in `secondary` still goes through the form: its questions are drawn and a press is held until they are answered", async () => {
  const high = view("plan-approval-card-high");
  const moved = { ...high, action: undefined, secondary: [high.action!, ...high.secondary] } as unknown as OneTaskView;
  const fake = draw(moved);
  expect(screen.getByTestId("plan-card-field-reason")).toBeTruthy();
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("alert"))).toBe("Answer first: A line on why you approve this high risk plan");
  expect(pressed(fake)).toHaveLength(0);
  fireEvent.change(reason(), { target: { value: "Reviewed." } });
  fireEvent.click(within(screen.getByTestId("plan-card-field-left_out_ack")).getByRole("checkbox"));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).toMatchObject({ values: { reason: "Reviewed.", left_out_ack: "yes" } });
 });
 it("a card that lists no field sends no values and shows no question", async () => {
  const fake = draw(view("plan-approval-card"));
  expect(screen.queryByTestId("plan-card-field-reason")).toBeNull();
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).not.toHaveProperty("values");
 });
 it("builds the form only from Code's `approval.fields`: none sent, none asked (a plan that leaves parts out or is High risk asks nothing Code did not list)", async () => {
  draw(view("plan-approval-card", { card: { ...card(), risk: { word: "High", reason: "x" }, notInPlan: ["Excel export: not asked for by the request"] } }));
  expect(screen.queryByTestId("plan-card-field-reason")).toBeNull();
  expect(screen.queryByTestId("plan-card-field-left_out_ack")).toBeNull();
  cleanup();
  const fake = draw(view("plan-approval-card", { card: { ...card(), risk: { word: "High", reason: "x" }, notInPlan: ["Excel export: not asked for by the request"] } }));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).not.toHaveProperty("values");
 });
 it("draws each field Code lists, in its order and its words, and reads the list as sent", () => {
  const read = planCardOf(view("plan-approval-card-high"))!;
  expect(read.approval.fields).toEqual([{ id: "reason", kind: "text", label: "A line on why you approve this high risk plan", required: true }, { id: "left_out_ack", kind: "tick", label: "I accept that these parts are left out", required: true, value: "yes" }]);
  draw(view("plan-approval-card-high"));
  expect(text(screen.getByTestId("plan-card-field-left_out_ack"))).toMatch("Excel export: not asked for by the request");
  expect(text(screen.getByTestId("plan-card-field-left_out_ack"))).toMatch("I accept that these parts are left out");
  expect(within(screen.getByTestId("plan-card-field-left_out_ack")).getByRole("checkbox")).toBeTruthy();
 });
 it("reads no field it does not know, and a non-approver has none", () => {
  const odd = readPlanCard({ ...card(), approval: { state: "needs_you", fields: [{ id: "reason", kind: "text", label: "Why", required: true }, { id: "mystery", kind: "text", label: "x", required: true }, { id: "limit_ack", kind: "slider", label: "x", required: true }, 4] } })!;
  expect(odd.approval.fields.map(field => field.id)).toEqual(["reason"]);
  expect(planCardOf(view("plan-waiting-card"))!.approval.fields).toEqual([]);
 });
 it("a run limit to accept is one tick that sends the `value` Code gave, never a number read out of its label", async () => {
  const limit = { id: "limit_ack", kind: "tick", label: "Accept a run limit of $7.50", required: true, value: "12.5" };
  const fake = draw(view("plan-approval-card", { card: { ...card(), approval: { state: "needs_you", fields: [limit] } } }));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("alert"))).toBe("Answer first: Accept a run limit of $7.50");
  expect(pressed(fake)).toHaveLength(0);
  fireEvent.click(within(screen.getByTestId("plan-card-field-limit_ack")).getByRole("checkbox"));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).toMatchObject({ values: { limit_ack: "12.5" } });
 });
 it("a tick Code gave no `value` sends nothing for it, so the door's own message asks", async () => {
  const limit = { id: "limit_ack", kind: "tick", label: "Accept a run limit of $7.50", required: true };
  expect(planCardOf(view("plan-approval-card", { card: { ...card(), approval: { state: "needs_you", fields: [limit] } } }))!.approval.fields[0]!.value).toBeUndefined();
  const fake = draw(view("plan-approval-card", { card: { ...card(), approval: { state: "needs_you", fields: [limit] } } }), async request => request.method === "POST" ? { status: 400, body: { error: { code: "TASK_ACTION_NEEDS_INPUT", message: "accept the new run limit first" } } } : { status: 200, body: {} });
  fireEvent.click(within(screen.getByTestId("plan-card-field-limit_ack")).getByRole("checkbox"));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).not.toHaveProperty("values");
 });
 it("a text field never carries a `value`, whatever Code sent", () => {
  const read = readPlanCard({ ...card(), approval: { state: "needs_you", fields: [{ id: "reason", kind: "text", label: "Why", required: true, value: "yes" }] } })!;
  expect(read.approval.fields[0]!.value).toBeUndefined();
 });
});

describe("a permission requirement says which half it is", () => {
 const halves = [
  { id: "1", text: "A member does not see the Export button", proof: "browser", how: "Browser check on /orders: the button is not there.", baseExpectation: "fails_today", permission: "not_visible", signedIn: true },
  { id: "1.1", text: "A member calling the export directly is turned away", proof: "test", how: "Test: a member calls the export and gets a refusal.", baseExpectation: "fails_today", permission: "refused" },
  { id: "2", text: "An admin sees the button", proof: "test", how: "Test: an admin sees it.", baseExpectation: "fails_today" },
 ];
 it("draws Code's label and its detail beside each half, and nothing on a requirement that is not one", () => {
  draw(view("plan-approval-card", { card: { ...card(), requirements: halves } }));
  const rows = screen.getAllByTestId("plan-card-requirement");
  const mark = (row: HTMLElement) => within(row).queryByTestId("plan-card-permission");
  expect(text(mark(rows[0]!))).toContain("Can't see it");
  expect(text(mark(rows[0]!))).toContain("A member does not see it on the screen.");
  expect(mark(rows[0]!)?.getAttribute("data-permission")).toBe("not_visible");
  expect(text(mark(rows[1]!))).toContain("Is refused");
  expect(text(mark(rows[1]!))).toContain("A member calling the action gets a refusal.");
  expect(mark(rows[2]!)).toBeNull();
 });
 it("mirrors Code's words, reads the half as sent, and ignores one it does not know", () => {
  expect(PLAN_CARD_WORDS.permission).toEqual({ not_visible: "Can't see it", refused: "Is refused" });
  const read = readPlanCard({ ...card(), requirements: [...halves.slice(0, 2), { ...halves[2]!, permission: "maybe" }] })!;
  expect(read.requirements.map(item => item.permission)).toEqual(["not_visible", "refused", undefined]);
 });
});

describe("the confirm of an ordinary action sends its digest too", () => {
 it("Merge: the first press shows Code's confirm with its digest, and the yes goes back with it", async () => {
  const digest = "0123456789abcdef0123456789abcdef";
  let n = 0;
  const fake = draw(view("ready-to-merge"), async request => (request.method !== "POST" ? { status: 200, body: {} } : (n += 1) === 1 ? { status: 200, body: { pending: { kind: "confirm", words: "Merging puts abc1234 in main.", digest } } } : { status: 200, body: { done: true } }));
  fireEvent.click(within(box()).getByRole("button", { name: "Merge #8" }));
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(text(screen.getByRole("group", { name: "Confirm Merge #8" }))).toMatch("Merging puts abc1234 in main."); });
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(2); });
  expect(pressed(fake)[0]!.body).not.toHaveProperty("confirmDigest");
  expect(pressed(fake)[1]!.body).toMatchObject({ confirmed: true, confirmDigest: digest });
 });
});

describe("when someone else must approve", () => {
 it("shows the card with no buttons, and says who the plan waits on", () => {
  draw(view("plan-waiting-card"));
  expect(text(within(box()).getByRole("heading", { level: 2 }))).toBe("Plan to approve");
  expect(text(screen.getByTestId("plan-card-waiting"))).toBe("Waiting on an admin to approve. You can read the plan.");
  expect(planCardOf(view("plan-waiting-card"))!.approval.state).toBe("waiting_on");
  expect(within(box()).queryByRole("button", { name: "Approve and build" })).toBeNull();
  expect(screen.queryByTestId("plan-card-after")).toBeNull();
  expect(within(box()).getByRole("button", { name: /Show the full plan/u })).toBeTruthy();
 });
});

describe("a Code that does not serve the card", () => {
 it("keeps the action box with Code's headline and its own buttons", () => {
  draw(view("plan-approval"));
  expect(text(within(box()).getByRole("heading", { level: 2 }))).toBe("Approve the plan · 3 files · 2 tests + 1 picture · risk Medium · est. $0.40-0.90");
  expect([...box().querySelectorAll(".rv-tv-actions [data-testid=task-view-action]")].map(button => button.textContent)).toEqual(["Approve", "Request changes"]);
  expect(box().hasAttribute("data-plan-card")).toBe(false);
 });
 it("keeps the action box when the card does not read", () => {
  draw(view("plan-approval-card", { card: { willDo: "", risk: {} } }));
  expect(box().hasAttribute("data-plan-card")).toBe(false);
 });
});
