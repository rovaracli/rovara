// @vitest-environment jsdom
// ONE-PLAN 1213 C6: the findings card (TODAY-AND-TASK-UX-1213 section 4.4). It is drawn only while a review's blocking findings wait; findings on the left in the merge card's frame, the decision on the right. Fix is the default, Accept
// needs a reason per finding, the primary is "Send back to fix", there is no "accept all", a security Accept adds a heading and a required tick, and only a reader Code offers the move to sees the choices (the rest see "See People").
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { findingOf, findingsOf, orderedFindings } from "../../packages/ui/src/screens/task-view/FindingsCard.js";
import { baseView } from "./support/task-view-fixtures.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(() => { cleanup();vi.unstubAllGlobals(); });
const SESSION = "ses_" + "a".repeat(20);
const SECURITY = "Security: The export endpoint returns every customer's orders without checking the caller's company. (api/export.ts:41)";
const RETRY = "The retry loop has no upper bound. (api/client.ts:112)";
const FINDINGS = { kind: "per-item", id: "findings", label: "Each blocking finding", noteMax: 1000, noteRequiredFor: "ACCEPT",
 choices: [{ value: "FIX", label: "Fix it", selected: true }, { value: "ACCEPT", label: "Accept it (needs a reason)" }],
 items: [{ id: "f2", text: RETRY, role: "CODE" }, { id: "f1", text: SECURITY, role: "SECURITY" }] };
const CLOSE = { id: "task.close", label: "Close the task", allowed: true, confirm: "Close this task? Nothing more runs on it." };
const DECIDERS = "Abhi (the task's owner) or a co-owner";
const stopped = (over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({
 ...baseView, stage: "proof", status: "needs_you", move: { who: "you" }, wait: { code: "REVIEW_FINDINGS" }, headline: "A review found something for you to decide.", deciders: DECIDERS,
 action: { id: "findings.resolve", label: "Resolve findings", allowed: true, fields: [FINDINGS] }, secondary: [CLOSE], ...over });
 if (read === undefined) throw new Error("does not read");return read; };
type Answer = { status: number; body: unknown };
function draw(shown: OneTaskView, reply: (request: { method: string; path: string; body?: unknown }) => Answer = request => ({ status: 200, body: request.method === "POST" ? { done: true } : {} })) {
 const fake = fakeHost(async request => reply(request)), client = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-13T20:00:00.000Z") })))));
 return { fake, ui };
}
const posts = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST" && request.path.includes("/actions/"));
const box = () => screen.getByTestId("task-view-box");
const choiceOf = (id: string) => within(document.querySelector<HTMLElement>(`[data-testid=finding-choice][data-finding=${id}]`)!);
const phone = () => vi.stubGlobal("matchMedia", (query: string) => ({ matches: /max-width:\s*(\d+)px/u.test(query) && Number(/max-width:\s*(\d+)px/u.exec(query)![1]) >= 640, media: query, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined }));

describe("the card is for findings only", () => {
 it("reads Code's per-item form: security first, the marks split off each line, where it is on its own line", () => {
  const found = findingsOf(stopped())!;
  expect(found.action.id).toBe("findings.resolve");
  expect(findingOf(found.field!.items[1]!)).toEqual({ id: "f1", review: "security", text: "The export endpoint returns every customer's orders without checking the caller's company.", where: "api/export.ts:41" });
  expect(findingOf({ id: "x", text: "Looks odd (see above)" })).toEqual({ id: "x", review: "other", text: "Looks odd (see above)" });
  expect(orderedFindings(found.field!.items).map(finding => finding.id)).toEqual(["f1", "f2"]);
 });
 it("draws the evidence once on the left, grouped by review with numbers, and the decision in the right column", () => {
  draw(stopped());
  expect(box().hasAttribute("data-findings")).toBe(true);
  expect(within(box()).getByRole("heading", { level: 2 }).textContent).toBe("The reviews found 2 problems Rovara couldn't fix by itself.");
  const list = screen.getByTestId("findings-list");
  const groups = [...list.querySelectorAll("section")].map(section => section.getAttribute("aria-label"));
  expect(groups).toEqual(["Security review", "Code review"]);
  const lines = within(list).getAllByTestId("finding").map(line => line.textContent);
  expect(lines[0]).toMatch(/^1\. The export endpoint returns every customer's orders/u);
  expect(lines[0]).toContain("api/export.ts:41");
  expect(lines[1]).toMatch(/^2\. The retry loop has no upper bound\./u);
  // Each finding appears once on the card (the decision column names it by number and a short clip only).
  expect(within(box()).getAllByText(/retry loop has no upper bound/u)).toHaveLength(2);
  const side = screen.getByTestId("task-view-decision");
  expect(within(side).getAllByRole("radiogroup")).toHaveLength(2);
 });
 it("is not drawn without findings: another wait, or no findings move, keeps the ordinary action box, and there is no Findings tab", () => {
  draw(stopped({ wait: { code: "CHECKS_FAILING" } }));
  expect(box().hasAttribute("data-findings")).toBe(false);
  expect(screen.queryByTestId("findings-list")).toBeNull();
  expect(screen.queryByRole("tab", { name: /findings/iu })).toBeNull();
  cleanup();
  draw(stopped({ action: undefined, secondary: [CLOSE] }));
  expect(box().hasAttribute("data-findings")).toBe(false);
 });
});

describe("the decision", () => {
 it("starts with every finding on Fix it, has no accept-all, and locks the two buttons for what is not true yet", () => {
  draw(stopped());
  for (const id of ["f1", "f2"]) expect(choiceOf(id).getByRole<HTMLInputElement>("radio", { name: "Fix it" }).checked).toBe(true);
  expect(screen.queryByText(/accept all/iu)).toBeNull();
  const send = within(screen.getByTestId("task-view-decision")).getByRole<HTMLButtonElement>("button", { name: "Send back to fix" });
  expect(send.disabled).toBe(false);
  // Accept and continue waits for a finding set to Accept, and says so.
  const accept = within(screen.getByTestId("task-view-decision")).getByRole<HTMLButtonElement>("button", { name: "Accept and continue" });
  expect(accept.disabled).toBe(true);
  expect(accept.closest("span")!.textContent).toContain("Choose Accept for at least one finding to accept and continue.");
 });
 it("Send back to fix sends every finding as Fix, once, to the action door", async () => {
  const { fake } = draw(stopped());
  fireEvent.click(screen.getByRole("button", { name: "Send back to fix" }));
  await waitFor(() => { expect(posts(fake)).toHaveLength(1); });
  expect(posts(fake)[0]!.path).toBe(`/v1/app/sessions/${SESSION}/actions/findings.resolve`);
  expect(posts(fake)[0]!.body).toMatchObject({ values: { f1: "FIX", f2: "FIX" } });
  expect(JSON.stringify(posts(fake)[0]!.body)).not.toContain("#note");
 });
 it("Accept needs a reason: the field says so and is marked invalid once the person tried, and nothing is sent until it is given", async () => {
  const { fake } = draw(stopped());
  fireEvent.click(choiceOf("f2").getByRole("radio", { name: /^Accept it/u }));
  const reason = choiceOf("f2").getByRole<HTMLTextAreaElement>("textbox");
  expect(choiceOf("f2").getByText("Why accept finding 2?").parentElement!.textContent).toContain("(required)");
  expect(reason.getAttribute("aria-invalid")).not.toBe("true");
  // Send back is locked while a finding is set to Accept, so a choice is never silently dropped.
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Send back to fix" }).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Accept and continue" }));
  expect((await screen.findAllByRole("alert")).map(alert => alert.textContent).join(" ")).toMatch("Say why: The retry loop has no upper bound.");
  expect(choiceOf("f2").getByRole("textbox").getAttribute("aria-invalid")).toBe("true");
  expect(choiceOf("f2").getByText("Give a reason for each finding you accept.")).toBeTruthy();
  expect(posts(fake)).toHaveLength(0);
 });
 it("accepting a code finding with a reason sends the choices and the note, then Code's own confirm is drawn in the right column and its yes goes with its digest", async () => {
  const digest = "ab".repeat(16);
  const { fake } = draw(stopped(), request => request.method === "POST" && (request.body as { confirmed?: boolean }).confirmed !== true
   ? { status: 200, body: { pending: { kind: "confirm", digest, words: "x", lines: { title: "Accept these findings", lines: ["These findings will no longer block the pull request:", "- The retry loop has no upper bound. (reason: Tracked in LIN-482.)", "The pull request can open with them. The reasons go in its description."], button: "Accept and continue", danger: true } } } }
   : { status: 200, body: request.method === "POST" ? { done: true } : {} });
  fireEvent.click(choiceOf("f2").getByRole("radio", { name: /^Accept it/u }));
  fireEvent.change(choiceOf("f2").getByRole("textbox"), { target: { value: "Tracked in LIN-482." } });
  expect(screen.getByTestId("findings-mixed").textContent).toBe("The other 1 will be sent back to fix.");
  fireEvent.click(screen.getByRole("button", { name: "Accept and continue" }));
  const confirm = await screen.findByTestId("task-view-confirm-box");
  expect(screen.getByTestId("task-view-decision").contains(confirm)).toBe(true);
  expect(within(confirm).getByText("Accept these findings")).toBeTruthy();
  expect(confirm.textContent).toContain("The retry loop has no upper bound.");
  expect(posts(fake)[0]!.body).toMatchObject({ values: { f1: "FIX", f2: "ACCEPT", "f2#note": "Tracked in LIN-482." } });
  fireEvent.click(within(confirm).getByTestId("task-view-confirm"));
  await waitFor(() => { expect(posts(fake)).toHaveLength(2); });
  expect(posts(fake)[1]!.body).toMatchObject({ confirmed: true, confirmDigest: digest, values: { f2: "ACCEPT", "f2#note": "Tracked in LIN-482." } });
 });
});

const TICK = { kind: "choice", id: "security_ack", label: "I have read this security finding and I accept the risk for this change", required: true, checkbox: true, heading: "You are accepting a security finding", lines: ["- The export endpoint returns every customer's orders without checking the caller's company. (reason: Known.)"], options: [{ value: "accept_risk", label: "I have read this security finding and I accept the risk for this change" }] };
const DIGEST = "cd".repeat(16);
/** Code's door as it answers an accept of a security finding: the first press is held for a confirm whose form adds the tick (K5); the yes comes back with the digest and the tick, and Code does it. */
const codeDoor = (done: (body: Record<string, unknown>) => void = () => undefined) => (request: { method: string; path: string; body?: unknown }): Answer => {
 if (request.method !== "POST") return { status: 200, body: {} };
 const body = request.body as Record<string, unknown>, values = (body["values"] ?? {}) as Record<string, unknown>;
 if (body["confirmed"] !== true) return { status: 200, body: { pending: { kind: "confirm", digest: DIGEST, words: "x", lines: { title: "Accept these findings", lines: ["These findings will no longer block the pull request:", "- The export endpoint returns every customer's orders without checking the caller's company. (reason: Known.)", "Your name and reason are recorded on the task and in the pull request."], button: "Accept and continue", danger: true }, fields: [FINDINGS, TICK] } } };
 if (values["security_ack"] !== "accept_risk") return { status: 409, body: { error: { code: "NEEDS_INPUT", message: "tick that you have read the security finding and accept the risk" } } };
 done(body);return { status: 200, body: { done: true } };
};
describe("a security finding", () => {
 it("a reason typed for a finding that was set back to Fix is not sent", async () => {
  const { fake } = draw(stopped());
  // f2 gets a reason, then goes back to Fix: its hidden reason must not travel with the press for f1.
  fireEvent.click(choiceOf("f2").getByRole("radio", { name: /^Accept it/u }));
  fireEvent.change(choiceOf("f2").getByRole("textbox"), { target: { value: "Hidden reason." } });
  fireEvent.click(choiceOf("f2").getByRole("radio", { name: "Fix it" }));
  fireEvent.click(choiceOf("f1").getByRole("radio", { name: /^Accept it/u }));
  fireEvent.change(choiceOf("f1").getByRole("textbox"), { target: { value: "Known." } });
  fireEvent.click(screen.getByRole("button", { name: "Accept and continue" }));
  await waitFor(() => { expect(posts(fake)).toHaveLength(1); });
  expect(posts(fake)[0]!.body).toMatchObject({ values: { f1: "ACCEPT", "f1#note": "Known.", f2: "FIX" } });
  expect(JSON.stringify(posts(fake)[0]!.body)).not.toContain("Hidden reason.");
  expect(JSON.stringify(posts(fake)[0]!.body)).not.toContain("f2#note");
 });
 it("accepts through Code's door: the card says what is accepted, draws no tick of its own, and Code's tick (asked in its confirm) is required and sent", async () => {
  const done = vi.fn();
  const { fake } = draw(stopped(), codeDoor(done));
  expect(screen.queryByTestId("findings-security")).toBeNull();
  fireEvent.click(choiceOf("f1").getByRole("radio", { name: /^Accept it/u }));
  fireEvent.change(choiceOf("f1").getByRole("textbox"), { target: { value: "Known." } });
  const block = screen.getByTestId("findings-security");
  expect(within(block).getByText("You are accepting a security finding")).toBeTruthy();
  expect(block.textContent).toContain("Known.");
  expect(block.textContent).toContain("Your name and reason are recorded on the task and in the pull request.");
  // The page draws no tick: only Code's, once Code holds the press for it.
  expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Accept and continue" }));
  const confirm = await screen.findByTestId("task-view-confirm-box");
  expect(posts(fake)).toHaveLength(1);
  expect(posts(fake)[0]!.body).toMatchObject({ values: { f1: "ACCEPT", "f1#note": "Known.", f2: "FIX" } });
  expect(JSON.stringify(posts(fake)[0]!.body)).not.toContain("security_ack");
  // Code's own form is drawn once: its heading and its tick, no second copy of the findings' choices.
  const ticks = within(confirm).getAllByRole<HTMLInputElement>("checkbox");
  expect(ticks).toHaveLength(1);
  expect(confirm.textContent).toContain("You are accepting a security finding");
  expect(within(confirm).queryAllByRole("radio")).toHaveLength(0);
  expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  // Yes without the tick is not sent.
  fireEvent.click(within(confirm).getByTestId("task-view-confirm"));
  expect((await screen.findAllByRole("alert")).map(alert => alert.textContent).join(" ")).toMatch(/Answer first/u);
  expect(done).not.toHaveBeenCalled();
  fireEvent.click(ticks[0]!);
  await waitFor(() => { expect(posts(fake).length).toBeGreaterThan(1); });
  const yes = await screen.findByTestId("task-view-confirm");
  await waitFor(() => { expect((yes as HTMLButtonElement).disabled).toBe(false); });
  fireEvent.click(yes);
  await waitFor(() => { expect(done).toHaveBeenCalledTimes(1); });
  expect(done.mock.calls[0]![0]).toMatchObject({ confirmed: true, confirmDigest: DIGEST, values: { f1: "ACCEPT", "f1#note": "Known.", f2: "FIX", security_ack: "accept_risk" } });
 });
 it("Code's tick starts unticked in its confirm, and nothing is done until it is ticked", async () => {
  const done = vi.fn();
  draw(stopped(), codeDoor(done));
  fireEvent.click(choiceOf("f1").getByRole("radio", { name: /^Accept it/u }));
  fireEvent.change(choiceOf("f1").getByRole("textbox"), { target: { value: "Known." } });
  fireEvent.click(screen.getByRole("button", { name: "Accept and continue" }));
  const confirm = await screen.findByTestId("task-view-confirm-box");
  expect(within(confirm).getByRole<HTMLInputElement>("checkbox").checked).toBe(false);
  expect(done).not.toHaveBeenCalled();
 });
 it("uses a tick Code sends with the move instead of drawing its own, and checks it", async () => {
  // Code's input kinds are text, choice, pick-many and per-item: a choice with one option is the tick (form-spec.ts).
  const tick = { kind: "choice", id: "accept_security", label: "Accept the security finding", required: true, options: [{ value: "accepted", label: "I have read this security finding and I accept the risk for this change" }] };
  const { fake } = draw(stopped({ action: { id: "findings.resolve", label: "Resolve findings", allowed: true, fields: [FINDINGS, tick] } }));
  fireEvent.click(choiceOf("f1").getByRole("radio", { name: /^Accept it/u }));
  fireEvent.change(choiceOf("f1").getByRole("textbox"), { target: { value: "Known." } });
  expect(within(screen.getByTestId("findings-security")).queryByRole("checkbox")).toBeNull();
  expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Accept and continue" }));
  expect((await screen.findAllByRole("alert")).map(alert => alert.textContent).join(" ")).toMatch(/Answer first/u);
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Accept and continue" }));
  await waitFor(() => { expect(posts(fake)).toHaveLength(1); });
  expect(posts(fake)[0]!.body).toMatchObject({ values: { f1: "ACCEPT", accept_security: "accepted" } });
 });
});

describe("a reader who may not accept", () => {
 it("sees Code's sentence and no choices when Code offers no findings move, with See People opening the People tab", async () => {
  draw(stopped({ action: undefined, move: { who: "person", person: { id: "d-abhi", name: "Abhi" } }, secondary: [] }), request => request.path.endsWith("/people") ? { status: 200, body: { people: { revision: 1, orphaned: false, canManage: false, canTakeOwnership: false, people: [{ personId: "22222222-2222-4222-8222-222222222222", name: "Abhi", role: "owner", you: false, effectiveRole: "owner" }] } } } : { status: 200, body: {} });
  expect(screen.queryAllByRole("radio")).toHaveLength(0);
  expect(screen.queryByRole("button", { name: /Accept|Send back/u })).toBeNull();
  expect(screen.getByTestId("task-view-deciders").textContent).toContain(DECIDERS);
  fireEvent.click(screen.getByTestId("findings-see-people"));
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByRole("tab", { name: "People", selected: true })).toBeTruthy();
  expect((await within(dialog).findByTestId("people-read-only")).textContent).toBe("Only an owner of this task can change who is on it.");
 });
 it("when Code sends the move but not allowed, the findings are read and the right column says who decides, with See People", () => {
  draw(stopped({ action: { id: "findings.resolve", label: "Resolve findings", allowed: false, whyNot: "Only the task's owner can resolve these findings.", fields: [FINDINGS] }, move: { who: "person", person: { id: "d-abhi", name: "Abhi" } } }));
  expect(within(screen.getByTestId("findings-list")).getAllByTestId("finding")).toHaveLength(2);
  expect(screen.queryAllByRole("radio")).toHaveLength(0);
  expect(screen.queryByRole("button", { name: /Accept|Send back/u })).toBeNull();
  expect(screen.getByTestId("findings-waiting").textContent).toBe("Only the task's owner can resolve these findings.");
  expect(screen.getByTestId("findings-see-people")).toBeTruthy();
 });
});

describe("phone and accessibility", () => {
 it("on a phone the findings come first and each has its own choice directly under it, then the buttons", () => {
  phone();
  draw(stopped());
  expect(box().hasAttribute("data-two-column")).toBe(false);
  const list = screen.getByTestId("findings-list");
  const rows = within(list).getAllByTestId("finding");
  expect(rows).toHaveLength(2);
  // Each finding and its own choice sit in one block: the choice is not in a far column.
  for (const row of rows) expect(row.parentElement!.querySelectorAll("[data-testid=finding-choice]")).toHaveLength(1);
  expect(within(list).getAllByTestId("finding-choice")).toHaveLength(2);
  const buttons = screen.getByRole("button", { name: "Send back to fix" });
  expect(list.compareDocumentPosition(buttons) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 });
 it("each finding's choices are a labelled radio group, the reason is tied to its finding, and the card has no axe violations (with a security accept open)", async () => {
  const { ui } = draw(stopped());
  const groups = screen.getAllByRole("radiogroup");
  expect(groups.map(group => group.getAttribute("aria-labelledby") !== null || group.getAttribute("aria-label") !== null)).toEqual([true, true]);
  fireEvent.click(choiceOf("f1").getByRole("radio", { name: /^Accept it/u }));
  fireEvent.click(screen.getByRole("button", { name: "Accept and continue" }));
  await screen.findAllByRole("alert");
  await act(async () => { await expectNoAxeViolations(ui.container); });
 });
});
