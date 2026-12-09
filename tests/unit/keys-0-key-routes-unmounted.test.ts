// KEYS-0 (owner decision, 2026-11-29): Cloud mounts no API key route, so nobody can make, list or revoke a key from the website until the keys lane ships.
// Code is never asked: the request ends in Cloud with its standard answer for an address it does not serve (501 NOT_ON_CODE_YET, as for any unmounted route).
import { expect, it } from "vitest";
import { CodeClient, LocalCompanyStore, LocalSessionStore, LocalWorkSessionStore, type CodeSession } from "../../packages/cloud-server/src/index.js";
import { createCloudHandler } from "../support/browser-jar.js";
import { ROUTES } from "../../packages/cloud-server/src/routes.js";

const STK = "stk_aaaaaaaaaaaaaaaaaaaa";
const CALLS: Array<[string, string]> = [["GET", "/script-tokens"], ["POST", "/script-tokens"], ["POST", `/script-tokens/${STK}/revoke`]];
const access: CodeSession["access"] = { developerId: "a".repeat(64), displayName: "Ada", administrator: true, companyId: "org_aaaaaaaaaaaaaaaaaaaa", companyRole: "owner", projects: [], notices: [] };

it("no mounted route answers the three key addresses", () => {
 for (const [method, path] of CALLS) expect(ROUTES.find(route => route.method === method && route.path.test(path)), `${method} ${path}`).toBeUndefined();
});

it("a signed-in owner asking for the key addresses is refused as not served, and Code is never called for them", async () => {
 const asked: string[] = [];
 const client = new CodeClient({ baseUrl: "https://code.example.test", clientId: "test", clientSecret: "synthetic", redirectUri: "https://cloud.example.test/callback", scopes: "", fetch: (async (input: string | URL | Request) => {
  const path = new URL(input instanceof Request ? input.url : input).pathname;
  if (path === "/v1/dev/access") return new Response(JSON.stringify(access), { status: 200 });
  asked.push(path);
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
 }) });
 const store = new LocalSessionStore(undefined, { environment: {} });
 await store.create("cookie", { accessToken: "t", refreshToken: "r", csrf: "csrf", signedInAt: "2026-11-20T00:00:00.000Z", access });
 const handler = createCloudHandler({ client, store, work: new LocalWorkSessionStore(), company: { store: new LocalCompanyStore(), log: () => undefined }, origin: "https://cloud.example.test", callbackPath: "/callback", secureCookies: true, org: { orgId: "acme", name: "Acme", plan: "test" }, log: () => undefined });
 for (const [method, path] of CALLS) {
  const answer = await handler({ method, path: `/v1/web${path}`, query: new URLSearchParams(), headers: { cookie: "rovara_cloud_session=cookie", "x-rovara-csrf": "csrf" }, ...(method === "POST" ? { body: "{}" } : {}) });
  expect(answer?.status, `${method} ${path}`).toBe(501);
  expect(JSON.parse(answer!.body)).toMatchObject({ error: { code: "NOT_ON_CODE_YET" } });
 }
 expect(asked.filter(path => path.includes("script-tokens"))).toEqual([]);
});
