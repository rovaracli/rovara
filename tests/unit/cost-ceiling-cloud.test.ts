// Cost controls on Cloud (owner decisions 2026-12-06, Code PR 1923): the month's alerts at 80% and 100% (once each per month), the forecast on the spending read, the company's default task limit (company owner only),
// and the hard stop per task that must leave room for what "Keep going" may approve. Through the real handler with a fake Code that answers only the access check, as company-routes.test.ts does.
import { describe, expect, it } from "vitest";
import {
  CodeClient, LocalCloudAuditStore, LocalCompanyStore, LocalSessionStore, LocalWorkSessionStore, createCloudHandler, defaultCompanySettings, taskStopHoldsRaises, type CloudRequest, type CompanyBudgets,
} from "../../packages/cloud-server/src/index.js";

const ORIGIN = "https://cloud.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa";
const MICROS = 1_000_000;
const ROLES = { oz: "owner", ada: "admin", cal: "member" } as const;
const ID = (who: keyof typeof ROLES) => (who === "oz" ? "7" : who === "ada" ? "a" : "c").repeat(64);

function world(start = "2026-12-10T12:00:00.000Z", limitUsd: number | null = 100) {
  let clock = Date.parse(start);
  const tokens = new Map<string, keyof typeof ROLES>();
  const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const who = tokens.get(((init?.headers as Record<string, string> | undefined)?.authorization ?? "").replace(/^Bearer /u, ""));
    if (who === undefined) return respond(401, { error: { code: "AUTH_REQUIRED" } });
    if (url.pathname === "/v1/dev/access") return respond(200, { developerId: ID(who), displayName: who, administrator: false, projects: [], notices: [], companyId: A, companyRole: ROLES[who] });
    return respond(404, {});
  }) as typeof fetch;
  const sessions = new LocalSessionStore(undefined, { now: () => clock, environment: {} });
  const client = new CodeClient({ baseUrl: "https://code.example.test", clientId: "rovara-cloud", clientSecret: "secret", redirectUri: `${ORIGIN}/callback`, scopes: "", fetch: fetchImpl });
  const store = new LocalCompanyStore();
  const audit = new LocalCloudAuditStore(undefined, {});
  /** What the gateway's meter says the month has used (spent and held), in dollars. */
  const meter = { spent: 0, held: 0 };
  const handler = createCloudHandler({
    client, store: sessions, org: { orgId: "rovara", name: "Rovara", plan: "cloud" }, callbackPath: "/callback", secureCookies: false, work: new LocalWorkSessionStore(), origin: ORIGIN,
    company: { store, log: () => undefined, peopleSpend: {
      companyMonth: async () => ({ spentMicros: meter.spent * MICROS, reservedMicros: meter.held * MICROS, committed: (meter.spent + meter.held) * MICROS }),
      monthSpend: async () => new Map(),
    } },
    now: () => new Date(clock), log: () => undefined, audit,
  });
  let n = 0;
  const signIn = async (who: keyof typeof ROLES) => {
    n += 1;
    const nowS = Math.floor(clock / 1000), enc = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
    const token = `${enc({ alg: "RS256", typ: "JWT" })}.${enc({ sub: ID(who), iat: nowS, exp: nowS + 3600, jti: String(n) })}.c2ln`;
    tokens.set(token, who);
    const cookie = `cookie-${String(n)}`;
    await sessions.create(cookie, { accessToken: token, access: { developerId: ID(who), displayName: who, administrator: false, projects: [], notices: [] }, csrf: `csrf-${cookie}`, signedInAt: new Date(clock).toISOString() });
    return { cookie };
  };
  const call = async (as: { cookie: string }, method: string, path: string, body?: unknown) => {
    const request: CloudRequest = { method, path: `/v1/web${path}`, query: new URLSearchParams(), headers: { cookie: `rovara_cloud_session=${as.cookie}`, "x-rovara-csrf": `csrf-${as.cookie}`, "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) };
    const answer = await handler(request);
    return { status: answer!.status, body: JSON.parse(answer!.body) as Record<string, unknown> };
  };
  const seed = async (budgets: Partial<CompanyBudgets> = {}) => {
    const base = defaultCompanySettings();
    await store.putSettings(A, { ...base, budgets: { ...base.budgets, companyMonthlyUsdMicros: limitUsd === null ? null : limitUsd * MICROS, ...budgets } }, 0, "seed", new Date(clock).toISOString());
  };
  const alerts = async () => (await audit.read(A, { max: 100 })).rows.filter((row) => row.action === "company.budget.alert").map((row) => row.detail).reverse();
  return { call, signIn, seed, meter, store, audit, alerts, advance: (ms: number) => { clock += ms; } };
}

describe("the month's alerts at 80% and 100%", () => {
  it("fire once each: nothing below 80%, one at 80%, one more at 100%, and reading again writes nothing", async () => {
    const w = world(); await w.seed();
    const ada = await w.signIn("ada");
    w.meter.spent = 79;
    await w.call(ada, "GET", "/org/spend");
    expect(await w.alerts()).toEqual([]);
    w.meter.spent = 80;
    for (let i = 0; i < 3; i += 1) await w.call(ada, "GET", "/org/spend");
    expect(await w.alerts()).toEqual([`level=80 month=2026-12 spent=${String(80 * MICROS)} limit=${String(100 * MICROS)}`]);
    w.meter.spent = 90;
    await w.call(ada, "GET", "/org/spend");
    expect(await w.alerts()).toHaveLength(1);
    w.meter.spent = 100;
    for (let i = 0; i < 3; i += 1) await w.call(ada, "GET", "/org/spend");
    expect(await w.alerts()).toEqual([expect.stringContaining("level=80"), `level=100 month=2026-12 spent=${String(100 * MICROS)} limit=${String(100 * MICROS)}`]);
    w.meter.spent = 150;
    await w.call(ada, "GET", "/org/spend");
    expect(await w.alerts()).toHaveLength(2);
  });

  it("a jump past both levels earns both, each once, even when several reads race", async () => {
    const w = world(); await w.seed();
    const oz = await w.signIn("oz");
    w.meter.spent = 60; w.meter.held = 70;
    await Promise.all([1, 2, 3, 4, 5].map(() => w.call(oz, "GET", "/org/spend")));
    const rows = (await w.audit.read(A, { max: 100 })).rows.filter((row) => row.action === "company.budget.alert");
    expect(rows.map((row) => row.detail?.slice(0, 8)).sort()).toEqual(["level=10", "level=80"]);
    expect(rows.every((row) => row.actor.type === "system" && row.subject === "monthly_limit:2026-12")).toBe(true);
  });

  it("any member's work-list banner read raises the alert too, so it does not wait for an admin to open the page; a new month alerts again", async () => {
    const w = world(); await w.seed();
    const cal = await w.signIn("cal");
    w.meter.spent = 85;
    expect(await w.call(cal, "GET", "/org/budget-status")).toMatchObject({ status: 200, body: { usedUp: false } });
    expect(await w.alerts()).toHaveLength(1);
    // The member sees no figure and cannot read the audit; the alert lands where only owners and admins read it.
    expect((await w.call(cal, "GET", "/org/spend")).status).toBe(403);
    w.advance(25 * 86_400_000);
    const later = await w.signIn("cal");
    await w.call(later, "GET", "/org/budget-status");
    expect(await w.alerts()).toEqual([expect.stringContaining("month=2026-12"), expect.stringContaining("month=2027-01")]);
  });

  it("a company that saved no monthly limit is alerted against the $500 default", async () => {
    const w = world("2026-12-10T12:00:00.000Z", null); await w.seed();
    const ada = await w.signIn("ada");
    w.meter.spent = 399;
    await w.call(ada, "GET", "/org/spend");
    expect(await w.alerts()).toEqual([]);
    w.meter.spent = 400;
    await w.call(ada, "GET", "/org/spend");
    expect(await w.alerts()).toEqual([`level=80 month=2026-12 spent=${String(400 * MICROS)} limit=${String(500 * MICROS)}`]);
  });
});

describe("the month's forecast on the spending read", () => {
  it("carries the projected total and the day the limit is reached at this pace", async () => {
    const w = world("2026-12-11T00:00:00.000Z"); await w.seed();
    const ada = await w.signIn("ada");
    // $50 in the 10 days gone is $5 a day: the month (31 days) ends at $155, and $100 is reached 10 days from now.
    w.meter.spent = 50;
    const read = await w.call(ada, "GET", "/org/spend");
    expect(read.status).toBe(200);
    expect(read.body["monthlyForecast"]).toEqual({ projectedUsd: 155, dailyRateUsd: 5, daysLeft: 21, runsOutOn: "2026-12-21" });
    expect(read.body["runsOutOn"]).toBe("2026-12-21");
    w.meter.spent = 10;
    const slow = await w.call(ada, "GET", "/org/spend");
    expect(slow.body["monthlyForecast"]).toEqual({ projectedUsd: 31, dailyRateUsd: 1, daysLeft: 21 });
    expect(slow.body).not.toHaveProperty("runsOutOn");
  });
});

describe("the company's default task limit", () => {
  it("is read by an owner or admin, never a member; the owner's save is audited with the figure before and after", async () => {
    const w = world(); await w.seed();
    const oz = await w.signIn("oz"), ada = await w.signIn("ada"), cal = await w.signIn("cal");
    expect((await w.call(cal, "GET", "/org/task-limit")).status).toBe(403);
    const first = await w.call(ada, "GET", "/org/task-limit");
    expect(first.body).toMatchObject({ canChange: false, defaultUsd: null, ceilingUsd: 10, bootstrapUsd: 10, keepGoingStepUsd: 5, ownerUpToUsd: 20, hardStopUsd: null, hardStopHoldsRaises: true, version: 1 });
    const saved = await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd: 30 });
    expect(saved).toMatchObject({ status: 200, body: { canChange: true, defaultUsd: 30, ceilingUsd: 30, keepGoingStepUsd: 15, ownerUpToUsd: 60, version: 2 } });
    expect((await w.audit.read(A, { max: 50 })).rows.filter((row) => row.action === "company.task_limit.changed").map((row) => [row.subject, row.detail, row.actor.developerId])).toEqual([["task_limit:company", "scope=company beforeUsd=null afterUsd=30", ID("oz")]]);
    // Lowering it again, and back to none (the $10 bootstrap), are saved too.
    expect((await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 2, defaultUsd: 8 })).body).toMatchObject({ defaultUsd: 8, ceilingUsd: 8, keepGoingStepUsd: 5 });
    expect((await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 3, defaultUsd: null })).body).toMatchObject({ defaultUsd: null, ceilingUsd: 10 });
  });

  it("is a company owner's alone: an admin and a member are refused, on the editor and on the settings route, and nothing changes", async () => {
    const w = world(); await w.seed();
    const ada = await w.signIn("ada"), cal = await w.signIn("cal");
    const refused = await w.call(ada, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd: 30 });
    expect(refused).toMatchObject({ status: 403, body: { error: { code: "FORBIDDEN", message: "Only a company owner can change the company's default task limit." } } });
    expect((await w.call(cal, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd: 30 })).status).toBe(403);
    // The settings route carries the same field: an admin who tries to change it there is refused with the same words.
    const settings = (await w.call(ada, "GET", "/org/settings")).body["settings"] as { budgets: Record<string, unknown> };
    const viaSettings = await w.call(ada, "PUT", "/org/settings", { expectedVersion: 1, settings: { ...settings, budgets: { ...settings.budgets, taskDefaultUsdMicros: 30 * MICROS } } });
    expect(viaSettings).toMatchObject({ status: 403, body: { error: { message: "Only a company owner can change the company's default task limit." } } });
    // An admin's other budget changes are as before, and keep the saved default as it was.
    expect((await w.call(ada, "GET", "/org/task-limit")).body["defaultUsd"]).toBeNull();
    expect((await w.audit.read(A, { max: 50 })).rows.filter((row) => row.action === "company.task_limit.changed")).toEqual([]);
  });

  it("refuses an amount that is not dollars above 0 and up to $1,000, a stale version, and a body with anything else", async () => {
    const w = world(); await w.seed();
    const oz = await w.signIn("oz");
    for (const defaultUsd of [0, -1, 1000.01, 5.123, "5", 1e9, true]) expect((await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd })).status).toBe(400);
    expect((await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd: 5, extra: 1 })).status).toBe(400);
    expect((await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 9, defaultUsd: 5 })).status).toBe(409);
    expect((await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd: 1000 })).status).toBe(200);
  });
});

describe("the gateway's hard stop per task allows an approved raise", () => {
  it("holds when there is no stop, or it is at least twice the limit a task starts with; a stop below that is what the page warns about", () => {
    const stop = (taskUsdMicros: number | null, taskDefaultUsdMicros?: number | null) => taskStopHoldsRaises({ taskUsdMicros, ...(taskDefaultUsdMicros === undefined ? {} : { taskDefaultUsdMicros }) });
    expect(stop(null)).toBe(true);
    expect(stop(20 * MICROS)).toBe(true);
    expect(stop(19.99 * MICROS)).toBe(false);
    expect(stop(59 * MICROS, 30 * MICROS)).toBe(false);
    expect(stop(60 * MICROS, 30 * MICROS)).toBe(true);
  });

  it("the default cannot be set so that the stop would refuse what its owner may approve, and the stop cannot be lowered below it", async () => {
    const w = world(); await w.seed({ taskUsdMicros: 25 * MICROS });
    const oz = await w.signIn("oz"), ada = await w.signIn("ada");
    expect((await w.call(ada, "GET", "/org/task-limit")).body).toMatchObject({ hardStopUsd: 25, hardStopHoldsRaises: true });
    // $13 would let an owner raise a task to $26, past the $25 stop: refused, so the raise would never be stopped at the gateway.
    const refused = await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd: 13 });
    expect(refused).toMatchObject({ status: 409, body: { error: { code: "CONFLICT" } } });
    expect((await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd: 12.5 })).status).toBe(200);
    const settings = (await w.call(ada, "GET", "/org/settings")).body as { version: number; settings: { budgets: Record<string, unknown> } };
    const lowered = await w.call(ada, "PUT", "/org/settings", { expectedVersion: settings.version, settings: { ...settings.settings, budgets: { ...settings.settings.budgets, taskUsdMicros: 24 * MICROS } } });
    expect(lowered).toMatchObject({ status: 409, body: { error: { code: "CONFLICT" } } });
    expect((await w.call(ada, "GET", "/org/task-limit")).body).toMatchObject({ hardStopUsd: 25, hardStopHoldsRaises: true });
  });
});
