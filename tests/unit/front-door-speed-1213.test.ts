// U1, the front door (owner 12-13): Today took 6 to 16 s, the project page 20 to 30 s with 27 open tasks, and the Give work box was usable only after both. The release gate's load-time check, over Cloud's real handler and a pretend
// Code that is SLOW the way beta's is (its task list takes seconds; every other read has a small delay): what the first paint of Today and of the project page waits for must come in under LOAD_BUDGET_MS with 30 tasks, however slow
// the task list is. The parts of the fix this pins:
//   (a) the project page's frame (`/overview?tasks=0`: name, repositories, what the person may do, which is what draws the page and the Give work box) never waits for Code's task list;
//   (b) the project's tasks are their own read, this project's rows only and without their cost (the slow part of Code's list), a page of PROJECT_TASKS_PAGE at a time with a cursor, and the cost on a second ask;
//   (c) Today's and the Work list's one read (`/sessions`) asks Code for rows without their cost, and Code's reads are what its page of 30 rows needs and no more.
import { describe, expect, it } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest, type CodeSession, type WorkSession } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { PROJECT_TASKS_PAGE } from "../../packages/cloud-server/src/routes.js";
import { routeShape } from "../../packages/cloud-server/src/handler.js";

/** What a first paint of Today or of a project page may wait for, with 30 tasks (the release gate's number). */
const LOAD_BUDGET_MS = 3_000;
/** What one ordinary Code read costs here (beta's reads under load took 90 to 170 ms each), and how long its task list takes while it is slow (beta: 11 to 19 s, here shortened; the pass never depends on it). */
const READ_MS = 60, SLOW_LIST_MS = 4_000;
type Obj = Record<string, unknown>;
interface Call { method: string; path: string; search: string }
const CODE = "https://code.example.test", ORIGIN = "https://cloud.example.test";
const NOW = Date.UTC(2026, 11, 13, 12);
const ADA = "a".repeat(64), CO_A = "org_aaaaaaaaaaaaaaaaaaaa";
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const sid = (n: number) => `ses_${String(n).padStart(20, "0")}`;
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const wait = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const TASKS = 30;
const view = (n: number) => ({ id: uuid(n), version: 1, status: "working", headline: "Building", word: "Working", action: undefined, secondary: [], wait: undefined, move: { who: "rovara" }, outcome: undefined });
const row = (n: number, money: boolean): Obj => ({
  taskId: uuid(n), title: `Task ${String(n)}`, project: "payments", status: "RUNNING", shared: false, createdAt: `2026-12-13T10:${String(n % 60).padStart(2, "0")}:00.000Z`, updatedAt: `2026-12-13T11:${String(n % 60).padStart(2, "0")}:00.000Z`,
  workflow: { stage: "IMPLEMENT", state: "RUNNING", revision: 1 }, view: view(n), ...(money ? { costUsd: 1.25, runLimitUsd: 10 } : {}),
});

function setUp() {
  const calls: Call[] = [];
  const listGate: { delayMs: number; finished?: boolean } = { delayMs: SLOW_LIST_MS };
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    calls.push({ method: init?.method ?? "GET", path: url.pathname, search: url.search });
    if (url.pathname === "/v1/auth/token") return reply(400, { error: "invalid_grant" });
    if (url.pathname === "/v1/dev/access") return reply(200, { developerId: ADA, displayName: "ada", administrator: false, companyId: CO_A, companyRole: "owner", projects: [{ name: "payments", access: "developer" }], notices: [] });
    if (url.pathname === "/v1/dev/tasks") {
      await wait(listGate.delayMs);
      const money = url.searchParams.get("money") !== "0";
      const only = url.searchParams.get("project");
      const rows = Array.from({ length: TASKS }, (_, n) => n + 1).filter(() => only === null || only === "payments").map((n) => (listGate.finished === true ? { ...row(n, money), status: "SUCCEEDED", workflow: undefined } : row(n, money)));
      return reply(200, { tasks: rows.slice(0, 50) });
    }
    await wait(READ_MS);
    const project = /^\/v1\/dev\/client\/projects\/([^/]+)$/u.exec(url.pathname);
    if (project !== null) return reply(200, { name: project[1], latestRevision: 1, access: "developer", repositories: [{ name: "app", url: "https://github.com/acme/app", defaultBranch: "main", fullName: "acme/app" }] });
    if (url.pathname.endsWith("/setup-status") || url.pathname.endsWith("/environment")) return reply(200, {});
    const task = /^\/v1\/dev\/tasks\/([0-9a-f-]{36})$/u.exec(url.pathname);
    if (task !== null) return reply(200, { task: { ...row(Number(task[1]!.slice(-12)), true) } });
    return reply(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const work = new LocalWorkSessionStore();
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "", fetch: fetchImpl, busyBackoffMs: () => 0 });
  const handler = createCloudHandler({ client, store, work, origin: ORIGIN, org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date(NOW) });
  const signIn = async () => {
    const token = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ sub: "ada", iat: NOW / 1000, exp: NOW / 1000 + 3600, jti: "ada-front" })}.c2ln`;
    for (let n = 1; n <= TASKS; n += 1) {
      const record: WorkSession = { sessionId: sid(n), taskId: uuid(n), project: "payments", startedBy: { developerId: ADA, name: "Ada" }, owner: { developerId: ADA, name: "Ada" }, createdAt: "2026-12-13T10:00:00.000Z", revision: 1 };
      await work.put(record);
    }
    const session: CodeSession = { accessToken: token, refreshToken: "r-ada", csrf: "csrf", signedInAt: new Date(NOW).toISOString(), access: { developerId: ADA, displayName: "ada", administrator: false, companyId: CO_A, companyRole: "owner", projects: [{ name: "payments", access: "developer" }], notices: [] } };
    await store.create(`cookie-${token}`, session);
    return { cookie: `rovara_cloud_session=cookie-${token}`, "x-rovara-csrf": "csrf", origin: ORIGIN };
  };
  const send = async (target: string, headers: Record<string, string>) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method: "GET", path: url.pathname, query: url.searchParams, headers: { ...headers, "content-type": "application/json" } };
    const started = performance.now();
    const answered = (await handler(request))!;
    return { status: answered.status, ms: performance.now() - started, body: JSON.parse(answered.body || "{}") as Obj & { running?: Obj[]; next?: string; tasks?: Obj[]; error?: unknown } };
  };
  const lists = () => calls.filter((call) => call.method === "GET" && call.path === "/v1/dev/tasks");
  return { send, signIn, calls, lists, listGate };
}

describe("the front door's load times (U1)", () => {
  it("the project's frame draws without Code's task list: under the budget while the list takes seconds, and it asks for no list at all", async () => {
    const w = setUp();
    const ada = await w.signIn();
    const frame = await w.send("/v1/web/projects/payments/overview?tasks=0", ada);
    expect(frame.status, JSON.stringify(frame.body).slice(0, 300)).toBe(200);
    expect(frame.body["running"]).toEqual([]);
    expect(frame.body["you"]).toMatchObject({ canStartWork: true });
    expect(frame.ms).toBeLessThan(LOAD_BUDGET_MS);
    expect(frame.ms).toBeLessThan(SLOW_LIST_MS / 2);
    expect(w.lists()).toHaveLength(0);
  });

  it("the project's tasks: this project's rows only, without their cost, a page at a time, 30 tasks in two pages, and the cost on a second ask", async () => {
    const w = setUp();
    const ada = await w.signIn();
    w.listGate.delayMs = 100;
    const first = await w.send("/v1/web/projects/payments/tasks", ada);
    expect(first.status, JSON.stringify(first.body).slice(0, 300)).toBe(200);
    expect(first.body.running).toHaveLength(PROJECT_TASKS_PAGE);
    expect(first.body.next).toBe(String(PROJECT_TASKS_PAGE));
    expect(first.ms).toBeLessThan(LOAD_BUDGET_MS);
    const listed = w.lists();
    expect(listed).toHaveLength(1);
    expect(new URLSearchParams(listed[0]!.search).get("project")).toBe("payments");
    expect(new URLSearchParams(listed[0]!.search).get("money")).toBe("0");
    expect(first.body.running!.every((tile) => tile["money"] === undefined && tile["costUsd"] === undefined)).toBe(true);
    const second = await w.send(`/v1/web/projects/payments/tasks?cursor=${first.body.next!}&money=1`, ada);
    expect(second.status, JSON.stringify(second.body).slice(0, 300)).toBe(200);
    expect(second.body.running).toHaveLength(TASKS - PROJECT_TASKS_PAGE);
    expect(second.body.next).toBeUndefined();
    expect(w.lists().some((call) => new URLSearchParams(call.search).get("money") === null)).toBe(true);
    expect((await w.send("/v1/web/projects/payments/tasks?cursor=abc", ada)).status).toBe(400);
  });

  it("Today's one read asks Code for rows without their cost, and 30 tasks come back under the budget", async () => {
    const w = setUp();
    const ada = await w.signIn();
    w.listGate.delayMs = 300;
    const today = await w.send("/v1/web/sessions", ada);
    expect(today.status, JSON.stringify(today.body).slice(0, 300)).toBe(200);
    expect(today.body.tasks).toHaveLength(TASKS);
    expect(today.ms).toBeLessThan(LOAD_BUDGET_MS);
    const listed = w.lists();
    expect(listed).toHaveLength(1);
    expect(new URLSearchParams(listed[0]!.search).get("detail")).toBe("1");
    expect(new URLSearchParams(listed[0]!.search).get("money")).toBe("0");
    // No row is read a second time: the list's rows carry Code's view.
    expect(w.calls.filter((call) => /^\/v1\/dev\/tasks\/[0-9a-f-]{36}$/u.test(call.path))).toHaveLength(0);
  });

  it("a finished task in Today's cost-free list is still Finished: Code's view says it was read (no cost, no workflow, no pull request is not 'unread')", async () => {
    const w = setUp();
    const ada = await w.signIn();
    w.listGate.delayMs = 0;
    w.listGate.finished = true;
    const today = await w.send("/v1/web/sessions", ada);
    expect(today.status).toBe(200);
    expect(today.body.tasks).toHaveLength(TASKS);
    expect(today.body.tasks!.every((task) => task["detail"] === undefined), JSON.stringify(today.body.tasks![0])).toBe(true);
  });

  it("the slow-route line names the route's shape only: no project, person, email, secret or id", () => {
    expect(routeShape("/projects/payments/tasks")).toBe("/projects/:project/tasks");
    expect(routeShape("/projects/payments/members/ada%40acme.com")).toBe("/projects/:project/members/:id");
    expect(routeShape("/org/members/maya/role")).toBe("/org/members/:id/role");
    expect(routeShape("/org/members/dev_abc123/removal-preview")).toBe("/org/members/:id/removal-preview");
    expect(routeShape("/sessions/ses_00000000000000000001/retry")).toBe("/sessions/:id/retry");
    expect(routeShape("/projects/payments/environment/scan")).toBe("/projects/:project/environment/scan");
    expect(routeShape("/projects/payments/environment/web")).toBe("/projects/:project/environment/:id");
    expect(routeShape("/projects/payments/secrets/npm-token")).toBe("/projects/:project/secrets/:id");
    expect(routeShape("/projects/payments/tasks/00000000-0000-4000-8000-000000000001/answers")).toBe("/projects/:project/tasks/:id/answers");
    expect(routeShape("/company/connections/github")).toBe("/company/connections/:id");
    expect(routeShape("/me")).toBe("/me");
  });
});
