// Batch 1204AD: dismiss and snooze, Cloud's side. `POST /v1/web/inbox/hide`, `POST /v1/web/inbox/unhide` and `GET /v1/web/inbox?view=hidden` ask Rovara Code as the signed-in person. Cloud checks the
// shape the page sends, reads a Code without hiding (501, NOT_ON_CODE_YET, or a 404 for the route itself) as one fixed 501 NOT_ON_CODE_YET, a Code NOT_FOUND for an item as a refusal about the item, never mistakes an older Code's ordinary inbox for a hidden list, and leaves every ordinary inbox read alone.
import { beforeEach, describe, expect, it } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, createCloudHandler, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { codeSessionIdOf, forgetPlacedRows } from "../../packages/cloud-server/src/inbox-routes.js";
import { InboxHiddenPageSchema, InboxHideResponseSchema, InboxUnhideResponseSchema } from "../../packages/contracts/src/app-inbox-hide.js";
import { InboxPageSchema } from "../../packages/contracts/src/app-inbox.js";

const CODE = "https://code.example.test", ADA = "a".repeat(64), COMPANY = "org_aaaaaaaaaaaaaaaaaaaa", SES = "ses_aaaaaaaaaaaaaaaaaaaa";
const TASK = "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", REQ = "33333333-3333-4333-8333-333333333333", AT = 1_763_380_800_000;
// The id is the one Code's own inbox list gives the row: `<session>.<kind>.<atMs>` of that row (Code core/notify/inbox-rows.ts inboxIdOf), kind `done` being the only kind a person may hide.
const ID = `${codeSessionIdOf(TASK)}.done.${String(AT)}`;
type Mode = "ok" | "404" | "bare404" | "reason404" | "item" | "501" | "ordinary" | "garbage" | "bad-hidden" | "new-field";
interface Call { method: string; path: string; body?: unknown }
beforeEach(() => { forgetPlacedRows(); });

function fakeCode() {
  const calls: Call[] = [];
  const flags = { mode: "ok" as Mode, allowed: undefined as unknown };
  const row = { id: ID, sessionId: codeSessionIdOf(TASK), kind: "done", title: "Review the pull request", status: "Waiting for you.", at: new Date(AT).toISOString(), read: false };
  const withAllowed = () => (flags.allowed === undefined ? row : { ...row, allowed: flags.allowed });
  const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input), headers = (init?.headers ?? {}) as Record<string, string>, method = init?.method ?? "GET";
    const bodyText = typeof init?.body === "string" ? init.body : init?.body instanceof URLSearchParams ? init.body.toString() : "";
    if (url.pathname === "/v1/auth/token") return new URLSearchParams(bodyText).get("code") === "ada-code" ? respond(200, { access_token: "ada-access" }) : respond(400, { error: "invalid_grant" });
    if (`Bearer ada-access` !== headers.authorization) return respond(401, { error: { code: "AUTH_REQUIRED" } });
    if (url.pathname === "/v1/dev/access") return respond(200, { developerId: ADA, displayName: "Ada", administrator: false, companyId: COMPANY, companyRole: "member", projects: [{ name: "payments", access: "developer" }], notices: [] });
    calls.push({ method, path: url.pathname + url.search, ...(bodyText === "" ? {} : { body: JSON.parse(bodyText) as unknown }) });
    if (url.pathname.startsWith("/v1/app/inbox")) {
      if (flags.mode === "404") return respond(404, { error: { code: "NOT_FOUND", message: "route not found" } });
      if (flags.mode === "bare404") return new Response("", { status: 404 });
      if (flags.mode === "reason404") return respond(404, { error: { code: "NOT_FOUND", message: "This path is not served.", reason: "route_not_served" } });
      // Code's own answer for an id that is not in the person's inbox as it was shown (core/notify/inbox-hide-actions.ts).
      if (flags.mode === "item" && /\/(?:un)?hide$/u.test(url.pathname)) return respond(404, { error: { code: "NOT_FOUND", message: "Those items are not in your inbox as they were shown. Reload it and try again." } });
      if (flags.mode === "501") return respond(501, { error: { code: "NOT_ON_CORE_ENGINE", message: "Not here" } });
      if (url.pathname === "/v1/app/inbox/hide") return flags.mode === "garbage" ? respond(200, { hidden: "no" }) : respond(200, { hidden: [{ id: ID, mode: (JSON.parse(bodyText) as { mode: string }).mode, ...((JSON.parse(bodyText) as { until?: string }).until === undefined ? {} : { until: (JSON.parse(bodyText) as { until: string }).until }) }] });
      if (url.pathname === "/v1/app/inbox/unhide") return flags.mode === "garbage" ? respond(200, { restored: 3 }) : respond(200, { restored: [ID] });
      if (url.pathname === "/v1/app/inbox" && url.searchParams.get("view") === "hidden") {
        if (flags.mode === "ordinary") return respond(200, { items: [row], unread: 1 });
        if (flags.mode === "garbage") return respond(200, { items: "nope" });
        const hidden = flags.mode === "bad-hidden" ? { mode: "forever", since: new Date(AT).toISOString() } : { mode: "snooze", until: "2026-11-18T14:00:00.000Z", since: new Date(AT).toISOString() };
        return respond(200, { items: [{ ...withAllowed(), hidden, ...(flags.mode === "new-field" ? { stillBlocking: true, link: "https://evil.example.test" } : {}) }] });
      }
      if (url.pathname === "/v1/app/inbox") return respond(200, { items: [withAllowed()], unread: 1 });
    }
    const session = /^\/v1\/app\/sessions\/(ses_[0-9a-z]{20})$/u.exec(url.pathname);
    if (session !== null) return session[1] === codeSessionIdOf(TASK) ? respond(200, { session: { sessionId: session[1], body: { kind: "task", task: { taskId: TASK } } } }) : respond(404, { error: { code: "NOT_FOUND" } });
    return respond(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  }) as typeof fetch;
  return { fetchImpl, calls, flags, hideCalls: () => calls.filter((call) => /\/(?:un)?hide$/u.test(call.path)) };
}

async function base() {
  const code = fakeCode(), work = new LocalWorkSessionStore(), store = new LocalSessionStore(undefined, { environment: {} });
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "tasks:read", fetch: code.fetchImpl });
  const handler = createCloudHandler({ client, store, work, origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date("2026-11-17T12:00:00.000Z") });
  const call = async (method: string, target: string, options: { cookie?: string; csrf?: string; body?: unknown } = {}) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: { ...(options.cookie ? { cookie: options.cookie } : {}), ...(options.csrf ? { "x-rovara-csrf": options.csrf } : {}) }, ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }) };
    return (await handler(request))!;
  };
  const start = await call("GET", "/v1/auth/browser/authorize?return_to=/app/projects"), state = new URL(start.headers.location!).searchParams.get("state")!;
  const back = await call("GET", `/callback?code=ada-code&state=${state}`), cookie = back.headers["set-cookie"]!.split(";")[0]!;
  const me = JSON.parse((await call("GET", "/v1/web/me", { cookie })).body) as { csrf: string };
  await work.put({ sessionId: SES, taskId: TASK, project: "payments", startedBy: { developerId: ADA, name: "Ada" }, owner: { developerId: ADA, name: "Ada" }, createdAt: "2026-11-17T10:00:00.000Z", revision: 1, companyId: COMPANY });
  return { code, call, ada: { cookie, csrf: me.csrf } };
}
const json = (response: { body: string }) => JSON.parse(response.body) as Record<string, unknown>;
const NOT_YET = { error: { code: "NOT_ON_CODE_YET", message: "Your inbox isn't available on this install yet." } };
const BAD = { error: { code: "CONFIG_INVALID", message: "That request isn't in the shape this page sends." } };
const dismiss = (extra: Record<string, unknown> = {}) => ({ requestId: REQ, ids: [ID], mode: "dismiss", ...extra });
const snooze = (until = "2026-11-18T14:00:00.000Z", extra: Record<string, unknown> = {}) => ({ requestId: REQ, ids: [ID], mode: "snooze", until, ...extra });

describe("Hide: POST /v1/web/inbox/hide", () => {
  it("sends Code exactly the request, as the person, and answers what Code hid", async () => {
    const { call, ada, code } = await base();
    const answer = await call("POST", "/v1/web/inbox/hide", { ...ada, body: snooze() });
    expect(answer.status).toBe(200);
    expect(InboxHideResponseSchema.parse(json(answer)).hidden).toEqual([{ id: ID, mode: "snooze", until: "2026-11-18T14:00:00.000Z" }]);
    expect(code.hideCalls()).toEqual([{ method: "POST", path: "/v1/app/inbox/hide", body: snooze() }]);
    const dismissed = await call("POST", "/v1/web/inbox/hide", { ...ada, body: dismiss() });
    expect(InboxHideResponseSchema.parse(json(dismissed)).hidden).toEqual([{ id: ID, mode: "dismiss" }]);
    expect(code.hideCalls()[1]!.body).toEqual(dismiss());
  });

  it("needs the CSRF header like every other write", async () => {
    const { call, ada, code } = await base();
    const answer = await call("POST", "/v1/web/inbox/hide", { cookie: ada.cookie, body: dismiss() });
    expect(answer.status).toBe(403);
    expect(code.hideCalls()).toEqual([]);
  });

  it("refuses a body that is not what the page sends, with fixed words and no call to Code", async () => {
    const { call, ada, code } = await base();
    const bad: Array<[string, unknown]> = [
      ["no body", undefined], ["an array", []], ["no mode", { requestId: REQ, ids: [ID] }], ["a mode of its own", dismiss({ mode: "forever" })], ["a request id that is not a uuid", dismiss({ requestId: "x" })],
      ["an id that is not a row's", dismiss({ ids: ["../../x"] })], ["no ids", dismiss({ ids: [] })], ["too many ids", dismiss({ ids: Array.from({ length: 51 }, () => ID) })],
      ["a person named", dismiss({ developerId: ADA })], ["a company named", dismiss({ companyId: COMPANY })], ["a dismiss with an end", dismiss({ until: "2026-11-18T14:00:00.000Z" })],
      ["a snooze with no end", { requestId: REQ, ids: [ID], mode: "snooze" }], ["a snooze that is not a time", snooze("tomorrow")], ["a snooze that already ended", snooze("2026-11-17T11:00:00.000Z")],
      ["a snooze past 30 days (Code refuses it)", snooze("2026-12-18T00:00:00.000Z")], ["a snooze that is not text", snooze(undefined, { until: 5 })],
    ];
    for (const [name, body] of bad) {
      const answer = await call("POST", "/v1/web/inbox/hide", { ...ada, ...(body === undefined ? {} : { body }) });
      expect(answer.status, name).toBe(400);
      expect(json(answer), name).toEqual(BAD);
    }
    expect(code.hideCalls()).toEqual([]);
  });

  it("reads a Code with no hiding (501, a 404 for the route itself, a 404 with no error body) as one fixed 501 NOT_ON_CODE_YET, so the app hides its controls", async () => {
    for (const mode of ["404", "bare404", "reason404", "501"] as const) {
      const { call, ada, code } = await base();
      code.flags.mode = mode;
      const answer = await call("POST", "/v1/web/inbox/hide", { ...ada, body: dismiss() });
      expect(answer.status, mode).toBe(501);
      expect(json(answer), mode).toEqual(NOT_YET);
    }
  });

  it("says an item Code no longer has is gone (404 NOT_FOUND, fixed words), never NOT_ON_CODE_YET, so the app keeps its controls", async () => {
    const { call, ada, code } = await base();
    code.flags.mode = "item";
    const answer = await call("POST", "/v1/web/inbox/hide", { ...ada, body: dismiss() });
    expect(answer.status).toBe(404);
    expect(json(answer)).toEqual({ error: { code: "NOT_FOUND", message: "That item is no longer in your Inbox." } });
    expect(answer.body).not.toContain("as they were shown");
    expect(code.hideCalls()).toHaveLength(1);
  });

  it("refuses an answer it cannot read", async () => {
    const { call, ada, code } = await base();
    code.flags.mode = "garbage";
    expect((await call("POST", "/v1/web/inbox/hide", { ...ada, body: dismiss() })).status).toBe(502);
  });
});

describe("The id of a real Code inbox row", () => {
  it("goes through unchanged: the id the inbox read gives a row is the id Code is asked to hide, unhide and list as hidden", async () => {
    const { call, ada, code } = await base();
    const listed = InboxPageSchema.parse(json(await call("GET", "/v1/web/inbox?limit=5", ada))).items[0]!;
    // Code's own form: `<session>.<kind>.<atMs of the row>`; nothing of it is built or changed here.
    expect(listed.id).toBe(ID);
    expect(listed.id).toBe(`${codeSessionIdOf(TASK)}.${listed.kind}.${String(AT)}`);
    await call("POST", "/v1/web/inbox/hide", { ...ada, body: { requestId: REQ, ids: [listed.id], mode: "dismiss" } });
    await call("POST", "/v1/web/inbox/unhide", { ...ada, body: { requestId: REQ, ids: [listed.id] } });
    expect(code.hideCalls().map((entry) => (entry.body as { ids: string[] }).ids)).toEqual([[ID], [ID]]);
    const hidden = InboxHiddenPageSchema.parse(json(await call("GET", "/v1/web/inbox?view=hidden", ada))).items[0]!;
    expect(hidden.id).toBe(listed.id);
  });
});

describe("Unhide: POST /v1/web/inbox/unhide", () => {
  it("sends Code the request as the person and answers what it restored", async () => {
    const { call, ada, code } = await base();
    const answer = await call("POST", "/v1/web/inbox/unhide", { ...ada, body: { requestId: REQ, ids: [ID] } });
    expect(InboxUnhideResponseSchema.parse(json(answer)).restored).toEqual([ID]);
    expect(code.hideCalls()).toEqual([{ method: "POST", path: "/v1/app/inbox/unhide", body: { requestId: REQ, ids: [ID] } }]);
  });

  it("refuses a body that is not exactly the request id and the ids, reads a missing Code route as NOT_ON_CODE_YET, and refuses an unreadable answer", async () => {
    const { call, ada, code } = await base();
    for (const body of [{ requestId: REQ, ids: [ID], mode: "dismiss" }, { requestId: REQ }, { requestId: REQ, ids: ["x"] }, { requestId: "x", ids: [ID] }]) expect((await call("POST", "/v1/web/inbox/unhide", { ...ada, body })).status).toBe(400);
    expect(code.hideCalls()).toEqual([]);
    code.flags.mode = "501";
    expect(json(await call("POST", "/v1/web/inbox/unhide", { ...ada, body: { requestId: REQ, ids: [ID] } }))).toEqual(NOT_YET);
    code.flags.mode = "garbage";
    expect((await call("POST", "/v1/web/inbox/unhide", { ...ada, body: { requestId: REQ, ids: [ID] } })).status).toBe(502);
  });
});

describe("Hidden list: GET /v1/web/inbox?view=hidden", () => {
  it("asks Code for the hidden view and answers each row with how it is hidden and where it opens, and nothing else Code sent", async () => {
    const { call, ada, code } = await base();
    const answer = await call("GET", "/v1/web/inbox?view=hidden", ada);
    expect(answer.status).toBe(200);
    const page = InboxHiddenPageSchema.parse(json(answer));
    expect(page.items.map((item) => [item.id, item.open, item.hidden.mode, item.hidden.until])).toEqual([[ID, `/s/${SES}`, "snooze", "2026-11-18T14:00:00.000Z"]]);
    expect(code.calls.filter((entry) => entry.path.startsWith("/v1/app/inbox"))).toEqual([{ method: "GET", path: "/v1/app/inbox?view=hidden&limit=50" }]);
  });

  it("keeps a money or safety stop's flag and drops any other field Code adds", async () => {
    const { call, ada, code } = await base();
    code.flags.mode = "new-field";
    const answer = await call("GET", "/v1/web/inbox?view=hidden", ada);
    expect(InboxHiddenPageSchema.parse(json(answer)).items[0]!.stillBlocking).toBe(true);
    expect(answer.body).not.toContain("evil.example.test");
  });

  it("never reads an older Code's ordinary inbox (it ignores view=hidden) as a list of hidden items", async () => {
    const { call, ada, code } = await base();
    code.flags.mode = "ordinary";
    const answer = await call("GET", "/v1/web/inbox?view=hidden", ada);
    expect(answer.status).toBe(501);
    expect(json(answer)).toEqual(NOT_YET);
  });

  it("reads 404 and 501 as NOT_ON_CODE_YET, refuses an unreadable answer or a hidden state it does not know, and passes only view, limit and cursor on", async () => {
    for (const mode of ["404", "501"] as const) { const { call, ada, code } = await base();code.flags.mode = mode;expect(json(await call("GET", "/v1/web/inbox?view=hidden", ada)), mode).toEqual(NOT_YET); }
    for (const mode of ["garbage", "bad-hidden"] as const) { const { call, ada, code } = await base();code.flags.mode = mode;expect((await call("GET", "/v1/web/inbox?view=hidden", ada)).status, mode).toBe(502); }
    const { call, ada, code } = await base();
    for (const query of ["view=hidden&developerId=x", "view=hidden&limit=0", "view=hidden&limit=51", "view=hidden&cursor=a%20b"]) expect((await call("GET", `/v1/web/inbox?${query}`, ada)).status, query).toBe(400);
    expect((await call("GET", "/v1/web/inbox?view=other", ada)).status).toBe(400);
    expect(code.calls.filter((entry) => entry.path.startsWith("/v1/app/inbox"))).toEqual([]);
    await call("GET", "/v1/web/inbox?view=hidden&limit=5&cursor=abc_-9", ada);
    expect(code.calls.filter((entry) => entry.path.startsWith("/v1/app/inbox"))).toEqual([{ method: "GET", path: "/v1/app/inbox?view=hidden&limit=5&cursor=abc_-9" }]);
  });

  it("passes on what Code allows per row (Dismiss, Snooze) in the list and the hidden list, and nothing when Code sends something else", async () => {
    const { call, ada, code } = await base();
    code.flags.allowed = { dismiss: false, snooze: true };
    expect(InboxPageSchema.parse(json(await call("GET", "/v1/web/inbox?limit=5", ada))).items[0]!.allowed).toEqual({ dismiss: false, snooze: true });
    expect(InboxHiddenPageSchema.parse(json(await call("GET", "/v1/web/inbox?view=hidden", ada))).items[0]!.allowed).toEqual({ dismiss: false, snooze: true });
    for (const odd of [{ dismiss: true }, { dismiss: "yes", snooze: true }, { dismiss: true, snooze: true, merge: true }, "all"]) {
      code.flags.allowed = odd;
      expect(InboxPageSchema.parse(json(await call("GET", "/v1/web/inbox?limit=5", ada))).items[0]!.allowed, JSON.stringify(odd)).toBeUndefined();
    }
  });

  it("leaves the ordinary inbox read as it was", async () => {
    const { call, ada, code } = await base();
    const answer = await call("GET", "/v1/web/inbox?limit=5", ada);
    expect(InboxPageSchema.parse(json(answer)).items.map((item) => item.open)).toEqual([`/s/${SES}`]);
    expect(code.calls.filter((entry) => entry.path.startsWith("/v1/app/inbox"))).toEqual([{ method: "GET", path: "/v1/app/inbox?limit=5" }]);
  });
});
