// The Changes tab's pull request diff (`/v1/web/sessions/{ses}/diff`), answered from Rovara Code's task diff as the signed-in person. A fake Code with two companies stands in: the task id comes from Cloud's own session
// record, the pull request must be one the task opened, Code's refusals pass through, a page is rebuilt as the app's `SessionDiff`, and paging follows Code's `more`.
import { describe, expect, it } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { projectDiff } from "../../packages/cloud-server/src/session-diff-routes.js";
import { SessionDiffReaderSchema, SessionDiffSchema } from "../../packages/contracts/src/session-views.js";

const CODE = "https://code.example.test";
const ADA = "a".repeat(64), BEA = "b".repeat(64), CAL = "c".repeat(64);
const TASK_A = "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", TASK_B = "7a9d0c1e-2b3a-4c5d-8e7f-001122334466";
const SES_A = "ses_aaaaaaaaaaaaaaaaaaaa", SES_B = "ses_bbbbbbbbbbbbbbbbbbbb", SES_NONE = "ses_zzzzzzzzzzzzzzzzzzzz";
const COMPANY_A = "org_aaaaaaaaaaaaaaaaaaaa", COMPANY_B = "org_bbbbbbbbbbbbbbbbbbbb";
const AT = "2026-12-10T10:02:00.000Z";
const URL_A = "https://github.com/acme/orders-web/pull/8", URL_B = "https://github.com/other/ledger/pull/3";

interface Who { developerId: string; name: string; company: string; token: string }
const WHO: Record<string, Who> = {
  "ada-code": { developerId: ADA, name: "Ada", company: "A", token: "ada-access" },
  "cal-code": { developerId: CAL, name: "Cal", company: "A", token: "cal-access" },
  "bea-code": { developerId: BEA, name: "Bea", company: "B", token: "bea-access" },
};
interface Call { path: string; token: string }

const file = (over: Record<string, unknown> = {}) => ({ path: "src/a.ts", additions: 2, deletions: 1, patch: "@@ -1,2 +1,3 @@\n a\n-b\n+c\n+d", ...over });

/** A fake Code with two companies. Ada owns TASK_A (company A; PR orders-web#8) and Cal may read it only when `calCanRead`; Bea owns TASK_B (company B; PR ledger#3). */
function fakeCode() {
  const calls: Call[] = [];
  const pages: Record<string, unknown> = {
    "orders-web:8:1": { repository: "orders-web", number: 8, page: 1, more: true, files: [file(), file({ path: "src/new.ts", patch: "@@ -0,0 +1,2 @@\n+x\n+y" })] },
    "orders-web:8:2": { repository: "orders-web", number: 8, page: 2, more: false, files: [file({ path: "src/gone.ts", patch: "@@ -1,2 +0,0 @@\n-x\n-y" })] },
    "ledger:3:1": { repository: "ledger", number: 3, page: 1, more: false, files: [file({ path: "secret-of-b.ts" })] },
  };
  const flags = { diff: "ok" as "ok" | "garbage" | "500", calCanRead: true, noUrl: false };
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
    if (url.pathname === "/v1/dev/access") return respond(200, { developerId: me.developerId, displayName: me.name, administrator: false, companyId: me.company === "A" ? COMPANY_A : COMPANY_B, companyRole: "member", projects: [{ name: "payments", access: "write" }] });
    calls.push({ path: url.pathname + url.search, token: me.token });
    const readable = (taskId: string) => (taskId === TASK_A && (me.developerId === ADA || (me.developerId === CAL && flags.calCanRead))) || (taskId === TASK_B && me.developerId === BEA);
    const task = /^\/v1\/dev\/tasks\/([^/]+)$/u.exec(url.pathname);
    if (task !== null && method === "GET") {
      const taskId = task[1]!;
      if (!readable(taskId)) return refuse(404, "TASK_NOT_FOUND", `no task ${taskId} of yours`);
      const pull = taskId === TASK_A ? { repository: "orders-web", number: 8, state: "open", ...(flags.noUrl ? {} : { url: URL_A }) } : { repository: "ledger", number: 3, state: "open", url: URL_B };
      return respond(200, { task: { taskId, title: "t", project: "payments", status: "RUNNING", createdAt: AT, updatedAt: AT, pullRequests: [pull] } });
    }
    const diff = /^\/v1\/dev\/tasks\/([^/]+)\/diff$/u.exec(url.pathname);
    if (diff !== null && method === "GET") {
      if (!readable(diff[1]!)) return refuse(404, "TASK_NOT_FOUND", `no task ${diff[1]!} of yours`);
      if (flags.diff === "500") return refuse(500, "RUNTIME_UNAVAILABLE", "down");
      if (flags.diff === "garbage") return respond(200, { files: "nope", more: false });
      const page = pages[`${url.searchParams.get("repository")}:${url.searchParams.get("number")}:${url.searchParams.get("page")}`];
      return page === undefined ? refuse(404, "NOT_FOUND", "no such pull request on this task") : respond(200, page);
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
  const handler = createCloudHandler({ client, store, work, origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date("2026-12-10T12:00:00.000Z") });
  const call = async (method: string, target: string, options: { cookie?: string; csrf?: string; body?: unknown } = {}) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: { ...(options.cookie ? { cookie: options.cookie } : {}), ...(options.csrf ? { "x-rovara-csrf": options.csrf } : {}) }, ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }) };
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
  return { ...context, ada: await context.signIn("ada-code"), cal: await context.signIn("cal-code"), bea: await context.signIn("bea-code") };
};
const path = (session = SES_A, query = "repository=orders-web&number=8&page=1") => `/v1/web/sessions/${session}/diff?${query}`;
const json = (response: { body: string }) => JSON.parse(response.body) as Record<string, unknown>;

describe("the pull request diff of a session", () => {
  it("answers Code's page as the person, in the shape the app reads, with the task id from Cloud's own record", async () => {
    const w = await base();
    const answer = await w.call("GET", path(), { cookie: w.ada.cookie });
    expect(answer.status).toBe(200);
    const body = SessionDiffReaderSchema.parse(json(answer));
    expect(SessionDiffSchema.parse(json(answer))).toEqual(body);
    expect(body.files.map((entry) => [entry.path, entry.status])).toEqual([["src/a.ts", "modified"], ["src/new.ts", "added"]]);
    expect(body.pullRequest).toEqual({ repository: "orders-web", number: 8, url: URL_A });
    expect(body.nextPage).toBe(2);
    expect(w.code.calls.map((call) => call.path)).toEqual([`/v1/dev/tasks/${TASK_A}?events=0`, `/v1/dev/tasks/${TASK_A}/diff?repository=orders-web&number=8&page=1`]);
    expect(w.code.calls.every((call) => call.token === "ada-access")).toBe(true);
  });

  it("pages: page 2 is asked of Code as page 2, shows a removed file, and the last page has no next page", async () => {
    const w = await base();
    const last = json(await w.call("GET", path(SES_A, "repository=orders-web&number=8&page=2"), { cookie: w.ada.cookie }));
    expect(SessionDiffSchema.parse(last).files[0]!.status).toBe("removed");
    expect(last["nextPage"]).toBeUndefined();
    expect(w.code.calls.at(-1)!.path).toBe(`/v1/dev/tasks/${TASK_A}/diff?repository=orders-web&number=8&page=2`);
  });

  it("with no page asked, reads page 1", async () => {
    const w = await base();
    const answer = await w.call("GET", path(SES_A, "repository=orders-web&number=8"), { cookie: w.ada.cookie });
    expect(answer.status).toBe(200);
    expect(w.code.calls.at(-1)!.path).toContain("page=1");
  });

  it("a request that is not valid is refused before Code is asked anything", async () => {
    const w = await base();
    for (const query of ["number=8", "repository=orders-web", "repository=Orders%2F..&number=8", "repository=orders-web&number=0", "repository=orders-web&number=x", "repository=orders-web&number=8&page=0", "repository=orders-web&number=8&page=101", "repository=orders-web&number=8&page=abc"]) {
      expect((await w.call("GET", path(SES_A, query), { cookie: w.ada.cookie })).status, query).toBe(400);
    }
    expect(w.code.calls).toEqual([]);
  });

  it("a pull request the task did not open is a 404 and its diff is not asked of Code", async () => {
    const w = await base();
    const answer = await w.call("GET", path(SES_A, "repository=ledger&number=3&page=1"), { cookie: w.ada.cookie });
    expect(answer.status).toBe(404);
    expect(answer.body).not.toContain("secret-of-b");
    expect(w.code.calls.some((call) => call.path.includes("/diff"))).toBe(false);
    expect((await w.call("GET", path(SES_A, "repository=orders-web&number=9"), { cookie: w.ada.cookie })).status).toBe(404);
  });

  it("an unknown session is a 404 and Code is asked nothing", async () => {
    const w = await base();
    expect((await w.call("GET", path(SES_NONE), { cookie: w.ada.cookie })).status).toBe(404);
    expect(w.code.calls).toEqual([]);
  });

  it("a task whose pull request address is missing is refused in fixed words", async () => {
    const w = await base();
    w.code.flags.noUrl = true;
    const answer = await w.call("GET", path(), { cookie: w.ada.cookie });
    expect(answer.status).toBe(502);
    expect(w.code.calls.some((call) => call.path.includes("/diff"))).toBe(false);
  });

  it("a page Code sends that does not read is refused in fixed words, and a Code failure passes through", async () => {
    const w = await base();
    w.code.flags.diff = "garbage";
    const refused = await w.call("GET", path(), { cookie: w.ada.cookie });
    expect(refused.status).toBe(502);
    expect(refused.body).not.toContain("nope");
    w.code.flags.diff = "500";
    expect((await w.call("GET", path(), { cookie: w.ada.cookie })).status).toBe(500);
  });
});

describe("who may read it: Code decides", () => {
  it("a reader Code lets read the task reads the diff; one it does not gets Code's refusal and no diff", async () => {
    const w = await base();
    expect((await w.call("GET", path(), { cookie: w.cal.cookie })).status).toBe(200);
    w.code.flags.calCanRead = false;
    w.code.calls.length = 0;
    const refused = await w.call("GET", path(), { cookie: w.cal.cookie });
    expect(refused.status).toBe(404);
    expect(json(refused)).toEqual({ error: { code: "TASK_NOT_FOUND", message: `no task ${TASK_A} of yours` } });
    expect(w.code.calls.some((call) => call.path.includes("/diff"))).toBe(false);
  });

  it("two companies: a person of one company reads nothing of the other's session, and each reads its own diff", async () => {
    const w = await base();
    const crossed = await w.call("GET", path(SES_B, "repository=ledger&number=3&page=1"), { cookie: w.ada.cookie });
    expect(crossed.status).toBe(404);
    expect(crossed.body).not.toContain("secret-of-b");
    expect(w.code.calls.some((call) => call.path.includes("/diff"))).toBe(false);
    const own = await w.call("GET", path(SES_B, "repository=ledger&number=3&page=1"), { cookie: w.bea.cookie });
    expect(own.status).toBe(200);
    expect(SessionDiffSchema.parse(json(own)).files[0]!.path).toBe("secret-of-b.ts");
  });

  it("a person who is not signed in reads nothing", async () => {
    const w = await base();
    expect((await w.call("GET", path())).status).toBe(401);
    expect(w.code.calls).toEqual([]);
  });
});

describe("rebuilding Code's page", () => {
  const pull = { repository: "orders-web", number: 8, url: URL_A };
  it("marks a patch the app cannot show: Code's too-long words, over the app's bound, no text with changes, no text without", () => {
    const tooLong = "This file's changes are too long to show here. Open the pull request to read them.";
    const body = projectDiff({ more: false, files: [file({ patch: tooLong }), file({ patch: "é".repeat(40_000) }), file({ patch: "" }), file({ patch: undefined, additions: 0, deletions: 0 })] }, 1, pull) as { files: Array<Record<string, unknown>> };
    expect(SessionDiffSchema.parse(body).files.map((entry) => [entry.patch, entry.patchOmitted])).toEqual([[undefined, "too_large"], [undefined, "too_large"], [undefined, "too_large"], [undefined, "binary"]]);
  });

  it("refuses a page that is not a list of readable files, and never offers a page past Code's limit", () => {
    expect(projectDiff(null, 1, pull)).toBeUndefined();
    expect(projectDiff({ files: [file({ additions: -1 })], more: false }, 1, pull)).toBeUndefined();
    expect(projectDiff({ files: [file({ path: "" })], more: false }, 1, pull)).toBeUndefined();
    expect(projectDiff({ files: [file({ patch: 7 })], more: false }, 1, pull)).toBeUndefined();
    expect(projectDiff({ files: Array.from({ length: 101 }, () => file()), more: false }, 1, pull)).toBeUndefined();
    expect(projectDiff({ files: [], more: true }, 100, pull)).toEqual({ files: [], pullRequest: pull });
  });

  it("keeps only the fields the app reads", () => {
    const body = projectDiff({ more: false, files: [file({ sha: "x", blob_url: "https://x", orgId: COMPANY_A })], orgId: COMPANY_A }, 1, pull);
    expect(JSON.stringify(body)).not.toMatch(/blob_url|orgId|"sha"/u);
  });
});
