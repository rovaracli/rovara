// Beta 2026-12-08: the admin Overview said "Rovara couldn't load the people in your company" while Code answered every call it was asked.
// Code's API Gateway throttles /v1/dev (20 a second) and about one call in four got "429 Too Many Requests" on beta. Two gaps turned that into a failed read:
//   1. the access check that comes first on every member read is a POST, so it was not waited out and asked again like a read: the gateway's raw 429 text went straight to the page;
//   2. a 429 on Code's list itself, after the one retry, was worded as "couldn't be read just now" (503), the same as a broken Code.
// A throttled read is "busy, try again shortly" (429 TOO_MANY_REQUESTS), and the access check is asked once more first, like any other read.
import { describe, expect, it } from "vitest";
import { CODE_MEMBERS_PATH, CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";

const CODE = "https://code.example.test";
const ORIGIN = "https://cloud.example.test";
const COMPANY = "org_aaaaaaaaaaaaaaaaaaaa";
const PERSON = "1".repeat(64);
const START = Date.parse("2026-12-08T12:00:00.000Z");
const THROTTLED = { message: "Too Many Requests" };
const BUSY = { error: { code: "TOO_MANY_REQUESTS", message: "Rovara is busy for a moment. Try again shortly." } };
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** A Code that serves one owner and throttles the first `access` access checks and the first `list` list reads. */
function world(throttle: { access: number; list: number }) {
  const left = { ...throttle };
  const calls: string[] = [];
  const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    calls.push(`${init?.method ?? "GET"} ${url.pathname}`);
    if (url.pathname === "/v1/dev/access") {
      if (left.access > 0) { left.access -= 1; return respond(429, THROTTLED); }
      return respond(200, { developerId: PERSON, displayName: "Olga", administrator: false, projects: [], notices: [], companyId: COMPANY, companyRole: "owner" });
    }
    if (url.pathname === CODE_MEMBERS_PATH) {
      if (left.list > 0) { left.list -= 1; return respond(429, THROTTLED); }
      return respond(200, { members: [{ entityType: "COMPANY_MEMBERSHIP", personId: PERSON, companyId: COMPANY, role: "owner", joinedAt: "2026-11-01T00:00:00.000Z", name: "Olga" }], more: false });
    }
    return respond(404, { error: { code: "NOT_FOUND" } });
  }) as typeof fetch;
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: `${ORIGIN}/callback`, scopes: "", fetch: fetchImpl, busyBackoffMs: () => 0 });
  const sessions = new LocalSessionStore(undefined, { now: () => START, environment: {} });
  const handler = createCloudHandler({ client, store: sessions, org: { orgId: "rovara", name: "Rovara", plan: "cloud" }, callbackPath: "/callback", secureCookies: false, work: new LocalWorkSessionStore(), origin: ORIGIN, now: () => new Date(START), log: () => undefined });
  const members = async () => {
    const seconds = Math.floor(START / 1000);
    const token = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ sub: PERSON, iat: seconds, exp: seconds + 3600, jti: "1" })}.c2ln`;
    await sessions.create("cookie-1", { accessToken: token, access: { developerId: PERSON, displayName: "Olga", administrator: false, projects: [], notices: [] }, csrf: "csrf-cookie-1", signedInAt: new Date(START).toISOString() });
    const request: CloudRequest = { method: "GET", path: "/v1/web/org/members", query: new URLSearchParams(), headers: { cookie: "rovara_cloud_session=cookie-1", "x-rovara-csrf": "csrf-cookie-1" } };
    const answer = await handler(request);
    return { status: answer!.status, body: JSON.parse(answer!.body) as unknown, raw: answer!.body };
  };
  return { members, calls };
}

describe("a throttled member read is busy, never 'couldn't load' (beta 2026-12-08)", () => {
  it("one 429 on the access check is waited out and asked again: the people load", async () => {
    const w = world({ access: 1, list: 0 });
    const answer = await w.members();
    expect(answer.status).toBe(200);
    expect(answer.body).toMatchObject({ members: [{ developerId: PERSON, role: "owner" }] });
    expect(w.calls.filter((call) => call === "POST /v1/dev/access").length).toBe(2);
  });

  it("two 429s on the access check: the app is told Rovara is busy (429, TOO_MANY_REQUESTS), never the gateway's raw text", async () => {
    const w = world({ access: 2, list: 0 });
    const answer = await w.members();
    expect(answer.status).toBe(429);
    expect(answer.body).toEqual(BUSY);
    expect(answer.raw).not.toMatch(/Too Many Requests/u);
    expect(w.calls.filter((call) => call === "POST /v1/dev/access").length).toBe(2);
  });

  it("two 429s on Code's list: busy (429, TOO_MANY_REQUESTS), not 'couldn't be read just now' (503)", async () => {
    const w = world({ access: 0, list: 2 });
    const answer = await w.members();
    expect(answer.status).toBe(429);
    expect(answer.body).toEqual(BUSY);
    expect(answer.raw).not.toContain("couldn't be read just now");
    expect(w.calls.filter((call) => call === `GET ${CODE_MEMBERS_PATH}`).length).toBe(2);
  });

  it("one 429 on Code's list is asked once more: the people load", async () => {
    const w = world({ access: 0, list: 1 });
    expect((await w.members()).status).toBe(200);
  });
});
