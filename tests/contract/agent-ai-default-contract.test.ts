// The agents' default source as Cloud reports it, including connections made after backfill (R-1, DEC 254zzz525): no saved choice is
// Rovara's AI, or the company's own Anthropic key once connected; a Bedrock role never changes the default; an unreadable key fails closed.
// These are the gateway's rules too (Rovara Code's agent-ai.ts resolveAgentSource and parseRovaraAiExempt), written out here as expected values.
import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { effectiveAgentSource, parseRovaraAiExempt as cloudParse, ROVARA_AI_EXEMPT_MAX as CLOUD_MAX } from "../../packages/cloud-server/src/company-store.js";
import { BEDROCK_SOURCE_ID, PRODUCT_COMPANY_OWNER } from "../../packages/cloud-server/src/gateway-client/product-keys.js";
import { readAgentAi } from "../../packages/ui/src/api/admin-agent-ai.js";
import { A, ISS, world, write } from "../unit/product-ai-world.js";

describe("R-1 preservation and the full Cloud source contract", () => {
  for (const adapters of [false, true]) it.each([
    [false, false, "rovara"],
    // DEC 254zzz525: a connected (or unreadable) Bedrock role never changes the default; only the own Anthropic key read decides.
    [true, false, "anthropic_key"], [false, true, "rovara"], [true, true, "anthropic_key"],
    [true, null, "anthropic_key"], [false, null, "rovara"],
    [null, true, null], [null, false, null], [null, null, null],
  ] as const)(`the real Cloud route with adapters=${adapters}: Anthropic=%s Bedrock=%s`, async (keyConnected, bedrockConnected, source) => {
    for (const exempt of [false, true]) {
      const id = "us.anthropic.claude-sonnet-5-5";
      const w = world({ company: true, rovaraAiExempt: new Set(exempt ? [A] : []),
        ...(adapters ? { bedrock: { setup: async () => undefined, command: () => { throw new Error("not used"); }, presets: () => ({}) } } : {}),
        bedrockCheck: async () => ({ result: "ok", models: { [id]: "ready" } }),
      });
      const ada = await w.signIn("ada");
      if (keyConnected === true) expect((await w.call(ada, "PUT", "/org/learning-ai/key", write(0, { provider: "anthropic", key: "fixture-anthropic-key" }))).status).toBe(200);
      if (bedrockConnected === true) await w.store.connect({ iss: ISS, cid: A, owner: PRODUCT_COMPANY_OWNER, sourceId: BEDROCK_SOURCE_ID, provider: "bedrock", expectedRevision: 0, requestId: randomUUID(), actor: { id: "d".repeat(64), role: "company_admin" }, key: JSON.stringify({ scheme: "assume_role", roleArn: "arn:aws:iam::111111111111:role/RovaraBedrockInvoke-test", region: "us-west-2", models: { "claude-sonnet-5-5": id }, allowGlobal: false }) });
      const get = w.table.get.bind(w.table);
      vi.spyOn(w.table, "get").mockImplementation(async (key, stage) => {
        if ((keyConnected === null && key.endsWith("#doc#_learning")) || (bedrockConnected === null && key.endsWith("#doc#_company"))) throw new Error("connection unreadable");
        return get(key, stage);
      });
      const useKey = vi.spyOn(w.store, "useKey");
      if (!adapters) useKey.mockImplementation(async () => { throw new Error("metadata must not open credentials"); });
      const cloud = await w.call(ada, "GET", "/org/agent-ai");
      if (source === null) {
        expect(cloud.status).toBe(503);
        expect(cloud.body).not.toHaveProperty("effectiveSource");
        expect(cloud.body).not.toHaveProperty("sourceIsDefault");
      } else {
        expect(cloud.status).toBe(200);
        expect(cloud.body).toMatchObject({ source: null, version: 0, effectiveSource: source, sourceIsDefault: true });
        expect(readAgentAi(cloud.body).effectiveSource).toBe(source);
        if (!adapters) expect(cloud.body.choices).toContainEqual({ source: "bedrock_byo", available: false });
      }
      expect(await w.companies.agentAi(A)).toBeUndefined();
      if (!adapters) expect(useKey).not.toHaveBeenCalled();
    }
  });

  it("absent adapters do not reuse another company's Bedrock metadata", async () => {
    const id = "us.anthropic.claude-sonnet-5-5";
    const w = world({ company: true, bedrockCheck: async () => ({ result: "ok", models: { [id]: "ready" } }) });
    await w.store.connect({ iss: ISS, cid: A, owner: PRODUCT_COMPANY_OWNER, sourceId: BEDROCK_SOURCE_ID, provider: "bedrock", expectedRevision: 0, requestId: randomUUID(), actor: { id: "d".repeat(64), role: "company_admin" }, key: JSON.stringify({ scheme: "assume_role", roleArn: "arn:aws:iam::111111111111:role/RovaraBedrockInvoke-test", region: "us-west-2", models: { "claude-sonnet-5-5": id }, allowGlobal: false }) });
    const bea = await w.signIn("bea");
    expect((await w.call(bea, "GET", "/org/agent-ai")).body).toMatchObject({ effectiveSource: "rovara" });
  });
  it.each([
    [false, false, "rovara"],
    // DEC 254zzz525: a connected (or unreadable) Bedrock role never changes the default; only the own Anthropic key read decides.
    [true, false, "anthropic_key"], [false, true, "rovara"], [true, true, "anthropic_key"],
    [true, null, "anthropic_key"], [false, null, "rovara"],
    [null, true, null], [null, false, null], [null, null, null],
  ] as const)("Cloud's effective source: Anthropic=%s Bedrock=%s", (keyConnected, _bedrockConnected, source) => {
    for (const exempt of [true, false]) expect(effectiveAgentSource({ saved: undefined, exempt, keyConnected })).toEqual({ source, isDefault: source !== null });
  });
  it("explicit choices win for every company", () => {
    for (const source of ["rovara", "anthropic_key", "bedrock_byo", "openai_key", "openrouter_key", "custom_endpoint"] as const) for (const exempt of [true, false]) {
      expect(effectiveAgentSource({ saved: source, exempt, keyConnected: null })).toEqual({ source, isDefault: false });
    }
  });
  it("the exempt list: at most 10 companies; the accepted and refused values", () => {
    expect(CLOUD_MAX).toBe(10);
    const a = `org_${"a".repeat(20)}`; const b = `org_${"b".repeat(20)}`;
    const cases: Array<[string | undefined, string[] | "throws"]> = [
      [undefined, []], ["", []], [a, [a]], [`${a},${b}`, [a, b]], [` ${a} , ${b}`, [a, b]],
      [`${a},${a}`, "throws"], ["org_short", "throws"], [`${a},`, "throws"], ["x".repeat(300), "throws"],
      [Array.from({ length: CLOUD_MAX + 1 }, (_, i) => `org_${String(i).padStart(20, "a")}`).join(","), "throws"],
    ];
    for (const [value, expected] of cases) {
      let c: string[] | "throws";
      try { c = [...cloudParse(value)]; } catch { c = "throws"; }
      expect(c, String(value).slice(0, 60)).toEqual(expected);
    }
  });
});
