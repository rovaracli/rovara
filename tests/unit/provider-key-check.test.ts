// Rovara-cloud#308, widened by PRODUCT-AI S1 (Code): a token key (OpenAI, OpenRouter, Anthropic, Gemini) is tested with one free call to its provider before it
// is sealed, on connect and on rotate, for every owner, so a wrong key is refused on the settings page rather than at the first call. Nothing is saved unless
// the test says ok, and the key never appears in an answer, an error or a stored row other than its sealed copy.
import { denyNetwork } from "./model-gateway-no-network.js";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { KEY_CHECKS, providerKeyCheck, type ProviderKeyCheck } from "../../packages/cloud-server/src/gateway-client/provider-key-check.js";
import { LEARNING_OWNER, ProductKeyError } from "../../packages/cloud-server/src/gateway-client/product-keys.js";
import { change, cid, geminiKey, iss, pid, maintainer, storeKit } from "./gateway-client-fixture.js";
beforeAll(denyNetwork);

const KEY = `sk-proj-${"A1b2".repeat(12)}`;
const answering = (status: number) => vi.fn(async () => new Response("{}", { status })) as unknown as typeof fetch;
const failure = async (p: Promise<unknown>) => p.then(() => "ok", (e: unknown) => (e instanceof ProductKeyError ? e.code : `other:${String(e)}`));
const connectOpenAi = (kit: ReturnType<typeof storeKit>, key = KEY) => kit.store.connect({ ...change(LEARNING_OWNER, 0), sourceId: "src_openai", provider: "openai", key });

describe("the provider key test", () => {
  it("is one GET to OpenAI's model list with the key as a bearer token, following no redirect", async () => {
    const send = answering(200);
    expect(await providerKeyCheck({ fetch: send })("openai", KEY)).toBe("ok");
    expect(send).toHaveBeenCalledTimes(1);
    const [url, init] = (send as unknown as { mock: { calls: Array<[string, RequestInit]> } }).mock.calls[0]!;
    expect(url).toBe(KEY_CHECKS.openai.url);
    expect(url).toBe("https://api.openai.com/v1/models");
    expect(init).toMatchObject({ method: "GET", redirect: "error", headers: { authorization: `Bearer ${KEY}` } });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("answers ok for an active key (also one restricted from listing models), refused for a key OpenAI does not know, else unavailable", async () => {
    const cases: Array<[number, string]> = [[200, "ok"], [403, "ok"], [401, "refused"], [429, "unavailable"], [500, "unavailable"], [503, "unavailable"], [302, "unavailable"], [404, "unavailable"]];
    for (const [status, expected] of cases) expect(await providerKeyCheck({ fetch: answering(status) })("openai", KEY), String(status)).toBe(expected);
    const broken = vi.fn(async () => { throw new Error(`network down for ${KEY}`); }) as unknown as typeof fetch;
    expect(await providerKeyCheck({ fetch: broken })("openai", KEY)).toBe("unavailable");
  });
});

describe("the key store runs it before sealing an OpenAI key", () => {
  const check = (result: Awaited<ReturnType<ProviderKeyCheck>> | "throws") => vi.fn<ProviderKeyCheck>(async () => { if (result === "throws") throw new Error(KEY); return result; });

  it("saves the key when the test says ok, and tests exactly the key that is sealed", async () => {
    const keyCheck = check("ok");
    const kit = storeKit({ keyCheck });
    expect(await failure(connectOpenAi(kit))).toBe("ok");
    expect(keyCheck).toHaveBeenCalledWith("openai", KEY);
    expect(await kit.store.learningSource(change(LEARNING_OWNER, 0).iss, change(LEARNING_OWNER, 0).cid, "openai")).toBeDefined();
  });

  it("refuses a key the test refuses, and saves nothing; a failed or unavailable test saves nothing either", async () => {
    for (const [result, code] of [["refused", "refused"], ["unavailable", "unavailable"], ["throws", "unavailable"]] as const) {
      const kit = storeKit({ keyCheck: check(result) });
      const error = await connectOpenAi(kit).then(() => undefined, (e: unknown) => e);
      expect(error, result).toBeInstanceOf(ProductKeyError);
      expect((error as ProductKeyError).code, result).toBe(code);
      expect(String((error as Error).message)).not.toContain(KEY);
      expect([...kit.table.rows.keys()].filter((k) => k.includes("#key#")), result).toEqual([]);
      expect(JSON.stringify([...kit.table.rows.entries()])).not.toContain(KEY);
    }
  });

  it("tests a replacement key on rotate, and keeps the old key when the new one is refused", async () => {
    const results: Array<"ok" | "refused"> = ["ok", "refused", "ok"];
    const keyCheck = vi.fn<ProviderKeyCheck>(async () => results.shift()!);
    const kit = storeKit({ keyCheck });
    const first = await connectOpenAi(kit);
    const replacement = `sk-proj-${"Z9y8".repeat(12)}`;
    const refused = await failure(kit.store.rotate({ ...change(LEARNING_OWNER, first.revision), sourceId: "src_openai", key: replacement }));
    expect(refused).toBe("refused");
    expect(keyCheck).toHaveBeenLastCalledWith("openai", replacement);
    const resolved = await kit.store.learningSource(change(LEARNING_OWNER, 0).iss, change(LEARNING_OWNER, 0).cid, "openai");
    expect(resolved).toBeDefined();
    expect(await kit.store.useKey(change(LEARNING_OWNER, 0).iss, change(LEARNING_OWNER, 0).cid, resolved!)).toBe(KEY);
    expect(await failure(kit.store.rotate({ ...change(LEARNING_OWNER, first.revision), sourceId: "src_openai", key: replacement }))).toBe("ok");
    expect(keyCheck).toHaveBeenCalledTimes(3);
  });

  it("tests every token provider's key the same way (the catch-up to Code), a project's key too, and saves untested where no test is configured", async () => {
    const seen: string[] = [];
    const keyCheck = vi.fn<ProviderKeyCheck>(async (provider) => { seen.push(provider); return "ok"; });
    const kit = storeKit({ keyCheck });
    expect(await failure(kit.store.connect({ ...change(LEARNING_OWNER, 0), sourceId: "src_gemini", provider: "gemini", key: geminiKey() }))).toBe("ok");
    expect(await failure(kit.store.connect({ ...change(LEARNING_OWNER, 1), sourceId: "src_anthropic", provider: "anthropic", key: `sk-ant-${"A1b2".repeat(10)}` }))).toBe("ok");
    expect(await failure(kit.store.connect({ ...change(pid, 0, maintainer), sourceId: "src_openrouter", provider: "openrouter", key: `sk-or-${"A1b2".repeat(10)}` }))).toBe("ok");
    expect(seen).toEqual(["gemini", "anthropic", "openrouter"]);
    const refusing = storeKit({ keyCheck: check("refused") });
    expect(await failure(refusing.store.connect({ ...change(pid, 0, maintainer), sourceId: "src_openai", provider: "openai", key: KEY }))).toBe("refused");
    expect(await failure(connectOpenAi(storeKit()))).toBe("ok");
    void iss; void cid;
  });
});
