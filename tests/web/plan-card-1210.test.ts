// @vitest-environment jsdom
// ONE-PLAN 1210 and the 12-11 mocks (task-page frames 01 to 05, 10): the plan card. While a plan, design or requirements wait for approval the action box IS the card: two columns in the page's normal flow (the thing decided, and a
// decision column level with the title), each requirement numbered beside how it will be proved, "Approve" or "Approve and build", "Ask for changes", and "Nothing merges without you.". Cloud draws what Code served and computes none of it.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { PLAN_CARD_WORDS, parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { approvalFieldsOf, cardUnavailableOf, planCardOf } from "../../packages/ui/src/screens/task-view/plan-card.js";
import { bannedWordsIn } from "../../packages/ui/src/text/banned-words.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { REJECT_FIELDS, REQUEST_CHANGES_FIELDS, VIEWS } from "./support/task-view-fixtures.js";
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

describe("the card is read as Code sent it", () => {
 it("is the view's `card`, in the order sent, and only that: no card on a view without one, whatever its stage", () => {
  const read = planCardOf(view("plan-approval-card"))!;
  expect(read.label).toBe("Plan to approve");
  expect(read.requirements.map(item => item.id)).toEqual(["1", "2", "3", "4"]);
  expect(read.requirements[3]).toMatchObject({ countsWith: "1", signedIn: true, baseExpectation: "fails_today" });
  expect(read.rows.cost).toBe("About $0.40 to $0.90 of your $5.00 limit · 10 to 20 minutes");
  expect(planCardOf(view("plan-approval"))).toBeUndefined();
  expect(planCardOf(view("working"))).toBeUndefined();
 });
 it("lists the approval's inputs required first, at most five, and leaves out a pick list with nothing to pick", () => {
  const fields = [
   { id: "trust_checks", kind: "pick_many", label: "Accept", required: false, options: [{ value: "a", label: "A", selected: false }], max: 2 },
   { id: "reason", kind: "text", label: "Why", required: true },
   { id: "checks", kind: "pick_many", label: "Empty", required: true, options: [] },
   { id: "left_out_ack", kind: "tick", label: "Left out", required: true, value: "yes" },
   { id: "limit_ack", kind: "tick", label: "Limit", required: false, value: "5" },
  ];
  const read = planCardOf(view("plan-approval-card", { card: { ...card(), approval: { state: "needs_you", fields: fields } } }))!;
  expect(approvalFieldsOf(read).map(field => field.id)).toEqual(["reason", "left_out_ack", "trust_checks", "limit_ack"]);
 });
 it("says why there is no card while a document waits (Code's own sentence), and nothing for an older Code that sends none", () => {
  expect(cardUnavailableOf(view("plan-approval", { cardUnavailable: "  The plan could not be shown as a card.  " }))).toBe("The plan could not be shown as a card.");
  expect(cardUnavailableOf(view("plan-approval"))).toBeUndefined();
  expect(cardUnavailableOf(view("plan-approval-card", { cardUnavailable: "x" }))).toBeUndefined();
 });
});

describe("the card on the task page (mock 01)", () => {
 it("has the label, the title, who asked and what Rovara will do, the requirements, the facts, the decision column and the promise", () => {
  draw(view("plan-approval-card"));
  expect(text(screen.getByTestId("plan-card-label"))).toBe("Plan to approve");
  expect(text(within(box()).getByRole("heading", { level: 2 }))).toBe("Add CSV export to the orders page");
  expect(text(screen.getByTestId("plan-card-asked"))).toBe("Add a CSV export to the orders page, admins only.");
  expect(text(screen.getByTestId("plan-card-will"))).toBe("Add an Export CSV button to the orders page that downloads the table. Only admins see it.");
  expect(text(box())).toMatch("Dana asked");
  expect(text(box())).toMatch("Rovara will");
  expect(text(screen.getByTestId("plan-card-changes"))).toBe("Changes3 files: web/src/pages/Orders.tsx, web/src/lib/csv.ts, web/src/lib/csv.test.ts");
  expect(text(screen.getByTestId("plan-card-wont-touch"))).toBe("Won't touchThe refund flow · the orders API · who counts as an admin");
  expect(text(screen.getByTestId("plan-card-risk"))).toBe("RiskMedium: it changes what a role can see");
  expect(text(screen.getByTestId("fact-cost"))).toBe("Costabout $0.40 to $0.90");
  expect(text(screen.getByTestId("fact-limit"))).toBe("Limit$5.00 for this task");
  expect([...box().querySelectorAll("[data-testid=task-view-actions] [data-testid=task-view-action]")].map(button => button.textContent)).toEqual(["Approve and build", "Ask for changes"]);
  expect(text(screen.getByTestId("plan-card-after"))).toBe("After you approve, Rovara writes the code and opens a pull request. Nothing merges without you.");
  // The line under the buttons is muted, as the earlier page drew it (rv-tv-muted), not the page's full text colour.
  expect(screen.getByTestId("plan-card-after").getAttribute("style") ?? "").toMatch(/dimmed/u);
 });
 it("is one card in the page's flow: the decision column is a sibling of the list, nothing scrolls inside it, and the column comes before the list for a phone", () => {
  draw(view("plan-approval-card"));
  expect([...box().children].map(child => child.getAttribute("data-part"))).toEqual(["head", "body", "side"]);
  expect(within(box()).getByTestId("task-view-decision")).toBe(box().querySelector("[data-part=side]"));
  for (const part of [box(), ...box().children]) expect(part.getAttribute("style") ?? "", part.getAttribute("data-part") ?? "box").not.toMatch(/max-height|overflow(?:-y)?:\s*(?:auto|scroll)|position:\s*sticky/u);
 });
 it("numbers each requirement, nests a sub-requirement under its parent, and pairs each with how it will be proved (a no-check line is marked)", () => {
  draw(view("mock-01-plan-approval"));
  const rows = screen.getAllByTestId("plan-card-requirement").map(row => [...row.children].map(cell => text(cell)));
  expect(rows.map(row => row[0])).toEqual(["1", "1.1", "2", "3", "4"]);
  expect(rows[0]![2]).toBe("Signed-in browser check: opens the orders page as an admin and finds the button. Fails today, must pass after.");
  expect(screen.getAllByTestId("plan-card-requirement")[1]!.hasAttribute("data-sub")).toBe(true);
  expect(screen.getAllByTestId("plan-card-requirement")[0]!.hasAttribute("data-sub")).toBe(false);
  expect(rows[4]![2]).toBe("⚠ No check planned. The test data has 3 orders, so speed can't be measured here.");
  expect(screen.getAllByTestId("plan-card-no-check")).toHaveLength(1);
  expect(text(screen.getByTestId("plan-card-count"))).toBe("5 requirements, each with how it will be proved");
  expect(text(screen.getByTestId("plan-card-sandbox-note"))).toBe("Signed in with accounts Rovara made in its own sandbox. Not your live site.");
 });
 it("counts a negative case together with the requirement it needs", () => {
  draw(view("plan-approval-card"));
  const rows = screen.getAllByTestId("plan-card-requirement").map(row => [...row.children].map(cell => text(cell)));
  expect(rows[3]).toEqual(["4", "A member does not see the button", "Browser check on /orders: the button is not there. Counts together with 1."]);
 });
 it("the plan check says how many requirements have a check and which have none, and the price is one range", () => {
  draw(view("mock-01-plan-approval"));
  expect(text(screen.getByTestId("plan-card-banner"))).toBe("Plan check: no problems");
  expect(text(screen.getByTestId("plan-card-check"))).toMatch("4 of 5 requirements have a check.");
  expect(text(screen.getByTestId("plan-card-check"))).toMatch("Requirement 4 has no check.");
  expect(text(screen.getByTestId("fact-cost")).match(/\$/gu)).toHaveLength(2);
 });
 it("the plan check says 'passed, N notes' when it left notes, and 'no problems' only when it left none", () => {
  const withLines = (lines: Array<{ text: string; blocking: boolean }>, over: Record<string, unknown> = {}) => view("mock-01-plan-approval", { card: { ...(VIEWS["mock-01-plan-approval"]!["card"] as Record<string, unknown>), planCheck: { lines }, ...over } });
  draw(withLines([{ text: "No CI checks.", blocking: false }, { text: "A requirement is broad.", blocking: false }]));
  expect(text(screen.getByTestId("plan-card-banner"))).toBe("Plan check: passed, 2 notes");
  cleanup();
  draw(withLines([{ text: "No CI checks.", blocking: false }]));
  expect(text(screen.getByTestId("plan-card-banner"))).toBe("Plan check: passed, 1 note");
  cleanup();
  draw(view("mock-01-plan-approval"));
  expect(text(screen.getByTestId("plan-card-banner"))).toBe("Plan check: no problems");
 });
 it("says how many more requirements there are, that approving covers all of them, and the too-big sentence", () => {
  draw(view("plan-approval-card", { card: { ...card(), tooBig: true, fullCharacters: 100000, requirementsMore: 2, requirementsTotal: 6 } }));
  expect(text(screen.getByTestId("plan-card-more"))).toMatch("and 2 more.");
  expect(text(screen.getByTestId("plan-card-count"))).toBe("showing 4 of 6");
  expect(text(screen.getByTestId("plan-card-after"))).toMatch("Approving covers all 6 requirements.");
  expect(text(screen.getByTestId("plan-card-too-big"))).toBe("This plan is longer than one screen. Consider asking for it in smaller pieces.");
 });
 it("leaves out a row Code did not send, and draws the next step as Code sent it", () => {
  const raw = { ...card(), nextStep: "After you approve, Rovara moves on to the design. Nothing merges without you.", rows: { changes: "3 files", risk: "Medium: it changes what a role can see" } };
  draw(view("plan-approval-card", { card: raw }));
  expect(text(screen.getByTestId("plan-card-after"))).toBe("After you approve, Rovara moves on to the design. Nothing merges without you.");
  expect(screen.queryByTestId("plan-card-wont-touch")).toBeNull();
  expect(screen.getByTestId("plan-card-risk")).toBeTruthy();
 });
 it("has no word a person must never see, and no count headline or version number as a heading", () => {
  draw(view("plan-approval-card"));
  expect(bannedWordsIn(document.body.textContent ?? "")).toEqual([]);
  expect(text(within(box()).getByRole("heading", { level: 2 }))).not.toMatch(/files ·|Plan v\d/u);
 });
});

describe("a plan the check found problems in (mock 02)", () => {
 it("lists each problem, has no Approve, and makes Ask for changes the one primary button", () => {
  draw(view("mock-02-plan-check-blocking"));
  expect(text(screen.getByTestId("plan-card-label"))).toBe("Plan needs changes");
  expect(text(screen.getByTestId("plan-card-banner"))).toBe("Plan check: 2 problems to fix");
  expect(screen.getAllByTestId("plan-card-check")[0]!.querySelectorAll("li")).toHaveLength(2);
  expect(text(screen.getByTestId("plan-card-check"))).toMatch("A member could still export.");
  expect(within(box()).queryByRole("button", { name: /Approve/u })).toBeNull();
  expect([...box().querySelectorAll("[data-testid=task-view-actions] [data-primary]")].map(button => button.textContent)).toEqual(["Ask for changes"]);
  expect(text(screen.getByTestId("plan-card-after"))).toBe(PLAN_CARD_WORDS.blockedNextStep);
 });
 it("an approve action that came anyway is not drawn, and the button is never relabelled into one", () => {
  const sent = view("mock-02-plan-check-blocking", { action: { id: "plan.approve", label: "Approve", allowed: true } });
  draw(sent);
  expect(within(box()).queryByRole("button", { name: /Approve/u })).toBeNull();
 });
});

describe("the other documents and the reader who cannot decide (mocks 03 and 04)", () => {
 it("a requirements card says Approve, not Approve and build, and that the design is next", () => {
  draw(view("mock-03-requirements-approval"));
  expect(text(screen.getByTestId("plan-card-label"))).toBe("Requirements to approve");
  expect(text(screen.getByTestId("plan-card-banner"))).toBe("7 requirements to approve");
  expect([...box().querySelectorAll("[data-testid=task-view-actions] [data-testid=task-view-action]")].map(button => button.textContent)).toEqual(["Approve", "Ask for changes"]);
  expect(text(screen.getByTestId("plan-card-after"))).toMatch("Approving covers all 7 requirements.");
  expect(text(screen.getByTestId("plan-card-after"))).toMatch("Rovara moves on to the design.");
 });
 it("a design card says Approve and its own plan-check word", () => {
  draw(view("mock-04-design"));
  expect(text(screen.getByTestId("plan-card-label"))).toBe("Design to approve");
  expect(text(screen.getByTestId("plan-card-banner"))).toBe("Design check: no problems");
  expect(within(box()).getByRole("button", { name: /^Approve$/u })).toBeTruthy();
 });
 it("when someone else must approve the card has no Approve and says who, in Code's sentence", () => {
  draw(view("mock-04-cant-approve"));
  expect(text(screen.getByTestId("plan-card-banner"))).toBe("Waiting on Dana to approve. You can read the plan.");
  expect(within(box()).queryByRole("button", { name: /Approve/u })).toBeNull();
  expect(screen.queryByTestId("plan-card-after")).toBeNull();
  expect(within(box()).getByRole("button", { name: /Show the full plan/u })).toBeTruthy();
  cleanup();
  draw(view("plan-waiting-card"));
  expect(text(screen.getByTestId("plan-card-banner"))).toBe("Waiting on an admin to approve. You can read the plan.");
  expect(planCardOf(view("plan-waiting-card"))!.approval.state).toBe("waiting_on");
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
 it("Ask for changes opens a \"What should change?\" form in the card, sends nothing until it is answered, and then presses plan.request-changes with the reason", async () => {
  const fake = draw(view("plan-approval-card"), async request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} }));
  fireEvent.click(within(box()).getByRole("button", { name: "Ask for changes" }));
  expect(pressed(fake)).toHaveLength(0);
  // The decision is made by the action, not by a note: no message box opens under the card.
  expect(screen.queryByTestId("task-view-message")).toBeNull();
  expect(document.activeElement?.tagName).toBe("TEXTAREA");
  const why = within(screen.getByTestId("plan-card-field-changes-reason")).getByRole("textbox", { name: /What should change\?/u });
  fireEvent.click(within(box()).getByRole("button", { name: "Ask for changes" }));
  expect(text(await screen.findByRole("alert"))).toMatch("Answer first: What should change?");
  expect(pressed(fake)).toHaveLength(0);
  fireEvent.change(why, { target: { value: "Also cover cancelled orders." } });
  fireEvent.click(within(box()).getByRole("button", { name: "Ask for changes" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.path).toBe(`/v1/app/sessions/${SESSION}/actions/plan.request-changes`);
  expect(pressed(fake)[0]!.body).toMatchObject({ version: 7, values: { reason: "Also cover cancelled orders." } });
  expect(pressed(fake).some(request => request.path.endsWith("/task-messages"))).toBe(false);
 });
 it("Go back closes the Ask for changes form without sending", () => {
  const fake = draw(view("plan-approval-card"));
  fireEvent.click(within(box()).getByRole("button", { name: "Ask for changes" }));
  fireEvent.click(screen.getByTestId("plan-card-changes-cancel"));
  expect(screen.queryByTestId("plan-card-field-changes-reason")).toBeNull();
  expect(within(box()).getByRole("button", { name: "Ask for changes" })).toBeTruthy();
  expect(pressed(fake)).toHaveLength(0);
 });
 it("a button this reader may not press stays, locked with Code's reason, and shows no button Code did not send", () => {
  draw(view("plan-approval-card", { action: { id: "plan.approve", label: "Approve", allowed: false, whyNot: "A requester may not approve their own plan." }, secondary: [] }));
  expect(text(box())).toMatch("Locked: A requester may not approve their own plan.");
  expect(screen.queryByRole("button", { name: "Ask for changes" })).toBeNull();
 });
 it("draws up to three other moves, so Reject stays beside Design first (Code API 1.47), and Design first asks its confirm before it presses", async () => {
  const digest = "fedcba9876543210fedcba9876543210";
  let n = 0;
  const secondary = [{ id: "plan.request-changes", label: "Request changes", allowed: true, fields: REQUEST_CHANGES_FIELDS }, { id: "design.first", label: "Design first", allowed: true }, { id: "plan.reject", label: "Reject", allowed: true, fields: REJECT_FIELDS }];
  const fake = draw(view("plan-approval-card", { secondary }), async request => (request.method !== "POST" ? { status: 200, body: {} } : (n += 1) === 1 ? { status: 200, body: { pending: { kind: "confirm", words: "Rovara drops this plan and starts again with the design.", digest } } } : { status: 200, body: { done: true } }));
  for (const name of ["Approve and build", "Ask for changes", "Design first", "Reject"]) expect(within(box()).getByRole("button", { name })).toBeTruthy();
  fireEvent.click(within(box()).getByRole("button", { name: "Design first" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.path).toBe(`/v1/app/sessions/${SESSION}/actions/design.first`);
  fireEvent.click(await screen.findByTestId("task-view-confirm"));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(2); });
  expect(pressed(fake)[1]!.body).toMatchObject({ confirmed: true, confirmDigest: digest });
 });
 it("Reject asks why first: it sends nothing until a reason is typed, says what is missing, and sends the reason with the press", async () => {
  const secondary = [{ id: "plan.request-changes", label: "Request changes", allowed: true, fields: REQUEST_CHANGES_FIELDS }, { id: "plan.reject", label: "Reject", allowed: true, fields: REJECT_FIELDS }];
  const fake = draw(view("plan-approval-card", { secondary }), async request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} }));
  fireEvent.click(within(box()).getByRole("button", { name: "Reject" }));
  const why = within(screen.getByTestId("plan-card-field-reject-reason")).getByRole("textbox");
  fireEvent.click(within(box()).getByRole("button", { name: "Reject" }));
  expect(text(await screen.findByRole("alert"))).toMatch("Answer first: Why reject it?");
  expect(pressed(fake)).toHaveLength(0);
  fireEvent.change(why, { target: { value: "Wrong approach: use the existing export." } });
  fireEvent.click(within(box()).getByRole("button", { name: "Reject" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.path).toBe(`/v1/app/sessions/${SESSION}/actions/plan.reject`);
  expect(pressed(fake)[0]!.body).toMatchObject({ values: { reason: "Wrong approach: use the existing export." } });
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

describe("the approval's form and the confirm's digest", () => {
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
 it("a list of checks to tick (pick_many) sends the ticked values as a list, keeps the ones Code ticked, and stops at its max", async () => {
  const checks = { id: "checks", kind: "pick_many", label: "Optional checks to run", required: true, max: 2, options: [{ value: "a", label: "Lint", selected: true }, { value: "b", label: "Types", selected: false }, { value: "c", label: "Unit tests", selected: false }] };
  const fake = draw(view("plan-approval-card", { card: { ...card(), approval: { state: "needs_you", fields: [checks] } } }));
  const list = screen.getByTestId("plan-card-field-checks");
  expect(within(list).getAllByRole("checkbox").map(box => (box as HTMLInputElement).checked)).toEqual([true, false, false]);
  fireEvent.click(within(list).getByRole("checkbox", { name: /Types/u }));
  expect((within(list).getAllByRole("checkbox")[2] as HTMLInputElement).disabled).toBe(true);
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).toMatchObject({ values: { checks: ["a", "b"] } });
 });
 it("shows the confirm Code sent as lines (its title, a line per reason, its button) and the yes goes back with the digest and the same values", async () => {
  const lines = { title: "This plan is High risk", lines: ["Approving means Rovara may change how customers are charged.", "- It changes how customers are charged.", "- It touches billing/charge.ts."], button: "Approve and build", danger: true };
  let n = 0;
  const fake = draw(view("mock-05-high-risk", { card: { ...(VIEWS["mock-05-high-risk"]!["card"] as object), approval: { state: "needs_you", fields: [{ id: "reason", kind: "text", label: "A line on why you approve this high risk plan", required: true }] } } }), async request => {
   if (request.method !== "POST") return { status: 200, body: {} };
   n += 1;
   return { status: 200, body: n === 1 ? { pending: { kind: "confirm", words: "Risk: high.", digest: DIGEST, lines } } : { done: true } };
  });
  fireEvent.change(reason(), { target: { value: "Reviewed the risk." } });
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  const group = await screen.findByRole("group", { name: "Confirm Approve and build" });
  expect(text(within(group).getByTestId("task-view-confirm-lines"))).toBe("This plan is High riskApproving means Rovara may change how customers are charged.It changes how customers are charged.It touches billing/charge.ts.");
  expect(group.querySelectorAll("li")).toHaveLength(2);
  expect(group.getAttribute("data-danger")).toBe("");
  expect(within(group).getByRole("button", { name: "Go back" })).toBeTruthy();
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(2); });
  expect(pressed(fake)[1]!.body).toMatchObject({ confirmed: true, confirmDigest: DIGEST, values: { reason: "Reviewed the risk." } });
 });
 it("Go back closes the confirm and sends nothing more; a changed confirm says so and is never auto-retried", async () => {
  let n = 0;
  const fake = draw(view("plan-approval-card"), async request => {
   if (request.method !== "POST") return { status: 200, body: {} };
   n += 1;
   return { status: 200, body: { pending: { kind: "confirm", words: n === 1 ? "Risk: high." : "Risk: high, and a file changed.", digest: n === 1 ? "0123456789abcdef" : "fedcba9876543210", ...(n === 2 ? { changed: true } : {}) } } };
  });
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("group", { name: "Confirm Approve and build" }))).toMatch("Risk: high.");
  fireEvent.click(screen.getByTestId("task-view-confirm"));
  expect(text(await screen.findByTestId("task-view-confirm-changed"))).toBe("What you were asked to confirm has changed. Read it again.");
  await new Promise(resolve => setTimeout(resolve, 60));
  expect(pressed(fake)).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Go back" }));
  expect(screen.queryByRole("group", { name: "Confirm Approve and build" })).toBeNull();
  expect(pressed(fake)).toHaveLength(2);
 });
 it("approve arriving in `secondary` still goes through the form: its questions are drawn and a press is held until they are answered", async () => {
  const high = view("plan-approval-card-high");
  const moved = { ...high, action: undefined, secondary: [high.action!, ...high.secondary] } as unknown as OneTaskView;
  const fake = draw(moved);
  expect(screen.getByTestId("plan-card-field-reason")).toBeTruthy();
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("alert"))).toBe("Answer first: A line on why you approve this high risk plan");
  expect(pressed(fake)).toHaveLength(0);
 });
 it("a card that lists no field sends no values and shows no question, even for a High risk plan that leaves parts out", async () => {
  draw(view("plan-approval-card", { card: { ...card(), risk: { word: "High", reason: "x" }, notInPlan: ["Excel export: not asked for by the request"] } }));
  expect(screen.queryByTestId("plan-card-field-reason")).toBeNull();
  expect(text(screen.getByTestId("plan-card-not-in-plan"))).toMatch("Excel export: not asked for by the request");
  cleanup();
  const fake = draw(view("plan-approval-card"));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).not.toHaveProperty("values");
 });
 it("a run limit to accept is one tick that sends the `value` Code gave, never a number read out of its label", async () => {
  const limit = { id: "limit_ack", kind: "tick", label: "Accept a run limit of $7.50", required: true, value: "12.5" };
  const fake = draw(view("plan-approval-card", { card: { ...card(), approval: { state: "needs_you", fields: [limit] } } }));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  expect(text(await screen.findByRole("alert"))).toBe("Answer first: Accept a run limit of $7.50");
  fireEvent.click(within(screen.getByTestId("plan-card-field-limit_ack")).getByRole("checkbox"));
  fireEvent.click(within(box()).getByRole("button", { name: "Approve and build" }));
  await waitFor(() => { expect(pressed(fake)).toHaveLength(1); });
  expect(pressed(fake)[0]!.body).toMatchObject({ values: { limit_ack: "12.5" } });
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
  expect(mark(rows[0]!)?.getAttribute("data-permission")).toBe("not_visible");
  expect(text(mark(rows[1]!))).toContain("Is refused");
  expect(mark(rows[2]!)).toBeNull();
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

describe("a Code that does not serve the card", () => {
 it("keeps the action box with Code's headline and its own buttons", () => {
  draw(view("plan-approval"));
  expect(text(within(box()).getByRole("heading", { level: 2 }))).toBe("Approve the plan · 3 files · 2 tests + 1 picture · risk Medium · est. $0.40-0.90");
  expect([...box().querySelectorAll("[data-testid=task-view-actions] [data-testid=task-view-action]")].map(button => button.textContent)).toEqual(["Approve", "Request changes"]);
  expect(box().hasAttribute("data-plan-card")).toBe(false);
 });
 it("says so in Code's words when the card should be there and is not, and keeps the action box", () => {
  draw(view("plan-approval", { cardUnavailable: "The plan could not be shown as a card. Read it in the Plan tab." }));
  expect(text(screen.getByTestId("task-view-card-unavailable"))).toMatch("The plan could not be shown as a card. Read it in the Plan tab.");
  expect(box().hasAttribute("data-plan-card")).toBe(false);
 });
 it("keeps the action box when the card does not read", () => {
  draw(view("plan-approval-card", { card: { willDo: "", risk: {} } }));
  expect(box().hasAttribute("data-plan-card")).toBe(false);
 });
});
