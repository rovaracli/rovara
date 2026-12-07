// PRE-REVIEW PROBES for Cloud PR 535 (review-535-pre, never pushed). Each test states what Code f88516d65 (PR 1935) does; a FAILING probe is a finding.
import { expect, it, vi } from "vitest";
import { ROUTES, RETRY_REFUSAL_WORDS, type RouteContext } from "../../packages/cloud-server/src/routes.js";
import { blockedReview, blockedStepRetry, liveTile, pausedAtLimit, sessionStatus, sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import { companyScopedWork, LocalWorkSessionStore } from "../../packages/cloud-server/src/work-sessions.js";
const id = "ses_aaaaaaaaaaaaaaaaaaaa", taskId = "11111111-1111-4111-8111-111111111111", requestId = "22222222-2222-4222-8222-222222222222", owner = "a".repeat(64), other = "b".repeat(64);
const record = { sessionId: id, taskId, project: "payments", owner: { developerId: owner, name: "Ada" }, startedBy: { developerId: owner, name: "Ada" }, createdAt: "2026-11-22T00:00:00Z", revision: 1, companyId: "acme" };
const task = (status: CodeTask["status"], workflow: object = {}, fields: object = {}): CodeTask => ({ taskId, title: "Fix refunds", project: "payments", status, createdAt: record.createdAt, updatedAt: record.createdAt, workflow: { stage: "PLAN", state: "BLOCKED", revision: 16, ...workflow }, ...fields });
const view = (t: CodeTask, who = owner) => sessionView(record, t, { developerId: who }, "https://cloud.example.test");

// Code (keep-going.ts pausedAtLimit): a BLOCKED workflow is paused at the task's own limit for stop.limit keep_going, planning, task or project_task.
// keepGoingStopOf leaves the stop as "task"/"project_task" when the company maximum leaves NO ROOM or the limit is UNREADABLE: those are the two new card states.
for (const limit of ["task", "project_task", "planning"]) it(`PROBE 1: a task Code holds paused with stop.limit "${limit}" (no-room / unreadable / older stop) reads as paused, offers no Retry`, () => {
  const t = task("FAILED", { stop: { limit } });
  expect(pausedAtLimit(t)).toBe(true);
  expect(sessionStatus(t)).toBe("paused");
  expect(blockedStepRetry(t)).toBeUndefined();
  expect(view(t).you.actions).not.toContain("retry");
  expect(liveTile(record, t, { developerId: owner }, "https://cloud.example.test")).toMatchObject({ status: "paused" });
});

// A paused task at the REVIEW stage with the checked candidate: Cloud's review-retry branch is a different Code route (workflow/review) that has no waitingForSpend / pausedAtLimit guard in Code.
const reviewPaused = (status: CodeTask["status"] = "SUCCEEDED"): CodeTask => task(status, { stage: "REVIEW", stop: { limit: "keep_going" }, candidate: { digest: "d".repeat(64) }, verification: { candidateDigest: "d".repeat(64), results: [{ status: "PASS" }] }, reviews: [] });
for (const status of ["RUNNING", "SUCCEEDED"] as const) it(`PROBE 2 (${status}): a task paused at its limit during REVIEW offers no 'Retry reviews' (blockedReview().retry) and the route does not call Code's workflow/review`, async () => {
  const t = reviewPaused(status);
  expect(sessionStatus(t)).toBe("paused");
  expect(blockedReview(t)?.retry).toBeUndefined();
  expect(view(t).you.actions).not.toContain("retry");
  const s = await route({ task: t, body: { requestId, expectedRevision: 16, candidateDigest: "d".repeat(64) } });
  const answer = await s.act();
  expect(s.posts()).toHaveLength(0);
  expect(answer.status).toBeGreaterThanOrEqual(400);
});

it("PROBE 3: Code f88516d65's own refusal sentence for a Retry on a paused task passes through the route (it is final), not '502 didn't confirm'", async () => {
  const CODE_LATEST = "This task is paused at its limit, so there is nothing to retry. Choose Keep going to add more (when the company's limit for one task leaves room), or close the task.";
  const s = await route({ task: task("FAILED"), failure: new CodeError(400, { error: { code: "CONFIG_INVALID", message: CODE_LATEST } }) });
  expect((await s.act()).status).toBe(400);
  expect(RETRY_REFUSAL_WORDS).toContain(CODE_LATEST);
});

it("PROBE 4: an admin who is not on the task (company admin, not owner, not co-owner) cannot use the retry route; Code is never asked", async () => {
  const s = await route({ task: task("FAILED"), who: other, companyRole: "admin" });
  const answer = await s.act();
  expect(answer.status).toBe(403);
  expect(s.posts()).toHaveLength(0);
});

it("PROBE 5: a task paused at its limit (keep_going) refuses the route with 409 and never reaches Code, even for the owner", async () => {
  const s = await route({ task: task("FAILED", { stop: { limit: "keep_going" } }) });
  expect((await s.act()).status).toBe(409);
  expect(s.posts()).toHaveLength(0);
});

it("PROBE 6: the Home card for a task paused at its limit is not the 'stopped before it finished' failure card", async () => {
  const s = await home(task("FAILED", { stop: { limit: "keep_going" } }));
  const cards = (await s.act()).body as { cards: Array<{ kind: string; reason: string }> };
  expect(cards.cards.map(card => card.reason).join("|")).not.toMatch(/stopped before it finished/u);
});

type Opts = { task: CodeTask; body?: Record<string, unknown>; failure?: CodeError; who?: string; companyRole?: string };
async function route(o: Opts) {
  const store = new LocalWorkSessionStore();await store.put(record);
  const posts: string[] = [];
  const json = vi.fn(async (_session: unknown, path: string, init?: { method?: string }) => {
    if (init?.method === "POST") { posts.push(path); if (o.failure !== undefined) throw o.failure; return { task: o.task }; }
    if (path.endsWith("/people")) return { view: { revision: 1, orphaned: false, canManage: false, canTakeOwnership: false, people: [] } };
    return { task: o.task };
  });
  const context = { client: { json }, session: { access: { developerId: o.who ?? owner, displayName: "Ada", ...(o.companyRole === undefined ? {} : { companyRole: o.companyRole }) } }, params: [id], body: o.body ?? { requestId, expectedRevision: 16 }, work: companyScopedWork(store, () => "acme"), presence: { viewing: async () => [] }, now: () => new Date(record.createdAt), origin: "https://cloud.example.test", log: vi.fn() } as unknown as RouteContext;
  const found = ROUTES.filter(r => r.method === "POST" && r.path.test(`/sessions/${id}/retry`))[0]!;
  return { posts: () => posts, act: async () => { try { return await found.answer(context); } catch (error) { if (error instanceof CodeError) return { status: error.status, body: error.body }; throw error; } } };
}
async function home(t: CodeTask) {
  const store = new LocalWorkSessionStore();await store.put({ ...record, startedBy: { developerId: owner, name: "Ada" } });
  const json = vi.fn(async (_s: unknown, path: string) => { if (path.includes("/v1/dev/tasks/") ) return { task: t }; throw new CodeError(404, { error: { code: "NOT_FOUND", message: "route not found" } }); });
  const context = { client: { json }, session: { access: { developerId: owner, displayName: "Ada" } }, params: [], work: companyScopedWork(store, () => "acme"), presence: { viewing: async () => [] }, now: () => new Date(record.createdAt), origin: "https://cloud.example.test", log: vi.fn() } as unknown as RouteContext;
  const found = ROUTES.filter(r => r.method === "GET" && r.path.test("/home"))[0]!;
  return { act: async () => await found.answer(context) };
}
