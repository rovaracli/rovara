// Cost controls on Cloud (owner decisions 2026-12-06, Code PR 1923 as merged): the forecast on the spending read, the company's default task limit (company owner only) and the hard cap per task that no raise passes.
// The 80% and 100% monthly alerts are NOT here: Code did not ship their trigger, so Cloud sends none (pinned below). Through the real handler with a fake Code that answers only the access check, as company-routes.test.ts does.
import { describe, expect, it } from "vitest";
import {
  CodeClient, LocalCloudAuditStore, LocalCompanyStore, LocalSessionStore, LocalWorkSessionStore, defaultCompanySettings, loosens, validateCompanySettings, type CloudRequest, type CompanyBudgets,
} from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";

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
  return { call, signIn, seed, meter, store, audit, advance: (ms: number) => { clock += ms; } };
}

describe("the month's alerts at 80% and 100%", () => {
  it("are left out: Code shipped the rule but not the company notice that carries them, so no read writes an alert record and nothing is sent", async () => {
    const w = world(); await w.seed();
    const ada = await w.signIn("ada"), cal = await w.signIn("cal");
    for (const spent of [80, 100, 150]) {
      w.meter.spent = spent;
      await w.call(ada, "GET", "/org/spend");
      await w.call(cal, "GET", "/org/budget-status");
    }
    expect((await w.audit.read(A, { max: 100 })).rows.filter((row) => row.action.includes("alert"))).toEqual([]);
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
    expect(first.body).toMatchObject({ canChange: false, defaultUsd: null, ceilingUsd: 10, bootstrapUsd: 10, keepGoingStepUsd: 5, hardCapUsd: null, version: 1 });
    const saved = await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd: 30 });
    expect(saved).toMatchObject({ status: 200, body: { canChange: true, defaultUsd: 30, ceilingUsd: 30, keepGoingStepUsd: 15, version: 2 } });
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

describe("the company's hard cap per task", () => {
  it("is read with the limit, and a default is never above it: the cap is the most any raise reaches, so a default over it is refused", async () => {
    const w = world(); await w.seed({ taskUsdMicros: 25 * MICROS });
    const oz = await w.signIn("oz"), ada = await w.signIn("ada");
    expect((await w.call(ada, "GET", "/org/task-limit")).body).toMatchObject({ hardCapUsd: 25 });
    const refused = await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd: 25.01 });
    expect(refused).toMatchObject({ status: 409, body: { error: { code: "CONFLICT", message: "The default task limit can't be above the company's hard cap per task. Choose a lower default, or raise the hard cap first." } } });
    // A default equal to the cap is allowed, and so is one well under it: a raise is not refused at the cap, it is offered only the room left.
    expect((await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 1, defaultUsd: 25 })).status).toBe(200);
    expect((await w.call(oz, "PUT", "/org/task-limit", { expectedVersion: 2, defaultUsd: 12.5 })).status).toBe(200);
  });

  it("cannot be lowered below the default a company saved, and a default is no cap itself (no hard cap at all is fine)", async () => {
    const w = world(); await w.seed({ taskDefaultUsdMicros: 30 * MICROS });
    const ada = await w.signIn("ada");
    const settings = (await w.call(ada, "GET", "/org/settings")).body as { version: number; settings: { budgets: Record<string, unknown> } };
    const lowered = await w.call(ada, "PUT", "/org/settings", { expectedVersion: settings.version, settings: { ...settings.settings, budgets: { ...settings.settings.budgets, taskUsdMicros: 29 * MICROS } } });
    expect(lowered.status).toBe(400);
    expect((await w.call(ada, "GET", "/org/task-limit")).body).toMatchObject({ defaultUsd: 30, hardCapUsd: null });
    const check = validateCompanySettings({ ...defaultCompanySettings(), budgets: { ...settings.settings.budgets, taskUsdMicros: 30 * MICROS } });
    expect(check.ok).toBe(true);
  });

  it("a change of the default alone is not a loosening (a company owner decides it and the change is audited), whichever way it goes", () => {
    const base = defaultCompanySettings();
    const withDefault = (taskDefaultUsdMicros: number | null) => ({ ...base, budgets: { ...base.budgets, taskDefaultUsdMicros } });
    expect(loosens(withDefault(10 * MICROS), withDefault(30 * MICROS))).toBe(false);
    expect(loosens(withDefault(5 * MICROS), withDefault(null))).toBe(false);
    // The caps beside it still loosen as before.
    expect(loosens(base, { ...base, budgets: { ...base.budgets, taskUsdMicros: 5 * MICROS } })).toBe(false);
    expect(loosens({ ...base, budgets: { ...base.budgets, taskUsdMicros: 5 * MICROS } }, base)).toBe(true);
  });
});
