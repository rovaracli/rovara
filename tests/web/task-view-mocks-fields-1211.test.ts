// @vitest-environment jsdom
// ONE-PLAN 1210 mocks, Code's 12-11 contract fields (Code lane M, 4937f770a): what the merge asks of a person (`mergeApproval`), the proof summary, "Approved by", who may decide, the queue, a stop's short words and tries, and a picture's trace.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { PlanCardBox } from "../../packages/ui/src/screens/task-view/PlanCard.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const view = (name: string, over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS[name], ...over });if (read === undefined) throw new Error(name + " does not read");return read; };
function draw(shown: OneTaskView) {
 const fake = fakeHost(async () => ({ status: 200, body: {} })), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-11T20:00:00.000Z") } as never)))));
 return fake;
}
const posts = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST");
const MERGE_FIELDS = [{ id: "accept_unchecked", kind: "tick", label: "I accept that 1 requirement couldn't be checked", required: true, value: "1" }];

describe("Code's 12-11 fields on the task page", () => {
 it("a merge with a requirement that couldn't be checked sends the count the person saw, only after the tick", async () => {
  const fake = draw(view("mock-06-ready-to-merge", { mergeApproval: { couldNotCheck: 1, failed: 0, fields: MERGE_FIELDS } }));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe("Answer first: I accept that 1 requirement couldn't be checked");
  expect(posts(fake).filter(request => request.path.includes("/actions"))).toHaveLength(0);
  fireEvent.click(within(screen.getByTestId("merge-field-accept_unchecked")).getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  fireEvent.click(await screen.findByTestId("task-view-confirm"));
  await waitFor(() => { expect(posts(fake).some(request => JSON.stringify(request.body).includes("accept_unchecked"))).toBe(true); });
  expect(JSON.stringify(posts(fake).at(-1)!.body)).toMatch(/"accept_unchecked":"1"/u);
 });
 it("a no-CI repo's check that couldn't run is listed above the same tick, and the tick sends both counts", async () => {
  const lines = ["The test suite couldn't run (missing DATABASE_URL)."];
  const fake = draw(view("mock-06-ready-to-merge", { mergeApproval: { couldNotCheck: 0, failed: 0, fields: [{ id: "accept_unchecked", kind: "tick", label: "I accept merging without it", required: true, value: "1", lines }] } }));
  const box = within(screen.getByTestId("merge-field-accept_unchecked"));
  expect(box.getAllByRole("listitem").map(item => item.textContent)).toEqual(lines);
  expect(screen.getByTestId("merge-field-accept_unchecked").textContent).toContain("I accept merging without it");
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe("Answer first: I accept merging without it");
  expect(posts(fake).filter(request => request.path.includes("/actions"))).toHaveLength(0);
  fireEvent.click(box.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  fireEvent.click(await screen.findByTestId("task-view-confirm"));
  await waitFor(() => { expect(posts(fake).some(request => JSON.stringify(request.body).includes("accept_unchecked"))).toBe(true); });
  expect(JSON.stringify(posts(fake).at(-1)!.body)).toMatch(/"accept_unchecked":"1"/u);
 });
 it("two checks with the same words are two lines (a shared label never folds one away)", () => {
  const lines = ["Tests couldn't run (missing DATABASE_URL).", "Tests couldn't run (missing DATABASE_URL)."];
  const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
  draw(view("mock-06-ready-to-merge", { mergeApproval: { couldNotCheck: 0, failed: 0, fields: [{ id: "accept_unchecked", kind: "tick", label: "I accept merging without them", required: true, value: "2", lines }] } }));
  expect(within(screen.getByTestId("merge-field-accept_unchecked")).getAllByRole("listitem")).toHaveLength(2);
  expect(errors.mock.calls.flat().join(" ")).not.toMatch(/same key/u);
  errors.mockRestore();
 });
 it("a repo with CI (no lines) or a proof with nothing to accept draws no tick and no list", () => {
  draw(view("mock-06-ready-to-merge", { mergeApproval: { couldNotCheck: 0, failed: 0, fields: [] } }));
  expect(screen.queryByTestId("merge-form")).toBeNull();
  expect(screen.queryByTestId("merge-field-accept_unchecked")).toBeNull();
 });
 it("a failed requirement needs a reason of at least ten characters, and Code's Ask Rovara to fix action is the button", async () => {
  const fix = { id: "task.request-changes", label: "Ask Rovara to fix", allowed: true };
  const fake = draw(view("mock-06-ready-to-merge", { mergeApproval: { couldNotCheck: 0, failed: 1, fields: [{ id: "failed_reason", kind: "text", label: "Why?", required: true, min: 10 }], askToFix: fix } }));
  expect(within(screen.getByTestId("merge-form")).getByRole("button", { name: "Ask Rovara to fix" })).toBeTruthy();
  const reason = within(screen.getByTestId("merge-field-failed_reason")).getByRole("textbox");
  fireEvent.change(reason, { target: { value: "too short" } });
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe("Say a little more (at least 10 characters): Why?");
  fireEvent.change(reason, { target: { value: "Known flaky export test; fixed in the next change." } });
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  fireEvent.click(await screen.findByTestId("task-view-confirm"));
  await waitFor(() => { expect(posts(fake).some(request => JSON.stringify(request.body).includes("failed_reason"))).toBe(true); });
 });
 it("draws the proof summary sentence, who approved, who may decide, the queue and a stop's short words and tries", () => {
  draw(view("mock-06-ready-to-merge", {
   deciders: "Dana (who asked), a project maintainer or a company admin", approvedBy: { by: { id: "u1", name: "Priya" }, at: "2026-12-11T19:00:00.000Z" }, queue: { place: 2, words: "Queued: number 2 in line" },
   proof: { ...VIEWS["mock-06-ready-to-merge"]!["proof"] as object, summary: { counts: { total: 5, proven: 4, notProven: 0, couldNotCheck: 1, failed: 0 }, safe: "Look before you merge: 4 of 5 requirements proven; 1 couldn't be checked.", tone: "check" } },
  }));
  expect(screen.getByTestId("task-view-proof-summary").textContent).toMatch("Look before you merge");
  expect(screen.getByTestId("task-view-approved-by").textContent).toBe("Approved by Priya");
  expect(screen.getByTestId("task-view-deciders").textContent).toMatch("a project maintainer or a company admin");
  expect(screen.getByTestId("task-view-queue").textContent).toBe("Queued: number 2 in line");
 });
 it("a stop's kicker carries its short words and its tried lines replace the attempts line", () => {
  const stopped = VIEWS["mock-09-stopped"]!;
  draw(view("mock-09-stopped", { stop: { ...(stopped["stop"] as object), short: "a check still fails", tried: ["Rovara tried 3 times."] } }));
  expect(screen.getByTestId("task-view-kicker").textContent).toBe("Stopped: a check still fails");
  expect(screen.getByTestId("task-view-stop").textContent).toMatch("Rovara tried 3 times.");
 });
});

describe("a plan waiting for a company admin (placeholder fields, lane m2/op-admin-needsyou-1211)", () => {
 const remind = { id: "task.remind-admins", label: "Remind the admins", allowed: true };
 const waitingView = (lastRemindedAt?: string, allowed = true) => {
  const shown = view("mock-04-cant-approve", { secondary: [{ ...remind, allowed, ...(allowed ? {} : { whyNot: "You reminded them a moment ago. Try again in an hour." }) }], adminWait: { words: "Waiting for a company admin to approve. This plan is over your company's spending limit for one task.", admins: ["Dana", "Sam", "Lee", "Kim", "Pat"], moreAdmins: 3, adminsLine: "Dana, Sam, Lee, Kim, Pat and 3 more", taskLink: "https://app.example.test/tasks/t1", ...(lastRemindedAt === undefined ? {} : { lastRemindedAt }) } });
  return { shown, card: shown.card! };
 };
 const drawWait = (props: ReturnType<typeof waitingView>) => {
  const fake = fakeHost(async () => ({ status: 200, body: {} })), client = createQueryClient();
  const presser = { press: vi.fn(async () => ({ done: true })) } as never;
  renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(PlanCardBox, { view: props.shown, card: props.card, presser, onWords: () => undefined, onFullPlan: () => undefined })))));
 };
 it("says why, names up to five admins and how many more, and copies the task link", async () => {
  const written: string[] = [];
  Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text: string) => { written.push(text); } }, configurable: true });
  drawWait(waitingView());
  expect(screen.getByTestId("plan-card-banner").textContent).toBe("Waiting for a company admin to approve. This plan is over your company's spending limit for one task.");
  expect(screen.getByTestId("plan-card-admins").textContent).toBe("Admins: Dana, Sam, Lee, Kim, Pat and 3 more");
  fireEvent.click(screen.getByTestId("plan-card-copy-link"));
  await waitFor(() => { expect(screen.getByTestId("plan-card-copy-link").textContent).toBe("Link copied"); });
  expect(written).toEqual(["https://app.example.test/tasks/t1"]);
  expect(screen.getAllByRole("button", { name: "Remind the admins" })).toHaveLength(1);
  expect(screen.queryByRole("button", { name: /Approve/u })).toBeNull();
 });
 it("after a reminder the button says Reminded and, when Code refuses another, stays locked", () => {
  drawWait(waitingView(new Date(Date.now() - 5 * 60_000).toISOString(), false));
  const button = screen.getByRole("button", { name: /^Reminded/u });
  expect(button.textContent).toMatch(/^Reminded 5 min/u);
  expect((button as HTMLButtonElement).disabled || button.getAttribute("aria-disabled") === "true").toBe(true);
 });
 it("an older Code that sends no admin wait keeps the plain waiting sentence", () => {
  const plain = view("mock-04-cant-approve");
  drawWait({ shown: plain, card: plain.card! });
  expect(screen.queryByTestId("plan-card-admin-wait")).toBeNull();
  expect(screen.getByTestId("plan-card-banner").textContent).toMatch(/^Waiting|Dana/u);
 });
});
