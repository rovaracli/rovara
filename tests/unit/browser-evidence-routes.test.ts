// TE-H1: a project's browser-evidence recipe through Cloud's handler. Cloud forwards GET, PUT and DELETE of /v1/app/projects/{p}/browser-evidence to Code's own route as the signed-in person. Only a company owner or
// admin may (Cloud refuses others before asking, Code decides again); the body is rebuilt from its known members; Code's own sentences reach the page; nothing of the browser's query reaches Code.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CodeClient, LocalSessionStore, LocalWorkSessionStore, type CloudRequest } from "../../packages/cloud-server/src/index.js";
import { BROWSER_EVIDENCE_ANSWERS, deleteBody, recipeBody, saveBody, viewOf } from "../../packages/cloud-server/src/browser-evidence-routes.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { PRIYA, SAM, startFakeCode, type FakeCode, type Person } from "../support/fake-code.js";

interface Answer { status: number; body: Record<string, unknown> }
let fake: FakeCode;
let signInAs: (person: Person) => Promise<(method: string, target: string, body?: unknown) => Promise<Answer>>;
const codeCalls = () => fake.log.filter((entry) => entry.path.endsWith("/browser-evidence"));
const recipe = { startCommand: "npm run dev", port: 3000, readyPath: "/", repository: "web", routes: [{ path: "/pricing", files: ["src/pricing/**"] }] };
const request = (n: number) => `request-${String(n).padStart(4, "0")}`;

beforeAll(async () => {
  fake = await startFakeCode();
  const client = new CodeClient({ baseUrl: fake.url, clientId: "rovara-cloud", clientSecret: "fake-secret", redirectUri: "http://127.0.0.1:8787/callback", scopes: "projects:members projects:create" });
  const handler = createCloudHandler({ client, store: new LocalSessionStore(), work: new LocalWorkSessionStore(), origin: "http://127.0.0.1:8787", org: { orgId: "acme", name: "Acme", plan: "test" }, callbackPath: "/callback", secureCookies: false, log: () => undefined });
  const send = async (method: string, target: string, cookie?: string, body?: unknown) => {
    const url = new URL(target, "http://127.0.0.1:8787");
    const headers: Record<string, string> = cookie === undefined ? {} : { cookie };
    const out: CloudRequest = { method, path: url.pathname, query: url.searchParams, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) };
    const answer = await handler(out);
    return { status: answer!.status, headers: answer!.headers, body: answer!.body === "" ? undefined : JSON.parse(answer!.body) as unknown };
  };
  signInAs = async (person) => {
    fake.setPerson(person);
    const start = await send("GET", "/v1/auth/browser/authorize?return_to=/app");
    const toCode = await fetch(start.headers["location"]!, { redirect: "manual" });
    const back = new URL(toCode.headers.get("location")!);
    const finished = await send("GET", `${back.pathname}${back.search}`);
    const cookie = finished.headers["set-cookie"]!.split(";")[0]!;
    const csrf = (await send("GET", "/v1/web/me", cookie)).body as { csrf?: string } | undefined;
    return async (method, target, body) => {
      const sent = await sendWithCsrf(method, `/v1/web${target}`, cookie, csrf?.csrf, body);
      return { status: sent.status, body: sent.body as Record<string, unknown> };
    };
  };
  async function sendWithCsrf(method: string, target: string, cookie: string, token: string | undefined, body: unknown) {
    const url = new URL(target, "http://127.0.0.1:8787");
    const answer = await handler({ method, path: url.pathname, query: url.searchParams, headers: { cookie, ...(token === undefined ? {} : { "x-rovara-csrf": token }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    return { status: answer!.status, body: answer!.body === "" ? undefined : JSON.parse(answer!.body) as unknown };
  }
});
afterAll(async () => { await fake.close(); });

describe("browser evidence recipe through Cloud", () => {
  it("reads none, saves, reads back and takes it away, as the person, with a version each time", async () => {
    const priya = await signInAs(PRIYA);
    expect(await priya("GET", "/projects/web/browser-evidence")).toEqual({ status: 200, body: { version: 0 } });
    const saved = await priya("PUT", "/projects/web/browser-evidence", { requestId: request(1), expectedVersion: 0, recipe });
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({ version: 1, recipe });
    expect((await priya("GET", "/projects/web/browser-evidence")).body).toMatchObject({ version: 1, recipe });
    const removed = await priya("DELETE", "/projects/web/browser-evidence", { requestId: request(2), expectedVersion: 1 });
    expect(removed).toEqual({ status: 200, body: { version: 0 } });
  });

  it("sends Code the one path with none of the browser's query, and a body of known members only", async () => {
    const priya = await signInAs(PRIYA);
    const before = codeCalls().length;
    expect((await priya("GET", "/projects/web/browser-evidence?company=org_x")).status).toBe(400);
    expect(codeCalls().length).toBe(before);
    expect((await priya("PUT", "/projects/web/browser-evidence", { requestId: request(3), expectedVersion: 0, recipe: { ...recipe, extra: 1 } })).status).toBe(400);
    expect((await priya("PUT", "/projects/web/browser-evidence", { requestId: request(3), expectedVersion: 0, recipe, company: "org_x" })).status).toBe(400);
    expect(codeCalls().length).toBe(before);
    await priya("DELETE", "/projects/web/browser-evidence", { requestId: request(4), expectedVersion: 1 });
  });

  it("refuses a person who is not a company owner or admin in plain words, without asking Code", async () => {
    const sam = await signInAs(SAM);
    const before = codeCalls().length;
    for (const [method, body] of [["GET", undefined], ["PUT", { requestId: request(5), expectedVersion: 0, recipe }], ["DELETE", { requestId: request(6), expectedVersion: 1 }]] as const) {
      expect(await sam(method, "/projects/web/browser-evidence", body)).toEqual({ status: 403, body: BROWSER_EVIDENCE_ANSWERS.notAllowed.body });
    }
    expect(codeCalls().length).toBe(before);
  });

  it("shows Code's own sentence for a recipe it refuses and for a stale version", async () => {
    const priya = await signInAs(PRIYA);
    const bad = await priya("PUT", "/projects/web/browser-evidence", { requestId: request(7), expectedVersion: 0, recipe: { ...recipe, startCommand: "BAD" } });
    expect(bad.status).toBe(400);
    expect((bad.body["error"] as { message: string }).message).toMatch(/^That recipe is not valid/u);
    const stale = await priya("PUT", "/projects/web/browser-evidence", { requestId: request(8), expectedVersion: 4, recipe });
    expect(stale).toEqual({ status: 409, body: { error: { code: "CHANGE_STALE", message: "The recipe changed while you were looking. Read it again, then save." } } });
  });

  it("refuses a project name Code never takes, without asking Code", async () => {
    const priya = await signInAs(PRIYA);
    const before = codeCalls().length;
    expect((await priya("GET", "/projects/Bad%20Name/browser-evidence")).status).toBe(404);
    expect(codeCalls().length).toBe(before);
  });
});

describe("the parts", () => {
  it("keeps a recipe to its known members and refuses anything else", () => {
    expect(recipeBody(recipe)).toEqual(recipe);
    expect(recipeBody({ ...recipe, mask: [".secret"] })).toBeDefined();
    expect(recipeBody({ ...recipe, extra: 1 })).toBeUndefined();
    expect(recipeBody({ ...recipe, port: "3000" })).toBeUndefined();
    expect(recipeBody({ ...recipe, routes: "x" })).toBeUndefined();
    expect(recipeBody({ ...recipe, routes: Array.from({ length: 5000 }, () => ({ path: "/a", files: ["a/**/*.tsx"] })) })).toBeUndefined();
  });
  it("checks the request ids and versions of a save and a removal", () => {
    expect(saveBody({ requestId: "short", expectedVersion: 0, recipe })).toBeUndefined();
    expect(saveBody({ requestId: request(9), expectedVersion: -1, recipe })).toBeUndefined();
    expect(deleteBody({ requestId: request(9), expectedVersion: 0 })).toBeUndefined();
    expect(deleteBody({ requestId: request(9), expectedVersion: 2 })).toEqual({ requestId: request(9), expectedVersion: 2 });
  });
  it("reads Code's view: version 0 has no recipe and a saved version has one", () => {
    expect(viewOf({ version: 0 })).toEqual({ version: 0 });
    expect(viewOf({ version: 2, recipe, updatedAt: "2026-12-10T12:00:00.000Z", more: 1 })).toEqual({ version: 2, recipe, updatedAt: "2026-12-10T12:00:00.000Z" });
    expect(viewOf({ version: 0, recipe })).toBeUndefined();
    expect(viewOf({ version: 1 })).toBeUndefined();
    expect(viewOf({ version: "1" })).toBeUndefined();
  });
});
