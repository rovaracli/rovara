// ENV-UI PR1: Cloud forwards a project's Environment to Code as the signed-in person, adds no rule of its own, and never hands on an answer it cannot read.
import { describe, expect, it, vi } from "vitest";
import { AgentXErrorCodeSchema, errorStatus } from "../../packages/contracts/src/errors.js";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import { ENVIRONMENT_ROUTES } from "../../packages/cloud-server/src/environment-routes.js";
import { ROUTES, type RouteContext } from "../../packages/cloud-server/src/routes.js";

const [READ, SCAN, SAVE] = ENVIRONMENT_ROUTES;
const view = { repos: [{ repo: "api", state: "set_up", current: { repo: "api", revision: 1, digest: "a".repeat(64), install: [{ text: "npm ci", source: { kind: "person" } }], checks: [] }, extraFromANewerCode: 1 }, { repo: "web", state: "not_set_up", words: "No setup is saved." }] };
const context = (reply: unknown, parts: { params?: string[]; query?: string; body?: unknown } = {}) => {
  const session = { accessToken: "person" }, json = vi.fn(async () => { if (typeof reply === "function") return (reply as () => never)(); return reply; });
  return { ctx: { client: { json }, session, params: parts.params ?? ["payments"], query: new URLSearchParams(parts.query ?? ""), body: parts.body } as unknown as RouteContext, json, session };
};
const save = { expectedRevision: 1, install: [{ text: "npm ci" }], checks: [] };

describe("Environment routes", () => {
  it("are registered for the read, the scan and the save", () => {
    expect(ROUTES.some(route => route.method === "GET" && route.path.test("/projects/payments/environment"))).toBe(true);
    expect(ROUTES.some(route => route.method === "GET" && route.path.test("/projects/payments/environment/scan"))).toBe(true);
    expect(ROUTES.some(route => route.method === "PUT" && route.path.test("/projects/payments/environment/api"))).toBe(true);
  });
  it("read: asks Code as the person, and passes what it said on, unknown members included", async () => {
    const c = context(view);
    const answer = await READ!.answer(c.ctx);
    expect(answer.status).toBe(200);
    expect((answer.body as typeof view).repos[0]).toMatchObject({ repo: "api", extraFromANewerCode: 1 });
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/dev/projects/payments/environment");
  });
  it("read: a state Code names that this copy does not know reads as unknown, and a damaged answer is a 502 and never a guess", async () => {
    const odd = await READ!.answer(context({ repos: [{ repo: "api", state: "from_the_future" }] }).ctx);
    expect((odd.body as { repos: Array<{ state: string }> }).repos[0]!.state).toBe("unknown");
    expect((await READ!.answer(context({ repos: "nope" }).ctx)).status).toBe(502);
  });
  it("read: Code's refusal passes through (the handler turns the CodeError into Code's own answer)", async () => {
    const c = context(() => { throw new CodeError(404, { error: { code: "NOT_FOUND", message: "no" } }); });
    await expect(READ!.answer(c.ctx)).rejects.toMatchObject({ status: 404 });
  });
  it("read: a project name that cannot be one never reaches Code", async () => {
    const c = context(view, { params: ["../x"] });
    expect((await READ!.answer(c.ctx)).status).toBe(404);
    expect(c.json).not.toHaveBeenCalled();
  });
  it("save: sends the body once as a PUT for that repository and answers Code's receipt", async () => {
    const c = context({ repo: "api", revision: 2, digest: "b".repeat(64) }, { params: ["payments", "api"], body: save });
    const answer = await SAVE!.answer(c.ctx);
    expect(answer).toEqual({ status: 200, body: { repo: "api", revision: 2, digest: "b".repeat(64) } });
    expect(c.json).toHaveBeenCalledTimes(1);
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/dev/projects/payments/environment/api", { method: "PUT", body: save });
  });
  it("save: judges only the shape of the body; a line Code may refuse still goes to Code, so the person reads Code's words", async () => {
    const odd = { ...save, install: [{ text: "x".repeat(5000) }] };
    const c = context({ repo: "api", revision: 2, digest: "b".repeat(64) }, { params: ["payments", "api"], body: odd });
    expect((await SAVE!.answer(c.ctx)).status).toBe(200);
    expect(c.json).toHaveBeenCalledTimes(1);
  });
  it.each([[{ install: [] }], [{ ...save, installs: [] }], [{ ...save, install: ["npm ci"] }], ["text"], [undefined]])("save: a body that is not a save never reaches Code (%j)", async body => {
    const c = context({}, { params: ["payments", "api"], body });
    expect((await SAVE!.answer(c.ctx)).status).toBe(400);
    expect(c.json).not.toHaveBeenCalled();
  });
  it("save: an unknown outcome and Code's refusals pass through unchanged, and an unreadable receipt after Code answered is an unknown outcome (503)", async () => {
    const stale = context(() => { throw new CodeError(409, { error: { code: "CHANGE_STALE", message: "changed" } }); }, { params: ["payments", "api"], body: save });
    await expect(SAVE!.answer(stale.ctx)).rejects.toMatchObject({ status: 409, body: { error: { code: "CHANGE_STALE" } } });
    expect(stale.json).toHaveBeenCalledTimes(1);
    // A damaged saved setup: Code's refusal (409, ENVIRONMENT_UNREADABLE, its own sentence) passes through, and the code is one Cloud's schema knows.
    const unreadable = context(() => { throw new CodeError(409, { error: { code: "ENVIRONMENT_UNREADABLE", message: "The saved setup for this repository could not be read." } }); }, { params: ["payments", "api"], body: save });
    await expect(SAVE!.answer(unreadable.ctx)).rejects.toMatchObject({ status: 409, body: { error: { code: "ENVIRONMENT_UNREADABLE", message: "The saved setup for this repository could not be read." } } });
    expect(AgentXErrorCodeSchema.safeParse("ENVIRONMENT_UNREADABLE").success).toBe(true);
    expect(errorStatus("ENVIRONMENT_UNREADABLE")).toBe(409);
    // Code answered 2xx, so the save happened: a receipt that does not read is an unknown outcome, never a refusal.
    expect(await SAVE!.answer(context({ revision: "two" }, { params: ["payments", "api"], body: save }).ctx)).toMatchObject({ status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE" } } });
  });
  it("scan: asks for exactly one repository, reads it tolerantly, and an unknown state reads unavailable", async () => {
    const scan = { repo: "web", state: "read", install: [{ text: "npm ci", source: { kind: "scan", file: "package-lock.json" } }], checks: [], notes: [], future: true };
    const c = context(scan, { query: "repo=web" });
    const answer = await SCAN!.answer(c.ctx);
    expect(answer.status).toBe(200);
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/dev/projects/payments/environment/scan?repo=web");
    expect(((await SCAN!.answer(context({ ...scan, state: "from_the_future" }, { query: "repo=web" }).ctx)).body as { state: string }).state).toBe("unavailable");
    const none = context(scan, { query: "" });
    expect((await SCAN!.answer(none.ctx)).status).toBe(400);
    expect(none.json).not.toHaveBeenCalled();
  });
});

describe("Environment routes: the Get ready run", () => {
  const RUN = ENVIRONMENT_ROUTES.slice(3);
  const [RUN_READ, RUN_START, RUN_STOP, RUN_JOURNAL] = RUN;
  const view = { status: "done", todos: [{ id: "scan", label: "Read", state: "done" }], repos: [{ repo: "api", readiness: { key: "ready", words: "Ready", detail: "d" }, draft: { install: [{ text: "npm ci", source: { kind: "scan" } }], checks: [] }, future: 1 }], cost: { aiCents: 0 }, more: true };
  const id = "11111111-1111-4111-8111-111111111111";
  it("read: asks Code as the person (a named run too), passes unknown members, reads an unknown enum as a safe word, and a damaged answer is a 502", async () => {
    const c = context(view, { query: "task=abc" });
    const answer = await RUN_READ!.answer(c.ctx);
    expect(answer.status).toBe(200);
    expect(answer.body).toMatchObject({ more: true, repos: [{ future: 1 }] });
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/dev/projects/payments/environment/session?task=abc");
    expect((await RUN_READ!.answer(context({ ...view, status: "from_the_future", repos: [{ repo: "api", readiness: { key: "newer" } }] }).ctx)).body).toMatchObject({ status: "failed", repos: [{ readiness: { key: "not_started" } }] });
    expect((await RUN_READ!.answer(context("nope").ctx)).status).toBe(502);
    expect((await RUN_READ!.answer(context(view, { query: "task=../x" }).ctx)).status).toBe(400);
  });
  it("start and stop: send exactly the request once, refuse a body that is not one before Code, pass Code's refusals through", async () => {
    const started = context({ sessionId: "s", taskId: "t", repos: [] }, { body: { requestId: id } });
    expect((await RUN_START!.answer(started.ctx)).status).toBe(200);
    expect(started.json).toHaveBeenCalledTimes(1);
    expect(started.json).toHaveBeenCalledWith(started.session, "/v1/dev/projects/payments/environment/session", { method: "POST", body: { requestId: id } });
    for (const body of [{}, { requestId: "x" }, { requestId: id, extra: 1 }]) { const c = context({}, { body }); expect((await RUN_START!.answer(c.ctx)).status).toBe(400); expect(c.json).not.toHaveBeenCalled(); }
    // Code accepted (2xx) but the answer does not read: the run may have started, so it is an unknown outcome, never "could not be read".
    expect(await RUN_START!.answer(context({ nope: true }, { body: { requestId: id } }).ctx)).toMatchObject({ status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE" } } });
    expect(await RUN_STOP!.answer(context("x", { body: { requestId: id } }).ctx)).toMatchObject({ status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE" } } });
    const busy = context(() => { throw new CodeError(409, { error: { code: "WORKSPACE_BUSY", message: "busy" } }); }, { body: { requestId: id } });
    await expect(RUN_START!.answer(busy.ctx)).rejects.toMatchObject({ status: 409, body: { error: { code: "WORKSPACE_BUSY" } } });
    const stopped = context(view, { body: { requestId: id } });
    expect((await RUN_STOP!.answer(stopped.ctx)).status).toBe(200);
    expect(stopped.json).toHaveBeenCalledWith(stopped.session, "/v1/dev/projects/payments/environment/session/stop", { method: "POST", body: { requestId: id } });
    expect((await RUN_STOP!.answer(context(view, { body: {} }).ctx)).status).toBe(400);
  });
  it("read: one malformed draft member is dropped alone and the draft is marked damaged; a draft that is not an object reads as no draft", async () => {
    const odd = { ...view, repos: [{ repo: "api", readiness: { key: "ready", words: "Ready", detail: "d" }, draft: { install: [{ text: "npm ci" }, { x: 1 }], checks: [{ id: "u", label: "U", text: "t" }, 7] } }, { repo: "web", readiness: { key: "ready", words: "Ready", detail: "d" }, draft: "nope" }] };
    const body = (await RUN_READ!.answer(context(odd).ctx)).body as { repos: Array<{ draft?: { install: unknown[]; checks: unknown[]; damaged: boolean } }> };
    expect(body.repos[0]!.draft).toMatchObject({ install: [{ text: "npm ci" }], checks: [{ id: "u" }], damaged: true });
    expect(body.repos[1]!.draft).toBeUndefined();
    const whole = (await RUN_READ!.answer(context({ ...view, repos: [{ repo: "api", readiness: { key: "ready", words: "R", detail: "d" }, draft: { install: [{ text: "npm ci" }], checks: [] } }] }).ctx)).body as { repos: Array<{ draft?: { damaged: boolean } }> };
    expect(whole.repos[0]!.draft?.damaged).toBe(false);
  });
  it("journal: asks for the entries after a number, and refuses anything that is not a number", async () => {
    const c = context({ entries: [{ n: 1, command: "npm ci", exitCode: 0 }], hosts: [] }, { query: "after=3" });
    expect((await RUN_JOURNAL!.answer(c.ctx)).status).toBe(200);
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/dev/projects/payments/environment/session/journal?after=3");
    expect((await RUN_JOURNAL!.answer(context({}, { query: "after=../x" }).ctx)).status).toBe(400);
  });
});
