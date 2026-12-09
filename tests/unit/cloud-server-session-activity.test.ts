// #379: Cloud's live activity route (`/v1/web/sessions/{ses}/activity`), answered from Rovara Code's activity route (#1555) as the signed-in person. A fake Code with two companies stands in, answering the
// pages recorded on beta (tests/fixtures/session-activity/beta-pages.json): the task id comes from Cloud's own session record, the Code session id from Code's own task read (never from the browser), Code's
// refusals pass through, the cursor and limit are checked and passed on, and each event reaches the page cut to what the shared formatter reads, which shows the same items it would for Code's own page.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { projectActivity, projectPayload } from "../../packages/cloud-server/src/session-activity-routes.js";
import { SESSION_ACTIVITY_TEXT_MAX, SessionActivityResponseSchema, sessionActivityView, type ActivityEvent, type ActivityOperation } from "../../packages/contracts/src/app-session-activity.js";

const CODE = "https://code.example.test";
const ADA = "a".repeat(64), BEA = "b".repeat(64), CAL = "c".repeat(64);
const TASK_A = "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", TASK_B = "7a9d0c1e-2b3a-4c5d-8e7f-001122334466", TASK_NEW = "8b9d0c1e-2b3a-4c5d-8e7f-001122334477";
const CODE_SES_A = "ses_codeaaaaaaaaaaaaaaaa", CODE_SES_B = "ses_codebbbbbbbbbbbbbbbb";
const COMPANY_A = "org_aaaaaaaaaaaaaaaaaaaa", COMPANY_B = "org_bbbbbbbbbbbbbbbbbbbb";
const SES_A = "ses_aaaaaaaaaaaaaaaaaaaa", SES_B = "ses_bbbbbbbbbbbbbbbbbbbb", SES_NEW = "ses_nnnnnnnnnnnnnnnnnnnn", SES_NONE = "ses_zzzzzzzzzzzzzzzzzzzz";
const AT = "2026-11-17T10:02:00.000Z";

interface RecordedPage { operations: ActivityOperation[]; events: ActivityEvent[]; cursor?: string; active: boolean }
const RECORDED = (JSON.parse(readFileSync(new URL("../fixtures/session-activity/beta-pages.json", import.meta.url), "utf8")) as { pages: RecordedPage[] }).pages;

interface Who { developerId: string; name: string; company: string; token: string }
const WHO: Record<string, Who> = {
  "ada-code": { developerId: ADA, name: "Ada", company: "A", token: "ada-access" },
  "cal-code": { developerId: CAL, name: "Cal", company: "A", token: "cal-access" },
  "bea-code": { developerId: BEA, name: "Bea", company: "B", token: "bea-access" },
};
interface Call { method: string; path: string; token: string }

/** A fake Code with two companies. Ada owns TASK_A (company A) and Cal may read it; Bea owns TASK_B (company B). TASK_NEW has no Code session yet. The activity of CODE_SES_A is the recorded pages, by cursor. */
function fakeCode() {
  const calls: Call[] = [];
  const flags = { activity: "ok" as "ok" | "garbage" | "badCursor" | "404" | "500", calCanRead: true, newStatus: "RUNNING" };
  const pages: { byCursor: Map<string | null, unknown> } = { byCursor: new Map<string | null, unknown>([[null, RECORDED[0]], [RECORDED[0]!.cursor!, RECORDED[1]]]) };
  const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const refuse = (status: number, code: string, message: string) => respond(status, { error: { code, message } });
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const method = init?.method ?? "GET";
    const bodyText = typeof init?.body === "string" ? init.body : init?.body instanceof URLSearchParams ? init.body.toString() : "";
    if (url.pathname === "/v1/auth/token") {
      const who = WHO[new URLSearchParams(bodyText).get("code") ?? ""];
      return who === undefined ? respond(400, { error: "invalid_grant" }) : respond(200, { access_token: who.token });
    }
    const me = Object.values(WHO).find((entry) => `Bearer ${entry.token}` === headers.authorization);
    if (me === undefined) return respond(401, { error: { code: "AUTH_REQUIRED" } });
    if (url.pathname === "/v1/dev/access") return respond(200, { developerId: me.developerId, displayName: me.name, administrator: false, companyId: me.company === "A" ? COMPANY_A : COMPANY_B, companyRole: "member", projects: [{ name: "payments", access: "developer" }], notices: [] });
    calls.push({ method, path: url.pathname + url.search, token: me.token });
    const task = /^\/v1\/dev\/tasks\/([^/]+)$/u.exec(url.pathname);
    if (task !== null) {
      const taskId = task[1]!;
      const mine = (taskId === TASK_A && (me.developerId === ADA || (me.developerId === CAL && flags.calCanRead))) || (taskId === TASK_B && me.developerId === BEA) || (taskId === TASK_NEW && me.developerId === ADA);
      if (!mine) return refuse(404, "TASK_NOT_FOUND", `no task ${taskId} of yours`);
      const sessionId = taskId === TASK_A ? CODE_SES_A : taskId === TASK_B ? CODE_SES_B : undefined;
      return respond(200, { task: { taskId, title: "t", project: "payments", status: taskId === TASK_NEW ? flags.newStatus : "RUNNING", createdAt: AT, updatedAt: AT, ...(sessionId === undefined ? {} : { sessionId }) } });
    }
    const activity = /^\/v1\/app\/sessions\/([^/]+)\/activity$/u.exec(url.pathname);
    if (activity !== null && method === "GET") {
      const sessionId = activity[1]!;
      // Code's own reader gate and company boundary.
      const allowed = (sessionId === CODE_SES_A && (me.developerId === ADA || (me.developerId === CAL && flags.calCanRead))) || (sessionId === CODE_SES_B && me.developerId === BEA);
      if (!allowed || flags.activity === "404") return refuse(404, "SESSION_NOT_FOUND", "There is no such session.");
      if (flags.activity === "500") return refuse(500, "RUNTIME_UNAVAILABLE", "down");
      if (flags.activity === "garbage") return respond(200, { operations: "nope <script>", events: [], active: true });
      if (flags.activity === "badCursor") return refuse(400, "CONFIG_INVALID", "the activity cursor is not valid");
      if (sessionId === CODE_SES_B) return respond(200, { operations: [], events: [], active: false });
      const page = pages.byCursor.get(url.searchParams.get("after"));
      return page === undefined ? refuse(400, "CONFIG_INVALID", "the activity cursor is not valid") : respond(200, page);
    }
    return refuse(404, "NOT_FOUND", "route not found");
  }) as typeof fetch;
  return { fetchImpl, calls, flags, pages };
}

function setUp() {
  const code = fakeCode();
  const store = new LocalSessionStore(undefined, { environment: {} });
  const work = new LocalWorkSessionStore();
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "tasks:read", fetch: code.fetchImpl });
  const handler = createCloudHandler({ client, store, work, origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date("2026-11-17T12:00:00.000Z") });
  const call = async (method: string, target: string, options: { cookie?: string } = {}) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: options.cookie ? { cookie: options.cookie } : {} };
    return (await handler(request))!;
  };
  const signIn = async (who: "ada-code" | "cal-code" | "bea-code") => {
    const start = await call("GET", "/v1/auth/browser/authorize?return_to=/app/projects");
    const state = new URL(start.headers.location!).searchParams.get("state")!;
    const back = await call("GET", `/callback?code=${who}&state=${state}`);
    return { cookie: back.headers["set-cookie"]!.split(";")[0]! };
  };
  const session = (sessionId: string, taskId: string, owner: { developerId: string; name: string }) => work.put({ sessionId, taskId, project: "payments", startedBy: owner, owner, createdAt: AT, revision: 1 });
  return { code, call, signIn, session };
}

const base = async () => {
  const context = setUp();
  await context.session(SES_A, TASK_A, { developerId: ADA, name: "Ada" });
  await context.session(SES_B, TASK_B, { developerId: BEA, name: "Bea" });
  await context.session(SES_NEW, TASK_NEW, { developerId: ADA, name: "Ada" });
  return { ...context, ada: await context.signIn("ada-code"), cal: await context.signIn("cal-code"), bea: await context.signIn("bea-code") };
};
const path = (session = SES_A, query = "") => `/v1/web/sessions/${session}/activity${query}`;
type Body = { operations: ActivityOperation[]; events: ActivityEvent[]; cursor?: string; active: boolean; error?: { code: string; message: string } };
const json = (response: { body: string }) => JSON.parse(response.body) as Body;

describe("a session's live activity", () => {
  it("answers Code's recorded pages as the person, page by page with Code's cursor, each in the exact shape the app reads", async () => {
    const w = await base();
    const first = await w.call("GET", path(SES_A, "?limit=200"), { cookie: w.ada.cookie });
    expect(first.status).toBe(200);
    const one = SessionActivityResponseSchema.parse(json(first));
    expect(one.events).toHaveLength(200);
    expect(one.operations.map((operation) => operation.step ?? operation.kind)).toEqual(RECORDED[0]!.operations.map((operation) => operation.step ?? operation.kind));
    expect(one.cursor).toBe(RECORDED[0]!.cursor);
    const second = SessionActivityResponseSchema.parse(json(await w.call("GET", path(SES_A, `?limit=200&after=${one.cursor!}`), { cookie: w.ada.cookie })));
    expect(second.events).toHaveLength(RECORDED[1]!.events.length);
    expect(w.code.calls.map((call) => call.path)).toEqual([
      `/v1/dev/tasks/${TASK_A}?events=0`, `/v1/app/sessions/${CODE_SES_A}/activity?limit=200`,
      `/v1/dev/tasks/${TASK_A}?events=0`, `/v1/app/sessions/${CODE_SES_A}/activity?after=${one.cursor!}&limit=200`,
    ]);
    expect(w.code.calls.every((call) => call.token === "ada-access")).toBe(true);
  });

  it("shows the same items as Code's own page: the formatter reads everything it needs from what Cloud kept", async () => {
    const w = await base();
    const one = json(await w.call("GET", path(), { cookie: w.ada.cookie }));
    const two = json(await w.call("GET", path(SES_A, `?after=${one.cursor!}`), { cookie: w.ada.cookie }));
    const raw = sessionActivityView([...RECORDED[0]!.events, ...RECORDED[1]!.events], RECORDED[1]!.operations);
    const kept = sessionActivityView([...one.events, ...two.events], two.operations);
    expect(kept).toEqual(raw);
    // The recording holds every kind of item a plan run makes: steps, messages, tool calls that ended, notes and status lines.
    expect(new Set(kept.map((item) => item.kind))).toEqual(new Set(["step", "message", "tool", "note", "status"]));
    expect(kept.filter((item) => item.kind === "tool").every((item) => item.kind === "tool" && item.status !== "running")).toBe(true);
  });

  it("never sends the browser a message's usage and cost, whole conversations, or anything else the formatter does not read", async () => {
    const w = await base();
    expect(JSON.stringify(RECORDED[0])).toMatch(/"cost"/u);
    const bodies = [(await w.call("GET", path(), { cookie: w.ada.cookie })).body, (await w.call("GET", path(SES_A, `?after=${RECORDED[0]!.cursor!}`), { cookie: w.ada.cookie })).body];
    expect(bodies.join("")).not.toMatch(/"usage"|"cost"|"totalTokens"|"toolResults"|"messages"|"responseId"|"provider"|"stopReason"|"loadedKnowledge"|"conversationId"|"planDryRun"|"willRetry"|"toolCall"/u);
    // A turn's or an agent run's end keeps only its type.
    const ends = bodies.flatMap((body) => json({ body }).events).filter((event) => ["agent_end", "turn_end"].includes((event.payload as { type?: string } | undefined)?.type ?? ""));
    expect(ends.length).toBeGreaterThan(0);
    expect(ends.every((event) => Object.keys(event.payload as object).join() === "type")).toBe(true);
  });

  it("cuts every text at the bound, sends long arguments as cut JSON, and drops bookkeeping events and events that do not read", () => {
    const long = "x".repeat(SESSION_ACTIVITY_TEXT_MAX + 50);
    expect(projectPayload({ type: "message_end", message: { role: "assistant", model: "m", usage: { cost: 1 }, content: [{ type: "text", text: long }, { type: "thinking", thinking: "hm" }, { type: "toolCall", id: "t", arguments: {} }] } }))
      .toEqual({ type: "message_end", message: { role: "assistant", model: "m", content: [{ type: "text", text: `${"x".repeat(SESSION_ACTIVITY_TEXT_MAX - 1)}…` }, { type: "thinking", thinking: "hm" }] } });
    // A user message carries no thinking; a tool result message is not shown at all.
    expect(projectPayload({ type: "message_end", message: { role: "user", content: [{ type: "thinking", thinking: "x" }, { type: "text", text: "do it" }] } })).toEqual({ type: "message_end", message: { role: "user", content: [{ type: "text", text: "do it" }] } });
    expect(projectPayload({ type: "message_end", message: { role: "toolResult", content: "secret" } })).toEqual({ type: "message_end" });
    const args = projectPayload({ type: "tool_execution_start", toolCallId: "t1", toolName: "write", args: { content: long } }) as { args: unknown };
    expect(typeof args.args).toBe("string");
    expect((args.args as string).length).toBe(SESSION_ACTIVITY_TEXT_MAX);
    expect(projectPayload({ type: "tool_execution_end", toolCallId: "t1", toolName: "read", isError: true, durationMs: 12, result: { content: [{ type: "text", text: "a" }, { type: "image", data: "AAAA" }, { type: "text", text: "b" }], details: { diff: "x" } } }))
      .toEqual({ type: "tool_execution_end", toolCallId: "t1", toolName: "read", isError: true, durationMs: 12, result: { content: [{ type: "text", text: "a\nb" }] } });
    expect(projectPayload({ type: "auto_retry_start", attempt: 2, maxAttempts: 3, errorMessage: "y".repeat(400), delayMs: 5 })).toEqual({ type: "auto_retry_start", attempt: 2, maxAttempts: 3, errorMessage: `${"y".repeat(299)}…` });
    expect(projectPayload({ message: "Planning.", loadedKnowledge: { items: [] } })).toEqual({ message: "Planning." });
    expect(projectPayload({ status: "RUNNING", conversationId: "c" })).toEqual({ status: "RUNNING" });
    const event = (over: Record<string, unknown>) => ({ operationId: "op", sequence: 1, type: "progress", timestamp: AT, payload: { message: "m" }, ...over });
    const page = projectActivity({ operations: [{ operationId: "op", kind: "task", status: "RUNNING", createdAt: AT, extra: 1 }, { operationId: "", kind: "task", status: "x", createdAt: AT }], events: [event({}), event({ type: "usage" }), event({ type: "result" }), event({ sequence: 0 }), event({ operationId: 7 }), event({ type: "x".repeat(33) }), "nope"], cursor: "abc_-1", active: true });
    expect(page).toEqual({ operations: [{ operationId: "op", kind: "task", status: "RUNNING", createdAt: AT }], events: [{ operationId: "op", sequence: 1, type: "progress", timestamp: AT, payload: { message: "m" } }], cursor: "abc_-1", active: true });
    expect(SessionActivityResponseSchema.safeParse(page).success).toBe(true);
    expect(projectActivity({ operations: [], events: [], cursor: "../x", active: true })).toBeUndefined();
    expect(projectActivity({ operations: [], events: Array.from({ length: 201 }, () => event({})), active: true })).toBeUndefined();
    expect(projectActivity({ operations: [], events: [], active: "yes" })).toBeUndefined();
  });

  it("answers the page's normal missing-session refusal to anyone who can't see the task, and Code's refusal when it says no", async () => {
    const w = await base();
    const other = await w.call("GET", path(), { cookie: w.bea.cookie });
    expect(other.status).toBe(404);
    expect(other.body).not.toContain("ses_code");
    expect(w.code.calls.some((call) => call.path.includes("/activity"))).toBe(false);
    const none = await w.call("GET", path(SES_NONE), { cookie: w.ada.cookie });
    expect(none.status).toBe(404);
    expect(json(none).error?.code).toBe("SESSION_NOT_FOUND");
    // Cal could read the task, then lost access: Code's task read refuses, so the activity is never asked for.
    w.code.flags.calCanRead = false;
    expect((await w.call("GET", path(), { cookie: w.cal.cookie })).status).toBe(404);
    w.code.flags.calCanRead = true;
    expect((await w.call("GET", path(), { cookie: w.cal.cookie })).status).toBe(200);
    w.code.flags.activity = "404";
    expect((await w.call("GET", path(), { cookie: w.ada.cookie })).status).toBe(404);
    w.code.flags.activity = "500";
    expect((await w.call("GET", path(), { cookie: w.ada.cookie })).status).toBe(500);
    w.code.flags.activity = "badCursor";
    expect(json(await w.call("GET", path(SES_A, "?after=QUJD"), { cookie: w.ada.cookie })).error?.code).toBe("CONFIG_INVALID");
  });

  it("checks the cursor and the limit before Code sees them", async () => {
    const w = await base();
    for (const query of ["?after=..%2Fx", "?after=a%20b", `?after=${"a".repeat(257)}`, "?limit=0", "?limit=201", "?limit=1.5", "?limit=abc", "?limit=007"]) {
      const answer = await w.call("GET", path(SES_A, query), { cookie: w.ada.cookie });
      expect(answer.status, query).toBe(400);
      expect(json(answer).error?.code).toBe("CONFIG_INVALID");
    }
    expect(w.code.calls).toEqual([]);
  });

  it("answers an empty page for a task Code has no session for yet, active until the task is closed", async () => {
    const w = await base();
    expect(json(await w.call("GET", path(SES_NEW), { cookie: w.ada.cookie }))).toEqual({ operations: [], events: [], active: true });
    expect(json(await w.call("GET", path(SES_NEW, "?after=QUJD"), { cookie: w.ada.cookie }))).toEqual({ operations: [], events: [], cursor: "QUJD", active: true });
    w.code.flags.newStatus = "CANCELLED";
    expect(json(await w.call("GET", path(SES_NEW), { cookie: w.ada.cookie })).active).toBe(false);
    expect(w.code.calls.some((call) => call.path.includes("/activity"))).toBe(false);
  });

  it("refuses a page it cannot read in fixed words, echoing nothing of it", async () => {
    const w = await base();
    w.code.flags.activity = "garbage";
    const answer = await w.call("GET", path(), { cookie: w.ada.cookie });
    expect(answer.status).toBe(502);
    expect(answer.body).not.toContain("script");
    expect(json(answer).error?.code).toBe("RUNTIME_UNAVAILABLE");
  });
});
