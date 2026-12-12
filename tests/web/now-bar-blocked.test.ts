// @vitest-environment jsdom
// W-STOP (G1206-281, 269, 270): the Now bar's card for a blocked task says why it stopped and what to do, from Code's stop record (its goldens, copied from the Code lane), and never only "Needs a person.".
// A task paused at its limit is not failed: no "Try again" beside "Keep going". Dollar figures are not shown to a reader who cannot see money.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { NO_REASON_WORDS, STOP_KINDS, stopRecordOf } from "../../packages/ui/src/screens/session/stop-record.js";
import { taskEnding } from "../../packages/ui/src/screens/session/TaskEndedNotice.js";
import { reviewPanelFacts } from "../../packages/ui/src/screens/session/ReviewChoices.js";
import type { ReadTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { workspaceFixture } from "./support/workspace-fixture.js";
import { blockedByFindings, FINDINGS } from "./support/review-fixture.js";

const DIR = join(process.cwd(), "tests/fixtures/code-goldens/blocked-record");
const goldens = Object.fromEntries(readdirSync(DIR).filter(name => name.endsWith(".json")).map(name => [name.replace(/\.json$/u, ""), JSON.parse(readFileSync(join(DIR, name), "utf8")) as Record<string, unknown>]));

it("Code's goldens cover every kind of stop this build knows", () => {
 expect(Object.keys(goldens).sort()).toEqual([...STOP_KINDS].filter(kind => kind !== "check_disputed").sort());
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

it("every limit Code holds a blocked task at (keep_going, planning, task, project_task) and Code's own paused kind read as paused; any other stop does not", () => {
 for (const limit of ["keep_going", "planning", "task", "project_task"]) expect(stopRecordOf({ workflow: { state: "BLOCKED", stop: { limit } } })!.paused, limit).toBe(true);
 expect(stopRecordOf({ workflow: { state: "BLOCKED" }, blocked: { kind: "paused_at_limit" } })!.paused).toBe(true);
 expect(stopRecordOf({ workflow: { state: "BLOCKED", stop: { limit: "other" } } })!.paused).toBe(false);
 expect(stopRecordOf({ workflow: { state: "BLOCKED" }, blocked: goldens["step_failed"]! })!.paused).toBe(false);
});

// A task paused at its limit during review is a pause, not a review stop: the task page draws the pause (Keep going, Close) and never the review-findings decision, which the server refuses for it.
const reviewWorkflow = (paused: boolean) => ({ ...blockedByFindings(FINDINGS).workflow, revision: 16, ...(paused ? { stop: { limit: "keep_going" } } : {}) });
const pausedReview = (blocked: Record<string, unknown> | undefined) => workspaceFixture({ status: "paused" as never, you: { ...workspaceFixture().you, actions: ["watch", "comment", "close"] as never } }, {
 status: "FAILED", ...(blocked === undefined ? {} : { blocked }), workflow: reviewWorkflow(true),
});
type Session = ReturnType<typeof workspaceFixture>;
const taskOf = (session: Session) => (session.body as { task: ReadTask }).task;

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

it("taskEnding: a cancelled task is cancelled whatever its workflow says, and a task that is only blocked keeps its blocked words", () => {
 const blockedWorkflow = { state: "BLOCKED", stage: "PLAN" };
 expect(taskEnding("cancelled", { status: "CANCELLED", workflow: blockedWorkflow, blocked: { reason: "The plan was not usable.", next: "Retry planning.", actions: ["step.retry"] } })).toEqual({ kind: "stopped", cancelled: true, reason: undefined });
 expect(taskEnding("needs_person", { status: "CANCELLED", workflow: blockedWorkflow })).toMatchObject({ cancelled: true });
 expect(taskEnding("needs_person", { status: "RUNNING", workflow: blockedWorkflow, blocked: { reason: "The plan was not usable.", next: "Retry planning." } })?.blocked).toBeDefined();
});
