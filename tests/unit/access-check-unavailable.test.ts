// E2E-C alarm 1 (beta 2026-12-16): Code's access check (POST /v1/dev/access, asked before every page) answered 400 "company read limit exceeded" for a company owner with
// many projects, and every page crashed with that internal sentence; setup-status said "setup couldn't be read" (503). A failure of the access check that is not a refusal
// of the person is Cloud's own plain, retryable answer (503 RUNTIME_UNAVAILABLE, an existing public code), and Code's words go only to the log.
import { describe, expect, it, vi } from "vitest";
import { ACCESS_CHECK_UNAVAILABLE_WORDS, AccessCheckUnavailable, CodeError } from "../../packages/cloud-server/src/code-client.js";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest, type CodeSession } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";

const A = "org_aaaaaaaaaaaaaaaaaaaa";
const ADA = "a".repeat(64);
const INTERNAL = "company read limit exceeded";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const ACCESS = { developerId: ADA, displayName: "Ada", administrator: false, companyId: A, companyRole: "owner", projects: [{ name: "payments", access: "administrator" }], notices: [] };
const PLAIN = { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: ACCESS_CHECK_UNAVAILABLE_WORDS } } };

function setUp(accessAnswer: () => Response) {
  const calls: string[] = [];
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    calls.push(url.pathname);
    if (url.pathname === "/v1/auth/token") return json(400, { error: "invalid_grant" });
    if (url.pathname === "/v1/dev/access") return accessAnswer();
    return json(200, { project: "payments" });
  }) as typeof fetch;
  const client = new CodeClient({ baseUrl: "https://code.example.test", clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "projects:members", fetch: fetchImpl });
  const store = new LocalSessionStore(undefined, { environment: {} });
  const handler = createCloudHandler({
    client, store, work: new LocalWorkSessionStore(), origin: "https://cloud.example.test", org: { orgId: "acme", name: "Acme", plan: "test" },
    callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date(Date.UTC(2026, 11, 16)),
  });
  const session = (): CodeSession => ({ accessToken: "ada-token", refreshToken: "r", csrf: "csrf", signedInAt: "2026-12-16T00:00:00.000Z", access: ACCESS });
  let made = false;
  const page = async (target: string) => {
    if (!made) { await store.create("cookie-ada", session()); made = true; }
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method: "GET", path: url.pathname, query: url.searchParams, headers: { cookie: "rovara_cloud_session=cookie-ada", "x-rovara-csrf": "csrf" } };
    const answered = await handler(request);
    return { status: answered!.status, body: JSON.parse(answered!.body) as unknown, text: answered!.body };
  };
  return { client, session, page, calls };
}

describe("a failed access check is a plain, retryable answer", () => {
  it.each([
    [400, { error: { code: "CONFIG_INVALID", message: INTERNAL } }],
    [500, { error: { code: "INTERNAL", message: `stack ${INTERNAL}` } }],
    [502, { message: "Internal server error" }],
    [504, undefined],
    [409, { error: { code: "CONFLICT", message: INTERNAL } }],
  ])("Code answers %s: the client throws Cloud's own 503 in plain words, and logs only Code's status and code", async (status, body) => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const w = setUp(() => (body === undefined ? new Response("", { status }) : json(status, body)));
    const failed = await w.client.access(w.session()).then(() => undefined, (error: unknown) => error);
    const lines = log.mock.calls.map((call) => String(call[0]));
    log.mockRestore();
    expect(failed).toBeInstanceOf(AccessCheckUnavailable);
    expect(failed).toBeInstanceOf(CodeError);
    expect({ status: (failed as CodeError).status, body: (failed as CodeError).body }).toEqual(PLAIN);
    expect(lines.some((line) => line.includes("cloud.access_check_unavailable") && line.includes(`"status":${String(status)}`))).toBe(true);
    expect(lines.join("\n")).not.toContain(INTERNAL);
  });

  it("a refusal of the person, Code not serving the route, the busy answer and an already plain 503 keep their own meaning and words", async () => {
    for (const [status, body] of [
      [404, { error: { code: "NOT_FOUND", message: "route not found" } }],
      [501, { error: { code: "NOT_IMPLEMENTED", message: "not served" } }],
      [403, { error: { code: "FORBIDDEN", message: "You're not in a company yet." } }],
      [429, { error: { code: "TOO_MANY_REQUESTS", message: "Slow down." } }],
      [503, { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara could not reach AWS just now; try again in a moment" } }],
    ] as const) {
      const w = setUp(() => json(status, body));
      const failed = await w.client.access(w.session()).then(() => undefined, (error: unknown) => error) as CodeError;
      expect(failed).not.toBeInstanceOf(AccessCheckUnavailable);
      expect({ status: failed.status, body: failed.body }).toEqual({ status, body });
    }
  });

  it("pages: the project list and the setup checklist show the plain words, never Code's internal sentence or 'setup couldn't be read'", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const w = setUp(() => json(400, { error: { code: "CONFIG_INVALID", message: INTERNAL } }));
    for (const target of ["/v1/web/projects", "/v1/web/projects/payments/setup-status"]) {
      const answer = await w.page(target);
      expect({ status: answer.status, body: answer.body }, target).toEqual(PLAIN);
      expect(answer.text).not.toContain(INTERNAL);
    }
    log.mockRestore();
    // Nothing past the access check was asked.
    expect(w.calls.every((path) => path === "/v1/dev/access")).toBe(true);
  });

  it("a working access check is unchanged", async () => {
    const w = setUp(() => json(200, ACCESS));
    await expect(w.client.access(w.session())).resolves.toEqual(ACCESS);
  });
});
