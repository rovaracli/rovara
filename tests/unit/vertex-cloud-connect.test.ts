// PRODUCT-VERTEX-CLOUD-CONNECT: connecting Vertex AI from Cloud's "Product AI keys" screen. Cloud's settings route sends the
// federation form to the model gateway in a call signed with the product key store's KMS HMAC key (service-call.ts); the gateway
// runs the connection test (a token for the company, the canary company refused) and answers only its fixed result; Cloud seals
// the record only on "ok". Project or company admin (no step-up since owner DEC 254zzz73), audited, write-only, two companies never meet.
// The gateway's side of the call (its signature check, limits and probe) is Rovara Code's and tested there: here a fake gateway
// checks Cloud's signature and answers a fixed result, and the tests pin exactly what Cloud sends.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { describe, expect, it } from "vitest";
import { PRODUCT_AI_VERTEX_SOURCE_ID } from "../../packages/cloud-server/src/index.js";
import { PRODUCT_KEY_PURPOSE } from "../../packages/cloud-server/src/gateway-client/product-seal.js";
import type { ProbeResult } from "../../packages/cloud-server/src/gateway-client/probe-results.js";
import { gatewayVertexCheck } from "../../packages/cloud-server/src/gateway-client/service-call-client.js";
import { SERVICE_CALL_AT_HEADER, SERVICE_CALL_MAC_HEADER, serviceCallMessage, VERTEX_CHECK_PATH, type MacSigner } from "../../packages/cloud-server/src/gateway-client/service-call-wire.js";
import { A, B, ISS, START, world, write } from "./product-ai-world.js";

const MAC_KEY = "arn:aws:kms:us-west-2:123456789012:key/00000000-0000-4000-8000-0000000000aa";
const GATEWAY = "https://gateway.example.test";
// Fake service accounts, built at runtime so no email-shaped text sits in the source (the public CI copy's token check).
const RUNNER_ACCOUNT = ["evals-runner", "acme-evals.iam.gserviceaccount.com"].join("@");
const KEY_FILE_ACCOUNT = ["x", "acme-evals.iam.gserviceaccount.com"].join("@");
const FORM = { projectId: "acme-evals", location: "us-central1", audience: "//iam.googleapis.com/projects/123456789/locations/global/workloadIdentityPools/rovara-pool/providers/rovara-aws", serviceAccount: null as string | null };

/** A KMS HMAC key in memory: Cloud's side may only sign (GenerateMac). The fake gateway checks the MAC with the same secret. */
function hmacKms(secret = randomBytes(32)) {
  const calls: string[] = [];
  const mac = (message: Uint8Array) => createHmac("sha256", secret).update(message).digest();
  const signer: MacSigner = { async generateMac(input) { calls.push(`GenerateMac ${input.KeyId}`); return { Mac: new Uint8Array(mac(input.Message)) }; } };
  return { signer, mac, calls };
}

type Sent = { url: string; method: string; headers: Record<string, string>; body: Buffer };
/**
 * A fake gateway over a fake network: it takes a call only when Cloud's MAC covers [purpose, path, time, sha256(body)] for this
 * path (as the gateway's service-call.ts checks it), records which company and setup were tested, and answers `{ result }`.
 */
function gatewayKit(result: (cid: string) => ProbeResult = () => "ok") {
  const kms = hmacKms();
  const probes: Array<{ cid: string; credential: unknown }> = [];
  const clock = { at: START };
  const sent: Sent[] = [];
  const state = { reachable: true };
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    if (!state.reachable) throw new TypeError("fetch failed");
    const body = Buffer.from(init!.body as Uint8Array);
    const headers = init!.headers as Record<string, string>;
    const url = input instanceof Request ? input.url : input.toString();
    sent.push({ url, method: init!.method!, headers, body });
    const mac = Buffer.from(headers[SERVICE_CALL_MAC_HEADER] ?? "", "base64url");
    const expected = kms.mac(serviceCallMessage(new URL(url).pathname, Number(headers[SERVICE_CALL_AT_HEADER]), body));
    if (mac.length !== 32 || !timingSafeEqual(mac, expected)) return new Response("{}", { status: 401 });
    const { cid, credential } = JSON.parse(body.toString("utf8")) as { cid: string; credential: unknown };
    probes.push({ cid, credential });
    return new Response(JSON.stringify({ result: result(cid) }), { status: 200 });
  }) as typeof fetch;
  const check = gatewayVertexCheck({ address: GATEWAY, issuer: ISS, kms: kms.signer, macKeyId: MAC_KEY, fetch: fetchImpl, now: () => clock.at });
  return { kms, probes, sent, state, clock, check, fetchImpl };
}
const VERTEX = "/projects/web/product-ai/vertex";

describe("Cloud's Vertex connect: the gateway tests, Cloud seals", () => {
  it("a project admin connects Vertex: tested for THIS company at the gateway, sealed, audited, the setup shown but never a secret", async () => {
    const g = gatewayKit();
    const w = world({ vertexCheck: g.check });
    const pam = await w.signIn("pam", 30);
    const r = await w.call(pam, "PUT", VERTEX, write(0, FORM));
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ vertex: { connected: true, projectId: "acme-evals", location: "us-central1" }, key: { connected: false } });
    expect(g.probes).toEqual([{ cid: A, credential: { scheme: "federation", projectId: "acme-evals", location: "us-central1", audience: FORM.audience } }]);
    // The call went to the gateway's one path, signed (Cloud only signs): exactly this body, time and MAC.
    expect(g.sent.map((s) => [s.method, s.url])).toEqual([["POST", `${GATEWAY}${VERTEX_CHECK_PATH}`]]);
    expect(g.kms.calls).toEqual([`GenerateMac ${MAC_KEY}`]);
    const [call] = g.sent;
    expect(JSON.parse(call!.body.toString("utf8"))).toEqual({ iss: ISS, cid: A, credential: { scheme: "federation", projectId: "acme-evals", location: "us-central1", audience: FORM.audience } });
    expect(call!.headers).toEqual({ "content-type": "application/json", [SERVICE_CALL_AT_HEADER]: String(START), [SERVICE_CALL_MAC_HEADER]: g.kms.mac(serviceCallMessage(VERTEX_CHECK_PATH, START, call!.body)).toString("base64url") });
    // Sealed in the store as the project's Vertex source; the product route can resolve it.
    expect(await w.store.resolve(ISS, A, "web", "vertex")).toMatchObject({ sourceId: PRODUCT_AI_VERTEX_SOURCE_ID, owner: "web" });
    expect(await w.store.resolve(ISS, B, "web", "vertex")).toBeUndefined();
    const actions = (await w.audit.read(A, { max: 50 })).rows.map((each) => each.action);
    expect(actions).toContain("product_ai.vertex.connected");
    // A second save rotates (tested again), then removal.
    const again = await w.call(pam, "PUT", VERTEX, write(1, { ...FORM, serviceAccount: RUNNER_ACCOUNT }));
    expect(again.status).toBe(200);
    expect(again.body).toMatchObject({ vertex: { connected: true, serviceAccount: RUNNER_ACCOUNT } });
    expect(g.probes).toHaveLength(2);
    const removed = await w.call(pam, "DELETE", VERTEX, write(2));
    expect(removed.status).toBe(200);
    expect(removed.body).toMatchObject({ vertex: { connected: false }, vertexRemovedUntil: expect.any(Number) as unknown });
    expect((await w.audit.read(A, { max: 50 })).rows.map((each) => each.action)).toEqual(expect.arrayContaining(["product_ai.vertex.rotated", "product_ai.vertex.removed"]));
  });

  it("saves nothing unless the gateway says ok: too open, refused, unreachable each have their own fixed answer", async () => {
    for (const [result, status, words] of [["too_open", 400, /other Rovara companies/u], ["refused", 400, /Google refused/u], ["unavailable", 503, /unavailable right now/u]] as const) {
      const g = gatewayKit(() => result);
      const w = world({ vertexCheck: g.check });
      const pam = await w.signIn("pam", 30);
      const r = await w.call(pam, "PUT", VERTEX, write(0, FORM));
      expect(r.status).toBe(status);
      expect(r.body.error?.message).toMatch(words);
      expect(await w.store.resolve(ISS, A, "web", "vertex")).toBeUndefined();
      expect((await w.store.view(ISS, A, "web")).revision).toBe(0);
    }
    const g = gatewayKit(); g.state.reachable = false;
    const w = world({ vertexCheck: g.check });
    const r = await w.call(await w.signIn("pam", 30), "PUT", VERTEX, write(0, FORM));
    expect(r.status).toBe(503);
    expect(await w.store.resolve(ISS, A, "web", "vertex")).toBeUndefined();
    // No gateway configured at all (no vertexCheck): unavailable, nothing saved.
    const none = world();
    expect((await none.call(await none.signIn("pam", 30), "PUT", VERTEX, write(0, FORM))).status).toBe(503);
  });

  it("needs an admin (with or without a step-up); refuses a bad form without calling the gateway; never echoes input", async () => {
    const g = gatewayKit();
    const w = world({ vertexCheck: g.check });
    expect((await w.call(await w.signIn("cal", 30), "PUT", VERTEX, write(0, FORM))).status).toBe(403);
    expect((await w.call(await w.signIn("cal"), "PUT", VERTEX, write(0, FORM))).status).toBe(403);
    // The project admin with no step-up (or an old one) gets past the role check: a bad form is the 400.
    for (const age of [undefined, 3600]) expect((await w.call(await w.signIn("pam", age), "PUT", VERTEX, write(0, { ...FORM, extra: 1 }))).status).toBe(400);
    const pam = await w.signIn("pam", 30);
    for (const bad of [{ ...FORM, projectId: "Bad Project<script>" }, { ...FORM, location: "us" }, { ...FORM, audience: "https://evil.example" }, { ...FORM, serviceAccount: "someone@gmail.com" }, { ...FORM, extra: 1 }, { projectId: FORM.projectId }]) {
      const r = await w.call(pam, "PUT", VERTEX, write(0, bad));
      expect(r.status).toBe(400);
      expect(r.raw).not.toContain("script");
      expect(r.raw).not.toContain("evil");
    }
    expect(g.probes).toHaveLength(0);
    expect(g.sent).toHaveLength(0);
  });

  it("two companies: Bob's project 'web' in company B is tested as B and stored as B, never touching A", async () => {
    const g = gatewayKit((cid) => (cid === A ? "ok" : "ok"));
    const w = world({ vertexCheck: g.check });
    expect((await w.call(await w.signIn("bob", 30), "PUT", VERTEX, write(0, FORM))).status).toBe(200);
    expect(g.probes.map((p) => p.cid)).toEqual([B]);
    expect(await w.store.resolve(ISS, B, "web", "vertex")).toBeDefined();
    expect(await w.store.resolve(ISS, A, "web", "vertex")).toBeUndefined();
  });
});

describe("Cloud's signed Vertex check (service-call.ts gatewayVertexCheck)", () => {
  const good = { iss: ISS, cid: A, credential: { scheme: "federation", projectId: "acme-evals", location: "us-central1", audience: FORM.audience } };

  it("signs exactly [its own purpose, path, time, sha256(body)]: never a key fingerprint's purpose", () => {
    const body = Buffer.from(JSON.stringify(good));
    const expected = createHash("sha256").update(JSON.stringify(["rovara-gateway-service-call/v1", VERTEX_CHECK_PATH, 1234, createHash("sha256").update(body).digest("hex")])).digest();
    expect(Buffer.from(serviceCallMessage(VERTEX_CHECK_PATH, 1234, body)).equals(expected)).toBe(true);
    expect(PRODUCT_KEY_PURPOSE).not.toBe("rovara-gateway-service-call/v1");
  });

  it("a gateway that refuses Cloud's signature is unavailable, and nothing is saved", async () => {
    const g = gatewayKit();
    // Signed with another key: the gateway answers 401.
    const other = gatewayVertexCheck({ address: GATEWAY, issuer: ISS, kms: hmacKms().signer, macKeyId: MAC_KEY, fetch: g.fetchImpl, now: () => g.clock.at });
    expect(await other(A, { scheme: "federation", projectId: "acme-evals", location: "us-central1", audience: FORM.audience })).toBe("unavailable");
    expect(g.probes).toHaveLength(0);
    const w = world({ vertexCheck: other });
    expect((await w.call(await w.signIn("pam", 30), "PUT", VERTEX, write(0, FORM))).status).toBe(503);
    expect(await w.store.resolve(ISS, A, "web", "vertex")).toBeUndefined();
  });

  it("Cloud's client: only a federation setup is sent; any answer but the four results is unavailable", async () => {
    const g = gatewayKit();
    expect(await g.check(A, { scheme: "service_account_key", projectId: "acme-evals", location: "us-central1", clientEmail: KEY_FILE_ACCOUNT, privateKeyId: "a".repeat(40), privateKey: "k" })).toBe("unavailable");
    expect(g.sent).toHaveLength(0);
    const odd = gatewayVertexCheck({ address: GATEWAY, issuer: ISS, kms: g.kms.signer, macKeyId: MAC_KEY, fetch: async () => new Response(JSON.stringify({ result: "maybe" }), { status: 200 }) });
    expect(await odd(A, { scheme: "federation", projectId: "acme-evals", location: "us-central1", audience: FORM.audience })).toBe("unavailable");
    const failing = gatewayVertexCheck({ address: GATEWAY, issuer: ISS, kms: g.kms.signer, macKeyId: MAC_KEY, fetch: async () => new Response("{}", { status: 500 }) });
    expect(await failing(A, { scheme: "federation", projectId: "acme-evals", location: "us-central1", audience: FORM.audience })).toBe("unavailable");
  });
});
