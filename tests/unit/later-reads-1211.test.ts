// Lane 3 (row 135, Cloud): the Live wall draws its tiles from the list rows Cloud already read; it makes no whole-task read per tile.
import { describe, expect, it } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest, type CodeSession, type WorkSession } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";

type Obj = Record<string, unknown>;
const CODE = "https://code.example.test", ORIGIN = "https://cloud.example.test";
const NOW = Date.UTC(2026, 11, 11, 12);
const ADA = "a".repeat(64);
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const sid = (n: number) => `ses_${String(n).padStart(20, "0")}`;
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const row = (n: number) => ({ taskId: uuid(n), title: `Task ${String(n)}`, project: "payments", status: "RUNNING", shared: false, createdAt: "2026-12-11T10:00:00.000Z", updatedAt: `2026-12-11T11:${String(n % 60).padStart(2, "0")}:00.000Z`, workflow: { stage: "IMPLEMENT", state: "RUNNING", revision: 1, path: "QUICK" } });

async function wall(listed: Obj[] | undefined, sessions: number, readWhole?: (n: number) => Obj) {
  const paths: string[] = [];
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    paths.push(url.pathname);
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
    if (url.pathname === "/v1/dev/tasks") return listed === undefined ? json(404, { error: { code: "NOT_FOUND", message: "no" } }) : json(200, { tasks: listed });
    const whole = /^\/v1\/dev\/tasks\/([0-9a-f-]{36})$/u.exec(url.pathname);
    return whole === null ? json(404, { error: { code: "NOT_FOUND", message: "no" } }) : json(200, { task: (readWhole ?? row)(Number(whole[1]!.slice(-12))) });
  }) as typeof fetch;
  const store = new LocalSessionStore(undefined, { environment: {} });
  const work = new LocalWorkSessionStore();
  const client = new CodeClient({ baseUrl: CODE, clientId: "rovara-cloud", clientSecret: "secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "", fetch: fetchImpl, busyBackoffMs: () => 0 });
  const handler = createCloudHandler({ client, store, work, origin: ORIGIN, org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: true, log: () => undefined, now: () => new Date(NOW) });
  for (let n = 1; n <= sessions; n += 1) {
    const record: WorkSession = { sessionId: sid(n), taskId: uuid(n), project: "payments", startedBy: { developerId: ADA, name: "Ada" }, owner: { developerId: ADA, name: "Ada" }, createdAt: "2026-12-11T10:00:00.000Z", revision: 1 };
    await work.put(record);
  }
  const token = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ sub: "ada", iat: NOW / 1000, exp: NOW / 1000 + 3600, jti: "ada" })}.c2ln`;
  const access: CodeSession["access"] = { developerId: ADA, displayName: "ada", administrator: false, companyId: "org_aaaaaaaaaaaaaaaaaaaa", companyRole: "owner", projects: [{ name: "payments", access: "developer" }], notices: [] };
  await store.create(`cookie-${token}`, { accessToken: token, refreshToken: "r", csrf: "csrf", signedInAt: new Date(NOW).toISOString(), access });
  const request: CloudRequest = { method: "GET", path: "/v1/web/live", query: new URLSearchParams(), headers: { cookie: `rovara_cloud_session=cookie-${token}`, "x-rovara-csrf": "csrf", origin: ORIGIN } };
  const answered = (await handler(request))!;
  return { status: answered.status, tiles: (JSON.parse(answered.body) as { tiles: Obj[] }).tiles, wholeReads: paths.filter((path) => /^\/v1\/dev\/tasks\/[0-9a-f-]{36}$/u.test(path)).length, lists: paths.filter((path) => path === "/v1/dev/tasks").length };
}

describe("the Live wall reads the list once and no task one by one", () => {
  it("26 open sessions: 26 tiles, one list read, no whole-task read", async () => {
    const result = await wall(Array.from({ length: 26 }, (_, i) => row(i + 1)), 26);
    expect(result.status).toBe(200);
    expect(result.tiles).toHaveLength(26);
    expect(result.lists).toBe(1);
    expect(result.wholeReads).toBe(0);
  });

  it("an open session the list's one page does not hold (an older one) is read on its own, so it is never silently missing, and only a few are", async () => {
    const result = await wall([row(1)], 3);
    expect(result.tiles.map((tile) => tile["title"]).sort()).toEqual(["Task 1", "Task 2", "Task 3"]);
    expect(result.wholeReads).toBe(2);
    const many = await wall([row(1)], 40);
    expect(many.wholeReads).toBe(20);
    expect(many.tiles).toHaveLength(21);
  });

  it("a Code that does not serve the list still gets the wall, read task by task as before", async () => {
    const result = await wall(undefined, 2);
    expect(result.tiles).toHaveLength(2);
    expect(result.wholeReads).toBe(2);
  });

  it("a row that says its task waits in line but not its place is read whole, so the tile carries its place (the full-line list orders and cancels by it)", async () => {
    const waiting = (n: number): Obj => ({ ...row(n), status: "STARTING", statusView: { state: "queued", reason: "starts when one of your tasks finishes" } });
    const result = await wall([waiting(1), waiting(2), row(3)], 3, (n) => (n === 3 ? row(n) : { ...waiting(n), queue: { position: n, aheadOf: [] } }));
    const places = result.tiles.filter((tile) => tile["queuePosition"] !== undefined).map((tile) => tile["queuePosition"]).sort();
    expect(places).toEqual([1, 2]);
    expect(result.wholeReads).toBe(2);
  });
});
