/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment -- the tests break a plain JSON answer on purpose */
// Batch WIKI-AUTO-SWITCH (owner 2026-12-13): the company's default for new projects' automatic wiki build (Code's `GET`/`PUT /v1/app/company/wiki-auto`), the project's own switch (`wiki-build/auto`, `autoSwitch` in the
// settings, `auto` in the build state) and the new-project question (`wikiAuto` in the create bodies), all through Cloud's server as the signed-in person. Cloud adds no rule that could widen Code's: only a company
// owner or admin uses the company route (the role is Code's access check now), the body is exactly a request id and the choice, and every answer is rebuilt field by field.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CodeClient, LocalSessionStore, LocalWorkSessionStore, WIKI_SETUP_ANSWERS, buildAnswer, readCreateProjectsBody, settingsAnswer, wikiAutoDefaultAnswer, wikiAutoDefaultBody, type CloudRequest, type CodeSession,
} from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { WIKI_AUTO_DEFAULT_PATH, WikiAutoDefaultBodySchema, WikiAutoDefaultViewSchema, WikiSetupBuildSchema } from "../../packages/contracts/src/app-wiki-setup.js";
import { WikiSettingsResponseSchema } from "../../packages/contracts/src/app-wiki-view.js";
import { CreateProjectsBodySchema } from "../../packages/contracts/src/onboarding.js";
const CODE = "https://code.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa", B = "org_bbbbbbbbbbbbbbbbbbbb";
const ID = (c: string) => c.repeat(64);
const LEAK = "SENSITIVE-CODE-DETAIL";
const RID = "11111111-1111-4111-8111-111111111111";
const NOT_ALLOWED = "Only company owners and admins can change whether new projects build their wiki automatically.";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const err = (status: number, code: string, message: string) => json(status, { error: { code, message } });

interface Person { id: string; company?: string; role?: "owner" | "admin" | "member"; fresh?: boolean }
const PEOPLE: Record<string, Person> = {
  "ada-token": { id: ID("a"), company: A, role: "owner", fresh: true },
  "mel-token": { id: ID("e"), company: A, role: "admin", fresh: false },
  "pam-token": { id: ID("b"), company: A, role: "member", fresh: true },
  "bob-token": { id: ID("c"), company: B, role: "admin", fresh: true },
  "nob-token": { id: ID("d"), fresh: true },
};
interface CodeCall { method: string; path: string; search: string; authorization: string | undefined; body: unknown }
type Override = (call: CodeCall, person: Person) => Response | undefined;

function setUp(override: Override = () => undefined) {
  const calls: CodeCall[] = [];
  const defaults = new Map<string, boolean>();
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
    if (url.pathname !== "/v1/app/company/wiki-auto") return err(404, "NOT_FOUND", "route not found");
    // Code's rule: a live company owner or admin; the company is the caller's (no step-up since owner DEC 254zzz73).
    if (person.company === undefined || (person.role !== "owner" && person.role !== "admin")) return err(403, "FORBIDDEN", `${NOT_ALLOWED} ${LEAK}`);
    const view = () => ({ on: defaults.get(person.company!) ?? true, canManage: true, question: "Build the wiki automatically?", estimate: { basis: "not_measured", builds: 0, pages: 0, capCents: 2500, line: "Cost not measured yet: no finished build to measure from. Capped at $25." }, changedAt: "2026-12-13T12:00:00.000Z" });
    if (call.method === "GET") return json(200, view());
    const body = call.body as { requestId: string; on: boolean };
    defaults.set(person.company, body.on);
    return json(200, view());
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "projects:members", fetch: fetchImpl });
  const handler = createCloudHandler({
    client, store, work: new LocalWorkSessionStore(), origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" },
    callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date(Date.UTC(2026, 10, 17)),
  });
  const sessions = new Map<string, Record<string, string>>();
  const as = async (token: string): Promise<Record<string, string>> => {
    const known = sessions.get(token);
    if (known !== undefined) return known;
    const person = PEOPLE[token] ?? { id: "f".repeat(64) };
    // The stored sign-in names company A as owner for everyone: Cloud must use Code's live answer, never this.
    const access = { developerId: person.id, displayName: "Someone", administrator: false, companyId: A, companyRole: "owner", projects: [], notices: [] } as CodeSession["access"];
    await store.create(`cookie-${token}`, { accessToken: token, refreshToken: `r-${token}`, csrf: "csrf", signedInAt: "2026-11-17T00:00:00.000Z", access });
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
  const codeCalls = () => calls.filter((call) => call.path === "/v1/app/company/wiki-auto");
  return { as, send, calls, codeCalls, defaults, logs };
}
const PATH = "/v1/web/company/wiki-auto";
const error = (answer: { body: any }) => answer.body.error as { code: string; message: string };
const asRefusal = (answer: { status: number; body: any }) => ({ status: answer.status, error: error(answer) });
afterEach(() => { vi.restoreAllMocks(); });

describe("the company's default", () => {
  it("is the same path in the server and in the app's contracts", () => {
    expect(WIKI_AUTO_DEFAULT_PATH).toBe("/v1/app/company/wiki-auto");
    expect(WikiAutoDefaultBodySchema.safeParse({ requestId: RID, on: true }).success).toBe(true);
    expect(WikiAutoDefaultBodySchema.safeParse({ requestId: RID, on: true, extra: 1 }).success).toBe(false);
  });

  // MUTANT W1: the role check is dropped, or the stored sign-in's role is used (every stored role here is owner).
  it("an owner and an admin read it as the strict app schema (ON when never saved); a member and a person with no company get one fixed 403 and Code is not asked", async () => {
    const s = setUp();
    for (const token of ["ada-token", "mel-token"]) {
      const answer = await s.send("GET", PATH, await s.as(token));
      expect(answer.status).toBe(200);
      expect(WikiAutoDefaultViewSchema.parse(answer.body)).toEqual({ on: true, canManage: true, question: "Build the wiki automatically?", estimateLine: expect.stringContaining("Capped at") as string });
    }
    const asked = s.codeCalls().length;
    for (const answer of [await s.send("GET", PATH, await s.as("pam-token")), await s.send("PUT", PATH, await s.as("pam-token"), { requestId: RID, on: false })]) {
      expect(asRefusal(answer)).toEqual({ status: 403, error: { code: "FORBIDDEN", message: NOT_ALLOWED } });
    }
    expect((await s.send("GET", PATH, await s.as("nob-token"))).status).toBe(403);
    expect(s.codeCalls()).toHaveLength(asked);
    expect(s.defaults.size).toBe(0);
  });

  it("a change sends Code exactly the id and the choice, as the person; another company's admin changes only their own company's", async () => {
    const s = setUp();
    const answer = await s.send("PUT", PATH, await s.as("ada-token"), { requestId: RID, on: false });
    expect(answer.status).toBe(200);
    expect(WikiAutoDefaultViewSchema.parse(answer.body).on).toBe(false);
    const put = s.codeCalls().find((call) => call.method === "PUT")!;
    expect(put.body).toEqual({ requestId: RID, on: false });
    expect(put.search).toBe("");
    expect(put.authorization).toBe("Bearer ada-token");
    expect(s.defaults.get(A)).toBe(false);
    expect((await s.send("PUT", PATH, await s.as("bob-token"), { requestId: RID, on: true })).status).toBe(200);
    expect(s.defaults.get(A)).toBe(false);
    expect(s.defaults.get(B)).toBe(true);
    expect(s.logs.filter((line) => line.includes("cloud.wiki_auto_default")).map((line) => JSON.parse(line) as unknown)).toEqual([{ event: "cloud.wiki_auto_default", action: "off" }, { event: "cloud.wiki_auto_default", action: "on" }]);
  });

  // MUTANT W3: an extra body field or a query is forwarded.
  it("a body with another field, a missing choice, a bad id or a query is refused and Code is not asked", async () => {
    const s = setUp();
    const headers = await s.as("ada-token");
    const asked = s.codeCalls().length;
    for (const body of [{ requestId: RID, on: true, company: B }, { requestId: RID }, { on: true }, { requestId: "no", on: true }, { requestId: RID, on: "yes" }, []]) {
      expect(asRefusal(await s.send("PUT", PATH, headers, body)), JSON.stringify(body)).toEqual({ status: WIKI_SETUP_ANSWERS.invalid.status, error: (WIKI_SETUP_ANSWERS.invalid.body as { error: unknown }).error });
    }
    expect((await s.send("GET", PATH + "?company=" + B, headers)).status).toBe(400);
    expect(s.codeCalls()).toHaveLength(asked);
  });

  it("Code's own 403 sentence is shown as plain text, an answer that does not read is refused whole, and the unknown-route 404 is 'not available yet'", async () => {
    const leaky = setUp((call) => (call.path === "/v1/app/company/wiki-auto" ? err(403, "FORBIDDEN", `${NOT_ALLOWED} ${LEAK}`) : undefined));
    const forbidden = await leaky.send("PUT", PATH, await leaky.as("ada-token"), { requestId: RID, on: false });
    expect(forbidden.status).toBe(403);
    expect(error(forbidden)).toEqual({ code: "FORBIDDEN", message: `${NOT_ALLOWED} ${LEAK}` });
    const broken = setUp((call) => (call.path === "/v1/app/company/wiki-auto" ? json(200, { on: "yes" }) : undefined));
    expect((await broken.send("GET", PATH, await broken.as("ada-token"))).status).toBe(503);
    const missing = setUp((call) => (call.path === "/v1/app/company/wiki-auto" ? err(404, "NOT_FOUND", "route not found") : undefined));
    const absent = await missing.send("GET", PATH, await missing.as("ada-token"));
    expect(absent.status).toBe(501);
    expect(absent.body.error.code).toBe("NOT_ON_CODE_YET");
  });

  it("the pure parts: the body is rebuilt, the answer must read", () => {
    expect(wikiAutoDefaultBody({ requestId: RID, on: false })).toEqual({ requestId: RID, on: false });
    expect(wikiAutoDefaultBody({ requestId: RID, on: false, x: 1 })).toBeUndefined();
    const view = { on: true, canManage: true, question: "Build the wiki automatically?", estimate: { line: "Capped at $25." } };
    expect(wikiAutoDefaultAnswer(view)).toEqual({ on: true, canManage: true, question: "Build the wiki automatically?", estimateLine: "Capped at $25." });
    expect(() => wikiAutoDefaultAnswer({ ...view, on: 1 })).toThrow();
    expect(() => wikiAutoDefaultAnswer({ ...view, estimate: {} })).toThrow();
  });
});

describe("the project's switch, in the settings and the build state", () => {
  const settings = (extra: Record<string, unknown> = {}) => ({
    project: "beacon", canManage: true, freshness: { state: "empty", line: "No wiki yet.", pinned: [], pagesChanged: 0, pagesRepinned: 0, pagesTotal: 0, upkeep: { ran: false } }, agents: { on: false },
    upkeep: { on: false, ran: false }, auto: { state: "not_started" }, estimate: { basis: "not_measured", builds: 0, pages: 0, capCents: 2500, line: "Cost not measured yet. Capped at $25." },
    readers: "Everyone with a role on this project can read the wiki.", ...extra,
  });
  const AUTO = { on: true, label: "Build and keep this project's wiki up to date automatically", who: "Company owners and admins, and this project's admins, can change this." };

  it("the settings carry the switch when Code sends it, none when it does not (an older Code), and refuse one that does not read", () => {
    const answered = settingsAnswer(settings({ autoSwitch: AUTO }), "beacon");
    expect(WikiSettingsResponseSchema.parse(answered).autoSwitch).toEqual(AUTO);
    expect(WikiSettingsResponseSchema.parse(settingsAnswer(settings(), "beacon")).autoSwitch).toBeUndefined();
    expect(() => settingsAnswer(settings({ autoSwitch: { ...AUTO, on: "yes" } }), "beacon")).toThrow();
    expect(() => settingsAnswer(settings({ autoSwitch: { on: true } }), "beacon")).toThrow();
    expect(WikiSettingsResponseSchema.parse(settingsAnswer(settings({ auto: { state: "deleted" } }), "beacon")).auto.state).toBe("deleted");
  });

  it("the build state carries the switch the same way, and nothing else of Code's words is passed on unrebuilt", () => {
    const state = { status: "none", limits: { pages: 300, budgetCents: 2500, wallClockMin: 180, pageReserveCents: 100 }, payer: "project", canManage: true, aiKey: "connected", agents: { on: false }, wiki: { pages: 0, refreshPages: 0 } };
    expect(WikiSetupBuildSchema.parse(buildAnswer({ ...state, auto: AUTO })).auto).toEqual(AUTO);
    expect(WikiSetupBuildSchema.parse(buildAnswer(state)).auto).toBeUndefined();
    expect(() => buildAnswer({ ...state, auto: { ...AUTO, who: 7 } })).toThrow();
    expect(WikiSetupBuildSchema.parse(buildAnswer({ ...state, auto: { ...AUTO, extra: "dropped" } })).auto).toEqual(AUTO);
  });
});

describe("the new-project question", () => {
  const body = { requestId: RID, repositories: ["acme/web"] };
  it("`wikiAuto` is read as a boolean and forwarded as the one choice; anything else refuses the body", () => {
    expect(readCreateProjectsBody({ ...body, wikiAuto: false })).toMatchObject({ wikiAuto: false });
    expect(readCreateProjectsBody({ ...body, wikiAuto: true, separate: true })).toMatchObject({ wikiAuto: true, separate: true });
    expect(readCreateProjectsBody(body)).not.toHaveProperty("wikiAuto");
    expect(readCreateProjectsBody({ ...body, wikiAuto: "yes" })).toBeUndefined();
    expect(CreateProjectsBodySchema.safeParse({ ...body, wikiAuto: true }).success).toBe(true);
    expect(CreateProjectsBodySchema.safeParse({ ...body, wikiAuto: 1 }).success).toBe(false);
  });
});
