// Batch 1204AG (website): the /v1/web proxy for comments on requirements, design and plan (Code API 1.27, Rovara-Code #1886). Before this lane Cloud had no comment POST route, so a comment answered 501.
import { describe, expect, it } from "vitest";
import { COMMENT_ROUTES, COMMENT_WORDS } from "../../packages/cloud-server/src/comment-routes.js";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import type { RouteContext } from "../../packages/cloud-server/src/routes.js";

const TASK = "11111111-1111-4111-8111-111111111111";
const COMMENT = "22222222-2222-4222-8222-222222222222";
const REQUEST = "33333333-3333-4333-8333-333333333333";
const route = (method: string, path: string) => COMMENT_ROUTES.find((entry) => entry.method === method && entry.path.test(path))!;
interface Call { path: string; init?: { method?: string; body?: unknown } }
function context(options: { reply: (path: string, init?: Call["init"]) => unknown; query?: string; body?: unknown; params?: string[] }) {
  const calls: Call[] = [];
  const ctx = {
    client: { json: async (_session: unknown, path: string, init?: Call["init"]) => { calls.push({ path, ...(init === undefined ? {} : { init }) });return options.reply(path, init); } },
    session: {}, params: options.params ?? [TASK], query: new URLSearchParams(options.query ?? ""), body: options.body,
  } as unknown as RouteContext;
  return { ctx, calls };
}
const PERSON = "44444444-4444-4444-8444-444444444444";
const people = (role: string | null, you = true) => ({ view: { revision: 1, orphaned: false, canManage: false, canTakeOwnership: false, people: [{ personId: PERSON, name: "Priya", role: role ?? "viewer", you, effectiveRole: role }, { personId: "55555555-5555-4555-8555-555555555555", name: "Sam", role: "owner", you: false, effectiveRole: "owner" }] } });
const codeComment = { commentId: COMMENT, document: "plan", author: { developerId: "d1", name: "Priya" }, text: "Say how long", at: "2026-12-04T12:00:00.000Z", rev: 1, resolved: false, anchor: "1", version: 2, kind: "review" };
const missing = () => new CodeError(404, { error: { code: "NOT_FOUND", message: "route not found" } });
const read = (answer: { body: unknown }) => answer.body as { comments?: Array<Record<string, unknown>>; comment?: Record<string, unknown>; you?: { role: string }; error?: { code: string; message: string } };

describe("listing comments", () => {
  it("passes version, kind and handled on, narrows by document and version, and says what the reader is on the task", async () => {
    const handled = { outcome: "not_changed", reason: "Three is the rule", version: 3 };
    const { ctx, calls } = context({ query: "document=plan&version=2", reply: (path) => path.endsWith("/people") ? people("commenter") : { comments: [{ ...codeComment, handled, secret: "drop" }] } });
    const answer = await route("GET", `/tasks/${TASK}/comments`).answer(ctx);
    expect(answer.status).toBe(200);
    expect(calls.map((call) => call.path).sort()).toEqual([`/v1/dev/tasks/${TASK}/comments?document=plan&version=2`, `/v1/dev/tasks/${TASK}/people`]);
    expect(read(answer).comments).toEqual([{ commentId: COMMENT, document: "plan", author: { developerId: "d1", name: "Priya" }, text: "Say how long", at: "2026-12-04T12:00:00.000Z", rev: 1, resolved: false, anchor: "1", version: 2, kind: "review", handled }]);
    expect(read(answer).you).toEqual({ role: "commenter" });
  });
  it("leaves out a kind or an outcome it does not know and reads an older Code's comment that has none of the new fields", async () => {
    const { ctx } = context({ reply: (path) => path.endsWith("/people") ? people("owner") : { comments: [{ ...codeComment, kind: "shout", handled: { outcome: "maybe", version: 3 } }, { commentId: COMMENT, author: {}, text: "Old", at: "x" }] } });
    const comments = read(await route("GET", `/tasks/${TASK}/comments`).answer(ctx)).comments!;
    expect(comments[0]).not.toHaveProperty("kind");
    expect(comments[0]).not.toHaveProperty("handled");
    expect(comments[1]).toEqual({ commentId: COMMENT, author: {}, text: "Old", at: "x" });
  });
  it("calls a person not on the People list 'other', and claims no role when the People view cannot be read", async () => {
    const other = context({ reply: (path) => path.endsWith("/people") ? people(null, false) : { comments: [] } });
    expect(read(await route("GET", `/tasks/${TASK}/comments`).answer(other.ctx)).you).toEqual({ role: "other" });
    const unread = context({ reply: (path) => { if (path.endsWith("/people")) throw missing();return { comments: [] }; } });
    expect(read(await route("GET", `/tasks/${TASK}/comments`).answer(unread.ctx))).toEqual({ comments: [] });
  });
  it("refuses a filter that is not a document or a version, without asking Code", async () => {
    for (const query of ["document=notes", "version=0", "version=x", "other=1"]) {
      const { ctx, calls } = context({ query, reply: () => ({ comments: [] }) });
      const answer = await route("GET", `/tasks/${TASK}/comments`).answer(ctx);
      expect(answer).toMatchObject({ status: 400, body: { error: { code: "CONFIG_INVALID", message: COMMENT_WORDS.invalidQuery } } });
      expect(calls).toEqual([]);
    }
  });
  it("answers 501 NOT_ON_CODE_YET for a Code without the route, in the fixed words", async () => {
    for (const error of [missing(), new CodeError(501, { error: { code: "NOT_ON_CODE_YET", message: "x" } })]) {
      const { ctx } = context({ reply: () => { throw error; } });
      expect(await route("GET", `/tasks/${TASK}/comments`).answer(ctx)).toEqual({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Comments aren't available on this installation yet." } } });
    }
  });
});

describe("posting a comment", () => {
  it("forwards the comment as the person and answers Code's comment, with its kind, at 201", async () => {
    const { ctx, calls } = context({ body: { requestId: REQUEST, document: "design", text: "  Why a growing wait?  ", anchor: "2", replyTo: COMMENT, version: 1, kind: "review", handled: "x", extra: 1 }, reply: () => ({ comment: { ...codeComment, document: "design", kind: "note", version: 1 } }) });
    const answer = await route("POST", `/tasks/${TASK}/comments`).answer(ctx);
    expect(calls).toEqual([{ path: `/v1/dev/tasks/${TASK}/comments`, init: { method: "POST", body: { requestId: REQUEST, document: "design", text: "Why a growing wait?", anchor: "2", replyTo: COMMENT, version: 1 } } }]);
    expect(answer.status).toBe(201);
    expect(read(answer).comment).toMatchObject({ commentId: COMMENT, kind: "note", version: 1 });
  });
  it("refuses a body that is not what the page sends without asking Code", async () => {
    const bad = [undefined, {}, { requestId: "no", document: "plan", text: "x" }, { requestId: REQUEST, document: "notes", text: "x" }, { requestId: REQUEST, document: "plan", text: "   " }, { requestId: REQUEST, document: "plan", text: "x".repeat(2001) },
      { requestId: REQUEST, document: "plan", text: "x", replyTo: "nope" }, { requestId: REQUEST, document: "plan", text: "x", version: 0 }, { requestId: REQUEST, document: "plan", text: "x", anchor: "" }];
    for (const body of bad) {
      const { ctx, calls } = context({ body, reply: () => ({}) });
      expect(await route("POST", `/tasks/${TASK}/comments`).answer(ctx)).toMatchObject({ status: 400, body: { error: { code: "CONFIG_INVALID" } } });
      expect(calls).toEqual([]);
    }
  });
  it("answers 501 NOT_ON_CODE_YET, never 'saved', for a Code without the route; Code's own refusals reach the handler as they are", async () => {
    const gone = context({ body: { requestId: REQUEST, document: "plan", text: "x" }, reply: () => { throw missing(); } });
    expect(await route("POST", `/tasks/${TASK}/comments`).answer(gone.ctx)).toMatchObject({ status: 501, body: { error: { code: "NOT_ON_CODE_YET" } } });
    const refused = new CodeError(403, { error: { code: "FORBIDDEN", message: "No." } });
    const denied = context({ body: { requestId: REQUEST, document: "plan", text: "x" }, reply: () => { throw refused; } });
    await expect(route("POST", `/tasks/${TASK}/comments`).answer(denied.ctx)).rejects.toBe(refused);
  });
  it("refuses an answer that is not a comment", async () => {
    const { ctx } = context({ body: { requestId: REQUEST, document: "plan", text: "x" }, reply: () => ({ ok: true }) });
    expect(await route("POST", `/tasks/${TASK}/comments`).answer(ctx)).toMatchObject({ status: 502, body: { error: { code: "INVALID_RESPONSE" } } });
  });
});

describe("resolving a comment", () => {
  it("forwards resolve and open-again to Code's resolve route, and answers the comment", async () => {
    const path = `/tasks/${TASK}/comments/${COMMENT}/resolve`;
    expect(route("POST", path)).toBeDefined();
    for (const resolved of [true, false]) {
      const { ctx, calls } = context({ params: [TASK, COMMENT], body: { requestId: REQUEST, resolved }, reply: () => ({ comment: { ...codeComment, resolved } }) });
      const answer = await route("POST", path).answer(ctx);
      expect(calls).toEqual([{ path: `/v1/dev/tasks/${TASK}/comments/${COMMENT}/resolve`, init: { method: "POST", body: { requestId: REQUEST, resolved } } }]);
      expect(answer.status).toBe(200);
      expect(read(answer).comment).toMatchObject({ resolved });
    }
  });
  it("resolves when no flag is sent, refuses anything else without asking Code, and answers 501 for an older Code", async () => {
    const plain = context({ params: [TASK, COMMENT], body: {}, reply: () => ({ comment: codeComment }) });
    await route("POST", `/tasks/${TASK}/comments/${COMMENT}/resolve`).answer(plain.ctx);
    expect(plain.calls[0]!.init!.body).toEqual({ resolved: true });
    for (const body of [{ resolved: "yes" }, { text: "x" }, { requestId: "no" }, "x"]) {
      const { ctx, calls } = context({ params: [TASK, COMMENT], body, reply: () => ({}) });
      expect(await route("POST", `/tasks/${TASK}/comments/${COMMENT}/resolve`).answer(ctx)).toMatchObject({ status: 400 });
      expect(calls).toEqual([]);
    }
    const old = context({ params: [TASK, COMMENT], body: { resolved: true }, reply: () => { throw missing(); } });
    expect(await route("POST", `/tasks/${TASK}/comments/${COMMENT}/resolve`).answer(old.ctx)).toMatchObject({ status: 501, body: { error: { code: "NOT_ON_CODE_YET" } } });
  });
});
