// @vitest-environment jsdom
// A task link opened cold: the one-shot reads of who you are and of the task must try once more, quietly, before "Rovara couldn't load this task" shows
// (TASK-IDENTITY-UNREAD on the full page, TASK-READ-FAILED after a failed task read). A refusal is final and is never tried again.
import { expect, it } from "vitest";
import { quietRetry } from "../../packages/ui/src/api/session-safety.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";

it("quietRetry: three tries, only for failures that can pass by themselves", () => {
 const e = (status: number) => new ApiError(status, "X", "x");
 expect([e(0), e(500), e(502), e(503), e(408), e(429)].map(error => quietRetry(0, error))).toEqual([true, true, true, true, true, true]);
 expect([e(400), e(401), e(403), e(404), e(409), e(501)].map(error => quietRetry(0, error))).toEqual([false, false, false, false, false, false]);
 expect([0, 1, 2].map(count => quietRetry(count, e(503)))).toEqual([true, true, true]);
 expect(quietRetry(3, e(503))).toBe(false);
});
