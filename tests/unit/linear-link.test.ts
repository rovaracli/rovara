// Cloud's half of "Connect your Linear account" (linear-link.ts) on a pretend Rovara Code that keeps Code's rules (linear-account-link-routes.ts: the single-use state, the same sign-in, Linear's code;
// first link wins, one account per person; the admin may only list and remove). The return arrives at the SAME callback as Connect Linear, so it is told apart by the cookie's binding (`flow: "link"`):
// it may finish a link only for the browser and sign-in that started it, once, with the state it was started with, and it never reaches the company's connect. Fixed words only.
import { createHash, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { CodeClient, LINEAR_CALLBACK_PATH, LINEAR_LINK_WORDS, LocalSessionStore, LocalWorkSessionStore, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";

const CODE = "https://code.example.test";
const ORIGIN = "https://cloud.example.test";
const REDIRECT = `${ORIGIN}/callback`;
const LINEAR_REDIRECT = `${ORIGIN}${LINEAR_CALLBACK_PATH}`;
const START = Date.parse("2026-12-03T12:00:00.000Z");
const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const id64 = (name: string) => createHash("sha256").update(name).digest("hex");
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const jwt = (claims: Record<string, unknown>) => `${b64({ alg: "none" })}.${b64(claims)}.sig`;

interface Person { key: string; developerId: string; token: string; role: "owner" | "admin" | "member"; linear: { id: string; name: string } }
const person = (key: string, role: Person["role"], linear: Person["linear"]): Person => ({ key, role, linear, developerId: id64(key), token: jwt({ sub: key }) });
const NOVA = person("nova", "member", { id: "lin-nova", name: "Nova Rao" });
const BOB = person("bob", "member", { id: "lin-bob", name: "Bob" });
const ADA = person("ada", "admin", { id: "lin-ada", name: "Ada" });
const TWIN = person("twin", "member", NOVA.linear);
const PEOPLE = [NOVA, BOB, ADA, TWIN];

function world(options: { connected?: boolean } = {}) {
  let clock = START;
  const calls: Array<{ method: string; path: string; token?: string; body?: Record<string, unknown> }> = [];
  const links = new Map<string, { display: string; accountId: string; at: string }>();
  const states = new Map<string, { developerId: string; used: boolean }>();
  const overrides = new Map<string, () => Response | Promise<Response>>();
  const connected = options.connected ?? true;
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const token = (init?.headers as Record<string, string> | undefined)?.authorization?.replace(/^Bearer /u, "");
    const body = typeof init?.body === "string" ? JSON.parse(init.body) as Record<string, unknown> : undefined;
    const method = init?.method ?? "GET";
    calls.push({ method, path: url.pathname, ...(token === undefined ? {} : { token }), ...(body === undefined ? {} : { body }) });
    if (url.pathname === "/v1/auth/token") return respond(400, { error: "invalid_grant" });
    const override = overrides.get(`${method} ${url.pathname}`);
    if (override !== undefined) return override();
    const who = PEOPLE.find((one) => one.token === token);
    if (who === undefined) return respond(401, { error: { code: "AUTH_REQUIRED" } });
    const p = url.pathname;
    if (p === "/v1/dev/access") return respond(200, { developerId: who.developerId, displayName: who.key, administrator: false, projects: [], notices: [], companyId: "org_aaaaaaaaaaaaaaaaaaaa", companyRole: who.role });
    if (p === "/v1/dev/me/tracker-accounts/linear" && method === "GET") {
      const mine = links.get(who.developerId);
      return respond(200, mine === undefined ? { connected, linked: false } : { connected, linked: true, display: mine.display, linkedAt: mine.at });
    }
    if (p === "/v1/dev/me/tracker-accounts/linear" && method === "DELETE") return respond(200, { unlinked: links.delete(who.developerId) });
    if (p === "/v1/dev/me/tracker-accounts/linear/link" && method === "POST") {
      if (!connected) return respond(409, { error: { code: "LINEAR_NOT_CONNECTED", message: "x" } });
      const state = randomBytes(32).toString("base64url");
      states.set(state, { developerId: who.developerId, used: false });
      const q = new URLSearchParams({ client_id: "linearclient1", redirect_uri: LINEAR_REDIRECT, response_type: "code", scope: "read", state, actor: "user", prompt: "consent", code_challenge: randomBytes(32).toString("base64url"), code_challenge_method: "S256" });
      return respond(200, { state, expiresAt: new Date(clock + 600_000).toISOString(), authorizeUrl: `https://linear.app/oauth/authorize?${q.toString()}` });
    }
    if (p === "/v1/dev/me/tracker-accounts/linear/link/claim" && method === "POST") {
      const state = states.get(String(body?.state));
      if (Object.keys(body ?? {}).sort().join() !== "code,state" || state === undefined || state.used || state.developerId !== who.developerId) return respond(403, { error: { code: "LINK_START_AGAIN", message: "Start again from Rovara." } });
      state.used = true;
      for (const [owner, link] of links) if (link.accountId === who.linear.id && owner !== who.developerId) return respond(409, { error: { code: "EXTERNAL_ACCOUNT_TAKEN", message: "x" } });
      links.set(who.developerId, { display: who.linear.name, accountId: who.linear.id, at: new Date(clock).toISOString() });
      return respond(200, { status: "linked", alreadyLinked: false, account: { display: who.linear.name } });
    }
    if (p === "/v1/dev/company/linear/people" && method === "GET") {
      if (who.role === "member") return respond(403, { error: { code: "FORBIDDEN", message: "Only a company owner or admin can see or remove Linear links." } });
      return respond(200, { connected, people: [...links].map(([personId, link]) => ({ personId, name: PEOPLE.find((one) => one.developerId === personId)?.key, display: link.display, linkedAt: link.at })) });
    }
    const remove = /^\/v1\/dev\/company\/linear\/people\/([a-f0-9]{64})$/u.exec(p);
    if (remove !== null && method === "DELETE") {
      if (who.role === "member") return respond(403, { error: { code: "FORBIDDEN", message: "x" } });
      return respond(200, { unlinked: links.delete(remove[1]!) });
    }
    return respond(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  }) as typeof fetch;
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: REDIRECT, scopes: "", fetch: fetchImpl });
  const sessions = new LocalSessionStore(undefined, { now: () => clock, environment: {} });
  const logs: Array<Record<string, unknown>> = [];
  const handler = createCloudHandler({
    client, store: sessions, org: { orgId: "rovara", name: "Rovara", plan: "cloud" }, callbackPath: "/callback", secureCookies: true, work: new LocalWorkSessionStore(), origin: ORIGIN,
    now: () => new Date(clock), log: (event) => { logs.push(event); },
  });
  const raw = async (method: string, target: string, headers: Record<string, string> = {}, body?: string) => {
    const url = new URL(target, ORIGIN);
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers, ...(body === undefined ? {} : { body }) };
    return (await handler(request))!;
  };
  const signIn = async (who: Person) => {
    const cookie = randomBytes(32).toString("base64url");
    await sessions.create(cookie, { accessToken: who.token, access: { developerId: who.developerId, displayName: who.key, administrator: false, projects: [], notices: [] }, csrf: `csrf-${who.key}`, signedInAt: new Date(clock).toISOString() });
    return { person: who, cookie };
  };
  type Who = Awaited<ReturnType<typeof signIn>>;
  const api = async (who: Who, method: string, path: string, body?: unknown, rawBody?: string) => {
    const answer = await raw(method, `/v1/web${path}`, { cookie: `rovara_cloud_session=${who.cookie}`, "x-rovara-csrf": `csrf-${who.person.key}`, "content-type": "application/json" }, rawBody ?? (body === undefined ? undefined : JSON.stringify(body)));
    return { status: answer.status, body: JSON.parse(answer.body) as Record<string, unknown> & { error?: { code: string; message: string } }, headers: answer.headers };
  };
  const codeCalls = (path: string) => calls.filter((call) => call.path === path);
  /** Starts a link: the cookie value the browser holds and the state Linear will send back. */
  const start = async (who: Who) => {
    const answer = await api(who, "POST", "/me/linear/link", {});
    expect(answer.status, JSON.stringify(answer.body)).toBe(200);
    const binder = /rovara_cloud_linear=([A-Za-z0-9_-]+);/u.exec(String(answer.headers["set-cookie"]))![1]!;
    const state = new URL(String(answer.body.authorizeUrl)).searchParams.get("state")!;
    return { answer, binder, state };
  };
  const callback = async (query: string, cookies: { binder?: string; session?: string }) => {
    const cookie = [cookies.session === undefined ? undefined : `rovara_cloud_session=${cookies.session}`, cookies.binder === undefined ? undefined : `rovara_cloud_linear=${cookies.binder}`].filter((part) => part !== undefined).join("; ");
    const answer = await raw("GET", `${LINEAR_CALLBACK_PATH}?${query}`, cookie === "" ? {} : { cookie });
    return { status: answer.status, location: answer.headers.location, setCookie: answer.headers["set-cookie"] };
  };
  return { raw, api, signIn, start, callback, calls, codeCalls, logs, overrides, links, advance: (ms: number) => { clock += ms; } };
}

const LANDING = "/app/account?linear_link=";
const CLAIM = "/v1/dev/me/tracker-accounts/linear/link/claim";
const ME = "/v1/dev/me/tracker-accounts/linear";

describe("read (GET /v1/app/me/linear)", () => {
  it("passes the person's own link through, as that person, in fixed shapes", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    expect(await w.api(nova, "GET", "/me/linear")).toMatchObject({ status: 200, body: { connected: true, linked: false } });
    const { state, binder } = await w.start(nova);
    await w.callback(`code=abc&state=${state}`, { binder, session: nova.cookie });
    const read = await w.api(nova, "GET", "/me/linear");
    expect(read).toMatchObject({ status: 200, body: { connected: true, linked: true, display: "Nova Rao" } });
    expect(w.codeCalls(ME).map((call) => call.token)).toEqual([NOVA.token, NOVA.token]);
  });

  it("says the company is not connected when Code says so", async () => {
    const w = world({ connected: false });
    expect(await w.api(await w.signIn(NOVA), "GET", "/me/linear")).toMatchObject({ status: 200, body: { connected: false, linked: false } });
  });

  it("refuses an answer it cannot read, and says not available while Code serves no such route", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    for (const body of [{}, { connected: "yes", linked: false }, { connected: true, linked: true }, { connected: true, linked: true, display: "x‮y" }, "x"]) {
      w.overrides.set(`GET ${ME}`, () => respond(200, body));
      expect((await w.api(nova, "GET", "/me/linear")).status, JSON.stringify(body)).toBe(503);
    }
    w.overrides.set(`GET ${ME}`, () => respond(404, { error: { code: "NOT_FOUND", message: "route not found" } }));
    expect(await w.api(nova, "GET", "/me/linear")).toMatchObject({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: LINEAR_LINK_WORDS.notAvailable } } });
    w.overrides.set(`GET ${ME}`, () => respond(500, { error: { message: "secret detail" } }));
    const fault = await w.api(nova, "GET", "/me/linear");
    expect(fault.body.error!.message).toBe(LINEAR_LINK_WORDS.readUnavailable);
    expect(JSON.stringify(fault.body)).not.toContain("secret detail");
    expect((await w.raw("GET", "/v1/web/me/linear")).status).toBe(401);
  });
});

describe("start (POST /v1/app/me/linear/link)", () => {
  it("asks Code as the person, binds the state to this browser, and answers only Linear's checked consent address", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const { answer, state } = await w.start(nova);
    expect(w.codeCalls(`${ME}/link`)).toEqual([{ method: "POST", path: `${ME}/link`, token: NOVA.token, body: {} }]);
    const url = new URL(String(answer.body.authorizeUrl));
    expect(url.origin + url.pathname).toBe("https://linear.app/oauth/authorize");
    expect(url.searchParams.get("actor")).toBe("user");
    expect(url.searchParams.get("scope")).toBe("read");
    expect(url.searchParams.get("redirect_uri")).toBe(LINEAR_REDIRECT);
    expect(state).toMatch(/^[A-Za-z0-9_-]{43}$/u);
    expect(String(answer.headers["set-cookie"])).toMatch(/^rovara_cloud_linear=[A-Za-z0-9_-]{43}; HttpOnly; SameSite=Lax; Path=\/api\/connect\/linear; Secure; Max-Age=600$/u);
    expect(Object.keys(answer.body).sort()).toEqual(["authorizeUrl", "expiresAt"]);
  });

  it("takes no details from the browser", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    for (const body of [{ personId: "x" }, { companyId: "org_x" }, { back: "/app" }]) expect((await w.api(nova, "POST", "/me/linear/link", body)).status).toBe(400);
    expect((await w.api(nova, "POST", "/me/linear/link", undefined, "{nope")).status).toBe(400);
    expect(w.codeCalls(`${ME}/link`)).toEqual([]);
  });

  it("answers a company that has not connected Linear with Code's own sentence and its code", async () => {
    const w = world({ connected: false });
    const answer = await w.api(await w.signIn(NOVA), "POST", "/me/linear/link", {});
    expect(answer).toMatchObject({ status: 409, body: { error: { code: "LINEAR_NOT_CONNECTED" } } });
    expect(answer.body.error!.message).not.toBe("");
  });

  it("refuses an address that is not Linear's user consent page for this callback", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const state = randomBytes(32).toString("base64url");
    const good = { client_id: "linearclient1", redirect_uri: LINEAR_REDIRECT, response_type: "code", scope: "read", state, actor: "user", prompt: "consent", code_challenge: randomBytes(32).toString("base64url"), code_challenge_method: "S256" };
    const at = (q: Record<string, string>, base = "https://linear.app/oauth/authorize") => `${base}?${new URLSearchParams(q).toString()}`;
    const bad = [
      at({ ...good, actor: "app" }), at({ ...good, scope: "read,write" }), at({ ...good, redirect_uri: "https://evil.example.test/cb" }), at({ ...good, state: "Z".repeat(43) }),
      at({ ...good, extra: "1" }), at(good, "https://linear.app.evil.example/oauth/authorize"), at(good, "https://linear.app/other"), at(good, "http://linear.app/oauth/authorize"),
    ];
    for (const authorizeUrl of bad) {
      w.overrides.set(`POST ${ME}/link`, () => respond(200, { state, expiresAt: new Date(START + 1000).toISOString(), authorizeUrl }));
      const answer = await w.api(nova, "POST", "/me/linear/link", {});
      expect(answer.status, authorizeUrl).toBe(503);
      expect(answer.headers["set-cookie"]).toBeUndefined();
    }
  });

  it("shows Code's own sentence for its 403 and 503 refusals; the 404 and a fault with no sentence are Cloud's words", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const cases: Array<[Response, number, string]> = [
      [respond(403, { error: { code: "FORBIDDEN", message: "Connecting your Linear account is done in the Rovara web app." } }), 403, "Connecting your Linear account is done in the Rovara web app."],
      [respond(403, { error: { code: "FORBIDDEN", message: "Code's own words" } }), 403, "Code's own words"],
      [respond(403, { error: { code: "FORBIDDEN" } }), 403, LINEAR_LINK_WORDS.startAgain],
      [respond(403, { error: { code: "REAUTH_REQUIRED", message: "secret detail" } }), 403, LINEAR_LINK_WORDS.startAgain],
      [respond(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "Connecting your Linear account isn't set up on this Rovara yet. Ask the Rovara team." } }), 503, "Connecting your Linear account isn't set up on this Rovara yet. Ask the Rovara team."],
      [respond(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "A sentence only a newer Code knows." } }), 503, "A sentence only a newer Code knows."],
      [respond(500, { error: { code: "X", message: "secret detail" } }), 503, LINEAR_LINK_WORDS.unavailable],
      [respond(404, { error: { code: "NOT_FOUND", message: "route not found" } }), 501, LINEAR_LINK_WORDS.notAvailable],
    ];
    for (const [response, status, message] of cases) {
      w.overrides.set(`POST ${ME}/link`, () => response.clone());
      const answer = await w.api(nova, "POST", "/me/linear/link", {});
      expect(answer.status).toBe(status);
      expect(answer.body.error!.message).toBe(message);
    }
  });
});

describe("the return (GET /api/connect/linear/callback with a link binding)", () => {
  it("claims at Code as the person with the state and the code only, lands on Account, and the link shows", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const { binder, state } = await w.start(nova);
    const back = await w.callback(`code=abc-1&state=${state}`, { binder, session: nova.cookie });
    expect(back).toMatchObject({ status: 302, location: `${LANDING}linked` });
    expect(String(back.setCookie)).toContain("rovara_cloud_linear=;");
    expect(w.codeCalls(CLAIM)).toEqual([{ method: "POST", path: CLAIM, token: NOVA.token, body: { state, code: "abc-1" } }]);
    expect(w.codeCalls("/v1/dev/company/linear/complete")).toEqual([]);
    expect(await w.api(nova, "GET", "/me/linear")).toMatchObject({ body: { linked: true, display: "Nova Rao" } });
    expect(JSON.stringify(w.logs)).not.toContain("abc-1");
    expect(JSON.stringify(w.logs)).not.toContain(state);
  });

  it("treats Cancel at Linear as cancelled and asks Code nothing", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const { binder, state } = await w.start(nova);
    expect(await w.callback(`error=access_denied&state=${state}`, { binder, session: nova.cookie })).toMatchObject({ location: `${LANDING}cancelled` });
    expect(w.codeCalls(CLAIM)).toEqual([]);
  });

  it("refuses a return that is not this browser's, this sign-in's, or this state, with one answer and no claim", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const bob = await w.signIn(BOB);
    const started = await w.start(nova);
    // No cookie binding: nothing says it was a link, so the generic start-again landing.
    expect((await w.callback(`code=abc&state=${started.state}`, { session: nova.cookie })).status).toBe(302);
    // Another person's sign-in with this binder.
    const other = await w.start(nova);
    expect(await w.callback(`code=abc&state=${other.state}`, { binder: other.binder, session: bob.cookie })).toMatchObject({ location: `${LANDING}start_again` });
    // Another state under a good binder and sign-in.
    const third = await w.start(nova);
    expect(await w.callback(`code=abc&state=${"Q".repeat(43)}`, { binder: third.binder, session: nova.cookie })).toMatchObject({ location: `${LANDING}start_again` });
    // The binding was taken once: a replay of the good return does nothing either.
    expect((await w.callback(`code=abc&state=${third.state}`, { binder: third.binder, session: nova.cookie })).location).not.toBe(`${LANDING}linked`);
    expect(w.codeCalls(CLAIM)).toEqual([]);
    expect(w.links.size).toBe(0);
  });

  it("refuses a bad query: both or neither of code and error, a repeated code, a code that is not a code", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    for (const extra of ["", "&code=a&error=access_denied", "&code=a&code=b", "&code=%3Cscript%3E", "&error=server_error"]) {
      const { binder, state } = await w.start(nova);
      expect(await w.callback(`state=${state}${extra}`, { binder, session: nova.cookie }), extra).toMatchObject({ location: `${LANDING}start_again` });
    }
    expect(w.codeCalls(CLAIM)).toEqual([]);
  });

  it("says one fixed word for each of Code's refusals", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const cases: Array<[Response, string]> = [
      [respond(403, { error: { code: "LINK_START_AGAIN", message: "x" } }), "start_again"],
      [respond(409, { error: { code: "EXTERNAL_ACCOUNT_TAKEN", message: "x" } }), "taken"],
      [respond(409, { error: { code: "EXTERNAL_ACCOUNT_LINK_EXISTS", message: "x" } }), "exists"],
      [respond(409, { error: { code: "EXTERNAL_ACCOUNT_OTHER_WORKSPACE", message: "x" } }), "other_workspace"],
      [respond(409, { error: { code: "LINEAR_NOT_CONNECTED", message: "x" } }), "not_connected"],
      [respond(404, { error: { code: "NOT_FOUND", message: "route not found" } }), "not_available"],
      [respond(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "Connecting your Linear account isn't set up on this Rovara yet. Ask the Rovara team." } }), "not_set_up"],
      [respond(503, { error: { code: "RUNTIME_UNAVAILABLE", message: "secret" } }), "unavailable"],
      [respond(200, { status: "linked" }), "unavailable"],
    ];
    for (const [response, word] of cases) {
      w.overrides.set(`POST ${CLAIM}`, () => response.clone());
      const { binder, state } = await w.start(nova);
      expect(await w.callback(`code=abc&state=${state}`, { binder, session: nova.cookie }), word).toMatchObject({ location: `${LANDING}${word}` });
    }
  });

  it("first link wins: a second member on the same Linear account is told it is taken", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const first = await w.start(nova);
    await w.callback(`code=abc&state=${first.state}`, { binder: first.binder, session: nova.cookie });
    const twin = await w.signIn(TWIN);
    const second = await w.start(twin);
    expect(await w.callback(`code=abc&state=${second.state}`, { binder: second.binder, session: twin.cookie })).toMatchObject({ location: `${LANDING}taken` });
  });
});

describe("unlink (DELETE /v1/app/me/linear)", () => {
  it("unlinks the caller's own link only, as that person, with no details", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const { binder, state } = await w.start(nova);
    await w.callback(`code=abc&state=${state}`, { binder, session: nova.cookie });
    expect((await w.api(nova, "DELETE", "/me/linear", { personId: "x" })).status).toBe(400);
    expect(await w.api(nova, "DELETE", "/me/linear")).toMatchObject({ status: 200, body: { unlinked: true } });
    expect(w.codeCalls(ME).filter((call) => call.method === "DELETE")).toEqual([{ method: "DELETE", path: ME, token: NOVA.token }]);
    expect(await w.api(nova, "GET", "/me/linear")).toMatchObject({ body: { linked: false } });
    w.overrides.set(`DELETE ${ME}`, () => respond(500, { error: { message: "secret" } }));
    const fault = await w.api(nova, "DELETE", "/me/linear");
    expect(fault).toMatchObject({ status: 503, body: { error: { message: LINEAR_LINK_WORDS.unlinkUnavailable } } });
    expect(JSON.stringify(fault.body)).not.toContain("secret");
  });
});

describe("the admin's list (GET /v1/app/company/linear/people) and Remove", () => {
  it("lists who linked for an admin, refuses a member (Cloud's words before Code, Code's own sentence from Code), and removes one link", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const ada = await w.signIn(ADA);
    const { binder, state } = await w.start(nova);
    await w.callback(`code=abc&state=${state}`, { binder, session: nova.cookie });
    expect(await w.api(nova, "GET", "/company/linear/people")).toMatchObject({ status: 403, body: { error: { code: "FORBIDDEN", message: LINEAR_LINK_WORDS.adminOnly } } });
    const list = await w.api(ada, "GET", "/company/linear/people");
    expect(list.body).toEqual({ connected: true, people: [{ personId: NOVA.developerId, name: "nova", display: "Nova Rao", linkedAt: new Date(START).toISOString() }] });
    expect(w.codeCalls("/v1/dev/company/linear/people").map((call) => call.token)).toEqual([NOVA.token, ADA.token]);
    expect((await w.api(ada, "DELETE", `/company/linear/people/${NOVA.developerId}`, { x: 1 })).status).toBe(400);
    expect(await w.api(ada, "DELETE", `/company/linear/people/${NOVA.developerId}`)).toMatchObject({ status: 200, body: { unlinked: true } });
    expect((await w.api(ada, "GET", "/company/linear/people")).body).toEqual({ connected: true, people: [] });
    expect(await w.api(nova, "DELETE", `/company/linear/people/${NOVA.developerId}`)).toMatchObject({ status: 403, body: { error: { code: "FORBIDDEN" } } });
  });

  it("refuses a malformed person id before Code is asked, and an unreadable list", async () => {
    const w = world();
    const ada = await w.signIn(ADA);
    for (const bad of ["x", "A".repeat(64), "a".repeat(63)]) expect((await w.api(ada, "DELETE", `/company/linear/people/${bad}`)).status, bad).toBe(404);
    expect(w.calls.filter((call) => call.path.startsWith("/v1/dev/company/linear/people/"))).toEqual([]);
    for (const body of [{ connected: true, people: [{ personId: "short", display: "x", linkedAt: new Date(START).toISOString() }] }, { connected: true }, { people: [] }]) {
      w.overrides.set("GET /v1/dev/company/linear/people", () => respond(200, body));
      expect(await w.api(ada, "GET", "/company/linear/people")).toMatchObject({ status: 503, body: { error: { message: LINEAR_LINK_WORDS.peopleUnavailable } } });
    }
  });
});
