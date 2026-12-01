// AI-STORES V3-5 round 3 (S3): a saved key is tested with its provider first. "Rovara couldn't reach the provider" (a network problem from Rovara's Lambda) and "the provider
// rejected the key" are different things and are said differently, on the project's page and on Coding AI, so beta shows which. Nothing is saved either way, and no key appears.
import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { keyCheckUnavailableWords, keyRefusedWords, observedKeyCheck, runNoted } from "../../packages/cloud-server/src/key-check-note.js";
import { A, world, write } from "./product-ai-world.js";

const anthropicKey = () => `sk-ant-${randomBytes(24).toString("base64url")}`;
const reply = (status: number) => vi.fn(async () => new Response("{}", { status })) as unknown as typeof fetch;
const down = vi.fn(async () => { throw new TypeError("fetch failed: ENOTFOUND api.anthropic.com"); }) as unknown as typeof fetch;
const PROJECT = "/projects/web/product-ai/key", CODING = "/org/learning-ai/key";

describe("what the key test noted", () => {
  it("notes no connection, an HTTP status, and the provider, only inside the save that asked", async () => {
    const network = await runNoted(async () => observedKeyCheck({ fetch: down })("anthropic", anthropicKey()));
    expect(network).toMatchObject({ value: "unavailable", note: { provider: "anthropic", kind: "network" } });
    const limited = await runNoted(async () => observedKeyCheck({ fetch: reply(429) })("openai", "sk-proj-0123456789abcdef"));
    expect(limited).toMatchObject({ value: "unavailable", note: { provider: "openai", kind: "status", status: 429 } });
    const rejected = await runNoted(async () => observedKeyCheck({ fetch: reply(401) })("openrouter", "sk-or-v1-0123456789abcdef"));
    expect(rejected).toMatchObject({ value: "refused", note: { kind: "status", status: 401 } });
    // Outside a save nothing is noted and nothing breaks.
    expect(await observedKeyCheck({ fetch: reply(200) })("gemini", ["AI", "za"].join("") + "x".repeat(35))).toBe("ok");
  });

  it("says each in fixed words that name the provider and never repeat an answer", () => {
    expect(keyCheckUnavailableWords({ provider: "anthropic", kind: "network" })).toEqual({ reason: "provider_unreachable", message: "Rovara couldn't reach Anthropic to test this key, so nothing was saved. This is a connection problem from Rovara to Anthropic, not a problem with your key. Try again in a moment." });
    expect(keyCheckUnavailableWords({ provider: "gemini", kind: "status", status: 503 })).toEqual({ reason: "provider_error", message: "Google AI Studio answered the key test with an error (HTTP 503), so nothing was saved. Try again in a moment." });
    expect(keyCheckUnavailableWords({})).toBeUndefined();
    expect(keyCheckUnavailableWords({ provider: "vertex", kind: "network" })).toBeUndefined();
  });
});

describe("a refused key says whose refusal and how", () => {
  it("names the provider and the status, in fixed words", () => {
    expect(keyRefusedWords({ provider: "openrouter", kind: "status", status: 401 })).toEqual({ reason: "key_refused", message: "OpenRouter refused this key (HTTP 401), so nothing was saved. Check that you copied the whole key, and that it has not been revoked or expired, then try again." });
    expect(keyRefusedWords({ provider: "gemini", kind: "status", status: 403 })?.message).toContain("Google AI Studio refused this key (HTTP 403)");
    expect(keyRefusedWords({})).toBeUndefined();
    expect(keyRefusedWords({ provider: "openrouter", kind: "network" })).toBeUndefined();
  });
});

describe.each([["a project's key", PROJECT, "pam", { provider: "anthropic" }], ["a Coding AI key", CODING, "ada", { provider: "anthropic" }]] as const)("saving %s", (_name, path, who, body) => {
  it("unreachable provider: a 503 that says Rovara could not reach it, with the reason, nothing saved, the key nowhere", async () => {
    const w = world({ keyCheck: observedKeyCheck({ fetch: down }) });
    const key = anthropicKey(), person = await w.signIn(who);
    const put = await w.call(person, "PUT", path, write(0, { ...body, key }));
    expect(put.status, put.raw).toBe(503);
    expect(put.body.error).toMatchObject({ code: "RUNTIME_UNAVAILABLE", reason: "provider_unreachable" });
    expect(put.body.error?.message).toBe("Rovara couldn't reach Anthropic to test this key, so nothing was saved. This is a connection problem from Rovara to Anthropic, not a problem with your key. Try again in a moment.");
    for (const text of [put.raw, ...w.logs, JSON.stringify(await w.audit.read(A, { max: 50 }))]) { expect(text).not.toContain(key); expect(text).not.toContain("ENOTFOUND"); }
    expect((await w.call(person, "GET", path === PROJECT ? "/projects/web/product-ai" : "/org/learning-ai")).body).toMatchObject({ revision: 0 });
  });

  it("provider error: a 503 that names the HTTP status; a rejected key is the 400 that names the provider and its HTTP status", async () => {
    const limited = world({ keyCheck: observedKeyCheck({ fetch: reply(429) }) });
    const put = await limited.call(await limited.signIn(who), "PUT", path, write(0, { ...body, key: anthropicKey() }));
    expect(put.status).toBe(503);
    expect(put.body.error).toMatchObject({ reason: "provider_error", message: "Anthropic answered the key test with an error (HTTP 429), so nothing was saved. Try again in a moment." });
    const rejecting = world({ keyCheck: observedKeyCheck({ fetch: reply(401) }) });
    const refused = await rejecting.call(await rejecting.signIn(who), "PUT", path, write(0, { ...body, key: anthropicKey() }));
    expect(refused.status).toBe(400);
    expect(refused.body.error).toMatchObject({ code: "CONFIG_INVALID", reason: "key_refused", message: "Anthropic refused this key (HTTP 401), so nothing was saved. Check that you copied the whole key, and that it has not been revoked or expired, then try again." });
  });

  it("a test that says 'unavailable' with nothing noted keeps the old generic words", async () => {
    const w = world({ keyCheck: async () => "unavailable" });
    const put = await w.call(await w.signIn(who), "PUT", path, write(0, { ...body, key: anthropicKey() }));
    expect(put.status).toBe(503);
    expect(put.body.error).not.toHaveProperty("reason");
  });
});
