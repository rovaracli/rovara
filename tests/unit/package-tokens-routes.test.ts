/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment -- the tests break a plain JSON answer on purpose */
// PKG-TOKEN-UI: the company's private package token through Cloud's handler, passed to Code's `GET`/`PUT`/`DELETE /v1/app/company/package-registries` as the signed-in person. What a person relies on:
// only a company owner or admin reaches it (the role is Code's access check now); Cloud sends Code exactly what the form sends and nothing else; Code's refusal words reach the page as Code gave them
// (chosen by the error's code, never by matching a sentence); and the token appears nowhere but the one PUT body to Code: not in an answer, a log line, a URL or an error.
import { afterEach, describe, expect, it, vi } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, packageTokensAnswer, packageTokensRefusal, type CloudRequest, type CodeSession } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { CodeError } from "../../packages/cloud-server/src/code-client.js";
import { PACKAGE_REGISTRIES_PATH, PACKAGE_TOKEN_WORDS as APP_WORDS, PackageRegistriesViewSchema, PackageRegistryStatusSchema } from "../../packages/contracts/src/app-package-tokens.js";
import { PACKAGE_TOKEN_WORDS } from "../../packages/cloud-server/src/package-tokens-routes.js";

const CODE = "https://code.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa", B = "org_bbbbbbbbbbbbbbbbbbbb";
const ID = (c: string) => c.repeat(64);
const RID = "11111111-1111-4111-8111-111111111111", RID2 = "22222222-2222-4222-8222-222222222222";
const HOST = "npm.pkg.github.com";
const TOKEN = "ghp" + "_ThisIsAFakeTokenForTestsOnly0123456789";
const HOST_WORDS = "That token can do more than read packages. Use a classic token with the read:packages scope.";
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
  const rows = new Map<string, { revision: number; scopes: string[]; setAt: string; setBy: string }>();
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
    if (url.pathname !== PACKAGE_REGISTRIES_PATH) return err(404, "NOT_FOUND", "route not found");
    if (person.company === undefined) return err(403, "FORBIDDEN", "no company");
    const status = () => { const row = rows.get(person.company!); return row === undefined ? { host: HOST, state: "not_set", revision: 0, scopes: [] } : { host: HOST, state: "set", ...row }; };
    if (call.method === "GET") return json(200, { registries: [status()] });
    if (person.role === "member") return err(403, "FORBIDDEN", "Only a company owner or admin can change the company's package tokens.");
    const body = call.body as any;
    if (call.method === "PUT") {
      rows.set(person.company, { revision: body.expectedRevision + 1, scopes: body.scopes, setAt: "2026-11-29T10:00:00.000Z", setBy: person.id });
      return json(200, status());
    }
    rows.delete(person.company);
    return json(200, { host: HOST, state: "being_removed", revision: body.expectedRevision + 1, scopes: [], removedAt: "2026-11-29T11:00:00.000Z" });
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
  const pkgCalls = () => calls.filter((call) => call.path === PACKAGE_REGISTRIES_PATH);
  return { as, send, calls, pkgCalls, logs };
}
const PATH = "/v1/web/company/package-registries";
const put = (extra: Record<string, unknown> = {}) => ({ requestId: RID, expectedRevision: 0, host: HOST, scopes: ["@acme"], token: TOKEN, ...extra });
const del = (extra: Record<string, unknown> = {}) => ({ requestId: RID2, expectedRevision: 1, host: HOST, ...extra });
const errorOf = (answer: { body: any }) => answer.body.error as { code: string; message: string };
afterEach(() => { vi.restoreAllMocks(); });

describe("the words", () => {
  it("Cloud's fixed words are the same in the server and in the app's contract", () => {
    expect({ ...PACKAGE_TOKEN_WORDS }).toEqual({ ...APP_WORDS });
    expect(PACKAGE_REGISTRIES_PATH).toBe("/v1/app/company/package-registries");
  });
});

describe("who reaches it", () => {
  it("an owner and an admin read the status line; a member and a person with no company get one fixed 403 and Code is not asked", async () => {
    const s = setUp();
    for (const token of ["ada-token", "mel-token"]) {
      const answer = await s.send("GET", PATH, await s.as(token));
      expect(answer.status).toBe(200);
      expect(PackageRegistriesViewSchema.parse(answer.body).registries[0]).toMatchObject({ host: HOST, state: "not_set", scopes: [] });
    }
    const asked = s.pkgCalls().length;
    for (const [method, body] of [["GET", undefined], ["PUT", put()], ["DELETE", del()]] as const) {
      const answer = await s.send(method, PATH, await s.as("pam-token"), body);
      expect([answer.status, errorOf(answer)]).toEqual([403, { code: "FORBIDDEN", message: PACKAGE_TOKEN_WORDS.notAdmin }]);
      expect(answer.text).not.toContain(TOKEN);
    }
    const nobody = await s.send("PUT", PATH, await s.as("nob-token"), put());
    expect(nobody.status).toBe(403);
    expect(s.pkgCalls()).toHaveLength(asked);
  });
});

describe("connecting, replacing and removing", () => {
  it("Code is sent exactly what the form sends, as the person; the answer is the status line and holds no token", async () => {
    const s = setUp();
    const answer = await s.send("PUT", PATH, await s.as("mel-token"), put({ scopes: ["@acme", "@acme-labs"] }));
    expect(answer.status).toBe(200);
    expect(PackageRegistryStatusSchema.parse(answer.body)).toMatchObject({ host: HOST, state: "set", revision: 1, scopes: ["@acme", "@acme-labs"], setBy: ID("e") });
    expect(answer.text).not.toContain(TOKEN);
    const sent = s.pkgCalls().find((call) => call.method === "PUT")!;
    expect(sent.body).toEqual(put({ scopes: ["@acme", "@acme-labs"] }));
    expect([sent.path, sent.search, sent.authorization]).toEqual([PACKAGE_REGISTRIES_PATH, "", "Bearer mel-token"]);
    const removed = await s.send("DELETE", PATH, await s.as("mel-token"), del());
    expect(removed.status).toBe(200);
    expect(s.pkgCalls().find((call) => call.method === "DELETE")!.body).toEqual(del());
  });

  it("a body with an extra field, a bad scope, a short token, a bad id or any query is refused in fixed words, never echoed, and Code is not asked", async () => {
    const s = setUp();
    const headers = await s.as("ada-token");
    const bad = [put({ company: A }), put({ scopes: ["acme"] }), put({ scopes: [] }), put({ scopes: ["@a", "@a"] }), put({ token: "ghp_short" }), put({ token: " ".repeat(20) }), put({ requestId: "nope" }), put({ expectedRevision: -1 }), put({ host: 5 })];
    for (const body of bad) {
      const answer = await s.send("PUT", PATH, headers, body);
      expect([answer.status, errorOf(answer).message]).toEqual([400, PACKAGE_TOKEN_WORDS.invalid]);
      expect(answer.text).not.toContain(TOKEN);
    }
    const broken = await s.send("PUT", PATH, headers, `{"token":"${TOKEN}"`);
    expect(broken.status).toBe(400);
    expect(broken.text).not.toContain(TOKEN);
    expect((await s.send("DELETE", PATH, headers, del({ token: TOKEN }))).status).toBe(400);
    expect((await s.send("GET", `${PATH}?company=${B}`, headers)).status).toBe(400);
    expect(s.pkgCalls()).toHaveLength(0);
  });

  it("another company's admin changes only their own company's row", async () => {
    const s = setUp();
    await s.send("PUT", PATH, await s.as("bob-token"), put());
    const mine = await s.send("GET", PATH, await s.as("ada-token"));
    expect(mine.body.registries[0].state).toBe("not_set");
    expect(s.pkgCalls().every((call) => call.search === "" && (call.body === undefined || !JSON.stringify(call.body).includes(B)))).toBe(true);
  });

  it("Code's answer is rebuilt from the known fields: an extra field, a token, or a contradictory line is never passed on", async () => {
    const extra = setUp((call) => (call.path === PACKAGE_REGISTRIES_PATH ? json(200, { registries: [{ host: HOST, state: "set", revision: 1, scopes: ["@acme"], setAt: "2026-11-29T10:00:00.000Z", setBy: ID("a"), token: TOKEN, secretVersionId: "v1" }], note: TOKEN }) : undefined));
    const answer = await extra.send("GET", PATH, await extra.as("ada-token"));
    expect(answer.status).toBe(200);
    expect(answer.text).not.toContain(TOKEN);
    expect(answer.text).not.toContain("secretVersionId");
    for (const odd of [{ registries: [{ host: HOST, state: "set", revision: 1, scopes: ["not a scope"] }] }, { registries: [{ host: HOST, state: "maybe", revision: 1, scopes: [] }] }, { registries: "x" }, { registries: [{ host: HOST, state: "set", revision: 1, scopes: [] }] }]) {
      const s = setUp((call) => (call.path === PACKAGE_REGISTRIES_PATH ? json(200, odd) : undefined));
      const read = await s.send("GET", PATH, await s.as("ada-token"));
      expect([read.status, errorOf(read).message]).toEqual([503, PACKAGE_TOKEN_WORDS.unavailable]);
    }
  });
});

describe("Code's refusals", () => {
  it("Code's words reach the page as Code gave them, chosen by the error's code, with Code's status", async () => {
    for (const [status, code] of [[400, "CONFIG_INVALID"], [409, "CHANGE_STALE"], [403, "FORBIDDEN"], [503, "RUNTIME_UNAVAILABLE"], [503, "AUDIT_UNAVAILABLE"]] as const) {
      const s = setUp((call) => (call.method === "PUT" && call.path === PACKAGE_REGISTRIES_PATH ? err(status, code, HOST_WORDS) : undefined));
      const answer = await s.send("PUT", PATH, await s.as("ada-token"), put());
      expect([answer.status, answer.body]).toEqual([status, { error: { code, message: HOST_WORDS } }]);
    }
  });

  it("an unknown route is 'not on this Rovara yet'; an unknown code, an odd body or a 500 is the fixed unavailable words", async () => {
    const notYet = setUp((call) => (call.path === PACKAGE_REGISTRIES_PATH ? err(404, "NOT_FOUND", "route not found") : undefined));
    for (const method of ["GET", "PUT"] as const) {
      const answer = await notYet.send(method, PATH, await notYet.as("ada-token"), method === "PUT" ? put() : undefined);
      expect([answer.status, errorOf(answer)]).toEqual([501, { code: "NOT_ON_CODE_YET", message: PACKAGE_TOKEN_WORDS.notYet }]);
    }
    for (const reply of [err(500, "INTERNAL", HOST_WORDS), json(502, "<html>"), json(500, { error: { code: "CONFIG_INVALID", message: 5 } }), json(400, { error: { code: "CONFIG_INVALID", message: "x".repeat(2000) } }), json(400, { error: { code: "CONFIG_INVALID", message: "bad\u0007words" } })]) {
      const s = setUp((call) => (call.method === "PUT" && call.path === PACKAGE_REGISTRIES_PATH ? reply : undefined));
      const answer = await s.send("PUT", PATH, await s.as("ada-token"), put());
      expect([answer.status >= 500, errorOf(answer).message]).toEqual([true, PACKAGE_TOKEN_WORDS.unavailable]);
    }
  });

  it("a legacy Code behind the gateway (Cloud's own 501 NOT_ON_CODE_YET) is 'not on this Rovara yet', not a retry prompt", () => {
    const legacy = new CodeError(501, { error: { code: "NOT_ON_CODE_YET", message: "/v1/app/company/package-registries isn't connected to Rovara Code yet." } });
    for (const method of ["GET", "PUT", "DELETE"]) expect(packageTokensRefusal(legacy, method)).toEqual({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: PACKAGE_TOKEN_WORDS.notYet } } });
  });

  it("Code's words are shown only when they carry no token: one that repeats the token, or any token-shaped text, is replaced", async () => {
    for (const message of [`GitHub said no to ${TOKEN}`, "token ghp_AbCdEfGhIjKlMnOp0123 rejected", "github_pat_11AAAAAAA0abcdefghijkl was refused"]) {
      const s = setUp((call) => (call.method === "PUT" && call.path === PACKAGE_REGISTRIES_PATH ? err(400, "CONFIG_INVALID", message) : undefined));
      const answer = await s.send("PUT", PATH, await s.as("ada-token"), put());
      expect(answer.status).toBeGreaterThanOrEqual(400);
      expect(answer.text).not.toMatch(/ghp_|github_pat_/u);
      expect(errorOf(answer).message).toBe(PACKAGE_TOKEN_WORDS.unavailable);
    }
  });

  it("an npm token in Code's words is held back the same way (npm_ and base62 characters), while npm's own refusal sentence passes", async () => {
    const npm = ["npm", "_", "q".repeat(36)].join("");
    for (const message of [`npm said no to ${npm}`, `rejected ${["npm", "_", "AbCdEf0123456789"].join("")}`]) {
      const s = setUp((call) => (call.method === "PUT" && call.path === PACKAGE_REGISTRIES_PATH ? err(400, "CONFIG_INVALID", message) : undefined));
      const answer = await s.send("PUT", PATH, await s.as("ada-token"), put({ host: "registry.npmjs.org", token: npm }));
      expect(answer.text).not.toMatch(/npm_/u);
      expect(errorOf(answer).message).toBe(PACKAGE_TOKEN_WORDS.unavailable);
    }
    const words = "npmjs.com needs an npm access token (it starts with npm_). Use a granular access token that can only read your private packages.";
    const s = setUp((call) => (call.method === "PUT" && call.path === PACKAGE_REGISTRIES_PATH ? err(400, "CONFIG_INVALID", words) : undefined));
    const answer = await s.send("PUT", PATH, await s.as("ada-token"), put({ host: "registry.npmjs.org", token: ["npm", "_", "q".repeat(14)].join("") }));
    expect(errorOf(answer).message).toBe(words);
    expect(s.logs.join("\n")).not.toContain(npm);
  });

  it("a refusal helper keeps an unknown outcome as it is", () => {
    const unknown = Object.assign(new CodeError(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "The request's outcome is unknown. Check its status before trying again." } }), { outcomeUnknown: true });
    expect(packageTokensRefusal(unknown, "PUT", TOKEN)).toEqual({ status: 503, body: unknown.body });
    expect(packageTokensAnswer({ registries: [] })).toBeUndefined();
  });
});

describe("the token goes nowhere but the one PUT body to Code", () => {
  it("a connect, a refusal, a failure and a removal leave it out of every answer, log line, Code URL and other Code call", async () => {
    const s = setUp((call) => (call.method === "PUT" && call.body !== undefined && (call.body as any).requestId === RID2 ? err(500, "INTERNAL", `boom ${TOKEN}`) : undefined));
    const headers = await s.as("ada-token");
    const texts = [
      (await s.send("PUT", PATH, headers, put())).text,
      (await s.send("PUT", PATH, headers, put({ requestId: RID2 }))).text,
      (await s.send("PUT", PATH, headers, put({ scopes: ["bad"] }))).text,
      (await s.send("PUT", PATH, headers, `{"token":"${TOKEN}"`)).text,
      (await s.send("DELETE", PATH, headers, del())).text,
      (await s.send("GET", PATH, headers)).text,
    ];
    for (const text of texts) expect(text).not.toContain(TOKEN);
    expect(s.logs.join("\n")).not.toContain(TOKEN);
    expect(s.logs.join("\n")).not.toContain("ghp_");
    for (const call of s.calls) {
      expect(call.path + call.search).not.toContain(TOKEN);
      if (!(call.method === "PUT" && call.path === PACKAGE_REGISTRIES_PATH)) expect(call.raw ?? "").not.toContain(TOKEN);
    }
    expect(s.pkgCalls().filter((call) => call.raw?.includes(TOKEN) === true).every((call) => call.method === "PUT" && call.authorization === "Bearer ada-token")).toBe(true);
  });

  it("the log says who did what (saved, removed) and nothing the person wrote", async () => {
    const s = setUp();
    const headers = await s.as("ada-token");
    await s.send("PUT", PATH, headers, put({ scopes: ["@secret-scope-name"] }));
    await s.send("DELETE", PATH, headers, del());
    const mine = s.logs.filter((line) => line.includes("cloud.package_token"));
    expect(mine.map((line) => JSON.parse(line) as Record<string, unknown>)).toEqual([{ event: "cloud.package_token", action: "saved", developerId: ID("a") }, { event: "cloud.package_token", action: "removed", developerId: ID("a") }]);
    expect(mine.join("\n")).not.toContain("secret-scope-name");
  });
});

// PRIVATE-REGISTRIES (owner 2026-12-12): Maven and Python through the same route. Cloud forwards `format`, `url` and `username` only together and only in the shape the form sends; a status line keeps its format, address and `needsAllow`;
// the user name and the token never come back; a refusal that repeats a PyPI-style token is replaced by the fixed words.
describe("Maven and Python registries", () => {
  const NEXUS_BODY = (extra: Record<string, unknown> = {}) => put({ host: "nexus.acme-corp.dev", format: "maven", url: "https://nexus.acme-corp.dev/repository/maven-releases", scopes: ["com.acme"], token: "tok-" + "y".repeat(30), ...extra });
  const PYPI_TOKEN = "pypi-" + "AgEIcHlwaS5vcmc".repeat(4);

  it("forwards a Maven body as the form sends it (format and address together, a user name with them), and a Python name in any spelling", async () => {
    // Code's own answer: the registry's status line, with the format it kept (Python names come back normalized).
    const s = setUp((call) => {
      if (call.method !== "PUT" || call.path !== PACKAGE_REGISTRIES_PATH) return undefined;
      const body = call.body as { host: string; format: string; url: string; scopes: string[] };
      return json(200, { host: body.host, format: body.format, url: body.url, state: "set", revision: 1, scopes: body.format === "pypi" ? body.scopes.map((scope) => scope.toLowerCase().replace(/[-_.]+/gu, "-")) : body.scopes, setAt: "2026-12-12T09:00:00.000Z", setBy: ID("e") });
    });
    const mel = await s.as("mel-token");
    expect((await s.send("PUT", PATH, mel, NEXUS_BODY({ username: "svc-rovara" }))).status).toBe(200);
    expect((await s.send("PUT", PATH, mel, put({ host: "artifactory.acme-corp.dev", format: "pypi", url: "https://artifactory.acme-corp.dev/simple", scopes: ["Acme_Core"], token: PYPI_TOKEN }))).status).toBe(200);
    const sent = s.pkgCalls().filter((call) => call.method === "PUT").map((call) => call.body as Record<string, unknown>);
    expect(sent[0]).toEqual({ requestId: RID, expectedRevision: 0, host: "nexus.acme-corp.dev", scopes: ["com.acme"], token: "tok-" + "y".repeat(30), format: "maven", url: "https://nexus.acme-corp.dev/repository/maven-releases", username: "svc-rovara" });
    expect(sent[1]).toMatchObject({ format: "pypi", scopes: ["Acme_Core"] });
    const answer = await s.send("PUT", PATH, mel, put({ host: "artifactory.acme-corp.dev", format: "pypi", url: "https://artifactory.acme-corp.dev/simple", scopes: ["Acme_Core"], token: PYPI_TOKEN, requestId: RID2 }));
    expect(PackageRegistryStatusSchema.parse(answer.body)).toMatchObject({ format: "pypi", scopes: ["acme-core"], url: "https://artifactory.acme-corp.dev/simple" });
    expect(answer.text).not.toContain(PYPI_TOKEN);
    expect(answer.text).not.toContain("svc-rovara");
  });

  it("refuses, without asking Code, a body whose pieces do not fit: format without an address or the reverse, a user name with no format, a groupId that is an npm scope, an npm scope that is a groupId, a bad user name, an unknown format, an extra field", async () => {
    const s = setUp();
    const mel = await s.as("mel-token");
    const noUrl: Record<string, unknown> = NEXUS_BODY();
    delete noUrl["url"];
    const noFormat: Record<string, unknown> = NEXUS_BODY();
    delete noFormat["format"];
    const bad: Array<Record<string, unknown>> = [noUrl, noFormat, put({ username: "svc" }), NEXUS_BODY({ scopes: ["@acme"] }), NEXUS_BODY({ scopes: ["com..acme"] }), put({ scopes: ["com.acme"] }), NEXUS_BODY({ username: "a b" }),
      NEXUS_BODY({ format: "npm" }), NEXUS_BODY({ format: "gradle" }), NEXUS_BODY({ extra: 1 }), NEXUS_BODY({ url: "x".repeat(600) }), NEXUS_BODY({ url: "https://nexus.acme-corp.dev/\n" })];
    for (const body of bad) {
      const answer = await s.send("PUT", PATH, mel, body);
      expect([answer.status, errorOf(answer)]).toEqual([400, { code: "CONFIG_INVALID", message: PACKAGE_TOKEN_WORDS.invalid }]);
    }
    expect(s.pkgCalls().filter((call) => call.method === "PUT")).toHaveLength(0);
  });

  it("a remove names the format of a registry the company runs; a format on its own is the only extra field a remove may carry", async () => {
    const s = setUp();
    const mel = await s.as("mel-token");
    expect((await s.send("DELETE", PATH, mel, del({ host: "nexus.acme-corp.dev", format: "maven" }))).status).toBe(200);
    expect(s.pkgCalls().find((call) => call.method === "DELETE")!.body).toEqual({ requestId: RID2, expectedRevision: 1, host: "nexus.acme-corp.dev", format: "maven" });
    for (const body of [del({ format: "npm" }), del({ format: "gradle" }), del({ url: "https://x.example.dev" })]) expect((await s.send("DELETE", PATH, mel, body)).status).toBe(400);
  });

  it("a status line keeps its format, address and needsAllow, and nothing else of Code's; a line whose scopes do not fit its format, or whose address is not text, is refused as unavailable", async () => {
    const line = { host: "nexus.acme-corp.dev", format: "maven", url: "https://nexus.acme-corp.dev/r", needsAllow: true, state: "set", revision: 2, scopes: ["com.acme"], setAt: "2026-12-12T09:00:00.000Z", setBy: ID("e"), token: "x", username: "svc" };
    expect(packageTokensAnswer({ registries: [line] })).toEqual({ registries: [{ host: line.host, format: "maven", url: line.url, needsAllow: true, state: "set", revision: 2, scopes: ["com.acme"], setAt: line.setAt, setBy: line.setBy }] });
    expect(packageTokensAnswer({ registries: [{ ...line, scopes: ["@acme"] }] })).toBeUndefined();
    expect(packageTokensAnswer({ registries: [{ ...line, format: "pypi", scopes: ["acme core"] }] })).toBeUndefined();
    expect(packageTokensAnswer({ registries: [{ ...line, url: 5 }] })).toBeUndefined();
    expect(packageTokensAnswer({ registries: [{ ...line, format: "gradle" }] })).toBeUndefined();
    // An older Code's npm line (no format) reads as before.
    expect(packageTokensAnswer({ registries: [{ host: HOST, state: "set", revision: 1, scopes: ["@acme"], setAt: line.setAt, setBy: line.setBy }] })).toMatchObject({ registries: [{ host: HOST, scopes: ["@acme"] }] });
  });

  it("a refusal that repeats a PyPI-style token or the token sent reads as the fixed unavailable words; Code's own words pass", () => {
    const error = (message: string) => new CodeError(400, { error: { code: "CONFIG_INVALID", message } });
    expect(packageTokensRefusal(error(`bad ${PYPI_TOKEN}`), "PUT", "tok-sent").body).toEqual({ error: { code: "RUNTIME_UNAVAILABLE", message: PACKAGE_TOKEN_WORDS.unavailable } });
    expect(packageTokensRefusal(error("rejected tok-sent"), "PUT", "tok-sent").body).toEqual({ error: { code: "RUNTIME_UNAVAILABLE", message: PACKAGE_TOKEN_WORDS.unavailable } });
    expect(packageTokensRefusal(error("That is a public registry."), "PUT", "tok-sent").body).toEqual({ error: { code: "CONFIG_INVALID", message: "That is a public registry." } });
  });
});
