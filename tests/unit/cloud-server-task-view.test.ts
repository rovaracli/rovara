// ONE-PLAN 1210: the task page's one read (`/v1/web/sessions/{ses}/view`, Code's task view, conditional) and its one write (`/v1/web/sessions/{ses}/actions/{a}`, Code's action door), as the signed-in person.
// The harness is the diff route's (two companies, a fake Code): the task id comes from Cloud's own record, Code's refusals pass through, and a Code without the routes is 501.
import { describe, expect, it } from "vitest";
import { DEV_ROUTES } from "@preplabsai/rovara-contracts/code-api";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { viewOf } from "../../packages/cloud-server/src/task-view-routes.js";
import { parseTaskView } from "../../packages/contracts/src/task-view.js";
import { VIEWS } from "../web/support/task-view-fixtures.js";

const CODE = "https://code.example.test";
const ADA = "a".repeat(64), BEA = "b".repeat(64), CAL = "c".repeat(64);
const TASK_A = "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", TASK_B = "7a9d0c1e-2b3a-4c5d-8e7f-001122334466";
const SES_A = "ses_aaaaaaaaaaaaaaaaaaaa", SES_B = "ses_bbbbbbbbbbbbbbbbbbbb", SES_NONE = "ses_zzzzzzzzzzzzzzzzzzzz";
const COMPANY_A = "org_aaaaaaaaaaaaaaaaaaaa", COMPANY_B = "org_bbbbbbbbbbbbbbbbbbbb";
const AT = "2026-12-10T10:02:00.000Z";
const DIGEST = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", DIGEST_NEW = "fedcba9876543210";
const URL_A = "https://github.com/acme/orders-web/pull/8", URL_B = "https://github.com/other/ledger/pull/3";

interface Who { developerId: string; name: string; company: string; token: string }
const WHO: Record<string, Who> = {
  "ada-code": { developerId: ADA, name: "Ada", company: "A", token: "ada-access" },
  "cal-code": { developerId: CAL, name: "Cal", company: "A", token: "cal-access" },
  "bea-code": { developerId: BEA, name: "Bea", company: "B", token: "bea-access" },
};
interface Call { path: string; token: string; ifNoneMatch?: string | undefined; body?: unknown }

const file = (over: Record<string, unknown> = {}) => ({ path: "src/a.ts", additions: 2, deletions: 1, patch: "@@ -1,2 +1,3 @@\n a\n-b\n+c\n+d", ...over });

/** A fake Code with two companies. Ada owns TASK_A (company A; PR orders-web#8) and Cal may read it only when `calCanRead`; Bea owns TASK_B (company B; PR ledger#3). */
function fakeCode() {
  const calls: Call[] = [];
  const pagesUnused: Record<string, unknown> = {
    "orders-web:8:1": { repository: "orders-web", number: 8, page: 1, more: true, files: [file(), file({ path: "src/new.ts", patch: "@@ -0,0 +1,2 @@\n+x\n+y" })] },
    "orders-web:8:2": { repository: "orders-web", number: 8, page: 2, more: false, files: [file({ path: "src/gone.ts", patch: "@@ -1,2 +0,0 @@\n-x\n-y" })] },
    "ledger:3:1": { repository: "ledger", number: 3, page: 1, more: false, files: [file({ path: "secret-of-b.ts" })] },
  };
  const flags = { view: "ok" as "ok" | "missing" | "other" | "card", door: "view" as "view" | "bodiless" | "confirm" | "approval" | "refused-approval" | "unknown" | "other-view" | "empty" | "list" | "bad-href" | "confirm-digest" | "confirm-lines" | "confirm-changed" | "confirm-fields", calCanRead: true, noUrl: false };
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
    const viewed = /^\/v1\/dev\/tasks\/([^/]+)\/view$/u.exec(url.pathname);
    if (viewed !== null && method === "GET") {
      if (flags.view === "missing") return refuse(404, "NOT_FOUND", "route not found");
      if (!readable(viewed[1]!)) return refuse(404, "TASK_NOT_FOUND", `no task ${viewed[1]!} of yours`);
      calls.at(-1)!.ifNoneMatch = headers["if-none-match"];
      // Code's tag is `"<version>-<16 hex>"` and Code compares it exactly: a tag of the version alone never matches.
      if (headers["if-none-match"] === CODE_ETAG) return new Response(null, { status: 304, headers: { etag: CODE_ETAG } });
      if (flags.view === "other") return respond(200, { view: { ...VIEWS["working"], id: TASK_B } });
      if (flags.view === "card") return respond(200, { view: { ...VIEWS["plan-approval-card-high"], id: viewed[1]! } });
      return new Response(JSON.stringify({ view: { ...VIEWS["working"], id: viewed[1]! } }), { status: 200, headers: { "content-type": "application/json", etag: CODE_ETAG } });
    }
    const pressed = /^\/v1\/dev\/tasks\/([^/]+)\/actions\/([^/]+)$/u.exec(url.pathname);
    if (pressed !== null && method === "POST") {
      if (flags.view === "missing") return refuse(404, "NOT_FOUND", "route not found");
      if (!readable(pressed[1]!)) return refuse(404, "TASK_NOT_FOUND", `no task ${pressed[1]!} of yours`);
      calls.at(-1)!.body = JSON.parse(bodyText) as unknown;
      if (flags.door === "bodiless") return new Response(null, { status: 204 });
      if (flags.door === "unknown") return respond(200, { status: "NEEDS_X" });
      if (flags.door === "other-view") return respond(200, { view: { ...VIEWS["working"], id: TASK_B } });
      if (flags.door === "empty") return respond(200, {});
      if (flags.door === "list") return respond(200, ["done"]);
      if (flags.door === "bad-href") return respond(200, { href: 42 });
      if (flags.door === "confirm-digest") return respond(200, { confirm: "Merging puts the code in main.", confirmDigest: DIGEST });
      if (flags.door === "confirm-lines") return respond(200, { confirm: "Approving a high risk plan.", confirmDigest: DIGEST, confirmLines: { title: "This plan is High risk", lines: ["Approving means Rovara may change how customers are charged.", "- It touches billing.", "x".repeat(700)], button: "Approve and build", danger: true } });
      if (flags.door === "confirm-fields") return respond(200, { confirm: "Close this task?", confirmDigest: DIGEST, title: "Close with unpublished work", fields: [{ kind: "choice", id: "discard", label: "Unpublished work in this task's workspace", required: true, options: [{ value: "discard", label: "Discard it and close" }] }] });
      if (flags.door === "confirm-changed") return respond(409, { error: { code: "TASK_ACTION_STALE", message: "What you were asked to confirm has changed. Read it again.", reason: "stale", writes: "none" }, confirm: "Merging puts the code in main, from a newer commit.", confirmDigest: DIGEST_NEW });
      if (flags.door === "confirm") return respond(202, { status: "NEEDS_CONFIRMATION", confirm: "Approving starts the build.", changes: ["Start the build"] });
      if (flags.door === "approval") return respond(202, { status: "NEEDS_ADMIN_APPROVAL", message: "This goes over the project's limit.", approvers: [{ id: "u1", name: "Ada Admin" }, "Lin Lead", 7], spendRequestId: "s-1" });
      if (flags.door === "refused-approval") return refuse(403, "APPROVAL_REQUIRED", "An admin has to approve merges here.");
      return respond(200, { view: { ...VIEWS["working"], id: pressed[1]!, version: 8 }, href: "https://github.com/acme/orders-web/pull/8", secret: "dropped" });
    }
    return refuse(404, "NOT_FOUND", "route not found");
  }) as typeof fetch;
  void pagesUnused;
  return { fetchImpl, calls, flags };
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
    const cookie = back.headers["set-cookie"]!.split(";")[0]!;
    const me = await call("GET", "/v1/web/me", { cookie });
    return { cookie, csrf: ((JSON.parse(me.body) as { csrf?: string }).csrf ?? "") };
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
const json = (response: { body: string }) => JSON.parse(response.body) as Record<string, unknown>;
const REQUEST = "0f1e2d3c-4b5a-4968-8776-655443322110";
/** What Code sends as the view's ETag (`taskViewEtag`: the version, a dash, 16 hex of the view's digest, quoted). */
const CODE_ETAG = '"7-0123456789abcdef"';

/** Whether Code's route table (vendored with the contracts) has a row for this method and path: a `{param}` segment matches one path segment. */
const inCodeTable = (method: string, path: string): boolean => DEV_ROUTES.some((route) => route.method === method && new RegExp(`^${route.path.replace(/\{[A-Za-z]+\}/gu, "[^/]+")}$`, "u").test(path.split("?")[0]!));

describe("W1211 D1: the paths Cloud asks Code for the task page are Code's own routes", () => {
  it("the view read and a door press go to rows of Code's route table (beta's view read answered 'route not found', so the page fell back)", async () => {
    const w = await base();
    await w.call("GET", `/v1/web/sessions/${SES_A}/view`, { cookie: w.ada.cookie });
    await w.call("POST", `/v1/web/sessions/${SES_A}/actions/step.retry`, { cookie: w.ada.cookie, csrf: w.ada.csrf, body: { requestId: REQUEST } });
    expect(w.code.calls.map((call) => call.path)).toEqual([`/v1/dev/tasks/${TASK_A}/view`, `/v1/dev/tasks/${TASK_A}/actions/step.retry`]);
    expect(inCodeTable("GET", w.code.calls[0]!.path)).toBe(true);
    expect(inCodeTable("POST", w.code.calls[1]!.path)).toBe(true);
  });
});

describe("the task view of a session (ONE-PLAN 1210)", () => {
  it("answers Code's view of the session's task, for the person, with the task id from Cloud's own record", async () => {
    const w = await base();
    const answer = await w.call("GET", `/v1/web/sessions/${SES_A}/view`, { cookie: w.ada.cookie });
    expect(answer.status).toBe(200);
    const view = parseTaskView(json(answer)["view"]);
    expect(view?.id).toBe(TASK_A);
    expect(view?.status).toBe("working");
    expect(w.code.calls.map((call) => call.path)).toEqual([`/v1/dev/tasks/${TASK_A}/view`]);
    expect(w.code.calls[0]!.ifNoneMatch).toBeUndefined();
  });
  it("passes Code's etag to the browser, header and body, exactly as Code sent it", async () => {
    const w = await base();
    const answer = await w.call("GET", `/v1/web/sessions/${SES_A}/view`, { cookie: w.ada.cookie });
    expect(answer.status).toBe(200);
    expect(answer.headers["etag"]).toBe(CODE_ETAG);
    expect(json(answer)["etag"]).toBe(CODE_ETAG);
  });
  it("asks conditionally with the exact tag Code gave (?since=<etag> is If-None-Match <etag>), and Code's 304 goes back as a bodiless 304", async () => {
    const w = await base();
    const answer = await w.call("GET", `/v1/web/sessions/${SES_A}/view?since=${encodeURIComponent(CODE_ETAG)}`, { cookie: w.ada.cookie });
    expect(answer.status).toBe(304);
    expect(answer.body ?? "").toBe("");
    expect(answer.headers["etag"]).toBe(CODE_ETAG);
    expect(w.code.calls[0]!.ifNoneMatch).toBe(CODE_ETAG);
  });
  it("a tag that is not the one Code holds is a whole read (200), and an older page's bare version number is sent quoted", async () => {
    const w = await base();
    const stale = await w.call("GET", `/v1/web/sessions/${SES_A}/view?since=${encodeURIComponent('"6-ffffffffffffffff"')}`, { cookie: w.ada.cookie });
    expect(stale.status).toBe(200);
    expect(w.code.calls[0]!.ifNoneMatch).toBe('"6-ffffffffffffffff"');
    const old = await w.call("GET", `/v1/web/sessions/${SES_A}/view?since=7`, { cookie: w.ada.cookie });
    expect(old.status).toBe(200);
    expect(w.code.calls[1]!.ifNoneMatch).toBe('"7"');
  });
  it("refuses a since that is neither a tag nor a version, before asking Code", async () => {
    const w = await base();
    for (const since of ["-1", "x", "1.5", "", '%22a%22%0d%0a']) expect((await w.call("GET", `/v1/web/sessions/${SES_A}/view?since=${since}`, { cookie: w.ada.cookie })).status, since).toBe(400);
    expect(w.code.calls).toEqual([]);
  });
  it("a Code without the view is 501 NOT_ON_CODE_YET (the app says so with Try again); an unknown session is 404; Code's refusal passes through", async () => {
    const w = await base();
    w.code.flags.view = "missing";
    const missing = await w.call("GET", `/v1/web/sessions/${SES_A}/view`, { cookie: w.ada.cookie });
    expect(missing.status).toBe(501);
    expect((json(missing)["error"] as { code: string }).code).toBe("NOT_ON_CODE_YET");
    w.code.flags.view = "ok";
    expect((await w.call("GET", `/v1/web/sessions/${SES_NONE}/view`, { cookie: w.ada.cookie })).status).toBe(404);
    w.code.flags.calCanRead = false;
    expect((await w.call("GET", `/v1/web/sessions/${SES_A}/view`, { cookie: w.cal.cookie })).status).toBe(404);
  });
  it("passes the plan card's approval fields, with their `value`, to the page untouched", async () => {
    const w = await base();
    w.code.flags.view = "card";
    const answer = await w.call("GET", `/v1/web/sessions/${SES_A}/view`, { cookie: w.ada.cookie });
    expect(answer.status).toBe(200);
    const fields = ((json(answer)["view"] as { card: { approval: { fields: unknown[] } } }).card.approval.fields);
    expect(fields).toEqual([expect.objectContaining({ id: "reason", kind: "text" }), expect.objectContaining({ id: "left_out_ack", kind: "tick", value: "yes" })]);
  });
  it("a view of another task is never passed on", async () => {
    const w = await base();
    w.code.flags.view = "other";
    expect((await w.call("GET", `/v1/web/sessions/${SES_A}/view`, { cookie: w.ada.cookie })).status).toBe(502);
    expect(viewOf({ view: { id: TASK_A, version: -1 } }, TASK_A)).toBeUndefined();
    expect(viewOf({ id: TASK_A, version: 3 }, TASK_A)).toEqual({ id: TASK_A, version: 3 });
  });
});

describe("the AI behaviour checks block of the proof (PROMPT-CHECKS-ACCESS 1213)", () => {
  const block = { state: "not_run", why: "Couldn't check: no AI key is connected for this project.", actionIds: ["add_ai_key", "retry"], cases: [], changed: [], sample: "These 0 inputs are a sample. They do not measure every case.", withAnswers: false, extraFromCode: 1 };
  it("is read with Code's own PromptChecksViewSchema: what it reads is passed on, and a block it cannot read is left out", () => {
    const read = viewOf({ id: TASK_A, version: 3, proof: { requirements: [], promptChecks: block } }, TASK_A) as { proof: { requirements: unknown[]; promptChecks?: Record<string, unknown> } };
    expect(read.proof.requirements).toEqual([]);
    expect(read.proof.promptChecks).toMatchObject({ state: "not_run", actionIds: ["add_ai_key", "retry"], extraFromCode: 1 });
    const bad = viewOf({ id: TASK_A, version: 3, proof: { requirements: [], promptChecks: { ...block, state: "brand_new" } } }, TASK_A) as { proof: Record<string, unknown> };
    expect(bad.proof).toEqual({ requirements: [] });
    expect(viewOf({ id: TASK_A, version: 3, proof: { requirements: [] } }, TASK_A)).toEqual({ id: TASK_A, version: 3, proof: { requirements: [] } });
  });
});

describe("the one action door (ONE-PLAN 1210)", () => {
  const press = (w: Awaited<ReturnType<typeof base>>, body: unknown, action = "step.retry", session = SES_A) => w.call("POST", `/v1/web/sessions/${session}/actions/${action}`, { cookie: w.ada.cookie, csrf: w.ada.csrf, body });
  it("sends one press to Code's door for the session's task, with the request id and version, and answers the new view and address only", async () => {
    const w = await base();
    const answer = await press(w, { requestId: REQUEST.toUpperCase(), version: 7 });
    expect(answer.status).toBe(200);
    const body = json(answer);
    expect(Object.keys(body).sort()).toEqual(["done", "href", "view"]);
    expect((body["view"] as { version: number }).version).toBe(8);
    expect(w.code.calls.map((call) => call.path)).toEqual([`/v1/dev/tasks/${TASK_A}/actions/step.retry`]);
    expect(w.code.calls[0]!.body).toEqual({ requestId: REQUEST, version: 7 });
  });
  it("a confirmed press tells Code it was confirmed; anything but true is refused before asking Code", async () => {
    const w = await base();
    expect((await press(w, { requestId: REQUEST, version: 7, confirmed: "yes" })).status).toBe(400);
    expect(w.code.calls).toEqual([]);
    expect((await press(w, { requestId: REQUEST, version: 7, confirmed: true })).status).toBe(200);
    expect(w.code.calls[0]!.body).toEqual({ requestId: REQUEST, version: 7, confirmed: true });
  });
  it("forwards the digest of the confirm the person said yes to, and the form's values, to Code's door as given (Code API 1.46)", async () => {
    const w = await base();
    const values = { reason: "Reviewed the risk with the team.", limit_ack: "5", checks: ["unit", "lint"] };
    expect((await press(w, { requestId: REQUEST, version: 7, confirmed: true, confirmDigest: DIGEST, values }, "plan.approve")).status).toBe(200);
    expect(w.code.calls[0]!.body).toEqual({ requestId: REQUEST, version: 7, confirmed: true, confirmDigest: DIGEST, values });
  });
  it("refuses a digest that is not one, and values that are not a form, before asking Code", async () => {
    const w = await base();
    for (const bad of [{ confirmDigest: "XYZ" }, { confirmDigest: 7 }, { confirmDigest: "a".repeat(65) }, { values: "reason" }, { values: [] }, { values: { reason: 7 } }, { values: { reason: ["a", 1] } }, { values: { "": "x" } },
      { values: Object.fromEntries(Array.from({ length: 61 }, (_, index) => [`k${String(index)}`, "x"])) }, { values: { reason: "x".repeat(3_001) } }]) {
      expect((await press(w, { requestId: REQUEST, version: 7, confirmed: true, ...bad })).status, JSON.stringify(bad).slice(0, 60)).toBe(400);
    }
    expect(w.code.calls).toEqual([]);
  });
  it("draws a confirm as lines when Code sent `confirmLines` (title, lines, button, danger), a line over its length dropped, and still the one sentence when it did not", async () => {
    const w = await base();
    w.code.flags.door = "confirm-lines";
    const held = json(await press(w, { requestId: REQUEST, version: 7 }, "plan.approve")) as { pending: { kind: string; words: string; digest: string; lines: { title: string; lines: string[]; button: string; danger: boolean } } };
    expect(held.pending).toMatchObject({ kind: "confirm", words: "Approving a high risk plan.", digest: DIGEST });
    expect(held.pending.lines).toMatchObject({ title: "This plan is High risk", button: "Approve and build", danger: true });
    expect(held.pending.lines.lines.slice(0, 2)).toEqual(["Approving means Rovara may change how customers are charged.", "- It touches billing."]);
    expect(held.pending.lines.lines).toHaveLength(2);
    w.code.flags.door = "confirm-digest";
    expect((json(await press(w, { requestId: REQUEST, version: 7 }, "task.merge")) as { pending: object }).pending).not.toHaveProperty("lines");
  });
  it("passes on the fields a held confirm asks for and its title (Close with unpublished work asks to discard it), and the values go back with the next press", async () => {
    const w = await base();
    w.code.flags.door = "confirm-fields";
    const held = json(await press(w, { requestId: REQUEST, version: 7 }, "task.close")) as { pending: { kind: string; title: string; fields: Array<{ id: string; kind: string }> } };
    expect(held.pending).toMatchObject({ kind: "confirm", words: "Close this task?", digest: DIGEST, title: "Close with unpublished work" });
    expect(held.pending.fields.map(field => [field.kind, field.id])).toEqual([["choice", "discard"]]);
    await press(w, { requestId: REQUEST, version: 7, values: { discard: "discard" } }, "task.close");
    expect(w.code.calls[1]!.body).toEqual({ requestId: REQUEST, version: 7, values: { discard: "discard" } });
  });
  it("says the digest of a held confirm, and a confirm that changed (409 with the new confirm), never dropping the digest", async () => {
    const w = await base();
    w.code.flags.door = "confirm-digest";
    expect(json(await press(w, { requestId: REQUEST, version: 7 }, "task.merge"))).toEqual({ pending: { kind: "confirm", words: "Merging puts the code in main.", digest: DIGEST } });
    w.code.flags.door = "confirm-changed";
    const changed = await press(w, { requestId: REQUEST, version: 7, confirmed: true, confirmDigest: DIGEST }, "task.merge");
    expect(changed.status).toBe(200);
    expect(json(changed)).toEqual({ pending: { kind: "confirm", words: "Merging puts the code in main, from a newer commit.", digest: DIGEST_NEW, changed: true } });
    // Never retried by Cloud: one press to Code for each press of the person (the first held, the second the 409), and the second carried the digest the person said yes to.
    expect(w.code.calls).toHaveLength(2);
    expect(w.code.calls[1]!.body).toEqual({ requestId: REQUEST, version: 7, confirmed: true, confirmDigest: DIGEST });
  });
  it("a press Code took without a body is done (the page reads again), never an unknown outcome", async () => {
    const w = await base();
    w.code.flags.door = "bodiless";
    const answer = await press(w, { requestId: REQUEST, version: 7 });
    expect(answer.status).toBe(200);
    expect(json(answer)).toEqual({ done: true });
  });
  it("an unknown or garbled answer is never done: Cloud says it couldn't confirm (an empty object is done)", async () => {
    const w = await base();
    for (const door of ["unknown", "other-view", "list", "bad-href"] as const) {
      w.code.flags.door = door;
      const answer = await press(w, { requestId: REQUEST, version: 7 });
      expect(answer.status, door).toBe(502);
      expect(json(answer), door).toEqual({ error: { code: "INVALID_RESPONSE", message: "Rovara couldn't confirm that. Refresh to check." } });
    }
    w.code.flags.door = "empty";
    expect(json(await press(w, { requestId: REQUEST, version: 7 }))).toEqual({ done: true });
  });
  it("a press Code holds for a confirmation or an approval is said, with Code's sentence and who can approve, never a silent {}", async () => {
    const w = await base();
    w.code.flags.door = "confirm";
    expect(json(await press(w, { requestId: REQUEST, version: 7 }))).toEqual({ pending: { kind: "confirm", words: "Approving starts the build." } });
    w.code.flags.door = "approval";
    expect(json(await press(w, { requestId: REQUEST, version: 7 }))).toEqual({ pending: { kind: "approval", approver: "admin", words: "This goes over the project's limit.", approvers: ["Ada Admin", "Lin Lead"] } });
    w.code.flags.door = "refused-approval";
    expect(json(await press(w, { requestId: REQUEST, version: 7 }))).toEqual({ pending: { kind: "approval", approver: "admin", words: "An admin has to approve merges here.", approvers: [] } });
  });
  it("refuses a press without a request id, or with a bad version or action id, before asking Code", async () => {
    const w = await base();
    expect((await press(w, {})).status).toBe(400);
    expect((await press(w, { requestId: REQUEST, version: "7" })).status).toBe(400);
    expect((await press(w, { requestId: REQUEST }, "Not-An-Id")).status).not.toBe(200);
    expect(w.code.calls).toEqual([]);
  });
  it("a Code without the door is 501", async () => {
    const w = await base();
    w.code.flags.view = "missing";
    expect((await press(w, { requestId: REQUEST })).status).toBe(501);
  });
});
