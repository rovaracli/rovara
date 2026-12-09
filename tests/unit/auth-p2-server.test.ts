// Auth wave 2 (design 1209), Cloud's server half, on a pretend Rovara Code that keeps Code's rules: the link offer (S4, identity-link.ts), the person's sessions and sign-in alerts
// (account-security.ts) and who can join a company (join-requests.ts). The things that must never happen are pinned: a write without the session's CSRF token reaches Code (it does not);
// a link return with the wrong state is used (it is not); the code is shown to a page (it is not); a member sees or decides a join request (they do not); another person's session ref works
// (it does not); Code's own CSRF value is sent on every Code write, read fresh from Code's list, and never given to the browser.
import { createHash, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  CodeClient, IDENTITY_LINK_TTL_MS, IDENTITY_LINK_WORDS, JOIN_WORDS, LocalSessionStore, LocalWorkSessionStore, SECURITY_WORDS, createCloudHandler, identityLinkPendingKey,
  type CloudRequest, type PendingSignIn,
} from "../../packages/cloud-server/src/index.js";

const CODE = "https://code.example.test";
const ORIGIN = "https://cloud.example.test";
const REDIRECT = `${ORIGIN}/callback`;
const START = Date.parse("2026-12-09T12:00:00.000Z");
const COMPANY = "org_aaaaaaaaaaaaaaaaaaaa";
const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const id64 = (name: string) => createHash("sha256").update(name).digest("hex");
const s256 = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");
const forbidden = (message: string) => respond(403, { error: { code: "FORBIDDEN", message } });

interface Person { key: string; developerId: string; token: string; role?: "owner" | "admin" | "member" }
const person = (key: string, role?: Person["role"]): Person => ({ key, developerId: id64(key), token: `token-${key}`, ...(role === undefined ? {} : { role }) });
const NEWBIE = person("newbie"); // signed in with Slack, no company
const OWNER = person("owner", "owner");
const MEMBER = person("member", "member");
const OTHER = person("other", "member");
const PEOPLE = [NEWBIE, OWNER, MEMBER, OTHER];
const CODE_CSRF = (who: Person) => createHash("sha256").update(`code-csrf:${who.key}`).digest("hex");
const REF = (name: string) => createHash("sha256").update(name).digest("hex").slice(0, 32);
const ALERT = (name: string) => `sal_${createHash("sha256").update(name).digest("base64url")}`;

function world() {
  let clock = START;
  const calls: Array<{ method: string; path: string; token?: string; csrf?: string; body?: Record<string, unknown> }> = [];
  const overrides = new Map<string, () => Response | Promise<Response>>();
  const ended = new Set<string>();
  const links = new Map<string, { challenge: string; state: string; code: string; finished: boolean }>();
  const sessions = new Map<string, Array<{ ref: string; kind: string; method: string; current: boolean }>>();
  sessions.set(OWNER.developerId, [{ ref: REF("owner-a"), kind: "web", method: "slack", current: true }, { ref: REF("owner-b"), kind: "cli", method: "github", current: false }]);
  sessions.set(OTHER.developerId, [{ ref: REF("other-a"), kind: "web", method: "slack", current: true }]);
  const alerts = new Map<string, Array<{ id: string; kind: "added" | "removed"; method: string }>>();
  alerts.set(OWNER.developerId, [{ id: ALERT("a1"), kind: "added", method: "slack" }]);
  let policy = { policy: "request", policyIsDefault: true, discoverable: true, slackConnected: true };
  const waiting = [{ personId: id64("asker"), name: "Asker One", email: "asker@example.test", method: "Slack", signal: "In your Slack workspace", requestedAt: new Date(START).toISOString(), expiresAt: new Date(START + 14 * 86_400_000).toISOString() }];
  const decided: string[] = [];
  const roleOf = (who: Person) => who.role;

  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const token = headers.authorization?.replace(/^Bearer /u, "");
    const body = typeof init?.body === "string" ? JSON.parse(init.body) as Record<string, unknown> : undefined;
    const method = init?.method ?? "GET";
    calls.push({ method, path: url.pathname, ...(token === undefined ? {} : { token }), ...(headers["x-rovara-csrf"] === undefined ? {} : { csrf: headers["x-rovara-csrf"] }), ...(body === undefined ? {} : { body }) });
    if (url.pathname === "/v1/auth/token") return respond(400, { error: "invalid_grant" });
    if (url.pathname === "/v1/auth/revoke") return respond(200, {});
    const override = overrides.get(`${method} ${url.pathname}`);
    if (override !== undefined) return override();
    const who = PEOPLE.find((one) => one.token === token);
    if (who === undefined || ended.has(who.developerId)) return respond(401, { error: { code: "AUTH_REQUIRED" } });
    const p = url.pathname;
    if (p === "/v1/dev/access") {
      const role = roleOf(who);
      return respond(200, { developerId: who.developerId, displayName: who.key, administrator: false, projects: [], notices: [], ...(role === undefined ? {} : { companyId: COMPANY, companyRole: role, companyName: "Example Co" }) });
    }
    // ---- identity link (PR 2031)
    if (p === "/v1/dev/me/identity-link" && method === "GET") return respond(200, { state: "offered", offer: { signedInWith: "slack", existingMethods: ["github"] }, company: "Secret Co", email: "x@y.z" });
    if (p === "/v1/dev/me/identity-link/start" && method === "POST") {
      const id = `idl_${randomBytes(32).toString("base64url")}`;
      links.set(id, { challenge: String(body!.challenge), state: String(body!.state), code: `idc_${randomBytes(32).toString("base64url")}`, finished: false });
      return respond(200, { authorizeUrl: `https://github.com/login/oauth/authorize?state=${id}`, linkId: id, expiresInSeconds: 600 });
    }
    if (p === "/v1/dev/me/identity-link/finish" && method === "POST") {
      const link = links.get(String(body?.linkId));
      if (link === undefined || link.finished || link.code !== body?.linkCode || s256(String(body?.verifier)) !== link.challenge) return forbidden("That sign-in can't be connected to an account.");
      link.finished = true;
      ended.add(who.developerId);
      return respond(200, { method: "slack", signInAgain: true });
    }
    if (p === "/v1/dev/me/identity-link/decline" && method === "POST") return respond(200, {});
    // ---- sessions and alerts (PR 2029): every write needs Code's own CSRF value
    const csrfOk = () => headers["x-rovara-csrf"] === CODE_CSRF(who);
    if (p === "/v1/dev/me/sessions" && method === "GET") return respond(200, { sessions: (sessions.get(who.developerId) ?? []).map((row) => ({ ...row, createdAt: new Date(START).toISOString(), lastSeenAt: new Date(START).toISOString(), expiresAt: new Date(START + 86_400_000).toISOString(), device: "Chrome on macOS" })), csrf: CODE_CSRF(who) });
    if (p === "/v1/dev/me/sign-in-alerts" && method === "GET") return respond(200, { alerts: (alerts.get(who.developerId) ?? []).map((row) => ({ ...row, by: "self", at: new Date(START).toISOString(), expiresAt: new Date(START + 86_400_000).toISOString() })), csrf: CODE_CSRF(who) });
    if (p.startsWith("/v1/dev/me/sessions/") || p.startsWith("/v1/dev/me/sign-in-alerts/")) {
      if (!csrfOk()) return forbidden(SECURITY_WORDS.codeCsrf);
      const mine = sessions.get(who.developerId) ?? [];
      if (p === "/v1/dev/me/sessions/revoke-others") { sessions.set(who.developerId, mine.filter((row) => row.current)); return respond(200, { revoked: true }); }
      if (p === "/v1/dev/me/sessions/revoke-all") { sessions.set(who.developerId, []); ended.add(who.developerId); return respond(200, { revoked: true }); }
      const one = /^\/v1\/dev\/me\/sessions\/([a-f0-9]{32})$/u.exec(p);
      if (one !== null && method === "DELETE") {
        const row = mine.find((entry) => entry.ref === one[1]);
        if (row === undefined) return respond(404, { error: { code: "NOT_FOUND", message: SECURITY_WORDS.notFound } });
        sessions.set(who.developerId, mine.filter((entry) => entry !== row));
        if (row.current) ended.add(who.developerId);
        return respond(200, { revoked: true, current: row.current });
      }
      const alert = /^\/v1\/dev\/me\/sign-in-alerts\/(sal_[A-Za-z0-9_-]{43})\/(not-me|dismiss)$/u.exec(p);
      if (alert !== null && method === "POST") {
        const row = (alerts.get(who.developerId) ?? []).find((entry) => entry.id === alert[1]);
        if (row === undefined) return respond(404, { error: { code: "NOT_FOUND", message: SECURITY_WORDS.notFound } });
        if (alert[2] === "dismiss") {
          if (who.key === "other") return forbidden(SECURITY_WORDS.otherSignIn);
          alerts.set(who.developerId, (alerts.get(who.developerId) ?? []).filter((entry) => entry !== row));
          return respond(200, { dismissed: true });
        }
        ended.add(who.developerId);
        return respond(200, { removed: row.method, signedOut: true });
      }
    }
    // ---- joining (PR 2028)
    if (p === "/v1/dev/join/found" && method === "GET") return respond(200, { companies: [{ companyId: COMPANY, companyName: "Example Co", status: "can_request" }] });
    if (p === "/v1/dev/join" && method === "POST") {
      if (body?.companyId === "org_zzzzzzzzzzzzzzzzzzzz") return respond(200, { outcome: "joined", companyId: COMPANY, companyName: "Example Co", role: "member" });
      return respond(200, { outcome: "requested", request: { companyId: COMPANY, companyName: "Example Co", status: "pending", requestedAt: new Date(START).toISOString(), expiresAt: new Date(START + 14 * 86_400_000).toISOString(), adminCount: 2 } });
    }
    if (p === "/v1/dev/join/requests" && method === "GET") return respond(200, { requests: [{ companyId: COMPANY, companyName: "Example Co", status: "pending", requestedAt: new Date(START).toISOString(), expiresAt: new Date(START + 14 * 86_400_000).toISOString(), adminCount: 2 }] });
    if (p === `/v1/dev/join/requests/${COMPANY}` && method === "DELETE") return respond(200, { cancelled: true });
    if (p === "/v1/dev/company/join" && method === "GET") return respond(200, { ...policy, pendingCount: waiting.length, requests: waiting });
    if (p === "/v1/dev/company/join/policy" && method === "PUT") { policy = { ...policy, policyIsDefault: false, ...(body as object) }; return respond(200, { ...policy, pendingCount: waiting.length, requests: waiting }); }
    const decide = /^\/v1\/dev\/company\/join\/requests\/([a-f0-9]{64})\/(approve|decline)$/u.exec(p);
    if (decide !== null && method === "POST") { decided.push(`${decide[2]!} ${decide[1]!}`); return respond(200, { decided: decide[2] === "approve" ? "approved" : "declined" }); }
    // ---- the members list (Cloud tolerates the way a person joined)
    if (p === "/v1/dev/company/members" && method === "GET") return respond(200, { more: false, members: [
      { companyId: COMPANY, personId: OWNER.developerId, name: "owner", role: "owner", joinedAt: new Date(START).toISOString(), joinedVia: "create" },
      { companyId: COMPANY, personId: MEMBER.developerId, name: "member", role: "member", joinedAt: new Date(START).toISOString(), joinedVia: "request" },
      { companyId: COMPANY, personId: OTHER.developerId, name: "other", role: "member", joinedAt: new Date(START).toISOString(), joinedVia: "auto_join" },
    ] });
    return respond(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  }) as typeof fetch;
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: REDIRECT, scopes: "", fetch: fetchImpl });
  const store = new LocalSessionStore(undefined, { now: () => clock, environment: {} });
  const pendingWrites: Array<[string, PendingSignIn]> = [];
  const put = store.putPending.bind(store);
  store.putPending = async (key, value) => { pendingWrites.push([key, structuredClone(value)]); await put(key, value); };
  const logs: Array<Record<string, unknown>> = [];
  const handler = createCloudHandler({
    client, store, org: { orgId: "rovara", name: "Rovara", plan: "cloud" }, callbackPath: "/callback", secureCookies: true, work: new LocalWorkSessionStore(), origin: ORIGIN,
    now: () => new Date(clock), log: (event) => { logs.push(event); },
  });
  const raw = async (method: string, target: string, headers: Record<string, string> = {}, body?: string) => {
    const url = new URL(target, ORIGIN);
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers, ...(body === undefined ? {} : { body }) };
    return (await handler(request))!;
  };
  const signIn = async (who: Person) => {
    const cookie = randomBytes(32).toString("base64url");
    const role = roleOf(who);
    await store.create(cookie, { accessToken: who.token, access: { developerId: who.developerId, displayName: who.key, administrator: false, projects: [], notices: [], ...(role === undefined ? {} : { companyId: COMPANY, companyRole: role, companyName: "Example Co" }) }, csrf: `csrf-${who.key}`, signedInAt: new Date(clock).toISOString() });
    return { person: who, cookie };
  };
  type Who = Awaited<ReturnType<typeof signIn>>;
  const api = async (who: Who, method: string, path: string, body?: unknown, extra: Record<string, string> = {}) => {
    const answer = await raw(method, `/v1/web${path}`, { cookie: `rovara_cloud_session=${who.cookie}`, "x-rovara-csrf": `csrf-${who.person.key}`, "content-type": "application/json", ...extra }, body === undefined ? undefined : JSON.stringify(body));
    return { status: answer.status, body: JSON.parse(answer.body || "{}") as Record<string, unknown> & { error?: { code: string; message: string } }, headers: answer.headers, text: answer.body };
  };
  /** The same request with no CSRF header, and one with another session's value. */
  const noCsrf = async (who: Who, method: string, path: string, body?: unknown) => (await raw(method, `/v1/web${path}`, { cookie: `rovara_cloud_session=${who.cookie}`, "content-type": "application/json" }, body === undefined ? undefined : JSON.stringify(body))).status;
  const wrongCsrf = async (who: Who, method: string, path: string, body?: unknown) => (await raw(method, `/v1/web${path}`, { cookie: `rovara_cloud_session=${who.cookie}`, "x-rovara-csrf": "csrf-someone-else", "content-type": "application/json" }, body === undefined ? undefined : JSON.stringify(body))).status;
  const codeCalls = (path: string) => calls.filter((call) => call.path === path);
  const callback = async (query: string, sessionCookie?: string) => {
    const answer = await raw("GET", `/callback?${query}`, sessionCookie === undefined ? {} : { cookie: `rovara_cloud_session=${sessionCookie}` });
    return { status: answer.status, location: answer.headers.location, setCookie: answer.headers["set-cookie"], headers: answer.headers, body: answer.body };
  };
  const FINISH = "/v1/dev/me/identity-link/finish";
  const startLink = async (who: Who, method = "github") => {
    const answer = await api(who, "POST", "/me/identity-link/start", { method });
    expect(answer.status, JSON.stringify(answer.body)).toBe(200);
    const sent = codeCalls("/v1/dev/me/identity-link/start").at(-1)!.body!;
    const linkId = new URL(String(answer.body.authorizeUrl)).searchParams.get("state")!;
    return { answer, state: String(sent.state), linkId, code: links.get(linkId)!.code };
  };
  const good = (s: { state: string; linkId: string; code: string }) => `state=${s.state}&link_id=${s.linkId}&link_code=${s.code}`;
  return { raw, api, noCsrf, wrongCsrf, signIn, calls, codeCalls, logs, pendingWrites, overrides, store, ended, callback, startLink, good, FINISH, decided, advance: (ms: number) => { clock += ms; }, sessions, alerts };
}

const expired = (cookie: string | undefined) => expect(cookie).toMatch(/^rovara_cloud_session=; .*Max-Age=0/u);

describe("S4 link offer: status, start, decline", () => {
  it("reads Code's status as the person and shows method names only (never a company, a person or an email)", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    const answer = await w.api(newbie, "GET", "/me/identity-link");
    expect(answer).toMatchObject({ status: 200, body: { state: "offered", offer: { signedInWith: "slack", existingMethods: ["github"] } } });
    expect(Object.keys(answer.body).sort()).toEqual(["offer", "state"]);
    expect(answer.text).not.toMatch(/Secret Co|x@y\.z/u);
    expect(w.codeCalls("/v1/dev/me/identity-link")[0]).toMatchObject({ method: "GET", token: NEWBIE.token });
  });

  it("is not available on a Code without the routes, and refuses an answer that does not read", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    w.overrides.set("GET /v1/dev/me/identity-link", () => respond(404, { error: { code: "NOT_FOUND", message: "route not found" } }));
    expect(await w.api(newbie, "GET", "/me/identity-link")).toMatchObject({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: IDENTITY_LINK_WORDS.notOnCode } } });
    w.overrides.set("GET /v1/dev/me/identity-link", () => respond(403, { error: { code: "FORBIDDEN", message: "secret detail" } }));
    expect(await w.api(newbie, "GET", "/me/identity-link")).toMatchObject({ status: 403, body: { error: { message: IDENTITY_LINK_WORDS.refused } } });
    w.overrides.set("GET /v1/dev/me/identity-link", () => respond(200, { state: "<b>", offer: {} }));
    expect((await w.api(newbie, "GET", "/me/identity-link")).status).toBe(503);
  });

  it("starts with a PKCE challenge, Cloud's registered redirect and a state of its own, keeps the proof under a hash of this sign-in's cookie, and answers only the provider's address", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    const { answer, state, linkId } = await w.startLink(newbie, "github");
    const call = w.codeCalls("/v1/dev/me/identity-link/start")[0]!;
    expect(call).toMatchObject({ method: "POST", token: NEWBIE.token });
    expect(Object.keys(call.body!).sort()).toEqual(["challenge", "method", "returnTo", "state"]);
    expect(call.body).toMatchObject({ method: "github", returnTo: REDIRECT });
    expect(state).toMatch(/^il_[A-Za-z0-9_-]{32}$/u);
    expect(Object.keys(answer.body)).toEqual(["authorizeUrl"]);
    const [key, pending] = w.pendingWrites[0]!;
    expect(key).toBe(identityLinkPendingKey(newbie.cookie));
    expect(key).not.toContain(newbie.cookie);
    expect(s256(pending.verifier)).toBe(call.body!.challenge);
    expect(pending.identityLink).toEqual({ method: "github", developerId: NEWBIE.developerId, stateHash: createHash("sha256").update(state).digest("hex"), linkId });
    expect(answer.text).not.toContain(pending.verifier);
    expect(answer.text).not.toContain(state);
    expect(linkId).toMatch(/^idl_/u);
  });

  it("takes exactly one linkable method, and a provider address that is not https on the method's own host is refused, keeping nothing", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    for (const body of [{}, { method: "email" }, { method: "oidc" }, { method: "github", returnTo: "https://evil.example" }, [], "github", null]) {
      expect(await w.api(newbie, "POST", "/me/identity-link/start", body), JSON.stringify(body)).toMatchObject({ status: 400, body: { error: { code: "CONFIG_INVALID" } } });
    }
    expect(w.codeCalls("/v1/dev/me/identity-link/start")).toEqual([]);
    for (const authorizeUrl of ["https://evil.example/x", "https://github.com.evil.example/x", "http://github.com/x", "https://slack.com/x", "javascript:alert(1)"]) {
      w.overrides.set("POST /v1/dev/me/identity-link/start", () => respond(200, { authorizeUrl, linkId: `idl_${"a".repeat(43)}` }));
      expect((await w.api(newbie, "POST", "/me/identity-link/start", { method: "github" })).status, authorizeUrl).toBe(503);
    }
    w.overrides.set("POST /v1/dev/me/identity-link/start", () => respond(200, { authorizeUrl: "https://github.com/x", linkId: "idl_short" }));
    expect((await w.api(newbie, "POST", "/me/identity-link/start", { method: "github" })).status).toBe(503);
    expect(w.pendingWrites).toEqual([]);
  });

  it("needs the session's CSRF token on start and decline, and Code is never asked without it", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    for (const [path, body] of [["/me/identity-link/start", { method: "github" }], ["/me/identity-link/decline", {}]] as const) {
      expect(await w.noCsrf(newbie, "POST", path, body), path).toBe(403);
      expect(await w.wrongCsrf(newbie, "POST", path, body), path).toBe(403);
    }
    expect((await w.raw("POST", "/v1/web/me/identity-link/start", {}, "{}")).status).toBe(401);
    expect(w.codeCalls("/v1/dev/me/identity-link/start")).toEqual([]);
    expect(w.codeCalls("/v1/dev/me/identity-link/decline")).toEqual([]);
  });

  it("declines as the person, takes the browser's started proof with it, and takes no body", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    await w.startLink(newbie);
    expect((await w.api(newbie, "POST", "/me/identity-link/decline", { why: "x" })).status).toBe(400);
    expect(w.codeCalls("/v1/dev/me/identity-link/decline")).toEqual([]);
    expect((await w.api(newbie, "POST", "/me/identity-link/decline", {})).status).toBe(200);
    expect(w.codeCalls("/v1/dev/me/identity-link/decline")[0]).toMatchObject({ method: "POST", token: NEWBIE.token, body: {} });
    expect(await w.store.takePending(identityLinkPendingKey(newbie.cookie))).toBeUndefined();
  });
});

describe("S4 link offer: the return (the registered callback with link_* words)", () => {
  it("with the stored state, finishes once with the stored verifier, ends this company-less sign-in, and lands on a clean address that carries no code", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    const s = await w.startLink(newbie);
    const verifier = w.pendingWrites[0]![1].verifier;
    const back = await w.callback(w.good(s), newbie.cookie);
    expect(back).toMatchObject({ status: 302, location: "/app/link-account?linked=slack" });
    expired(back.setCookie);
    expect(back.location).not.toMatch(/link_code|link_id|state|idc_|idl_/u);
    expect(back.headers["referrer-policy"]).toBe("no-referrer");
    expect(back.headers["cache-control"]).toBe("no-store");
    expect(w.codeCalls(w.FINISH)).toEqual([{ method: "POST", path: w.FINISH, token: NEWBIE.token, body: { linkId: s.linkId, linkCode: s.code, verifier } }]);
    expect(await w.store.get(newbie.cookie)).toBeUndefined();
    // The same return again does nothing.
    expect((await w.callback(w.good(s), newbie.cookie)).location).toBe("/app/link-account?link=failed");
    expect(w.codeCalls(w.FINISH)).toHaveLength(1);
  });

  it("does not use the code for a wrong, missing, repeated or malformed state, and the proof is spent either way", async () => {
    const cases = [
      (s: { linkId: string; code: string }) => `state=il_${"A".repeat(32)}&link_id=${s.linkId}&link_code=${s.code}`,
      (s: { linkId: string; code: string }) => `link_id=${s.linkId}&link_code=${s.code}`,
      (s: { state: string; linkId: string; code: string }) => `state=${s.state}&state=${s.state}&link_id=${s.linkId}&link_code=${s.code}`,
      (s: { linkId: string; code: string }) => `state=il_short&link_id=${s.linkId}&link_code=${s.code}`,
    ];
    for (const [index, bad] of cases.entries()) {
      const w = world();
      const newbie = await w.signIn(NEWBIE);
      const s = await w.startLink(newbie);
      const back = await w.callback(bad(s), newbie.cookie);
      expect(back.location).toMatch(/^\/app\/(link-account|account)\?link=failed$/u);
      expect(w.codeCalls(w.FINISH)).toEqual([]);
      // A return with no state at all is not this offer's return (nobody can spend the proof with it); every other bad state spends it.
      if (index === 1) continue;
      expect((await w.callback(w.good(s), newbie.cookie)).location).toBe("/app/link-account?link=failed");
      expect(w.codeCalls(w.FINISH)).toEqual([]);
    }
  });

  it("does not use the code from a browser whose sign-in did not start the proof (another person, another sign-in of the same person, none)", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    const elsewhere = await w.signIn(NEWBIE);
    const member = await w.signIn(MEMBER);
    const s = await w.startLink(newbie);
    for (const cookie of [member.cookie, elsewhere.cookie, undefined, "x".repeat(43)]) expect((await w.callback(w.good(s), cookie)).location).toBe("/app/link-account?link=failed");
    expect(w.codeCalls(w.FINISH)).toEqual([]);
    expect((await w.callback(w.good(s), newbie.cookie)).location).toBe("/app/link-account?linked=slack");
  });

  it("does not use the code when the sign-in under the cookie is not the person who started, or the proof is older than ten minutes", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    const s = await w.startLink(newbie);
    await w.store.delete(newbie.cookie);
    await w.store.create(newbie.cookie, { accessToken: MEMBER.token, access: { developerId: MEMBER.developerId, displayName: "m", administrator: false, projects: [], notices: [] }, csrf: "c", signedInAt: new Date(START).toISOString() });
    expect((await w.callback(w.good(s), newbie.cookie)).location).toBe("/app/link-account?link=failed");
    const w2 = world();
    const late = await w2.signIn(NEWBIE);
    const t = await w2.startLink(late);
    w2.advance(IDENTITY_LINK_TTL_MS + 1000);
    expect((await w2.callback(w2.good(t), late.cookie)).location).toBe("/app/link-account?link=failed");
    expect(w.codeCalls(w.FINISH).concat(w2.codeCalls(w2.FINISH))).toEqual([]);
  });

  it("never finishes on a link_error and lands on one fixed word; an error beside a code is not believed", async () => {
    for (const [error, word] of [["cancelled", "cancelled"], ["refused", "refused"], ["failed", "failed"], ["<script>", "failed"]] as const) {
      const w = world();
      const newbie = await w.signIn(NEWBIE);
      const s = await w.startLink(newbie);
      expect((await w.callback(`state=${s.state}&link_error=${encodeURIComponent(error)}`, newbie.cookie)).location, error).toBe(`/app/link-account?link=${word}`);
      expect(w.codeCalls(w.FINISH)).toEqual([]);
    }
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    const s = await w.startLink(newbie);
    expect((await w.callback(`${w.good(s)}&link_error=cancelled`, newbie.cookie)).location).toBe("/app/link-account?link=failed");
    expect(w.codeCalls(w.FINISH)).toEqual([]);
  });

  it("does not use another link's id, a malformed id or code, or a missing code", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    for (const make of [(s: { state: string; code: string }) => `state=${s.state}&link_id=idl_${"b".repeat(43)}&link_code=${s.code}`, (s: { state: string; linkId: string }) => `state=${s.state}&link_id=${s.linkId}&link_code=nope`,
      (s: { state: string; linkId: string }) => `state=${s.state}&link_id=${s.linkId}`, (s: { state: string; code: string }) => `state=${s.state}&link_code=${s.code}`]) {
      const s = await w.startLink(newbie);
      expect((await w.callback(make(s), newbie.cookie)).location).toBe("/app/link-account?link=failed");
    }
    expect(w.codeCalls(w.FINISH)).toEqual([]);
  });

  it("says Code's refusal of the finish in fixed words, and a finish whose answer is lost is a page that carries no code and ends this sign-in", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    for (const [response, word] of [[forbidden("anything secret"), "refused"], [respond(503, {}), "failed"], [respond(200, { method: "slack" }), "failed"]] as const) {
      const s = await w.startLink(newbie);
      w.overrides.set(`POST ${w.FINISH}`, () => response.clone());
      const back = await w.callback(w.good(s), newbie.cookie);
      expect(back.location, word).toBe(`/app/link-account?link=${word}`);
      expect(back.body).toBe("");
    }
    const s = await w.startLink(newbie);
    w.overrides.set(`POST ${w.FINISH}`, () => new Response("", { status: 200 }));
    const lost = await w.callback(w.good(s), newbie.cookie);
    expect(lost).toMatchObject({ status: 302, location: "/app/link-account?link=unknown" });
    expired(lost.setCookie);
  });

  it("is never read as an ordinary sign-in, and a connected sign-in's own return is not taken for it", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    const s = await w.startLink(newbie);
    // A return whose state is not ours is the connected sign-ins' business: it never reaches Code's identity-link finish.
    expect((await w.callback(`state=${"B".repeat(32)}&link_id=lnk_${"c".repeat(43)}&link_code=lnc_${"d".repeat(43)}`, newbie.cookie)).status).toBe(302);
    expect(w.codeCalls(w.FINISH)).toEqual([]);
    expect(await w.store.takePending(identityLinkPendingKey(newbie.cookie))).toBeDefined();
    void s;
  });
});

describe("Account, Security: sessions", () => {
  it("lists the person's sessions as the person and never gives the browser Code's CSRF value", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const answer = await w.api(owner, "GET", "/me/sessions");
    expect(answer.status).toBe(200);
    expect((answer.body.sessions as Array<{ current: boolean; ref: string }>).map((row) => row.current)).toEqual([true, false]);
    expect(Object.keys(answer.body)).toEqual(["sessions"]);
    expect(answer.text).not.toContain(CODE_CSRF(OWNER));
    expect(w.codeCalls("/v1/dev/me/sessions")[0]).toMatchObject({ method: "GET", token: OWNER.token });
  });

  it("refuses an answer that does not read (a ref that is not a handle, a missing CSRF value)", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    w.overrides.set("GET /v1/dev/me/sessions", () => respond(200, { sessions: [{ ref: "../x", kind: "web", method: "slack", createdAt: "2026-12-09T00:00:00Z", lastSeenAt: "2026-12-09T00:00:00Z", expiresAt: "2026-12-09T00:00:00Z", current: true }], csrf: CODE_CSRF(OWNER) }));
    expect((await w.api(owner, "GET", "/me/sessions")).status).toBe(503);
    w.overrides.set("GET /v1/dev/me/sessions", () => respond(200, { sessions: [] }));
    expect((await w.api(owner, "GET", "/me/sessions")).status).toBe(503);
  });

  it("every write needs the session's own CSRF token, and Code is never asked without it", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const writes: Array<[string, string, unknown]> = [
      ["DELETE", `/me/sessions/${REF("owner-b")}`, undefined], ["POST", "/me/sessions/revoke-others", {}], ["POST", "/me/sessions/revoke-all", {}],
      ["POST", `/me/sign-in-alerts/${ALERT("a1")}/not-me`, {}], ["POST", `/me/sign-in-alerts/${ALERT("a1")}/dismiss`, {}],
    ];
    for (const [method, path, body] of writes) {
      expect(await w.noCsrf(owner, method, path, body), `${method} ${path}`).toBe(403);
      expect(await w.wrongCsrf(owner, method, path, body), `${method} ${path}`).toBe(403);
      expect((await w.raw(method, `/v1/web${path}`, {}, body === undefined ? undefined : JSON.stringify(body))).status).toBe(401);
    }
    expect(w.calls.filter((call) => call.method !== "GET" || call.path.startsWith("/v1/dev/me/s"))).toEqual([]);
    expect(w.sessions.get(OWNER.developerId)).toHaveLength(2);
  });

  it("sends Code's own CSRF value, read fresh from Code's list as the person, on every Code write", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    expect((await w.api(owner, "POST", "/me/sessions/revoke-others", {})).body).toEqual({ revoked: true });
    const read = w.calls.findIndex((call) => call.path === "/v1/dev/me/sessions" && call.method === "GET");
    const write = w.calls.findIndex((call) => call.path === "/v1/dev/me/sessions/revoke-others");
    expect(read).toBeGreaterThanOrEqual(0);
    expect(write).toBeGreaterThan(read);
    expect(w.calls[write]).toMatchObject({ method: "POST", token: OWNER.token, csrf: CODE_CSRF(OWNER), body: {} });
    expect(w.sessions.get(OWNER.developerId)).toHaveLength(1);
    // The browser's own token is never what Code gets.
    expect(w.calls.some((call) => call.csrf === "csrf-owner")).toBe(false);
    // Alerts read their own list for it.
    expect((await w.api(owner, "POST", `/me/sign-in-alerts/${ALERT("a1")}/dismiss`, {})).body).toEqual({ dismissed: true });
    expect(w.calls.at(-1)).toMatchObject({ path: `/v1/dev/me/sign-in-alerts/${ALERT("a1")}/dismiss`, csrf: CODE_CSRF(OWNER) });
    expect(w.calls.at(-2)).toMatchObject({ path: "/v1/dev/me/sign-in-alerts", method: "GET" });
  });

  it("ends one other session without touching this sign-in; ending this very session ends the cookie too", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const other = await w.api(owner, "DELETE", `/me/sessions/${REF("owner-b")}`);
    expect(other).toMatchObject({ status: 200, body: { revoked: true, current: false } });
    expect(other.headers["set-cookie"]).toBeUndefined();
    expect(await w.store.get(owner.cookie)).toBeDefined();
    const mine = await w.api(owner, "DELETE", `/me/sessions/${REF("owner-a")}`);
    expect(mine).toMatchObject({ status: 200, body: { revoked: true, current: true } });
    expired(mine.headers["set-cookie"]);
    expect(await w.store.get(owner.cookie)).toBeUndefined();
  });

  it("refuses another person's session ref with the same not-found as one that never existed, and a handle that is not one without asking Code", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const theirs = await w.api(owner, "DELETE", `/me/sessions/${REF("other-a")}`);
    const never = await w.api(owner, "DELETE", `/me/sessions/${REF("nobody")}`);
    expect(theirs).toMatchObject({ status: 404, body: { error: { code: "NOT_FOUND", message: SECURITY_WORDS.notFound } } });
    expect(never.body).toEqual(theirs.body);
    expect(w.sessions.get(OTHER.developerId)).toHaveLength(1);
    const before = w.calls.length;
    for (const ref of ["revoke-all", "ABC", "a".repeat(31), "a".repeat(33), "x".repeat(32)]) {
      expect(await w.api(owner, "DELETE", `/me/sessions/${ref}`), ref).toMatchObject({ status: 404, body: { error: { message: SECURITY_WORDS.notFound } } });
    }
    expect(w.calls.length).toBe(before);
  });

  it("ends every other session and keeps this one; sign out everywhere ends this one too", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const others = await w.api(owner, "POST", "/me/sessions/revoke-others", {});
    expect(others.headers["set-cookie"]).toBeUndefined();
    expect(await w.store.get(owner.cookie)).toBeDefined();
    const all = await w.api(owner, "POST", "/me/sessions/revoke-all", {});
    expect(all).toMatchObject({ status: 200, body: { revoked: true } });
    expired(all.headers["set-cookie"]);
    expect(await w.store.get(owner.cookie)).toBeUndefined();
  });

  it("takes no body on a write", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    for (const path of ["/me/sessions/revoke-others", "/me/sessions/revoke-all"]) expect((await w.api(owner, "POST", path, { ref: REF("other-a") })).status).toBe(400);
    expect(w.calls.filter((call) => call.method !== "GET")).toEqual([]);
  });

  it("when Code refuses its own CSRF value nothing changed, and the words ask for a reload", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    w.overrides.set("POST /v1/dev/me/sessions/revoke-all", () => forbidden(SECURITY_WORDS.codeCsrf));
    expect(await w.api(owner, "POST", "/me/sessions/revoke-all", {})).toMatchObject({ status: 403, body: { error: { code: "CSRF_INVALID", message: SECURITY_WORDS.codeCsrf } } });
    expect(await w.store.get(owner.cookie)).toBeDefined();
  });

  it("is not available on a Code without the routes", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    w.overrides.set("GET /v1/dev/me/sessions", () => respond(404, { error: { code: "NOT_FOUND", message: "route not found" } }));
    expect(await w.api(owner, "GET", "/me/sessions")).toMatchObject({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: SECURITY_WORDS.notOnCode } } });
  });
});

describe("Account, Security: sign-in alerts", () => {
  it("lists the open alerts and never gives the browser Code's CSRF value", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const answer = await w.api(owner, "GET", "/me/sign-in-alerts");
    expect(answer.body.alerts).toEqual([{ id: ALERT("a1"), kind: "added", method: "slack", by: "self", at: new Date(START).toISOString(), expiresAt: new Date(START + 86_400_000).toISOString() }]);
    expect(answer.text).not.toContain(CODE_CSRF(OWNER));
  });

  it("'This wasn't me' removes the method, signs out everywhere and ends this sign-in", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const answer = await w.api(owner, "POST", `/me/sign-in-alerts/${ALERT("a1")}/not-me`, {});
    expect(answer).toMatchObject({ status: 200, body: { signedOut: true, removed: "slack" } });
    expired(answer.headers["set-cookie"]);
    expect(await w.store.get(owner.cookie)).toBeUndefined();
  });

  it("'That was me' from a sign-in that uses the new method is refused in Code's fixed words, and the alert stays", async () => {
    const w = world();
    const other = await w.signIn(OTHER);
    w.alerts.set(OTHER.developerId, [{ id: ALERT("a2"), kind: "added", method: "slack" }]);
    const answer = await w.api(other, "POST", `/me/sign-in-alerts/${ALERT("a2")}/dismiss`, {});
    expect(answer).toMatchObject({ status: 403, body: { error: { code: "FORBIDDEN", message: SECURITY_WORDS.otherSignIn } } });
    expect(answer.headers["set-cookie"]).toBeUndefined();
    expect((await w.api(other, "GET", "/me/sign-in-alerts")).body.alerts).toHaveLength(1);
    expect(await w.store.get(other.cookie)).toBeDefined();
  });

  it("an alert that is not this person's, or an id that is not one, is the same not-found (and a bad id never reaches Code)", async () => {
    const w = world();
    const member = await w.signIn(MEMBER);
    const theirs = await w.api(member, "POST", `/me/sign-in-alerts/${ALERT("a1")}/dismiss`, {});
    expect(theirs).toMatchObject({ status: 404, body: { error: { code: "NOT_FOUND", message: SECURITY_WORDS.notFound } } });
    const before = w.calls.length;
    for (const id of ["x", "sal_short", `sal_${"a".repeat(44)}`]) expect((await w.api(member, "POST", `/me/sign-in-alerts/${id}/not-me`, {})).status, id).toBe(404);
    expect(w.calls.length).toBe(before);
    expect(w.alerts.get(OWNER.developerId)).toHaveLength(1);
  });
});

describe("S14 People: joining (admin) and S3/S7 (a person with no company)", () => {
  it("an owner reads the policy and the waiting requests; a member is refused before Code is asked (they never see the approve list)", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const view = await w.api(owner, "GET", "/company/join");
    expect(view).toMatchObject({ status: 200, body: { policy: "request", policyIsDefault: true, discoverable: true, slackConnected: true, pendingCount: 1 } });
    expect((view.body.requests as Array<{ name: string }>)[0]!.name).toBe("Asker One");
    for (const who of [MEMBER, OTHER, NEWBIE]) {
      const asked = w.calls.length;
      const answer = await w.api(await w.signIn(who), "GET", "/company/join");
      expect(answer.status, who.key).toBe(403);
      expect(answer.text).not.toContain("Asker One");
      expect(w.calls.slice(asked).some((call) => call.path === "/v1/dev/company/join")).toBe(false);
    }
  });

  it("a member cannot save the policy, approve or decline, and none of it reaches Code", async () => {
    const w = world();
    const member = await w.signIn(MEMBER);
    const asker = id64("asker");
    expect((await w.api(member, "PUT", "/company/join/policy", { policy: "auto_join" })).status).toBe(403);
    expect((await w.api(member, "POST", `/company/join/requests/${asker}/approve`, {})).status).toBe(403);
    expect((await w.api(member, "POST", `/company/join/requests/${asker}/decline`, {})).status).toBe(403);
    expect(w.calls.filter((call) => call.path.startsWith("/v1/dev/company/join"))).toEqual([]);
    expect(w.decided).toEqual([]);
  });

  it("an owner saves the policy with a strict body (no role, nothing unknown) and approves or declines with no body", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    for (const body of [{}, { role: "admin" }, { policy: "everyone" }, { policy: "request", role: "admin" }, { discoverable: "yes" }, [], null]) {
      expect((await w.api(owner, "PUT", "/company/join/policy", body)).status, JSON.stringify(body)).toBe(400);
    }
    expect(w.codeCalls("/v1/dev/company/join/policy")).toEqual([]);
    const saved = await w.api(owner, "PUT", "/company/join/policy", { policy: "auto_join", discoverable: false });
    expect(saved).toMatchObject({ status: 200, body: { policy: "auto_join", policyIsDefault: false, discoverable: false } });
    expect(w.codeCalls("/v1/dev/company/join/policy")[0]).toMatchObject({ method: "PUT", body: { policy: "auto_join", discoverable: false } });
    const asker = id64("asker");
    expect(await w.api(owner, "POST", `/company/join/requests/${asker}/approve`, {})).toMatchObject({ status: 200, body: { decided: "approved" } });
    expect(await w.api(owner, "POST", `/company/join/requests/${asker}/decline`, {})).toMatchObject({ status: 200, body: { decided: "declined" } });
    expect(w.decided).toEqual([`approve ${asker}`, `decline ${asker}`]);
    expect((await w.api(owner, "POST", `/company/join/requests/${asker}/approve`, { role: "admin" })).status).toBe(400);
    expect((await w.api(owner, "POST", "/company/join/requests/not-a-person/approve", {})).status).toBe(404);
  });

  it("every write needs the session's CSRF token, and Code is never asked without it", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const newbie = await w.signIn(NEWBIE);
    const asker = id64("asker");
    const writes: Array<[typeof owner, string, string, unknown]> = [
      [owner, "PUT", "/company/join/policy", { policy: "invite_only" }], [owner, "POST", `/company/join/requests/${asker}/approve`, {}], [owner, "POST", `/company/join/requests/${asker}/decline`, {}],
      [newbie, "POST", "/join", { companyId: COMPANY }], [newbie, "DELETE", `/join/requests/${COMPANY}`, undefined], [newbie, "POST", "/join/sign-in-again", {}],
    ];
    for (const [who, method, path, body] of writes) {
      expect(await w.noCsrf(who, method, path, body), `${method} ${path}`).toBe(403);
      expect(await w.wrongCsrf(who, method, path, body), `${method} ${path}`).toBe(403);
    }
    expect(w.calls.filter((call) => call.method !== "GET")).toEqual([]);
    expect(w.decided).toEqual([]);
  });

  it("'found for you', asking, own requests and cancel pass through as the person; a company id that is not one is refused first", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    expect((await w.api(newbie, "GET", "/join/found")).body).toEqual({ companies: [{ companyId: COMPANY, companyName: "Example Co", status: "can_request" }] });
    const asked = await w.api(newbie, "POST", "/join", { companyId: COMPANY });
    expect(asked).toMatchObject({ status: 200, body: { outcome: "requested", request: { companyId: COMPANY, status: "pending", adminCount: 2 } } });
    expect(asked.headers["set-cookie"]).toBeUndefined();
    expect(w.codeCalls("/v1/dev/join")[0]).toMatchObject({ method: "POST", token: NEWBIE.token, body: { companyId: COMPANY } });
    expect((await w.api(newbie, "GET", "/join/requests")).body.requests).toHaveLength(1);
    expect(await w.api(newbie, "DELETE", `/join/requests/${COMPANY}`)).toMatchObject({ status: 200, body: { cancelled: true } });
    const before = w.calls.length;
    for (const body of [{}, { companyId: "x" }, { companyId: COMPANY, role: "admin" }, { companyId: COMPANY, personId: id64("x") }, [], null]) expect((await w.api(newbie, "POST", "/join", body)).status, JSON.stringify(body)).toBe(400);
    expect((await w.api(newbie, "DELETE", "/join/requests/nope")).status).toBe(404);
    expect(w.calls.length).toBe(before);
  });

  it("a join that took effect at once (auto-join) ends this sign-in, so the person signs in again into the company", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    const joined = await w.api(newbie, "POST", "/join", { companyId: "org_zzzzzzzzzzzzzzzzzzzz" });
    expect(joined).toMatchObject({ status: 200, body: { outcome: "joined", companyId: COMPANY, companyName: "Example Co", role: "member" } });
    expired(joined.headers["set-cookie"]);
    expect(await w.store.get(newbie.cookie)).toBeUndefined();
    expect(w.codeCalls("/v1/auth/revoke")).toHaveLength(1);
  });

  it("'sign in again' after an approval ends a company-less sign-in, and is refused for a person who is in a company", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    const ended = await w.api(newbie, "POST", "/join/sign-in-again", {});
    expect(ended).toMatchObject({ status: 200, body: { ended: true } });
    expired(ended.headers["set-cookie"]);
    expect(await w.store.get(newbie.cookie)).toBeUndefined();
    const member = await w.signIn(MEMBER);
    expect((await w.api(member, "POST", "/join/sign-in-again", {})).status).toBe(403);
    expect(await w.store.get(member.cookie)).toBeDefined();
  });

  it("says Code's refusals in its own fixed sentences only; anything else is words chosen here", async () => {
    const w = world();
    const newbie = await w.signIn(NEWBIE);
    const cases: Array<[Response, number, string, string]> = [
      [respond(429, { error: { code: "TOO_MANY_REQUESTS", message: JOIN_WORDS.tooManyOpen } }), 429, "TOO_MANY_REQUESTS", JOIN_WORDS.tooManyOpen],
      [respond(429, { error: { code: "TOO_MANY_REQUESTS", message: "secret internals" } }), 429, "TOO_MANY_REQUESTS", JOIN_WORDS.tooFast],
      [respond(409, { error: { code: "ALREADY_IN_ORG", message: JOIN_WORDS.alreadyInCompany } }), 409, "ALREADY_IN_ORG", JOIN_WORDS.alreadyInCompany],
      [respond(404, { error: { code: "NOT_FOUND", message: JOIN_WORDS.notFound } }), 404, "NOT_FOUND", JOIN_WORDS.notFound],
      [respond(404, { error: { code: "NOT_FOUND", message: "route not found" } }), 501, "NOT_ON_CODE_YET", "Asking to join isn't available on this Rovara yet."],
      [respond(500, "boom"), 503, "RUNTIME_UNAVAILABLE", JOIN_WORDS.unavailable],
    ];
    for (const [response, status, code, message] of cases) {
      w.overrides.set("POST /v1/dev/join", () => response.clone());
      expect(await w.api(newbie, "POST", "/join", { companyId: COMPANY })).toMatchObject({ status, body: { error: { code, message } } });
    }
  });

  it("an owner's approve of a request Code says is already answered shows Code's fixed sentence", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    w.overrides.set(`POST /v1/dev/company/join/requests/${id64("asker")}/approve`, () => respond(409, { error: { code: "CHANGE_STALE", message: JOIN_WORDS.alreadyDecided } }));
    expect(await w.api(owner, "POST", `/company/join/requests/${id64("asker")}/approve`, {})).toMatchObject({ status: 409, body: { error: { code: "CHANGE_STALE", message: JOIN_WORDS.alreadyDecided } } });
  });

  it("an owner's approve of someone whose Rovara sign-in is gone shows the requester-gone sentence, not 'already answered'", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const sentence = "This person's Rovara sign-in is no longer active, so they can't be added. The request has been closed.";
    expect(JOIN_WORDS.requesterGone).toBe(sentence);
    w.overrides.set(`POST /v1/dev/company/join/requests/${id64("asker")}/approve`, () => respond(409, { error: { code: "CHANGE_STALE", message: sentence } }));
    const answer = await w.api(owner, "POST", `/company/join/requests/${id64("asker")}/approve`, {});
    expect(answer).toMatchObject({ status: 409, body: { error: { code: "CHANGE_STALE", message: sentence } } });
    expect(JSON.stringify(answer)).not.toContain(JOIN_WORDS.alreadyDecided);
    // A sentence that is not one of the fixed ones still falls back to Cloud's own words.
    w.overrides.set(`POST /v1/dev/company/join/requests/${id64("asker")}/approve`, () => respond(409, { error: { code: "CHANGE_STALE", message: "Their sign-in is gone (internal detail)." } }));
    expect(await w.api(owner, "POST", `/company/join/requests/${id64("asker")}/approve`, {})).toMatchObject({ status: 409, body: { error: { code: "CHANGE_STALE", message: JOIN_WORDS.alreadyDecided } } });
  });
});

describe("a member joined by request or auto-join is still a member Cloud can list", () => {
  it("tolerates joinedVia 'request' and 'auto_join' on Code's members list", async () => {
    const w = world();
    const owner = await w.signIn(OWNER);
    const answer = await w.api(owner, "GET", "/org/members");
    expect(answer.status, answer.text).toBe(200);
    expect((answer.body.members as Array<{ name: string }>).map((row) => row.name)).toEqual(["owner", "member", "other"]);
  });
});
