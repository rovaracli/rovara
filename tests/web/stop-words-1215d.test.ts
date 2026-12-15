// @vitest-environment jsdom
// Code mainline a4272d35d (1215): two stop words the pages read as Code sends them. A run that could not reach the pricing service reads in those words (never a code); a REVIEW run the task's own limit stopped is the
// `keep_going` stop, as a planning step's is: paused, not failed, with Keep going offered and no Retry reviews.
import { expect, it } from "vitest";
import { activityErrorWords, plainFailure } from "../../packages/ui/src/text/failure-words.js";
import { stopRecordOf } from "../../packages/ui/src/screens/session/stop-record.js";

const READ_FAILED = "Rovara couldn't reach its pricing service, so this run didn't start. Try again.";
const REVIEW_LIMIT = "Paused at its limit (about $9.98 spent of $10.00). The task has not failed: nothing was lost.";

it("a run stopped because its spend could not be read shows Code's words as they are", () => {
 expect(activityErrorWords(READ_FAILED)).toBe(READ_FAILED);
 expect(plainFailure(READ_FAILED)).toEqual({ words: READ_FAILED, retry: false });
});

it("a review run the task's own limit stopped is a pause with Keep going (not a failure, not Retry reviews)", () => {
 const task = {
  status: "FAILED",
  workflow: { state: "BLOCKED", stage: "REVIEW", stop: { limit: "keep_going", spentMicros: 10_000_000, limitMicros: 10_000_000 }, blockReason: REVIEW_LIMIT },
  blocked: { kind: "paused_at_limit", reason: REVIEW_LIMIT, next: "Choose Keep going to add more and continue, or close the task.", actions: ["keep_going"], primary: "keep_going", keepGoing: { answerer: "task_owner", cardId: "approve_spend:<task id>" } },
 };
 const stop = stopRecordOf(task)!;
 expect(stop).toMatchObject({ kind: "paused_at_limit", paused: true, actions: ["keep_going"] });
 expect(stop.actions).not.toContain("review.retry");
 expect(stop.reason).toContain("nothing was lost");
});
