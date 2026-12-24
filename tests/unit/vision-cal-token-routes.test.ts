// BV9 calibration, Cloud's half (vision-cal-token-routes.ts): POST /v1/web/company/vision-cal/token passes `{ companyId }` to Code's POST /v1/dev/company/vision-cal/token AS THE PERSON,
// answers exactly `{ written, expiresAt }`, is POST only, and is refused without the sign-in or the CSRF header (the handler's check, before Code is asked). Code's 404 (production) passes through as a 404.
import { describe, expect, it } from "vitest";
import {
  CodeClient, LocalSessionStore, LocalWorkSessionStore, VISION_CAL_TOKEN_ANSWERS, visionCalTokenBody, visionCalTokenView, type CloudRequest,
} from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";

const CODE = "https://code.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa";
const LEAK = "SENSITIVE-CODE-DETAIL";
const TOKEN_TEXT = "gw-secret-token-value";
const START = Date.parse("2026-12-23T12:00:00.000Z");
const EXPIRES = "2026-12-23T12:15:00.000Z";
const PATH = "/v1/web/company/vision-cal/token";
const CODE_PATH = "/v1/dev/company/vision-cal/token";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
const ADA = "d".repeat(64);

interface CodeCall { method: string; path: string; search: string; authorization: string | undefined; body: unknown }

function setUp(codeAnswer: (call: CodeCall) => Response = () => json(200, { written: true, expiresAt: EXPIRES, requestId: "9f1c2b7e-3d4a-4e5f-8a6b-0c1d2e3f4a5b" })) {
  const calls: CodeCall[] = [];
  const byToken = new Set<string>();
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const headers = { ...(init?.headers as Record<string, string> | undefined) };
    const call: CodeCall = { method: init?.method ?? "GET", path: url.pathname, search: url.search, authorization: headers["authorization"], body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined };
    calls.push(call);
    if (url.pathname === "/v1/auth/token") return json(400, { error: "invalid_grant" });
    if (!byToken.has((call.authorization ?? "").replace(/^Bearer /u, ""))) return json(401, {});
    if (url.pathname === "/v1/dev/access") return json(200, { developerId: ADA, displayName: "Ada", administrator: false, companyId: A, companyRole: "owner", projects: [], notices: [] });
    if (url.pathname === CODE_PATH) return codeAnswer(call);
    return json(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  }) as typeof fetch;
  const sessions = new LocalSessionStore(undefined, { now: () => START, environment: {} });
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "https://cloud.example.test/callback", scopes: "", fetch: fetchImpl });
  const logs: Array<Record<string, unknown>> = [];
  const handler = createCloudHandler({
    client, store: sessions, work: new LocalWorkSessionStore(), origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" },
    callbackPath: "/callback", secureCookies: true, log: (event) => { logs.push(event); }, now: () => new Date(START),
  });
  const signIn = async () => {
    const nowS = Math.floor(START / 1000);
    const token = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ sub: ADA, iat: nowS, exp: nowS + 3600, jti: "1" })}.c2ln`;
    byToken.add(token);
    await sessions.create("cookie-1", { accessToken: token, refreshToken: "r-1", csrf: "csrf", signedInAt: new Date(START).toISOString(), access: { developerId: ADA, displayName: "Ada", administrator: false, companyId: A, companyRole: "owner", projects: [], notices: [] } });
    return { headers: { cookie: "rovara_cloud_session=cookie-1", "x-rovara-csrf": "csrf", "content-type": "application/json" } as Record<string, string>, token };
  };
  const send = async (method: string, target: string, headers: Record<string, string>, body?: unknown) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers, ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) };
    const answered = (await handler(request))!;
    return { status: answered.status, body: JSON.parse(answered.body) as Record<string, unknown> & { error?: { code: string } }, text: answered.body };
  };
  const codeCalls = () => calls.filter((call) => call.path === CODE_PATH);
  return { signIn, send, codeCalls, logs };
}

describe("the calibration token route", () => {
  it("forwards POST as the signed-in person with only { companyId }, and answers exactly { written, expiresAt }", async () => {
    const w = setUp();
    const who = await w.signIn();
    const out = await w.send("POST", PATH, who.headers, { companyId: A });
    expect(out).toMatchObject({ status: 200, body: { written: true, expiresAt: EXPIRES } });
    expect(Object.keys(out.body).sort()).toEqual(["expiresAt", "written"]);
    expect(out.text).not.toContain("requestId");
    expect(w.codeCalls()).toEqual([expect.objectContaining({ method: "POST", search: "", authorization: `Bearer ${who.token}`, body: { companyId: A } })]);
  });

  it("forwards nothing the body adds, and refuses a body that is not exactly { companyId } without asking Code", async () => {
    const w = setUp();
    const who = await w.signIn();
    for (const body of [{}, { companyId: "nope" }, { companyId: 7 }, { companyId: A, role: "owner" }, [A], "x", { companyId: A, extra: TOKEN_TEXT }]) {
      const out = await w.send("POST", PATH, who.headers, body);
      expect(out).toMatchObject({ status: 400, body: { error: { code: "CONFIG_INVALID" } } });
      expect(out.text).not.toContain(TOKEN_TEXT);
    }
    expect((await w.send("POST", `${PATH}?companyId=${A}`, who.headers, { companyId: A })).status).toBe(400);
    expect(w.codeCalls()).toEqual([]);
  });

  it("is POST only: GET, PUT, DELETE and PATCH never reach Code", async () => {
    const w = setUp();
    const who = await w.signIn();
    for (const method of ["GET", "PUT", "DELETE", "PATCH"]) {
      const out = await w.send(method, PATH, who.headers, method === "GET" ? undefined : { companyId: A });
      // The route table's own answer for a method no route takes (not found or not implemented), never a 200 and never Code's.
      expect([404, 405, 501], method).toContain(out.status);
    }
    expect(w.codeCalls()).toEqual([]);
  });

  it("is refused without the sign-in or the CSRF header, and Code is not asked", async () => {
    const w = setUp();
    const who = await w.signIn();
    const noSession = await w.send("POST", PATH, { "content-type": "application/json" }, { companyId: A });
    expect(noSession.status).toBe(401);
    const noCsrf = await w.send("POST", PATH, { cookie: who.headers["cookie"]!, "content-type": "application/json" }, { companyId: A });
    expect(noCsrf).toMatchObject({ status: 403, body: { error: { code: "CSRF_INVALID" } } });
    const wrongCsrf = await w.send("POST", PATH, { ...who.headers, "x-rovara-csrf": "other" }, { companyId: A });
    expect(wrongCsrf).toMatchObject({ status: 403, body: { error: { code: "CSRF_INVALID" } } });
    expect(w.codeCalls()).toEqual([]);
  });

  it("passes Code's 404 (production, no calibration wiring) through as a 404, and words every other refusal itself", async () => {
    for (const [status, expected] of [[404, VISION_CAL_TOKEN_ANSWERS.notFound], [403, VISION_CAL_TOKEN_ANSWERS.notAllowed], [400, VISION_CAL_TOKEN_ANSWERS.invalid], [500, VISION_CAL_TOKEN_ANSWERS.unavailable]] as const) {
      const w = setUp(() => json(status, { error: { code: "X", message: `${LEAK} ${TOKEN_TEXT}` } }));
      const out = await w.send("POST", PATH, (await w.signIn()).headers, { companyId: A });
      expect(out).toMatchObject({ status: expected.status, body: expected.body });
      expect(out.text).not.toContain(LEAK);
      expect(out.text).not.toContain(TOKEN_TEXT);
    }
  });

  it("answers only what it can read: extra members never pass, and an unreadable answer is 'unavailable'", async () => {
    const extra = setUp(() => json(200, { written: true, expiresAt: EXPIRES, token: TOKEN_TEXT, requestId: "r1" }));
    const out = await extra.send("POST", PATH, (await extra.signIn()).headers, { companyId: A });
    expect(out.body).toEqual({ written: true, expiresAt: EXPIRES });
    expect(out.text).not.toContain(TOKEN_TEXT);
    for (const bad of [{ written: false, expiresAt: EXPIRES }, { written: true }, { written: true, expiresAt: "not a date" }, []]) {
      const w = setUp(() => json(200, bad));
      expect((await w.send("POST", PATH, (await w.signIn()).headers, { companyId: A })).status).toBe(503);
    }
    expect(visionCalTokenBody({ companyId: A })).toEqual({ companyId: A });
    expect(visionCalTokenView({ written: true, expiresAt: EXPIRES })).toEqual({ written: true, expiresAt: EXPIRES });
  });
});
