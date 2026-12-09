/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument */
// Lead 4 slice J3: the smart Just answer's web door and the start box's suggestion through Cloud's handler, answered from Code's J1 answer service and its start-suggest route as the signed-in person.
// The pretend Code keeps two companies and three projects and applies Code's rule (a role on THAT project, in the project's own company; an owner or admin reads every project of their company).
// Cloud must: be OFF unless the deployment says so (no Code call), pass the person's own token, put the project only into Code's path, forward only known body fields with `channel: "web"` it sets itself,
// rebuild Code's answers field by field, refuse an answer that does not read, and answer refusals in fixed words (no echo of input or of Code's text).
import { describe, expect, it } from "vitest";
import {
  ANSWERS_ANSWERS, ANSWERS_WORDS, CodeClient, LocalSessionStore, LocalWorkSessionStore, answerObject, suggestObject, type CloudRequest, type CodeSession,
} from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import {
  ANSWERS_WORDS as APP_WORDS, ANSWER_WORDS, ANSWER_SOURCES_MAX, AnswerResponseSchema, AnswerAskBodySchema, AnswerHistoryResponseSchema, START_SUGGEST_WORDS, START_SMALL_TALK_WORDS, StartSuggestResponseSchema,
} from "../../packages/contracts/src/app-answers.js";

const CODE = "https://code.example.test";
const A = "org_aaaaaaaaaaaaaaaaaaaa", B = "org_bbbbbbbbbbbbbbbbbbbb";
const ADA = "a".repeat(64), PAM = "b".repeat(64), BOB = "c".repeat(64), NOB = "d".repeat(64);
const LEAK = "SENSITIVE-CODE-DETAIL";
const SHA = "a".repeat(40);
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

interface Person { id: string; company?: string; role?: "owner" | "admin" | "member"; grants: Record<string, "administrator" | "developer"> }
const PEOPLE: Record<string, Person> = {
  "ada-token": { id: ADA, company: A, role: "owner", grants: {} },
  "pam-token": { id: PAM, company: A, role: "member", grants: { payments: "developer" } },
  "bob-token": { id: BOB, company: B, role: "admin", grants: {} },
  "nob-token": { id: NOB, grants: {} },
};
const PROJECTS: Record<string, string> = { payments: A, billing: A, ledger: B };

interface CodeCall { method: string; path: string; search: string; authorization: string | undefined; headers: Record<string, string>; body: unknown }
type Override = (call: CodeCall, person: Person) => Response | undefined;

const goodAnswer = (extra: Record<string, unknown> = {}) => ({
  answerId: "a1234567890", threadId: "t-1234", outcome: "answered", text: "Refunds last 30 days. [1]", unconfirmed: [], wikiPages: [{ pageId: "billing", title: "billing" }],
  sources: [{ n: 1, repo: "web", path: "src/refund.ts", line: 3, lineEnd: 9, commit: SHA }], action: { kind: "quick_task", label: "Start a Quick task", title: "Change the refund window" }, ...extra,
});
const NOT_SET_UP = { threadId: "t-1234", outcome: "not_set_up", text: "", honesty: ANSWER_WORDS.notSetUp, unconfirmed: [], sources: [], wikiPages: [] };

function setUp(options: { override?: Override } = {}) {
  const calls: CodeCall[] = [];
  const logged: Array<Record<string, unknown>> = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const headers = { ...(init?.headers as Record<string, string> | undefined) };
    const call: CodeCall = { method: init?.method ?? "GET", path: url.pathname, search: url.search, authorization: headers["authorization"], headers, body: typeof init?.body === "string" ? JSON.parse(init.body) as unknown : undefined };
    calls.push(call);
    const person = PEOPLE[(call.authorization ?? "").replace(/^Bearer /u, "")];
    if (url.pathname === "/v1/auth/token") return json(400, { error: "invalid_grant" });
    if (person === undefined) return json(401, {});
    const replaced = options.override?.(call, person);
    if (replaced !== undefined) return replaced;
    if (url.pathname === "/v1/dev/access") {
      return json(200, { developerId: person.id, displayName: "Someone", administrator: false, ...(person.company === undefined ? {} : { companyId: person.company, companyRole: person.role }), projects: [], notices: [] });
    }
    // J5: "Not right": Code's rule is the same role rule here (the real route also needs the asker; the pretend Code lets any person with a role press).
    const notRight = /^\/v1\/app\/projects\/([^/]+)\/answers\/([^/]+)\/not-right$/u.exec(url.pathname);
    if (notRight !== null && call.method === "POST") {
      const name = decodeURIComponent(notRight[1]!);
      const allowed = person.company !== undefined && PROJECTS[name] === person.company && (person.role === "owner" || person.role === "admin" || person.grants[name] !== undefined);
      return allowed ? json(200, { answerId: decodeURIComponent(notRight[2]!), state: "queued", claims: 1 }) : json(404, { error: { code: "NOT_FOUND", message: `answer not there ${LEAK}` } });
    }
    const match = /^\/v1\/app\/projects\/([^/]+)\/(answers|code\/suggest)$/u.exec(url.pathname);
    if (match === null || call.method !== "POST") return json(404, { error: { code: "NOT_FOUND", message: "route not found" } });
    const project = decodeURIComponent(match[1]!);
    const admin = person.role === "owner" || person.role === "admin";
    if (person.company === undefined || PROJECTS[project] !== person.company || (!admin && person.grants[project] === undefined)) return json(404, { error: { code: "NOT_FOUND", message: `project not found ${LEAK}` } });
    return match[2] === "answers" ? json(200, goodAnswer()) : json(200, { kind: "small_change", classifier: "ok", pick: "quick" });
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "projects:members", fetch: fetchImpl });
  const handler = createCloudHandler({
    client, store, work: new LocalWorkSessionStore(), origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" },
    callbackPath: "/callback", secureCookies: true, log: (event) => { logged.push(event); }, now: () => new Date(Date.UTC(2026, 10, 17)),
  });
  const cookies = new Map<string, { cookie: string; "x-rovara-csrf": string }>();
  const as = async (token: string) => {
    const known = cookies.get(token);
    if (known !== undefined) return known;
    const person = PEOPLE[token] ?? { id: "f".repeat(64), grants: {} };
    // The stored sign-in names company A as owner for everyone: Cloud must use Code's live answer, never this.
    const access = { developerId: person.id, displayName: "Someone", administrator: false, companyId: A, companyRole: "owner", projects: [], notices: [] } as CodeSession["access"];
    await store.create(`cookie-${token}`, { accessToken: token, refreshToken: `r-${token}`, csrf: "csrf", signedInAt: "2026-11-17T00:00:00.000Z", access });
    const made = { cookie: `rovara_cloud_session=cookie-${token}`, "x-rovara-csrf": "csrf" };
    cookies.set(token, made);
    return made;
  };
  const send = async (method: string, target: string, headers: Record<string, string>, body?: unknown) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: { ...headers, "content-type": "application/json" }, ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) };
    const answered = await handler(request);
    return { status: answered!.status, body: JSON.parse(answered!.body), text: answered!.body };
  };
  const codeCalls = () => calls.filter((call) => call.path !== "/v1/dev/access");
  return { as, send, calls, logged, codeCalls };
}
const NOT_RIGHT = "/v1/web/projects/payments/answers/a1234567890/not-right";
const ASK = "/v1/web/projects/payments/answers", SUGGEST = "/v1/web/projects/payments/code/suggest";
const ask = (extra: Record<string, unknown> = {}) => ({ requestId: "request-0001", question: "How long do refunds last?", ...extra });
const text = (extra: Record<string, unknown> = {}) => ({ requestId: "request-0001", text: "Fix the typo in the README", ...extra });
const err = (answer: { body: any }) => answer.body.error as { code: string; message: string };
const fixed = (key: keyof typeof ANSWERS_ANSWERS) => ({ status: ANSWERS_ANSWERS[key].status, error: (ANSWERS_ANSWERS[key].body as { error: unknown }).error });
const asFixed = (answer: { status: number; body: any }) => ({ status: answer.status, error: err(answer) });

describe("the fixed words and limits", () => {
  it("are the same in Cloud's server and in the app's contracts, and the contract mirrors Code's (J1 b40976f3e)", () => {
    expect({ ...ANSWERS_WORDS }).toEqual({ ...APP_WORDS });
    // Only Cloud's own words are kept: no copy of Code's sentences (Cloud shows whatever Code sends).
    expect(Object.keys(ANSWER_WORDS).sort()).toEqual(["badRequest", "notFound", "notSetUp", "projectNotFound", "rate", "unavailable"]);
    expect(ANSWER_WORDS.projectNotFound).toBe("project not found");
    expect(ANSWER_WORDS.rate).toBe("You've asked a lot of questions lately. Try again a little later.");
    expect(START_SUGGEST_WORDS.rate).toBe("You've asked for a lot of suggestions lately. Try again a little later.");
    expect(ANSWER_SOURCES_MAX).toBe(8);
    expect(Object.keys(START_SMALL_TALK_WORDS)).toEqual(["greeting", "thanks", "help", "ack"]);
  });
});

describe("asking", () => {
  it("a person with a role asks: Code gets their own token, the project only in its path, and a body Cloud rebuilt with channel 'web'", async () => {
    const w = setUp();
    const res = await w.send("POST", ASK, { ...await w.as("pam-token"), "x-rovara-company": B }, ask({ threadId: "t-1234", context: "Task: Fix refunds" }));
    expect(res.status).toBe(200);
    expect(AnswerResponseSchema.parse(res.body)).toMatchObject({ outcome: "answered", sources: [{ n: 1, repo: "web" }], action: { label: "Start a Quick task" } });
    expect(w.codeCalls()).toEqual([expect.objectContaining({ method: "POST", path: "/v1/app/projects/payments/answers", search: "", authorization: "Bearer pam-token",
      body: { requestId: "request-0001", question: "How long do refunds last?", channel: "web", threadId: "t-1234", context: "Task: Fix refunds" } })]);
    for (const call of w.calls) expect(JSON.stringify(call.headers)).not.toContain(B);
  });

  it("a company owner asks about every project of their company", async () => {
    const w = setUp();
    expect((await w.send("POST", "/v1/web/projects/billing/answers", await w.as("ada-token"), ask())).status).toBe(200);
  });

  it("two projects of one company: a person with a role on payments only is refused billing in fixed words that name nothing", async () => {
    const w = setUp();
    const res = await w.send("POST", "/v1/web/projects/billing/answers", await w.as("pam-token"), ask());
    expect(asFixed(res)).toEqual(fixed("notFound"));
    expect(res.text).not.toContain(LEAK);
    expect(res.text).not.toContain("billing");
  });

  it("two companies: another company's project is refused for an owner and a member; a person in no company never reaches Code's answers", async () => {
    const w = setUp();
    for (const token of ["ada-token", "pam-token"]) {
      const res = await w.send("POST", "/v1/web/projects/ledger/answers", await w.as(token), ask());
      expect(asFixed(res)).toEqual(fixed("notFound"));
      expect(res.text).not.toContain(LEAK);
    }
    expect(asFixed(await w.send("POST", ASK, await w.as("bob-token"), ask()))).toEqual(fixed("notFound"));
    const before = w.codeCalls().length;
    const none = await w.send("POST", ASK, await w.as("nob-token"), ask());
    expect(none.status).toBeGreaterThanOrEqual(400);
    expect(w.codeCalls().length).toBe(before);
  });

  it("a malformed project name is refused without asking Code", async () => {
    const w = setUp();
    for (const name of ["Payments", "pay..ments", "-x", "a".repeat(80)]) expect(asFixed(await w.send("POST", `/v1/web/projects/${name}/answers`, await w.as("pam-token"), ask()))).toEqual(fixed("notFound"));
    expect(w.codeCalls()).toEqual([]);
  });

  it("the browser cannot name a company, a person or a channel, and a bad body never reaches Code", async () => {
    const w = setUp();
    const headers = await w.as("pam-token");
    for (const body of [ask({ channel: "slack" }), ask({ company: B }), ask({ personId: ADA }), ask({ requestId: "short" }), ask({ question: "" }), ask({ question: "x".repeat(1_001) }), ask({ question: "a\u0000b" }),
      ask({ threadId: "bad thread" }), ask({ context: "a‮b" }), ask({ context: "x".repeat(301) }), "[]", "null", { question: "no request id" }]) {
      expect(asFixed(await w.send("POST", ASK, headers, body))).toEqual(fixed("invalid"));
    }
    expect(asFixed(await w.send("POST", ASK + "?x=1", headers, ask()))).toEqual(fixed("invalid"));
    // A body that is not JSON at all is the handler's own 400 before any route runs.
    expect((await w.send("POST", ASK, headers, "not json")).status).toBe(400);
    expect(w.codeCalls()).toEqual([]);
  });

  it("'not set up' is a real answer: 200, the fixed words, no action", async () => {
    const w = setUp({ override: (call) => (/\/answers$/u.test(call.path) ? json(200, NOT_SET_UP) : undefined) });
    const res = await w.send("POST", ASK, await w.as("pam-token"), ask());
    expect(res.status).toBe(200);
    expect(AnswerResponseSchema.parse(res.body)).toMatchObject({ outcome: "not_set_up", honesty: ANSWER_WORDS.notSetUp, text: "", sources: [] });
    expect(res.body.action).toBeUndefined();
  });
});

describe("an answer that does not read is refused whole", () => {
  const bad = (name: string, answer: Record<string, unknown>) => it(name, async () => {
    const w = setUp({ override: (call) => (/\/answers$/u.test(call.path) ? json(200, answer) : undefined) });
    const res = await w.send("POST", ASK, await w.as("pam-token"), ask());
    expect(asFixed(res)).toEqual(fixed("unreadable"));
    expect(res.text).not.toContain("CANARY");
  });
  bad("an extra field", goodAnswer({ cost: 12, CANARY: 1 }));
  bad("a marker that names no source", goodAnswer({ text: "Refunds last 30 days. [2] CANARY" }));
  bad("a marker 0", goodAnswer({ text: "Refunds last 30 days. [0] CANARY" }));
  bad("a marker past the sources", goodAnswer({ text: "Refunds last 30 days. [12] CANARY" }));
  bad("sources not numbered 1..n", goodAnswer({ sources: [{ n: 2, repo: "web", path: "src/refund.ts", line: 3, commit: SHA }] }));
  bad("a source at a commit that is not one", goodAnswer({ sources: [{ n: 1, repo: "web", path: "src/refund.ts", line: 3, commit: "main" }] }));
  bad("a source path that climbs out", goodAnswer({ sources: [{ n: 1, repo: "web", path: "../etc/passwd", line: 3, commit: SHA }] }));
  bad("a button whose words are too long CANARY", goodAnswer({ action: { kind: "quick_task", label: "x".repeat(61) + "CANARY", title: "x" } }));
  bad("a button whose words carry a control character CANARY", goodAnswer({ action: { kind: "quick_task", label: "Go\u0007CANARY", title: "x" } }));
  bad("a button of another kind CANARY", goodAnswer({ action: { kind: "delete_everything", label: "Start", title: "x" } }));
  it("shows a button's words as Code sent them (a reworded label reads)", async () => {
    const w = setUp({ override: (call) => (/\/answers$/u.test(call.path) ? json(200, goodAnswer({ action: { kind: "quick_task", label: "Begin a quick task", title: "x" } })) : undefined) });
    const res = await w.send("POST", ASK, await w.as("pam-token"), ask());
    expect(res.status).toBe(200);
    expect(res.body.action).toEqual({ kind: "quick_task", label: "Begin a quick task", title: "x" });
  });
  bad("an action on 'not set up'", { ...NOT_SET_UP, action: { kind: "quick_task", label: "Start a Quick task", title: "x" } });
  bad("text on 'not found'", goodAnswer({ outcome: "not_found" }));
  bad("an unknown outcome", goodAnswer({ outcome: "certain" }));
  bad("control characters in the text", goodAnswer({ text: "a\u0000b [1]" }));
  bad("an answer id that is not one", goodAnswer({ answerId: "a b" }));
  bad("too many sources", goodAnswer({ sources: Array.from({ length: 9 }, (_, i) => ({ n: i + 1, repo: "web", path: "src/a.ts", line: 1, commit: SHA })), text: "x" }));
  it("rebuilds only known fields and keeps the fixed action", () => {
    const rebuilt = answerObject(goodAnswer()) as any;
    expect(Object.keys(rebuilt).sort()).toEqual(["action", "answerId", "outcome", "sources", "text", "threadId", "unconfirmed", "wikiPages"]);
    expect(rebuilt.action).toEqual({ kind: "quick_task", label: "Start a Quick task", title: "Change the refund window" });
  });
});

describe("refusals are Cloud's fixed words", () => {
  it("a dispatched answer's 401 stays unknown even when renewal ends the sign-in", async () => {
    const w = setUp({ override: call => /\/answers$/u.test(call.path) ? json(401, { error: { code: "AUTH_REQUIRED", message: LEAK } }) : undefined });
    const res = await w.send("POST", ASK, await w.as("pam-token"), ask());
    expect(res.status).toBe(503);
    expect(res.body.error.message).toMatch(/outcome.*unknown.*check.*status/iu);
    expect(res.text).not.toContain(LEAK);
    expect(w.codeCalls().filter(call => call.path.endsWith("/answers"))).toHaveLength(1);
  });
  const refuse = (status: number, message: string, code = "X") => (call: CodeCall) => (/\/(answers|suggest)$/u.test(call.path) ? json(status, { error: { code, message } }) : undefined);
  it.each([
    [404, "route not found", "NOT_FOUND", "notYet"], [404, "That is not on the core engine on this install yet.", "NOT_FOUND", "notYet"], [404, `project not found ${LEAK}`, "NOT_FOUND", "notFound"], [500, `boom ${LEAK}`, "X", "unavailable"],
  ] as const)("Code %i %s becomes the fixed '%s'", async (status, message, code, key) => {
    const w = setUp({ override: refuse(status, message, code) });
    const res = await w.send("POST", ASK, await w.as("pam-token"), ask(), );
    expect(asFixed(res)).toEqual(fixed(key));
    expect(res.text).not.toContain(LEAK);
    expect(res.text).not.toContain("request-0001");
    expect(res.text).not.toContain("refunds");
  });
  it.each([
    [403, `no ${LEAK}`, "FORBIDDEN"], [400, `bad ${LEAK}`, "CONFIG_INVALID"], [429, "This project has reached its spending limit for now.", "TOO_MANY_REQUESTS"], [429, "Answers are paused for this month.", "TOO_MANY_REQUESTS"],
    [429, `slow ${LEAK}`, "TOO_MANY_REQUESTS"], [503, `down ${LEAK}`, "RUNTIME_UNAVAILABLE"], [409, "A sentence only a newer Code knows.", "CONFLICT"],
  ] as const)("Code %i %s is shown as Code sent it, with Code's status and code", async (status, message, code) => {
    const w = setUp({ override: refuse(status, message, code) });
    const res = await w.send("POST", ASK, await w.as("pam-token"), ask(), );
    expect({ status: res.status, error: err(res) }).toEqual({ status, error: { code, message } });
    expect(res.text).not.toContain("request-0001");
    expect(res.text).not.toContain("refunds");
  });
  it("a refusal with no readable sentence, or a sign-in or step-up code, is Cloud's fixed words", async () => {
    for (const [status, body, key] of [[403, { error: { code: "FORBIDDEN" } }, "forbidden"], [400, { error: { code: "CONFIG_INVALID", message: "" } }, "invalid"], [429, { error: { code: "X" } }, "rate"], [503, { error: {} }, "unavailable"], [403, { error: { code: "REAUTH_REQUIRED", message: LEAK } }, "forbidden"]] as const) {
      const w = setUp({ override: (call) => (/\/answers$/u.test(call.path) ? json(status, body) : undefined) });
      const res = await w.send("POST", ASK, await w.as("pam-token"), ask());
      expect(asFixed(res)).toEqual(fixed(key));
      expect(res.text).not.toContain(LEAK);
    }
  });
});

it("logs only the upstream status when Ask is unavailable, never the question or provider text", async () => {
  const w = setUp({ override: (call: CodeCall) => /\/(answers|suggest)$/u.test(call.path) ? json(503, { error: { code: "RUNTIME_UNAVAILABLE", message: `down ${LEAK}` } }) : undefined });
  await w.send("POST", ASK, await w.as("pam-token"), ask({ question: `private ${LEAK}` }));
  expect(w.logged).toContainEqual({ event: "cloud.answers_unavailable", status: 503 });
  expect(JSON.stringify(w.logged)).not.toContain(LEAK);
  expect(JSON.stringify(w.logged)).not.toContain("private");
});

it("distinguishes an unreadable answer from an upstream outage without exposing content", async () => {
  const results = [];
  for (const [status, body, key, event] of [
    [200, goodAnswer({ text: `private ${LEAK}`, extra: LEAK }), "unreadable", { event: "cloud.answers_unreadable" }],
    [503, { error: { code: "RUNTIME_UNAVAILABLE" } }, "unavailable", { event: "cloud.answers_unavailable", status: 503 }],
  ] as const) {
    const w = setUp({ override: call => call.path.endsWith("/answers") ? json(status, body) : undefined });
    const res = await w.send("POST", ASK, await w.as("pam-token"), ask({ question: `private ${LEAK}` }));
    expect(asFixed(res)).toEqual(fixed(key));
    expect(w.logged).toEqual([event]);
    expect(JSON.stringify(w.logged)).not.toContain(LEAK);
    expect(res.text).not.toContain(LEAK);
    results.push(res.body);
  }
  expect(results[0]).not.toEqual(results[1]);
});

it.each([403, 503])("logs only a fixed cause when the live Ask access check fails (%i)", async status => {
  const w = setUp({ override: call => call.path === "/v1/dev/access" ? json(status, { error: { code: LEAK, message: `private ${LEAK}` } }) : undefined });
  const res = await w.send("POST", ASK, await w.as("pam-token"), ask({ question: `private ${LEAK}` }));
  expect(asFixed(res)).toEqual(fixed("unavailable"));
  expect(w.codeCalls()).toEqual([]);
  expect(w.logged).toEqual([{ event: "cloud.answers_unavailable", code: "ACCESS_CHECK_FAILED" }]);
  expect(JSON.stringify(w.logged)).not.toContain(LEAK);
  expect(res.text).not.toContain(LEAK);
});

describe("B8: the Ask box's edge cases", () => {
  it("a repeat of a NOT FOUND question (Code's earlier Code replays the fixed words as the text) is the not-found answer, never 'Couldn't answer that just now'", async () => {
    const replayed = { answerId: "a1234567890", threadId: "t-1234", outcome: "not_found", text: "I don't know. The wiki and the code I can read do not cover this.", unconfirmed: [], sources: [], wikiPages: [] };
    const w = setUp({ override: (call) => (/\/answers$/u.test(call.path) ? json(200, replayed) : undefined) });
    const res = await w.send("POST", ASK, await w.as("pam-token"), ask());
    expect(res.status).toBe(200);
    expect(AnswerResponseSchema.parse(res.body)).toMatchObject({ outcome: "not_found", text: "", honesty: replayed.text, sources: [] });
  });

  it("the same not-found answer in Code's own current shape (empty text, the words as honesty) reads as it always did", async () => {
    const own = { answerId: "a1234567890", threadId: "t-1234", outcome: "not_found", text: "", honesty: "I don't know. The wiki and the code I can read do not cover this.", unconfirmed: [], sources: [], wikiPages: [], action: { kind: "quick_task", label: "Start a Quick task", title: "x" } };
    const w = setUp({ override: (call) => (/\/answers$/u.test(call.path) ? json(200, own) : undefined) });
    const res = await w.send("POST", ASK, await w.as("pam-token"), ask());
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ outcome: "not_found", text: "", honesty: own.honesty });
  });

  it("a not-found with sources, or with text AND honesty, or with text that is not one plain line of words, is still refused whole", async () => {
    const base = { answerId: "a1234567890", threadId: "t-1234", outcome: "not_found", unconfirmed: [], wikiPages: [] };
    for (const [name, answer] of [
      ["a source", { ...base, text: "", sources: [{ n: 1, repo: "web", path: "src/a.ts", line: 1, commit: SHA }] }],
      ["text and honesty both", { ...base, text: "Invented CANARY", honesty: "I don't know.", sources: [] }],
      ["a marker in the words", { ...base, text: "I don't know. [1] CANARY", sources: [] }],
      ["words over 300", { ...base, text: "x".repeat(301), sources: [] }],
      ["a control character", { ...base, text: "a\u0000b", sources: [] }],
    ] as const) {
      const w = setUp({ override: (call) => (/\/answers$/u.test(call.path) ? json(200, answer) : undefined) });
      expect(asFixed(await w.send("POST", ASK, await w.as("pam-token"), ask())), name).toEqual(fixed("unreadable"));
    }
  });

  it("Code's 429 sentences (the project's limit, the month paused, the real rate limit) are each shown as Code sent them, with a 429; a 429 with no sentence is the fixed rate words", async () => {
    for (const message of ["Answers are paused for this month.", "This project has reached its spending limit for now.", ANSWER_WORDS.rate, `Answers are paused for this month. ${LEAK}`]) {
      const w = setUp({ override: (call) => (/\/answers$/u.test(call.path) ? json(429, { error: { code: "TOO_MANY_REQUESTS", message } }) : undefined) });
      const res = await w.send("POST", ASK, await w.as("pam-token"), ask());
      expect({ status: res.status, error: err(res) }, message).toEqual({ status: 429, error: { code: "TOO_MANY_REQUESTS", message } });
    }
    const bare = setUp({ override: (call) => (/\/answers$/u.test(call.path) ? json(429, { error: { code: "TOO_MANY_REQUESTS" } }) : undefined) });
    expect(asFixed(await bare.send("POST", ASK, await bare.as("pam-token"), ask()))).toEqual(fixed("rate"));
  });

  it("the suggestion route shows Code's own 429 sentence as sent, whatever it says", async () => {
    const w = setUp({ override: (call) => (/suggest$/u.test(call.path) ? json(429, { error: { code: "TOO_MANY_REQUESTS", message: "Answers are paused for this month." } }) : undefined) });
    const res = await w.send("POST", SUGGEST, await w.as("pam-token"), text());
    expect({ status: res.status, error: err(res) }).toEqual({ status: 429, error: { code: "TOO_MANY_REQUESTS", message: "Answers are paused for this month." } });
  });

  it("an answer whose text holds a plain number in brackets is still refused here (Code now neutralises them before it answers; this check stays as the guard)", () => {
    expect(() => answerObject(goodAnswer({ text: "The first is refunds[0]. [1]" }))).toThrow();
    expect(answerObject(goodAnswer({ text: "The first is refunds(0). [1]" }))).toMatchObject({ text: "The first is refunds(0). [1]" });
  });
});

describe("the start box's suggestion", () => {
  it("a person with a role gets the suggestion; Code gets the person's token and only requestId and text", async () => {
    const w = setUp();
    const res = await w.send("POST", SUGGEST, await w.as("pam-token"), text());
    expect(res.status).toBe(200);
    expect(StartSuggestResponseSchema.parse(res.body)).toEqual({ kind: "small_change", classifier: "ok", pick: "quick" });
    expect(w.codeCalls()).toEqual([expect.objectContaining({ method: "POST", path: "/v1/app/projects/payments/code/suggest", authorization: "Bearer pam-token", body: { requestId: "request-0001", text: "Fix the typo in the README" } })]);
  });

  it("no role, another project or company, and a bad body are refused in fixed words", async () => {
    const w = setUp();
    expect(asFixed(await w.send("POST", "/v1/web/projects/billing/code/suggest", await w.as("pam-token"), text()))).toEqual(fixed("notFound"));
    expect(asFixed(await w.send("POST", "/v1/web/projects/ledger/code/suggest", await w.as("ada-token"), text()))).toEqual(fixed("notFound"));
    const before = w.codeCalls().length;
    const headers = await w.as("pam-token");
    for (const body of [text({ extra: 1 }), text({ requestId: "x" }), text({ text: "" }), text({ text: "x".repeat(4_001) }), text({ text: "a\u0000b" })]) expect(asFixed(await w.send("POST", SUGGEST, headers, body))).toEqual(fixed("invalid"));
    expect(w.codeCalls().length).toBe(before + 0);
  });

  it("the suggestion shows Code's own 429 and 503 sentences as sent; with no sentence, or a 5xx, it is its own fixed words", async () => {
    for (const [status, code] of [[429, "TOO_MANY_REQUESTS"], [503, "RUNTIME_UNAVAILABLE"]] as const) {
      const w = setUp({ override: (call) => (/suggest$/u.test(call.path) ? json(status, { error: { code, message: `Code says ${LEAK}` } }) : undefined) });
      const res = await w.send("POST", SUGGEST, await w.as("pam-token"), text());
      expect({ status: res.status, error: err(res) }).toEqual({ status, error: { code, message: `Code says ${LEAK}` } });
    }
    for (const [status, body, key] of [[429, { error: { code: "X" } }, "suggestRate"], [503, { error: { code: "X" } }, "suggestUnavailable"], [500, { error: { code: "X", message: LEAK } }, "suggestUnavailable"]] as const) {
      const w = setUp({ override: (call) => (/suggest$/u.test(call.path) ? json(status, body) : undefined) });
      const res = await w.send("POST", SUGGEST, await w.as("pam-token"), text());
      expect(asFixed(res)).toEqual(fixed(key));
      expect(res.text).not.toContain(LEAK);
    }
  });

  it.each([
    [{ kind: "small_talk", classifier: "ok", pick: "answer", smallTalk: "greeting" }, true], [{ kind: "question", classifier: "ok", pick: "answer" }, true], [{ kind: "unclear", classifier: "ok", pick: "answer" }, true],
    [{ kind: "large_change", classifier: "ok", pick: "full" }, true], [{ kind: "unknown", classifier: "unavailable", pick: "answer" }, true], [{ kind: "unknown", classifier: "failed", pick: "answer" }, true],
    [{ kind: "small_talk", classifier: "ok", pick: "answer" }, false], [{ kind: "question", classifier: "ok", pick: "full" }, false], [{ kind: "large_change", classifier: "ok", pick: "quick" }, false],
    [{ kind: "unknown", classifier: "ok", pick: "answer" }, false], [{ kind: "unknown", classifier: "failed", pick: "quick" }, false], [{ kind: "question", classifier: "ok", pick: "answer", smallTalk: "help" }, false],
    [{ kind: "question", classifier: "failed", pick: "answer" }, false], [{ kind: "small_change", classifier: "ok", pick: "quick", reason: "CANARY" }, false], [{ kind: "deploy", classifier: "ok", pick: "quick" }, false],
  ] as const)("a suggestion %j reads: %s", (value, reads) => {
    if (reads) expect(suggestObject(value)).toMatchObject({ kind: value.kind, pick: value.pick });
    else expect(() => suggestObject(value)).toThrow();
  });
});

describe("starting from the start box names its path", () => {
  const start = async (body: Record<string, unknown>) => {
    const tasks: unknown[] = [];
    const w = setUp({ override: (call) => {
      if (call.method === "POST" && call.path === "/v1/dev/tasks") { tasks.push(call.body); return json(201, { task: { taskId: "11111111-1111-4111-8111-111111111111", project: "payments", title: "t", status: "queued", workflow: null } }); }
      return undefined;
    } });
    const res = await w.send("POST", "/v1/web/projects/payments/code", await w.as("pam-token"), { requestId: "11111111-1111-4111-8111-111111111111", input: { text: "Fix it" }, ...body });
    return { res, tasks };
  };
  it("no path is Quick (as always), 'quick' is Quick, 'full' is Full, anything else is refused before Code", async () => {
    expect(((await start({})).tasks[0] as any)?.workflowPath).toBe("QUICK");
    expect(((await start({ path: "quick" })).tasks[0] as any)?.workflowPath).toBe("QUICK");
    expect(((await start({ path: "full" })).tasks[0] as any)?.workflowPath).toBe("FULL");
    for (const path of ["FULL", "deploy", 1, null, ""]) {
      const bad = await start({ path });
      expect(bad.res.status).toBe(400);
      expect(bad.tasks).toEqual([]);
    }
  });
});

describe("Not right (lead 4 J5)", () => {
  it("passes the person's own token, the project and answer only in Code's path, an EMPTY body, and reads Code's reply field by field", async () => {
    const w = setUp();
    const res = await w.send("POST", NOT_RIGHT, { ...await w.as("pam-token"), "x-rovara-company": B }, {});
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ answerId: "a1234567890", state: "queued", claims: 1 });
    expect(w.codeCalls()).toEqual([expect.objectContaining({ method: "POST", path: "/v1/app/projects/payments/answers/a1234567890/not-right", search: "", authorization: "Bearer pam-token", body: {} })]);
    for (const call of w.calls) expect(JSON.stringify(call.headers)).not.toContain(B);
  });

  it("a body with anything in it, a query, a malformed answer id and a malformed project name are refused before Code is asked", async () => {
    const w = setUp();
    const headers = await w.as("pam-token");
    for (const [path, body] of [[NOT_RIGHT, { personId: "x" }], [`${NOT_RIGHT}?x=1`, {}], ["/v1/web/projects/payments/answers/a%2F1/not-right", {}], ["/v1/web/projects/payments/answers/ab/not-right", {}], ["/v1/web/projects/Bad%20Name/answers/a1234567890/not-right", {}]] as const) {
      const res = await w.send("POST", path, headers, body);
      expect([asFixed(res)], `${path}`).toEqual([path.includes("Bad") ? fixed("notFound") : fixed("invalid")]);
    }
    expect(w.codeCalls()).toEqual([]);
  });

  it("a person with no role, another company's project and a person with no company get fixed words that name nothing from Code", async () => {
    const w = setUp();
    const none = await w.send("POST", "/v1/web/projects/ledger/answers/a1234567890/not-right", await w.as("pam-token"), {});
    expect(asFixed(none)).toEqual(fixed("answerGone"));
    expect(none.text).not.toContain(LEAK);
    const noCompany = await w.send("POST", NOT_RIGHT, await w.as("nob-token"), {});
    expect(noCompany.status).toBeGreaterThanOrEqual(400);
    expect(noCompany.text).not.toContain(LEAK);
  });

  it("Code's refusals and a reply that does not read become fixed words", async () => {
    for (const [reply, key] of [[json(403, { error: { code: "FORBIDDEN" } }), "forbidden"], [json(503, { error: { message: LEAK } }), "notRightFailed"], [json(404, { error: { code: "NOT_FOUND", message: "route not found" } }), "notYet"],
      [json(200, { answerId: "a1234567890", state: "queued", claims: 1, extra: LEAK }), "notRightFailed"], [json(200, { answerId: "a1234567890", state: "hidden", claims: 1 }), "notRightFailed"], [json(200, { answerId: "a1234567890", state: "queued", claims: -1 }), "notRightFailed"]] as const) {
      const w = setUp({ override: (call) => (call.path.endsWith("/not-right") ? reply.clone() : undefined) });
      const res = await w.send("POST", NOT_RIGHT, await w.as("pam-token"), {});
      expect(asFixed(res)).toEqual(fixed(key));
      expect(res.text).not.toContain(LEAK);
    }
  });
});

// Task history is also the served capability: never infer support from a release label.
const TASK = "11111111-1111-4111-8111-111111111111";
const OTHER_TASK = "22222222-2222-4222-8222-222222222222";
const HISTORY = `/v1/web/projects/payments/tasks/${TASK}/answers`;
const taskSource = (extra: Record<string, unknown> = {}) => ({ n: 1, kind: "task_state", taskId: TASK, quote: "The current plan is waiting for approval.", ...extra });
const history = (extra: Record<string, unknown> = {}) => ({ entries: [{ answerId: "answer-0001", threadId: "thread-1", question: "What is waiting?", answer: "The plan is waiting. [1]", createdAt: "2026-11-22T12:00:00.000Z", sources: [taskSource()] }], more: false, ...extra });
const served = (call: CodeCall) => call.method === "GET" && call.path.endsWith(`/tasks/${TASK}/answers`) ? json(200, history()) : undefined;

describe("task-aware Ask deployment and history", () => {
 it("forwards taskId only after a valid served history read, using this person's token on both calls", async () => {
  const w = setUp({ override: served });
  expect((await w.send("POST", ASK, await w.as("pam-token"), ask({ taskId: TASK }))).status).toBe(200);
  expect(w.codeCalls().map(c => [c.method, c.path, c.authorization])).toEqual([["GET", `/v1/app/projects/payments/tasks/${TASK}/answers`, "Bearer pam-token"], ["POST", "/v1/app/projects/payments/answers", "Bearer pam-token"]]);
  expect(w.codeCalls()[1]!.body).toEqual({ ...ask(), channel: "web", taskId: TASK });
 });
 it("old Code receives the documented legacy request without taskId; history is unavailable", async () => {
  const w = setUp();
  expect((await w.send("POST", ASK, await w.as("pam-token"), ask({ taskId: TASK, context: "Task: Refunds" }))).status).toBe(200);
  expect(w.codeCalls().at(-1)!.body).toEqual({ ...ask(), context: "Task: Refunds", channel: "web" });
  expect(asFixed(await w.send("GET", HISTORY, await w.as("pam-token")))).toEqual(fixed("notYet"));
 });
 it("serves only the current asker's history and refuses query/body identity overrides", async () => {
  const w = setUp({ override: (call) => call.method === "GET" && call.path.endsWith(`/tasks/${TASK}/answers`) ? json(200, call.authorization === "Bearer pam-token" ? history() : { entries: [], more: false }) : undefined });
  expect((await w.send("GET", HISTORY, await w.as("pam-token"))).body).toEqual(history());
  expect((await w.send("GET", HISTORY, await w.as("ada-token"))).body).toEqual({ entries: [], more: false });
  for (const target of [HISTORY + "?person=pam", HISTORY.replace(TASK, "bad")]) expect((await w.send("GET", target, await w.as("pam-token"))).status).toBe(400);
  expect((await w.send("GET", HISTORY, await w.as("pam-token"), { person: "pam" })).status).toBe(400);
 });
 it("history checks sign-in/company before Code", async () => {
  const w = setUp({ override: served });
  expect((await w.send("GET", HISTORY, await w.as("nob-token"))).status).toBeGreaterThanOrEqual(400);expect(w.codeCalls()).toEqual([]);
 });
 it.each([403, 404, 500])("a real %s history refusal cannot silently become a task-aware or title-only send", async status => {
  const w = setUp({ override: c => c.method === "GET" && c.path.includes("/tasks/") ? json(status, { error: { code: status === 403 ? "FORBIDDEN" : "NOT_FOUND", message: "task inaccessible" } }) : undefined });
  const response = await w.send("POST", ASK, await w.as("pam-token"), ask({ taskId: TASK }));
  expect(status === 403 ? { status: response.status, error: err(response) } : asFixed(response)).toEqual(status === 403 ? { status: 403, error: { code: "FORBIDDEN", message: "task inaccessible" } } : fixed(status === 404 ? "notFound" : "unavailable"));
  expect(w.codeCalls().filter(c => c.method === "POST")).toEqual([]);
 });
 it.each(["bad", "", OTHER_TASK + "x", null, 1])("invalid taskId %s is refused without any task read or send", async taskId => {
  const w = setUp({ override: served });expect((await w.send("POST", ASK, await w.as("pam-token"), ask({ taskId }))).status).toBe(400);expect(w.codeCalls()).toEqual([]);
 });
 const badHistory = [null, [], {}, history({ entries: [null] }), history({ entries: "invalid" }), history({ more: "false" }), history({ extra: "leak" }), history({ entries: Array(1001).fill(history().entries[0]) }),
  ...[{ answerId: "!" }, { answerId: undefined }, { threadId: "!" }, { question: "x".repeat(2001) }, { answer: "x".repeat(6001) }, { createdAt: "yesterday" }, { createdAt: "2026-13-35T00:00:00Z" }, { extra: "leak" }, { sources: [taskSource({ taskId: OTHER_TASK })] }].map(extra => history({ entries: [{ ...history().entries[0], ...extra }] }))];
 it.each(badHistory.map((body, i) => [i, body] as const))("unreadable history %s refuses the whole read and cannot prove support", async (_i, body) => {
  const w = setUp({ override: c => c.method === "GET" && c.path.includes("/tasks/") ? json(200, body) : undefined });
  expect((await w.send("GET", HISTORY, await w.as("pam-token"))).status).toBe(503);
  expect((await w.send("POST", ASK, await w.as("pam-token"), ask({ taskId: TASK }))).status).toBe(503);
  expect(w.codeCalls().filter(c => c.method === "POST")).toEqual([]);
 });
 it("reads task-state citations only for the task whose capability was served; legacy code citations still work", async () => {
  const w = setUp({ override: c => served(c) ?? (c.path.endsWith("/answers") ? json(200, goodAnswer({ sources: [taskSource()] })) : undefined) });
  const response = await w.send("POST", ASK, await w.as("pam-token"), ask({ taskId: TASK }));
  expect(response.status).toBe(200);expect(AnswerResponseSchema.parse(response.body).sources).toEqual([taskSource()]);
  expect((await w.send("POST", ASK, await w.as("pam-token"), ask())).status).toBe(503);
  expect(AnswerAskBodySchema.parse(ask())).toEqual(ask());expect(AnswerAskBodySchema.parse(ask({ taskId: TASK })).taskId).toBe(TASK);
  expect(AnswerResponseSchema.parse(goodAnswer()).sources).toHaveLength(1);expect(AnswerHistoryResponseSchema.parse(history())).toEqual(history());
 });
 it.each([{ kind: "other" }, { taskId: OTHER_TASK }, { n: 2 }, { quote: "short" }, { quote: "x".repeat(601) }, { quote: "hidden\u0000control characters here" }, { extra: "leak" }])("refuses malformed task citation %j", async extra => {
  const w = setUp({ override: c => served(c) ?? (c.path === "/v1/app/projects/payments/answers" ? json(200, goodAnswer({ sources: [taskSource(extra)] })) : undefined) });
  expect((await w.send("POST", ASK, await w.as("pam-token"), ask({ taskId: TASK }))).status).toBe(503);
 });
});

it("accepts Code's documented lowercase task-id shape without imposing UUID version bits", async () => {
 const taskId = "00000000-0000-0000-0000-000000000000";
 expect(AnswerAskBodySchema.parse(ask({ taskId })).taskId).toBe(taskId);
 const w = setUp({ override: c => c.method === "GET" && c.path.includes("/tasks/") ? json(200, { entries: [], more: false }) : undefined });
 expect((await w.send("POST", ASK, await w.as("pam-token"), ask({ taskId }))).status).toBe(200);
 expect(w.codeCalls().at(-1)!.body).toMatchObject({ taskId });
});

it("an ended Code sign-in during the history capability read signs the person out", async () => {
 const w = setUp({ override: c => c.method === "GET" && c.path.includes("/tasks/") ? json(401, {}) : undefined });
 const response = await w.send("GET", HISTORY, await w.as("pam-token"));
 expect(response.status).toBe(401);expect(w.codeCalls().filter(c => c.method === "POST" && c.path.endsWith("/answers"))).toEqual([]);
});

it("an impossible calendar date cannot prove task-context support", async () => {
 const w = setUp({ override: c => c.method === "GET" && c.path.includes("/tasks/") ? json(200, history({ entries: [{ ...history().entries[0], createdAt: "2026-02-30T00:00:00Z" }] })) : undefined });
 expect((await w.send("GET", HISTORY, await w.as("pam-token"))).status).toBe(503);
 expect((await w.send("POST", ASK, await w.as("pam-token"), ask({ taskId: TASK }))).status).toBe(503);
 expect(w.codeCalls().filter(c => c.method === "POST")).toEqual([]);
});
