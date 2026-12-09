// SIGNIN-BIND (design note C11, "the callback must only complete for the browser that started it"): every browser sign-in started by `GET /v1/auth/browser/authorize` sets a short-lived
// cookie holding a digest of its `state`, and `/callback` completes only for the browser that sends it back. These tests use the REAL handler and carry cookies by hand, so each
// test says which browser holds which cookie; a test that needs the compare to be real fails if the compare is changed.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { signInBindNameFor } from "../support/browser-jar.js";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, createCloudHandler, type CloudRequest } from "../../packages/cloud-server/src/index.js";

const CODE = "https://code.example.test";
const ADA = "a".repeat(64);
const digestOf = (state: string) => createHash("sha256").update(`signin-bind.${state}`).digest("base64url");

function setUp(secure = true) {
  let clock = Date.UTC(2026, 11, 9);
  const tokenCalls: string[] = [];
  const respond = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname === "/v1/auth/token") { tokenCalls.push("token"); return respond(200, { access_token: "access-1", refresh_token: "refresh-1" }); }
    if (url.pathname === "/v1/dev/access") return respond(200, { developerId: ADA, displayName: "Ada", nameChosen: true, administrator: true, projects: [], notices: [] });
    return respond(404, { error: { code: "NOT_FOUND", message: "route not found" } });
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "projects:members", fetch: fetchImpl });
  const handler = createCloudHandler({ client, store, work: new LocalWorkSessionStore(), origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: secure, now: () => new Date(clock), log: () => undefined });
  const call = async (target: string, cookie?: string) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method: "GET", path: url.pathname, query: url.searchParams, headers: cookie === undefined ? {} : { cookie } };
    return (await handler(request))!;
  };
  /** A browser starts a sign-in: where it is sent, the `state`, and the cookie it now holds. */
  const start = async (query = "return_to=/app/projects") => {
    const answer = await call(`/v1/auth/browser/authorize?${query}`);
    const state = new URL(answer.headers.location!).searchParams.get("state")!;
    return { answer, state, cookie: answer.headers["set-cookie"]!.split(";")[0]! };
  };
  return { call, start, tokenCalls, advance: (ms: number) => { clock += ms; } };
}

const NAME = (state: string) => signInBindNameFor(state);
const FAILED = "/app/sign-in?reason=failed";

describe("the cookie set at authorize", () => {
  it("is __Host- prefixed, HttpOnly, SameSite=Lax, Secure, Path=/, no Domain, twenty minutes, and holds only a digest of the state", async () => {
    const { start } = setUp();
    const { answer, state, cookie } = await start();
    expect(answer.headers["set-cookie"]).toBe(`${NAME(state)}=${digestOf(state)}; HttpOnly; SameSite=Lax; Path=/; Secure; Max-Age=1200`);
    expect(answer.headers["set-cookie"]).not.toContain(state);
    expect(cookie).toBe(`${NAME(state)}=${digestOf(state)}`);
    expect(answer.headers["set-cookie"]).not.toMatch(/domain/iu);
  });

  it("is set for every kind of browser sign-in: plain, a method button, the GitHub chooser", async () => {
    const { start } = setUp();
    for (const query of ["return_to=/app", "return_to=/app&method=slack&slack_team=T0HINT0001", "return_to=/app&method=github&prompt=select_account", "return_to=/app/signed-in"]) {
      const { answer, state } = await start(query);
      expect(answer.headers["set-cookie"], query).toContain(`${NAME(state)}=${digestOf(state)};`);
    }
  });

  it("on a plain-http loopback address (no Secure) keeps the name without the prefix, because a browser refuses __Host- without Secure", async () => {
    const { start } = setUp(false);
    const { answer, state } = await start();
    expect(answer.headers["set-cookie"]).toBe(`${signInBindNameFor(state, false)}=${digestOf(state)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=1200`);
  });
});

describe("the callback in the browser that started the sign-in", () => {
  it.each([
    ["a plain sign-in", "return_to=/app/projects", "/app/projects"],
    ["a sign-in with a method button", "return_to=/app&method=slack", "/app"],
    ["the GitHub account chooser", "return_to=/app/people&method=github&prompt=select_account", "/app/people"],
    ["sign in again in a window", "return_to=/app/signed-in", "/app/signed-in"],
  ])("signs in (%s), and spends the cookie with the sign-in", async (_case, query, landing) => {
    const { start, call, tokenCalls } = setUp();
    const { state, cookie } = await start(query);
    const back = await call(`/callback?code=good-code&state=${state}`, cookie);
    expect(back.status).toBe(302);
    expect(back.headers.location).toBe(landing);
    expect(back.headers["set-cookie"]).toMatch(/^rovara_cloud_session=[\w-]{43}; HttpOnly; SameSite=Lax; Path=\/; Secure$/u);
    expect(back.cookies).toEqual([`${NAME(state)}=; HttpOnly; SameSite=Lax; Path=/; Secure; Max-Age=0`]);
    expect(tokenCalls).toHaveLength(1);
  });

  it("a refusal at the provider comes back to the same browser and also spends the cookie, and signs nobody in", async () => {
    const { start, call, tokenCalls } = setUp();
    const { state, cookie } = await start();
    const back = await call(`/callback?error=access_denied&state=${state}`, cookie);
    expect(back.headers.location).toMatch(/^\/app\/sign-in\?reason=/u);
    expect(back.headers["set-cookie"]).toBe(`${NAME(state)}=; HttpOnly; SameSite=Lax; Path=/; Secure; Max-Age=0`);
    expect(tokenCalls).toHaveLength(0);
  });

  it("works on a plain-http loopback address with the bare name", async () => {
    const { start, call } = setUp(false);
    const { state, cookie } = await start();
    expect(cookie.startsWith(`${signInBindNameFor(state, false)}=`)).toBe(true);
    expect((await call(`/callback?code=good-code&state=${state}`, cookie)).headers.location).toBe("/app/projects");
  });
});

describe("login CSRF: the callback in some other browser", () => {
  it("negative: no cookie at all is refused with the fixed page, signs nobody in, sets no cookie, and does not spend the sign-in", async () => {
    const { start, call, tokenCalls } = setUp();
    const { state, cookie } = await start();
    const victim = await call(`/callback?code=attacker-code&state=${state}`);
    expect(victim.status).toBe(302);
    expect(victim.headers.location).toBe(FAILED);
    expect(victim.headers["set-cookie"]).toBeUndefined();
    expect(victim.cookies).toBeUndefined();
    expect(victim.body).toBe("");
    expect(tokenCalls).toHaveLength(0);
    // The attacker's own browser can still finish it: a stray request did not spend it.
    expect((await call(`/callback?code=good-code&state=${state}`, cookie)).headers.location).toBe("/app/projects");
  });

  it("negative: a wrong cookie (right name, other value, same length) is refused", async () => {
    const { start, call, tokenCalls } = setUp();
    const { state, cookie } = await start();
    const wrong = `${NAME(state)}=${"x".repeat(digestOf(state).length)}`;
    expect((await call(`/callback?code=good-code&state=${state}`, wrong)).headers.location).toBe(FAILED);
    // Another length, empty, and the cookie's value with one character changed.
    for (const value of ["", "x", `${digestOf(state)}x`, `${digestOf(state).slice(0, -1)}${digestOf(state).endsWith("A") ? "B" : "A"}`]) {
      expect((await call(`/callback?code=good-code&state=${state}`, `${NAME(state)}=${value}`)).headers.location, value).toBe(FAILED);
    }
    expect(tokenCalls).toHaveLength(0);
    expect((await call(`/callback?code=good-code&state=${state}`, cookie)).headers.location).toBe("/app/projects");
  });

  it("negative: the cookie of another sign-in (another state of the same browser, or of another person) is refused", async () => {
    const { start, call, tokenCalls } = setUp();
    const mine = await start();
    const attacker = await start("return_to=/app/admin");
    // The attacker's link carried to my browser (which holds my own sign-in's cookie): refused.
    expect((await call(`/callback?code=attacker-code&state=${attacker.state}`, mine.cookie)).headers.location).toBe(FAILED);
    expect(tokenCalls).toHaveLength(0);
    // And mine in the attacker's: refused. Each in its own browser is fine.
    expect((await call(`/callback?code=good-code&state=${mine.state}`, attacker.cookie)).headers.location).toBe(FAILED);
    expect((await call(`/callback?code=good-code&state=${mine.state}`, mine.cookie)).headers.location).toBe("/app/projects");
    expect((await call(`/callback?code=good-code&state=${attacker.state}`, attacker.cookie)).headers.location).toBe("/app/admin");
  });

  it("negative: a cookie of the bare name does not count where cookies are __Host- prefixed (a sibling subdomain can plant a bare-named one, never a __Host- one)", async () => {
    const { start, call, tokenCalls } = setUp();
    const { state } = await start();
    const planted = `${signInBindNameFor(state, false)}=${digestOf(state)}`;
    expect((await call(`/callback?code=good-code&state=${state}`, planted)).headers.location).toBe(FAILED);
    expect(tokenCalls).toHaveLength(0);
  });

  it("negative: a refusal in some other browser is the fixed page too, not the reason the provider gave", async () => {
    const { start, call } = setUp();
    const { state } = await start();
    expect((await call(`/callback?error=access_denied&error_description=anything&state=${state}`)).headers.location).toBe(FAILED);
  });

  it("negative: no state, or a state nobody started, is refused (a cookie digest of the empty string matches nothing)", async () => {
    const { call } = setUp();
    expect((await call("/callback?code=good-code")).headers.location).toBe(FAILED);
    expect((await call("/callback?code=good-code", `${NAME("")}=${digestOf("")}`)).headers.location).toBe(FAILED);
    expect((await call("/callback?code=good-code&state=made-up")).headers.location).toBe(FAILED);
  });

  it("negative: a request that does not match leaves the cookie alone (it is not cleared), so another sign-in's cookie survives a stray callback", async () => {
    const { start, call } = setUp();
    const mine = await start();
    const stray = await call("/callback?code=x&state=someone-elses", mine.cookie);
    expect(stray.headers["set-cookie"]).toBeUndefined();
    expect(stray.cookies).toBeUndefined();
  });
});

describe("replay and expiry", () => {
  it("negative: replaying the callback after use is refused, whether or not the browser still sends the cookie", async () => {
    const { start, call, tokenCalls } = setUp();
    const { state, cookie } = await start();
    expect((await call(`/callback?code=good-code&state=${state}`, cookie)).headers.location).toBe("/app/projects");
    // The browser dropped the cookie when told to: refused at the binding.
    expect((await call(`/callback?code=good-code&state=${state}`)).headers.location).toBe(FAILED);
    // Someone who kept the cookie: the sign-in itself is spent.
    expect((await call(`/callback?code=good-code&state=${state}`, cookie)).headers.location).toBe("/app/sign-in?reason=timeout");
    expect(tokenCalls).toHaveLength(1);
  });

  it("negative: an expired cookie (the browser dropped it after twenty minutes) is refused", async () => {
    const { start, call, advance, tokenCalls } = setUp();
    const { state } = await start();
    advance(21 * 60_000);
    expect((await call(`/callback?code=good-code&state=${state}`)).headers.location).toBe(FAILED);
    expect(tokenCalls).toHaveLength(0);
  });

  it("negative: a cookie that is still sent but whose sign-in is older than ten minutes is refused as timed out", async () => {
    const { start, call, advance, tokenCalls } = setUp();
    const { state, cookie } = await start();
    advance(11 * 60_000);
    expect((await call(`/callback?code=good-code&state=${state}`, cookie)).headers.location).toBe("/app/sign-in?reason=timeout");
    expect(tokenCalls).toHaveLength(0);
  });
});

describe("two tabs, and the cap", () => {
  it("two sign-ins started in two tabs of one browser both finish (each has its own cookie)", async () => {
    const { start, call, tokenCalls } = setUp();
    const first = await start("return_to=/app/projects");
    const second = await start("return_to=/app/people");
    expect(NAME(first.state)).not.toBe(NAME(second.state));
    const jar = `${first.cookie}; ${second.cookie}`;
    const done = await call(`/callback?code=good-code&state=${first.state}`, jar);
    expect(done.headers.location).toBe("/app/projects");
    expect(done.cookies).toEqual([`${NAME(first.state)}=; HttpOnly; SameSite=Lax; Path=/; Secure; Max-Age=0`]);
    expect((await call(`/callback?code=good-code&state=${second.state}`, second.cookie)).headers.location).toBe("/app/people");
    expect(tokenCalls).toHaveLength(2);
  });

  it("negative: the right value under another sign-in's name is refused", async () => {
    const { start, call, tokenCalls } = setUp();
    const mine = await start();
    const attacker = await start();
    expect((await call(`/callback?code=attacker-code&state=${attacker.state}`, `${NAME(mine.state)}=${digestOf(attacker.state)}`)).headers.location).toBe(FAILED);
    expect(tokenCalls).toHaveLength(0);
  });

  it("starting a sign-in while three are held drops the oldest so at most three stay; other cookies are never touched", async () => {
    const { call } = setUp();
    const held = ["a", "b", "c"].map((state) => `${NAME(state)}=${digestOf(state)}`);
    const answer = await call("/v1/auth/browser/authorize?return_to=/app", `rovara_cloud_session=s1; ${held.join("; ")}; rovara_cloud_signin_${"z".repeat(12)}=x`);
    expect(answer.headers["set-cookie"]).toMatch(/^__Host-rovara_cloud_signin_[A-Za-z0-9_-]{12}=[A-Za-z0-9_-]{43}; /u);
    expect(answer.cookies).toEqual([`${NAME("a")}=; HttpOnly; SameSite=Lax; Path=/; Secure; Max-Age=0`]);
    const two = await call("/v1/auth/browser/authorize?return_to=/app", held.slice(1).join("; "));
    expect(two.cookies).toBeUndefined();
  });

  it("a sign-in left more than ten minutes, finished in the same browser, reads timeout (not failed)", async () => {
    const { start, call, advance } = setUp();
    const { state, cookie } = await start();
    advance(15 * 60_000);
    expect((await call(`/callback?code=good-code&state=${state}`, cookie)).headers.location).toBe("/app/sign-in?reason=timeout");
  });
});
