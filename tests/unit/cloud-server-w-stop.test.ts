// W-STOP (G1206-269, 284): a task whose workflow is open and BLOCKED is never "failed"; a task paused at its limit is "paused" with nothing to retry; Cloud's retry route passes Code's fixed refusals through (and keeps every
// other failure unconfirmed); a reader who may not see money reads no dollar figure in Code's stop words.
import { expect, it, vi } from "vitest";
import { ROUTES, PAUSED_AT_LIMIT_REFUSAL_WORDS, RETRY_REFUSAL_WORDS, type RouteContext } from "../../packages/cloud-server/src/routes.js";
import { blockedReview, blockedStepRetry, liveTile, pausedAtLimit, sessionStatus, sessionView, withoutMoneyWords, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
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
 expect(withoutMoneyWords({ kind: "paused_at_limit", reason: "It spent $4.20 of its $5.00 limit." })).toEqual({ kind: "paused_at_limit" });
 expect(withoutMoneyWords({ kind: "paused_at_limit", reason: "Two sentences. The second says $3 here." })).toEqual({ kind: "paused_at_limit", reason: "Two sentences." });
 expect(withoutMoneyWords({ reason: "The check \"Unit tests\" failed.", next: "Retry." })).toEqual({ reason: "The check \"Unit tests\" failed.", next: "Retry." });
});

it("a reader who may not see money gets Code's stop words without a figure; the task's owner keeps them", () => {
 const t = task("FAILED", LIMIT, { blocked: PAUSED, money: undefined });
 const readerBlocked = (view(t, other).body as unknown as { task: { blocked: { reason: string } } }).task.blocked;
 expect(readerBlocked.reason).toBe("Paused at its limit. The task has not failed: nothing was lost.");
 expect((view(t, owner).body as unknown as { task: { blocked: { reason: string } } }).task.blocked.reason).toBe(PAUSED.reason);
});

// ---- Code's exact paused set (keep-going.ts pausedAtLimit), one helper for every surface ----
const coOwnerPeople = { view: { revision: 1, orphaned: false, canManage: false, canTakeOwnership: false, people: [{ personId: "33333333-3333-4333-8333-333333333333", name: "Bo", role: "owner", you: true, effectiveRole: "owner" }] } };
async function pausedRoute(who: string, t: CodeTask, people: unknown = { view: { revision: 1, orphaned: false, canManage: false, canTakeOwnership: false, people: [] } }, body: Record<string, unknown> = { requestId, expectedRevision: 16 }) {
 const store = new LocalWorkSessionStore();await store.put(record);
 const posts: string[] = [];
 const json = vi.fn(async (_session: unknown, path: string, init?: { method?: string }) => { if (init?.method === "POST") { posts.push(path);return { task: t }; } return path.endsWith("/people") ? people : { task: t }; });
 const context = { client: { json }, session: { access: { developerId: who, displayName: "Ada" } }, params: [id], body, work: companyScopedWork(store, () => "acme"), presence: { viewing: async () => [] }, now: () => new Date(record.createdAt), origin: "https://cloud.example.test", log: vi.fn() } as unknown as RouteContext;
 const found = ROUTES.filter(r => r.method === "POST" && r.path.test(`/sessions/${id}/retry`))[0]!;
 return { posts, answer: await found.answer(context) };
}

it("Code's whole paused set (keep_going, planning, task, project_task) and Code's own stop kind read as paused; any other stop or a closed task does not", () => {
 for (const limit of ["keep_going", "planning", "task", "project_task"]) expect(pausedAtLimit(task("FAILED", { stop: { limit } })), limit).toBe(true);
 expect(pausedAtLimit(task("FAILED", {}, { blocked: { kind: "paused_at_limit", actions: ["task.close"] } }))).toBe(true);
 expect(pausedAtLimit(task("FAILED", { stop: { limit: "other" } }))).toBe(false);
 expect(pausedAtLimit(task("FAILED", {}, { blocked: { kind: "step_failed" } }))).toBe(false);
 expect(pausedAtLimit(task("FAILED", { state: "RUNNING", stop: { limit: "task" } }))).toBe(false);
 expect(pausedAtLimit(task("CLOSED", { stop: { limit: "task" } }))).toBe(false);
 expect(pausedAtLimit(task("FAILED", { stop: { limit: "task" } }, { closedAt: "2026-11-22T01:00:00Z" }))).toBe(false);
});

it("no room (blocked actions [task.close]) and unreadable ([check_again, task.close]): paused, nothing to retry, the owner may close, and the Live tile needs them", () => {
 const noRoom = task("FAILED", { stop: { limit: "task" } }, { blocked: { kind: "paused_at_limit", reason: "Paused at its limit.", next: "This task is at the company's limit for one task. Close it, or start a new task.", actions: ["task.close"], primary: "task.close" } });
 const unreadable = task("FAILED", { stop: { limit: "keep_going" } }, { blocked: { kind: "paused_at_limit", reason: "Paused at its limit.", next: "Rovara couldn't read this task's limit just now. Try again.", actions: ["check_again", "task.close"], primary: "check_again" } });
 for (const t of [noRoom, unreadable]) {
  expect(sessionStatus(t)).toBe("paused");
  expect(view(t).you.actions).not.toContain("retry");
  expect(view(t).you.actions).toContain("close");
  expect(liveTile(record, t, { developerId: owner }, "https://cloud.example.test")).toMatchObject({ status: "paused", needsYou: true });
 }
});

it("a task paused at its limit while its review stopped offers no 'Retry reviews'", () => {
 const reviewPaused = task("SUCCEEDED", { stage: "REVIEW", stop: { limit: "task" }, candidate: { digest: "d".repeat(64) }, verification: { candidateDigest: "d".repeat(64), results: [{ status: "PASS" }] }, reviews: [] });
 expect(blockedReview(reviewPaused)?.retry).toBeUndefined();
 expect(view(reviewPaused).you.actions).not.toContain("retry");
 // the same review stop without the limit stop is retryable
 const plain = task("SUCCEEDED", { stage: "REVIEW", candidate: { digest: "d".repeat(64) }, verification: { candidateDigest: "d".repeat(64), results: [{ status: "PASS" }] }, reviews: [] });
 expect(blockedReview(plain)?.retry).toEqual({ expectedRevision: 16, candidateDigest: "d".repeat(64) });
});

it("the retry route answers a paused task with Code's own sentence for its owner and a co-owner, asks Code for nothing, and refuses an admin who is not on the task", async () => {
 const paused = task("FAILED", { stop: { limit: "task" } });
 const mine = await pausedRoute(owner, paused);
 expect(mine.answer.status).toBe(409);
 expect(JSON.stringify(mine.answer.body)).toContain(PAUSED_AT_LIMIT_REFUSAL_WORDS);
 expect(mine.posts).toEqual([]);
 const coOwner = await pausedRoute(other, paused, coOwnerPeople);
 expect(coOwner.answer.status).toBe(409);
 expect(coOwner.posts).toEqual([]);
 const admin = await pausedRoute(other, paused);
 expect(admin.answer.status).toBe(403);
 expect(admin.posts).toEqual([]);
});

it("a co-owner is a co-owner of a paused task on the page (they may choose Keep going), an admin who is not on it is not", async () => {
 const paused = task("FAILED", { stop: { limit: "task" } });
 expect(view(paused, other, { coOwner: true }).you).toMatchObject({ coOwner: true });
 expect(view(paused, other).you).not.toHaveProperty("coOwner");
});

it("Retry accepts both Code sentences for a task paused at its limit (before and since the company's limit for one task could leave no room)", () => {
 expect(RETRY_REFUSAL_WORDS).toContain("This task is paused at its limit, so there is nothing to retry. Choose Keep going to add more, or close the task.");
 expect(RETRY_REFUSAL_WORDS).toContain("This task is paused at its limit, so there is nothing to retry. Choose Keep going to add more (when the company's limit for one task leaves room), or close the task.");
});

it("Home gives a paused task its own line, never 'stopped before it finished'", async () => {
 const store = new LocalWorkSessionStore();await store.put(record);
 const t = task("FAILED", { stop: { limit: "task" } });
 const json = vi.fn(async (_s: unknown, path: string) => { if (path.includes("/v1/dev/tasks/")) return { task: t };throw new CodeError(404, { error: { code: "NOT_FOUND", message: "route not found" } }); });
 const context = { client: { json }, session: { access: { developerId: owner, displayName: "Ada" } }, params: [], work: companyScopedWork(store, () => "acme"), presence: { viewing: async () => [] }, now: () => new Date(record.createdAt), origin: "https://cloud.example.test", log: vi.fn() } as unknown as RouteContext;
 const found = ROUTES.filter(r => r.method === "GET" && r.path.test("/home"))[0]!;
 const cards = ((await found.answer(context)).body as { cards: Array<{ kind: string; reason: string }> }).cards;
 expect(cards).toHaveLength(1);
 expect(cards[0]!.reason).toContain("paused at its limit");
 expect(cards[0]!.reason).not.toMatch(/stopped before it finished/u);
 expect(cards[0]!.kind).not.toBe("failure");
});

it("only a paused-at-limit record loses its dollar figures for a reader who may not see money: any other stop reaches them as Code sent it", () => {
 const stop = { kind: "checks_failed", reason: "The check failed: cost $5 per run.", next: "Fix it.", actions: ["step.retry"] };
 expect(withoutMoneyWords(stop)).toEqual(stop);
 const t = task("FAILED", {}, { blocked: stop });
 expect((view(t, other).body as unknown as { task: { blocked: { reason: string } } }).task.blocked.reason).toBe(stop.reason);
});
