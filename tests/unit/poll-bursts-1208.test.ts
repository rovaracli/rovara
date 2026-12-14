// Beta 2026-12-08: one open tab of a server without live updates ticked every minute and re-read every active query at once (about 63 Cloud requests, about 165 Code calls in 3 to 4 seconds),
// which broke API Gateway's throttle in front of Code (about 15% of calls answered 429). Server side of the fix, over Cloud's real handler and a pretend Code that counts what reaches it:
//   (c) Code's access answer is kept per login for ACCESS_TTL_MS: hit, expiry, and cleared by a sign-out, a write and a "fresh" ask; never kept without a company;
//   (d) Home, Live and the overview keep their task list and whole-task reads for a minute; whole-task reads are capped; the Work list still sees changes within 12 s;
//   (e) a throttled read's second try waits a random 300 to 1500 ms and draws on a small allowance shared by the whole client, so a burst does not double;
//   and the calls one tick makes, before (every active query) and after (the listed few). Run on the earlier tree, the "every active query" line prints the "before" number.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CodeClient, CodeError, NOT_IN_COMPANY, LocalSessionStore, LocalWorkSessionStore, type CloudRequest, type CodeSession, type WorkSession } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { ACCESS_TTL_MS, TASK_LIST_ENTRIES_MAX, TASK_LIST_LONG_TTL_MS, TASK_LIST_TTL_MS, UNLISTED_TASK_READS_MAX, WHOLE_TASK_READS_MAX } from "../../packages/cloud-server/src/task-list-cache.js";
import { BUSY_RETRY_BUDGET } from "../../packages/cloud-server/src/code-client.js";

type Obj = Record<string, unknown>;
interface Answer { status: number; body: unknown; headers?: Record<string, string> }
interface Call { method: string; path: string; search: string; who: string }
type Code = (call: Call) => Answer | Promise<Answer> | undefined;

const CODE = "https://code.example.test", ORIGIN = "https://cloud.example.test";
const NOW = Date.UTC(2026, 11, 8, 12);
const ADA = "a".repeat(64), CO_A = "org_aaaaaaaaaaaaaaaaaaaa";
const PROJECTS = ["payments", "billing", "search"];
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const sid = (n: number) => `ses_${String(n).padStart(20, "0")}`;
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const reply = (answer: Answer) => new Response(JSON.stringify(answer.body), { status: answer.status, headers: { "content-type": "application/json", ...answer.headers } });
const row = (n: number, over: Obj = {}) => ({ taskId: uuid(n), title: `Task ${String(n)}`, project: PROJECTS[n % PROJECTS.length], status: "RUNNING", shared: false, createdAt: "2026-12-08T10:00:00.000Z", updatedAt: "2026-12-08T11:00:00.000Z", workflow: { stage: "BUILD", state: "RUNNING", revision: 1 }, ...over });
const access = (over: Obj = {}) => ({ developerId: ADA, displayName: "ada", administrator: false, companyId: CO_A, companyRole: "owner", projects: PROJECTS.map((name) => ({ name, access: "developer" })), notices: [], ...over });

/** Cloud's real handler over a pretend Code. `state.access` is what Code answers to the access check right now. */
function setUp(code: Code, options: { sessions?: number; client?: Obj } = {}) {
  const calls: Call[] = [];
  const state = { access: access() as Obj | (() => Obj) };
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const call: Call = { method: init?.method ?? "GET", path: url.pathname, search: url.search, who: "ada" };
    calls.push(call);
    if (url.pathname === "/v1/auth/token") return reply({ status: 400, body: { error: "invalid_grant" } });
    if (url.pathname === "/v1/dev/access") return reply({ status: 200, body: typeof state.access === "function" ? state.access() : state.access });
    return reply((await code(call)) ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } });
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const work = new LocalWorkSessionStore();
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "", fetch: fetchImpl, busyBackoffMs: () => 0, ...options.client });
  const handler = createCloudHandler({ client, store, work, origin: ORIGIN, org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date(NOW) });
  const signIn = async (login = "csrf") => {
    const token = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ sub: "ada", iat: NOW / 1000, exp: NOW / 1000 + 3600, jti: `ada-${login}` })}.c2ln`;
    for (let n = 1; n <= (options.sessions ?? 0); n += 1) if (await work.get(sid(n)) === undefined) {
      const record: WorkSession = { sessionId: sid(n), taskId: uuid(n), project: PROJECTS[n % PROJECTS.length]!, startedBy: { developerId: ADA, name: "Ada" }, owner: { developerId: ADA, name: "Ada" }, createdAt: "2026-12-08T10:00:00.000Z", revision: 1 };
      await work.put(record);
    }
    const session: CodeSession = { accessToken: token, refreshToken: "r-ada", csrf: login, signedInAt: new Date(NOW).toISOString(), access: access() };
    await store.create(`cookie-${token}`, session);
    return { cookie: `rovara_cloud_session=cookie-${token}`, "x-rovara-csrf": login, origin: ORIGIN };
  };
  const send = async (method: string, target: string, headers: Record<string, string>, body?: unknown) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: { ...headers, "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) };
    const answered = (await handler(request))!;
    return { status: answered.status, body: JSON.parse(answered.body || "{}") as Obj & { error?: { code: string; message: string } } };
  };
  const count = (test: (call: Call) => boolean) => calls.filter(test).length;
  return {
    send, signIn, calls, state, client, store, count,
    accessReads: () => count((call) => call.path === "/v1/dev/access"),
    lists: () => count((call) => call.method === "GET" && call.path === "/v1/dev/tasks"),
    taskReads: () => count((call) => call.method === "GET" && /^\/v1\/dev\/tasks\/[0-9a-f-]{36}$/u.test(call.path)),
  };
}

/** A Code that lists `rows`, answers each task read as `whole`, and the project reads Home's screens make. */
const codeOf = (rows: Obj[], whole: (n: number) => Obj = (n) => row(n)): Code => (call) => {
  if (call.method === "GET" && call.path === "/v1/dev/tasks") return { status: 200, body: { tasks: rows } };
  const task = /^\/v1\/dev\/tasks\/([0-9a-f-]{36})$/u.exec(call.path);
  if (call.method === "GET" && task !== null) return { status: 200, body: { task: whole(Number(task[1]!.slice(-12))) } };
  const project = /^\/v1\/dev\/client\/projects\/([^/]+)$/u.exec(call.path);
  if (call.method === "GET" && project !== null) return { status: 200, body: { name: project[1], latestRevision: 1, access: "developer", repositories: [] } };
  if (call.method === "GET" && call.path.endsWith("/setup-status")) return { status: 200, body: {} };
  if (call.method === "GET" && call.path.endsWith("/environment")) return { status: 200, body: {} };
  return undefined;
};

describe("the access check is kept per login (c)", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(NOW); });
  afterEach(() => { vi.useRealTimers(); });

  it("hit: twelve reads of one login ask Code's access check once, and reads made together share the one in flight", async () => {
    const w = setUp(codeOf([]));
    const ada = await w.signIn();
    await Promise.all(Array.from({ length: 6 }, () => w.send("GET", "/v1/web/nav", ada)));
    for (let n = 0; n < 6; n += 1) expect((await w.send("GET", "/v1/web/nav", ada)).status).toBe(200);
    expect(w.accessReads()).toBe(1);
  });

  it("expiry: after ACCESS_TTL_MS the next read asks again, and a role Code changed meanwhile is read then (the longest a change made elsewhere is missed)", async () => {
    const w = setUp(codeOf([]));
    const ada = await w.signIn();
    expect(ACCESS_TTL_MS).toBeLessThanOrEqual(30_000);
    await w.send("GET", "/v1/web/nav", ada);
    w.state.access = access({ companyRole: "member" });
    vi.setSystemTime(NOW + ACCESS_TTL_MS - 1);
    await w.send("GET", "/v1/web/nav", ada);
    expect(w.accessReads()).toBe(1);
    vi.setSystemTime(NOW + ACCESS_TTL_MS + 1);
    await w.send("GET", "/v1/web/nav", ada);
    expect(w.accessReads()).toBe(2);
  });

  it("a person Code stops naming a company for is refused at the latest ACCESS_TTL_MS later, and Code is never let off a check meanwhile (a write is still sent as them)", async () => {
    const w = setUp(codeOf([]));
    const ada = await w.signIn();
    expect((await w.send("GET", "/v1/web/org/members", ada)).body).not.toEqual(NOT_IN_COMPANY.body);
    w.state.access = access({ companyId: undefined, companyRole: undefined });
    vi.setSystemTime(NOW + ACCESS_TTL_MS - 1);
    expect((await w.send("GET", "/v1/web/org/members", ada)).body).not.toEqual(NOT_IN_COMPANY.body);
    vi.setSystemTime(NOW + ACCESS_TTL_MS + 1);
    const after = await w.send("GET", "/v1/web/org/members", ada);
    expect(after.status).toBe(NOT_IN_COMPANY.status);
    expect(after.body).toEqual(NOT_IN_COMPANY.body);
    // Not kept: the next read asks Code again at once.
    const reads = w.accessReads();
    await w.send("GET", "/v1/web/org/members", ada);
    expect(w.accessReads()).toBe(reads + 1);
  });

  it("invalidation on sign-out: the same login signing in again asks Code again", async () => {
    const w = setUp(codeOf([]));
    const ada = await w.signIn();
    await w.send("GET", "/v1/web/nav", ada);
    expect(w.accessReads()).toBe(1);
    expect((await w.send("POST", "/v1/auth/browser/sign-out", ada)).status).toBe(204);
    const again = await w.signIn();
    await w.send("GET", "/v1/web/nav", again);
    expect(w.accessReads()).toBe(2);
  });

  it("invalidation on a write: a role or membership changed through Cloud is read at once", async () => {
    const w = setUp(codeOf([]));
    const ada = await w.signIn();
    const session = (await w.store.get(`cookie-${(ada.cookie.split("=")[1] ?? "").replace(/^cookie-/u, "")}`))!;
    await w.client.access(session, { cache: true });
    await w.client.access(session, { cache: true });
    expect(w.accessReads()).toBe(1);
    await w.client.json(session, "/v1/dev/client/projects/payments/members/x", { method: "PUT" }).catch(() => undefined);
    await w.client.access(session, { cache: true });
    expect(w.accessReads()).toBe(2);
  });

  it("a role change made through Cloud clears what a page read kept: the next page read shows the new role", async () => {
    const w = setUp(codeOf([]));
    const ada = await w.signIn();
    await w.send("GET", "/v1/web/nav", ada);
    w.state.access = access({ companyRole: "member" });
    // The change goes through Cloud (a write to Code): it clears the kept answer, so the page read after it asks Code.
    await w.send("PUT", "/v1/web/projects/payments/members/someone", ada, { role: "contributor" });
    const reads = w.accessReads();
    await w.send("GET", "/v1/web/nav", ada);
    expect(w.accessReads()).toBe(reads + 1);
  });

  it("an action asks Code live and never uses the kept answer: after a removal it is refused at once, with a warm cache", async () => {
    const w = setUp(codeOf([]));
    const ada = await w.signIn();
    await w.send("GET", "/v1/web/nav", ada);
    await w.send("GET", "/v1/web/nav", ada);
    expect(w.accessReads()).toBe(1);
    // Code removes the person from the company a moment later; the kept answer still says owner.
    w.state.access = access({ companyId: undefined, companyRole: undefined });
    vi.setSystemTime(NOW + 1_000);
    const action = await w.send("PUT", `/v1/web/org/members/${"c".repeat(64)}/role`, ada, { role: "admin" });
    expect(action.body).toEqual(NOT_IN_COMPANY.body);
    expect(w.accessReads()).toBe(2);
    // ... and the denied live check cleared the kept answer: the next page read is refused too, well inside the 30 seconds.
    const page = await w.send("GET", "/v1/web/org/members", ada);
    expect(page.body).toEqual(NOT_IN_COMPANY.body);
    expect(w.accessReads()).toBe(3);
  });

  it("a live check that answers a different role replaces what was kept, so the next page read is not 30 seconds behind it", async () => {
    const w = setUp(codeOf([]));
    const ada = await w.signIn();
    await w.send("GET", "/v1/web/org/members", ada);
    w.state.access = access({ companyRole: "member" });
    await w.send("PUT", `/v1/web/org/members/${"c".repeat(64)}/role`, ada, { role: "admin" });
    const reads = w.accessReads();
    await w.send("GET", "/v1/web/org/members", ada);
    expect(w.accessReads()).toBe(reads);
    const session = (await w.store.get(`cookie-${(ada.cookie.split("=")[1] ?? "").replace(/^cookie-/u, "")}`))!;
    expect((await w.client.access(session, { cache: true })).companyRole).toBe("member");
  });

  it("a project the kept answer does not name is asked again once before \"not found\" (a project made on another instance a moment ago)", async () => {
    const w = setUp(codeOf([]));
    const ada = await w.signIn();
    await w.send("GET", "/v1/web/nav", ada);
    expect(w.accessReads()).toBe(1);
    w.state.access = access({ projects: [...PROJECTS, "fresh"].map((name) => ({ name, access: "administrator" })) });
    const created = await w.send("GET", "/v1/web/projects/fresh", ada);
    expect(created.status).toBe(200);
    expect(w.accessReads()).toBe(2);
    expect((await w.send("GET", "/v1/web/projects/nope", ada)).status).toBe(404);
    expect(w.accessReads()).toBe(3);
  });
});

describe("a live access check that was out while a write was sent keeps nothing (review 2026-12-08)", () => {
  const session = (csrf = "c"): CodeSession => ({ accessToken: "t", refreshToken: "r", csrf, signedInAt: new Date(NOW).toISOString(), access: access() });
  function client() {
    let release: (() => void) | undefined;
    const gate = { hold: false };
    const sent: string[] = [];
    const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
      const path = new URL(input instanceof Request ? input.url : input).pathname;
      sent.push(`${init?.method ?? "GET"} ${path}`);
      if (path === "/v1/dev/access" && gate.hold) await new Promise<void>((resolve) => { release = resolve; });
      return reply({ status: 200, body: path === "/v1/dev/access" ? access() : { ok: true } });
    }) as typeof fetch;
    return { sent, gate, release: () => release?.(), client: new CodeClient({ baseUrl: CODE, clientId: "c", clientSecret: "s", redirectUri: "http://127.0.0.1:1/callback", scopes: "", fetch: fetchImpl, busyBackoffMs: () => 0 }) };
  }
  const accessCalls = (sent: string[]) => sent.filter((line) => line.endsWith("/v1/dev/access")).length;

  it("a write sent while a live check is out: the check's answer is not kept, so the next page read asks Code", async () => {
    const { client: c, sent, gate, release } = client();
    const s = session();
    gate.hold = true;
    const live = c.access(s);
    await new Promise((resolve) => setTimeout(resolve, 0));
    gate.hold = false;
    await c.json(s, "/v1/dev/client/projects/payments/members/x", { method: "PUT" });
    release();
    await live;
    expect(accessCalls(sent)).toBe(1);
    await c.access(s, { cache: true });
    expect(accessCalls(sent)).toBe(2);
  });

  it("without a write meanwhile, the live check's answer is kept for the next page read", async () => {
    const { client: c, sent } = client();
    const s = session();
    await c.access(s);
    await c.access(s, { cache: true });
    expect(accessCalls(sent)).toBe(1);
  });

  it("live checks of many logins never hold more than TASK_LIST_ENTRIES_MAX answers", async () => {
    const { client: c } = client();
    for (let n = 0; n < TASK_LIST_ENTRIES_MAX + 50; n += 1) await c.access(session(`login-${String(n)}`));
    expect((c as unknown as { accessAnswers: { size: number } }).accessAnswers.size).toBeLessThanOrEqual(TASK_LIST_ENTRIES_MAX);
  });
});

describe("a throttled read's second try (e)", () => {
  const session = (): CodeSession => ({ accessToken: "t", refreshToken: "r", csrf: "c", signedInAt: new Date(NOW).toISOString(), access: access() });
  const throttle = () => reply({ status: 429, body: { message: "Too Many Requests" } });
  /** Every path answers 429 the first time and 200 after. */
  function client(budget: { capacity: number; perSecond: number } | undefined, extra: Obj = {}) {
    const seen = new Map<string, number>(), sent: string[] = [];
    const fetchImpl = (async (input: string | URL | Request) => { const path = new URL(input instanceof Request ? input.url : input).pathname;sent.push(path);const n = (seen.get(path) ?? 0) + 1;seen.set(path, n);return n === 1 ? throttle() : reply({ status: 200, body: { ok: true } }); }) as typeof fetch;
    return { sent, client: new CodeClient({ baseUrl: CODE, clientId: "c", clientSecret: "s", redirectUri: "http://127.0.0.1:1/callback", scopes: "", fetch: fetchImpl, ...(budget === undefined ? {} : { busyRetryBudget: budget }), ...extra }) };
  }
  afterEach(() => { vi.useRealTimers();vi.restoreAllMocks(); });

  it("a burst of ten throttled reads asks again for the allowance only (3), and the other seven are told busy at once", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });vi.setSystemTime(NOW);
    const { client: c, sent } = client({ capacity: 3, perSecond: 0 }, { busyBackoffMs: () => 0 });
    const s = session();
    const results = await Promise.allSettled(Array.from({ length: 10 }, (_, n) => c.json(s, `/v1/dev/tasks/${uuid(n)}`)));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(3);
    const busy = results.filter((result): result is PromiseRejectedResult => result.status === "rejected");
    expect(busy).toHaveLength(7);
    for (const failure of busy) expect(failure.reason).toBeInstanceOf(CodeError);
    expect(busy.every((failure) => (failure.reason as CodeError).status === 429 && JSON.stringify((failure.reason as CodeError).body).includes("busy"))).toBe(true);
    expect(sent).toHaveLength(13);
  });

  it("the allowance refills with time: two a second", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });vi.setSystemTime(NOW);
    const { client: c } = client({ capacity: 2, perSecond: 2 }, { busyBackoffMs: () => 0 });
    const s = session();
    const first = await Promise.allSettled(Array.from({ length: 4 }, (_, n) => c.json(s, `/v1/dev/tasks/${uuid(n)}`)));
    expect(first.filter((result) => result.status === "fulfilled")).toHaveLength(2);
    vi.setSystemTime(NOW + 1_000);
    const second = await Promise.allSettled(Array.from({ length: 4 }, (_, n) => c.json(s, `/v1/dev/tasks/${uuid(n + 10)}`)));
    expect(second.filter((result) => result.status === "fulfilled")).toHaveLength(2);
    expect(BUSY_RETRY_BUDGET.capacity).toBeGreaterThanOrEqual(5);
  });

  it("the wait is random between 300 ms and 1.5 s (jitter), so reads throttled together do not come back together", async () => {
    vi.useFakeTimers();vi.setSystemTime(NOW);
    for (const [random, wait] of [[0, 300], [0.9999, 1499]] as const) {
      vi.spyOn(Math, "random").mockReturnValue(random);
      const { client: c, sent } = client(undefined);
      const read = c.json(session(), `/v1/dev/tasks/${uuid(random === 0 ? 1 : 2)}`);
      await vi.advanceTimersByTimeAsync(wait - 1);
      expect(sent).toHaveLength(1);
      await vi.advanceTimersByTimeAsync(2);
      expect(sent).toHaveLength(2);
      await expect(read).resolves.toEqual({ ok: true });
      vi.restoreAllMocks();
    }
  });
});

describe("Home, Live and the overview read less (d)", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(NOW); });
  afterEach(() => { vi.useRealTimers(); });
  // Tasks that need their whole view for Home: a plan waiting for its owner.
  const waiting = (n: number) => row(n, { status: "RUNNING", workflow: { stage: "PLAN_REVIEW", state: "WAITING", revision: 1 } });

  it("the list and the whole-task reads are kept for a minute for Home and Live, and the Work list still asks again after 12 seconds", async () => {
    const w = setUp(codeOf([row(1), row(2)]), { sessions: 2 });
    const ada = await w.signIn();
    // U1 (12-13): Home draws no cost, so its list is the cost-free one Today and the Work list read (`money=0`); Live's tiles show cost, so Live's list is its own. Each is kept for the long time to live.
    await w.send("GET", "/v1/web/home", ada);
    await w.send("GET", "/v1/web/live", ada);
    expect(w.lists()).toBe(2);
    vi.setSystemTime(NOW + TASK_LIST_LONG_TTL_MS - 1);
    await w.send("GET", "/v1/web/home", ada);
    await w.send("GET", "/v1/web/live", ada);
    expect(w.lists()).toBe(2);
    vi.setSystemTime(NOW + TASK_LIST_LONG_TTL_MS + 1);
    await w.send("GET", "/v1/web/home", ada);
    expect(w.lists()).toBe(3);
    // The Work list is watched for a change: it never gets an answer older than its own 12 seconds, whoever stored it (here Home stored the same cost-free read).
    expect(TASK_LIST_TTL_MS).toBe(12_000);
    vi.setSystemTime(NOW + TASK_LIST_LONG_TTL_MS + 1 + TASK_LIST_TTL_MS + 1);
    await w.send("GET", "/v1/web/sessions", ada);
    expect(w.lists()).toBe(4);
  });

  it("at most WHOLE_TASK_READS_MAX whole-task reads for one Home read, the rest as the list row says them", async () => {
    const rows = Array.from({ length: 20 }, (_, n) => waiting(n + 1));
    const w = setUp(codeOf(rows), { sessions: 20 });
    const home = await w.send("GET", "/v1/web/home", await w.signIn());
    expect(home.status).toBe(200);
    expect(w.lists()).toBe(1);
    expect(w.taskReads()).toBe(WHOLE_TASK_READS_MAX);
    expect(WHOLE_TASK_READS_MAX).toBeLessThanOrEqual(6);
    expect(UNLISTED_TASK_READS_MAX).toBeLessThanOrEqual(20);
  });

  it("the project overview reads its running tasks from the list: one whole-task read (the newest finished-starting one, for its setup result), not one per task", async () => {
    const rows = Array.from({ length: 20 }, (_, n) => row(n * 3 + 3, { project: "payments" }));
    const w = setUp(codeOf(rows), { sessions: 60 });
    const ada = await w.signIn();
    const overview = await w.send("GET", "/v1/web/projects/payments/overview", ada);
    expect(overview.status).toBe(200);
    expect(w.lists()).toBe(1);
    expect(w.taskReads()).toBe(1);
    // Again a moment later: nothing new reaches Code for the tasks.
    const before = w.calls.length;
    await w.send("GET", "/v1/web/projects/payments/overview", ada);
    expect(w.taskReads()).toBe(1);
    expect(w.calls.length - before).toBeLessThan(before);
  });

  it("the projects list reads at most four projects at a time", async () => {
    let active = 0, peak = 0;
    const w = setUp(async (call) => {
      if (/^\/v1\/dev\/client\/projects\/[^/]+$/u.test(call.path)) { active += 1;peak = Math.max(peak, active);await new Promise((resolve) => setTimeout(resolve, 0));active -= 1; }
      return codeOf([])(call) as Answer;
    });
    w.state.access = access({ projects: Array.from({ length: 12 }, (_, n) => ({ name: `p${String(n)}`, access: "developer" })) });
    vi.useRealTimers();
    expect((await w.send("GET", "/v1/web/projects", await w.signIn())).status).toBe(200);
    expect(peak).toBeGreaterThan(0);
    expect(peak).toBeLessThanOrEqual(4);
  });
});

describe("Code calls per tick, before and after", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(NOW); });
  afterEach(() => { vi.useRealTimers(); });
  /** What an open Home tab has on screen (its active queries): the frame, Home, Live, decisions, the project list, and each project's page and overview (the reset already leaves the per-project setup reads alone). */
  const EVERY_ACTIVE_QUERY = ["/v1/web/nav", "/v1/web/home", "/v1/web/live", "/v1/web/decisions", "/v1/web/projects", ...PROJECTS.flatMap((name) => [`/v1/web/projects/${name}`, `/v1/web/projects/${name}/overview`])];
  /** The one tick of a server without live updates after this change: the frame, Home and the decisions (a screen adds its own current read). */
  const TICK = ["/v1/web/nav", "/v1/web/home", "/v1/web/decisions"];
  const rows = Array.from({ length: 24 }, (_, n) => row(n + 1, { status: n % 3 === 0 ? "FAILED" : "RUNNING" }));
  /** The Cloud requests of one tick, sent together as the browser sends them, and the Code calls they made. Nothing is kept from before (a tick a minute after the last). */
  async function burst(paths: string[], same?: { w: ReturnType<typeof setUp>; ada: Awaited<ReturnType<ReturnType<typeof setUp>["signIn"]>> }) {
    const w = same?.w ?? setUp(codeOf(rows), { sessions: 24 }), ada = same?.ada ?? await w.signIn();
    const before = w.calls.length;
    const answers = await Promise.all(paths.map((path) => w.send("GET", path, ada)));
    return { w, ada, requests: paths.length, calls: w.calls.length - before, statuses: answers.map((answer) => answer.status) };
  }

  it("a tick reads the three listed queries, not every active one: the Code calls of each, cold", async () => {
    const full = await burst(EVERY_ACTIVE_QUERY);
    const tick = await burst(TICK);
    // The line a reader of the log wants. Run the same file on the earlier tree for the "before" server.
    console.log(`POLL-BURST-MEASURE full re-read: ${String(full.requests)} Cloud requests -> ${String(full.calls)} Code calls; tick: ${String(tick.requests)} Cloud requests -> ${String(tick.calls)} Code calls`);
    expect(tick.requests).toBe(3);
    expect(tick.calls).toBeLessThan(full.calls / 3);
    expect(tick.calls).toBeLessThanOrEqual(6);
  });

  it("a second tab's tick ten seconds later reads the same screens from what the first kept: far fewer Code calls", async () => {
    const first = await burst(EVERY_ACTIVE_QUERY);
    vi.setSystemTime(NOW + 10_000);
    const again = await burst(EVERY_ACTIVE_QUERY, first);
    console.log(`POLL-BURST-MEASURE full re-read: first ${String(first.calls)} Code calls; the same re-read 10 s later: ${String(again.calls)}`);
    expect(again.calls).toBeLessThan(first.calls / 2);
  });
});

describe("one-plan 1210: the task list of a Code that sends the task view makes no second read of a running row", () => {
  it("rows carrying a view: one list call, no per-task read; an older Code (no view on any row) still reads its running rows, as before", async () => {
    const { VIEWS } = await import("../web/support/task-view-fixtures.js");
    const running = Array.from({ length: 6 }, (_, n) => row(n + 1, { status: "RUNNING" }));
    // A view on every row, and one row whose view is missing: neither is read again.
    const viewing = setUp(codeOf(running.map((task, n) => (n === 5 ? task : { ...task, view: { ...VIEWS["working"], id: task.taskId } }))));
    const ada = await viewing.signIn();
    expect((await viewing.send("GET", "/v1/web/sessions", ada)).status).toBe(200);
    expect(viewing.lists()).toBe(1);
    expect(viewing.taskReads()).toBe(0);
    const older = setUp(codeOf(running));
    expect((await older.send("GET", "/v1/web/sessions", await older.signIn())).status).toBe(200);
    expect(older.taskReads()).toBeGreaterThan(0);
  });
});
