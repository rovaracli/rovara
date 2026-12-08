// Beta 2026-12-08, second half: Code's API Gateway throttles /v1/dev, and the access check that finishes a sign-in (and the one that decides a 401-after-refresh) called fetch directly,
// so one gateway 429 on it failed the sign-in ("access check refused the new sign-in"). Both now share the one bounded 429 wait every other call that may be asked again has.
import { describe, expect, it } from "vitest";
import { CodeClient, CodeError, type PendingSignIn } from "../../packages/cloud-server/src/index.js";

const CODE = "https://code.example.test";
const THROTTLED = { message: "Too Many Requests" };
const ACCESS = { developerId: "1".repeat(64), displayName: "Olga", administrator: false, projects: [], notices: [], companyId: "org_aaaaaaaaaaaaaaaaaaaa", companyRole: "owner" };
const respond = (status: number, body: unknown, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

/** A Code that throttles the first `throttle` access checks (with an optional Retry-After) and issues tokens. */
function world(throttle: number, retryAfter?: string) {
  let left = throttle;
  const calls: string[] = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input);
    calls.push(`${init?.method ?? "GET"} ${url.pathname}`);
    if (url.pathname === "/v1/auth/token") return respond(200, { access_token: "access-1", refresh_token: "refresh-1" });
    if (url.pathname === "/v1/dev/access") {
      if (left > 0) { left -= 1; return respond(429, THROTTLED, retryAfter === undefined ? {} : { "retry-after": retryAfter }); }
      return respond(200, ACCESS);
    }
    return respond(404, { error: { code: "NOT_FOUND" } });
  }) as typeof fetch;
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "https://cloud.example.test/callback", scopes: "", fetch: fetchImpl, busyBackoffMs: () => 0 });
  const pending: PendingSignIn = { verifier: "v".repeat(43), returnTo: "/", at: 0 };
  return { client, pending, accessCalls: () => calls.filter((call) => call === "POST /v1/dev/access").length };
}

describe("the sign-in access check waits out one gateway 429 (beta 2026-12-08)", () => {
  it("one 429 on the access check after the token exchange is asked once more: the sign-in finishes", async () => {
    const w = world(1);
    const signedIn = await w.client.finishSignIn("code-1", w.pending);
    expect(signedIn.access).toMatchObject({ developerId: ACCESS.developerId, companyRole: "owner" });
    expect(signedIn.accessToken).toBe("access-1");
    expect(w.accessCalls()).toBe(2);
  });

  it("two 429s stay refused after exactly one more ask (the wait is bounded: no loop)", async () => {
    const w = world(5);
    await expect(w.client.finishSignIn("code-1", w.pending)).rejects.toMatchObject({ status: 502, body: { error: { code: "SIGN_IN_FAILED" } } });
    expect(w.accessCalls()).toBe(2);
  });

  it("a Retry-After longer than the bounded wait is not waited out: asked once", async () => {
    const w = world(1, "30");
    await expect(w.client.finishSignIn("code-1", w.pending)).rejects.toBeInstanceOf(CodeError);
    expect(w.accessCalls()).toBe(1);
  });
});

describe("the 401-after-refresh standing check waits out one gateway 429", () => {
  it("one 429 then 200 is 'ok', not 'unavailable'", async () => {
    const w = world(1);
    expect(await (w.client as unknown as { accessStanding(token: string): Promise<string> }).accessStanding("access-1")).toBe("ok");
    expect(w.accessCalls()).toBe(2);
  });
  it("two 429s are still 'unavailable' (nothing is known about the person)", async () => {
    const w = world(5);
    expect(await (w.client as unknown as { accessStanding(token: string): Promise<string> }).accessStanding("access-1")).toBe("unavailable");
    expect(w.accessCalls()).toBe(2);
  });
});
