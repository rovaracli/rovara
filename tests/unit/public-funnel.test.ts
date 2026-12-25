import { describe, expect, it } from "vitest";
import { createAppHandler } from "../../packages/web/src/server/handler.js";
import { funnelReport } from "../../packages/cloud-server/src/funnel-report.js";
import { livePublicPolicy, publicPolicy } from "../../packages/web/src/server/public-pages.js";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { LocalFunnelStore, answeredDecision, bindJourney, identifyFunnel, observeRoute, withFunnel, type FunnelOptions } from "../../packages/cloud-server/src/funnel.js";

const origin = "https://cloud.example.test";
const request = (event: string, cookie = ""): CloudRequest => ({ method: "POST", path: "/v1/funnel", headers: { cookie, origin, "content-type": "application/json" }, query: new URLSearchParams(), body: JSON.stringify({ event, surface: "home", source: "producthunt" }) });
const access = { administrator: false, companyRole: "owner", companyId: "org_plg1abcdefghijklabcd", developerId: "person-private", displayName: "person@example.org", signInMethod: "github" as const, projects: [], notices: [] };
const at = Date.now();
const empty = async () => undefined;
const setup = async () => {
  const store = new LocalFunnelStore(), options = { store, secret: "private-local-fixture" };
  const optIn = await withFunnel(options, request("allow"), origin, true, at, empty);
  const cookie = optIn!.cookies![0]!.split(";")[0]!;
  const signal = (event: string, sent = cookie) => withFunnel(options, request(event, sent), origin, true, at, empty);
  const authorized = async (now: number, cb: () => void) => withFunnel(options, { ...request("", cookie), path: "/v1/web/projects" }, origin, true, now, async () => { identifyFunnel(access);cb();return undefined; });
  return { options, cookie, store, signal, authorized };
};
describe("public pages", () => {
  const signupOn = { ROVARA_PUBLIC_SIGNUP: "on" };
  it("keeps every offer and email conditional, with no fabricated run, secret or untrusted markup", async () => {
    const enabled = { ...signupOn, ROVARA_PUBLIC_GRANTS: "on", ROVARA_SUPPORT_EMAIL: "help@example.org" };
    const read = (rawPath: string, env: Record<string, string>) => createAppHandler({ appDirectory: "/no-app", publicPolicy: publicPolicy(env), realtimeHttpHost: "", realtimeWsHost: "", assetOrigin: "" })({ rawPath, requestContext: { http: { method: "GET" } } });
    for (const path of ["/", "/pricing", "/docs/quickstart"]) {
      const closed = await read(path, signupOn);
      expect(closed.statusCode).toBe(200);
      expect(closed.body).toContain("/app/signup");
      expect(closed.body).not.toMatch(/\$50|support@|mailto:|See a worked example|data-choice="allow"/u);
      expect(closed.headers["content-security-policy"]).toContain("frame-ancestors 'none'");
      const open = await read(path, enabled);
      expect(open.body).toContain("Continue with GitHub");
      expect(open.headers["content-security-policy"]).not.toEqual(closed.headers["content-security-policy"]);
    }
    expect((await read("/pricing", enabled)).body).toContain("up to $50");
    const policy = publicPolicy(enabled);
    expect((await livePublicPolicy(policy, async () => "capacity"))).toMatchObject({ allowance: false, signup: false, capacity: true, entry: true });
    expect((await livePublicPolicy(policy, async () => { throw Error("offline"); })).allowance).toBe(false);
    expect((await livePublicPolicy(policy, async () => "pending")).allowance).toBe(true);
    for (const extra of [{ ROVARA_PUBLIC_GRANTS: "off" }, { CLOUD_ROVARA_AI_ALLOWANCE_USD: "off" }, { CLOUD_ROVARA_AI_ALLOWANCE_USD: "100" }]) {
      expect((await read("/pricing", { ...enabled, ...extra })).body).not.toContain("$50");
    }
    expect((await read("/docs/quickstart", enabled)).body).toContain("mailto:help@example.org");
    expect((await read("/docs/quickstart", { ...enabled, ROVARA_SUPPORT_EMAIL: 'evil"><script>' })).body).not.toContain("mailto:");
  });

  it("is off with the signup switch off: nothing is served at the two addresses and / moves to the app, whatever else is set", async () => {
    const read = (rawPath: string, env: Record<string, string>) => createAppHandler({ appDirectory: "/no-app", publicPolicy: publicPolicy(env), realtimeHttpHost: "", realtimeWsHost: "", assetOrigin: "" })({ rawPath, requestContext: { http: { method: "GET" } } });
    for (const env of [{}, { ROVARA_PUBLIC_GRANTS: "on" }, { ROVARA_PUBLIC_GRANTS: "on", ROVARA_SUPPORT_EMAIL: "help@example.org", ROVARA_FUNNEL: "on" }]) {
      expect((await read("/", env)).statusCode).toBe(302);
      expect((await read("/pricing", env)).statusCode).toBe(404);
      expect((await read("/docs/quickstart", env)).statusCode).toBe(404);
    }
    expect(publicPolicy({ ROVARA_PUBLIC_GRANTS: "on" }).entry).toBe(false);
  });

  it("draws no help link, and never says support is not configured, when no support address is set", async () => {
    const read = (rawPath: string, env: Record<string, string>) => createAppHandler({ appDirectory: "/no-app", publicPolicy: publicPolicy(env), realtimeHttpHost: "", realtimeWsHost: "", assetOrigin: "" })({ rawPath, requestContext: { http: { method: "GET" } } });
    for (const path of ["/", "/pricing", "/docs/quickstart"]) {
      const bare = (await read(path, signupOn)).body;
      expect(bare, path).not.toMatch(/Get help|#support|Private support is not configured|id="support"/u);
      const withAddress = (await read(path, { ...signupOn, ROVARA_SUPPORT_EMAIL: "help@example.org" })).body;
      expect(withAddress, path).toContain("Get help");
      expect(withAddress, path).toContain("#support");
    }
    expect((await read("/docs/quickstart", { ...signupOn, ROVARA_SUPPORT_EMAIL: "help@example.org" })).body).toContain('id="support"');
  });
});

describe("first-party consent and authoritative evidence", () => {
  it("accepts only consented, same-origin fixed events. DNT, opt-out and disabled installs write nothing", async () => {
    const { signal, store, options, cookie } = await setup();
    // Measurement off: the address is not claimed (it falls through to the app, which answers GET 404 and HEAD/POST 405 as it always did), and no cookie is set.
    expect(await withFunnel(undefined, request("allow"), origin, true, at, empty)).toBeUndefined();
    expect(await withFunnel({ secret: "", store }, request("allow"), origin, true, at, empty)).toBeUndefined();
    expect((await withFunnel(options, request("allow"), "https://wrong.example", true, at, empty))?.status).toBe(403);
    await signal("landing_viewed", "");
    await signal("landing_viewed", cookie.slice(0, -1));
    await signal("activation_confirmed");
    await signal("trial_decided");
    const other = request("signup_started", cookie);
    other.headers.dnt = "1";
    await withFunnel(options, other, origin, true, at, empty);
    expect(store.events.size).toBe(0);
    await Promise.all([signal("landing_viewed"), signal("landing_viewed")]);
    expect([...store.events.values()]).toMatchObject([{ event: "landing_viewed", source: "producthunt", surface: "home" }]);
    expect((await signal("deny"))?.cookies?.every(line => line.includes("Max-Age=0"))).toBe(true);
    expect(JSON.stringify([...store.events.values()])).not.toContain(cookie.slice(-25));
  });

  it("requires accepted work, active CSRF, correct reader, a fresh Code read and a matching ticket. Only later distinct work repeats", async () => {
    const { authorized, cookie, store, options } = await setup();
    const sessions = new LocalSessionStore(undefined, { environment: {} }), work = new LocalWorkSessionStore();
    const session = "signed-in", csrf = "example";
    await sessions.create(session, { access, accessToken: "ignored", csrf, signedInAt: new Date(at).toISOString() });
    let result = "fail", candidate = "a".repeat(64), actor = access.developerId, time = at, task = "private-task";
    const client = new CodeClient({ baseUrl: "https://code.example.test", clientId: "test", clientSecret: "ignored", redirectUri: origin + "/callback", scopes: "tasks:read",
      fetch: async () => new Response(JSON.stringify({ view: { id: task, version: 1, asked: "private-prompt", source: { kind: "web", requestedBy: { id: actor } },
        proof: { checks: [{ name: "private-suite", result }] }, checked: { candidate, rows: [0] } } }), { status: 200 }) });
    const handler = createCloudHandler({ client, origin, secureCookies: true, callbackPath: "/callback", store: sessions, work, org: { orgId: "test", name: "test", plan: "test" }, funnel: options, now: () => new Date(time) });
    const owner = { developerId: access.developerId, name: "example" };
    let id = "ses_" + "a".repeat(20);
    const add = () => work.put({ sessionId: id, taskId: task, companyId: access.companyId, project: "private-project", startedBy: owner, owner, createdAt: new Date(time).toISOString(), revision: 1 });
    const accept = () => authorized(time, () => observeRoute("POST", "/projects/private-project/code", { requestId: task }, { status: 201, body: { task: { taskId: task } } }));
    const call = (ticket?: string, token = csrf) => handler({ method: ticket ? "POST" : "GET", path: "/v1/web/sessions/" + id + (ticket ? "/proof-viewed" : "/view"),
      headers: { cookie: cookie + "; rovara_cloud_session=" + session, "x-rovara-csrf": token }, query: new URLSearchParams(), ...(ticket ? { body: JSON.stringify({ tickets: [ticket] }) } : {}) });
    const get = async () => (JSON.parse((await call())!.body) as { proofTickets?: Array<{ ticket: string }> }).proofTickets?.[0]?.ticket;
    const names = () => [...store.events.values()].map(row => row.event);
    await add();
    const first = await get();
    expect(first).toHaveLength(43);
    await call(first);
    expect(names()).toEqual(["check_recorded"]);
    await accept();
    expect((await call(first, "wrong"))?.status).toBe(403);
    candidate = "b".repeat(64);
    await call(first);
    actor = "other";
    expect(await get()).toBeUndefined();
    expect(names()).not.toContain("activation_confirmed");
    actor = access.developerId;
    const current = await get();
    await Promise.all([call(current), call(current)]);
    expect(names().filter(name => name === "activation_confirmed")).toHaveLength(1);
    expect(names()).not.toContain("first_pass");
    expect(names()).not.toContain("task_repeated");
    time += 10_000;
    task = "private-task-2";id = "ses_" + "b".repeat(20);result = "pass";
    await add();await accept();await call(await get());
    expect(names()).toContain("first_pass");
    expect(names()).toContain("task_repeated");
    expect([...store.events.values()].find(row => row.event === "activation_confirmed")?.outcome).toBe("fail");
    expect(JSON.stringify([...store.events.values()])).not.toMatch(/private-|@example|org_plg1|aaaaaaa|bbbbbbbb|person-private/u);
  });

  it("deduplicates the same decision, preserves distinct rounds and excludes immature and returning sign-ins from the cohort", async () => {
    const { options, store, signal, cookie, authorized } = await setup();
    await signal("signup_started");
    const req = { ...request("", cookie), path: "/callback" };
    const auth = async (now: number, developerId: string, returning = false) => withFunnel(options, req, origin, true, now, async () => {
      const pending = bindJourney({ at, verifier: "never-record", returnTo: "/app" });
      const { companyId, ...person } = access;
      identifyFunnel({ ...person, developerId, ...(returning ? { companyId } : {}) }, pending);
      return undefined;
    });
    const start = Date.parse("2026-12-24T00:00:00.000Z");
    const current = Math.max(at, start);
    const midnight = new Date(current);midnight.setUTCHours(0, 0, 0, 0);
    const hour = 3600_000, date = midnight.toISOString().slice(0, 10);
    await auth(+midnight, "one");await auth(+midnight, "one");await auth(+midnight, "returning", true);await auth(+midnight + 3 * hour, "two");
    await authorized(current, () => {
      answeredDecision("private", "plan.approve", 1, "first");
      answeredDecision("private", "plan.approve", 1, "retry");
      answeredDecision("private", "plan.request-changes", 2, "second");
      answeredDecision("private", "task.stop", 3, "different");
    });
    const events = [...store.events.values()];
    expect(events.filter(event => event.event === "decision_answered")).toHaveLength(2);
    expect(funnelReport(events, date, new Date(+midnight + 25 * hour))).toMatchObject({ mature: 1, censored: 1, activated: 0, activationRate: 0 });
  });

  it("counts a recovery only after a real block at the same stage", async () => {
    const { store, authorized } = await setup();
    const list = (ms: number, status: number) => authorized(at + ms, () => observeRoute("GET", "/github/repository-choices", {}, { status, body: { repositories: [{}] } }));
    await list(0, 200);await list(1, 429);await list(2, 200);await list(3, 200);
    expect([...store.events.values()].filter(event => event.event.startsWith("step_"))).toMatchObject([
      { event: "step_blocked", stage: "repository", outcome: "throttled" }, { event: "step_recovered", stage: "repository" },
    ]);
  });

  it("publishes no data from a mismatched OAuth journey or a rejected store write", async () => {
    const { cookie, store, options } = await setup();
    const req = { ...request("", cookie), path: "/callback" };
    const ok = { status: 200, headers: {}, body: "" };
    await withFunnel(options, req, origin, true, at, async () => { identifyFunnel(access, { at, returnTo: "/app", verifier: "v", funnelJourney: "other" });return ok; });
    expect(store.events.size).toBe(0);
    const offline: FunnelOptions = { secret: options.secret, store: { once: async () => { throw Error("offline"); }, get: async () => undefined } };
    expect(await withFunnel(offline, req, origin, true, at, async () => { identifyFunnel(access);observeRoute("GET", "/github/repository-choices", {}, { status: 200, body: { repositories: [] } });return ok; })).toEqual(ok);
  });
});
