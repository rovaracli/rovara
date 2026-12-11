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
import { costWords, planCardOf, readPlanCard } from "../../packages/ui/src/screens/task-view/plan-card.js";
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
const card = (): Record<string, unknown> => VIEWS["plan-approval-card"]!["planCard"] as Record<string, unknown>;

describe("the card is read as Code sent it", () => {
 it("reads the whole card, in the order sent, and takes the request's own words from the view when the card has none", () => {
  const read = planCardOf(view("plan-approval-card"))!;
  expect(read.label).toBe("Plan to approve");
  expect(read.requirements.map(item => item.text)).toHaveLength(5);
  expect(read.risk).toEqual({ word: "Medium", reason: "it changes what a role can see" });
  expect(costWords(read.cost!)).toBe("About $0.40 to $0.90 of your $5.00 limit · 10 to 20 minutes");
  expect(readPlanCard({ ...card(), asked: undefined })!.asked).toBeUndefined();
 });
 it("drops a malformed requirement, not the card, and reads no card without a restatement or a risk word", () => {
  const read = readPlanCard({ ...card(), requirements: [{ text: "ok", how: "Test: x." }, { how: "no text" }, 7, { text: "bad enums", how: "", baseExpectation: "sometimes", access: "maybe", noCheck: "never" }] })!;
  expect(read.requirements.map(item => item.text)).toEqual(["ok", "bad enums"]);
  expect(read.requirements[1]).toMatchObject({ baseExpectation: undefined, access: undefined, noCheck: undefined });
  expect(readPlanCard({ ...card(), willDo: "" })).toBeUndefined();
  expect(readPlanCard({ ...card(), risk: { word: "Spicy", reason: "x" } })).toBeUndefined();
  expect(readPlanCard("a card")).toBeUndefined();
 });
 it("is shown only while the task waits for an approval: no card on a stop, a later stage or a working task", () => {
  expect(planCardOf(view("plan-approval-card"))).toBeDefined();
  expect(planCardOf(view("plan-approval-card", { stage: "build" }))).toBeUndefined();
  expect(planCardOf(view("plan-approval-card", { status: "working", move: { who: "rovara" } }))).toBeUndefined();
  expect(planCardOf(view("plan-approval"))).toBeUndefined();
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
  expect(within(table).getAllByRole("columnheader").map(cell => text(cell)).filter(words => words !== "Number" && !words.startsWith("Permissions:"))).toEqual(["When it's done", "How we'll prove it"]);
  expect(text(screen.getByTestId("plan-card-changes"))).toBe("Changes3 files in orders-web: the orders page, the export, one test");
  expect(text(screen.getByTestId("plan-card-wont-touch"))).toBe("Won't touchThe refund flow · the orders API · who counts as an admin");
  expect(text(screen.getByTestId("plan-card-risk"))).toBe("RiskMedium: it changes what a role can see");
  expect(text(screen.getByTestId("plan-card-cost"))).toBe("CostAbout $0.40 to $0.90 of your $5.00 limit · 10 to 20 minutes");
  expect([...box().querySelectorAll(".rv-tv-actions [data-testid=task-view-action]")].map(button => button.textContent)).toEqual(["Approve and build", "Ask for changes"]);
  expect(text(screen.getByTestId("plan-card-after"))).toBe("After you approve, Rovara writes the code and opens a pull request. Nothing merges without you.");
 });
 it("pairs each requirement with how it will be proved, and says out loud when no check can", () => {
  draw(view("plan-approval-card"));
  const rows = screen.getAllByTestId("plan-card-requirement").map(row => within(row).getAllByRole("cell").map(cell => text(cell)));
  expect(rows[0]).toEqual(["1", "An admin sees an \"Export CSV\" button on the orders page", "Test: shows the orders page to an admin and finds the button. Fails today, must pass after."]);
  expect(rows[2]![2]).toBe("⚠ No check can prove this. You'll get before and after pictures to judge.");
  expect(screen.getByTestId("plan-card-no-check").textContent).toContain("No check can prove this.");
 });
 it("splits permission requirements into 'can't see it' and 'is refused', numbered on from the rest, with the negative case counted together", () => {
  draw(view("plan-approval-card"));
  const groups = within(within(box()).getByRole("table")).getAllByRole("columnheader", { name: /Permissions/u }).map(cell => text(cell));
  expect(groups).toEqual(["Permissions: can't see it", "Permissions: is refused"]);
  const rows = screen.getAllByTestId("plan-card-requirement").map(row => within(row).getAllByRole("cell").map(cell => text(cell)));
  expect(rows[3]).toEqual(["4", "A member does not see the button", "Test: shows the same page to a member; the button is not there. Fails today, must pass after. Counts together with 1."]);
  expect(rows[4]![0]).toBe("5");
  expect(rows[4]![1]).toBe("A member who calls the export directly is turned away");
  const order = [...within(box()).getByRole("table").querySelectorAll("tr")].map(row => text(row));
  expect(order.findIndex(row => row.startsWith("Permissions: can't see it"))).toBeLessThan(order.findIndex(row => row.startsWith("Permissions: is refused")));
 });
 it("renders the keeps-holding and no-check-planned words from the card's fields, and the too-big line", () => {
  const raw = { ...VIEWS["plan-approval-card"], planCard: { ...card(), tooBig: true, requirements: [{ text: "Existing exports still work", how: "Test: the old export test.", baseExpectation: "keeps_passing" }, { text: "Copy reads well", how: "", noCheck: "other" }, { text: "Nothing said", how: "" }] } };
  draw(view("plan-approval-card", raw));
  const rows = screen.getAllByTestId("plan-card-requirement").map(row => text(within(row).getAllByRole("cell")[2]));
  expect(rows).toEqual(["Test: the old export test. Passes today, must keep passing.", "⚠ No check planned. This will read Not proven.", "⚠ No check planned. This will read Not proven."]);
  expect(text(screen.getByTestId("plan-card-too-big"))).toBe("This plan is longer than one screen. Consider asking for it in smaller pieces.");
 });
 it("says the promise once when Code's own sentence already carries it, and leaves out a row Code did not fill", () => {
  const raw = { ...VIEWS["plan-approval-card"], planCard: { ...card(), nextStep: "After you approve, Rovara builds it. Nothing merges without you.", changes: "", wontTouch: [], cost: undefined } };
  draw(view("plan-approval-card", raw));
  expect(text(screen.getByTestId("plan-card-after"))).toBe("After you approve, Rovara builds it. Nothing merges without you.");
  expect(screen.queryByTestId("plan-card-changes")).toBeNull();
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
 it("a High risk plan asks for a line on why, and sends nothing until it is given", async () => {
  const fake = draw(view("plan-approval-card-high"));
  expect(text(screen.getByTestId("plan-card-field-reason"))).toMatch("A line on why you approve this high risk plan");
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("alert"))).toBe("Answer first: A line on why you approve this high risk plan");
  expect(pressed(fake)).toHaveLength(0);
 });
 it("sends the form's answers as the press's values: the reason, the parts left out and the run limit accepted", async () => {
  const fake = draw(view("plan-approval-card-high"));
  fireEvent.change(reason(), { target: { value: "Reviewed the risk with the team." } });
  fireEvent.click(within(screen.getByTestId("plan-card-field-left_out_ack")).getByRole("checkbox"));
  fireEvent.click(within(screen.getByTestId("plan-card-field-limit_ack")).getByRole("checkbox"));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).toMatchObject({ version: 7, values: { reason: "Reviewed the risk with the team.", left_out_ack: "yes", limit_ack: "5" } });
  expect(pressed(fake)[0]!.body).not.toHaveProperty("confirmed");
 });
 it("holds the press for the missing acceptance, naming it", async () => {
  const fake = draw(view("plan-approval-card-high"));
  fireEvent.change(reason(), { target: { value: "Reviewed." } });
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("alert"))).toBe("Answer first: Left out of this plan");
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
  fireEvent.click(within(screen.getByTestId("plan-card-field-limit_ack")).getByRole("checkbox"));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("group", { name: "Confirm Approve and build" }))).toMatch("Risk: high.");
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(2); });
  expect(pressed(fake)[1]!.body).toMatchObject({ confirmed: true, confirmDigest: DIGEST, values: { reason: "Reviewed the risk.", left_out_ack: "yes", limit_ack: "5" } });
  expect(text(await screen.findByTestId("task-view-confirm-changed"))).toBe("What you were asked to confirm has changed. Read it again.");
  expect(text(screen.getByRole("group", { name: "Confirm Approve and build" }))).toMatch("a file changed");
  // Never auto-retried: the new confirm waits for the person's yes.
  await new Promise(resolve => setTimeout(resolve, 60));
  expect(pressed(fake)).toHaveLength(2);
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(3); });
  expect(pressed(fake)[2]!.body).toMatchObject({ confirmed: true, confirmDigest: "fedcba9876543210" });
 });
 it("a plan Code asks nothing more of sends no values, and a Medium plan has no reason box", async () => {
  const fake = draw(view("plan-approval-card"));
  expect(screen.queryByTestId("plan-card-field-reason")).toBeNull();
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).not.toHaveProperty("values");
 });
 it("reads Code's form tolerantly: a malformed question drops itself, an option-less choice too", () => {
  const read = readPlanCard({ ...card(), form: [{ kind: "text", id: "reason", label: "Why", required: true }, { kind: "choice", id: "x", label: "No options", required: true, options: [] }, { kind: "radio", id: "y", label: "?" }, 7, { kind: "choice", id: "z", label: "Z", required: false, options: [{ value: "1", label: "One" }, { value: 2 }] }] })!;
  expect(read.form.map(field => field.id)).toEqual(["reason", "z"]);
  expect(read.form[1]).toMatchObject({ options: [{ value: "1", label: "One" }] });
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
  draw(view("plan-approval-card", { planCard: { willDo: "", risk: {} } }));
  expect(box().hasAttribute("data-plan-card")).toBe(false);
 });
});
