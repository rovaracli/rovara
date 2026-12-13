/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment -- the tests break a plain JSON answer on purpose */
// CONNECTIONS-CLOUD: the company's generic Connections cards through Cloud's handler, passed to Code's `GET`/`PUT`/`DELETE /v1/app/company/connections[/<connector>]` as the signed-in person. What a person relies on:
// a read needs a company; a connect needs an owner or admin and a disconnect an owner (the role is Code's access check now); Cloud sends Code exactly the form's fields and nothing else; Code's refusal words reach the page
// as Code gave them (by the error's code); and the pasted credential appears nowhere but the one PUT body to Code: not in an answer, a log line, a URL or an error.
import { afterEach, describe, expect, it, vi } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest, type CodeSession } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { CONNECTIONS_PATH, CONNECTION_WORDS, ConnectionsViewSchema } from "../../packages/contracts/src/app-connections.js";
import { CONNECTION_ANSWERS, connectionCardsAnswer } from "../../packages/cloud-server/src/connections-routes.js";

const CODE_PATH = CONNECTIONS_PATH;
const TOKEN = "ATATT" + "3xFfGF0ThisIsAFakeAtlassianTokenForTests0123456789";
const JIRA_FIELDS = [
  { id: "site", label: "Jira site", kind: "url", help: "Your Jira address, for example your-company.atlassian.net.", pattern: "^[a-z0-9][a-z0-9-]*\\.atlassian\\.net$" },
  { id: "email", label: "Rovara account email", kind: "text", help: "We recommend an Atlassian service account." },
  { id: "token", label: "API token with scopes", kind: "secret" },
];

const CODE = "https://code.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa", B = "org_bbbbbbbbbbbbbbbbbbbb";
const ID = (c: string) => c.repeat(64);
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
interface CodeCall { method: string; path: string; search: string; authorization: string | undefined; body: unknown; raw: string | undefined }
type Override = (call: CodeCall, person: Person) => Response | undefined;

function setUp(override: Override = () => undefined) {
  const calls: CodeCall[] = [];
  const logs: string[] = [];
  const rows = new Map<string, { site: string; at: string }>();
  for (const spy of ["log", "error", "warn", "info"] as const) vi.spyOn(console, spy).mockImplementation((...line: unknown[]) => { logs.push(line.map(String).join(" ")); });
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const headers = { ...(init?.headers as Record<string, string> | undefined) };
    const raw = typeof init?.body === "string" ? init.body : undefined;
    const call: CodeCall = { method: init?.method ?? "GET", path: url.pathname, search: url.search, authorization: headers["authorization"], body: raw === undefined ? undefined : JSON.parse(raw), raw };
    calls.push(call);
    const person = PEOPLE[(call.authorization ?? "").replace(/^Bearer /u, "")];
    if (url.pathname === "/v1/auth/token") return json(400, { error: "invalid_grant" });
    if (person === undefined) return json(401, {});
    if (url.pathname === "/v1/dev/access") return json(200, { developerId: person.id, displayName: "Someone", administrator: false, ...(person.company === undefined ? {} : { companyId: person.company, companyRole: person.role }), projects: [], notices: [] });
    const replaced = override(call, person);
    if (replaced !== undefined) return replaced;
    if (!url.pathname.startsWith(CODE_PATH)) return err(404, "NOT_FOUND", "route not found");
    if (person.company === undefined) return err(403, "FORBIDDEN", "no company");
    const company = person.company;
    const card = () => {
      const row = rows.get(company);
      return { connector: "jira", label: "Jira", nouns: { tenant: "site", container: "project", item: "issue" }, state: row === undefined ? "disconnected" : "working",
        ...(row === undefined ? {} : { tenant: { id: row.site, label: row.site }, connectedAt: row.at }), connect: { kind: "form", fields: JIRA_FIELDS, scopes: ["read:jira-work", "write:jira-work"] },
        may: { connect: person.role !== "member", disconnect: person.role === "owner", mapProjects: person.role !== "member" }, custom: [], docsPath: "/docs/connections/jira", routing: { picker: "typed_key" }, extra: "not passed on", secretVersion: "v1" };
    };
    if (url.pathname === CODE_PATH && call.method === "GET") return json(200, { cards: [card()], note: TOKEN });
    if (url.pathname !== `${CODE_PATH}/jira`) return err(404, "NOT_FOUND", "That source is not connected here.");
    if (call.method === "PUT") {
      if (person.role === "member") return err(403, "FORBIDDEN", "Only a company owner or admin can connect Jira.");
      const body = call.body as any;
      if (body.fields.token === "wrong-token-value") return err(400, "CONFIG_INVALID", "Jira did not accept that email and token. Check them, and that the token has the Jira scopes listed here.");
      rows.set(company, { site: body.fields.site, at: "2026-12-13T10:00:00.000Z" });
      return json(200, { outcome: "connected", site: body.fields.site, webhook: { address: "https://hooks.example.test/v1/sources/jira/events", secret: "signing-secret-shown-once" }, internal: TOKEN });
    }
    if (person.role !== "owner") return err(403, "FORBIDDEN", "Only a company owner can disconnect Jira.");
    rows.delete(company);
    return json(200, { disconnected: true, tenant: "acme.atlassian.net" });
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "projects:members", fetch: fetchImpl });
  const handler = createCloudHandler({
    client, store, work: new LocalWorkSessionStore(), origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" },
    callbackPath: "/callback", secureCookies: true, log: (event) => { logs.push(JSON.stringify(event)); }, now: () => new Date(Date.UTC(2026, 10, 29)),
  });
  const sessions = new Map<string, Record<string, string>>();
  const as = async (token: string): Promise<Record<string, string>> => {
    const known = sessions.get(token);
    if (known !== undefined) return known;
    const person = PEOPLE[token] ?? { id: "f".repeat(64) };
    // The stored sign-in names company A as owner for everyone: Cloud must use Code's live answer, never this.
    const access = { developerId: person.id, displayName: "Someone", administrator: false, companyId: A, companyRole: "owner", projects: [], notices: [] } as CodeSession["access"];
    await store.create(`cookie-${token}`, { accessToken: token, refreshToken: `r-${token}`, csrf: "csrf", signedInAt: "2026-11-29T00:00:00.000Z", access });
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
  const cCalls = () => calls.filter((call) => call.path.startsWith(CODE_PATH));
  return { as, send, calls, cCalls, logs };
}

const PATH = "/v1/web/company/connections";
const JIRA = `${PATH}/jira`;
const form = (extra: Record<string, unknown> = {}) => ({ fields: { site: "acme.atlassian.net", email: "rovara@acme.test", token: TOKEN, ...extra } });
const errorOf = (answer: { body: any }) => answer.body.error as { code: string; message: string };
afterEach(() => { vi.restoreAllMocks(); });

describe("the paths and words", () => {
  it("the app and Cloud agree on the path and the fixed words", () => {
    expect(CONNECTIONS_PATH).toBe("/v1/app/company/connections");
    expect(CONNECTION_ANSWERS.notAdmin.body).toEqual({ error: { code: "FORBIDDEN", message: CONNECTION_WORDS.notAdmin } });
  });
});

describe("who reaches it", () => {
  it("any company member reads the cards and each card says what THAT reader may do; a person with no company gets one fixed 403", async () => {
    const s = setUp();
    const may: Record<string, unknown> = {};
    for (const token of ["ada-token", "mel-token", "pam-token"]) {
      const answer = await s.send("GET", PATH, await s.as(token));
      expect(answer.status).toBe(200);
      const view = ConnectionsViewSchema.parse(answer.body);
      expect(view.cards).toHaveLength(1);
      may[token] = view.cards[0]!.may;
    }
    expect(may).toEqual({ "ada-token": { connect: true, disconnect: true, mapProjects: true }, "mel-token": { connect: true, disconnect: false, mapProjects: true }, "pam-token": { connect: false, disconnect: false, mapProjects: false } });
    const none = await s.send("GET", PATH, await s.as("nob-token"));
    expect([none.status, errorOf(none).code]).toEqual([403, "NO_COMPANY"]);
  });

  it("a member cannot connect and an admin cannot disconnect: one fixed 403 each, and Code is not asked to change anything", async () => {
    const s = setUp();
    const member = await s.send("PUT", JIRA, await s.as("pam-token"), form());
    expect([member.status, errorOf(member)]).toEqual([403, { code: "FORBIDDEN", message: CONNECTION_WORDS.notAdmin }]);
    const admin = await s.send("DELETE", JIRA, await s.as("mel-token"));
    expect([admin.status, errorOf(admin)]).toEqual([403, { code: "FORBIDDEN", message: CONNECTION_WORDS.notOwner }]);
    expect(member.text).not.toContain(TOKEN);
    expect(s.cCalls().filter((call) => call.method !== "GET")).toHaveLength(0);
  });
});

describe("connecting and disconnecting", () => {
  it("Code is sent exactly the form's fields, as the person; the answer carries the webhook address and secret once and never the credential", async () => {
    const s = setUp();
    const answer = await s.send("PUT", JIRA, await s.as("mel-token"), form());
    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({ outcome: "connected", site: "acme.atlassian.net", webhook: { address: "https://hooks.example.test/v1/sources/jira/events", secret: "signing-secret-shown-once" } });
    expect(answer.text).not.toContain(TOKEN);
    const sent = s.cCalls().find((call) => call.method === "PUT")!;
    expect(sent.body).toEqual(form());
    expect([sent.path, sent.search, sent.authorization]).toEqual([`${CODE_PATH}/jira`, "", "Bearer mel-token"]);
    // The next read has the connection and no webhook secret anywhere.
    const read = await s.send("GET", PATH, await s.as("mel-token"));
    expect(ConnectionsViewSchema.parse(read.body).cards[0]).toMatchObject({ state: "working", tenant: { label: "acme.atlassian.net" } });
    expect(read.text).not.toContain("signing-secret-shown-once");
    const removed = await s.send("DELETE", JIRA, await s.as("ada-token"));
    expect([removed.status, removed.body]).toEqual([200, { disconnected: true, tenant: "acme.atlassian.net" }]);
  });

  it("the credential never reaches a log line, and the log says only who did what", async () => {
    const s = setUp();
    await s.send("PUT", JIRA, await s.as("mel-token"), form());
    expect(s.logs.join("\n")).not.toContain(TOKEN);
    expect(s.logs.some((line) => line.includes("cloud.connection") && line.includes("connected") && line.includes("jira"))).toBe(true);
  });

  it("an extra field, a bad field id, an empty or overlong value, a bad connector, a stray query or a broken body is refused in fixed words, never echoed, and Code is not asked", async () => {
    const s = setUp();
    const headers = await s.as("ada-token");
    const bad: unknown[] = [{ ...form(), company: "org_aaaaaaaaaaaaaaaaaaaa" }, { fields: {} }, { fields: { token: "" } }, { fields: { "Bad Id": TOKEN } }, { fields: { token: "x".repeat(5000) } }, { fields: { token: 5 } }, { fields: [TOKEN] }, { token: TOKEN }];
    for (const body of bad) {
      const answer = await s.send("PUT", JIRA, headers, body);
      expect([answer.status, errorOf(answer).message]).toEqual([400, CONNECTION_WORDS.invalid]);
      expect(answer.text).not.toContain(TOKEN);
    }
    const broken = await s.send("PUT", JIRA, headers, `{"fields":{"token":"${TOKEN}"`);
    expect(broken.status).toBe(400);
    expect(broken.text).not.toContain(TOKEN);
    expect((await s.send("PUT", `${PATH}/Bad_Id`, headers, form())).status).toBe(400);
    expect((await s.send("PUT", `${JIRA}?company=x`, headers, form())).status).toBe(400);
    expect((await s.send("DELETE", JIRA, headers, { token: TOKEN })).status).toBe(400);
    expect((await s.send("GET", `${PATH}?company=x`, headers)).status).toBe(400);
    expect(s.cCalls()).toHaveLength(0);
  });

  it("Code's own refusal words reach the page by the error's code; words that repeat the credential, or an unknown code, read as Cloud's fixed words", async () => {
    const s = setUp();
    const wrong = await s.send("PUT", JIRA, await s.as("ada-token"), form({ token: "wrong-token-value" }));
    expect([wrong.status, errorOf(wrong).code]).toEqual([400, "CONFIG_INVALID"]);
    expect(errorOf(wrong).message).toContain("Jira did not accept that email and token");
    const echo = setUp((call) => (call.method === "PUT" ? err(400, "CONFIG_INVALID", `Bad token ${TOKEN}`) : undefined));
    const echoed = await echo.send("PUT", JIRA, await echo.as("ada-token"), form());
    expect([echoed.status, errorOf(echoed).message]).toEqual([503, CONNECTION_WORDS.unavailable]);
    expect(echoed.text).not.toContain(TOKEN);
    const odd = setUp((call) => (call.method === "PUT" ? err(400, "SOMETHING_ELSE", "Code's other words") : undefined));
    const other = await odd.send("PUT", JIRA, await odd.as("ada-token"), form());
    expect([other.status, errorOf(other).message]).toEqual([503, CONNECTION_WORDS.unavailable]);
  });

  it("a Code with no such route reads as 'not on this Rovara yet' for the list", async () => {
    const s = setUp((call) => (call.path.startsWith(CODE_PATH) ? err(404, "NOT_FOUND", "route not found") : undefined));
    const read = await s.send("GET", PATH, await s.as("ada-token"));
    expect([read.status, errorOf(read).code, errorOf(read).message]).toEqual([501, "NOT_ON_CODE_YET", CONNECTION_WORDS.notYet]);
  });
});

describe("what Code's answer is rebuilt from", () => {
  it("an extra field of Code's, a token in a note or a secret version is never passed on", async () => {
    const s = setUp();
    const read = await s.send("GET", PATH, await s.as("ada-token"));
    expect(read.text).not.toContain(TOKEN);
    expect(read.text).not.toContain("secretVersion");
    expect(read.text).not.toContain("not passed on");
    const connected = await s.send("PUT", JIRA, await s.as("ada-token"), form());
    expect(connected.text).not.toContain("internal");
  });

  it("one card that does not read is left out and the others stay; an answer that is not a list is the fixed unavailable", () => {
    const good = { connector: "jira", label: "Jira", nouns: { tenant: "site", container: "project" }, state: "working", connect: { kind: "form", fields: [] }, may: { connect: true, disconnect: true, mapProjects: true }, custom: [], docsPath: "/docs" };
    const view = connectionCardsAnswer({ cards: [good, { ...good, connector: "Bad Id" }, { ...good, state: "maybe" }, { ...good, connector: "other" }] });
    expect([view?.cards.map((card) => card.connector), view?.dropped]).toEqual([["jira", "other"], 2]);
    expect(connectionCardsAnswer({ cards: "x" })).toBeUndefined();
    expect(connectionCardsAnswer([good])).toBeUndefined();
  });
});

describe("the person's own Jira link (CONNECTORS 1213)", () => {
  const LINK = `${JIRA}/link`, CODE_LINK = "/v1/dev/company/sources/jira/link";
  const linkOver = (state: { confirmed: boolean; via?: string }): Override => (call) => {
    if (call.path === CODE_LINK && call.method === "GET") return json(200, { linked: true, accountId: "712020:abc", display: "Pam P", via: state.via ?? "admin", confirmed: state.confirmed, linkedAt: "2026-12-12T10:00:00.000Z", secret: TOKEN });
    if (call.path === `${CODE_LINK}/confirm` && call.method === "POST") return json(200, { confirmed: true, already: false, internal: TOKEN });
    return undefined;
  };

  it("any member reads their OWN link from Code's developer route, rebuilt field by field", async () => {
    const s = setUp(linkOver({ confirmed: false }));
    const answer = await s.send("GET", LINK, await s.as("pam-token"));
    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({ linked: true, accountId: "712020:abc", display: "Pam P", via: "admin", confirmed: false, linkedAt: "2026-12-12T10:00:00.000Z" });
    expect(answer.text).not.toContain(TOKEN);
    expect(s.calls.filter((call) => call.path === CODE_LINK).map((call) => [call.method, call.search])).toEqual([["GET", ""]]);
  });

  it("a person with no company is refused with one fixed 403 and Code is not asked for a link", async () => {
    const s = setUp(linkOver({ confirmed: false }));
    const none = await s.send("GET", LINK, await s.as("nob-token"));
    expect([none.status, errorOf(none).code]).toEqual([403, "NO_COMPANY"]);
    expect(s.calls.filter((call) => call.path === CODE_LINK)).toHaveLength(0);
  });

  it("confirming sends Code no body of the caller's, answers Code's own result, and logs who did it (never anything else)", async () => {
    const s = setUp(linkOver({ confirmed: false }));
    const answer = await s.send("POST", `${LINK}/confirm`, await s.as("pam-token"));
    expect([answer.status, answer.body]).toEqual([200, { confirmed: true, already: false }]);
    expect(answer.text).not.toContain(TOKEN);
    const asked = s.calls.filter((call) => call.path === `${CODE_LINK}/confirm`);
    expect(asked.map((call) => [call.method, call.body])).toEqual([["POST", {}]]);
    expect(s.logs.join("\n")).toContain("link_confirmed");
  });

  it("a body on the confirm is refused in fixed words without asking Code, and Code's own 'no link' words reach the page", async () => {
    const s = setUp((call) => (call.path === `${CODE_LINK}/confirm` ? err(404, "NOT_FOUND", "No Jira account is linked to you here. Ask a company owner or admin to link it.") : undefined));
    const bad = await s.send("POST", `${LINK}/confirm`, await s.as("pam-token"), { personId: "someone-else" });
    expect([bad.status, errorOf(bad)]).toEqual([400, { code: "CONFIG_INVALID", message: CONNECTION_WORDS.invalid }]);
    expect(s.calls.filter((call) => call.path === `${CODE_LINK}/confirm`)).toHaveLength(0);
    const none = await s.send("POST", `${LINK}/confirm`, await s.as("pam-token"));
    expect([none.status, errorOf(none)]).toEqual([404, { code: "NOT_FOUND", message: "No Jira account is linked to you here. Ask a company owner or admin to link it." }]);
  });

  it("a Code that does not serve the link read says so in Cloud's fixed words, and a link that does not read is never passed on", async () => {
    const old = setUp((call) => (call.path === CODE_LINK ? err(404, "NOT_FOUND", "route not found") : undefined));
    const absent = await old.send("GET", LINK, await old.as("pam-token"));
    expect([absent.status, errorOf(absent)]).toEqual([501, { code: "NOT_ON_CODE_YET", message: CONNECTION_WORDS.notYet }]);
    const odd = setUp((call) => (call.path === CODE_LINK ? json(200, { linked: "yes" }) : undefined));
    const broken = await odd.send("GET", LINK, await odd.as("pam-token"));
    expect([broken.status, errorOf(broken)]).toEqual([503, { code: "RUNTIME_UNAVAILABLE", message: CONNECTION_WORDS.unavailable }]);
  });
});

