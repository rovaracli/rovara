/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment -- the tests break a plain JSON answer on purpose */
// Batch 2 screens (Code API 1.47) through Cloud's handler: the Spending split (`GET /org/report/spend`), the company's design review setting (`/org/design-review`), a project's people with the maintainer role
// (`/projects/{p}/members`), and the catalog's access verdict on the step models. Each is asked as the signed-in person; the role is Code's access check now; Cloud's refusals are fixed words and Code's text never leaks.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CodeClient, DESIGN_REVIEW_COMPANY_WORDS, LocalSessionStore, LocalWorkSessionStore, agentModelsView, designReviewCompanyBody, spendSplitView, type CloudRequest, type CodeSession,
} from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";

const CODE = "https://code.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa", B = "org_bbbbbbbbbbbbbbbbbbbb";
const ID = (c: string) => c.repeat(64);
const LEAK = "SENSITIVE-CODE-DETAIL";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const err = (status: number, code: string, message: string) => json(status, { error: { code, message } });

interface Person { id: string; company?: string; role?: "owner" | "admin" | "member" }
const PEOPLE: Record<string, Person> = {
  "ada-token": { id: ID("a"), company: A, role: "owner" },
  "mel-token": { id: ID("e"), company: A, role: "admin" },
  "pam-token": { id: ID("b"), company: A, role: "member" },
  "nob-token": { id: ID("d") },
};
interface CodeCall { method: string; path: string; search: string; body: unknown }
type Handler = (call: CodeCall, person: Person) => Response | undefined;

function setUp(handle: Handler) {
  const calls: CodeCall[] = [];
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const headers = { ...(init?.headers as Record<string, string> | undefined) };
    const person = PEOPLE[(headers["authorization"] ?? "").replace(/^Bearer /u, "")];
    if (url.pathname === "/v1/auth/token") return json(400, { error: "invalid_grant" });
    if (person === undefined) return json(401, {});
    if (url.pathname === "/v1/dev/access") return json(200, { developerId: person.id, displayName: "Someone", administrator: false, ...(person.company === undefined ? {} : { companyId: person.company, companyRole: person.role }), projects: [{ name: "web", access: "administrator" }], notices: [] });
    const call: CodeCall = { method: init?.method ?? "GET", path: url.pathname, search: url.search, body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined };
    calls.push(call);
    return handle(call, person) ?? err(404, "NOT_FOUND", "route not found");
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "projects:members", fetch: fetchImpl });
  const handler = createCloudHandler({
    client, store, work: new LocalWorkSessionStore(), origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" },
    callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date(Date.UTC(2026, 11, 11)),
  });
  const sessions = new Map<string, Record<string, string>>();
  const as = async (token: string): Promise<Record<string, string>> => {
    const known = sessions.get(token);
    if (known !== undefined) return known;
    const person = PEOPLE[token] ?? { id: "f".repeat(64) };
    // The stored sign-in names company A as owner for everyone: Cloud must use Code's live answer, never this.
    const access = { developerId: person.id, displayName: "Someone", administrator: false, companyId: A, companyRole: "owner", projects: [], notices: [] } as CodeSession["access"];
    await store.create(`cookie-${token}`, { accessToken: token, refreshToken: `r-${token}`, csrf: "csrf", signedInAt: "2026-12-11T00:00:00.000Z", access });
    const headers = { cookie: `rovara_cloud_session=cookie-${token}`, "x-rovara-csrf": "csrf" };
    sessions.set(token, headers);
    return headers;
  };
  const send = async (method: string, target: string, token: string, body?: unknown) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: await as(token), ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) };
    const answered = await handler(request);
    return { status: answered!.status, body: JSON.parse(answered!.body), text: answered!.body };
  };
  return { send, calls, on: (path: string) => calls.filter((call) => call.path === path) };
}
afterEach(() => { vi.restoreAllMocks(); });

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
describe("the Spending split", () => {
  const SPLIT = {
    month: "2026-12", spentUsd: 12.5,
    bySource: [{ source: "rovara_ai:anthropic", spentUsd: 10, extra: "dropped" }, { source: "company_key:openrouter", spentUsd: 2 }, { source: "other", spentUsd: 0.5, estimated: true, note: "Calls that recorded\u0007 no source.\n" }],
    byStep: [{ step: "build", spentUsd: 8 }, { step: "plan", spentUsd: 2.5 }, { step: "review", spentUsd: 1.5 }, { step: "other", spentUsd: 0.5, estimated: true, note: "Calls that recorded no step." }],
    byProject: [{ project: "web", taskCount: 14 }],
  };
  const PATH = "/v1/web/org/report/spend", CODE_PATH = "/v1/app/org/report/spend";
  const serve = (override?: Handler) => setUp((call, person) => override?.(call, person) ?? (call.path === CODE_PATH ? json(200, SPLIT) : undefined));

  it("a company owner or admin reads it: Code's lists as sent, a note as plain text, a member of Code's answer the page does not draw dropped", async () => {
    const s = serve();
    const answer = await s.send("GET", PATH, "ada-token");
    expect(answer.status).toBe(200);
    expect(answer.body.spentUsd).toBe(12.5);
    expect(answer.body.bySource).toEqual([{ source: "rovara_ai:anthropic", spentUsd: 10 }, { source: "company_key:openrouter", spentUsd: 2 }, { source: "other", spentUsd: 0.5, estimated: true, note: "Calls that recorded no source." }]);
    expect(answer.body.byStep[3]).toEqual({ step: "other", spentUsd: 0.5, estimated: true, note: "Calls that recorded no step." });
    expect(answer.body.byProject).toEqual([{ project: "web", taskCount: 14 }]);
    expect(s.on(CODE_PATH)).toMatchObject([{ method: "GET", search: "" }]);
    expect((await s.send("GET", PATH, "mel-token")).status).toBe(200);
  });

  it("asks Code for the month the person named, and only that one", async () => {
    const s = serve();
    expect((await s.send("GET", `${PATH}?month=2026-12`, "ada-token")).status).toBe(200);
    expect(s.on(CODE_PATH)[0]!.search).toBe("?month=2026-12");
    for (const query of ["month=2026-13", "month=December", "month=2026-12&month=2026-11", "month=2026-12&companyId=" + B, "project=web"]) expect((await s.send("GET", `${PATH}?${query}`, "ada-token")).body.error).toEqual({ code: "CONFIG_INVALID", message: "That isn't a month this page offers." });
    expect(s.on(CODE_PATH)).toHaveLength(1);
  });

  it("refuses a plain member and a person with no company in fixed words, without asking Code", async () => {
    const s = serve();
    const member = await s.send("GET", PATH, "pam-token");
    expect(member.status).toBe(403);
    expect(member.body.error).toEqual({ code: "FORBIDDEN", message: "Only a company owner or admin can view company spending." });
    expect((await s.send("GET", PATH, "nob-token")).status).toBe(403);
    expect(s.on(CODE_PATH)).toEqual([]);
  });

  it("says Code's refusals in Cloud's own fixed words and never carries Code's text", async () => {
    const answers: Array<[number, number, string]> = [[403, 403, "FORBIDDEN"], [400, 400, "CONFIG_INVALID"], [404, 501, "NOT_ON_CODE_YET"], [503, 503, "RUNTIME_UNAVAILABLE"], [500, 503, "RUNTIME_UNAVAILABLE"]];
    for (const [from, status, code] of answers) {
      const s = serve((call) => call.path === CODE_PATH ? err(from, "RUNTIME_UNAVAILABLE", LEAK) : undefined);
      const answer = await s.send("GET", PATH, "ada-token");
      expect([answer.status, answer.body.error.code]).toEqual([status, code]);
      expect(answer.text).not.toContain(LEAK);
    }
  });

  it("refuses an answer that does not read, a month other than the one asked, and a list that names a source twice", async () => {
    const broken: unknown[] = [{ ...SPLIT, spentUsd: -1 }, { ...SPLIT, bySource: [{ source: "rovara_ai:anthropic", spentUsd: "10" }] }, { ...SPLIT, byStep: [...SPLIT.byStep, { step: "build", spentUsd: 1 }] }, { ...SPLIT, byProject: [{ project: "web", taskCount: 1.5 }] }, { ...SPLIT, month: "Dec" }, "nope"];
    for (const body of broken) {
      const answer = await serve((call) => call.path === CODE_PATH ? json(200, body) : undefined).send("GET", PATH, "ada-token");
      expect(answer.status).toBe(502);
      expect(answer.body.error).toEqual({ code: "RUNTIME_UNAVAILABLE", message: "Rovara Code sent a split of spending Cloud couldn't read." });
    }
    expect((await serve((call) => call.path === CODE_PATH ? json(200, { ...SPLIT, month: "2026-11" }) : undefined).send("GET", `${PATH}?month=2026-12`, "ada-token")).status).toBe(502);
    expect(spendSplitView(SPLIT, undefined)?.month).toBe("2026-12");
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
describe("the company's design review setting", () => {
  const PATH = "/v1/web/org/design-review", CODE_PATH = "/v1/app/org/design-review";
  const state = { revision: 0, allowed: true, lock: {}, unreadable: false };
  function serve(extra?: Handler) {
    let now = { ...state };
    return setUp((call, person) => {
      const replaced = extra?.(call, person);
      if (replaced !== undefined) return replaced;
      if (call.path !== CODE_PATH) return undefined;
      if (call.method === "GET") return json(200, now);
      const body = call.body as { expectedRevision: number; allowed: boolean };
      if (body.expectedRevision !== now.revision) return err(409, "CHANGE_STALE", LEAK);
      now = { ...now, revision: now.revision + 1, allowed: body.allowed };
      return json(200, { status: "applied", ...now });
    });
  }

  it("reads as allowed at revision 0 for a company that never saved it, for an owner or admin only", async () => {
    const s = serve();
    expect((await s.send("GET", PATH, "ada-token")).body).toEqual({ revision: 0, allowed: true, lock: {}, unreadable: false, canChange: true });
    expect((await s.send("GET", PATH, "mel-token")).status).toBe(200);
    const member = await s.send("GET", PATH, "pam-token");
    expect([member.status, member.body.error.message]).toEqual([403, DESIGN_REVIEW_COMPANY_WORDS.notAdmin]);
    expect((await s.send("GET", PATH, "nob-token")).status).toBe(403);
    expect(s.on(CODE_PATH)).toHaveLength(2);
  });

  it("forbids and allows again against the revision read, and a stale one is refused in fixed words", async () => {
    const s = serve();
    const off = await s.send("POST", PATH, "ada-token", { action: "allow", expectedRevision: 0, allowed: false });
    expect(off.body).toEqual({ status: "applied", revision: 1, allowed: false, lock: {}, unreadable: false, canChange: true });
    expect(s.on(CODE_PATH).at(-1)!.body).toEqual({ action: "allow", expectedRevision: 0, allowed: false });
    const stale = await s.send("POST", PATH, "mel-token", { action: "allow", expectedRevision: 0, allowed: true });
    expect([stale.status, stale.body.error]).toEqual([409, { code: "CHANGE_STALE", message: DESIGN_REVIEW_COMPANY_WORDS.stale }]);
    expect(stale.text).not.toContain(LEAK);
    expect((await s.send("POST", PATH, "mel-token", { action: "allow", expectedRevision: 1, allowed: true })).body).toMatchObject({ revision: 2, allowed: true });
  });

  it("refuses a body that is not allow or save, an approve or cancel, an extra field and a query, without asking Code", async () => {
    const s = serve();
    const bad: unknown[] = [{ action: "approve", changeId: "x1" }, { action: "cancel", changeId: "x1" }, { action: "allow", expectedRevision: 0, allowed: false, extra: 1 }, { action: "allow", expectedRevision: -1, allowed: true }, { action: "allow", expectedRevision: 0 }, { action: "delete" }, []];
    for (const body of bad) expect((await s.send("POST", PATH, "ada-token", body)).body.error).toEqual({ code: "CONFIG_INVALID", message: DESIGN_REVIEW_COMPANY_WORDS.invalid });
    expect((await s.send("GET", `${PATH}?companyId=${B}`, "ada-token")).status).toBe(400);
    const member = await s.send("POST", PATH, "pam-token", { action: "allow", expectedRevision: 0, allowed: false });
    expect(member.status).toBe(403);
    expect(s.on(CODE_PATH)).toEqual([]);
    expect(designReviewCompanyBody({ action: "save", expectedRevision: 3, lock: { allowSkip: false } })).toEqual({ action: "save", expectedRevision: 3, lock: { allowSkip: false } });
  });

  it("passes on a setting that does not read, answers Code's refusals in fixed words, and never reads an answer it cannot", async () => {
    const unreadable = serve((call) => call.path === CODE_PATH && call.method === "GET" ? json(200, { ...state, allowed: true, unreadable: true }) : undefined);
    expect((await unreadable.send("GET", PATH, "ada-token")).body).toMatchObject({ unreadable: true, canChange: true });
    for (const [from, status, code] of [[404, 501, "NOT_ON_CODE_YET"], [403, 403, "FORBIDDEN"], [400, 400, "CONFIG_INVALID"], [500, 503, "RUNTIME_UNAVAILABLE"]] as const) {
      const answer = await serve((call) => call.path === CODE_PATH ? err(from, "X", LEAK) : undefined).send("POST", PATH, "ada-token", { action: "allow", expectedRevision: 0, allowed: false });
      expect([answer.status, answer.body.error.code]).toEqual([status, code]);
      expect(answer.text).not.toContain(LEAK);
    }
    const odd = await serve((call) => call.path === CODE_PATH ? json(200, { revision: "0", allowed: "yes" }) : undefined).send("GET", PATH, "ada-token");
    expect([odd.status, odd.body.error.code]).toEqual([503, "RUNTIME_UNAVAILABLE"]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
describe("a project's people with the maintainer role", () => {
  const LIST = "/v1/web/projects/web/members", CODE_LIST = "/v1/dev/client/projects/web/members", WHO = ID("c");
  const CODE_ONE = `${CODE_LIST}/${WHO}`;
  const listing = {
    project: "web",
    members: [{ developerId: ID("a"), name: "Ada", role: "administrator", projectRole: "maintainer", grantedAt: "2026-11-03T09:00:00.000Z" }, { developerId: ID("b"), name: "Pam", role: "developer", projectRole: "contributor", grantedAt: null }],
    grantableRoles: ["contributor", "maintainer"], canAdd: true, candidates: [{ developerId: WHO, name: "Cy" }], candidatesComplete: false,
  };
  const serve = (put?: (call: CodeCall) => Response | undefined) => setUp((call) => call.path === CODE_LIST ? json(200, listing) : call.path === CODE_ONE && call.method === "PUT" ? (put?.(call) ?? json(200, { project: "web", developerId: WHO, outcome: "granted", projectRole: "contributor" })) : undefined);

  it("passes on who may be added and as what, the people they may add (and that the list was cut short), and when each grant was made", async () => {
    const answer = await serve().send("GET", LIST, "ada-token");
    expect(answer.body).toEqual({
      members: [{ developerId: ID("a"), name: "Ada", role: "maintainer", source: "grant", grantedAt: "2026-11-03T09:00:00.000Z" }, { developerId: ID("b"), name: "Pam", role: "contributor", source: "grant" }],
      grantableRoles: ["contributor", "maintainer"], canAdd: true, candidates: [{ developerId: WHO, name: "Cy" }], candidatesComplete: false,
    });
  });

  it("leaves out a field that does not read, and sends none when Code (an older one) sends none", async () => {
    const odd = { ...listing, grantableRoles: ["owner", 3], canAdd: "yes", candidates: [{ developerId: "short", name: "X" }, { developerId: WHO, name: "\u0007" }, { developerId: WHO, name: "Cy\n" }], candidatesComplete: "no", members: [{ developerId: ID("a"), name: "Ada", role: "administrator", grantedAt: "yesterday" }] };
    const body = (await setUp((call) => call.path === CODE_LIST ? json(200, odd) : undefined).send("GET", LIST, "ada-token")).body;
    expect(body).toEqual({ members: [{ developerId: ID("a"), name: "Ada", role: "maintainer", source: "grant" }], candidates: [{ developerId: WHO, name: "Cy" }] });
    const old = (await setUp((call) => call.path === CODE_LIST ? json(200, { project: "web", members: listing.members.slice(0, 1).map(({ developerId, name, role }) => ({ developerId, name, role })) }) : undefined).send("GET", LIST, "ada-token")).body;
    expect(Object.keys(old as object)).toEqual(["members"]);
  });

  it("makes a maintainer or a contributor with { role }, and adds a contributor with no body as before", async () => {
    const s = serve((call) => json(200, { project: "web", developerId: WHO, outcome: (call.body as { role: string }).role === "maintainer" ? "promoted" : "demoted", projectRole: (call.body as { role: string }).role }));
    expect((await s.send("PUT", `${LIST}/${WHO}`, "ada-token", { role: "maintainer" })).body).toEqual({ member: { developerId: WHO, role: "maintainer" }, outcome: "promoted" });
    expect(s.on(CODE_ONE)[0]!.body).toEqual({ role: "maintainer" });
    expect((await s.send("PUT", `${LIST}/${WHO}`, "ada-token", { role: "contributor" })).body).toEqual({ member: { developerId: WHO, role: "contributor" }, outcome: "demoted" });
    const plain = serve();
    expect((await plain.send("PUT", `${LIST}/${WHO}`, "ada-token", {})).body).toEqual({ member: { developerId: WHO, role: "contributor" }, outcome: "granted" });
    expect(plain.on(CODE_ONE)[0]!.body).toBeUndefined();
  });

  it("refuses any other role without asking Code", async () => {
    const s = serve();
    for (const body of [{ role: "owner" }, { role: "Maintainer" }, { role: 1 }, { role: "maintainer", extra: true }]) expect((await s.send("PUT", `${LIST}/${WHO}`, "ada-token", body)).body.error).toEqual({ code: "CONFIG_INVALID", message: "Choose Contributor or Maintainer." });
    expect(s.on(CODE_ONE)).toEqual([]);
  });

  it("shows Code's words when it will not lower the last maintainer (CONFIG_INVALID) and when the change is stale (CHANGE_STALE)", async () => {
    const last = "A project needs at least one maintainer. Make someone else a maintainer first.";
    const refused = await serve(() => err(400, "CONFIG_INVALID", last)).send("PUT", `${LIST}/${WHO}`, "ada-token", { role: "contributor" });
    expect([refused.status, refused.body.error]).toEqual([400, { code: "CONFIG_INVALID", message: last }]);
    const stale = "This person's role changed while you were changing it. Reload and try again.";
    const changed = await serve(() => err(409, "CHANGE_STALE", stale)).send("PUT", `${LIST}/${WHO}`, "ada-token", { role: "contributor" });
    expect([changed.status, changed.body.error]).toEqual([409, { code: "CHANGE_STALE", message: stale }]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
describe("the catalog's access verdict on the step models", () => {
  const page = (models: unknown[]) => ({ state: { revision: 1, steps: [] }, offered: { version: 1, models } });
  it("carries no access and no quota from a model's status as a fact, and reads any other status as saying nothing about access", () => {
    const view = agentModelsView(page([
      { model: "claude-sonnet-5-5", status: { state: "ok" } },
      { model: "zai.glm-5", status: { state: "failed_check", reason: "no_access" } },
      { model: "claude-haiku-5-5", status: { state: "failed_check", reason: "no_quota" } },
      { model: "qwen.qwen3-coder-30b-a3b-v1:0", status: { state: "failed_check", reason: "no_tools" } },
      { model: "claude-opus-5-5", status: { state: "waiting_for_check" } },
    ]));
    expect(view?.offered).toEqual(["claude-sonnet-5-5", "zai.glm-5", "claude-haiku-5-5", "qwen.qwen3-coder-30b-a3b-v1:0", "claude-opus-5-5"]);
    expect(view?.facts).toEqual({ "zai.glm-5": { access: "no_access" }, "claude-haiku-5-5": { access: "no_quota" } });
    expect(agentModelsView(page([{ model: "claude-sonnet-5-5" }]))?.facts).toBeUndefined();
  });
});
