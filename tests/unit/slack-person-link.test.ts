// Cloud's half of "Your Slack account" (slack-person-link.ts) and the People confirm page's calls (people-confirm.ts) on a pretend Rovara Code that keeps Code's rules: a pending link is single use and
// belongs to the company that owns the Slack workspace, one Slack account per person per workspace, first link wins, admins only list and remove. Cloud checks the CSRF header on every write, answers a
// signed-out browser with 401 and Code is never asked, names nobody in a request, and shows only its own fixed words.
import { createHash, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, PEOPLE_CONFIRM_WORDS, SLACK_LINK_REFUSALS, SLACK_LINK_WORDS, peopleConfirmAddress, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";

const CODE = "https://code.example.test";
const ORIGIN = "https://cloud.example.test";
const START = Date.parse("2026-12-05T12:00:00.000Z");
const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const id64 = (name: string) => createHash("sha256").update(name).digest("hex");
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const jwt = (claims: Record<string, unknown>) => `${b64({ alg: "none" })}.${b64(claims)}.sig`;
const TASK = "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", REQUEST = "33333333-3333-4333-8333-333333333333", PEOPLE_TOKEN = `${TASK}.${REQUEST}`;

interface Person { key: string; developerId: string; token: string; role: "owner" | "admin" | "member"; company: string; slack: string }
const person = (key: string, role: Person["role"], company = "Acme"): Person => ({ key, role, company, slack: `U0${key.toUpperCase()}XYZ`, developerId: id64(key), token: jwt({ sub: key }) });
const NOVA = person("nova", "member"), ADA = person("ada", "admin"), ZED = person("zed", "member", "Other Co");
const PEOPLE = [NOVA, ADA, ZED];
const TEAM = "TACME0001";
const GOOD = "A".repeat(32);

function world() {
  const clock = START;
  const calls: Array<{ method: string; path: string; token?: string; body?: unknown }> = [];
  const links = new Map<string, Array<{ linkId: string; teamId: string; workspaceName: string; slackUserMasked: string; slackDisplayName?: string; linkedAt: string }>>();
  const overrides = new Map<string, () => Response | Promise<Response>>();
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const token = (init?.headers as Record<string, string> | undefined)?.authorization?.replace(/^Bearer /u, "");
    const body = typeof init?.body === "string" ? JSON.parse(init.body) as unknown : undefined;
    const method = init?.method ?? "GET";
    calls.push({ method, path: url.pathname, ...(token === undefined ? {} : { token }), ...(body === undefined ? {} : { body }) });
    if (url.pathname === "/v1/auth/token") return respond(400, { error: "invalid_grant" });
    const override = overrides.get(`${method} ${url.pathname}`);
    if (override !== undefined) return override();
    const who = PEOPLE.find((one) => one.token === token);
    if (who === undefined) return respond(401, { error: { code: "AUTH_REQUIRED" } });
    const p = url.pathname;
    if (p === "/v1/dev/access") return respond(200, { developerId: who.developerId, displayName: who.key, administrator: false, projects: [], notices: [], companyId: "org_aaaaaaaaaaaaaaaaaaaa", companyRole: who.role, companyName: who.company });
    if (p === "/v1/dev/me/slack-links" && method === "GET") return respond(200, { links: links.get(who.developerId) ?? [], extra: "dropped" });
    const pending = /^\/v1\/dev\/me\/slack-links\/pending\/([A-Za-z0-9_-]+)(\/confirm)?$/u.exec(p);
    if (pending !== null) {
      // The pretend Code: only the token GOOD is live, and only for the company that owns the workspace.
      if (pending[1] !== GOOD) return respond(410, { error: "expired_or_used" });
      if (who.company !== "Acme") return respond(409, { error: "wrong_company", companyName: "Acme" });
      if (pending[2] === undefined) return respond(200, { workspaceName: "Acme Workspace", slackDisplayName: "Nova R", slackUserMasked: "U0N…XYZ", companyName: "Acme", expiresAt: new Date(clock + 600_000).toISOString(), emailMatch: "match", secret: "dropped" });
      if (links.get(who.developerId)?.length) return respond(409, { error: "already_have_other", slackDisplayName: "Old <b>name</b>" });
      links.set(who.developerId, [{ linkId: LINK, teamId: TEAM, workspaceName: "Acme Workspace", slackUserMasked: "U0N…XYZ", slackDisplayName: "Nova R", linkedAt: new Date(clock).toISOString() }]);
      return respond(200, { linked: true, workspaceName: "Acme Workspace", slackDisplayName: "Nova R" });
    }
    const mine = /^\/v1\/dev\/me\/slack-links\/([A-Z0-9]+)\/(.+)$/u.exec(p);
    if (mine !== null && method === "DELETE") {
      const before = links.get(who.developerId) ?? [];
      links.set(who.developerId, before.filter((link) => link.linkId !== mine[2]));
      return respond(200, { unlinked: (links.get(who.developerId) ?? []).length !== before.length });
    }
    if (p === "/v1/dev/company/slack/people" && method === "GET") {
      if (who.role === "member") return respond(403, { error: { code: "FORBIDDEN", message: "Only a company owner or admin can see or remove Slack links." } });
      return respond(200, { people: [...links].flatMap(([personId, rows]) => rows.map((row) => ({ personId, name: PEOPLE.find((one) => one.developerId === personId)?.key, slackUserMasked: row.slackUserMasked, slackDisplayName: row.slackDisplayName, linkedAt: row.linkedAt }))) });
    }
    const remove = /^\/v1\/dev\/company\/slack\/people\/([a-f0-9]{64})$/u.exec(p);
    if (remove !== null && method === "DELETE") {
      if (who.role === "member") return respond(403, { error: { code: "FORBIDDEN", message: "x" } });
      return respond(200, { unlinked: links.delete(remove[1]!) });
    }
    if (p === `/v1/dev/me/people-confirm/${PEOPLE_TOKEN}`) {
      if (method === "GET") return respond(200, { status: "pending", effect: "Change Maya to Viewer.", expiresAt: new Date(clock + 600_000).toISOString(), extra: "dropped" });
      return respond(200, { status: "COMMITTED" });
    }
    return respond(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  }) as typeof fetch;
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: `${ORIGIN}/callback`, scopes: "", fetch: fetchImpl });
  const sessions = new LocalSessionStore(undefined, { now: () => clock, environment: {} });
  const logs: Array<Record<string, unknown>> = [];
  const handler = createCloudHandler({
    client, store: sessions, org: { orgId: "rovara", name: "Rovara", plan: "cloud" }, callbackPath: "/callback", secureCookies: true, work: new LocalWorkSessionStore(), origin: ORIGIN,
    now: () => new Date(clock), log: (event) => { logs.push(event); },
  });
  const raw = async (method: string, target: string, headers: Record<string, string> = {}, body?: string) => {
    const url = new URL(target, ORIGIN);
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers, ...(body === undefined ? {} : { body }) };
    return (await handler(request))!;
  };
  const signIn = async (who: Person) => {
    const cookie = randomBytes(32).toString("base64url");
    await sessions.create(cookie, { accessToken: who.token, access: { developerId: who.developerId, displayName: who.key, administrator: false, projects: [], notices: [], companyId: "org_aaaaaaaaaaaaaaaaaaaa", companyRole: who.role, companyName: who.company }, csrf: `csrf-${who.key}`, signedInAt: new Date(clock).toISOString() });
    return { person: who, cookie };
  };
  type Who = Awaited<ReturnType<typeof signIn>>;
  const api = async (who: Who, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const answer = await raw(method, `/v1/web${path}`, { cookie: `rovara_cloud_session=${who.cookie}`, "x-rovara-csrf": `csrf-${who.person.key}`, "content-type": "application/json", ...headers }, body === undefined ? undefined : JSON.stringify(body));
    return { status: answer.status, body: JSON.parse(answer.body) as Record<string, unknown> & { error?: { code: string; message: string } }, headers: answer.headers };
  };
  const codeCalls = (path: string) => calls.filter((call) => call.path === path);
  return { raw, api, signIn, calls, codeCalls, logs, overrides, links };
}

const LINK = "lnk_0123456789abcdef";
const PENDING = `/me/slack-links/pending/${GOOD}`;
const CODE_PENDING = `/v1/dev/me/slack-links/pending/${GOOD}`;

describe("your own Slack links (GET /v1/app/me/slack-links)", () => {
  it("passes the person's own list through, as that person, in a fixed shape", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    expect(await w.api(nova, "GET", "/me/slack-links")).toMatchObject({ status: 200, body: { links: [] } });
    await w.api(nova, "POST", `${PENDING}/confirm`);
    const read = await w.api(nova, "GET", "/me/slack-links");
    expect(read.body).toEqual({ links: [{ linkId: LINK, teamId: TEAM, workspaceName: "Acme Workspace", slackUserMasked: "U0N…XYZ", slackDisplayName: "Nova R", linkedAt: new Date(START).toISOString() }] });
    expect(w.codeCalls("/v1/dev/me/slack-links").map((call) => call.token)).toEqual([NOVA.token, NOVA.token]);
  });
  it("answers an unreadable list in fixed words, never Code's text", async () => {
    const w = world();
    w.overrides.set("GET /v1/dev/me/slack-links", () => respond(200, { links: [{ teamId: "x", workspaceName: "W" }] }));
    expect(await w.api(await w.signIn(NOVA), "GET", "/me/slack-links")).toMatchObject({ status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: SLACK_LINK_WORDS.readUnavailable } } });
  });
  it("needs the opaque linkId in each row (it is what Unlink sends), and shows no Slack user id", async () => {
    const w = world();
    const row = { teamId: TEAM, workspaceName: "W", slackUserMasked: "U0…1", linkedAt: new Date(START).toISOString() };
    w.overrides.set("GET /v1/dev/me/slack-links", () => respond(200, { links: [row] }));
    expect(await w.api(await w.signIn(NOVA), "GET", "/me/slack-links")).toMatchObject({ status: 503 });
    w.overrides.set("GET /v1/dev/me/slack-links", () => respond(200, { links: [{ ...row, linkId: "has/slash/in/it" }] }));
    expect(await w.api(await w.signIn(NOVA), "GET", "/me/slack-links")).toMatchObject({ status: 503 });
    w.overrides.set("GET /v1/dev/me/slack-links", () => respond(200, { links: [{ ...row, linkId: LINK, slackUserId: "U0123456789" }] }));
    const ok = await w.api(await w.signIn(NOVA), "GET", "/me/slack-links");
    expect(ok.body).toEqual({ links: [{ ...row, linkId: LINK }] });
  });
  it("says 'not available yet' while Code does not serve the route", async () => {
    const w = world();
    w.overrides.set("GET /v1/dev/me/slack-links", () => respond(404, { error: { code: "NOT_FOUND", message: "route not found" } }));
    expect(await w.api(await w.signIn(NOVA), "GET", "/me/slack-links")).toMatchObject({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: SLACK_LINK_WORDS.notAvailable } } });
  });
});

describe("signed out and CSRF", () => {
  it("answers a signed-out browser with 401 and asks Code nothing", async () => {
    const w = world();
    for (const [method, path] of [["GET", "/me/slack-links"], ["GET", PENDING], ["POST", `${PENDING}/confirm`], ["DELETE", `/me/slack-links/${TEAM}/${LINK}`], ["GET", "/company/slack/people"], ["GET", `/me/people-confirm/${PEOPLE_TOKEN}`]] as const) {
      const answer = await w.raw(method, `/v1/web${path}`, {});
      expect(answer.status, `${method} ${path}`).toBe(401);
    }
    expect(w.calls.filter((call) => call.path.startsWith("/v1/dev/me/slack-links") || call.path.includes("people-confirm"))).toHaveLength(0);
  });
  it("refuses every write without the CSRF header, and asks Code nothing", async () => {
    const w = world();
    const nova = await w.signIn(NOVA), ada = await w.signIn(ADA);
    const bare = (who: typeof nova, method: string, path: string) => w.raw(method, `/v1/web${path}`, { cookie: `rovara_cloud_session=${who.cookie}` });
    for (const answer of [
      await bare(nova, "POST", `${PENDING}/confirm`),
      await bare(nova, "DELETE", `/me/slack-links/${TEAM}/${LINK}`),
      await bare(ada, "DELETE", `/company/slack/people/${NOVA.developerId}`),
      await bare(nova, "POST", `/me/people-confirm/${PEOPLE_TOKEN}`),
    ]) expect(answer.status).toBe(403);
    expect(w.calls.some((call) => call.path.includes("slack-links/pending") && call.method === "POST")).toBe(false);
    expect(w.codeCalls(`/v1/dev/me/people-confirm/${PEOPLE_TOKEN}`)).toHaveLength(0);
    expect((await w.raw("POST", `/v1/web${PENDING}/confirm`, { cookie: `rovara_cloud_session=${nova.cookie}`, "x-rovara-csrf": "wrong" })).status).toBe(403);
  });
});

describe("the confirm page's preview and confirm", () => {
  it("previews with only the fields the page reads, and changes nothing", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const answer = await w.api(nova, "GET", PENDING);
    expect(answer).toMatchObject({ status: 200, body: { workspaceName: "Acme Workspace", slackDisplayName: "Nova R", slackUserMasked: "U0N…XYZ", companyName: "Acme", emailMatch: "match" } });
    expect(answer.body).not.toHaveProperty("secret");
    expect(answer.headers["cache-control"]).toBe("no-store");
    expect(w.codeCalls(CODE_PENDING).map((call) => call.method)).toEqual(["GET"]);
    expect(w.links.size).toBe(0);
  });
  it("reads an email hint it does not know as 'unknown'", async () => {
    const w = world();
    w.overrides.set(`GET ${CODE_PENDING}`, () => respond(200, { workspaceName: "W", slackUserMasked: "U0…1", companyName: "Acme", expiresAt: new Date(START + 60_000).toISOString(), emailMatch: "probably" }));
    expect((await w.api(await w.signIn(NOVA), "GET", PENDING)).body.emailMatch).toBe("unknown");
  });
  it("refuses a token that is not 32 URL-safe characters before Code is asked", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    for (const bad of ["short", "A".repeat(31), "A".repeat(33), `${"A".repeat(31)}!`]) {
      expect(await w.api(nova, "GET", `/me/slack-links/pending/${bad}`), bad).toMatchObject({ status: 410, body: { error: { code: "EXPIRED_OR_USED", message: SLACK_LINK_WORDS.badToken } } });
    }
    expect(w.calls.filter((call) => call.path.includes("pending"))).toHaveLength(0);
  });
  it("confirms once as the person with no details sent, and then the same link is used up", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    expect((await w.api(nova, "POST", `${PENDING}/confirm`, { person: ADA.developerId })).status).toBe(400);
    expect(w.codeCalls(`${CODE_PENDING}/confirm`)).toHaveLength(0);
    const done = await w.api(nova, "POST", `${PENDING}/confirm`, {});
    expect(done).toMatchObject({ status: 200, body: { linked: true, workspaceName: "Acme Workspace", slackDisplayName: "Nova R" } });
    expect(w.codeCalls(`${CODE_PENDING}/confirm`)).toEqual([expect.objectContaining({ method: "POST", token: NOVA.token, body: {} })]);
    expect(w.logs.some((event) => JSON.stringify(event).includes(GOOD))).toBe(false);
  });
  it("says the wrong-company line, naming both companies, for a person signed in to another company", async () => {
    const w = world();
    const zed = await w.signIn(ZED);
    for (const answer of [await w.api(zed, "GET", PENDING), await w.api(zed, "POST", `${PENDING}/confirm`)]) {
      expect(answer).toMatchObject({ status: 409, body: { error: { code: "WRONG_COMPANY", message: "This Slack workspace belongs to Acme. You are signed in to Other Co. Sign in with your Acme account to link it." } } });
    }
    expect(w.links.size).toBe(0);
  });
  it("says one fixed sentence for each of Code's eight words, by word or by code, and never Code's text", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const expected: Record<string, string> = {
      expired_or_used: SLACK_LINK_WORDS.expiredOrUsed, wrong_company: SLACK_LINK_WORDS.wrongCompany(), no_company: SLACK_LINK_WORDS.noCompany, linked_to_other: SLACK_LINK_WORDS.linkedToOther,
      already_yours: SLACK_LINK_WORDS.alreadyYours, already_have_other: SLACK_LINK_WORDS.alreadyHaveOther(), workspace_removed: SLACK_LINK_WORDS.workspaceRemoved, not_set_up: SLACK_LINK_WORDS.notSetUp,
    };
    // wrong_company here has no company name from Code, so it reads the generic line.
    for (const [word, { code, status }] of Object.entries(SLACK_LINK_REFUSALS)) {
      for (const shape of [{ error: word, message: "Code's own sentence" }, { error: { code: word.toUpperCase(), message: "Code's own sentence" } }]) {
        w.overrides.set(`GET ${CODE_PENDING}`, () => respond(409, shape));
        const answer = await w.api(nova, "GET", PENDING);
        expect(answer.status, word).toBe(status);
        expect(answer.body.error?.code).toBe(code);
        expect(answer.body.error?.message, word).toBe(expected[word]);
        expect(answer.body.error?.message).not.toContain("Code's own");
      }
    }
  });
  it("names the old Slack account for 'already have another' only as plain text from Code's name, and leaves it out otherwise", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    await w.api(nova, "POST", `${PENDING}/confirm`, {});
    const again = await w.api(nova, "POST", `${PENDING}/confirm`, {});
    expect(again).toMatchObject({ status: 409, body: { error: { code: "ALREADY_HAVE_OTHER", message: "You already have Old <b>name</b> linked in this workspace. Unlink it first, then use this link." } } });
    w.overrides.set(`POST ${CODE_PENDING}/confirm`, () => respond(409, { error: "already_have_other", slackDisplayName: "a‮b" }));
    expect((await w.api(nova, "POST", `${PENDING}/confirm`, {})).body.error?.message).toBe(SLACK_LINK_WORDS.alreadyHaveOther());
  });
  it("answers a temporary failure with the 'nothing changed' line, and an unknown 5xx the same", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    w.overrides.set(`POST ${CODE_PENDING}/confirm`, () => respond(500, { error: { code: "INTERNAL", message: "stack trace" } }));
    expect(await w.api(nova, "POST", `${PENDING}/confirm`, {})).toMatchObject({ status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: SLACK_LINK_WORDS.temporary } } });
    w.overrides.set(`GET ${CODE_PENDING}`, () => respond(200, { workspaceName: "W" }));
    expect((await w.api(nova, "GET", PENDING)).body.error?.message).toBe(SLACK_LINK_WORDS.temporary);
  });
});

describe("unlinking your own", () => {
  it("unlinks the one the list showed, as the person", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    await w.api(nova, "POST", `${PENDING}/confirm`, {});
    expect((await w.api(nova, "DELETE", `/me/slack-links/${TEAM}/${LINK}`, { x: 1 })).status).toBe(400);
    expect(await w.api(nova, "DELETE", `/me/slack-links/${TEAM}/${LINK}`)).toMatchObject({ status: 200, body: { unlinked: true } });
    expect(w.codeCalls(`/v1/dev/me/slack-links/${TEAM}/${LINK}`).map((call) => call.token)).toEqual([NOVA.token]);
    expect(await w.api(nova, "GET", "/me/slack-links")).toMatchObject({ body: { links: [] } });
  });
  it("refuses a team or handle that is not in the shape the list gives, and asks Code nothing", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    for (const path of ["/me/slack-links/tacme/U1", `/me/slack-links/${TEAM}/${encodeURIComponent("a/b")}`, `/me/slack-links/${TEAM}/${"x".repeat(200)}`]) expect((await w.api(nova, "DELETE", path)).status, path).toBe(404);
    expect(w.calls.filter((call) => call.method === "DELETE")).toHaveLength(0);
  });
});

describe("People linked: member versus admin", () => {
  it("refuses a member (Code's 403) in fixed words, for the list and for Remove", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    expect(await w.api(nova, "GET", "/company/slack/people")).toMatchObject({ status: 403, body: { error: { code: "FORBIDDEN", message: SLACK_LINK_WORDS.adminOnly } } });
    expect(await w.api(nova, "DELETE", `/company/slack/people/${ADA.developerId}`)).toMatchObject({ status: 403, body: { error: { code: "FORBIDDEN", message: SLACK_LINK_WORDS.adminOnly } } });
  });
  it("lets an admin list who linked and remove one, naming only the person in the path", async () => {
    const w = world();
    const nova = await w.signIn(NOVA), ada = await w.signIn(ADA);
    await w.api(nova, "POST", `${PENDING}/confirm`, {});
    const list = await w.api(ada, "GET", "/company/slack/people");
    expect(list).toMatchObject({ status: 200, body: { people: [{ personId: NOVA.developerId, name: "nova", slackUserMasked: "U0N…XYZ", slackDisplayName: "Nova R" }] } });
    expect(w.codeCalls("/v1/dev/company/slack/people").map((call) => call.token)).toEqual([ADA.token]);
    expect((await w.api(ada, "DELETE", `/company/slack/people/${NOVA.developerId}`, { x: 1 })).status).toBe(400);
    expect((await w.api(ada, "DELETE", "/company/slack/people/not-a-person")).status).toBe(404);
    expect(await w.api(ada, "DELETE", `/company/slack/people/${NOVA.developerId}`)).toMatchObject({ status: 200, body: { unlinked: true } });
    expect((await w.api(ada, "GET", "/company/slack/people")).body).toEqual({ people: [] });
    // Nothing a browser can send makes an admin link someone else's account: there is no such route.
    expect((await w.api(ada, "POST", `/company/slack/people/${NOVA.developerId}`, {})).status).not.toBe(200);
  });
  it("does not accept a row that cannot be read as a person", async () => {
    const w = world();
    w.overrides.set("GET /v1/dev/company/slack/people", () => respond(200, { people: [{ personId: "short", slackUserMasked: "U1", linkedAt: new Date(START).toISOString() }] }));
    expect(await w.api(await w.signIn(ADA), "GET", "/company/slack/people")).toMatchObject({ status: 503, body: { error: { message: SLACK_LINK_WORDS.peopleUnavailable } } });
  });
});

describe("the People confirm page's calls", () => {
  it("builds the link on the app's own address from the task id and the request id", () => {
    expect(peopleConfirmAddress(`${ORIGIN}/anything?x=1`, TASK.toUpperCase(), REQUEST)).toBe(`${ORIGIN}/app/people/confirm/${PEOPLE_TOKEN}`);
    expect(peopleConfirmAddress(ORIGIN, "not-a-task", REQUEST)).toBeUndefined();
  });
  it("passes who asked and the company on when Code gives them (as plain bounded text), and leaves them out when it does not", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const path = `/v1/dev/me/people-confirm/${PEOPLE_TOKEN}`;
    w.overrides.set(`GET ${path}`, () => respond(200, { status: "pending", effect: "Change Maya to Viewer.", requestedBy: "Priya\u202e\n", companyName: "C".repeat(500), expiresAt: new Date(START + 60_000).toISOString(), secret: 1 }));
    const read = await w.api(nova, "GET", `/me/people-confirm/${PEOPLE_TOKEN}`);
    expect(read.body).toEqual({ status: "pending", effect: "Change Maya to Viewer.", requestedBy: "Priya", companyName: `${"C".repeat(119)}…`, expiresAt: new Date(START + 60_000).toISOString() });
    w.overrides.set(`GET ${path}`, () => respond(200, { status: "pending", effect: "Change Maya to Viewer.", requestedBy: 7, expiresAt: new Date(START + 60_000).toISOString() }));
    expect((await w.api(nova, "GET", `/me/people-confirm/${PEOPLE_TOKEN}`)).body).toEqual({ status: "pending", effect: "Change Maya to Viewer.", expiresAt: new Date(START + 60_000).toISOString() });
  });
  it("reads what the change would do and confirms it, as the person", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const read = await w.api(nova, "GET", `/me/people-confirm/${PEOPLE_TOKEN}`);
    expect(read).toMatchObject({ status: 200, body: { status: "pending", effect: "Change Maya to Viewer." } });
    expect(read.body).not.toHaveProperty("extra");
    expect((await w.api(nova, "POST", `/me/people-confirm/${PEOPLE_TOKEN}`, { x: 1 })).status).toBe(400);
    expect(await w.api(nova, "POST", `/me/people-confirm/${PEOPLE_TOKEN}`, {})).toMatchObject({ status: 200, body: { status: "COMMITTED" } });
    expect(w.codeCalls(`/v1/dev/me/people-confirm/${PEOPLE_TOKEN}`).map((call) => [call.method, call.token])).toEqual([["GET", NOVA.token], ["POST", NOVA.token]]);
  });
  it("says a finished change is complete", async () => {
    const w = world();
    w.overrides.set(`GET /v1/dev/me/people-confirm/${PEOPLE_TOKEN}`, () => respond(200, { status: "complete" }));
    expect((await w.api(await w.signIn(NOVA), "GET", `/me/people-confirm/${PEOPLE_TOKEN}`)).body).toEqual({ status: "complete" });
  });
  it("answers each of Code's refusals with one fixed sentence", async () => {
    const w = world();
    const nova = await w.signIn(NOVA);
    const path = `/v1/dev/me/people-confirm/${PEOPLE_TOKEN}`;
    const say = async (status: number, body: unknown, method = "POST") => { w.overrides.set(`${method} ${path}`, () => respond(status, body)); return w.api(nova, method, `/me/people-confirm/${PEOPLE_TOKEN}`, method === "POST" ? {} : undefined); };
    expect(await say(404, { error: { code: "TASK_NOT_FOUND", message: "x" } })).toMatchObject({ status: 404, body: { error: { code: "REQUEST_NOT_YOURS", message: PEOPLE_CONFIRM_WORDS.notYours } } });
    expect(await say(409, { error: { code: "IDEMPOTENCY_CONFLICT", message: "x" } })).toMatchObject({ status: 409, body: { error: { code: "REQUEST_CHANGED", message: PEOPLE_CONFIRM_WORDS.changed } } });
    expect(await say(403, { error: { code: "FORBIDDEN", message: "x" } })).toMatchObject({ status: 403, body: { error: { code: "REQUEST_REFUSED", message: PEOPLE_CONFIRM_WORDS.refused } } });
    expect(await say(500, { error: { code: "X", message: "stack" } })).toMatchObject({ status: 503, body: { error: { message: PEOPLE_CONFIRM_WORDS.unavailable } } });
    expect(await say(200, { status: "weird" })).toMatchObject({ status: 503 });
    expect(await say(404, { error: { code: "NOT_FOUND", message: "route not found" } }, "GET")).toMatchObject({ status: 501, body: { error: { code: "NOT_ON_CODE_YET" } } });
    expect((await w.api(nova, "GET", "/me/people-confirm/not-a-token")).status).toBe(404);
  });
});
