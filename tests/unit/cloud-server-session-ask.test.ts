// HOSTED ASK (12-14): Cloud's Ask forwarder (`POST /v1/web/sessions/{ses}/ask`, `GET .../asks/{askId}`). A fake Code stands in for Rovara Code's session Ask: it decides who may ask (the task's reader levels), rates, and answers
// from a stub model. Cloud works out the Code session id from its own record, forwards the person's own token, checks the body before Code sees it, and keeps only the Ask's id, state and a bounded answer.
import { describe, expect, it } from "vitest";
import { AskStatusReaderSchema } from "@agentx/contracts/web";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { codeSessionIdOf } from "../../packages/cloud-server/src/inbox-routes.js";
import { projectAsk, readAskBody } from "../../packages/cloud-server/src/session-ask-routes.js";

const CODE = "https://code.example.test";
const ADA = "a".repeat(64), BEA = "b".repeat(64), CAL = "c".repeat(64);
const TASK_A = "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", TASK_B = "7a9d0c1e-2b3a-4c5d-8e7f-001122334466";
const CODE_SES_A = codeSessionIdOf(TASK_A), CODE_SES_B = codeSessionIdOf(TASK_B);
const COMPANY_A = "org_aaaaaaaaaaaaaaaaaaaa", COMPANY_B = "org_bbbbbbbbbbbbbbbbbbbb";
const SES_A = "ses_aaaaaaaaaaaaaaaaaaaa", SES_B = "ses_bbbbbbbbbbbbbbbbbbbb", SES_NONE = "ses_zzzzzzzzzzzzzzzzzzzz";
const AT = "2026-12-14T10:02:00.000Z";
const ASK_ID = "ask_0123456789abcdefghij";
const REQ = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

interface Who { developerId: string; name: string; company: string; token: string }
const WHO: Record<string, Who> = {
  "ada-code": { developerId: ADA, name: "Ada", company: "A", token: "ada-access" },
  "cal-code": { developerId: CAL, name: "Cal", company: "A", token: "cal-access" },
  "bea-code": { developerId: BEA, name: "Bea", company: "B", token: "bea-access" },
};
interface Call { method: string; path: string; token: string; body?: unknown }

/** A fake Code with two companies. Ada may ask about TASK_A and so may Cal only when `calMayAsk`; Cal may read it but not ask otherwise; Bea has TASK_B in the other company. */
function fakeCode() {
  const calls: Call[] = [];
  const flags = { reply: "answered" as "answered" | "queued" | "failed" | "garbage" | "huge" | "unknownState", calMayAsk: false, noModel: false, limited: false };
  const asks = new Map<string, { by: string; answer?: string }>();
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
    if (url.pathname === "/v1/dev/access") return respond(200, { developerId: me.developerId, displayName: me.name, administrator: false, companyId: me.company === "A" ? COMPANY_A : COMPANY_B, companyRole: "member", projects: [{ name: "payments", access: "developer" }] });
    calls.push({ method, path: url.pathname + url.search, token: me.token, ...(bodyText === "" ? {} : { body: JSON.parse(bodyText) as unknown }) });
    const ask = /^\/v1\/app\/sessions\/([^/]+)\/ask$/u.exec(url.pathname);
    if (ask !== null && method === "POST") {
      const sessionId = ask[1]!;
      // Code's own levels: a stranger (another company, or a person with no level) reads a missing session; a reader who may not ask is told so.
      const reads = (sessionId === CODE_SES_A && (me.developerId === ADA || me.developerId === CAL)) || (sessionId === CODE_SES_B && me.developerId === BEA);
      if (!reads) return refuse(404, "NOT_FOUND", "There is no such session.");
      if (sessionId === CODE_SES_A && me.developerId === CAL && !flags.calMayAsk) return refuse(403, "SESSION_LEVEL_REQUIRED", "You can read this task but not ask about it.");
      if (flags.noModel) return refuse(503, "RUNTIME_UNAVAILABLE", "Ask needs an AI model, and this company has none set up yet.");
      if (flags.limited) return refuse(429, "TOO_MANY_REQUESTS", "You've asked a lot of questions lately. You can ask again in about 12 minutes.");
      const body = JSON.parse(bodyText) as { requestId: string };
      const askId = ASK_ID;
      if (flags.reply === "garbage") return respond(200, { nope: true });
      if (flags.reply === "unknownState") return respond(200, { askId, state: "teleported" });
      asks.set(askId, { by: me.developerId, answer: flags.reply === "huge" ? "x".repeat(40_000) : "It stopped because no test covers requirement 3." });
      void body;
      if (flags.reply === "queued") return respond(200, { askId, state: "queued" });
      if (flags.reply === "failed") return respond(200, { askId, state: "failed" });
      return respond(200, { askId, state: "answered", answer: asks.get(askId)!.answer, internal: "dropped", cost: 12 });
    }
    const status = /^\/v1\/app\/sessions\/([^/]+)\/asks\/([^/]+)$/u.exec(url.pathname);
    if (status !== null && method === "GET") {
      const record = asks.get(status[2]!);
      if (status[1] !== CODE_SES_A || record === undefined || record.by !== me.developerId) return refuse(404, "NOT_FOUND", "There is no such session.");
      return respond(200, { askId: status[2], state: "answered", answer: record.answer });
    }
    return refuse(404, "NOT_FOUND", "route not found");
  }) as typeof fetch;
  return { fetchImpl, calls, flags, asks };
}

function setUp() {
  const code = fakeCode();
  const store = new LocalSessionStore(undefined, { environment: {} });
  const work = new LocalWorkSessionStore();
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "tasks:read", fetch: code.fetchImpl });
  const handler = createCloudHandler({ client, store, work, origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date("2026-12-14T12:00:00.000Z") });
  const call = async (method: string, target: string, options: { cookie?: string; csrf?: string; body?: unknown } = {}) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: { ...(options.cookie ? { cookie: options.cookie } : {}), ...(options.csrf ? { "x-rovara-csrf": options.csrf } : {}) }, ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }) };
    return (await handler(request))!;
  };
  const signIn = async (who: "ada-code" | "cal-code" | "bea-code") => {
    const start = await call("GET", "/v1/auth/browser/authorize?return_to=/app/projects");
    const state = new URL(start.headers.location!).searchParams.get("state")!;
    const back = await call("GET", `/callback?code=${who}&state=${state}`);
    const cookie = back.headers["set-cookie"]!.split(";")[0]!;
    const me = JSON.parse((await call("GET", "/v1/web/me", { cookie })).body) as { csrf: string };
    return { cookie, csrf: me.csrf };
  };
  const session = (sessionId: string, taskId: string, owner: { developerId: string; name: string }) => work.put({ sessionId, taskId, project: "payments", startedBy: owner, owner, createdAt: AT, revision: 1 });
  return { code, call, signIn, session };
}

const base = async () => {
  const context = setUp();
  await context.session(SES_A, TASK_A, { developerId: ADA, name: "Ada" });
  await context.session(SES_B, TASK_B, { developerId: BEA, name: "Bea" });
  return { ...context, ada: await context.signIn("ada-code"), cal: await context.signIn("cal-code"), bea: await context.signIn("bea-code") };
};
const askPath = (session = SES_A) => `/v1/web/sessions/${session}/ask`;
const asked = (w: Awaited<ReturnType<typeof base>>, who: "ada" | "cal" | "bea", body: unknown, session = SES_A) => w.call("POST", askPath(session), { cookie: w[who].cookie, csrf: w[who].csrf, body });
const parsed = (response: { body: string }) => JSON.parse(response.body) as Record<string, unknown>;

describe("asking about a task through Cloud", () => {
  it("forwards the question to Code's session Ask as the person, with the Code session id worked out from Cloud's own record, and answers in the shape the page reads", async () => {
    const w = await base();
    const answer = await asked(w, "ada", { requestId: REQ(1), question: "Why did it stop?" });
    expect(answer.status).toBe(200);
    const body = parsed(answer);
    expect(AskStatusReaderSchema.parse(body)).toMatchObject({ askId: ASK_ID, state: "answered", answer: "It stopped because no test covers requirement 3." });
    // Nothing of Code's own bookkeeping is passed on.
    expect(Object.keys(body).sort()).toEqual(["answer", "askId", "state"]);
    expect(w.code.calls).toEqual([{ method: "POST", path: `/v1/app/sessions/${CODE_SES_A}/ask`, token: "ada-access", body: { requestId: REQ(1), question: "Why did it stop?" } }]);
    // The answer is read back by the person who asked, through the same route family.
    const read = await w.call("GET", `/v1/web/sessions/${SES_A}/asks/${ASK_ID}`, { cookie: w.ada.cookie });
    expect(read.status).toBe(200);
    expect(parsed(read)).toMatchObject({ state: "answered" });
    expect(w.code.calls.at(-1)).toMatchObject({ method: "GET", path: `/v1/app/sessions/${CODE_SES_A}/asks/${ASK_ID}`, token: "ada-access" });
  });

  it("passes Code's refusals on unchanged: a reader who may not ask, a stranger, no company model, the rate limit", async () => {
    const w = await base();
    const viewer = await asked(w, "cal", { requestId: REQ(2), question: "q" });
    expect(viewer.status).toBe(403);
    expect(parsed(viewer)).toMatchObject({ error: { code: "SESSION_LEVEL_REQUIRED" } });
    // Bea is in another company: her own session id is another one, and Code answers a missing session for hers on Ada's task.
    const stranger = await asked(w, "bea", { requestId: REQ(3), question: "q" }, SES_A);
    expect(stranger.status).toBe(404);
    w.code.flags.noModel = true;
    expect((await asked(w, "ada", { requestId: REQ(4), question: "q" })).status).toBe(503);
    w.code.flags.noModel = false;
    w.code.flags.limited = true;
    const limited = await asked(w, "ada", { requestId: REQ(5), question: "q" });
    expect(limited.status).toBe(429);
    expect(limited.body).toContain("You can ask again in about 12 minutes.");
    w.code.flags.limited = false;
    w.code.flags.calMayAsk = true;
    expect((await asked(w, "cal", { requestId: REQ(6), question: "q" })).status).toBe(200);
  });

  it("answers a session Cloud does not have as missing, and never reaches Code", async () => {
    const w = await base();
    expect((await asked(w, "ada", { requestId: REQ(7), question: "q" }, SES_NONE)).status).toBe(404);
    expect(w.code.calls).toEqual([]);
  });

  it("refuses a body that is not exactly a request id and a question of 1 to 1,000 characters, before Code sees it", async () => {
    const w = await base();
    for (const bad of [{}, { question: "q" }, { requestId: REQ(8) }, { requestId: "not-a-uuid", question: "q" }, { requestId: REQ(8), question: "" }, { requestId: REQ(8), question: "   " }, { requestId: REQ(8), question: "x".repeat(1_001) },
      { requestId: REQ(8), question: "q", taskId: TASK_B }, { requestId: REQ(8), question: 5 }, "text", null, [1]]) {
      const answer = await asked(w, "ada", bad);
      expect(answer.status, JSON.stringify(bad).slice(0, 60)).toBe(400);
    }
    expect(w.code.calls).toEqual([]);
    expect(readAskBody({ requestId: REQ(9), question: "x".repeat(1_000) })).toBeDefined();
  });

  it("needs the sign-in's CSRF token like every write, and a signed-out person asks nothing", async () => {
    const w = await base();
    const noCsrf = await w.call("POST", askPath(), { cookie: w.ada.cookie, body: { requestId: REQ(10), question: "q" } });
    expect(noCsrf.status).toBeGreaterThanOrEqual(400);
    const out = await w.call("POST", askPath(), { body: { requestId: REQ(10), question: "q" } });
    expect(out.status).toBeGreaterThanOrEqual(400);
    expect(w.code.calls).toEqual([]);
  });

  it("reads only the Ask's id, its state and a bounded answer: a queued, failed or oversized answer, and an answer that does not read", async () => {
    const w = await base();
    w.code.flags.reply = "queued";
    expect(parsed(await asked(w, "ada", { requestId: REQ(11), question: "q" }))).toEqual({ askId: ASK_ID, state: "queued" });
    w.code.flags.reply = "failed";
    expect(parsed(await asked(w, "ada", { requestId: REQ(12), question: "q" }))).toEqual({ askId: ASK_ID, state: "failed" });
    w.code.flags.reply = "huge";
    const huge = parsed(await asked(w, "ada", { requestId: REQ(13), question: "q" }));
    expect((huge["answer"] as string).length).toBeLessThanOrEqual(8_000);
    for (const reply of ["garbage", "unknownState"] as const) {
      w.code.flags.reply = reply;
      const refused = await asked(w, "ada", { requestId: REQ(14), question: "q" });
      expect(refused.status, reply).toBe(502);
      expect(refused.body).not.toContain("teleported");
    }
    expect(projectAsk({ askId: "ask_x", state: "answered" })).toBeUndefined();
    expect(projectAsk({ askId: ASK_ID, state: "answered", answer: 5 })).toBeUndefined();
  });

  it("another person cannot read an Ask by its id", async () => {
    const w = await base();
    await asked(w, "ada", { requestId: REQ(15), question: "q" });
    w.code.flags.calMayAsk = true;
    const other = await w.call("GET", `/v1/web/sessions/${SES_A}/asks/${ASK_ID}`, { cookie: w.cal.cookie });
    expect(other.status).toBe(404);
  });
});
