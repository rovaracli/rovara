// A project's secrets screen (Batch 1205G, gap 7), through Cloud: Code's own routes as the website person. A value goes to Code once in the PUT body and is in no answer; Cloud keeps the answer to its status fields,
// refuses an invented body before Code, never sends a save twice and lets Code say who may (`canEdit`).
import { describe, expect, it, vi } from "vitest";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import { PROJECT_SECRETS_ANSWERS, PROJECT_SECRETS_ROUTES, secretsView } from "../../packages/cloud-server/src/project-secrets-routes.js";
import { ROUTES, type RouteContext } from "../../packages/cloud-server/src/routes.js";

const context = (reply: object | Error, body?: unknown, params = ["payments"], query = "") => {
  const session = { accessToken: "website-session" };
  const json = vi.fn(async () => { if (reply instanceof Error) throw reply;return reply; });
  return { ctx: { client: { json }, session, params, query: new URLSearchParams(query), body } as unknown as RouteContext, json, session };
};
const [READ, PUT, DELETE] = PROJECT_SECRETS_ROUTES as [(typeof PROJECT_SECRETS_ROUTES)[number], (typeof PROJECT_SECRETS_ROUTES)[number], (typeof PROJECT_SECRETS_ROUTES)[number]];
const ID = "6f9c1c34-7a52-4d9e-9a55-0d5d7f1a9e11";
const STATUS = { name: "STRIPE_TEST_KEY", state: "set", revision: 2, setAt: "2026-12-04T12:00:00.000Z" };
const LIST = { secrets: [{ ...STATUS, setBy: "person-1" }, { name: "OLD_TOKEN", state: "not_set", revision: 0 }], canEdit: true };
const SAVE_BODY = { requestId: ID, expectedRevision: 2, value: "sk_test_abcdefgh" };

describe("project secrets, through Cloud", () => {
  it("registers GET, PUT and DELETE on the project's secrets", () => {
    expect(ROUTES.some((route) => route.method === "GET" && route.path.test("/projects/payments/secrets"))).toBe(true);
    expect(ROUTES.some((route) => route.method === "PUT" && route.path.test("/projects/payments/secrets/STRIPE_TEST_KEY"))).toBe(true);
    expect(ROUTES.some((route) => route.method === "DELETE" && route.path.test("/projects/payments/secrets/STRIPE_TEST_KEY"))).toBe(true);
  });
  it("reads Code's list as the website person and keeps only the status fields and Code's own canEdit", async () => {
    const c = context(LIST);
    const result = await READ.answer(c.ctx);
    expect(result).toEqual({ status: 200, body: { project: "payments", canEdit: true, secrets: [STATUS, { name: "OLD_TOKEN", state: "not_set", revision: 0 }] } });
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/dev/projects/payments/secrets", {});
    expect(JSON.stringify(result)).not.toContain("person-1");
  });
  it("treats a missing or non-boolean canEdit as 'may not'", () => {
    expect(secretsView({ secrets: [] }, "payments")).toEqual({ project: "payments", canEdit: false, secrets: [] });
    expect(secretsView({ secrets: [], canEdit: "yes" }, "payments")).toMatchObject({ canEdit: false });
  });
  it("refuses a list that does not read, whole", async () => {
    expect(await READ.answer(context({ secrets: [{ name: "lower", state: "set", revision: 1 }] }).ctx)).toEqual(PROJECT_SECRETS_ANSWERS.unreadable);
    expect(await READ.answer(context({ nothing: true }).ctx)).toEqual(PROJECT_SECRETS_ANSWERS.unreadable);
  });
  it("sends a save once, with the value only in the body to Code, and answers the status line only", async () => {
    const c = context({ ...STATUS, revision: 3, setBy: "person-1" }, SAVE_BODY, ["payments", "STRIPE_TEST_KEY"]);
    const result = await PUT.answer(c.ctx);
    expect(result).toEqual({ status: 200, body: { ...STATUS, revision: 3 } });
    expect(JSON.stringify(result)).not.toContain(SAVE_BODY.value);
    expect(c.json).toHaveBeenCalledTimes(1);
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/dev/projects/payments/secrets/STRIPE_TEST_KEY", { method: "PUT", body: SAVE_BODY });
  });
  it("sends a remove once, to Code's own route", async () => {
    const c = context({ ...STATUS, state: "being_removed" }, { requestId: ID, expectedRevision: 2 }, ["payments", "STRIPE_TEST_KEY"]);
    expect(await DELETE.answer(c.ctx)).toEqual({ status: 200, body: { ...STATUS, state: "being_removed" } });
    expect(c.json).toHaveBeenCalledWith(c.session, "/v1/dev/projects/payments/secrets/STRIPE_TEST_KEY", { method: "DELETE", body: { requestId: ID, expectedRevision: 2 } });
  });
  it.each([
    { ...SAVE_BODY, value: "short" },
    { ...SAVE_BODY, value: "line one\nline two" },
    { ...SAVE_BODY, requestId: "x" },
    { ...SAVE_BODY, companyId: "foreign" },
    { requestId: ID, expectedRevision: -1, value: "sk_test_abcdefgh" },
  ])("refuses an invented save before Code", async (body) => {
    const c = context(STATUS, body, ["payments", "STRIPE_TEST_KEY"]);
    expect(await PUT.answer(c.ctx)).toEqual(PROJECT_SECRETS_ANSWERS.invalid);
    expect(c.json).not.toHaveBeenCalled();
  });
  it("refuses a name that is not capitals, a project name Code would never take, and any query, before Code", async () => {
    for (const [route, params, body, query] of [[PUT, ["payments", "lower"], SAVE_BODY, ""], [DELETE, ["payments", "A-B"], { requestId: ID, expectedRevision: 0 }, ""], [PUT, ["payments", "OK_NAME"], SAVE_BODY, "company=foreign"], [READ, ["payments"], undefined, "company=foreign"]] as const) {
      const c = context(STATUS, body, [...params], query);
      expect(await route.answer(c.ctx)).toEqual(PROJECT_SECRETS_ANSWERS.invalid);
      expect(c.json).not.toHaveBeenCalled();
    }
    const c = context(LIST, undefined, ["../x"]);
    expect(await READ.answer(c.ctx)).toEqual(PROJECT_SECRETS_ANSWERS.notFound);
    expect(c.json).not.toHaveBeenCalled();
  });
  it("turns Code's not-served answer into 501 NOT_ON_CODE_YET", async () => {
    const notYet = new CodeError(404, { error: { code: "NOT_FOUND", message: "route not found" } });
    expect(await READ.answer(context(notYet).ctx)).toEqual(PROJECT_SECRETS_ANSWERS.notYet);
    expect(await PUT.answer(context(notYet, SAVE_BODY, ["payments", "STRIPE_TEST_KEY"]).ctx)).toEqual(PROJECT_SECRETS_ANSWERS.notYet);
  });
  it("passes Code's own sentences for a stale revision and a reader's change, and its 404 is the one 'project not found'", async () => {
    const stale = new CodeError(409, { error: { code: "CHANGE_STALE", message: "This secret changed since you loaded it. Reload and try again." } });
    expect(await PUT.answer(context(stale, SAVE_BODY, ["payments", "STRIPE_TEST_KEY"]).ctx)).toEqual({ status: 409, body: { error: { code: "CHANGE_STALE", message: "This secret changed since you loaded it. Reload and try again." } } });
    const adminOnly = new CodeError(403, { error: { code: "FORBIDDEN", message: "Only a company owner or admin, or this project's administrator, can change the project's secrets." } });
    expect((await DELETE.answer(context(adminOnly, { requestId: ID, expectedRevision: 2 }, ["payments", "STRIPE_TEST_KEY"]).ctx)).status).toBe(403);
    const missing = new CodeError(404, { error: { code: "NOT_FOUND", message: "project not found" } });
    expect(await READ.answer(context(missing).ctx)).toEqual(PROJECT_SECRETS_ANSWERS.notFound);
  });
  it("calls a 2xx save whose answer does not read an unknown outcome, never a refusal", async () => {
    const result = await PUT.answer(context({ nonsense: true }, SAVE_BODY, ["payments", "STRIPE_TEST_KEY"]).ctx);
    expect(result.status).toBe(503);
    expect(result.body).toMatchObject({ error: { code: "RUNTIME_UNAVAILABLE" } });
  });
});
