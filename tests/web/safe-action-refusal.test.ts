// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { isFinalActionRefusal } from "../../packages/ui/src/safe-action.js";
import "./support/render.js";

const sid = "ses_aaaaaaaaaaaaaaaaaaaa", task = "11111111-1111-4111-8111-111111111111";
const route = (act: string) => `/v1/app/sessions/${sid}/${act}`;
beforeEach(() => { localStorage.clear(); });
afterEach(() => { vi.restoreAllMocks();vi.useRealTimers();localStorage.clear(); });
it.each(["answers", "merge", "close", "unreviewed"].flatMap(action => ["BUDGET_EXCEEDED", "ORG_BUDGET_EXCEEDED", "PROJECT_BUDGET_EXCEEDED", "AGENT_BUDGET_EXCEEDED", "MACHINE_TIME_EXCEEDED"].map(code => [action, code])))("402 %s/%s is unknown outside paid retry/owner routes", (action, code) => {
 expect(isFinalActionRefusal(new ApiError(402, code, "Unreviewed refusal"), { route: route(action) })).toBe(false);
});
it.each([[500, "BUDGET_EXCEEDED"], [409, "BUDGET_EXCEEDED"], [402, "FUTURE_BUDGET_CODE"]] as const)("retry %s/%s is unknown without an audited budget tuple", (status, code) => {
 expect(isFinalActionRefusal(new ApiError(status, code, "Unreviewed refusal"), { route: route("retry") })).toBe(false);
});

// Keep the pre-dispatch validations usable, but bind the sentence to its own route.
it.each([
 ...["retry", "send-back", "accept-findings", "answers"].map(action => [route(action), "requestId must be a UUID."]),
 [route("send-back"), "The note is at most 1,000 characters."],
 [route("accept-findings"), "Give a reason of up to 500 characters for accepting the findings."],
 ...[route("answers"), `/v1/app/tasks/${task}/answers`].flatMap(path => [
  "The answers must be a JSON object.", "requestId must be a UUID.",
  "round must be a whole number from 1 to 1,000,000.", "revision must be a whole number from 0 to 1,000,000.",
  "answers must list 1 to 3 answers.", "Each answer needs a questionId (q1 to q3) and an optionId (a to d), some text, or both.",
  "An answer's text is 1 to 2,000 characters.",
 ].map(words => [path, words])),
])("%s: exact Cloud validation %s stays final and route-scoped", (path, words) => {
 expect(isFinalActionRefusal(new ApiError(400, "CONFIG_INVALID", words), { route: path })).toBe(true);
 expect(isFinalActionRefusal(new ApiError(400, "CONFIG_INVALID", words), { route: "/v1/app/unreviewed" })).toBe(false);
 expect(isFinalActionRefusal(new ApiError(400, "CONFIG_INVALID", words + " after applying"), { route: path })).toBe(false);
});
it("network failure and status/code lookalikes remain unknown; browser API aliases share the exact tuple", () => {
 expect(isFinalActionRefusal(new Error("lost network"), { route: route("retry") })).toBe(false);
 expect(isFinalActionRefusal({ status: 403, code: "FORBIDDEN" }, { route: route("retry") })).toBe(false);
 expect(isFinalActionRefusal(new ApiError(409, "CONFLICT", "nothing"), { route: `/v1/web/sessions/${sid}/retry` })).toBe(true);
});

// Option (a): even Code's pre-commit words cannot unlock these two routes.
it.each(["send-back", "accept-findings"].flatMap(action => [
 "People changed; refresh the task and try again",
 "this request ID was already used for another decision on this task; use a new one",
 "this send-back is out of date; refresh the task and try again",
 "these findings are out of date; refresh the task and try again", "", "Unreviewed words",
].flatMap(words => ["app", "web"].map(alias => [action, words, alias]))))(
 "%s IDEMPOTENCY_CONFLICT (%s, %s) never matches message text", (action, words, alias) => {
 expect(isFinalActionRefusal(new ApiError(409, "IDEMPOTENCY_CONFLICT", words), { route: `/v1/${alias}/sessions/${sid}/${action}` })).toBe(false);
});
