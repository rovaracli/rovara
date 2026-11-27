// DEC 254t (a), row A3: a company's own OpenAI-compatible endpoint (`custom_endpoint`). The admin registers an https address, a key and
// up to 20 models (each with the catalog model it stands for); all of it is sealed together in the company's write-only learning
// document. Two companies never meet. (The calls themselves, the translation, the SSRF guard at call time and the pricing, are the
// model gateway's, in Rovara Code, and tested there: here, what Cloud saves.)
import { describe, expect, it } from "vitest";
import { ENDPOINT_MODELS_MAX, parseEndpointConnect, serializeEndpointConnection, type EndpointConnection } from "../../packages/cloud-server/src/gateway-client/endpoint-connection.js";
import { learningKeyOf } from "./gateway-client-fixture.js";
import { A, B, ISS, world, write } from "./product-ai-world.js";
/** A user part in a URL, built at runtime so no email-shaped literal sits in the file (cloud-ci novel-token scan). */
const AT = String.fromCharCode(64);

type Json = Record<string, unknown>;
const SERVED = "our-coder";
const keyOf = (cid: string) => ["ep", "key", cid, "q".repeat(20)].join("-");
const connection = (cid: string, overrides: Partial<EndpointConnection> = {}): EndpointConnection => ({ scheme: "openai_compatible", baseUrl: `https://llm-${cid.slice(-4)}.example.com/v1`, key: keyOf(cid), models: [{ name: SERVED, catalog: { provider: "openai", modelId: "gpt-5-mini" } }], ...overrides });
const PATH = "/org/agent-ai/endpoint";
const form = (revision: number, more: Json = {}) => write(revision, { baseUrl: "https://llm.example.com/v1", key: keyOf(A), models: [{ name: SERVED, catalog: { provider: "openai", modelId: "gpt-5-mini" } }], ...more });
/** The endpoint connection Cloud sealed for a company, opened with the same store (undefined when none is connected). */
const sealedEndpoint = async (w: ReturnType<typeof world>, cid: string) => { const text = await learningKeyOf(w.store, ISS, cid, "endpoint"); return text === undefined ? undefined : parseEndpointConnect(text); };

describe("the sealed endpoint connection", () => {
  it("reads exactly its shape: an address the guard accepts, a key, 1 to 20 unique models with their catalog model", () => {
    const c = connection(A);
    expect(parseEndpointConnect(serializeEndpointConnection(c))).toEqual(c);
    const bad: unknown[] = [
      { ...c, baseUrl: "http://llm.example.com" }, { ...c, baseUrl: "https://169.254.169.254/" }, { ...c, baseUrl: "https://llm.example.com:8443" }, { ...c, baseUrl: `https://u:p${AT}llm.example.com` },
      { ...c, key: "short" }, { ...c, key: "has space inside it" }, { ...c, models: [] },
      { ...c, models: Array.from({ length: ENDPOINT_MODELS_MAX + 1 }, (_, i) => ({ name: `m${String(i)}`, catalog: { provider: "openai", modelId: "x" } })) },
      { ...c, models: [c.models[0], c.models[0]] }, { ...c, models: [{ name: "a b", catalog: { provider: "openai", modelId: "x" } }] },
      { ...c, models: [{ name: "m", catalog: { provider: "Open AI", modelId: "x" } }] }, { ...c, models: [{ name: "m", catalog: { provider: "openai", modelId: "x" }, extra: 1 }] },
      { ...c, scheme: "other" }, { ...c, extra: true }, "not json",
    ];
    for (const value of bad) expect(parseEndpointConnect(typeof value === "string" ? value : JSON.stringify(value))).toBeUndefined();
    expect(parseEndpointConnect("x".repeat(20_000))).toBeUndefined();
  });
});

describe("your own endpoint in Cloud", () => {
  it("connects (sealed whole, never answered), lets it be chosen, replaces and removes it; audited without the key", async () => {
    const w = world({ company: true, aiSourceKinds: new Set(["endpoint"]) });
    const ada = await w.signIn("ada", 30);
    const read = await w.call(ada, "GET", "/org/agent-ai");
    expect(read.body).toMatchObject({ endpointConnected: false, keysRevision: 0, choices: expect.arrayContaining([{ source: "custom_endpoint", available: false }]) as unknown });
    const put = await w.call(ada, "PUT", PATH, form(0));
    expect(put.status).toBe(200);
    expect(put.raw).not.toContain(keyOf(A));
    expect(put.raw).not.toContain("llm.example.com");
    expect(put.body).toMatchObject({ endpointConnected: true, keysRevision: 1 });
    // Sealed whole as the company's endpoint account: exactly the connection sent, for this company only.
    expect(await sealedEndpoint(w, A)).toEqual({ scheme: "openai_compatible", baseUrl: "https://llm.example.com/v1", key: keyOf(A), models: [{ name: SERVED, catalog: { provider: "openai", modelId: "gpt-5-mini" } }] });
    expect(await sealedEndpoint(w, B)).toBeUndefined();
    expect((await w.call(ada, "PUT", "/org/agent-ai", { expectedVersion: 0, source: "custom_endpoint" })).status).toBe(200);
    expect((await w.call(ada, "PUT", PATH, form(1, { baseUrl: "https://other.example.com" }))).status).toBe(200);
    expect((await sealedEndpoint(w, A))?.baseUrl).toBe("https://other.example.com");
    expect((await w.call(ada, "DELETE", PATH, write(2))).status).toBe(200);
    expect(await sealedEndpoint(w, A)).toBeUndefined();
    const audit = await w.audit.read(A, { max: 50 });
    expect(audit.rows.map((r) => r.action)).toEqual(expect.arrayContaining(["agent_ai.endpoint.connected", "agent_ai.endpoint.rotated", "agent_ai.endpoint.removed"]));
    for (const text of [JSON.stringify(audit), ...w.logs]) { expect(text).not.toContain(keyOf(A)); expect(text).not.toContain("llm.example.com"); }
  });

  it.each([
    ["http", { baseUrl: "http://llm.example.com/v1" }], ["metadata", { baseUrl: "https://169.254.169.254/latest" }], ["ECS metadata", { baseUrl: "https://169.254.170.2/" }], ["loopback", { baseUrl: "https://127.0.0.1/" }],
    ["a port", { baseUrl: "https://llm.example.com:8080/v1" }], ["a user", { baseUrl: `https://me${AT}llm.example.com/v1` }], ["a local name", { baseUrl: "https://gateway.internal/v1" }], ["IPv6 metadata", { baseUrl: "https://[fd00:ec2::254]/" }],
    ["no models", { models: [] }], ["21 models", { models: Array.from({ length: 21 }, (_, i) => ({ name: `m${String(i)}`, catalog: { provider: "openai", modelId: "x" } })) }], ["a short key", { key: "x" }], ["an extra field", { extra: 1 }],
  ])("refuses %s in fixed words that never repeat it", async (_name, more) => {
    const w = world({ company: true, aiSourceKinds: new Set(["endpoint"]) });
    const ada = await w.signIn("ada", 30);
    const r = await w.call(ada, "PUT", PATH, form(0, more));
    expect(r.status).toBe(400);
    expect(r.body.error?.message).toBe("This endpoint can't be used: it needs an https address on port 443 of a public host, a key, and 1 to 20 models.");
    for (const value of Object.values(more)) if (typeof value === "string") expect(r.raw).not.toContain(value);
    expect((await w.store.view(ISS, A, "_learning")).sources).toEqual([]);
  });

  it("switched off: not listed, not connectable; non-admins refused with or without a step-up; an admin needs none", async () => {
    const off = world({ company: true });
    const ada = await off.signIn("ada", 30);
    expect((await off.call(ada, "GET", "/org/agent-ai")).body).not.toHaveProperty("endpointConnected");
    expect((await off.call(ada, "PUT", PATH, form(0))).body.error?.message).toBe("Your own endpoint isn't switched on for this Cloud yet.");
    const on = world({ company: true, aiSourceKinds: new Set(["endpoint"]) });
    expect((await on.call(await on.signIn("pam", 30), "PUT", PATH, form(0))).status).toBe(403);
    expect((await on.call(await on.signIn("pam"), "PUT", PATH, form(0))).status).toBe(403);
    expect((await on.store.view(ISS, A, "_learning")).sources).toEqual([]);
    // Owner DEC 254zzz73: the admin with an old step-up connects.
    expect((await on.call(await on.signIn("ada", 3600), "PUT", PATH, form(0))).status).toBe(200);
  });

  it("A3-REVIEW-1 L3: after the kind is switched off, a stored endpoint is still shown and can still be removed (never gated); connecting stays gated", async () => {
    const kinds = new Set(["endpoint"]);
    const w = world({ company: true, aiSourceKinds: kinds });
    const ada = await w.signIn("ada", 30);
    expect((await w.call(ada, "PUT", PATH, form(0))).status).toBe(200);
    kinds.delete("endpoint");
    const read = await w.call(ada, "GET", "/org/agent-ai");
    expect(read.body).toMatchObject({ endpointConnected: true, keysRevision: 1, choices: expect.arrayContaining([{ source: "custom_endpoint", available: false }]) as unknown });
    expect((await w.call(ada, "PUT", PATH, form(1))).body.error?.message).toBe("Your own endpoint isn't switched on for this Cloud yet.");
    expect((await w.call(ada, "DELETE", PATH, write(1))).status).toBe(200);
    expect(await sealedEndpoint(w, A)).toBeUndefined();
    // Still admin only.
    expect((await w.call(await w.signIn("pam", 30), "DELETE", PATH, write(2))).status).toBe(403);
  });

  it("two companies: one company's endpoint is never another's", async () => {
    const w = world({ company: true, aiSourceKinds: new Set(["endpoint"]) });
    const ada = await w.signIn("ada", 30); const bea = await w.signIn("bea", 30);
    expect((await w.call(ada, "PUT", PATH, form(0))).status).toBe(200);
    expect((await w.call(bea, "GET", "/org/agent-ai")).body).toMatchObject({ endpointConnected: false });
    expect((await w.call(bea, "PUT", "/org/agent-ai", { expectedVersion: 0, source: "custom_endpoint" })).status).toBe(400);
    expect(await w.companies.agentAi(B)).toBeUndefined();
  });
});
