/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment -- the tests break a plain JSON answer on purpose */
// "What Rovara may do" through Cloud's handler, passed to Code's `GET`/`PUT /v1/app/org/agent-guardrails` as the signed-in person. Any member of the company reads it; only a company owner or admin changes it, and the role is
// Code's access check now (never the stored sign-in): a member is refused here without Code being asked. Cloud forwards exactly a request id, the revision and one of the three levels, rebuilds the answer, and never echoes Code's text.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AGENT_GUARDRAILS_WORDS, CodeClient, LocalSessionStore, LocalWorkSessionStore, agentGuardrailsBody, agentGuardrailsView, type CloudRequest, type CodeSession,
} from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";

const CODE = "https://code.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa", B = "org_bbbbbbbbbbbbbbbbbbbb";
const ID = (c: string) => c.repeat(64);
const LEAK = "SENSITIVE-CODE-DETAIL";
const RID = "11111111-1111-4111-8111-111111111111";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const err = (status: number, code: string, message: string) => json(status, { error: { code, message } });

interface Person { id: string; company?: string; role?: "owner" | "admin" | "member" }
const PEOPLE: Record<string, Person> = {
  "ada-token": { id: ID("a"), company: A, role: "owner" },
  "mel-token": { id: ID("e"), company: A, role: "admin" },
  "pam-token": { id: ID("b"), company: A, role: "member" },
  "bob-token": { id: ID("c"), company: B, role: "admin" },
  "nob-token": { id: ID("d") },
};
interface CodeCall { method: string; path: string; search: string; authorization: string | undefined; body: unknown }
type Override = (call: CodeCall, person: Person) => Response | undefined;

function setUp(override: Override = () => undefined) {
  const calls: CodeCall[] = [];
  const stored = new Map<string, { level: string; revision: number }>();
  const logs: string[] = [];
  vi.spyOn(console, "log").mockImplementation((line: unknown) => { logs.push(String(line)); });
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const headers = { ...(init?.headers as Record<string, string> | undefined) };
    const call: CodeCall = { method: init?.method ?? "GET", path: url.pathname, search: url.search, authorization: headers["authorization"], body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined };
    calls.push(call);
    const person = PEOPLE[(call.authorization ?? "").replace(/^Bearer /u, "")];
    if (url.pathname === "/v1/auth/token") return json(400, { error: "invalid_grant" });
    if (person === undefined) return json(401, {});
    if (url.pathname === "/v1/dev/access") return json(200, { developerId: person.id, displayName: "Someone", administrator: false, ...(person.company === undefined ? {} : { companyId: person.company, companyRole: person.role }), projects: [], notices: [] });
    const replaced = override(call, person);
    if (replaced !== undefined) return replaced;
    if (url.pathname !== "/v1/app/org/agent-guardrails") return err(404, "NOT_FOUND", "route not found");
    if (person.company === undefined) return err(403, "FORBIDDEN", LEAK);
    const admin = person.role === "owner" || person.role === "admin";
    const now = stored.get(person.company) ?? { level: "prepare", revision: 0 };
    const view = (one: { level: string; revision: number }) => ({ maxAutonomy: one.level, revision: one.revision, canChange: admin });
    if (call.method === "GET") return json(200, view(now));
    if (!admin) return err(403, "FORBIDDEN", `Only a company owner or admin can change what Rovara may do. ${LEAK}`);
    const body = call.body as { expectedRevision: number; maxAutonomy: string };
    if (body.expectedRevision !== now.revision) return err(409, "CHANGE_STALE", LEAK);
    const next = { level: body.maxAutonomy, revision: now.revision + 1 };
    stored.set(person.company, next);
    return json(200, view(next));
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "projects:members", fetch: fetchImpl });
  const handler = createCloudHandler({
    client, store, work: new LocalWorkSessionStore(), origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" },
    callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date(Date.UTC(2026, 11, 3)),
  });
  const sessions = new Map<string, Record<string, string>>();
  const as = async (token: string): Promise<Record<string, string>> => {
    const known = sessions.get(token);
    if (known !== undefined) return known;
    const person = PEOPLE[token] ?? { id: "f".repeat(64) };
    // The stored sign-in names company A as owner for everyone: Cloud must use Code's live answer, never this.
    const access = { developerId: person.id, displayName: "Someone", administrator: false, companyId: A, companyRole: "owner", projects: [], notices: [] } as CodeSession["access"];
    await store.create(`cookie-${token}`, { accessToken: token, refreshToken: `r-${token}`, csrf: "csrf", signedInAt: "2026-12-03T00:00:00.000Z", access });
    const headers = { cookie: `rovara_cloud_session=cookie-${token}`, "x-rovara-csrf": "csrf" };
    sessions.set(token, headers);
    return headers;
  };
  const send = async (method: string, target: string, headers: Record<string, string>, body?: unknown) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers, ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) };
    const answered = await handler(request);
    return { status: answered!.status, body: JSON.parse(answered!.body), text: answered!.body };
  };
  const guardCalls = () => calls.filter((call) => call.path === "/v1/app/org/agent-guardrails");
  return { as, send, calls, guardCalls, stored, logs };
}
const PATH = "/v1/web/org/agent-guardrails";
const save = (maxAutonomy: unknown, expectedRevision: unknown = 0, requestId: unknown = RID) => ({ requestId, expectedRevision, maxAutonomy });
afterEach(() => { vi.restoreAllMocks(); });

describe("reading", () => {
  it("any member of the company reads it; only an owner or admin is told they can change it", async () => {
    const s = setUp();
    expect((await s.send("GET", PATH, await s.as("ada-token"))).body).toEqual({ maxAutonomy: "prepare", revision: 0, canChange: true });
    expect((await s.send("GET", PATH, await s.as("mel-token"))).body).toEqual({ maxAutonomy: "prepare", revision: 0, canChange: true });
    expect((await s.send("GET", PATH, await s.as("pam-token"))).body).toEqual({ maxAutonomy: "prepare", revision: 0, canChange: false });
  });

  it("a person with no company is refused and Code is not asked for the setting; a query is refused without asking", async () => {
    const s = setUp();
    const nobody = await s.send("GET", PATH, await s.as("nob-token"));
    expect(nobody.status).toBe(403);
    expect((await s.send("GET", `${PATH}?company=${B}`, await s.as("ada-token"))).status).toBe(400);
    expect(s.guardCalls()).toHaveLength(0);
  });

  it("Code's answer is rebuilt: a level that is not one of the three, or a missing member, is 'couldn't be read'; Code's refusal and text are never passed on", async () => {
    for (const bad of [{ maxAutonomy: "root", revision: 0, canChange: true }, { maxAutonomy: "run", revision: -1, canChange: true }, { maxAutonomy: "run", revision: 0 }, { revision: 0, canChange: true }, "x", null]) {
      const s = setUp((call) => (call.path === "/v1/app/org/agent-guardrails" ? json(200, bad) : undefined));
      const answer = await s.send("GET", PATH, await s.as("ada-token"));
      expect([answer.status, answer.body.error.message]).toEqual([503, AGENT_GUARDRAILS_WORDS.unavailable]);
    }
    const s = setUp((call) => (call.path === "/v1/app/org/agent-guardrails" ? err(503, "RUNTIME_UNAVAILABLE", LEAK) : undefined));
    const answer = await s.send("GET", PATH, await s.as("ada-token"));
    expect(answer.status).toBe(503);
    expect(answer.text).not.toContain(LEAK);
  });

  it("a Code that doesn't serve the route yet reads 'not available on this Rovara yet' (501 NOT_ON_CODE_YET)", async () => {
    const s = setUp((call) => (call.path === "/v1/app/org/agent-guardrails" ? err(404, "NOT_FOUND", "route not found") : undefined));
    const answer = await s.send("GET", PATH, await s.as("ada-token"));
    expect([answer.status, answer.body.error.code, answer.body.error.message]).toEqual([501, "NOT_ON_CODE_YET", AGENT_GUARDRAILS_WORDS.notYet]);
  });
});

describe("changing", () => {
  it.each(["suggest", "prepare", "run"])("an owner or admin sets %s, Code is sent exactly the id, the revision and the level, and the answer is the new view", async (level) => {
    const s = setUp();
    for (const token of ["ada-token", "mel-token"]) {
      const fresh = setUp();
      const answer = await fresh.send("PUT", PATH, await fresh.as(token), save(level));
      expect([answer.status, answer.body]).toEqual([200, { maxAutonomy: level, revision: 1, canChange: true }]);
      const put = fresh.guardCalls().find((call) => call.method === "PUT")!;
      expect(put.body).toEqual({ requestId: RID, expectedRevision: 0, maxAutonomy: level });
      expect(put.path).toBe("/v1/app/org/agent-guardrails");
      expect(put.search).toBe("");
      expect(put.authorization).toBe(`Bearer ${token}`);
      expect(fresh.logs.filter((line) => line.includes("cloud.agent_guardrails"))).toEqual([JSON.stringify({ event: "cloud.agent_guardrails", action: "set", level })]);
    }
    expect(s.guardCalls()).toHaveLength(0);
  });

  it("a member gets one fixed 403 and Code is not asked; the role is Code's answer now, not the stored sign-in's", async () => {
    const s = setUp();
    const answer = await s.send("PUT", PATH, await s.as("pam-token"), save("run"));
    expect([answer.status, answer.body.error.code, answer.body.error.message]).toEqual([403, "FORBIDDEN", AGENT_GUARDRAILS_WORDS.notAdmin]);
    expect(s.guardCalls()).toHaveLength(0);
    expect(s.stored.size).toBe(0);
  });

  it("a level outside the enum, an extra or missing field, a bad id or revision, or a body that is not JSON is refused without asking Code", async () => {
    const s = setUp();
    const headers = await s.as("ada-token");
    const bad: unknown[] = [save("bogus"), save("RUN"), save(undefined), save("run", -1), save("run", 1.5), save("run", "0"), save("run", 0, "x"), { ...save("run"), company: B }, { requestId: RID, maxAutonomy: "run" }, {}, "not json", [], null];
    for (const body of bad) {
      const answer = await s.send("PUT", PATH, headers, body);
      expect([answer.status, answer.body.error.code], JSON.stringify(body)).toEqual([400, "CONFIG_INVALID"]);
    }
    expect(s.guardCalls()).toHaveLength(0);
    expect(s.stored.size).toBe(0);
  });

  it("Code's stale answer is Cloud's own fixed sentence, Code's text is never shown, and nothing leaks in the logs", async () => {
    const s = setUp();
    await s.send("PUT", PATH, await s.as("ada-token"), save("suggest"));
    const stale = await s.send("PUT", PATH, await s.as("mel-token"), save("run", 0, "22222222-2222-4222-8222-222222222222"));
    expect([stale.status, stale.body.error.code, stale.body.error.message]).toEqual([409, "CHANGE_STALE", AGENT_GUARDRAILS_WORDS.stale]);
    expect(stale.text).not.toContain(LEAK);
    expect(s.stored.get(A)).toEqual({ level: "suggest", revision: 1 });
    expect(s.logs.join("\n")).not.toContain(LEAK);
  });

  it("a company never reaches another company's setting: each is the caller's own, named by Code and never by the request", async () => {
    const s = setUp();
    await s.send("PUT", PATH, await s.as("ada-token"), save("suggest"));
    expect((await s.send("GET", PATH, await s.as("bob-token"))).body).toEqual({ maxAutonomy: "prepare", revision: 0, canChange: true });
    expect(s.guardCalls().every((call) => call.search === "" && (call.body === undefined || Object.keys(call.body as object).sort().join() === "expectedRevision,maxAutonomy,requestId"))).toBe(true);
  });
});

describe("the pure parts", () => {
  it("agentGuardrailsBody keeps exactly three members and agentGuardrailsView ands Code's canChange with the role Cloud read", () => {
    expect(agentGuardrailsBody(save("run", 3))).toEqual({ requestId: RID, expectedRevision: 3, maxAutonomy: "run" });
    expect(agentGuardrailsBody({ ...save("run"), extra: 1 })).toBeUndefined();
    expect(agentGuardrailsView({ maxAutonomy: "run", revision: 2, canChange: true }, false)).toEqual({ maxAutonomy: "run", revision: 2, canChange: false });
    expect(agentGuardrailsView({ maxAutonomy: "run", revision: 2, canChange: false }, true)).toEqual({ maxAutonomy: "run", revision: 2, canChange: false });
  });
});
