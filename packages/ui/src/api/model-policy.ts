// Model system slice 7: the company's one AI record (limits, rules and pins) and "Test this model", as Cloud answers them from Rovara Code as the signed-in person
// (packages/cloud-server/src/model-policy-routes.ts). Every reader is total over untrusted data: a body that is not the shape throws ("couldn't be read"), never half drawn.
export const MODEL_POLICY_PATH = "/v1/app/org/model-policy";
export const MODEL_POLICY_PREVIEW_PATH = "/v1/app/org/model-policy/preview";
export const TEST_MODEL_PATH = "/v1/app/org/test-model";

/** The jobs a company can pin, in the order a task runs them. Understand shares the plan's pin (Code's edit groups). */
export const PIN_JOBS = ["plan", "plan_check", "build", "code_review", "security_review", "pull_request"] as const;
export type PinJob = typeof PIN_JOBS[number];
export const PIN_JOB_LABELS: Readonly<Record<PinJob, string>> = { plan: "Plan", plan_check: "Plan check", build: "Build", code_review: "Code review", security_review: "Security review", pull_request: "Pull request feedback" };
/** The jobs where a model that is not rated blocks nothing without an owner's accept (Code's checking jobs). */
export const CHECKING_JOBS: readonly PinJob[] = ["plan_check", "code_review", "security_review"];
export const TIERS = ["small", "standard", "risky"] as const;
export type Tier = typeof TIERS[number];

export interface PolicyRules { sources: "all" | string[]; rovaraAi: "fallback" | "never"; makersAllowed: "all" | string[]; minimumTier: Tier }
export interface PolicyPin { model: string | null; source: string; by: string; at: string; keptFromBefore?: true; accept?: { by: string; at: string; wordsVersion: number }; locked?: boolean }
export interface ModelPolicyRead { revision: number; rules: PolicyRules; pins: Partial<Record<string, PolicyPin>>; migratesOnSave: boolean; canChange: boolean }
export interface PolicyChange { what: string; before: string; after: string; effects: string[] }
export interface PolicyPreviewRead { revision: number; before: { rules: PolicyRules; pins: Partial<Record<string, PolicyPin>> }; after: { rules: PolicyRules; pins: Partial<Record<string, PolicyPin>> }; changes: PolicyChange[]; lessSafe: boolean }
export interface PolicySavedRead { revision: number; lessSafe: boolean; changes: PolicyChange[] }
/** What the Save bar sends: a MERGE onto the current record against the revision it was drawn from. A job set to `null` is "Let Rovara pick". */
export interface PolicyDraft { expectedRevision: number; rules?: PolicyRules; pins: Record<string, null | { model: string; accept?: true }> }

/** The gateway's model names (Code's AGENT_MODEL_NAME). */
const MODEL = /^(?:[A-Za-z0-9][A-Za-z0-9._:-]{0,127}|[a-z0-9][a-z0-9._-]{0,62}\/[a-z0-9][a-z0-9._-]{0,62}(?::[a-z0-9][a-z0-9._-]{0,31})?)$/u;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const fail = (what: string) => new Error(`not ${what}`);
const names = (v: unknown): "all" | string[] | undefined => v === "all" ? "all" : Array.isArray(v) && v.length <= 64 && v.every(x => typeof x === "string" && x.length > 0 && x.length <= 64) ? v.slice() as string[] : undefined;
function rulesOf(v: unknown): PolicyRules | undefined {
 if (!isRecord(v)) return undefined;
 const sources = names(v["sources"]), makersAllowed = names(v["makersAllowed"]);
 if (sources === undefined || makersAllowed === undefined || (v["rovaraAi"] !== "fallback" && v["rovaraAi"] !== "never") || !(TIERS as readonly unknown[]).includes(v["minimumTier"])) return undefined;
 return { sources, rovaraAi: v["rovaraAi"], makersAllowed, minimumTier: v["minimumTier"] as Tier };
}
function pinsOf(v: unknown): Partial<Record<string, PolicyPin>> | undefined {
 if (!isRecord(v)) return undefined;
 const out: Partial<Record<string, PolicyPin>> = {};
 for (const [job, p] of Object.entries(v)) {
  if (!isRecord(p) || typeof p["source"] !== "string" || typeof p["by"] !== "string" || typeof p["at"] !== "string" || !(p["model"] === null || (typeof p["model"] === "string" && MODEL.test(p["model"])))) return undefined;
  const a = p["accept"];
  const accept = isRecord(a) && typeof a["by"] === "string" && typeof a["at"] === "string" && typeof a["wordsVersion"] === "number" ? { by: a["by"], at: a["at"], wordsVersion: a["wordsVersion"] } : undefined;
  out[job] = { model: p["model"], source: p["source"], by: p["by"], at: p["at"], ...(p["keptFromBefore"] === true ? { keptFromBefore: true as const } : {}), ...(accept === undefined ? {} : { accept }), ...(typeof p["locked"] === "boolean" ? { locked: p["locked"] } : {}) };
 }
 return out;
}
const changesOf = (v: unknown): PolicyChange[] | undefined => Array.isArray(v) && v.length <= 32 && v.every(c => isRecord(c) && typeof c["what"] === "string" && typeof c["before"] === "string" && typeof c["after"] === "string" && Array.isArray(c["effects"]) && c["effects"].every(e => typeof e === "string"))
 ? v.map(c => ({ what: (c as Record<string, string>)["what"]!, before: (c as Record<string, string>)["before"]!, after: (c as Record<string, string>)["after"]!, effects: ((c as Record<string, unknown>)["effects"] as string[]).slice() })) : undefined;

export function readModelPolicy(body: unknown): ModelPolicyRead {
 if (!isRecord(body) || typeof body["revision"] !== "number" || !Number.isSafeInteger(body["revision"]) || body["revision"] < 0 || typeof body["canChange"] !== "boolean" || typeof body["migratesOnSave"] !== "boolean") throw fail("the company's AI settings");
 const rules = rulesOf(body["rules"]), pins = pinsOf(body["pins"]);
 if (rules === undefined || pins === undefined) throw fail("the company's AI settings");
 return { revision: body["revision"], rules, pins, migratesOnSave: body["migratesOnSave"], canChange: body["canChange"] };
}
export function readPolicyPreview(body: unknown): PolicyPreviewRead {
 if (!isRecord(body) || typeof body["revision"] !== "number" || !isRecord(body["before"]) || !isRecord(body["after"])) throw fail("a preview");
 const br = rulesOf(body["before"]["rules"]), bp = pinsOf(body["before"]["pins"]), ar = rulesOf(body["after"]["rules"]), ap = pinsOf(body["after"]["pins"]), changes = changesOf(body["changes"]);
 if (br === undefined || bp === undefined || ar === undefined || ap === undefined || changes === undefined) throw fail("a preview");
 return { revision: body["revision"], before: { rules: br, pins: bp }, after: { rules: ar, pins: ap }, changes, lessSafe: body["lessSafe"] === true };
}
export function readPolicySaved(body: unknown): PolicySavedRead {
 const changes = isRecord(body) ? changesOf(body["changes"] ?? []) : undefined;
 if (!isRecord(body) || body["ok"] !== true || typeof body["revision"] !== "number" || changes === undefined) throw fail("a saved change");
 return { revision: body["revision"], lessSafe: body["lessSafe"] === true, changes };
}

export type TestModelProvider = "openai" | "anthropic" | "openrouter";
export type TestModelRead =
 | { state: "preview"; provider: TestModelProvider; model: string; maxCostUsd: number; confirmId: string; validUntil: string; note: string }
 | { state: "done"; provider: TestModelProvider; model: string; passed: boolean; result: string; costUsd: number }
 | { state: "refused"; reason: string; maxCostUsd?: number }
 | { state: "price_changed"; maxCostUsd: number };
const providerOf = (v: unknown): TestModelProvider | undefined => v === "openai" || v === "anthropic" || v === "openrouter" ? v : undefined;
const usd = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
export function readTestModel(body: unknown): TestModelRead {
 if (!isRecord(body)) throw fail("a model test");
 const provider = providerOf(body["provider"]);
 if (body["state"] === "preview" && provider !== undefined && typeof body["model"] === "string" && usd(body["maxCostUsd"]) && typeof body["confirmId"] === "string" && typeof body["validUntil"] === "string" && typeof body["note"] === "string")
  return { state: "preview", provider, model: body["model"], maxCostUsd: body["maxCostUsd"], confirmId: body["confirmId"], validUntil: body["validUntil"], note: body["note"] };
 if (body["state"] === "done" && provider !== undefined && typeof body["model"] === "string" && typeof body["passed"] === "boolean" && typeof body["result"] === "string" && usd(body["costUsd"]))
  return { state: "done", provider, model: body["model"], passed: body["passed"], result: body["result"], costUsd: body["costUsd"] };
 if (body["state"] === "refused" && typeof body["reason"] === "string") return { state: "refused", reason: body["reason"], ...(usd(body["maxCostUsd"]) ? { maxCostUsd: body["maxCostUsd"] } : {}) };
 if (body["state"] === "price_changed" && usd(body["maxCostUsd"])) return { state: "price_changed", maxCostUsd: body["maxCostUsd"] };
 throw fail("a model test");
}
