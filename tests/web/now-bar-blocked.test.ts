// @vitest-environment jsdom
// W-STOP (G1206-281, 269, 270): the Now bar's card for a blocked task says why it stopped and what to do, from Code's stop record (its goldens, copied from the Code lane), and never only "Needs a person.".
// A task paused at its limit is not failed: no "Try again" beside "Keep going". Dollar figures are not shown to a reader who cannot see money.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { SESSION_POLL_MS, SessionStreamScreen, workflowIsOpen } from "../../packages/ui/src/screens/session/stream/SessionStreamScreen.js";
import { NO_REASON_WORDS, STOP_KINDS, stopRecordOf } from "../../packages/ui/src/screens/session/stop-record.js";
import { CANCELLED_WORDS, taskEnding } from "../../packages/ui/src/screens/session/TaskEndedNotice.js";
import { reviewPanelFacts } from "../../packages/ui/src/screens/session/ReviewChoices.js";
import type { ReadTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { meFixture } from "./support/fixtures.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";
import { workspaceFixture, workspaceWorkflow } from "./support/workspace-fixture.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { blockedByFindings, FINDINGS } from "./support/review-fixture.js";

const DIR = join(process.cwd(), "tests/fixtures/code-goldens/blocked-record");
const goldens = Object.fromEntries(readdirSync(DIR).filter(name => name.endsWith(".json")).map(name => [name.replace(/\.json$/u, ""), JSON.parse(readFileSync(join(DIR, name), "utf8")) as Record<string, unknown>]));

type Session = ReturnType<typeof workspaceFixture>;
function mount(first: Session) {
 let live = first;
 const f = fakeHost(async r => {
  if (r.path === "/v1/app/me") return { status: 200, body: meFixture() };
  if (r.path.endsWith("/presence")) return { status: 200, body: { viewingNow: [] } };
  if (r.path.endsWith("/messages")) return { status: 200, body: { messages: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/events")) return { status: 200, body: { events: [] } };
  if (r.path.split("?", 1)[0]!.endsWith("/activity")) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  if (r.path === "/v1/app/decisions") return { status: 404, body: {} };
  return { status: 200, body: { session: live } };
 });
 const query = createQueryClient(), router = createMemoryRouter([{ path: "/s/:id", element: h(SessionStreamScreen, {}) }], { initialEntries: ["/s/" + SESSION_FIXTURE_ID] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(RouterProvider, { router }) }) }));
 return { ...f, query, set(next: Session) { live = next; }, close() { ui.unmount();router.dispose();query.clear(); } };
}
const blockedSession = (blocked: Record<string, unknown> | undefined, extra: { status?: string; stage?: string; stop?: { limit: string }; actions?: string[]; taskStatus?: string; sessionStatus?: string } = {}) =>
 workspaceFixture({ status: (extra.sessionStatus ?? "needs_person") as never, you: { ...workspaceFixture().you, actions: (extra.actions ?? ["retry", "close"]) as never } }, {
  status: extra.taskStatus ?? "RUNNING", ...(blocked === undefined ? {} : { blocked }),
  workflow: { ...workspaceWorkflow(), state: "BLOCKED", stage: extra.stage ?? "PLAN", revision: 16, blockReason: "the plan was not usable", ...(extra.stop === undefined ? {} : { stop: extra.stop }) },
 });

it("Code's goldens cover every kind of stop this build knows", () => {
 expect(Object.keys(goldens).sort()).toEqual([...STOP_KINDS].filter(kind => kind !== "check_disputed").sort());
});

for (const [kind, golden] of Object.entries(goldens)) it(`the card for a ${kind} stop shows Code's reason and next step, never only the status word`, async () => {
 const f = mount(blockedSession(golden, { stage: kind === "review_block" ? "REVIEW" : kind === "checks_failed" ? "VERIFY" : "PLAN", ...(kind === "paused_at_limit" ? { stop: { limit: "keep_going" }, sessionStatus: "paused", taskStatus: "FAILED", actions: ["close"] } : {}) }));
 const bar = await screen.findByTestId("now-blocked");
 // A task paused at its limit says why once: the notice at the top carries Code's reason and next step, the bar keeps its title, who can answer and its buttons.
 const says = kind === "paused_at_limit" ? await screen.findByTestId("task-ended-notice") : bar;
 expect(within(says).getByTestId(kind === "paused_at_limit" ? "task-blocked-reason" : "now-blocked-reason").textContent).toBe(golden["reason"]);
 expect(within(says).getByTestId(kind === "paused_at_limit" ? "task-blocked-next" : "now-blocked-next").textContent).toBe(golden["next"]);
 if (kind === "paused_at_limit") { expect(within(bar).queryByTestId("now-blocked-reason")).toBeNull();expect(within(bar).queryByTestId("now-blocked-next")).toBeNull(); }
 expect(screen.getByTestId("session-dock").textContent).not.toMatch(/^Needs a person\.?$/u);
 if (kind === "plan_format") expect(within(screen.getByTestId("now-blocked-actions")).getAllByRole("button")[0]!.textContent).toBe("Retry planning");
 f.close();
});

it("every kind reads to a non-empty reason, whatever Code sent (a record with no reason falls back to the workflow's own words, then to a plain sentence)", () => {
 for (const kind of STOP_KINDS) {
  const task = { status: "RUNNING", workflow: { state: "BLOCKED", stage: "PLAN" }, blocked: { kind } };
  expect(stopRecordOf(task)!.reason).toBe(kind === "paused_at_limit" ? "This task is paused at its limit." : NO_REASON_WORDS);
  expect(stopRecordOf({ ...task, workflow: { ...task.workflow, blockReason: "the build step ran out of time" } })!.reason).toBe("The build step ran out of time.");
 }
 expect(stopRecordOf({ status: "RUNNING", workflow: { state: "BLOCKED" }, blocked: { reason: "   " } })!.reason).toBe(NO_REASON_WORDS);
 expect(stopRecordOf({ status: "CLOSED", workflow: { state: "BLOCKED" } })).toBeUndefined();
 expect(stopRecordOf({ status: "RUNNING", workflow: { state: "RUNNING" } })).toBeUndefined();
});

it("an older Code with no kind, primary or detail still reads: reason, next and moves as sent", () => {
 const stop = stopRecordOf({ status: "RUNNING", workflow: { state: "BLOCKED" }, blocked: { reason: "The check \"npm test\" failed.", next: "Retry this step.", actions: ["step.retry"], failedCheck: { name: "npm test", output: "1 failing" } } })!;
 expect(stop).toMatchObject({ kind: undefined, reason: "The check \"npm test\" failed.", actions: ["step.retry"], detail: [{ label: "npm test", output: "1 failing" }], paused: false });
 expect(stopRecordOf({ status: "RUNNING", workflow: { state: "BLOCKED" }, blocked: { reason: "x", kind: "a_kind_from_the_future", primary: 3, detail: "no", keepGoing: [] } })).toMatchObject({ kind: undefined, actions: [], detail: [] });
});

it("a blocked task with no `blocked` from Code shows the workflow's own block reason on the card", async () => {
 const f = mount(blockedSession(undefined));
 expect((await screen.findByTestId("now-blocked-reason")).textContent).toBe("The plan was not usable.");
 f.close();
});

it("the card's Retry button is the page's own Retry, primary first, and Close follows", async () => {
 const f = mount(blockedSession(goldens["plan_format"]));
 const actions = await screen.findByTestId("now-blocked-actions");
 await waitFor(() => expect(within(actions).getAllByRole("button").map(button => button.textContent)).toEqual(["Retry planning", "Close task"]));
 expect(within(actions).getAllByRole("button")[0]!.className).toContain("rv-button-primary");
 f.close();
});

it("a task paused at its limit says so, offers Keep going's card and no Try again, even when its last run failed", async () => {
 const f = mount(blockedSession(goldens["paused_at_limit"], { stop: { limit: "keep_going" }, sessionStatus: "paused", taskStatus: "FAILED", actions: ["close"] }));
 const bar = await screen.findByTestId("now-blocked");
 expect(bar.textContent).toContain("Paused at its limit");
 expect(within(bar).getByTestId("now-blocked-answerer").textContent).toBe("Who can answer: the task's owner or a co-owner.");
 const notice = await screen.findByTestId("task-ended-notice");
 expect(notice.textContent).toContain("This task is paused");
 expect(notice.textContent).not.toContain("This task failed");
 expect(screen.queryByRole("button", { name: /try again|retry/i })).toBeNull();
 f.close();
});

it("a person who is neither the owner nor a co-owner is told who can choose Keep going once: the next step says it, and there is no second 'Who can answer' line", async () => {
 const base = blockedSession(goldens["paused_at_limit"], { stop: { limit: "keep_going" }, sessionStatus: "paused", taskStatus: "FAILED", actions: [] });
 const f = mount({ ...base, you: { ...base.you, owner: false, actions: [] } });
 const bar = await screen.findByTestId("now-blocked");
 const notice = await screen.findByTestId("task-ended-notice");
 expect(within(notice).getByTestId("task-blocked-next").textContent).toBe("The task's owner or a co-owner can choose Keep going or close it.");
 expect(within(bar).queryByTestId("now-blocked-answerer")).toBeNull();
 expect(screen.queryByText(/who can answer/iu)).toBeNull();
 f.close();
});

const synthetic = (name: string) => JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/code-goldens/blocked-record-synthetic", name + ".json"), "utf8")) as Record<string, unknown>;

// Code PR 1935 (synthetic records, written from its description: see tests/fixtures/code-goldens/blocked-record-synthetic): the company's limit for one task leaves no room, or the limit could not be read.
it("no room: the task is paused, its only move is Close task; there is no Keep going, no Retry and no Check again", async () => {
 const f = mount(blockedSession(synthetic("paused_at_limit_no_room"), { stop: { limit: "task" }, sessionStatus: "paused", taskStatus: "FAILED", actions: ["retry", "close"] }));
 const bar = await screen.findByTestId("now-blocked");
 expect(bar.textContent).toContain("Paused at its limit");
 const buttons = () => within(screen.getByTestId("now-blocked-actions")).queryAllByRole("button").map(button => button.textContent);
 await waitFor(() => expect(buttons()).toContain("Close task"));
 expect(buttons()).toEqual(["Close task"]);
 expect(screen.queryByRole("button", { name: /retry|try again|keep going/iu })).toBeNull();
 expect((await screen.findByTestId("task-blocked-next")).textContent).toBe("This task is at the company's limit for one task. Close it, or start a new task.");
 f.close();
});

it("an unreadable limit: Check again is offered once, as the notice's main button, and reads the task again; the bar keeps Close task; nothing is retried", async () => {
 const f = mount(blockedSession(synthetic("paused_at_limit_unreadable"), { stop: { limit: "keep_going" }, sessionStatus: "paused", taskStatus: "FAILED", actions: ["close"] }));
 const actions = await screen.findByTestId("now-blocked-actions");
 await waitFor(() => expect(within(actions).getAllByRole("button").map(button => button.textContent)).toEqual(["Close task"]));
 // The notice at the top offers the re-read as its one main button; the bar does not offer it a second time.
 const notice = await screen.findByTestId("task-ended-notice");
 expect(within(within(notice).getByTestId("task-blocked-action")).getByRole("button", { name: "Check again" })).toBeTruthy();
 expect(screen.getAllByRole("button", { name: "Check again" })).toHaveLength(1);
 // Code names no Keep going answerer on a limit it could not read: the bar says no "Who can answer" line.
 expect(screen.queryByTestId("now-blocked-answerer")).toBeNull();
 const before = f.request.mock.calls.filter(([r]) => r.method === "GET" && /\/v1\/app\/sessions\/[^/]+$/u.test(r.path.split("?", 1)[0]!)).length;
 await act(async () => { fireEvent.click(within(notice).getByRole("button", { name: "Check again" })); });
 await waitFor(() => expect(f.request.mock.calls.filter(([r]) => r.method === "GET" && /\/v1\/app\/sessions\/[^/]+$/u.test(r.path.split("?", 1)[0]!)).length).toBeGreaterThan(before));
 expect(f.request.mock.calls.filter(([r]) => r.method === "POST")).toHaveLength(0);
 f.close();
});

it("someone who is neither the task's owner nor a co-owner is told who can choose Keep going, never 'Choose Keep going'", async () => {
 const session = blockedSession(goldens["paused_at_limit"], { stop: { limit: "keep_going" }, sessionStatus: "paused", taskStatus: "FAILED", actions: ["watch", "comment"] });
 const f = mount({ ...session, you: { ...session.you, owner: false } });
 const notice = await screen.findByTestId("task-ended-notice");
 expect(within(notice).getByTestId("task-blocked-next").textContent).toBe("The task's owner or a co-owner can choose Keep going or close it.");
 expect(document.body.textContent).not.toMatch(/choose keep going to add more/iu);
 expect(stopRecordOf({ workflow: { state: "BLOCKED", stop: { limit: "keep_going" } }, blocked: goldens["paused_at_limit"]! }, false)!.next).toBe("The task's owner or a co-owner can choose Keep going or close it.");
 f.close();
});

it("every limit Code holds a blocked task at (keep_going, planning, task, project_task) and Code's own paused kind read as paused; any other stop does not", () => {
 for (const limit of ["keep_going", "planning", "task", "project_task"]) expect(stopRecordOf({ workflow: { state: "BLOCKED", stop: { limit } } })!.paused, limit).toBe(true);
 expect(stopRecordOf({ workflow: { state: "BLOCKED" }, blocked: { kind: "paused_at_limit" } })!.paused).toBe(true);
 expect(stopRecordOf({ workflow: { state: "BLOCKED", stop: { limit: "other" } } })!.paused).toBe(false);
 expect(stopRecordOf({ workflow: { state: "BLOCKED" }, blocked: goldens["step_failed"]! })!.paused).toBe(false);
});

it("a task that failed under a blocked workflow reads as blocked, not 'This task failed'", async () => {
 const f = mount(blockedSession(goldens["step_failed"], { sessionStatus: "needs_person", taskStatus: "FAILED", stage: "PLAN" }));
 const notice = await screen.findByTestId("task-ended-notice");
 expect(notice.textContent).not.toContain("This task failed");
 expect(notice.textContent).toContain("This task is blocked");
 f.close();
});

it("the page keeps asking for a blocked task whose last run failed (polling follows the workflow being open, not the status word)", async () => {
 const delays: number[] = [], real = globalThis.setInterval;
 vi.spyOn(globalThis, "setInterval").mockImplementation(((fn: () => void, ms?: number, ...rest: unknown[]) => { if (typeof ms === "number") delays.push(ms);return (real as unknown as (...args: unknown[]) => unknown)(fn, ms, ...rest); }) as typeof setInterval);
 const f = mount(blockedSession(goldens["step_failed"], { sessionStatus: "failed", taskStatus: "FAILED" }));
 try {
  await screen.findByTestId("now-blocked");
  await vi.waitFor(() => expect(delays).toContain(SESSION_POLL_MS));
 } finally { f.close();vi.restoreAllMocks(); }
});
it("a closed task is not 'open': its workflow state does not keep the page asking", () => {
 expect(workflowIsOpen({ status: "FAILED", workflow: { state: "BLOCKED" } })).toBe(true);
 expect(workflowIsOpen({ status: "CLOSED", workflow: { state: "BLOCKED" } })).toBe(false);
 expect(workflowIsOpen({ status: "SUCCEEDED", workflow: { state: "COMPLETE" } })).toBe(false);
 expect(workflowIsOpen(undefined)).toBe(false);
});

// A task paused at its limit during review is a pause, not a review stop: the task page draws the pause (Keep going, Close) and never the review-findings decision, which the server refuses for it.
const reviewWorkflow = (paused: boolean) => ({ ...blockedByFindings(FINDINGS).workflow, revision: 16, ...(paused ? { stop: { limit: "keep_going" } } : {}) });
const pausedReview = (blocked: Record<string, unknown> | undefined) => workspaceFixture({ status: "paused" as never, you: { ...workspaceFixture().you, actions: ["watch", "comment", "close"] as never } }, {
 status: "FAILED", ...(blocked === undefined ? {} : { blocked }), workflow: reviewWorkflow(true),
});
const taskOf = (session: Session) => (session.body as { task: ReadTask }).task;

it("a task paused at its limit during review offers no review-findings decision on the task page (Code's paused record)", async () => {
 const f = mount(pausedReview(goldens["paused_at_limit"]));
 try {
  await screen.findByTestId("task-ended-notice");
  expect(screen.queryByText(/The reviews found/u)).toBeNull();
  expect(screen.queryByRole("button", { name: /Send back to coding/u })).toBeNull();
  expect(screen.queryByRole("button", { name: /Accept and open/u })).toBeNull();
 } finally { f.close(); }
});

it("the same when Code sends only the typed stop (workflow.stop.limit keep_going, no blocked record)", async () => {
 const f = mount(pausedReview(undefined));
 try {
  await screen.findByTestId("now-blocked");
  expect(screen.queryByText(/The reviews found/u)).toBeNull();
  expect(screen.queryByRole("button", { name: /Send back to coding/u })).toBeNull();
 } finally { f.close(); }
});

it("reviewPanelFacts is undefined for a paused review, and for a paused review that names only the kind", () => {
 const s = pausedReview(goldens["paused_at_limit"]);
 expect(reviewPanelFacts(s, taskOf(s))).toBeUndefined();
 const kindOnly = workspaceFixture({ status: "paused" as never }, { status: "FAILED", blocked: { kind: "paused_at_limit" }, workflow: { ...blockedByFindings(FINDINGS).workflow, revision: 16 } });
 expect(reviewPanelFacts(kindOnly, taskOf(kindOnly))).toBeUndefined();
});

it("a real review block that is not paused still has its findings decision", () => {
 const real = workspaceFixture({ status: "needs_person" as never }, { status: "SUCCEEDED", workflow: reviewWorkflow(false) });
 expect(reviewPanelFacts(real, taskOf(real))).toBeDefined();
});

it("an old stop record naming company_admin as the answerer still reads as a pause, and offers no admin line", () => {
 const old = { status: "FAILED", workflow: { state: "BLOCKED", stage: "PLAN", stop: { limit: "keep_going" } }, blocked: { ...goldens["paused_at_limit"], keepGoing: { answerer: "company_admin" } } };
 expect(stopRecordOf(old)).toMatchObject({ kind: "paused_at_limit", paused: true, answerer: undefined });
 expect(stopRecordOf(old, false)?.next).toBe("The task's owner or a co-owner can choose Keep going or close it.");
});

// UI gaps 1207 (1 and 2): one state and one Retry. A blocked task offers its retry once (the bar's card, named for the step), and a cancelled task says only that it was cancelled, with no retry.
it("a blocked task shows one Retry button: the bar's, named for the step; the notice at the top gives no second one", async () => {
 const f = mount(blockedSession(goldens["plan_format"], { stage: "PLAN" }));
 await screen.findByTestId("now-blocked");
 expect(await screen.findByTestId("task-ended-notice")).toBeTruthy();
 // The Task actions control in the header is the page's own, always there; the two places that said the same thing in the body are the notice and the bar.
 expect(within(screen.getByTestId("task-ended-notice")).queryAllByRole("button", { name: /Retry|Try again/u })).toHaveLength(0);
 expect(within(screen.getByTestId("session-dock")).getAllByRole("button", { name: /^Retry/u }).map(button => button.textContent)).toEqual(["Retry planning"]);
 expect(screen.queryByRole("button", { name: "Retry this step" })).toBeNull();
 f.close();
});

it("a cancelled task reads as cancelled in the header and the body, with no blocked words and no retry", async () => {
 const f = mount(blockedSession(goldens["plan_format"], { stage: "PLAN", sessionStatus: "cancelled", taskStatus: "CANCELLED", actions: ["close"] }));
 const notice = await screen.findByTestId("task-ended-notice");
 expect(notice.textContent).toContain("This task was cancelled");
 expect(notice.textContent).toContain(CANCELLED_WORDS);
 expect(notice.textContent).not.toMatch(/blocked/iu);
 expect(screen.queryByTestId("task-blocked-reason")).toBeNull();
 expect(screen.queryByRole("button", { name: /Retry|Try again/u })).toBeNull();
 expect(screen.queryByText(/Retry this step/u)).toBeNull();
 f.close();
});

it("taskEnding: a cancelled task is cancelled whatever its workflow says, and a task that is only blocked keeps its blocked words", () => {
 const blockedWorkflow = { state: "BLOCKED", stage: "PLAN" };
 expect(taskEnding("cancelled", { status: "CANCELLED", workflow: blockedWorkflow, blocked: { reason: "The plan was not usable.", next: "Retry planning.", actions: ["step.retry"] } })).toEqual({ kind: "stopped", cancelled: true, reason: undefined });
 expect(taskEnding("needs_person", { status: "CANCELLED", workflow: blockedWorkflow })).toMatchObject({ cancelled: true });
 expect(taskEnding("needs_person", { status: "RUNNING", workflow: blockedWorkflow, blocked: { reason: "The plan was not usable.", next: "Retry planning." } })?.blocked).toBeDefined();
});
