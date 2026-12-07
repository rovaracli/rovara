// Review pins for the vendor/model (OpenRouter) name change in Cloud: Cloud's widened checks accept exactly the same names, a plain name of up to
// 128 characters or one lower-case vendor/model pair of up to 63 characters each, and refuse everything else. (The rule is the model gateway's
// OFFERED_MODEL_NAME, which now lives in Rovara Code: the expected answers below are written out, Rovara Code tests its own copy.)
import { describe, expect, it } from "vitest";
import { policyDraftOf, modelNameOf } from "../../packages/cloud-server/src/index.js";
import { readAgentModels } from "../../packages/ui/src/api/agent-models.js";
import { readModelPolicy } from "../../packages/ui/src/api/model-policy.js";

const ACCEPTED = [
  "openai/gpt-oss-20b", "meta-llama/llama-3.3-70b-instruct", "a/b", "a..b/c", "x.y_z-1/q.r_s-2", "a".repeat(63) + "/" + "b".repeat(63),
  "claude-sonnet-5-5", "zai.glm-4.7", "gpt-5", "us.anthropic.claude-x:0", "a".repeat(128), "A_b:C",
  // OpenRouter's live list: a variant after one ":" on the model half, and its router names.
  "meta-llama/llama-3.3-70b-instruct:free", "openrouter/auto", "openrouter/free", "a/b:thinking", "a/b:x.y_z-1", "a/b:" + "c".repeat(32),
];
const REFUSED = ["a//b", "A/b", "a/B", "a/b/c", "..", "/a", "a/", "a/-b", "_a/b", "a:b/c", "a".repeat(64) + "/b", "a/" + "b".repeat(64), "a".repeat(129), "", "a b", "a/b ", "é/b",
  // The ":" suffix is one lower-case word on the model half only.
  "a/b:", "a/b::c", "a/b:-x", "a/b:c:d", "a/b:C", "a/b:c/d", "a/b:" + "c".repeat(33), "a/b c:free"];
const cloudServerAccepts = (name: string) => policyDraftOf({ expectedRevision: 0, pins: { build: { model: name } } }) !== undefined;
const RULES = { sources: "all", rovaraAi: "fallback", makersAllowed: "all", minimumTier: "small" };
const engineAccepts = (name: string) => { try { return modelNameOf({ provider: name.includes("/") ? "openrouter" : name.startsWith("claude-") ? "anthropic" : /^(?:gpt-[0-9]|o[1-9])[a-z0-9.-]*$/u.test(name) ? "openai" : "amazon-bedrock", modelId: name }) !== undefined; } catch { return false; } };
const uiAgentAccepts = (name: string) => { try { readAgentModels({ revision: 0, canChange: true, steps: [], offered: [name] }); return true; } catch { return false; } };
const uiEngineAccepts = (name: string) => { try { readModelPolicy({ revision: 0, canChange: true, migratesOnSave: false, rules: RULES, pins: { build: { model: name, source: "rovara", by: "a", at: "2026-12-06T00:00:00.000Z" } } }); return true; } catch { return false; } };
const all = (accepted: boolean) => ({ cloudServerAccepts: accepted, engineAccepts: accepted, uiAgentAccepts: accepted, uiEngineAccepts: accepted });

describe("Cloud's model-name checks agree", () => {
  it.each(ACCEPTED)("accepted: %s", (name) => {
    expect({ cloudServerAccepts: cloudServerAccepts(name), engineAccepts: engineAccepts(name), uiAgentAccepts: uiAgentAccepts(name), uiEngineAccepts: uiEngineAccepts(name) }).toEqual(all(true));
    if (name.includes("/")) expect(modelNameOf({ provider: "openrouter", modelId: name })).toBe(name);
  });
  it.each(REFUSED)("refused: %s", (name) => {
    expect({ cloudServerAccepts: cloudServerAccepts(name), engineAccepts: engineAccepts(name), uiAgentAccepts: uiAgentAccepts(name), uiEngineAccepts: uiEngineAccepts(name) }).toEqual(all(false));
  });
});
