// TE-H1: the file behind an evidence link (`GET /v1/app/tasks/{t}/evidence/{sha}`) through Cloud's handler. Cloud passes Code's bytes on as the signed-in person: same sign-in as the task read, `no-store`, the content type
// Code names only when it is a picture or plain text, a size cap, none of Code's other headers, and only this one path shape (no open proxy).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { EVIDENCE_FILE_MAX_BYTES, EVIDENCE_FILE_WORDS } from "../../packages/cloud-server/src/evidence-file-route.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { PRIYA, TASK_IDS, startFakeCode, type FakeCode } from "../support/fake-code.js";

let fake: FakeCode;
let cookie: string;
let send: (method: string, target: string, cookie?: string) => Promise<{ status: number; headers: Record<string, string>; body: string; isBase64Encoded?: true }>;
const notJpeg = "f".repeat(64), jpeg = "a".repeat(64), text = "b".repeat(64), unknown = "c".repeat(64), huge = "d".repeat(64), html = "e".repeat(64);
const file = (task: string, sha: string) => `/v1/web/tasks/${task}/evidence/${sha}`;
const codeCalls = () => fake.log.filter((entry) => entry.path.includes("/evidence/"));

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

describe("the evidence file through Cloud", () => {
  it("passes a picture on as bytes with Cloud's own fixed headers, and none of Code's", async () => {
    const answer = await send("GET", file(TASK_IDS.pullRequest, jpeg), cookie);
    expect(answer.status).toBe(200);
    expect(answer.isBase64Encoded).toBe(true);
    expect([...Buffer.from(answer.body, "base64")]).toEqual([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);
    expect(answer.headers["content-type"]).toBe("image/jpeg");
    expect(answer.headers["cache-control"]).toBe("no-store");
    expect(answer.headers["x-content-type-options"]).toBe("nosniff");
    expect(answer.headers["content-security-policy"]).toBe("default-src 'none'; sandbox; frame-ancestors 'none'");
    expect(answer.headers["content-disposition"]).toBe(`inline; filename="evidence-${jpeg.slice(0, 12)}.jpg"`);
    expect(answer.headers["set-cookie"]).toBeUndefined();
  });

  it("passes command output on as plain text", async () => {
    const answer = await send("GET", file(TASK_IDS.pullRequest, text), cookie);
    expect(answer.status).toBe(200);
    expect(answer.headers["content-type"]).toBe("text/plain; charset=utf-8");
    expect(Buffer.from(answer.body, "base64").toString("utf8")).toBe("12 passed, 0 failed\n");
  });

  it("asks Code for the one path only, with none of the browser's query", async () => {
    const before = codeCalls().length;
    await send("GET", `${file(TASK_IDS.pullRequest, jpeg)}?company=org_x&href=http://evil.test/`, cookie);
    expect(codeCalls().slice(before).map((entry) => `${entry.method} ${entry.path}${entry.query}`)).toEqual([`GET /v1/app/tasks/${TASK_IDS.pullRequest}/evidence/${jpeg}`]);
  });

  it("needs the person's sign-in, as the task read does, and asks Code nothing without it", async () => {
    const before = codeCalls().length;
    const answer = await send("GET", file(TASK_IDS.pullRequest, jpeg));
    expect(answer.status).toBe(401);
    expect(answer.headers["content-type"]).toBe("application/json");
    expect(codeCalls().length).toBe(before);
  });

  it("answers a task or digest Code does not hold as Code did, in JSON, never as bytes", async () => {
    const task = await send("GET", file("99999999-9999-4999-8999-999999999999", jpeg), cookie);
    const digest = await send("GET", file(TASK_IDS.pullRequest, unknown), cookie);
    for (const answer of [task, digest]) { expect(answer.status).toBe(404); expect(answer.isBase64Encoded).toBeUndefined(); expect(answer.headers["cache-control"]).toBe("no-store"); }
    expect(JSON.parse(digest.body)).toEqual({ error: { code: "NOT_FOUND", message: "task not found" } });
  });

  it("refuses a body past the cap and a type that is neither a picture nor plain text", async () => {
    expect(EVIDENCE_FILE_MAX_BYTES).toBe(1_048_576);
    const big = await send("GET", file(TASK_IDS.pullRequest, huge), cookie);
    expect(big.status).toBe(502);
    expect((JSON.parse(big.body) as { error: { message: string } }).error.message).toBe(EVIDENCE_FILE_WORDS.tooLarge);
    const page = await send("GET", file(TASK_IDS.pullRequest, html), cookie);
    expect(page.status).toBe(502);
    expect(page.headers["content-type"]).toBe("application/json");
    expect(page.body).not.toContain("script");
  });

  it("refuses a body that says image/jpeg and does not start like a JPEG", async () => {
    const answer = await send("GET", file(TASK_IDS.pullRequest, notJpeg), cookie);
    expect(answer.status).toBe(502);
    expect(answer.headers["content-type"]).toBe("application/json");
    expect(answer.isBase64Encoded).toBeUndefined();
  });

  it("is not an open proxy: other path shapes never reach Code", async () => {
    const before = fake.log.length;
    for (const target of [`/v1/web/tasks/${TASK_IDS.pullRequest}/evidence/${jpeg}/extra`, `/v1/web/tasks/${TASK_IDS.pullRequest}/evidence/..%2Fsecrets`, `/v1/web/tasks/${TASK_IDS.pullRequest}/evidence/${"A".repeat(64)}`, `/v1/web/tasks/not-a-task/evidence/${jpeg}`]) {
      const answer = await send("GET", target, cookie);
      expect(answer.status).toBe(501);
    }
    expect(fake.log.slice(before).filter((entry) => entry.path.includes("/evidence"))).toEqual([]);
  });
});
