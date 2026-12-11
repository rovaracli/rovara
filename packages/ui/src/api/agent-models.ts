import { readDisplayName, rememberModelNames } from "./model-names.js";
// DEC 254zzz84 (1): the company's per-step AI models (the "AI models" card). Cloud answers it from Rovara Code as the signed-in person
// (packages/cloud-server/src/agent-models-routes.ts). The reader is total over untrusted data: a body that is not the shape throws ("couldn't be read"), never half drawn.
export const AGENT_MODELS_PATH = "/v1/app/org/agent-models";
/** The steps a company can set, in the order a task runs them. Understand shares the plan's setting, and the security review the code review's (Code's edit groups). */
export const STEP_GROUPS = [
 { stage: "plan", label: "Understand and plan" },
 { stage: "plan_check", label: "Plan check" },
 { stage: "build", label: "Build" },
 { stage: "code_review", label: "Review (code and security)" },
 { stage: "pull_request", label: "Pull request feedback" },
] as const;
/** The other step that shares a step's model (Code's edit groups): a choice for one is the choice for both. */
export const ALSO_USED_FOR: Readonly<Record<string, string>> = { understand: "Plan", plan: "Understand", code_review: "Security review", security_review: "Code review" };
export type StepStage = "understand" | "plan" | "plan_check" | "build" | "code_review" | "security_review" | "pull_request";
const STAGES: readonly string[] = ["understand", "plan", "plan_check", "build", "code_review", "security_review", "pull_request"];
const MODEL = /^(?:[A-Za-z0-9][A-Za-z0-9._:-]{0,127}|[a-z0-9][a-z0-9._-]{0,62}\/[a-z0-9][a-z0-9._-]{0,62}(?::[a-z0-9][a-z0-9._-]{0,31})?)$/u;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const money = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

export interface StepModelRead {
 stage: StepStage;
 /** The model the company set for this step; null: it follows the company's model. */
 setting: string | null;
 /** The model the step runs on now; null when none can run it. */
 effective: { model: string; displayName?: string; companyDefault: boolean; priceUsdPerMillion?: { input: number; output: number } } | null;
 refused: boolean;
}
/** What an offered live model says about itself (only the facts it carries): no known price, free (rate-limited, provider may keep prompts), tested by Rovara. */
export interface ModelFacts { priceKnown?: false; free?: true; tested?: true; /** The catalog's verdict that this company's account cannot call the model: no access to it, or no quota for it. Such a model is listed with the verdict and never offered in a picker. */ access?: ModelAccess }
export type ModelAccess = "no_access" | "no_quota";
const ACCESS_WORDS: Readonly<Record<ModelAccess, string>> = { no_access: "no access", no_quota: "no quota" };
/** The words after a model's name for a verdict: "no access" (the account cannot call it) or "no quota" (its quota is zero). */
export const accessWords = (access: ModelAccess): string => ACCESS_WORDS[access];
/** Why a model is not in a picker: its verdict when it has one, else the model is no longer offered. */
export const notOfferedNote = (data: Pick<AgentModelsRead, "facts">, model: string): string => { const access = data.facts?.[model]?.access; return access === undefined ? "no longer offered" : ACCESS_WORDS[access]; };
/** `displayNames`: friendly names by model id for the offered models and the step settings (Code's optional `displayName`, passed on by Cloud); an id with none shows as the id. */
export interface AgentModelsRead { revision: number; steps: StepModelRead[]; /** The models a picker may offer: every listed model that has no access verdict. */ offered: string[]; /** Every model the company is shown, the ones with a verdict included (the Models page lists them with it). */ listed: string[]; canChange: boolean; facts?: Record<string, ModelFacts>; displayNames?: Record<string, string>; sources?: ModelSourceGroup[] }
/** One source's models of the offered list, in the company's saved source order: the source that would run and pay for each (a model is under the first source that offers it). Absent from a gateway older than the groups: the flat list is all there is. */
export interface ModelSourceGroup { source: ModelSource; models: string[] }
export type ModelSource = "rovara" | "anthropic_key" | "bedrock_byo" | "openai_key" | "openrouter_key" | "custom_endpoint";
/** The plain heading of a source's group of models (never raw text: an unknown source has no group, the reader refuses it). */
const MODEL_SOURCE_HEADINGS: Readonly<Record<ModelSource, string>> = { rovara: "Rovara's AI", anthropic_key: "Your Anthropic key", bedrock_byo: "Your Bedrock", openai_key: "Your OpenAI key", openrouter_key: "Your OpenRouter key", custom_endpoint: "Your endpoint" };
export const modelSourceHeading = (source: ModelSource): string => MODEL_SOURCE_HEADINGS[source];
/** The groups, read whole or not at all: exactly the offered list split by source (each name once, none left out, each source once), else none and the page shows the flat list. */
function readSourceGroups(raw: unknown, offered: readonly string[]): ModelSourceGroup[] | undefined {
 if (!Array.isArray(raw) || raw.length === 0 || raw.length > Object.keys(MODEL_SOURCE_HEADINGS).length) return undefined;
 const listed = new Set(offered), placed = new Set<string>(), seen = new Set<string>(), groups: ModelSourceGroup[] = [];
 for (const one of raw as unknown[]) {
  if (!isRecord(one) || typeof one["source"] !== "string" || !Object.hasOwn(MODEL_SOURCE_HEADINGS, one["source"]) || seen.has(one["source"]) || !Array.isArray(one["models"]) || one["models"].length === 0) return undefined;
  for (const name of one["models"] as unknown[]) { if (typeof name !== "string" || !listed.has(name) || placed.has(name)) return undefined; placed.add(name); }
  seen.add(one["source"]);
  groups.push({ source: one["source"] as ModelSource, models: (one["models"] as string[]).slice() });
 }
 return placed.size === listed.size ? groups : undefined;
}

function readFacts(raw: unknown): Record<string, ModelFacts> | undefined {
 if (raw === undefined) return undefined;
 if (!isRecord(raw)) throw new Error("not the company's step models");
 const facts: Record<string, ModelFacts> = {};
 for (const [model, one] of Object.entries(raw)) {
  if (!MODEL.test(model) || !isRecord(one) || (one["priceKnown"] !== undefined && one["priceKnown"] !== false) || (one["free"] !== undefined && one["free"] !== true) || (one["tested"] !== undefined && one["tested"] !== true) || (one["access"] !== undefined && one["access"] !== "no_access" && one["access"] !== "no_quota")) throw new Error("not the company's step models");
  facts[model] = { ...(one["priceKnown"] === false ? { priceKnown: false as const } : {}), ...(one["free"] === true ? { free: true as const } : {}), ...(one["tested"] === true ? { tested: true as const } : {}), ...(one["access"] === undefined ? {} : { access: one["access"] }) };
 }
 return facts;
}

export function readAgentModels(body: unknown): AgentModelsRead {
 const fail = () => new Error("not the company's step models");
 if (!isRecord(body) || typeof body["revision"] !== "number" || !Number.isSafeInteger(body["revision"]) || body["revision"] < 0 || typeof body["canChange"] !== "boolean") throw fail();
 const offered = body["offered"], steps = body["steps"], facts = readFacts(body["facts"]);
 if (!Array.isArray(offered) || offered.length === 0 || !offered.every(id => typeof id === "string" && MODEL.test(id)) || !Array.isArray(steps)) throw fail();
 const read: StepModelRead[] = steps.map((step: unknown) => {
  if (!isRecord(step) || typeof step["stage"] !== "string" || !STAGES.includes(step["stage"]) || typeof step["refused"] !== "boolean") throw fail();
  const setting = step["setting"];
  if (!(setting === null || (typeof setting === "string" && MODEL.test(setting)))) throw fail();
  const raw = step["effective"];
  let effective: StepModelRead["effective"] = null;
  if (raw !== null) {
   if (!isRecord(raw) || typeof raw["model"] !== "string" || !MODEL.test(raw["model"]) || typeof raw["companyDefault"] !== "boolean") throw fail();
   const price = raw["priceUsdPerMillion"];
   if (price !== undefined && (!isRecord(price) || !money(price["input"]) || !money(price["output"]))) throw fail();
   const displayName = readDisplayName(raw["displayName"]);
   effective = { model: raw["model"], ...(displayName === undefined ? {} : { displayName }), companyDefault: raw["companyDefault"], ...(price === undefined ? {} : { priceUsdPerMillion: { input: price["input"] as number, output: price["output"] as number } }) };
  }
  return { stage: step["stage"] as StepStage, setting, effective, refused: step["refused"] };
 });
 // Friendly names (all optional): the served map, and each step's own name for the model it runs on. An id's name is remembered for every list of models in the app.
 const served = isRecord(body["displayNames"]) ? body["displayNames"] : {};
 const displayNames = rememberModelNames({ ...served, ...Object.fromEntries(read.flatMap(step => step.effective?.displayName === undefined ? [] : [[step.effective.model, step.effective.displayName] as const])) });
 const sources = body["sources"] === undefined ? undefined : readSourceGroups(body["sources"], offered as string[]);
 // A model with a verdict stays listed (with it) and is never offered in a picker.
 return { revision: body["revision"], steps: read, offered: (offered as string[]).filter(id => facts?.[id]?.access === undefined), listed: (offered as string[]).slice(), canChange: body["canChange"], ...(facts === undefined ? {} : { facts }), ...(displayNames === undefined ? {} : { displayNames }), ...(sources === undefined ? {} : { sources }) };
}

/** "$3 in / $15 out per million tokens", or undefined when the price isn't known. */
export function priceText(price: { input: number; output: number } | undefined): string | undefined {
 if (price === undefined) return undefined;
 // Two decimals from a dollar up ($3.30); up to three significant digits below ($0.075, $0.0004), never rounded to $0.00.
 const usd = (n: number) => `$${Number.isInteger(n) ? String(n) : n >= 1 ? n.toFixed(2) : String(Number(n.toPrecision(3)))}`;
 return `${usd(price.input)} in / ${usd(price.output)} out per million tokens`;
}
