// Beta slow-diagnosis 2026-12-04 (Cloud side): Cloud stopped making Code's slow task list worse.
//   1. Home reads ONE list page and, past it, at most four task reads at a time (20 together tripped API Gateway's throttle: 89 x 429 in 2 h).
//   2. Work (`/v1/web/sessions`) reads one page and hands Code's cursor on as `next`; `?cursor=` asks for the next page ("Show more").
//   3. Home, Work and the sidebar opened together share ONE upstream list call per person for a few seconds; never across people or companies;
//      any write (a decision, close, stop) clears it, and a read already under way when the write was sent never refills it.
//   4. A 429 from Code on a read is "busy": one retry after a short wait, then the app is told "busy", never Code's raw throttle text.
// Cloud's real handler over a pretend Code, counting what reaches Code.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest, type CodeSession, type WorkSession } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { TASK_LIST_ENTRIES_MAX, TASK_LIST_TTL_MS, TASK_READ_CONCURRENCY, TaskListCache, mapLimit, taskListKey } from "../../packages/cloud-server/src/task-list-cache.js";
import { retryAfterMs } from "../../packages/cloud-server/src/code-client.js";

type Obj = Record<string, unknown>;
interface Answer { status: number; body: unknown; headers?: Record<string, string> }
interface Call { method: string; path: string; search: string; who: string }
type Code = (call: Call) => Answer | Promise<Answer> | undefined;

const CODE = "https://code.example.test";
const ORIGIN = "https://cloud.example.test";
const NOW = Date.UTC(2026, 11, 4, 12);
const ADA = "a".repeat(64), SAM = "b".repeat(64);
const CO_A = "org_aaaaaaaaaaaaaaaaaaaa", CO_B = "org_bbbbbbbbbbbbbbbbbbbb";
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const sid = (n: number) => `ses_${String(n).padStart(20, "0")}`;
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const reply = (answer: Answer) => new Response(JSON.stringify(answer.body), { status: answer.status, headers: { "content-type": "application/json", ...answer.headers } });
const row = (n: number, over: Obj = {}) => ({ taskId: uuid(n), title: `Task ${String(n)}`, project: "payments", status: "SUCCEEDED", shared: false, createdAt: "2026-12-04T10:00:00.000Z", updatedAt: "2026-12-04T11:00:00.000Z", workflow: { stage: "REVIEW", state: "WAITING", revision: 1, path: "QUICK" }, ...over });

function setUp(code: Code, sessions = 0) {
  const calls: Call[] = [];
  const people = new Map<string, string>();
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const token = ((init?.headers ?? {}) as Record<string, string>).authorization?.replace(/^Bearer /u, "") ?? "";
    const call: Call = { method: init?.method ?? "GET", path: url.pathname, search: url.search, who: people.get(token) ?? "nobody" };
    calls.push(call);
    if (url.pathname === "/v1/auth/token") return reply({ status: 400, body: { error: "invalid_grant" } });
    return reply((await code(call)) ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } });
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const work = new LocalWorkSessionStore();
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "", fetch: fetchImpl, busyBackoffMs: () => 0 });
  const handler = createCloudHandler({ client, store, work, origin: ORIGIN, org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date(NOW) });
  const signIn = async (who: "ada" | "sam", companyId: string | null = CO_A, login = "csrf") => {
    const developerId = who === "ada" ? ADA : SAM;
    const token = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ sub: who, iat: NOW / 1000, exp: NOW / 1000 + 3600, jti: `${who}-${String(companyId)}-${login}` })}.c2ln`;
    people.set(token, who);
    for (let n = 1; n <= sessions; n += 1) if (who === "ada" && await work.get(sid(n)) === undefined) {
      const record: WorkSession = { sessionId: sid(n), taskId: uuid(n), project: "payments", startedBy: { developerId: ADA, name: "Ada" }, owner: { developerId: ADA, name: "Ada" }, createdAt: "2026-12-04T10:00:00.000Z", revision: 1 };
      await work.put(record);
    }
    const access: CodeSession["access"] = { developerId, displayName: who, administrator: false, ...(companyId === null ? {} : { companyId, companyRole: "owner" }), projects: [{ name: "payments", access: "developer" }], notices: [] };
    await store.create(`cookie-${token}`, { accessToken: token, refreshToken: `r-${who}`, csrf: login, signedInAt: new Date(NOW).toISOString(), access });
    return { cookie: `rovara_cloud_session=cookie-${token}`, "x-rovara-csrf": login, origin: ORIGIN };
  };
  const send = async (method: string, target: string, headers: Record<string, string>, body?: unknown) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: { ...headers, "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) };
    const answered = (await handler(request))!;
    return { status: answered.status, body: JSON.parse(answered.body) as Obj & { error?: { code: string; message: string } } };
  };
  const lists = () => calls.filter((call) => call.method === "GET" && call.path === "/v1/dev/tasks");
  const taskReads = () => calls.filter((call) => call.method === "GET" && /^\/v1\/dev\/tasks\/[0-9a-f-]{36}$/u.test(call.path));
  return { send, signIn, calls, lists, taskReads };
}

/** A Code that lists `rows` (per person when `by` is given) and answers every decision and task read. */
const codeOf = (rows: Obj[], by: Partial<Record<string, Obj[]>> = {}): Code => (call) => {
  if (call.method === "GET" && call.path === "/v1/dev/tasks") return { status: 200, body: { tasks: by[call.who] ?? rows } };
  if (call.path.startsWith("/v1/app/decisions/")) return { status: 200, body: { ok: true } };
  return undefined;
};

describe("one upstream list call is shared (item 4)", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(NOW); });
  afterEach(() => { vi.useRealTimers(); });

  it("Home, Work, the sidebar's Home again and Work again: ONE list call for the person", async () => {
    const w = setUp(codeOf([row(1)]), 1);
    const ada = await w.signIn("ada");
    expect((await w.send("GET", "/v1/web/home", ada)).status).toBe(200);
    const work = await w.send("GET", "/v1/web/sessions", ada);
    expect(work.status).toBe(200);
    expect((work.body["tasks"] as Obj[]).map((task) => task["taskId"])).toEqual([uuid(1)]);
    expect((await w.send("GET", "/v1/web/home", ada)).status).toBe(200);
    expect((await w.send("GET", "/v1/web/sessions", ada)).status).toBe(200);
    expect(w.lists()).toHaveLength(1);
  });

  it("reads together share the one call in flight", async () => {
    const w = setUp(async (call) => { if (call.path === "/v1/dev/tasks") await new Promise((resolve) => setTimeout(resolve, 5)); return codeOf([row(1)])(call)!; }, 1);
    const ada = await w.signIn("ada");
    const answers = await Promise.all([w.send("GET", "/v1/web/home", ada), w.send("GET", "/v1/web/sessions", ada), w.send("GET", "/v1/web/sessions", ada)]);
    expect(answers.map((answer) => answer.status)).toEqual([200, 200, 200]);
    expect(w.lists()).toHaveLength(1);
  });

  it("the answer expires: after the time to live the next read asks Code again", async () => {
    const w = setUp(codeOf([row(1)]));
    const ada = await w.signIn("ada");
    await w.send("GET", "/v1/web/sessions", ada);
    vi.setSystemTime(NOW + TASK_LIST_TTL_MS - 1);
    await w.send("GET", "/v1/web/sessions", ada);
    expect(w.lists()).toHaveLength(1);
    vi.setSystemTime(NOW + TASK_LIST_TTL_MS + 1);
    await w.send("GET", "/v1/web/sessions", ada);
    expect(w.lists()).toHaveLength(2);
    expect(TASK_LIST_TTL_MS).toBeGreaterThanOrEqual(10_000);
    expect(TASK_LIST_TTL_MS).toBeLessThanOrEqual(15_000);
  });

  it("never shares across people: each person's list is theirs, and each is cached for them alone", async () => {
    const w = setUp(codeOf([], { ada: [row(1, { title: "Ada's private task" })], sam: [row(2, { title: "Sam's task" })] }));
    const ada = await w.signIn("ada"), sam = await w.signIn("sam");
    const first = await w.send("GET", "/v1/web/sessions", ada);
    const second = await w.send("GET", "/v1/web/sessions", sam);
    const again = await w.send("GET", "/v1/web/sessions", ada);
    const samAgain = await w.send("GET", "/v1/web/sessions", sam);
    expect((first.body["tasks"] as Obj[]).map((task) => task["title"])).toEqual(["Ada's private task"]);
    expect((second.body["tasks"] as Obj[]).map((task) => task["title"])).toEqual(["Sam's task"]);
    expect(JSON.stringify(samAgain.body)).not.toContain("Ada's private task");
    expect(JSON.stringify(again.body)).not.toContain("Sam's task");
    expect(w.lists().map((call) => call.who)).toEqual(["ada", "sam"]);
  });

  it("never shares across companies for the same person id, and does not cache a sign-in that names no company", async () => {
    const key = (companyId: string | undefined, developerId: string | undefined, path = "/v1/dev/tasks?detail=1&limit=50", ...login: [string | undefined] | []) => taskListKey({ access: { companyId, developerId } as never, csrf: (login.length === 0 ? "csrf" : login[0]) as never }, path);
    expect(key(CO_A, ADA)).not.toBe(key(CO_B, ADA));
    expect(key(CO_A, ADA)).not.toBe(key(CO_A, SAM));
    expect(key(CO_A, ADA)).not.toBe(key(CO_A, ADA, "/v1/dev/tasks?detail=1&limit=50&cursor=x"));
    expect(key(undefined, ADA)).toBeUndefined();
    expect(key(CO_A, undefined)).toBeUndefined();
    // Nor one that names no login: the entry is for one login of one person, so another login's failure is never handed on.
    expect(key(CO_A, ADA, undefined, undefined)).toBeUndefined();
    expect(key(CO_A, ADA, undefined, "")).toBeUndefined();
    expect(key(CO_A, ADA, undefined, "one")).not.toBe(key(CO_A, ADA, undefined, "two"));
    expect(key(CO_A, ADA, undefined, "one")).not.toContain("one");
    const w = setUp(codeOf([row(1)]));
    const nobody = await w.signIn("ada", null);
    await w.send("GET", "/v1/web/sessions", nobody);
    await w.send("GET", "/v1/web/sessions", nobody);
    expect(w.lists()).toHaveLength(2);
  });

  it("two logins of the same person do not share an entry or a failure (one login's ended sign-in is not the other's)", async () => {
    const w = setUp(codeOf([row(1)]));
    const first = await w.signIn("ada");
    const second = await w.signIn("ada", CO_A, "other-login");
    await w.send("GET", "/v1/web/sessions", first);
    await w.send("GET", "/v1/web/sessions", second);
    expect(w.lists()).toHaveLength(2);
  });

  it("a person cannot change another's answer through what they were given (each caller gets its own copy)", async () => {
    const cache = new TaskListCache(() => NOW);
    const first = await cache.read("k", async () => ({ rows: [1] }));
    first.rows.push(2);
    expect(await cache.read("k", async () => ({ rows: [9] }))).toEqual({ rows: [1] });
  });

  it("a failed read is never kept", async () => {
    const cache = new TaskListCache(() => NOW);
    await expect(cache.read("k", async () => { throw new Error("down"); })).rejects.toThrow("down");
    expect(await cache.read("k", async () => "fresh")).toBe("fresh");
  });
});

describe("a write clears it (item 4)", () => {
  it("approving a decision: the next Work read asks Code again and sees the new state", async () => {
    let status = "RUNNING";
    const w = setUp((call) => call.path === "/v1/dev/tasks" ? { status: 200, body: { tasks: [row(1, { status })] } } : codeOf([])(call));
    const ada = await w.signIn("ada");
    expect(((await w.send("GET", "/v1/web/sessions", ada)).body["tasks"] as Obj[])[0]!["status"]).toBe("RUNNING");
    status = "SUCCEEDED";
    expect(((await w.send("GET", "/v1/web/sessions", ada)).body["tasks"] as Obj[])[0]!["status"]).toBe("RUNNING");
    expect(w.lists()).toHaveLength(1);
    const decided = await w.send("POST", "/v1/web/decisions/approve_plan/subject-1/approve", ada, { requestId: randomUUID() });
    expect(decided.status).toBe(200);
    expect(((await w.send("GET", "/v1/web/sessions", ada)).body["tasks"] as Obj[])[0]!["status"]).toBe("SUCCEEDED");
    expect(w.lists()).toHaveLength(2);
  });

  it("a refused or failed write clears it too (its outcome is not known)", async () => {
    const w = setUp((call) => call.path.startsWith("/v1/app/decisions/") ? { status: 409, body: { error: { code: "CHANGE_STALE", message: "The card changed." } } } : codeOf([row(1)])(call));
    const ada = await w.signIn("ada");
    await w.send("GET", "/v1/web/sessions", ada);
    expect((await w.send("POST", "/v1/web/decisions/approve_plan/subject-1/approve", ada, { requestId: randomUUID() })).status).toBe(409);
    await w.send("GET", "/v1/web/sessions", ada);
    expect(w.lists()).toHaveLength(2);
  });

  it("a list read already under way when the write is sent does not put its older answer back", async () => {
    const cache = new TaskListCache(() => NOW);
    let release!: (value: string) => void;
    const slow = cache.read("k", () => new Promise<string>((resolve) => { release = resolve; }));
    cache.invalidate();
    release("older");
    expect(await slow).toBe("older");
    expect(await cache.read("k", async () => "newer")).toBe("newer");
  });

  it("other people's entries go too (a decision can change a shared task for them)", async () => {
    const w = setUp(codeOf([row(1)]));
    const ada = await w.signIn("ada"), sam = await w.signIn("sam");
    await w.send("GET", "/v1/web/sessions", sam);
    await w.send("POST", "/v1/web/decisions/approve_plan/subject-1/approve", ada, { requestId: randomUUID() });
    await w.send("GET", "/v1/web/sessions", sam);
    expect(w.lists()).toHaveLength(2);
  });
});

describe("fan-out and paging (items 1 to 3)", () => {
  it("Home with 20 sessions the list does not hold: one list read, 20 task reads, never more than four at once", async () => {
    let active = 0, peak = 0;
    const w = setUp(async (call) => {
      if (call.path === "/v1/dev/tasks") return { status: 200, body: { tasks: [row(99)] } };
      if (/^\/v1\/dev\/tasks\/[0-9a-f-]{36}$/u.test(call.path)) {
        active += 1; peak = Math.max(peak, active);
        await new Promise((resolve) => setTimeout(resolve, 2));
        active -= 1;
        return { status: 200, body: { task: row(Number(call.path.slice(-4)), { taskId: call.path.slice(-36), status: "FAILED" }) } };
      }
      return undefined as never;
    }, 20);
    const home = await w.send("GET", "/v1/web/home", await w.signIn("ada"));
    expect(home.status).toBe(200);
    expect(w.lists()).toHaveLength(1);
    expect(w.lists()[0]!.search).not.toContain("cursor");
    expect(w.taskReads()).toHaveLength(20);
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThanOrEqual(TASK_READ_CONCURRENCY);
    expect(TASK_READ_CONCURRENCY).toBe(4);
    expect((home.body["cards"] as unknown[]).length).toBe(10);
  });

  it("Home does not follow Code's cursor", async () => {
    const w = setUp((call) => call.path === "/v1/dev/tasks" ? { status: 200, body: { tasks: [row(1)], nextCursor: "more" } } : undefined, 1);
    await w.send("GET", "/v1/web/home", await w.signIn("ada"));
    expect(w.lists()).toHaveLength(1);
  });

  it("Work reads one page and passes Code's cursor on as `next`; `?cursor=` is the second page, and a bad one is refused", async () => {
    const w = setUp((call) => call.path === "/v1/dev/tasks" ? { status: 200, body: new URLSearchParams(call.search).get("cursor") === null ? { tasks: [row(1)], nextCursor: "c2" } : { tasks: [row(2)] } } : undefined);
    const ada = await w.signIn("ada");
    const first = await w.send("GET", "/v1/web/sessions", ada);
    expect(first.body["next"]).toBe("c2");
    expect(w.lists()).toHaveLength(1);
    const second = await w.send("GET", "/v1/web/sessions?cursor=c2", ada);
    expect((second.body["tasks"] as Obj[]).map((task) => task["taskId"])).toEqual([uuid(2)]);
    expect(second.body).not.toHaveProperty("next");
    expect(w.lists().map((call) => new URLSearchParams(call.search).get("cursor"))).toEqual([null, "c2"]);
    expect((await w.send("GET", `/v1/web/sessions?cursor=${"x".repeat(2_001)}`, ada)).status).toBe(400);
  });

  it("the Work list's running-row reads are four at a time", async () => {
    let active = 0, peak = 0;
    const rows = Array.from({ length: 12 }, (_, n) => row(n + 1, { status: "RUNNING" }));
    const w = setUp(async (call) => {
      if (call.path === "/v1/dev/tasks") return { status: 200, body: { tasks: rows } };
      active += 1; peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active -= 1;
      return { status: 200, body: { task: {} } };
    });
    await w.send("GET", "/v1/web/sessions", await w.signIn("ada"));
    expect(w.taskReads()).toHaveLength(12);
    expect(peak).toBeLessThanOrEqual(4);
  });

  it("mapLimit keeps order, bounds concurrency and throws the first failure", async () => {
    let active = 0, peak = 0;
    expect(await mapLimit([1, 2, 3, 4, 5, 6, 7], 3, async (n) => { active += 1; peak = Math.max(peak, active); await new Promise((resolve) => setTimeout(resolve, 3 - (n % 3))); active -= 1; return n * 2; })).toEqual([2, 4, 6, 8, 10, 12, 14]);
    expect(peak).toBe(3);
    await expect(mapLimit([1, 2, 3], 2, async (n) => { if (n === 2) throw new Error("boom"); return n; })).rejects.toThrow("boom");
  });
});

describe("a 429 from Code is busy, not broken (item 5)", () => {
  const throttled: Answer = { status: 429, body: { message: "Too Many Requests" } };

  it("one 429 on the list: it is asked once more and the page loads", async () => {
    let n = 0;
    const w = setUp((call) => call.path === "/v1/dev/tasks" ? (n++ === 0 ? throttled : { status: 200, body: { tasks: [row(1)] } }) : undefined);
    const work = await w.send("GET", "/v1/web/sessions", await w.signIn("ada"));
    expect(work.status).toBe(200);
    expect(w.lists()).toHaveLength(2);
  });

  it("two 429s: the app is told Rovara is busy (429, TOO_MANY_REQUESTS), never the gateway's raw text, after exactly one retry", async () => {
    const w = setUp((call) => call.path === "/v1/dev/tasks" ? throttled : undefined);
    const work = await w.send("GET", "/v1/web/sessions", await w.signIn("ada"));
    expect(work.status).toBe(429);
    expect(work.body.error).toEqual({ code: "TOO_MANY_REQUESTS", message: "Rovara is busy for a moment. Try again shortly." });
    expect(JSON.stringify(work.body)).not.toMatch(/Too Many Requests|couldn't load/u);
    expect(w.lists()).toHaveLength(2);
  });

  it("Home keeps working when a task read is throttled twice: the list's row stands in, or that card is left out", async () => {
    const w = setUp((call) => {
      if (call.path === "/v1/dev/tasks") return { status: 200, body: { tasks: [row(1, { status: "FAILED" })] } };
      if (call.path.startsWith("/v1/dev/tasks/")) return throttled;
      return undefined;
    }, 2);
    const home = await w.send("GET", "/v1/web/home", await w.signIn("ada"));
    expect(home.status).toBe(200);
    expect((home.body["cards"] as Obj[]).map((card) => card["sessionId"])).toEqual([sid(1)]);
    expect(w.taskReads()).toHaveLength(2);
  });

  it("a write that is answered 429 is never sent again", async () => {
    const w = setUp((call) => call.path.startsWith("/v1/app/decisions/") ? throttled : undefined);
    const answer = await w.send("POST", "/v1/web/decisions/approve_plan/subject-1/approve", await w.signIn("ada"), { requestId: randomUUID() });
    expect(answer.status).toBe(429);
    expect(w.calls.filter((call) => call.path.startsWith("/v1/app/decisions/"))).toHaveLength(1);
  });

  it("Code's own 429 refusal on a read is shown as Code worded it and is not asked again", async () => {
    const own = { error: { code: "TOO_MANY_REQUESTS", message: "You are asking too fast." } };
    const w = setUp((call) => call.path === "/v1/dev/tasks" ? { status: 429, body: own } : undefined);
    const work = await w.send("GET", "/v1/web/sessions", await w.signIn("ada"));
    expect(work.status).toBe(429);
    expect(work.body.error).toEqual(own.error);
    expect(w.lists()).toHaveLength(1);
  });

  it("a Retry-After the gateway sends is waited out before the one retry", async () => {
    const at: number[] = [];
    let n = 0;
    const w = setUp((call) => { if (call.path !== "/v1/dev/tasks") return undefined; at.push(performance.now()); return n++ === 0 ? { ...throttled, headers: { "retry-after": "1" } } : { status: 200, body: { tasks: [row(1)] } }; });
    const work = await w.send("GET", "/v1/web/sessions", await w.signIn("ada"));
    expect(work.status).toBe(200);
    expect(at).toHaveLength(2);
    expect(at[1]! - at[0]!).toBeGreaterThanOrEqual(950);
  });

  it("a Retry-After longer than a page load can wait is not asked again: the app is told busy at once", async () => {
    const w = setUp((call) => call.path === "/v1/dev/tasks" ? { ...throttled, headers: { "retry-after": "30" } } : undefined);
    const work = await w.send("GET", "/v1/web/sessions", await w.signIn("ada"));
    expect(work.status).toBe(429);
    expect(work.body.error?.code).toBe("TOO_MANY_REQUESTS");
    expect(w.lists()).toHaveLength(1);
  });

  it("Retry-After is read as seconds or as an HTTP date; anything else is ignored", () => {
    expect(retryAfterMs("2", 0)).toBe(2_000);
    expect(retryAfterMs(" 0 ", 0)).toBe(0);
    expect(retryAfterMs(new Date(NOW + 1_500).toUTCString(), NOW)).toBe(1_000);
    expect(retryAfterMs(new Date(NOW - 5_000).toUTCString(), NOW)).toBe(0);
    expect(retryAfterMs(null, NOW)).toBeUndefined();
    expect(retryAfterMs("soon", NOW)).toBeUndefined();
    expect(retryAfterMs("-1", NOW)).toBeUndefined();
  });

  it("a 429 on a write is never retried, even with a short Retry-After", async () => {
    const w = setUp((call) => call.path.startsWith("/v1/app/decisions/") ? { ...throttled, headers: { "retry-after": "0" } } : undefined);
    const answer = await w.send("POST", "/v1/web/decisions/approve_plan/subject-1/approve", await w.signIn("ada"), { requestId: randomUUID() });
    expect(answer.status).toBe(429);
    expect(w.calls.filter((call) => call.path.startsWith("/v1/app/decisions/"))).toHaveLength(1);
  });
});

describe("the cache stays small (memory)", () => {
  it("expired entries are dropped on the next read, not kept until the cache is full", async () => {
    let now = 0;
    const cache = new TaskListCache(() => now);
    for (let n = 0; n < 10; n += 1) await cache.read(`k${String(n)}`, async () => n);
    expect(cache.size).toBe(10);
    now = TASK_LIST_TTL_MS + 1;
    await cache.read("fresh", async () => "x");
    expect(cache.size).toBe(1);
  });

  it("never holds more than TASK_LIST_ENTRIES_MAX entries; the oldest go first", async () => {
    const cache = new TaskListCache(() => 0);
    for (let n = 0; n < TASK_LIST_ENTRIES_MAX + 25; n += 1) await cache.read(`k${String(n)}`, async () => n);
    expect(cache.size).toBeLessThanOrEqual(TASK_LIST_ENTRIES_MAX);
    let loads = 0;
    expect(await cache.read(`k${String(TASK_LIST_ENTRIES_MAX + 24)}`, async () => { loads += 1; return -1; })).toBe(TASK_LIST_ENTRIES_MAX + 24);
    expect(await cache.read("k0", async () => { loads += 1; return -1; })).toBe(-1);
    expect(loads).toBe(1);
  });

  it("the key holds no token or csrf in plain text", () => {
    const key = taskListKey({ access: { developerId: ADA, companyId: CO_A } as CodeSession["access"], csrf: "csrf-secret-value" }, "/v1/dev/tasks?detail=1")!;
    expect(key).not.toContain("csrf-secret-value");
    expect(key).toContain(CO_A);
  });
});

