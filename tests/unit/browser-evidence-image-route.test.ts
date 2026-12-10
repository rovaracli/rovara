// TE-H1: the picture on the Evidence tab loads. Code names an artifact by its app route (`/v1/app/tasks/{t}/evidence/{sha}`); the page draws it as a plain `<img src>`, which does not go through the app's request layer, so the page
// writes the link under `/v1/web/` (the only prefix Cloud serves; `artifactUrl`, the one function the Evidence tab uses for every artifact link). This takes that link and requests it, with the person's cookie, through Cloud's handler
// against the fake Code: 200 and `image/jpeg`; signed out it is refused.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { artifactUrl } from "../../packages/ui/src/screens/session/artifact-url.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { PRIYA, TASK_IDS, startFakeCode, type FakeCode } from "../support/fake-code.js";

const ORIGIN = "https://cell.example";
let fake: FakeCode;
let cookie: string;
let send: (method: string, target: string, cookie?: string) => Promise<{ status: number; headers: Record<string, string>; body: string; isBase64Encoded?: true }>;
beforeAll(async () => {
  fake = await startFakeCode();
  const client = new CodeClient({ baseUrl: fake.url, clientId: "rovara-cloud", clientSecret: "fake-secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "projects:members projects:create" });
  const handler = createCloudHandler({ client, store: new LocalSessionStore(), work: new LocalWorkSessionStore(), origin: "http://127.0.0.1:8787", org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: false, log: () => undefined });
  send = async (method, target, sentCookie) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const request: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers: sentCookie === undefined ? {} : { cookie: sentCookie } };
    const answer = await handler(request);
    return { status: answer!.status, headers: answer!.headers, body: answer!.body, ...(answer!.isBase64Encoded === true ? { isBase64Encoded: true as const } : {}) };
  };
  fake.setPerson(PRIYA);
  const start = await send("GET", "/v1/auth/browser/authorize?return_to=/app");
  const toCode = await fetch(start.headers["location"]!, { redirect: "manual" });
  const back = new URL(toCode.headers.get("location")!);
  const finished = await send("GET", `${back.pathname}${back.search}`);
  cookie = finished.headers["set-cookie"]!.split(";")[0]!;
});
afterAll(async () => { await fake.close(); });

describe("the link the page draws for an artifact", () => {
  const codeHref = `/v1/app/tasks/${TASK_IDS.pullRequest}/evidence/${"a".repeat(64)}`;

  it("is a route Cloud serves: 200 and image/jpeg with the person's sign-in, refused without it", async () => {
    const src = artifactUrl(codeHref, ORIGIN)!;
    const url = new URL(src);
    expect(url.origin).toBe(ORIGIN);
    expect(url.pathname).toBe(`/v1/web/tasks/${TASK_IDS.pullRequest}/evidence/${"a".repeat(64)}`);
    const served = await send("GET", url.pathname + url.search, cookie);
    expect(served.status).toBe(200);
    expect(served.headers["content-type"]).toBe("image/jpeg");
    expect(Buffer.from(served.body, "base64")[0]).toBe(0xff);
    expect((await send("GET", url.pathname + url.search)).status).toBe(401);
  });

  it("keeps a query, and follows nothing but a Rovara app route on this origin", () => {
    expect(artifactUrl("/v1/app/tasks/t/evidence/x?download=1", ORIGIN)).toBe(`${ORIGIN}/v1/web/tasks/t/evidence/x?download=1`);
    for (const bad of ["https://evil.example/v1/app/tasks/t/evidence/x", "/v1/web/tasks/t/evidence/x", "/other/v1/app/x", "/v1/app/../admin", "/v1/app/tasks/%2e%2e/x", "/v1/app/tasks/a%2fb", "/v1/app//x", "javascript:alert(1)", "/v1/app/tasks/./x", "/v1/app/tasks/t/../x", "/v1/app/tasks/t/..", "https://user@cell.example/v1/app/tasks/t/evidence/x", "https://user:pw@cell.example/v1/app/tasks/t/evidence/x"]) expect(artifactUrl(bad, ORIGIN)).toBeUndefined();
  });
});
