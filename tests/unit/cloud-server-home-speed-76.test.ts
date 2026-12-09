// Beta 2026-12-04 (G1204-75), Cloud side: why Home's first load was slow and what Cloud now spares Code.
//   1. The nav badge's inbox read (`/v1/web/inbox?limit=1`, 6.4 s on beta: Code checks up to 100 inbox rows one after another to count them) was asked again by every page and every 30 s poll. It is now
//      shared per login for a few seconds (company, person and login in the key); a write (a read mark) clears it; the inbox screen's own pages are never shared; an answer that is not a 200 is never kept.
//   2. `/v1/web/projects/<p>/setup-status` (2.5 to 3.7 s, asked once per sidebar project) made its Code reads one after another; the checklist and Get ready's Environment are now asked together.
// Cloud's real handler over a pretend Code; every number below is a count of what reaches Code.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest, type CodeSession } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { TASK_LIST_TTL_MS } from "../../packages/cloud-server/src/task-list-cache.js";
import { codeSessionIdOf, forgetPlacedRows } from "../../packages/cloud-server/src/inbox-routes.js";

type Obj = Record<string, unknown>;
interface Answer { status: number; body: unknown }
interface Call { method: string; path: string; search: string; who: string }
type Code = (call: Call) => Answer | undefined | Promise<Answer | undefined>;

const CODE = "https://code.example.test";
const ORIGIN = "https://cloud.example.test";
const NOW = Date.UTC(2026, 11, 4, 12);
const ADA = "a".repeat(64), SAM = "b".repeat(64);
const CO_A = "org_aaaaaaaaaaaaaaaaaaaa";
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const reply = (answer: Answer) => new Response(JSON.stringify(answer.body), { status: answer.status, headers: { "content-type": "application/json" } });
const sleep = (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); });

function setUp(code: Code) {
  const calls: Call[] = [];
  const people = new Map<string, string>();
  let inFlight = 0, peak = 0;
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const token = ((init?.headers ?? {}) as Record<string, string>).authorization?.replace(/^Bearer /u, "") ?? "";
    const call: Call = { method: init?.method ?? "GET", path: url.pathname, search: url.search, who: people.get(token) ?? "nobody" };
    calls.push(call);
    if (url.pathname === "/v1/auth/token") return reply({ status: 400, body: { error: "invalid_grant" } });
    inFlight += 1; peak = Math.max(peak, inFlight);
    try { return reply((await code(call)) ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } }); } finally { inFlight -= 1; }
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "", fetch: fetchImpl, busyBackoffMs: () => 0 });
  const handler = createCloudHandler({ client, store, work: new LocalWorkSessionStore(), origin: ORIGIN, org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date(NOW) });
  const signIn = async (who: "ada" | "sam", login = "csrf") => {
    const developerId = who === "ada" ? ADA : SAM;
    const token = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ sub: who, iat: NOW / 1000, exp: NOW / 1000 + 3600, jti: `${who}-${login}` })}.c2ln`;
    people.set(token, who);
    const access: CodeSession["access"] = { developerId, displayName: who, administrator: false, companyId: CO_A, companyRole: "owner", projects: [{ name: "payments", access: "developer" }], notices: [] };
    await store.create(`cookie-${token}`, { accessToken: token, refreshToken: `r-${who}`, csrf: login, signedInAt: new Date(NOW).toISOString(), access });
    return { cookie: `rovara_cloud_session=cookie-${token}`, "x-rovara-csrf": login, origin: ORIGIN };
  };
  const send = async (method: string, target: string, headers: Record<string, string>, body?: unknown) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: { ...headers, "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) };
    const answered = (await handler(request))!;
    return { status: answered.status, body: JSON.parse(answered.body) as Obj & { unread?: number; items?: Obj[]; error?: { code: string; message: string } } };
  };
  const to = (path: string) => calls.filter((call) => call.path === path);
  return { send, signIn, calls, to, peak: () => peak };
}

// ---- the inbox badge ----
const SESSION = codeSessionIdOf(uuid(1));
const inboxRow = { id: `${SESSION}.needs_you.1764849600000`, sessionId: SESSION, kind: "needs_you", title: "Fix the login", status: "Waiting for you", at: "2026-12-04T11:00:00.000Z", read: false, link: "https://x.test/s/1" };
/** A Code whose inbox says `unread[person]` and whose session read names the row's task. */
const inboxCode = (unread: Record<string, number>, delayMs = 0): Code => async (call) => {
  if (call.method === "GET" && call.path === "/v1/app/inbox") { if (delayMs > 0) await sleep(delayMs); return { status: 200, body: { items: [inboxRow], unread: unread[call.who] ?? 0 } }; }
  if (call.method === "GET" && call.path === `/v1/app/sessions/${SESSION}`) return { status: 200, body: { session: { body: { kind: "task", task: { taskId: uuid(1) } } } } };
  if (call.method === "POST" && call.path === "/v1/app/inbox/read") { unread["ada"] = Math.max(0, (unread["ada"] ?? 0) - 1); return { status: 200, body: { marked: 1 } }; }
  return undefined;
};

describe("G1204-75 the nav badge's inbox read is shared, not asked again by every page and poll", () => {
  beforeEach(() => { forgetPlacedRows(); vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(NOW); });
  afterEach(() => { vi.useRealTimers(); });

  it("count of Code inbox reads for five badge reads (Home, Work, Inbox, a poll, another tab): 5 before, 1 now, the same unread count each time", async () => {
    const w = setUp(inboxCode({ ada: 3 }));
    const ada = await w.signIn("ada");
    const answers = [];
    for (let n = 0; n < 5; n += 1) answers.push(await w.send("GET", "/v1/web/inbox?limit=1", ada));
    expect(answers.map((answer) => answer.body.unread)).toEqual([3, 3, 3, 3, 3]);
    expect(answers[4]!.body.items).toHaveLength(1);
    expect(w.to("/v1/app/inbox")).toHaveLength(1);
    // The row's place was read once too (Cloud's own placement is inside the shared answer).
    expect(w.to(`/v1/app/sessions/${SESSION}`)).toHaveLength(1);
  });

  it("reads together share the one Code call in flight", async () => {
    const w = setUp(inboxCode({ ada: 3 }, 20));
    const ada = await w.signIn("ada");
    const answers = await Promise.all([1, 2, 3, 4].map(() => w.send("GET", "/v1/web/inbox?limit=1", ada)));
    expect(answers.map((answer) => answer.body.unread)).toEqual([3, 3, 3, 3]);
    expect(w.to("/v1/app/inbox")).toHaveLength(1);
  });

  it("never shares across people, and each login's count is its person's own", async () => {
    const w = setUp(inboxCode({ ada: 3, sam: 0 }));
    const ada = await w.signIn("ada"), sam = await w.signIn("sam");
    expect((await w.send("GET", "/v1/web/inbox?limit=1", ada)).body.unread).toBe(3);
    expect((await w.send("GET", "/v1/web/inbox?limit=1", sam)).body.unread).toBe(0);
    expect((await w.send("GET", "/v1/web/inbox?limit=1", ada)).body.unread).toBe(3);
    expect(w.to("/v1/app/inbox").map((call) => call.who)).toEqual(["ada", "sam"]);
  });

  it("never shares across two logins of the same person", async () => {
    const w = setUp(inboxCode({ ada: 3 }));
    const first = await w.signIn("ada", "csrf-one"), second = await w.signIn("ada", "csrf-two");
    await w.send("GET", "/v1/web/inbox?limit=1", first);
    await w.send("GET", "/v1/web/inbox?limit=1", second);
    expect(w.to("/v1/app/inbox")).toHaveLength(2);
  });

  it("expires: after the time to live the next read asks Code again", async () => {
    const w = setUp(inboxCode({ ada: 3 }));
    const ada = await w.signIn("ada");
    await w.send("GET", "/v1/web/inbox?limit=1", ada);
    vi.setSystemTime(NOW + TASK_LIST_TTL_MS - 1);
    await w.send("GET", "/v1/web/inbox?limit=1", ada);
    expect(w.to("/v1/app/inbox")).toHaveLength(1);
    vi.setSystemTime(NOW + TASK_LIST_TTL_MS + 1);
    await w.send("GET", "/v1/web/inbox?limit=1", ada);
    expect(w.to("/v1/app/inbox")).toHaveLength(2);
  });

  it("a read mark clears it: the badge after it is Code's new count, never the old one", async () => {
    const w = setUp(inboxCode({ ada: 3 }));
    const ada = await w.signIn("ada");
    expect((await w.send("GET", "/v1/web/inbox?limit=1", ada)).body.unread).toBe(3);
    const marked = await w.send("POST", "/v1/web/inbox/read", ada, { requestId: "11111111-1111-4111-8111-111111111111", ids: [inboxRow.id] });
    expect(marked.status).toBe(200);
    expect((await w.send("GET", "/v1/web/inbox?limit=1", ada)).body.unread).toBe(2);
    expect(w.to("/v1/app/inbox")).toHaveLength(2);
  });

  it("a badge read that starts while a read mark is still being sent (and so sees the old count) is not kept past the write", async () => {
    const unread = { ada: 3 };
    const base = inboxCode(unread);
    const w = setUp(async (call) => {
      if (call.method === "POST" && call.path === "/v1/app/inbox/read") { await sleep(40); unread.ada = 2; return { status: 200, body: { marked: 1 } }; }
      return base(call);
    });
    const ada = await w.signIn("ada");
    const marking = w.send("POST", "/v1/web/inbox/read", ada, { requestId: "11111111-1111-4111-8111-111111111111", ids: [inboxRow.id] });
    await sleep(10);
    expect((await w.send("GET", "/v1/web/inbox?limit=1", ada)).body.unread).toBe(3);
    expect((await marking).status).toBe(200);
    expect((await w.send("GET", "/v1/web/inbox?limit=1", ada)).body.unread).toBe(2);
  });

  it("fresh=1 (the page has just marked a row read) drops only that login's own entry: another Cloud instance's older answer is never shown after the person's own action", async () => {
    const unread = { ada: 3, sam: 5 };
    const w = setUp(inboxCode(unread));
    const ada = await w.signIn("ada"), sam = await w.signIn("sam");
    expect((await w.send("GET", "/v1/web/inbox?limit=1", ada)).body.unread).toBe(3);
    expect((await w.send("GET", "/v1/web/inbox?limit=1", sam)).body.unread).toBe(5);
    // A write made on ANOTHER instance changed Code's count; this instance's memory was not cleared by it.
    unread.ada = 2;
    expect((await w.send("GET", "/v1/web/inbox?limit=1", ada)).body.unread).toBe(3);
    expect((await w.send("GET", "/v1/web/inbox?limit=1&fresh=1", ada)).body.unread).toBe(2);
    // The fresh answer is kept for the next plain read, and Sam's entry was never touched.
    expect((await w.send("GET", "/v1/web/inbox?limit=1", ada)).body.unread).toBe(2);
    expect((await w.send("GET", "/v1/web/inbox?limit=1", sam)).body.unread).toBe(5);
    expect(w.to("/v1/app/inbox").map((call) => call.who)).toEqual(["ada", "sam", "ada"]);
    // Anything but fresh=1 is the fixed refusal, and nothing reaches Code.
    const refused = await w.send("GET", "/v1/web/inbox?limit=1&fresh=yes", ada);
    expect(refused.status).toBe(400);
    expect(w.to("/v1/app/inbox")).toHaveLength(3);
  });

  it("the inbox screen's own pages (another size, or a cursor) are always read fresh, so a row marked read never comes back unread there", async () => {
    const w = setUp(inboxCode({ ada: 3 }));
    const ada = await w.signIn("ada");
    await w.send("GET", "/v1/web/inbox", ada);
    await w.send("GET", "/v1/web/inbox", ada);
    await w.send("GET", "/v1/web/inbox?limit=20", ada);
    await w.send("GET", "/v1/web/inbox?limit=1&cursor=abc", ada);
    await w.send("GET", "/v1/web/inbox?limit=1&cursor=abc", ada);
    expect(w.to("/v1/app/inbox")).toHaveLength(5);
  });

  it("an answer that is not a 200 is never kept: a Code with no inbox yet is asked again", async () => {
    let served = false;
    const w = setUp((call) => (call.path === "/v1/app/inbox" && !served ? { status: 501, body: { error: { code: "NOT_FOUND", message: "route not found" } } } : inboxCode({ ada: 3 })(call)));
    const ada = await w.signIn("ada");
    expect((await w.send("GET", "/v1/web/inbox?limit=1", ada)).status).toBe(501);
    served = true;
    const again = await w.send("GET", "/v1/web/inbox?limit=1", ada);
    expect(again.status).toBe(200);
    expect(again.body.unread).toBe(3);
  });
});

// ---- setup-status ----
const checklist = (project: string) => ({
  project, viewer: { companyRole: "owner", projectAdmin: false, canSkip: true }, progress: { done: 3, total: 8, percent: 38, nextRequired: "setupRun" },
  repos: { state: "done", count: 1, items: [{ name: "payments", fullName: "acme/payments", defaultBranch: "main" }] },
  setupRun: { state: "optional", status: "none", approval: "none" }, evalConfirm: { state: "needs_you", report: "none", blockedBy: "setupRun" },
  aiAndSpend: { state: "done", source: "default", companyModelSaved: false, modelBudgetUsd: null }, slackChannel: { state: "optional", channels: [] }, linear: { state: "optional", team: null },
  invites: { state: "optional" }, firstTask: { state: "needs_you", hasTask: false, canStart: false },
});
const accessAnswer = { developerId: ADA, displayName: "ada", administrator: false, companyId: CO_A, companyRole: "owner", projects: [{ name: "payments", access: "developer" }], notices: [] };
const setupCode = (delayMs: number): Code => async (call) => {
  await sleep(delayMs);
  if (call.path === "/v1/dev/access") return { status: 200, body: accessAnswer };
  const status = /^\/v1\/dev\/client\/projects\/([^/]+)\/setup-status$/u.exec(call.path);
  if (status !== null) return { status: 200, body: checklist(decodeURIComponent(status[1]!)) };
  if (/^\/v1\/dev\/projects\/[^/]+\/environment$/u.test(call.path)) return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  return undefined;
};

describe("G1204-75 a project's setup-status asks Code for its checklist and its Environment together", () => {
  it("the two reads overlap (at most one at a time before, two now), so one answer waits two Code rounds, not three", async () => {
    const DELAY = 60;
    const w = setUp(setupCode(DELAY));
    const ada = await w.signIn("ada");
    const started = Date.now();
    const answer = await w.send("GET", "/v1/web/projects/payments/setup-status", ada);
    const took = Date.now() - started;
    expect(answer.status).toBe(200);
    expect(answer.body["project"]).toBe("payments");
    expect(w.to("/v1/dev/client/projects/payments/setup-status")).toHaveLength(1);
    expect(w.to("/v1/dev/projects/payments/environment")).toHaveLength(1);
    expect(w.peak()).toBe(2);
    // Access, then the two together: about 2 x DELAY (it was 3 x DELAY one after another).
    expect(took).toBeLessThan(DELAY * 2.7);
  });

  it("Home's seven sidebar projects: 15 Code reads (one shared access check, 7 each of checklist and Environment), each answer two rounds deep instead of three", async () => {
    const w = setUp(setupCode(40));
    const ada = await w.signIn("ada");
    const names = Array.from({ length: 7 }, (_, n) => `p${String(n)}`);
    const answers = await Promise.all(names.map((name) => w.send("GET", `/v1/web/projects/${name}/setup-status`, ada)));
    expect(answers.map((answer) => answer.status)).toEqual(Array(7).fill(200));
    expect(w.calls.filter((call) => call.path.endsWith("/setup-status") || call.path.endsWith("/environment") || call.path === "/v1/dev/access")).toHaveLength(15);
  });

  it("an Environment or AI read that fails never breaks the checklist, and a checklist that is read still answers 200", async () => {
    const w = setUp(async (call) => (/\/environment$/u.test(call.path) ? { status: 500, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "down" } } } : setupCode(0)(call)));
    const ada = await w.signIn("ada");
    const answer = await w.send("GET", "/v1/web/projects/payments/setup-status", ada);
    expect(answer.status).toBe(200);
    expect(answer.body["project"]).toBe("payments");
    expect(w.to("/v1/dev/projects/payments/environment")).toHaveLength(1);
  });

  it("a checklist Code refuses is still the same fixed refusal, and the Environment answer never changes it", async () => {
    const w = setUp(async (call) => (/\/setup-status$/u.test(call.path) ? { status: 404, body: { error: { code: "NOT_FOUND", message: "project not found" } } } : setupCode(0)(call)));
    const ada = await w.signIn("ada");
    const answer = await w.send("GET", "/v1/web/projects/payments/setup-status", ada);
    expect(answer.status).toBe(404);
    expect(answer.body.error?.message).toBe("project not found");
  });
});
