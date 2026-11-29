// ENV-UI PR1: Cloud forwards a project's Environment to Code as the signed-in person, adds no rule of its own, and never hands on an answer it cannot read.
import { describe, expect, it, vi } from "vitest";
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
