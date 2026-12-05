import { describe, expect, it } from "vitest";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import { TASK_MESSAGE_ROUTES, TASK_MESSAGE_WORDS } from "../../packages/cloud-server/src/task-message-routes.js";
import { sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import type { RouteContext } from "../../packages/cloud-server/src/routes.js";
import type { WorkSession } from "../../packages/cloud-server/src/work-sessions.js";

// Batch 1204AE: Cloud forwards a person's message to Rovara Code's task-keyed messages route (#1883) as the signed-in person, and says "not on Code yet" only when this Code has no such route.
const TASK = "11111111-1111-4111-8111-111111111111", SES = "ses_aaaaaaaaaaaaaaaaaaaa", REQ = "33333333-3333-4333-8333-333333333333";
const message = { messageId: "msg_1", source: "web", author: { developerId: "a".repeat(64), name: "Ada" }, text: "Use the retry helper.", at: "2026-12-05T21:10:00.000Z", state: "sent" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const [post, probe] = [TASK_MESSAGE_ROUTES.find((route) => route.method === "POST")!, TASK_MESSAGE_ROUTES.find((route) => route.method === "GET")!];
const refusal = (status: number, code: string, text: string) => new CodeError(status, { error: { code, message: text } });
function run(route: typeof post, options: { body?: unknown; code?: (path: string, init: { method?: string; body?: unknown }) => unknown; known?: boolean }) {
  const calls: Array<{ path: string; method?: string; body?: unknown }> = [];
  const context = {
    params: [SES], body: options.body, session: {},
    work: { get: async () => (options.known === false ? undefined : { sessionId: SES, taskId: TASK }) },
    client: { json: async (_session: unknown, path: string, init: { method?: string; body?: unknown } = {}) => { calls.push({ path, ...init }); const out = options.code?.(path, init); if (out instanceof Error) throw out; return out; } },
  } as unknown as RouteContext;
  return { calls, answer: () => route.answer(context) };
}

describe("POST /sessions/{id}/task-messages", () => {
  it("forwards the text to Code's task route as a steer, once, and returns Code's message", async () => {
    const r = run(post, { body: { requestId: REQ, text: "Use the retry helper." }, code: () => ({ message }) });
    expect(await r.answer()).toEqual({ status: 201, body: { message } });
    expect(r.calls).toEqual([{ path: `/v1/dev/tasks/${TASK}/messages`, method: "POST", body: { requestId: REQ, kind: "steer", text: "Use the retry helper." } }]);
  });

  it("refuses an empty text, a text over 2,000 characters (never cut) and a bad request id, without asking Code", async () => {
    for (const [body, words] of [[{ requestId: REQ, text: "   " }, TASK_MESSAGE_WORDS.empty], [{ requestId: REQ, text: "x".repeat(2001) }, TASK_MESSAGE_WORDS.tooLong], [{ requestId: "nope", text: "hi" }, TASK_MESSAGE_WORDS.requestId]] as const) {
      const r = run(post, { body });
      expect(await r.answer()).toMatchObject({ status: 400, body: { error: { message: words } } });
      expect(r.calls).toEqual([]);
    }
    expect((await run(post, { body: { requestId: REQ, text: "x".repeat(2000) }, code: () => ({ message }) }).answer()).status).toBe(201);
  });

  it("says NOT_ON_CODE_YET only when this Code has no such route (unknown-route 404, the core's not-yet 404, 405, 501)", async () => {
    for (const absent of [refusal(404, "NOT_FOUND", "route not found"), refusal(404, "NOT_FOUND", "That is not on the core engine on this install yet."), refusal(405, "METHOD_NOT_ALLOWED", "no"), refusal(501, "NOT_IMPLEMENTED", "no")]) {
      expect(await run(post, { body: { requestId: REQ, text: "hi" }, code: () => absent }).answer()).toEqual({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: TASK_MESSAGE_WORDS.notYet } } });
    }
  });

  it("lets Code's own refusals (not the owner, task closed, hourly limit) pass through in its words", async () => {
    const forbidden = refusal(403, "FORBIDDEN", "Only the task's owner can message Rovara.");
    await expect(run(post, { body: { requestId: REQ, text: "hi" }, code: () => forbidden }).answer()).rejects.toBe(forbidden);
  });

  it("answers an unknown session as not found without asking Code", async () => {
    const r = run(post, { body: { requestId: REQ, text: "hi" }, known: false });
    expect(await r.answer()).toMatchObject({ status: 404 });
    expect(r.calls).toEqual([]);
  });
});

describe("GET /sessions/{id}/task-messages (does this Code take messages?)", () => {
  it("is 501 NOT_ON_CODE_YET while Code has no route, so the page shows no message box", async () => {
    expect(await run(probe, { code: () => refusal(404, "NOT_FOUND", "route not found") }).answer()).toMatchObject({ status: 501, body: { error: { code: "NOT_ON_CODE_YET" } } });
  });

  it("is supported once the route answers, with whatever it says about an empty text, and saves nothing (the text is empty)", async () => {
    for (const answers of [refusal(400, "CONFIG_INVALID", "empty"), refusal(403, "FORBIDDEN", "no"), refusal(429, "TASK_BUSY", "slow down")]) {
      const r = run(probe, { code: () => answers });
      expect(await r.answer()).toEqual({ status: 200, body: { supported: true } });
      expect(r.calls).toHaveLength(1);
      expect(r.calls[0]).toMatchObject({ path: `/v1/dev/tasks/${TASK}/messages`, method: "POST", body: { kind: "steer", text: "" } });
      expect((r.calls[0]!.body as { requestId: string }).requestId).toMatch(UUID);
    }
  });

  it("does not guess when Code is down", async () => {
    const down = refusal(503, "UNAVAILABLE", "down");
    await expect(run(probe, { code: () => down }).answer()).rejects.toBe(down);
  });
});

describe("who is offered Stop while Rovara works", () => {
  const record = { sessionId: SES, taskId: TASK, project: "payments", startedBy: { developerId: "a".repeat(64), name: "Ada" }, owner: { developerId: "a".repeat(64), name: "Ada" }, createdAt: "2026-12-05T20:00:00.000Z", revision: 1 } as WorkSession;
  const task = { taskId: TASK, title: "t", project: "payments", status: "RUNNING", updatedAt: "2026-12-05T21:00:00.000Z", createdAt: "2026-12-05T20:00:00.000Z", events: [] } as unknown as CodeTask;
  const actions = (who: string, extras = {}) => sessionView(record, task, { developerId: who }, "https://cloud.example.test", undefined, extras).you.actions;
  it("the owner and a People owner are offered Stop; a reader is not", () => {
    expect(actions("a".repeat(64))).toContain("stop");
    expect(actions("b".repeat(64), { coOwner: true })).toContain("stop");
    expect(actions("b".repeat(64))).not.toContain("stop");
  });
});
