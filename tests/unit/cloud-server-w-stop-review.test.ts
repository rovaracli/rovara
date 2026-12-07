// W-STOP review fixes (PR 535): a task paused at its limit during review is a pause, never a failure, never a review stop. Home, the Live tile, send-back and accept-findings
// all answer it the way Code does (Code e046cf034, spendIsNotBlocking), and Cloud's spend approval is the task's owner's or a co-owner's only. Started as Opus's probes.
import { expect, it, vi } from "vitest";
import { PAUSED_AT_LIMIT_REFUSAL_WORDS, ROUTES, type RouteContext } from "../../packages/cloud-server/src/routes.js";
import { blockedReview, liveTile, pausedAtLimit, reviewChoices, sessionStatus, sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import { companyScopedWork, LocalWorkSessionStore } from "../../packages/cloud-server/src/work-sessions.js";

const id = "ses_aaaaaaaaaaaaaaaaaaaa", taskId = "11111111-1111-4111-8111-111111111111", requestId = "22222222-2222-4222-8222-222222222222", owner = "a".repeat(64), other = "b".repeat(64);
const record = { sessionId: id, taskId, project: "payments", owner: { developerId: owner, name: "Ada" }, startedBy: { developerId: owner, name: "Ada" }, createdAt: "2026-11-22T00:00:00Z", revision: 1, companyId: "acme" };
const digest = "d".repeat(64);
// A review step held at the task's limit: the last run SUCCEEDED (verification passed), the review round was refused for room, so the workflow is BLOCKED with Code's keep_going stop (Code e046cf034 keepGoingStopOf).
const pausedReview = (fields: object = {}): CodeTask => ({
  taskId, title: "Fix refunds", project: "payments", status: "SUCCEEDED", createdAt: record.createdAt, updatedAt: record.createdAt,
  workflow: { stage: "REVIEW", state: "BLOCKED", revision: 16, stop: { limit: "keep_going" }, candidate: { digest }, verification: { candidateDigest: digest, results: [{ status: "PASS" }] }, reviews: [{ role: "CRITIC", candidateDigest: digest, status: "SUCCEEDED", findings: ["Refund amount is not validated."] }] },
  blocked: { kind: "paused_at_limit", reason: "Paused at its limit. The task has not failed: nothing was lost.", next: "Choose Keep going to add more and continue, or close the task.", actions: ["keep_going"], primary: "keep_going" },
  ...fields,
} as unknown as CodeTask);

function contextFor(who: string, t: CodeTask, body: Record<string, unknown> = {}, people: unknown = { view: { revision: 1, orphaned: false, canManage: false, canTakeOwnership: false, people: [] } }, peopleFails = false) {
  const store = new LocalWorkSessionStore();
  const posts: string[] = [];
  const json = vi.fn(async (_s: unknown, path: string, init?: { method?: string }) => {
    if (init?.method === "POST") { posts.push(path);return { task: t }; }
    if (path.endsWith("/people")) { if (peopleFails) throw new CodeError(503, { error: { code: "UNAVAILABLE", message: "x" } });return people; }
    if (path.includes("/v1/dev/tasks/")) return { task: t };
    throw new CodeError(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  });
  const context = { client: { json }, session: { access: { developerId: who, displayName: "Ada" } }, params: [id], body, work: companyScopedWork(store, () => "acme"), presence: { viewing: async () => [] }, now: () => new Date(record.createdAt), origin: "https://cloud.example.test", log: vi.fn() } as unknown as RouteContext;
  return { store, posts, context };
}
const answer = async (method: string, path: string, c: ReturnType<typeof contextFor>) => {
  await c.store.put(record);
  const found = ROUTES.filter(r => r.method === method && r.path.test(path))[0]!;
  try { return await found.answer(c.context); } catch (error) { if (error instanceof CodeError) return { status: error.status, body: error.body };throw error; }
};

it("a task paused at its limit during review is paused, and is no review stop", () => {
  const t = pausedReview();
  expect(pausedAtLimit(t)).toBe(true);
  expect(sessionStatus(t)).toBe("paused");
  expect(blockedReview(t)).toBeUndefined();
});

it("Home never shows the owner's paused review task as a failure (owner rule: a pause is not a failure)", async () => {
  const c = contextFor(owner, pausedReview());
  const res = await answer("GET", "/home", c);
  const cards = (res.body as { cards: Array<{ kind: string; reason: string }> }).cards;
  expect(cards).toHaveLength(1);
  expect(cards[0]!.kind).not.toBe("failure");
  expect(cards[0]!.reason).toMatch(/paused at its limit/u);
});

it("a paused review offers no review findings choice (Code e046cf034 spendIsNotBlocking refuses send-back and findings on a paused task)", () => {
  expect(reviewChoices(pausedReview())).toBeUndefined();
});

it("send-back on a paused review is refused with Code's paused sentence and never reaches Code", async () => {
  const c = contextFor(owner, pausedReview(), { requestId, expectedRevision: 16, candidateDigest: digest });
  const res = await answer("POST", `/sessions/${id}/send-back`, c);
  expect(c.posts).toEqual([]);
  expect(res.status).toBe(409);
  expect((res.body as { error: { message: string } }).error.message).toBe(PAUSED_AT_LIMIT_REFUSAL_WORDS);
});

it("accept-findings on a paused review is refused with Code's paused sentence and never reaches Code", async () => {
  const c = contextFor(owner, pausedReview(), { requestId, reason: "Accepted risk.", expectedRevision: 16, candidateDigest: digest });
  const res = await answer("POST", `/sessions/${id}/accept-findings`, c);
  expect(c.posts).toEqual([]);
  expect(res.status).toBe(409);
  expect((res.body as { error: { message: string } }).error.message).toBe(PAUSED_AT_LIMIT_REFUSAL_WORDS);
});

it("the retry route on the same paused review: 409 for the owner, 403 for an admin not on the task, Code never asked", async () => {
  const mine = contextFor(owner, pausedReview(), { requestId, expectedRevision: 16, candidateDigest: digest });
  expect((await answer("POST", `/sessions/${id}/retry`, mine)).status).toBe(409);
  expect(mine.posts).toEqual([]);
  const admin = contextFor(other, pausedReview(), { requestId, expectedRevision: 16, candidateDigest: digest });
  expect((await answer("POST", `/sessions/${id}/retry`, admin)).status).toBe(403);
  expect(admin.posts).toEqual([]);
});

it("an admin not on the task, and a co-owner, are offered no Close on a paused task by Cloud's session view; the owner is", () => {
  const t = pausedReview();
  const view = (who: string, extras = {}) => sessionView(record, t, { developerId: who, companyRole: "admin" }, "https://cloud.example.test", undefined, extras);
  expect(view(owner).you.actions).toContain("close");
  expect(view(other).you.actions).not.toContain("close");
  expect(view(other).you.actions).not.toContain("retry");
  expect(view(other, { coOwner: true }).you.actions).not.toContain("close");
});

it("send-back and accept-findings on a paused review: a person who is not on the task gets 403, never the paused sentence, and Code is never asked", async () => {
  for (const [path, body] of [["send-back", { requestId, expectedRevision: 16, candidateDigest: digest }], ["accept-findings", { requestId, reason: "Accepted risk.", expectedRevision: 16, candidateDigest: digest }]] as const) {
    const c = contextFor(other, pausedReview(), body);
    expect((await answer("POST", `/sessions/${id}/${path}`, c)).status).toBe(403);
    expect(c.posts).toEqual([]);
  }
});

it("the Live tile of a task paused during review says 'Paused at its limit', never 'Review couldn't finish'", () => {
  const t = pausedReview({ workflow: { ...pausedReview().workflow, reviews: [{ role: "CRITIC", candidateDigest: digest, status: "FAILED", failureReason: "TIMEOUT" }] } });
  expect(liveTile(record, t, { developerId: owner }, "https://cloud.example.test")).toMatchObject({ status: "paused", statusWords: "Paused at its limit" });
});

// Spend approval (Keep going) is the task's owner's or a co-owner's. An admin who is not on the task gets 403 and Code is never asked.
const decide = async (who: string, subject: string, opts: { people?: unknown; peopleFails?: boolean; kind?: string } = {}) => {
  const c = contextFor(who, pausedReview(), { requestId }, opts.people, opts.peopleFails);
  await c.store.put(record);
  const path = `/decisions/${opts.kind ?? "approve_spend"}/${subject}/approve`;
  const found = ROUTES.filter(r => r.method === "POST" && r.path.test(path))[0]!;
  const params = found.path.exec(path)!.slice(1);
  try { return { res: await found.answer({ ...c.context, params, query: new URLSearchParams() }), c }; } catch (error) { if (error instanceof CodeError) return { res: { status: error.status, body: error.body }, c }; throw error; }
};
const spendApproval = (who: string, people?: unknown) => decide(who, taskId, { people });
const coOwnerPeople = { view: { revision: 1, orphaned: false, canManage: false, canTakeOwnership: false, people: [{ personId: "33333333-3333-4333-8333-333333333333", name: "Bo", role: "owner", you: true, effectiveRole: "owner" }] } };

it("approving Keep going: a person who is not on the task gets 403 and Code is never asked", async () => {
  const { res, c } = await spendApproval(other);
  expect(res.status).toBe(403);
  expect(c.posts).toEqual([]);
});

it("approving Keep going: the task's owner and a People co-owner are passed on to Code", async () => {
  for (const [who, people] of [[owner, undefined], [other, coOwnerPeople]] as const) {
    const { c } = await spendApproval(who, people);
    expect(c.posts).toEqual([`/v1/app/decisions/approve_spend/${taskId}/approve`]);
  }
});

it("approving Keep going: an upper-case task id does not get a person who is not on the task past the gate, and the owner is still passed on", async () => {
  const refused = await decide(other, taskId.toUpperCase());
  expect(refused.res.status).toBe(403);
  expect(refused.c.posts).toEqual([]);
  expect((await decide(owner, taskId.toUpperCase())).c.posts).toHaveLength(1);
});

it("approving Keep going: a failed People read refuses the person (fail closed) and Code is never asked", async () => {
  const failed = await decide(other, taskId, { peopleFails: true });
  expect(failed.res.status).toBe(403);
  expect(failed.c.posts).toEqual([]);
});

it("the spend gate leaves other kinds of decision alone", async () => {
  expect((await decide(other, taskId, { kind: "approve_plan" })).c.posts).toHaveLength(1);
});

// Controls: a review that is NOT paused is still a review stop, with its Retry reviews and review choices.
const realReview = (status = "FINDINGS"): CodeTask => ({
  taskId, title: "Fix refunds", project: "payments", status: "SUCCEEDED", createdAt: record.createdAt, updatedAt: record.createdAt,
  workflow: { stage: "REVIEW", state: "BLOCKED", revision: 16, candidate: { digest }, verification: { candidateDigest: digest, results: [{ status: "PASS" }] }, reviews: [{ role: "CRITIC", candidateDigest: digest, status, ...(status === "FAILED" ? { failureReason: "TIMEOUT" } : { findings: [{ origin: "INTRODUCED", severity: "HIGH", text: "Refund amount is not validated." }] }) }] },
} as unknown as CodeTask);

it("a review that is not paused is still a review stop, with Retry reviews and review choices", () => {
  const t = realReview();
  expect(pausedAtLimit(t)).toBe(false);
  expect(blockedReview(t)).toMatchObject({ unfinished: false, retry: { expectedRevision: 16, candidateDigest: digest } });
  expect(reviewChoices(t)).toBeDefined();
});

it("a review that is not paused and could not finish says so on the Live tile", () => {
  expect(liveTile(record, realReview("FAILED"), { developerId: owner }, "https://cloud.example.test").statusWords).toBe("Review couldn't finish");
});

it("Home shows the owner's real review stop as a failure with Retry reviews", async () => {
  const c = contextFor(owner, realReview());
  const res = await answer("GET", "/home", c);
  const cards = (res.body as { cards: Array<{ kind: string; buttons: Array<{ label: string }> }> }).cards;
  expect(cards[0]!.kind).toBe("failure");
  expect(cards[0]!.buttons.map(b => b.label)).toContain("Retry reviews");
});
