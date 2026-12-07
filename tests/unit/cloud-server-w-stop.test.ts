// W-STOP (G1206-269, 284): a task whose workflow is open and BLOCKED is never "failed"; a task paused at its limit is "paused" with nothing to retry; Cloud's retry route passes Code's fixed refusals through (and keeps every
// other failure unconfirmed); a reader who may not see money reads no dollar figure in Code's stop words.
import { expect, it, vi } from "vitest";
import { ROUTES, RETRY_REFUSAL_WORDS, type RouteContext } from "../../packages/cloud-server/src/routes.js";
import { blockedStepRetry, liveTile, pausedAtLimit, sessionStatus, sessionView, withoutMoneyWords, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { RETRY_REFUSAL_WORDS as UI_REFUSAL_WORDS } from "../../packages/ui/src/safe-action.js";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import { companyScopedWork, LocalWorkSessionStore } from "../../packages/cloud-server/src/work-sessions.js";
const id = "ses_aaaaaaaaaaaaaaaaaaaa", taskId = "11111111-1111-4111-8111-111111111111", requestId = "22222222-2222-4222-8222-222222222222", owner = "a".repeat(64), other = "b".repeat(64);
const record = { sessionId: id, taskId, project: "payments", owner: { developerId: owner, name: "Ada" }, startedBy: { developerId: owner, name: "Ada" }, createdAt: "2026-11-22T00:00:00Z", revision: 1, companyId: "acme" };
const task = (status: CodeTask["status"], workflow: object = {}, fields: object = {}): CodeTask => ({ taskId, title: "Fix refunds", project: "payments", status, createdAt: record.createdAt, updatedAt: record.createdAt, workflow: { stage: "PLAN", state: "BLOCKED", revision: 16, ...workflow }, ...fields });
const LIMIT = { stop: { limit: "keep_going" } };
const view = (t: CodeTask, who = owner, extras = {}) => sessionView(record, t, { developerId: who }, "https://cloud.example.test", undefined, extras);

it("an open BLOCKED workflow is waiting for a person, whatever the last run's status says", () => {
 for (const status of ["RUNNING", "SUCCEEDED", "FAILED", "INTERRUPTED"] as const) expect(sessionStatus(task(status))).toBe("needs_person");
 expect(sessionStatus(task("FAILED", { state: "COMPLETE" }))).toBe("failed");
 expect(sessionStatus(task("FAILED", { state: undefined }))).toBe("failed");
 // a closed task keeps what its status says
 expect(sessionStatus(task("CLOSED"))).toBe("stopped");
 expect(sessionStatus(task("FAILED", {}, { closedAt: "2026-11-22T01:00:00Z" }))).toBe("failed");
});

it("a task its own limit paused is 'paused', not failed, and nothing offers it a retry", () => {
 for (const status of ["RUNNING", "FAILED"] as const) {
  const t = task(status, LIMIT);
  expect(pausedAtLimit(t)).toBe(true);
  expect(sessionStatus(t)).toBe("paused");
  expect(blockedStepRetry(t)).toBeUndefined();
  const shown = view(t);
  expect(shown.status).toBe("paused");
  expect(shown.you.actions).not.toContain("retry");
  expect(shown.you.actions).toContain("close");
  expect(shown).not.toHaveProperty("lastRunFailed");
  expect(shown.endedAt).toBeUndefined();
 }
 // the same block without the limit stop stays retryable
 expect(blockedStepRetry(task("FAILED"))).toEqual({ expectedRevision: 16 });
 // a limit stop that ended for good (cancelled) is unchanged: not paused
 expect(sessionStatus(task("CANCELLED", LIMIT))).not.toBe("paused");
});

it("a paused task is on the Live board as needing the person, with its own step words", () => {
 const tile = liveTile(record, task("FAILED", LIMIT), { developerId: owner }, "https://cloud.example.test");
 expect(tile).toMatchObject({ status: "paused", statusWords: "Paused at its limit", step: "Paused at its limit", needsYou: true });
 expect(liveTile(record, task("FAILED"), { developerId: owner }, "https://cloud.example.test")).toMatchObject({ status: "needs_person", step: "Needs a person", needsYou: true });
});

it("the Retry list the route passes through is the list the page treats as final", () => {
 expect([...RETRY_REFUSAL_WORDS]).toEqual([...UI_REFUSAL_WORDS]);
});

async function route(failure?: CodeError) {
 const store = new LocalWorkSessionStore();await store.put(record);
 const current = task("FAILED");
 const json = vi.fn(async (_session: unknown, path: string, init?: { method?: string }) => {
  if (init?.method === "POST") { if (failure !== undefined) throw failure;return { task: current }; }
  if (path.endsWith("/people")) return { view: { revision: 1, orphaned: false, canManage: true, canTakeOwnership: false, people: [] } };
  return { task: current };
 });
 const log = vi.fn();
 const context = { client: { json }, session: { access: { developerId: owner, displayName: "Ada" } }, params: [id], body: { requestId, expectedRevision: 16 }, work: companyScopedWork(store, () => "acme"), presence: { viewing: async () => [] }, now: () => new Date(record.createdAt), origin: "https://cloud.example.test", log } as unknown as RouteContext;
 const found = ROUTES.filter(r => r.method === "POST" && r.path.test(`/sessions/${id}/retry`))[0]!;
 return { log, act: async () => { try { return await found.answer(context); } catch (error) { if (error instanceof CodeError) return { status: error.status, body: error.body };throw error; } } };
}
const refusal = (message: string, status = 400, code = "CONFIG_INVALID") => new CodeError(status, { error: { code, message } });

for (const words of RETRY_REFUSAL_WORDS) it(`Code's refusal "${words.slice(0, 48)}..." reaches the page with its own sentence`, async () => {
 const s = await route(refusal(words));
 expect(await s.act()).toEqual({ status: 400, body: { error: { code: "CONFIG_INVALID", message: words } } });
 expect(s.log).toHaveBeenCalledWith({ event: "cloud.retry_action", sessionId: id, stage: "PLAN", result: "refused", status: 400 });
});

for (const [message, status, code] of [
 ["This changed since you read it. Read the latest and try again.", 400, "CONFIG_INVALID"],
 [RETRY_REFUSAL_WORDS[0]!, 409, "CONFIG_INVALID"],
 [RETRY_REFUSAL_WORDS[0]!, 400, "IDEMPOTENCY_CONFLICT"],
 [RETRY_REFUSAL_WORDS[0]!, 500, "CONFIG_INVALID"],
 [RETRY_REFUSAL_WORDS[0]! + " ", 400, "CONFIG_INVALID"],
 ["this retry is out of date; refresh the task and try again", 409, "IDEMPOTENCY_CONFLICT"],
] as const) it(`anything else stays unconfirmed (502): ${status} ${code} ${message.slice(0, 40)}`, async () => {
 const s = await route(refusal(message, status, code));
 expect((await s.act()).status).toBe(502);
 expect(s.log).toHaveBeenCalledWith({ event: "cloud.retry_action", sessionId: id, stage: "PLAN", result: "unconfirmed", status });
});

it("an accepted retry logs one line with ids and outcome only", async () => {
 const s = await route();
 expect((await s.act()).status).toBe(200);
 expect(s.log).toHaveBeenCalledTimes(1);
 expect(s.log).toHaveBeenCalledWith({ event: "cloud.retry_action", sessionId: id, stage: "PLAN", result: "accepted" });
});

const PAUSED = { kind: "paused_at_limit", reason: "Paused at its limit (about $9.98 spent of $10.00). The task has not failed: nothing was lost.", next: "Choose Keep going to add more and continue, or close the task.", actions: ["keep_going"] };
it("a figure in brackets is cut, a sentence that still carries one is dropped, and a reason left empty is removed", () => {
 expect(withoutMoneyWords(PAUSED)).toEqual({ ...PAUSED, reason: "Paused at its limit. The task has not failed: nothing was lost." });
 expect(withoutMoneyWords({ reason: "It spent $4.20 of its $5.00 limit." })).toEqual({});
 expect(withoutMoneyWords({ reason: "Two sentences. The second says $3 here." })).toEqual({ reason: "Two sentences." });
 expect(withoutMoneyWords({ reason: "The check \"Unit tests\" failed.", next: "Retry." })).toEqual({ reason: "The check \"Unit tests\" failed.", next: "Retry." });
});

it("a reader who may not see money gets Code's stop words without a figure; the task's owner keeps them", () => {
 const t = task("FAILED", LIMIT, { blocked: PAUSED, money: undefined });
 const readerBlocked = (view(t, other).body as unknown as { task: { blocked: { reason: string } } }).task.blocked;
 expect(readerBlocked.reason).toBe("Paused at its limit. The task has not failed: nothing was lost.");
 expect((view(t, owner).body as unknown as { task: { blocked: { reason: string } } }).task.blocked.reason).toBe(PAUSED.reason);
});
