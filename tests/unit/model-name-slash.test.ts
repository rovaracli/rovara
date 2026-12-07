// OpenRouter names its models `vendor/model` (one "/"). Cloud's model-name checks must accept that shape (the same rule as Code's AGENT_MODEL_NAME and the gateway's
// OFFERED_MODEL_NAME), or "Models you can use" fails as MODELS-FAILED; and a slash name must never be mapped to a provider Rovara bills.
import { describe, expect, it } from "vitest";
import { agentModelsView, learningModelView, modelIdentityOf, modelNameOf, policyCurrentOf, policyDraftOf } from "../../packages/cloud-server/src/index.js";
import { readAgentModels } from "../../packages/ui/src/api/agent-models.js";
import { readModelPolicy } from "../../packages/ui/src/api/model-policy.js";
import { readLearningModel } from "../../packages/ui/src/api/learning-model.js";

const SLASH = "openai/gpt-oss-20b";
const BAD = ["a//b", "A/b", "a/b/c", "..", "/a", "a/", "a/-b", "a".repeat(64) + "/b", "a/" + "b".repeat(64), "a".repeat(129)];
const OR = { provider: "openrouter", modelId: SLASH };

describe("a vendor/model name (OpenRouter)", () => {
  it("maps to the openrouter identity, and every other name keeps its old mapping", () => {
    expect(modelIdentityOf(SLASH)).toEqual(OR);
    expect(modelIdentityOf("claude-sonnet-5-5")).toEqual({ provider: "anthropic", modelId: "claude-sonnet-5-5" });
    expect(modelIdentityOf("gpt-5")).toEqual({ provider: "openai", modelId: "gpt-5" });
    expect(modelIdentityOf("zai.glm-5")).toEqual({ provider: "amazon-bedrock", modelId: "zai.glm-5" });
    // Even a name that looks like Claude or OpenAI is OpenRouter's once it has a "/".
    for (const name of ["claude-x/y", "gpt-5/mini", "anthropic/claude-sonnet-5"]) expect(modelIdentityOf(name).provider).toBe("openrouter");
  });

  it("round-trips through modelNameOf only with the openrouter identity", () => {
    expect(modelNameOf(OR)).toBe(SLASH);
    for (const provider of ["anthropic", "openai", "amazon-bedrock"]) expect(modelNameOf({ provider, modelId: SLASH })).toBeUndefined();
    expect(modelNameOf({ provider: "openrouter", modelId: "plain-name" })).toBeUndefined();
    for (const bad of BAD) expect(modelNameOf({ provider: "openrouter", modelId: bad })).toBeUndefined();
  });

  it("the offered list with OpenRouter rows parses end to end (the MODELS-FAILED case)", () => {
    const page = {
      state: { revision: 3, steps: [{ stage: "build", setting: { model: OR }, effective: { model: OR, reason: "COMPANY_DEFAULT" } }] },
      offered: { version: 1, models: [
        { model: SLASH, identity: OR, price: { inputUsdPerMillion: 0.05, outputUsdPerMillion: 0.2 } },
        { model: "meta-llama/llama-3.3-70b-instruct", identity: { provider: "openrouter", modelId: "meta-llama/llama-3.3-70b-instruct" } },
        { model: "claude-sonnet-5-5" },
      ] },
    };
    const view = agentModelsView(page);
    expect(view).toMatchObject({ revision: 3, offered: [SLASH, "meta-llama/llama-3.3-70b-instruct", "claude-sonnet-5-5"], steps: [{ stage: "build", setting: SLASH, effective: { model: SLASH, priceUsdPerMillion: { input: 0.05, output: 0.2 } } }] });
    // The answer Cloud sends the browser parses in the UI too.
    const browser = readAgentModels({ revision: 3, canChange: true, offered: view!.offered, steps: view!.steps });
    expect(browser.offered).toContain(SLASH);
    expect(browser.steps[0]?.setting).toBe(SLASH);
  });

  it("a live OpenRouter list of up to 512 models, with its optional facts, reads; 513 or a malformed fact does not", () => {
    const row = (i: number) => ({ model: `vendor/m${String(i)}`, identity: { provider: "openrouter", modelId: `vendor/m${String(i)}` } });
    const page = (models: unknown[]) => ({ state: { revision: 0, steps: [] }, offered: { version: 1, models } });
    expect(agentModelsView(page(Array.from({ length: 512 }, (_, i) => row(i))))?.offered).toHaveLength(512);
    expect(agentModelsView(page(Array.from({ length: 513 }, (_, i) => row(i))))).toBeUndefined();
    const free = { model: "vendor/m:free", identity: { provider: "openrouter", modelId: "vendor/m:free" }, free: true };
    const unknown = { model: "openrouter/auto", identity: { provider: "openrouter", modelId: "openrouter/auto" }, priceKnown: false, tested: true, limits: { contextWindow: 200_000, maxOutputTokens: 32_768 } };
    expect(agentModelsView(page([free, unknown, row(1)]))?.offered).toEqual(["vendor/m:free", "openrouter/auto", "vendor/m1"]);
    for (const bad of [{ free: false }, { free: "yes" }, { priceKnown: true }, { tested: 1 }, { limits: { contextWindow: 0, maxOutputTokens: 1 } }, { limits: { contextWindow: 1 } }, { limits: { contextWindow: 1, maxOutputTokens: 1.5 } }, { limits: [] }]) {
      expect(agentModelsView(page([{ ...row(0), ...bad }]))).toBeUndefined();
    }
    // A price and "price unknown" cannot both be said.
    expect(agentModelsView(page([{ ...row(0), priceKnown: false, price: { inputUsdPerMillion: 1, outputUsdPerMillion: 2 } }]))).toBeUndefined();
    // The browser reads a list of that size too.
    expect(readAgentModels({ revision: 0, canChange: true, steps: [], offered: Array.from({ length: 512 }, (_, i) => `vendor/m${String(i)}`) }).offered).toHaveLength(512);
  });

  it("an offered row with a bad shape still makes the page unreadable", () => {
    for (const bad of BAD) {
      expect(agentModelsView({ state: { revision: 0, steps: [] }, offered: { version: 1, models: [{ model: bad }] } })).toBeUndefined();
      expect(() => readAgentModels({ revision: 0, canChange: true, steps: [], offered: [bad] })).toThrow();
    }
  });

  it("a pin on a slash model is forwarded as the openrouter identity; bad shapes are refused", () => {
    expect(policyDraftOf({ expectedRevision: 1, pins: { build: { model: SLASH } } })).toEqual({ expectedRevision: 1, pins: { build: { model: OR } } });
    for (const bad of BAD) expect(policyDraftOf({ expectedRevision: 1, pins: { build: { model: bad } } })).toBeUndefined();
  });

  it("the company's AI record accepts it on both sides", () => {
    const pin = { model: OR, source: "openrouter_key", by: "ada", at: "2026-12-06T10:00:00.000Z" };
    const record = { revision: 1, rules: { sources: "all", rovaraAi: "fallback", makersAllowed: "all", minimumTier: "small" }, pins: { build: pin }, migratesOnSave: false };
    expect(policyCurrentOf({ record })).toMatchObject({ pins: { build: { model: SLASH } } });
    expect(readModelPolicy({ ...record, pins: { build: { ...pin, model: SLASH } }, canChange: true }).pins["build"]?.model).toBe(SLASH);
    for (const bad of BAD) {
      expect(policyCurrentOf({ record: { ...record, pins: { build: { ...pin, model: { provider: "openrouter", modelId: bad } } } } })).toBeUndefined();
      expect(() => readModelPolicy({ ...record, pins: { build: { ...pin, model: bad } }, canChange: true })).toThrow();
    }
  });

  it("the learning model stays without slash names (learning has no OpenRouter path)", () => {
    const answer = { model: null, source: "install", offered: [SLASH], preselect: SLASH };
    expect(learningModelView(answer)).toBeUndefined();
    expect(() => readLearningModel({ ...answer, canChange: true })).toThrow();
    const ok = { model: "claude-haiku-5-5", source: "company", offered: ["claude-haiku-5-5"], preselect: "claude-haiku-5-5" };
    expect(learningModelView(ok)).toEqual(ok);
    expect(readLearningModel({ ...ok, canChange: true }).model).toBe("claude-haiku-5-5");
  });
});
