// Onboarding (DEC 253z, 254a; onboarding-routes.ts and the join paths in handler.ts): a person with no company creates one through Code with an
// operator's invite code, in Cloud's fixed words; and an invite link joins a company. The link carries only an opaque token; Cloud's server
// looks the invite up and sends `company=` to Code's sign-in itself (never from the browser); Code still checks the email; any failure is one
// sentence. Two companies throughout.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  COMPANY_MONTHLY_DEFAULT_USD_MICROS, CodeClient, ensureCompanySettings, JOIN_PATH, JOIN_PROBLEM_PATH, JOIN_TICKET_TRIES, LocalCompanyStore, LocalSessionStore, LocalWorkSessionStore, defaultCompanySettings, type CloudRequest, type InviteRecord,
} from "../../packages/cloud-server/src/index.js";
import { createCloudHandler, signInBindCookieFor } from "../support/browser-jar.js";

const CODE = "https://code.example.test";
const ORIGIN = "https://cloud.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa";
const B = "org_bbbbbbbbbbbbbbbbbbbb";
const START = Date.parse("2026-11-17T12:00:00.000Z");
const NOVA = "1".repeat(64);
const UNUSABLE = { error: { code: "INVITE_UNUSABLE", message: "This invite can't be used. Ask your company admin for a new one." } };
const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

function world() {
  let clock = START;
  // What Code's access check says of Nova's company (none at first), and what its company route answers.
  let company: Record<string, unknown> | undefined;
  let createAnswer: () => Response = () => respond(200, { companyId: B, companyName: "Nova Co", companyRole: "owner", requestId: "r" });
  // Code's token endpoint: today's one token, or (a Code that moves a sign-in into the person's new company when it renews it) new tokens, or a refusal.
  let tokenAnswer: () => Response = () => respond(200, { access_token: "nova-token" });
  let validToken = "nova-token", validAfterRenewal = "nova-token";
  const calls: Array<{ method: string; path: string; authorization?: string; body?: unknown }> = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const authorization = (init?.headers as Record<string, string> | undefined)?.authorization;
    const body = typeof init?.body === "string" ? JSON.parse(init.body) as unknown : undefined;
    calls.push({ method: init?.method ?? "GET", path: url.pathname, ...(authorization === undefined ? {} : { authorization }), ...(body === undefined ? {} : { body }) });
    if (url.pathname === "/v1/auth/token") { validToken = validAfterRenewal; return tokenAnswer(); }
    if (authorization !== `Bearer ${validToken}`) return respond(401, { error: { code: "AUTH_REQUIRED" } });
    if (url.pathname === "/v1/dev/access") return respond(200, { developerId: NOVA, displayName: "Nova", administrator: false, projects: [], notices: [], ...company });
    if (url.pathname === "/v1/dev/company" && init?.method === "POST") return createAnswer();
    return respond(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  }) as typeof fetch;
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: `${ORIGIN}/callback`, scopes: "", fetch: fetchImpl });
  const sessions = new LocalSessionStore(undefined, { now: () => clock, environment: {} });
  const store = new LocalCompanyStore();
  const logs: Array<Record<string, unknown>> = [];
  const handler = createCloudHandler({
    client, store: sessions, publicSignupKey: "test", org: { orgId: "rovara", name: "Rovara", plan: "cloud" }, callbackPath: "/callback", secureCookies: true, work: new LocalWorkSessionStore(), origin: ORIGIN,
    company: { store }, now: () => new Date(clock), log: (event) => { logs.push(event); },
  });
  const raw = async (method: string, target: string, headers: Record<string, string> = {}, body?: string) => {
    const url = new URL(target, ORIGIN);
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers, ...(body === undefined ? {} : { body }) };
    return (await handler(request))!;
  };
  /** The same server asked by some other browser: it keeps no cookie and sends only the headers given. */
  const rawElsewhere = async (method: string, target: string, headers: Record<string, string> = {}) => {
    const url = new URL(target, ORIGIN);
    return (await handler.bare({ method, path: url.pathname, query: url.searchParams, headers }))!;
  };
  /** Nova signed in (no company), with her cookie and CSRF. */
  const signIn = async () => {
    const id = `cookie-${randomUUID()}`;
    await sessions.create(id, { accessToken: "nova-token", refreshToken: "nova-refresh", access: { developerId: NOVA, displayName: "Nova", administrator: false, projects: [], notices: [], ...company }, csrf: "csrf-nova", signedInAt: new Date(clock).toISOString() });
    return id;
  };
  const api = async (cookie: string, method: string, path: string, body?: unknown, csrf = "csrf-nova") => {
    const answer = await raw(method, `/v1/web${path}`, { cookie: `rovara_cloud_session=${cookie}`, "x-rovara-viewer-ip": "192.0.2.7", "x-rovara-csrf": csrf, "content-type": "application/json" }, body === undefined ? undefined : JSON.stringify(body));
    return { status: answer.status, body: JSON.parse(answer.body) as Record<string, unknown> & { error?: { code: string; message: string } } };
  };
  /** A pending invite to company `companyId`, as the invite route keeps it once Code took the pre-approval. Answers the link's token. */
  const invite = async (companyId = A, change: Partial<InviteRecord> = {}) => {
    const token = randomUUID().replace(/-/gu, "").padEnd(43, "x").slice(0, 43);
    const record: InviteRecord = {
      companyId, inviteId: randomUUID(), requestId: randomUUID(), role: "member", email: "nova@example.com", tokenHash: hash(token), createdBy: "a".repeat(64),
      createdAt: new Date(clock).toISOString(), expiresAt: new Date(clock + 7 * 86_400_000).toISOString(), state: "pending", revision: 1, companyName: companyId === A ? "Acme" : "Bee Co", ...change,
    };
    await store.createInvite(record);
    return { token, record };
  };
  const lookUp = (token: unknown, headers: Record<string, string> = { origin: ORIGIN, "content-type": "application/json" }) => raw("POST", JOIN_PATH, headers, JSON.stringify({ invite: token }));
  /** The join cookie's value: `<ticket>.<key>`. */
  const ticketOf = (answer: { headers: Record<string, string> }) => /^__Host-rovara_cloud_join=([A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43});/u.exec(answer.headers["set-cookie"] ?? "")?.[1];
  return {
    raw, rawElsewhere, api, signIn, invite, lookUp, ticketOf, store, sessions, calls, logs,
    setCompany: (value: Record<string, unknown> | undefined) => { company = value; }, setCreate: (answer: () => Response) => { createAnswer = answer; },
    setToken: (answer: () => Response, validAfter?: string) => { tokenAnswer = answer; if (validAfter !== undefined) validAfterRenewal = validAfter; },
    advance: (ms: number) => { clock += ms; },
  };
}

describe("creating a company (DEC 254a)", () => {
  it("asks Code as the person, with only the name and the invite code, and has the app sign in again", async () => {
    const w = world();
    const nova = await w.signIn();
    const made = await w.api(nova, "POST", "/companies", { name: "  Nova \t Co ", inviteCode: "inv_abcdefgh1234" });
    expect(made).toEqual({ status: 201, body: { companyId: B, signInAgain: true } });
    expect(w.calls.filter((call) => call.path === "/v1/dev/company")).toEqual([{ method: "POST", path: "/v1/dev/company", authorization: "Bearer nova-token", body: { name: "Nova Co", inviteCode: "inv_abcdefgh1234" } }]);
  });

  describe("no second sign-in (AUTH-P1 item 17)", () => {
    const made = () => respond(200, { companyId: B, companyName: "Nova Co", companyRole: "owner", requestId: "r" });
    const inCompany = { companyId: B, companyRole: "owner", companyName: "Nova Co" };
    /** A Code that moves the sign-in into the person's new company when it renews it: the new company shows from the creation on, and the renewal hands out new tokens. */
    const movingCode = (w: ReturnType<typeof world>) => {
      w.setCreate(() => { w.setCompany(inCompany); return made(); });
      w.setToken(() => respond(200, { access_token: "nova-token-2", refresh_token: "nova-refresh-2" }), "nova-token-2");
    };
    const refreshes = (w: ReturnType<typeof world>) => w.calls.filter((call) => call.path === "/v1/auth/token");

    it("renews the person's sign-in after the company is made, keeps the new tokens and the company, and says nothing about signing in again", async () => {
      const w = world();
      movingCode(w);
      const nova = await w.signIn();
      const answer = await w.api(nova, "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" });
      expect(answer).toEqual({ status: 201, body: { companyId: B } });
      expect(refreshes(w)).toHaveLength(1);
      const kept = await w.sessions.get(nova);
      expect(kept).toMatchObject({ accessToken: "nova-token-2", refreshToken: "nova-refresh-2", access: { companyId: B, companyRole: "owner" } });
      // The very next call of the same browser is the company's: the same cookie, no sign-in in between.
      const me = await w.api(nova, "GET", "/me");
      expect(me.status).toBe(200);
      expect(me.body).toMatchObject({ org: { orgId: B } });
    });

    it("asks for the renewal only after Code made the company, and never when the creation was refused", async () => {
      const w = world();
      movingCode(w);
      w.setCreate(() => respond(403, { error: { code: "FORBIDDEN", message: "no" } }));
      expect((await w.api(await w.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" })).status).toBe(403);
      expect(refreshes(w)).toEqual([]);
    });

    it("falls back to signing in again when Code ends the sign-in at the renewal (a Code that does not move it): the answer says so and the sign-in is gone", async () => {
      const w = world();
      w.setCreate(() => { w.setCompany(inCompany); return made(); });
      w.setToken(() => respond(400, { error: "invalid_grant" }));
      const nova = await w.signIn();
      expect(await w.api(nova, "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" })).toEqual({ status: 201, body: { companyId: B, signInAgain: true } });
      expect(await w.sessions.get(nova)).toBeUndefined();
    });

    it("falls back to signing in again when the renewal cannot be done now (Code down) or still names no company; the sign-in is kept and no company is claimed", async () => {
      for (const token of [() => respond(503, {}), () => respond(200, { access_token: "nova-token", refresh_token: "nova-refresh-3" })]) {
        const w = world();
        w.setToken(token);
        const nova = await w.signIn();
        expect(await w.api(nova, "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" })).toEqual({ status: 201, body: { companyId: B, signInAgain: true } });
        expect((await w.sessions.get(nova))?.access).not.toHaveProperty("companyId");
      }
    });

    it("never takes another company from Code's answer than the one just made", async () => {
      const w = world();
      w.setCreate(() => { w.setCompany({ companyId: A, companyRole: "member" }); return made(); });
      w.setToken(() => respond(200, { access_token: "nova-token-2", refresh_token: "nova-refresh-2" }), "nova-token-2");
      expect(await w.api(await w.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" })).toEqual({ status: 201, body: { companyId: B, signInAgain: true } });
    });

    it("needs the sign-in's CSRF value to create the company at all (a forged page cannot make one and move the sign-in)", async () => {
      const w = world();
      movingCode(w);
      const forged = await w.api(await w.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" }, "wrong");
      expect(forged.status).toBe(403);
      expect(w.calls).toEqual([]);
    });
  });

  // PRICING-CLOUD-A-1202 (owner decision 4): a new company has its monthly limit ($500) saved at creation, even if nobody opens the setup step.
  it("saves the company's $500 monthly limit when it is created, so its AI calls are served without the setup step", async () => {
    const w = world();
    const made = await w.api(await w.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" });
    expect(made.status).toBe(201);
    const saved = await w.store.settings(B);
    expect(saved?.version).toBe(1);
    expect((saved?.settings as { budgets: { companyMonthlyUsdMicros: number | null } }).budgets.companyMonthlyUsdMicros).toBe(500_000_000);
    expect(COMPANY_MONTHLY_DEFAULT_USD_MICROS).toBe(500_000_000);
  });

  it("never overwrites settings that already exist, and never fails the creation when the store cannot save", async () => {
    const kept = world();
    const settings = defaultCompanySettings();
    settings.budgets = { ...settings.budgets, companyMonthlyUsdMicros: 20_000_000 };
    await kept.store.putSettings(B, settings, 0, "someone", "2026-11-17T12:00:00.000Z");
    expect((await kept.api(await kept.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" })).status).toBe(201);
    expect(((await kept.store.settings(B))?.settings as { budgets: { companyMonthlyUsdMicros: number | null } }).budgets.companyMonthlyUsdMicros).toBe(20_000_000);
    const failing = world();
    vi.spyOn(failing.store, "putSettings").mockRejectedValue(new Error("private store failure"));
    const made = await failing.api(await failing.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" });
    expect(made).toEqual({ status: 201, body: { companyId: B, signInAgain: true } });
    expect(JSON.stringify(made)).not.toContain("private store failure");
  });

  // AI-ALLOWANCE 1214: a new company gets the install's one-time Rovara AI allowance ($50 by default), written once at creation and never over one already there.
  it("saves the install's one-time Rovara AI allowance for the new company, and never replaces one that is there", async () => {
    const w = world();
    expect((await w.api(await w.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" })).status).toBe(201);
    expect(await w.store.rovaraAiAllowance(B)).toMatchObject({ companyId: B, allowanceUsdMicros: 50_000_000, version: 1, updatedBy: "system:new-company-default" });
    const kept = world();
    kept.store.setRovaraAiAllowanceItem(B, { companyId: B, allowanceUsdMicros: 200_000_000, version: 3, updatedAt: "2026-12-14T00:00:00.000Z", updatedBy: "arn:aws:iam::123456789012:user/operator" });
    expect((await kept.api(await kept.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" })).status).toBe(201);
    expect(await kept.store.rovaraAiAllowance(B)).toMatchObject({ allowanceUsdMicros: 200_000_000, version: 3 });
  });

  it("creates the company even when the allowance cannot be saved, and saves none for an existing company or a refused create", async () => {
    const failing = world();
    const save = vi.spyOn(failing.store, "createRovaraAiAllowance").mockRejectedValue(new Error("private store failure"));
    const alarm = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const made = await failing.api(await failing.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" });
    expect(made).toEqual({ status: 201, body: { companyId: B, signInAgain: true } });
    // Tried once more, then logged at error level for an alarm (the company id only).
    expect(save).toHaveBeenCalledTimes(2);
    expect(alarm.mock.calls.map(([line]) => JSON.parse(String(line)) as unknown)).toEqual([{ level: "error", event: "cloud.company_ai_allowance_failed", companyId: B }]);
    alarm.mockRestore();
    // The save that failed is not "no allowance": the company's settings carry its set-up time, so the gateway holds it to the install's default, and the app says so.
    expect((await failing.store.settings(B))?.createdAt).toBe(new Date(START).toISOString());
    failing.setCompany({ companyId: B, companyRole: "owner" });
    expect((await failing.api(await failing.signIn(), "GET", "/org/ai-allowance")).body).toEqual({ state: "set", warn: false, usedUp: false, allowanceUsdMicros: 50_000_000 });
    const refused = world();
    refused.setCreate(() => respond(403, { error: { code: "FORBIDDEN", message: "bad code" } }));
    expect((await refused.api(await refused.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" })).status).toBe(403);
    expect(await refused.store.rovaraAiAllowance(B)).toBeUndefined();
    // A company that already exists (made before the allowance) is never given one by any read: nothing here backfills.
    expect(await refused.store.rovaraAiAllowance(A)).toBeUndefined();
  });

  it("a create whose outcome Code left unknown, then retried as \"already in a company\", is still held to the install's allowance: its settings carry the set-up time", async () => {
    const w = world();
    // Code made the company but its answer never came back: Cloud says the outcome is unknown and saves nothing.
    w.setCreate(() => new Response("", { status: 200 }));
    const lost = await w.api(await w.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" });
    expect(lost.status).toBe(503);
    // The person tries again: Code's access check now names the company, so the create answers "already" and saves nothing either.
    w.setCompany({ companyId: B, companyRole: "owner" });
    expect((await w.api(await w.signIn(), "POST", "/companies", { name: "Nova Co", inviteCode: "inv_abcdefgh1234" })).status).toBe(409);
    expect(await w.store.rovaraAiAllowance(B)).toBeUndefined();
    expect(await w.store.settings(B)).toBeUndefined();
    // The first read of its settings sets the company up (the lazy default) with its set-up time: the gateway holds it to the default allowance, and the app reports that.
    const ada = await w.signIn();
    expect((await w.api(ada, "GET", "/org/ai-allowance")).body).toEqual({ state: "none" });
    await ensureCompanySettings(w.store, B);
    expect((await w.store.settings(B))?.createdAt).toEqual(expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/u));
    expect((await w.api(ada, "GET", "/org/ai-allowance")).body).toEqual({ state: "set", warn: false, usedUp: false, allowanceUsdMicros: 50_000_000 });
  });

  it("refuses a body that doesn't read, or names a company, before asking Code", async () => {
    const w = world();
    const nova = await w.signIn();
    for (const body of [undefined, [], { name: "Co" }, { inviteCode: "inv_abcdefgh1234" }, { name: "", inviteCode: "inv_abcdefgh1234" }, { name: "x".repeat(81), inviteCode: "inv_abcdefgh1234" },
      { name: "Co\u0000", inviteCode: "inv_abcdefgh1234" }, { name: "Co‮", inviteCode: "inv_abcdefgh1234" }, { name: "Co", inviteCode: "short" }, { name: "Co", inviteCode: "has space 123" },
      { name: "Co", inviteCode: "inv_abcdefgh1234", companyId: A }, { name: 5, inviteCode: "inv_abcdefgh1234" }]) {
      const answer = await w.api(nova, "POST", "/companies", body);
      expect({ body, status: answer.status, code: answer.body.error?.code }).toEqual({ body, status: 400, code: "CONFIG_INVALID" });
    }
    expect(w.calls.filter((call) => call.path === "/v1/dev/company")).toEqual([]);
    expect((await w.api(nova, "POST", "/companies", { name: "Co", inviteCode: "inv_abcdefgh1234" }, "wrong")).status).toBe(403);
  });

  it("refuses a person Code already names a company for, without asking Code to create one", async () => {
    const w = world();
    w.setCompany({ companyId: A, companyRole: "member" });
    const nova = await w.signIn();
    expect(await w.api(nova, "POST", "/companies", { name: "Co", inviteCode: "inv_abcdefgh1234" })).toEqual({ status: 409, body: { error: { code: "CONFLICT", message: "You're already in a company." } } });
    expect(w.calls.filter((call) => call.path === "/v1/dev/company")).toEqual([]);
  });

  it("answers Code's outcomes in Cloud's fixed words, never Code's", async () => {
    const cases: Array<[number, unknown, number, string]> = [
      [403, { error: { code: "FORBIDDEN", message: "code inv_SECRET used by someone@x" } }, 403, "This access code can't be used. Ask the Rovara team for a new one."],
      [409, { error: { code: "CONFLICT", message: "member of org_zzz" } }, 409, "You're already in a company."],
      [429, { error: { code: "RATE_LIMITED", message: "slow down" } }, 429, "Too many tries. Wait an hour and try again."],
      [404, { error: { code: "NOT_FOUND", message: "route not found" } }, 501, "Creating a company isn't available yet."],
      [500, { error: { code: "X", message: "stack trace" } }, 503, "Your company couldn't be created right now. Try again in a moment."],
      [200, { companyId: B, companyRole: "member" }, 503, "Your company couldn't be created right now. Try again in a moment."],
      [200, { companyId: "acme", companyRole: "owner" }, 503, "Your company couldn't be created right now. Try again in a moment."],
    ];
    for (const [codeStatus, codeBody, status, message] of cases) {
      const w = world();
      w.setCreate(() => respond(codeStatus, codeBody));
      const answer = await w.api(await w.signIn(), "POST", "/companies", { name: "Co", inviteCode: "inv_abcdefgh1234" });
      expect({ codeStatus, status: answer.status, message: answer.body.error?.message }).toEqual({ codeStatus, status, message });
      expect(JSON.stringify(answer.body)).not.toMatch(/SECRET|someone|org_zzz|stack/u);
    }
  });
});

describe("joining from an invite link", () => {
  it("looks the invite up server-side: the company's name, and a single-use ticket in an HttpOnly cookie; the token is never echoed", async () => {
    const w = world();
    const { token } = await w.invite(A);
    const found = await w.lookUp(token);
    expect(found.status).toBe(200);
    expect(JSON.parse(found.body)).toEqual({ companyName: "Acme" });
    expect(found.headers["set-cookie"]).toMatch(/^__Host-rovara_cloud_join=[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}; HttpOnly; SameSite=Lax; Path=\/; Secure; Max-Age=600$/u);
    expect(JSON.stringify(found)).not.toContain(token);
  });

  it("answers the one sentence for an invite that can't be used: unknown, withdrawn, used, unconfirmed, expired, malformed", async () => {
    const w = world();
    const tokens = [
      "y".repeat(43), (await w.invite(A, { state: "revoked" })).token, (await w.invite(A, { state: "accepted" })).token, (await w.invite(A, { state: "unconfirmed" })).token,
      (await w.invite(A, { expiresAt: new Date(START - 1).toISOString() })).token, (await w.invite("not-a-company")).token, "short", 42, null,
    ];
    for (const token of tokens) {
      const answer = await w.lookUp(token);
      expect({ token, status: answer.status, body: JSON.parse(answer.body) as unknown, cookie: answer.headers["set-cookie"] }).toEqual({ token, status: 404, body: UNUSABLE, cookie: undefined });
    }
    const { token } = await w.invite(A);
    expect((await w.raw("POST", JOIN_PATH, { origin: ORIGIN, "content-type": "application/json" }, JSON.stringify({ invite: token, company: B }))).status).toBe(404);
  });

  it("never looks up a token that isn't one a link carries", async () => {
    const w = world();
    const looked: string[] = [];
    const real = w.store.inviteByToken.bind(w.store);
    w.store.inviteByToken = async (tokenHash: string) => { looked.push(tokenHash); return real(tokenHash); };
    for (const token of ["a".repeat(21), "a".repeat(129), `${"a".repeat(42)}=`, `${"a".repeat(42)}/`, `${"a".repeat(42)}.`, "a".repeat(43) + "\n"]) expect((await w.lookUp(token)).status).toBe(404);
    expect(looked).toEqual([]);
    expect((await w.lookUp("a".repeat(43))).status).toBe(404);
    expect(looked).toEqual([hash("a".repeat(43))]);
  });

  it("L4-SIGNIN: a join may carry the browser's remembered Slack workspace as a hint (checked), and the company still comes only from the ticket", async () => {
    const w = world();
    const first = await w.lookUp((await w.invite(A)).token);
    const hinted = new URL((await w.raw("GET", `/v1/auth/browser/authorize?join=1&company=${B}&slack_team=T0HINT0001`, { cookie: `__Host-rovara_cloud_join=${w.ticketOf(first)!}` })).headers.location!);
    expect(hinted.searchParams.get("slack_team")).toBe("T0HINT0001");
    expect(hinted.searchParams.getAll("company")).toEqual([A]);
    const second = await w.lookUp((await w.invite(A)).token);
    const bad = new URL((await w.raw("GET", "/v1/auth/browser/authorize?join=1&slack_team=T0HINT0001%26company%3Dorg_x", { cookie: `__Host-rovara_cloud_join=${w.ticketOf(second)!}` })).headers.location!);
    expect(bad.searchParams.has("slack_team")).toBe(false);
    expect(bad.searchParams.getAll("company")).toEqual([A]);
  });

  it("starts a join only from a ticket the lookup kept, never from another kind of pending sign-in under that name", async () => {
    const w = world();
    const { record } = await w.invite(A);
    const ticket = "t".repeat(43);
    await w.sessions.putPending(`join.${ticket}`, { verifier: "v", returnTo: "/app", at: START, invite: record.tokenHash });
    expect((await w.raw("GET", "/v1/auth/browser/authorize?join=1", { cookie: `__Host-rovara_cloud_join=${ticket}.${"k".repeat(43)}` })).headers.location).toBe("/app/join?unusable=1");
  });

  it("takes the lookup only from the app's own page: same origin, JSON", async () => {
    const w = world();
    const { token } = await w.invite(A);
    for (const headers of [{ "content-type": "application/json" }, { origin: "https://evil.example", "content-type": "application/json" }, { origin: "null", "content-type": "application/json" }, { origin: ORIGIN, "content-type": "text/plain" }]) {
      const answer = await w.lookUp(token, headers);
      expect({ headers, status: answer.status, cookie: answer.headers["set-cookie"] }).toEqual({ headers, status: 403, cookie: undefined });
    }
  });

  it("signs in through Code with the invite's company, chosen by Cloud's server from the ticket, never from the request", async () => {
    const w = world();
    const { token } = await w.invite(A);
    const ticket = w.ticketOf(await w.lookUp(token))!;
    const start = await w.raw("GET", `/v1/auth/browser/authorize?join=1&company=${B}&return_to=/app/admin`, { cookie: `__Host-rovara_cloud_join=${ticket}` });
    expect(start.status).toBe(302);
    const to = new URL(start.headers.location!);
    expect(to.origin + to.pathname).toBe(`${CODE}/v1/auth/authorize`);
    expect(to.searchParams.getAll("company")).toEqual([A]);
    expect(to.toString()).not.toContain(token);
    // AUTH-P1 (item 18): the ticket survives the sign-in it starts ("Sign in another way" starts another from it); it ends when the invite is taken, or after ten minutes.
    expect(start.headers["set-cookie"]).toMatch(/^__Host-rovara_cloud_signin_[A-Za-z0-9_-]{12}=[A-Za-z0-9_-]{43}; /u); // only the browser binding for the callback; the join cookie is kept
    expect((await w.raw("GET", "/v1/auth/browser/authorize?join=1", { cookie: `__Host-rovara_cloud_join=${ticket}` })).status).toBe(302);
    // The ordinary sign-in never sends a company, whatever the request says.
    expect(new URL((await w.raw("GET", `/v1/auth/browser/authorize?company=${B}`)).headers.location!).searchParams.has("company")).toBe(false);
  });

  it("sends a join to the one sentence with no ticket, a made-up one, an old one, or once the invite stopped being usable", async () => {
    const w = world();
    expect((await w.raw("GET", "/v1/auth/browser/authorize?join=1")).headers.location).toBe("/app/join?unusable=1");
    expect((await w.raw("GET", "/v1/auth/browser/authorize?join=1", { cookie: `__Host-rovara_cloud_join=${"z".repeat(43)}.${"k".repeat(43)}` })).headers.location).toBe("/app/join?unusable=1");
    const old = await w.invite(A);
    const oldTicket = w.ticketOf(await w.lookUp(old.token))!;
    w.advance(10 * 60_000 + 1);
    expect((await w.raw("GET", "/v1/auth/browser/authorize?join=1", { cookie: `__Host-rovara_cloud_join=${oldTicket}` })).headers.location).toBe("/app/join?unusable=1");
    const withdrawn = await w.invite(A);
    const ticket = w.ticketOf(await w.lookUp(withdrawn.token))!;
    await w.store.updateInvite({ ...withdrawn.record, state: "revoked", revision: 2 }, { revision: 1, state: "pending" });
    expect((await w.raw("GET", "/v1/auth/browser/authorize?join=1", { cookie: `__Host-rovara_cloud_join=${ticket}` })).headers.location).toBe("/app/join?unusable=1");
    expect(w.calls).toEqual([]);
  });

  const joinTo = async (w: ReturnType<typeof world>, companyId: string) => {
    const made = await w.invite(companyId);
    const start = await w.raw("GET", "/v1/auth/browser/authorize?join=1", { cookie: `__Host-rovara_cloud_join=${w.ticketOf(await w.lookUp(made.token))!}` });
    return { made, state: new URL(start.headers.location!).searchParams.get("state")! };
  };

  it("marks the invite taken once Code put the person in the invite's company by an invite, and lands in the app", async () => {
    const w = world();
    const { made, state } = await joinTo(w, A);
    w.setCompany({ companyId: A, companyRole: "member", companyName: "Acme", joinedByInvite: true });
    const back = await w.raw("GET", `/callback?code=c1&state=${state}`);
    expect(back.status).toBe(302);
    expect(back.headers.location).toBe("/app?joined=1");
    expect(back.headers["set-cookie"]).toMatch(/^rovara_cloud_session=/u);
    expect(await w.store.invite(A, made.record.inviteId)).toMatchObject({ state: "accepted", acceptedBy: NOVA });
    // Used: the link does nothing any more.
    expect((await w.lookUp(made.token)).status).toBe(404);
  });

  it("doesn't take the invite when Code put the person in another company (or none), and says the one sentence", async () => {
    for (const company of [{ companyId: B, companyRole: "owner", joinedByInvite: true }, { companyId: A, companyRole: "member" }, { companyId: A, companyRole: "member", joinedByInvite: "true" }, undefined]) {
      const w = world();
      const { made, state } = await joinTo(w, A);
      w.setCompany(company);
      expect((await w.raw("GET", `/callback?code=c1&state=${state}`)).headers.location).toBe("/app/join?unusable=1");
      expect(await w.store.invite(A, made.record.inviteId)).toMatchObject({ state: "pending" });
    }
  });

  it("shows Code's refusal of a join as the one sentence, never Code's words", async () => {
    const w = world();
    const { made, state } = await joinTo(w, A);
    const back = await w.raw("GET", `/callback?error=access_denied%20email%20nova%40example.com%20not%20preapproved&state=${state}`);
    expect({ status: back.status, location: back.headers.location }).toEqual({ status: 302, location: "/app/join?unusable=1" });
    expect(back.body).not.toContain("nova");
    expect(await w.store.invite(A, made.record.inviteId)).toMatchObject({ state: "pending" });
  });

  it("routes only exact email-proof refusals to fixed guidance; a forged discriminator never changes a successful callback", async () => {
    for (const [query, location] of [
      ["error=access_denied&invite_error=mismatch", "/app/join?email=mismatch"],
      ["error=access_denied&invite_error=unverified", "/app/join?email=unverified"],
      ["error=access_denied&invite_error=mismatch&invite_error=unverified", "/app/join?unusable=1"],
      ["error=access_denied&invite_error=unknown", "/app/join?unusable=1"],
      // A newer Code names "already in another company" on its own; today's words it as "not invited" (the generic page).
      ["error=access_denied&invite_error=elsewhere", "/app/join?problem=elsewhere"],
      ["error=access_denied&error_description=already%20a%20member%20of%20another%20company", "/app/join?problem=elsewhere"],
      ["error=access_denied&error_description=not%20invited", "/app/join?unusable=1"],
    ] as const) {
      const w = world();
      const { state } = await joinTo(w, A);
      const back = await w.raw("GET", `/callback?${query}&state=${state}&error_description=attacker%40example.test`);
      expect(back.headers.location).toBe(location);
      expect(back.body).not.toContain("attacker");
    }
    const w = world();
    const { state, made } = await joinTo(w, A);
    w.setCompany({ companyId: A, companyRole: "member", joinedByInvite: true });
    const success = await w.raw("GET", `/callback?code=c1&invite_error=mismatch&state=${state}`);
    expect(success.headers.location).toBe("/app?joined=1");
    expect(await w.store.invite(A, made.record.inviteId)).toMatchObject({ state: "accepted" });
  });

  it("never takes a join ticket as a sign-in's state", async () => {
    const w = world();
    const { token } = await w.invite(A);
    const ticket = w.ticketOf(await w.lookUp(token))!;
    // Even with a binding cookie for that very state (as if authorize had issued it), a join ticket is never a sign-in under way.
    const answer = await w.raw("GET", `/callback?code=c1&state=join.${ticket}`, { cookie: signInBindCookieFor(`join.${ticket}`) });
    expect(answer.status).toBe(302);expect(answer.headers.location).toBe("/app/sign-in?reason=timeout");
    expect(w.calls).toEqual([]);
  });
});

describe("an invite survives \"Sign in another way\" (AUTH-P1 item 18)", () => {
  const authorize = (w: ReturnType<typeof world>, cookie: string, query = "") => w.raw("GET", `/v1/auth/browser/authorize?join=1${query}`, { cookie: `__Host-rovara_cloud_join=${cookie}` });
  const stateOf = (answer: { headers: Record<string, string> }) => new URL(answer.headers.location!).searchParams.get("state")!;
  /** The browser binding the join sign-in set for the callback (AUTH-P1 review): a refusal is kept on the ticket only when it comes back to that browser. */
  const fromCookie = (started: { headers: Record<string, string> }) => (started.headers["set-cookie"] ?? "").split(";")[0]!;
  const refuse = (w: ReturnType<typeof world>, started: { headers: Record<string, string> }, extra = "", cookie = fromCookie(started)) =>
    w.rawElsewhere("GET", `/callback?error=access_denied&invite_error=mismatch${extra}&state=${stateOf(started)}`, cookie === "" ? {} : { cookie });
  const problem = (w: ReturnType<typeof world>, cookie: string | undefined) => w.raw("GET", JOIN_PROBLEM_PATH, cookie === undefined ? {} : { cookie: `__Host-rovara_cloud_join=${cookie}` });

  it("a wrong-email refusal keeps the ticket: the page reads both addresses (the invited one masked), and another way of signing in joins with the same ticket", async () => {
    const w = world();
    const { made } = { made: await w.invite(A) };
    const cookie = w.ticketOf(await w.lookUp(made.token))!;
    const first = await authorize(w, cookie, "&method=slack");
    const refused = await refuse(w, first, "&signed_in_email=sam%40gmail.example");
    // Only the fixed word is in the address: no address, no token.
    expect(refused.headers.location).toBe("/app/join?email=mismatch");
    expect(refused.headers["set-cookie"]).toMatch(/^__Host-rovara_cloud_signin_[A-Za-z0-9_-]{12}=; /u); // only the spent sign-in binding
    const said = await problem(w, cookie);
    expect({ status: said.status, body: JSON.parse(said.body) as unknown, cache: said.headers["cache-control"] }).toEqual({
      status: 200, body: { kind: "mismatch", companyName: "Acme", invitedEmail: "n***@example.com", signedInEmail: "sam@gmail.example" }, cache: "no-store",
    });
    expect(said.body).not.toContain("nova@example.com");
    expect(said.body).not.toContain(made.token);
    // Another way: the same ticket starts another sign-in (GitHub, with its account chooser), for the same invite and company only.
    const second = await authorize(w, cookie, "&method=github&prompt=select_account");
    expect(second.status).toBe(302);
    const to = new URL(second.headers.location!);
    expect({ company: to.searchParams.getAll("company"), method: to.searchParams.get("method"), prompt: to.searchParams.get("prompt") }).toEqual({ company: [A], method: "github", prompt: "select_account" });
    // The refusal belongs to the try that was refused: a new try starts with none.
    expect((await problem(w, cookie)).status).toBe(404);
    w.setCompany({ companyId: A, companyRole: "member", companyName: "Acme", joinedByInvite: true });
    const back = await w.raw("GET", `/callback?code=c1&state=${stateOf(second)}`);
    expect(back.headers.location).toBe("/app?joined=1");
    expect(await w.store.invite(A, made.record.inviteId)).toMatchObject({ state: "accepted", acceptedBy: NOVA });
    // The invite is taken: the ticket is gone with it.
    expect((await authorize(w, cookie)).headers.location).toBe("/app/join?unusable=1");
    expect((await problem(w, cookie)).status).toBe(404);
  });

  it("negative: a wrong person trying again in the same browser never takes the invite, however many other ways they try; the right person still can", async () => {
    const w = world();
    const made = await w.invite(A);
    const cookie = w.ticketOf(await w.lookUp(made.token))!;
    // Code refuses the wrong identity every time (nothing is spent there), so Code never says the sign-in joined by invite.
    for (const method of ["slack", "github"]) {
      const start = await authorize(w, cookie, `&method=${method}`);
      expect(start.status).toBe(302);
      const wrong = await refuse(w, start, "&signed_in_email=mallory%40evil.example");
      expect(wrong.headers.location).toBe("/app/join?email=mismatch");
      expect(await w.store.invite(A, made.record.inviteId)).toMatchObject({ state: "pending" });
    }
    // A sign-in that Code let through WITHOUT an invite join (it names the company by another door, or none) never takes the invite.
    for (const company of [undefined, { companyId: A, companyRole: "member" }, { companyId: B, companyRole: "member", joinedByInvite: true }]) {
      const start = await authorize(w, cookie);
      w.setCompany(company);
      const back = await w.raw("GET", `/callback?code=c1&state=${stateOf(start)}`);
      expect(back.headers.location).toBe("/app/join?unusable=1");
      expect(await w.store.invite(A, made.record.inviteId)).toMatchObject({ state: "pending" });
    }
    // The invited person, by another way, joins.
    const right = await authorize(w, cookie, "&method=github");
    w.setCompany({ companyId: A, companyRole: "member", companyName: "Acme", joinedByInvite: true });
    expect((await w.raw("GET", `/callback?code=c1&state=${stateOf(right)}`)).headers.location).toBe("/app?joined=1");
    expect(await w.store.invite(A, made.record.inviteId)).toMatchObject({ state: "accepted" });
  });

  it("negative: nothing is redeemable from another browser, or from a ticket of another invite, even after a refusal kept the ticket", async () => {
    const w = world();
    const a = await w.invite(A), b = await w.invite(B);
    const cookieA = w.ticketOf(await w.lookUp(a.token))!, cookieB = w.ticketOf(await w.lookUp(b.token))!;
    await refuse(w, await authorize(w, cookieA), "&signed_in_email=sam%40gmail.example");
    // Another browser has no cookie: no retry, no problem details.
    expect((await w.raw("GET", "/v1/auth/browser/authorize?join=1")).headers.location).toBe("/app/join?unusable=1");
    expect((await problem(w, undefined)).status).toBe(404);
    // A cookie naming a ticket that was never kept, or A's ticket with B's key part: no.
    expect((await authorize(w, `${"z".repeat(43)}.${"k".repeat(43)}`)).headers.location).toBe("/app/join?unusable=1");
    expect((await problem(w, `${"z".repeat(43)}.${"k".repeat(43)}`)).status).toBe(404);
    // Each ticket joins only its own invite's company.
    const toA = new URL((await authorize(w, cookieA)).headers.location!), toB = new URL((await authorize(w, cookieB)).headers.location!);
    expect([toA.searchParams.getAll("company"), toB.searchParams.getAll("company")]).toEqual([[A], [B]]);
    // A ticket's refusal is shown only to the cookie that holds the ticket: B's has none.
    expect((await problem(w, cookieB)).status).toBe(404);
  });

  it("negative: a kept ticket still ends ten minutes after the link was looked up (a retry does not extend it), and after a few tries", async () => {
    const w = world();
    const made = await w.invite(A);
    const cookie = w.ticketOf(await w.lookUp(made.token))!;
    w.advance(9 * 60_000);
    const late = await authorize(w, cookie);
    expect(late.status).toBe(302);
    await refuse(w, late);
    w.advance(61_000);
    expect((await authorize(w, cookie)).headers.location).toBe("/app/join?unusable=1");
    expect((await problem(w, cookie)).status).toBe(404);
    // Tries: JOIN_TICKET_TRIES sign-ins, then the one sentence (the invite is still pending: ask for the link again).
    const looped = await w.invite(A);
    const loopCookie = w.ticketOf(await w.lookUp(looped.token))!;
    for (let i = 0; i < JOIN_TICKET_TRIES; i += 1) expect((await authorize(w, loopCookie)).headers.location).toMatch(/^https:\/\/code\.example\.test\//u);
    expect((await authorize(w, loopCookie)).headers.location).toBe("/app/join?unusable=1");
    expect(await w.store.invite(A, looped.record.inviteId)).toMatchObject({ state: "pending" });
  });

  it("negative: a withdrawn or used invite ends the kept ticket too, and its refusal is no longer shown", async () => {
    const w = world();
    const made = await w.invite(A);
    const cookie = w.ticketOf(await w.lookUp(made.token))!;
    await refuse(w, await authorize(w, cookie), "&signed_in_email=sam%40gmail.example");
    expect((await problem(w, cookie)).status).toBe(200);
    await w.store.updateInvite({ ...made.record, state: "revoked", revision: 2 }, { revision: 1, state: "pending" });
    expect((await authorize(w, cookie)).headers.location).toBe("/app/join?unusable=1");
    expect((await problem(w, cookie)).status).toBe(404);
  });

  it("takes only a plain address as the one that signed in, and only on a mismatch; the refusal's words and the unverified and elsewhere kinds carry none", async () => {
    for (const [extra, expected] of [
      ["&signed_in_email=sam%40gmail.example", "sam@gmail.example"], ["&signed_in_email=sam%40gmail.example&signed_in_email=b%40c.example", "sam@gmail.example"],
      ["&signed_in_email=%3Cscript%3E%40x.example", undefined], ["&signed_in_email=a%20b%40x.example", undefined], ["&signed_in_email=%40x.example", undefined], ["&signed_in_email=" + "a".repeat(300) + "%40x.example", undefined], ["", undefined],
    ] as const) {
      const w = world();
      const cookie = w.ticketOf(await w.lookUp((await w.invite(A)).token))!;
      await refuse(w, await authorize(w, cookie), extra);
      const said = JSON.parse((await problem(w, cookie)).body) as { signedInEmail?: string };
      expect({ extra: extra.slice(0, 40), seen: said.signedInEmail }).toEqual({ extra: extra.slice(0, 40), seen: expected });
    }
    for (const kind of ["unverified", "elsewhere"]) {
      const w = world();
      const cookie = w.ticketOf(await w.lookUp((await w.invite(A)).token))!;
      const started = await authorize(w, cookie);
      await w.raw("GET", `/callback?error=access_denied&invite_error=${kind}&signed_in_email=sam%40gmail.example&state=${stateOf(started)}`, { cookie: fromCookie(started) });
      const said = JSON.parse((await problem(w, cookie)).body) as { kind: string; signedInEmail?: string };
      expect(said).toEqual({ kind, companyName: "Acme", invitedEmail: "n***@example.com" });
    }
  });

  it("passes only a known method and GitHub's chooser through a join, and the company still comes only from the ticket", async () => {
    const w = world();
    const cookie = w.ticketOf(await w.lookUp((await w.invite(A)).token))!;
    const to = new URL((await authorize(w, cookie, `&method=evil&prompt=login&company=${B}&return_to=/app/admin`)).headers.location!);
    expect({ method: to.searchParams.has("method"), prompt: to.searchParams.has("prompt"), company: to.searchParams.getAll("company") }).toEqual({ method: false, prompt: false, company: [A] });
  });

  it("review negative: a join sign-in link finished in ANOTHER browser never writes that browser's person onto the ticket (no email leak to the ticket's holder)", async () => {
    const w = world();
    // The attacker looks up their own invite and starts a join sign-in; they send the sign-in address to a victim, whose browser completes it as the victim (Code refuses: wrong email).
    const attacker = w.ticketOf(await w.lookUp((await w.invite(A)).token))!;
    // The victim's browser has no binding cookie, or a binding for some other sign-in: the callback is refused outright (SIGNIN-BIND), nothing about the victim is kept, and the attacker's sign-in is not spent.
    for (const cookie of ["", `__Host-rovara_cloud_signin_${"x".repeat(12)}=${"x".repeat(43)}`]) {
      const started = await authorize(w, attacker);
      expect(started.headers["set-cookie"]).toMatch(/^__Host-rovara_cloud_signin_[A-Za-z0-9_-]{12}=[A-Za-z0-9_-]{43}; HttpOnly; SameSite=Lax; Path=\/; Secure; Max-Age=1200$/u);
      const back = await refuse(w, started, "&signed_in_email=victim%40corp.example", cookie);
      expect(back.headers.location).toBe("/app/sign-in?reason=failed");
      expect(back.headers["set-cookie"]).toBeUndefined();
      expect((await problem(w, attacker)).status).toBe(404);
    }
    // (control) the same refusal arriving in the browser that started the sign-in is kept and shown there.
    await refuse(w, await authorize(w, attacker), "&signed_in_email=sam%40gmail.example");
    expect(JSON.parse((await problem(w, attacker)).body)).toMatchObject({ signedInEmail: "sam@gmail.example" });
  });

  it("logs no address of the person or the invite through a refused try", async () => {
    const w = world();
    const printed: string[] = [];
    const spy = vi.spyOn(console, "log").mockImplementation((...args: unknown[]) => { printed.push(args.map(String).join(" ")); });
    try {
      const cookie = w.ticketOf(await w.lookUp((await w.invite(A)).token))!;
      const refused = await refuse(w, await authorize(w, cookie), "&signed_in_email=sam%40gmail.example");
      await problem(w, cookie);
      expect(JSON.stringify({ logs: w.logs, printed, location: refused.headers.location })).not.toMatch(/sam@gmail|nova@example/u);
    } finally { spy.mockRestore(); }
  });
});

describe("joining with Code's invite secret (DEC 254h)", () => {
  /** Code's secret as Code mints it (fixed prefix, URL-safe, 192 bits). */
  const secretOf = () => `rvi_${randomBytes(24).toString("base64url")}`;
  /** A pending invite whose link carries Code's secret, kept as the invite route keeps it: only the secret's hash. */
  const secretInvite = async (w: ReturnType<typeof world>, companyId = A) => {
    const secret = secretOf();
    const { record } = await w.invite(companyId, { state: "unconfirmed", revision: 0 });
    const confirmed: InviteRecord = { ...record, state: "pending", tokenHash: hash(secret), codeSecret: true };
    await w.store.confirmInvite(record, confirmed);
    return { secret, record: confirmed };
  };
  /** Every pending sign-in and join ticket the handler keeps, as it keeps them. */
  const keptPending = (w: ReturnType<typeof world>) => {
    const kept: unknown[] = [];
    const real = w.sessions.putPending.bind(w.sessions);
    w.sessions.putPending = async (state, pending) => { kept.push({ state, pending }); return real(state, pending); };
    return kept;
  };
  const start = async (w: ReturnType<typeof world>, cookie: string) => w.raw("GET", "/v1/auth/browser/authorize?join=1", { cookie: `__Host-rovara_cloud_join=${cookie}` });

  it("sends `company` and Code's secret to Code's authorize, from the ticket; the store keeps the secret only sealed under the cookie's key", async () => {
    const w = world();
    const kept = keptPending(w);
    const { secret } = await secretInvite(w, A);
    const found = await w.lookUp(secret);
    expect({ status: found.status, body: JSON.parse(found.body) as unknown }).toEqual({ status: 200, body: { companyName: "Acme" } });
    const cookie = w.ticketOf(found)!;
    expect(cookie).not.toContain(secret);
    const begun = await start(w, cookie);
    const to = new URL(begun.headers.location!);
    expect(to.origin + to.pathname).toBe(`${CODE}/v1/auth/authorize`);
    expect(to.searchParams.getAll("company")).toEqual([A]);
    expect(to.searchParams.getAll("invite")).toEqual([secret]);
    // Neither the join ticket (kept again, counted, so "Sign in another way" can start another sign-in) nor the sign-in under way holds the secret readable; the sign-in holds only the invite's hash.
    expect(kept).toHaveLength(3);
    expect(JSON.stringify(kept)).not.toContain(secret);
    expect((kept[2] as { pending: { invite?: string; sealedSecret?: string } }).pending).toMatchObject({ invite: hash(secret) });
    expect((kept[2] as { pending: { sealedSecret?: string } }).pending.sealedSecret).toBeUndefined();
    expect(begun.headers["set-cookie"]).toMatch(/^__Host-rovara_cloud_signin_[A-Za-z0-9_-]{12}=[A-Za-z0-9_-]{43}; /u); // only the browser binding for the callback; the join cookie is kept
  });

  it("sends no `invite` to Code for an invite whose link is Cloud's own token (an older Code)", async () => {
    const w = world();
    const { token } = await w.invite(A);
    const to = new URL((await start(w, w.ticketOf(await w.lookUp(token))!)).headers.location!);
    expect(to.searchParams.getAll("company")).toEqual([A]);
    expect(to.searchParams.has("invite")).toBe(false);
  });

  it("goes to the one sentence when the ticket's key doesn't open its secret, or the secret it opens isn't the invite's", async () => {
    const w = world();
    const a = await secretInvite(w, A);
    const b = await secretInvite(w, B);
    // Another ticket's key.
    const [ticketA] = w.ticketOf(await w.lookUp(a.secret))!.split(".");
    const [, keyB] = w.ticketOf(await w.lookUp(b.secret))!.split(".");
    expect((await start(w, `${ticketA!}.${keyB!}`)).headers.location).toBe("/app/join?unusable=1");
    // A ticket naming B's invite but holding A's secret (sealed under its own key): never sent, never B's company.
    const { sealSecret } = await import("../../packages/cloud-server/src/onboarding-routes.js");
    const ticket = "t".repeat(43), key = "k".repeat(43);
    await w.sessions.putPending(`join.${ticket}`, { verifier: "", returnTo: "/app", at: START, invite: b.record.tokenHash, joinTicket: true, sealedSecret: sealSecret(a.secret, key, ticket) });
    expect((await start(w, `${ticket}.${key}`)).headers.location).toBe("/app/join?unusable=1");
    // A secret sealed for another ticket.
    const other = "u".repeat(43);
    await w.sessions.putPending(`join.${other}`, { verifier: "", returnTo: "/app", at: START, invite: a.record.tokenHash, joinTicket: true, sealedSecret: sealSecret(a.secret, key, ticket) });
    expect((await start(w, `${other}.${key}`)).headers.location).toBe("/app/join?unusable=1");
    // No secret at all on a ticket for a secret invite.
    const bare = "v".repeat(43);
    await w.sessions.putPending(`join.${bare}`, { verifier: "", returnTo: "/app", at: START, invite: a.record.tokenHash, joinTicket: true });
    expect((await start(w, `${bare}.${key}`)).headers.location).toBe("/app/join?unusable=1");
    expect(w.calls).toEqual([]);
  });

  it("two companies: a secret for A joins only A; Code's answer for B (or no invite join) never takes it", async () => {
    for (const [company, taken] of [
      [{ companyId: A, companyRole: "member", joinedByInvite: true }, true],
      [{ companyId: B, companyRole: "member", joinedByInvite: true }, false],
      [{ companyId: A, companyRole: "member" }, false],
      [{ companyId: A, companyRole: "member", joinedByInvite: false }, false],
    ] as const) {
      const w = world();
      const { secret, record } = await secretInvite(w, A);
      const begun = await start(w, w.ticketOf(await w.lookUp(secret))!);
      expect(new URL(begun.headers.location!).searchParams.get("company")).toBe(A);
      w.setCompany(company);
      const back = await w.raw("GET", `/callback?code=c1&state=${new URL(begun.headers.location!).searchParams.get("state")!}`);
      expect({ company, location: back.headers.location }).toEqual({ company, location: taken ? "/app?joined=1" : "/app/join?unusable=1" });
      expect((await w.store.invite(A, record.inviteId))!.state).toBe(taken ? "accepted" : "pending");
    }
  });

  it("leaks the secret nowhere after the link: not in logs, answers, cookies, Cloud's own redirects or the stored invite", async () => {
    const w = world();
    const printed: string[] = [];
    const spy = vi.spyOn(console, "log").mockImplementation((...args: unknown[]) => { printed.push(args.map(String).join(" ")); });
    try {
      const { secret, record } = await secretInvite(w, A);
      const found = await w.lookUp(secret);
      const begun = await start(w, w.ticketOf(found)!);
      w.setCompany({ companyId: A, companyRole: "member", joinedByInvite: true });
      const state = new URL(begun.headers.location!).searchParams.get("state")!;
      const back = await w.raw("GET", `/callback?code=c1&state=${state}`);
      // A join Code refused, on a fresh ticket from a second secret invite.
      const second = await secretInvite(w, A);
      const begunAgain = await start(w, w.ticketOf(await w.lookUp(second.secret))!);
      const refusedJoin = await w.raw("GET", `/callback?error=access_denied&state=${new URL(begunAgain.headers.location!).searchParams.get("state")!}`);
      expect(refusedJoin.headers.location).toBe("/app/join?unusable=1");
      expect(JSON.stringify({ ...begunAgain, headers: { ...begunAgain.headers, location: undefined } })).not.toContain(second.secret);
      const again = await w.lookUp(secret);
      const everything = JSON.stringify({ found, back, refusedJoin, again, logs: w.logs, printed, stored: await w.store.invite(A, record.inviteId), calls: w.calls });
      expect(everything).not.toContain(secret);
      // The only place after the link: Code's own authorize URL.
      expect(begun.headers.location!.startsWith(`${CODE}/v1/auth/authorize?`)).toBe(true);
      expect(JSON.stringify({ ...begun, headers: { ...begun.headers, location: undefined } })).not.toContain(secret);
    } finally {
      spy.mockRestore();
    }
  });

  it("keeps one link-token pattern for the server and the app", async () => {
    const { INVITE_LINK_TOKEN } = await import("../../packages/contracts/src/onboarding.js");
    const { LINK_TOKEN } = await import("../../packages/cloud-server/src/onboarding-routes.js");
    expect(LINK_TOKEN.source).toBe(INVITE_LINK_TOKEN.source);
    expect(LINK_TOKEN.flags).toBe(INVITE_LINK_TOKEN.flags);
  });
});

describe("self-service through the authenticated API", () => {
  it("refreshes a lost GitHub create result without a second write or an inferred allowance", async () => {
    const w = world(), cid = "org_plg1aaaaaaaaaaaaaaaa";
    Object.assign(w.store, { publicAccess: { network: async () => "ok", status: async () => "pending" } });
    vi.stubEnv("ROVARA_PUBLIC_SIGNUP", "on");
    vi.stubEnv("ROVARA_PUBLIC_GRANTS", "on");
    try {
      w.setCompany({ signInMethod: "github", githubSignup: true });
      const cookie = await w.signIn();
      w.setCreate(() => new Response("", { status: 200 }));
      w.setToken(() => {
        w.setCompany({ signInMethod: "github", companyId: cid, companyRole: "owner" });
        return respond(200, { access_token: "nova-token-2", refresh_token: "nova-refresh-2" });
      }, "nova-token-2");
      const answer = await w.api(cookie, "POST", "/companies", { mode: "github", name: "My workspace", requestId: randomUUID() });
      // The write itself stays unknown. Only the follow-up authenticated read can resume onboarding.
      expect(answer.status).toBe(503);
      expect(answer.body.error?.code).toBe("RUNTIME_UNAVAILABLE");
      expect(w.calls.filter(c => c.path === "/v1/auth/token")).toHaveLength(1);
      expect((await w.api(cookie, "GET", "/companies/eligibility")).body).toEqual({ state: "member" });
      expect(w.calls.filter(c => c.path === "/v1/dev/company")).toHaveLength(1);
      expect(await w.store.rovaraAiAllowance(cid)).toBeUndefined();
    } finally { vi.unstubAllEnvs(); }
  });
  it("requires server eligibility, trusted network, open capacity and one explicit request with no browser identity", async () => {
    const w = world();
    const request = { name: "My workspace", mode: "github", requestId: randomUUID() };
    const cookie = await w.signIn();
    const create = () => w.api(cookie, "POST", "/companies", request);
    const check = () => w.api(cookie, "GET", "/companies/eligibility");
    const network = vi.fn().mockResolvedValue("ok"), status = vi.fn().mockResolvedValue("pending");
    const cid = "org_plg1aaaaaaaaaaaaaaaa";
    Object.assign(w.store, { publicAccess: { network, status } });
    vi.stubEnv("ROVARA_PUBLIC_SIGNUP", "off");
    try {
      expect((await check()).body).toEqual({ state: "closed" });
      expect((await create()).status).toBe(503);
      vi.stubEnv("ROVARA_PUBLIC_SIGNUP", "on");
      vi.stubEnv("ROVARA_PUBLIC_GRANTS", "on");
      w.setCompany({ signInMethod: "slack", githubSignup: true });
      expect((await check()).body).toEqual({ state: "verify" });
      expect((await create()).status).toBe(403);
      w.setCompany({ signInMethod: "github", githubSignup: true });
      expect((await check()).body).toEqual({ state: "eligible" });
      expect((await w.api(cookie, "POST", "/companies", { ...request, githubUserId: 1 })).status).toBe(400);
      expect((await w.api(cookie, "POST", "/companies", { ...request, inviteCode: "operator-code" })).status).toBe(400);
      network.mockResolvedValueOnce("challenge").mockResolvedValueOnce("limited");
      expect((await create()).body.error?.code).toBe("VERIFY_NETWORK");
      expect((await create()).status).toBe(429);
      status.mockResolvedValueOnce("capacity");
      expect((await create()).status).toBe(503);
      expect(w.calls.some(c => c.path === "/v1/dev/company")).toBe(false);
      w.setCreate(() => respond(200, { companyId: cid, companyRole: "owner" }));
      expect((await create()).body).toMatchObject({ companyId: cid });
      expect(w.calls.filter(c => c.path === "/v1/dev/company").map(c => c.body)).toEqual([request]);
      expect(await w.store.rovaraAiAllowance(cid)).toBeUndefined();
      expect(network.mock.calls[0]?.[0]).toMatch(/^[a-f0-9]{64}$/u);
    } finally { vi.unstubAllEnvs(); }
  });
});
