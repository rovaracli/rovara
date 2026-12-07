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
export interface ModelFacts { priceKnown?: false; free?: true; tested?: true }
/** `displayNames`: friendly names by model id for the offered models and the step settings (Code's optional `displayName`, passed on by Cloud); an id with none shows as the id. */
export interface AgentModelsRead { revision: number; steps: StepModelRead[]; offered: string[]; canChange: boolean; facts?: Record<string, ModelFacts>; displayNames?: Record<string, string>; catalog?: Record<string, ModelCatalogFacts> }

/** The jobs a model is rated for (Code's rating jobs). */
export const RATING_JOBS = ["plan_check", "code_review", "security_review", "build", "quick"] as const;
export type RatingJob = typeof RATING_JOBS[number];
export interface ModelJobRating { band: "full" | "light" | "none"; source: "stop-gap" | "gating-test" | "real-tasks" | "operator-removed"; at: string; score?: { caught: number; of: number; wrongBlocks: number; ofCorrect: number } }
/** What the gateway says about an offered model beyond its name (Code #1927). Every field is optional: an older server sends none, and the page then says "no ratings yet" rather than failing. */
export interface ModelCatalogFacts {
 maker?: string; strengthOrder?: number; ratings?: Partial<Record<RatingJob, ModelJobRating>>;
 lifecycle?: { state: "active" } | { state: "retiring"; legacyAt?: string; endOfLifeAt?: string };
 status?: { state: "ok" } | { state: "waiting_for_check" } | { state: "failed_check"; reason: string };
 retiring?: { on: string; replacement?: string }; price?: { input: number; output: number };
}
/** The optional catalog facts, read tolerantly: a fact that does not read is dropped (never an error), so a newer server cannot blank the page. */
function readCatalog(raw: unknown): Record<string, ModelCatalogFacts> | undefined {
 if (!isRecord(raw)) return undefined;
 const out: Record<string, ModelCatalogFacts> = {};
 for (const [model, one] of Object.entries(raw).slice(0, 600)) {
  if (!MODEL.test(model) || !isRecord(one)) continue;
  const facts: ModelCatalogFacts = {};
  if (typeof one["maker"] === "string" && one["maker"].length > 0 && one["maker"].length <= 64) facts.maker = one["maker"];
  if (typeof one["strengthOrder"] === "number" && Number.isSafeInteger(one["strengthOrder"]) && one["strengthOrder"] >= 1) facts.strengthOrder = one["strengthOrder"];
  if (isRecord(one["ratings"])) {
   const ratings: NonNullable<ModelCatalogFacts["ratings"]> = {};
   for (const job of RATING_JOBS) {
    const r = one["ratings"][job];
    if (!isRecord(r) || !["full", "light", "none"].includes(r["band"] as string) || !["stop-gap", "gating-test", "real-tasks", "operator-removed"].includes(r["source"] as string) || typeof r["at"] !== "string") continue;
    const sc = r["score"], counted = isRecord(sc) && ["caught", "of", "wrongBlocks", "ofCorrect"].every(k => typeof sc[k] === "number" && Number.isSafeInteger(sc[k]) && (sc[k]) >= 0);
    ratings[job] = { band: r["band"] as ModelJobRating["band"], source: r["source"] as ModelJobRating["source"], at: r["at"], ...(counted ? { score: { caught: sc["caught"] as number, of: sc["of"] as number, wrongBlocks: sc["wrongBlocks"] as number, ofCorrect: sc["ofCorrect"] as number } } : {}) };
   }
   if (Object.keys(ratings).length > 0) facts.ratings = ratings;
  }
  const life = one["lifecycle"];
  if (isRecord(life) && life["state"] === "active") facts.lifecycle = { state: "active" };
  else if (isRecord(life) && life["state"] === "retiring") facts.lifecycle = { state: "retiring", ...(typeof life["legacyAt"] === "string" ? { legacyAt: life["legacyAt"] } : {}), ...(typeof life["endOfLifeAt"] === "string" ? { endOfLifeAt: life["endOfLifeAt"] } : {}) };
  const status = one["status"];
  if (isRecord(status) && (status["state"] === "ok" || status["state"] === "waiting_for_check")) facts.status = { state: status["state"] };
  else if (isRecord(status) && status["state"] === "failed_check" && typeof status["reason"] === "string") facts.status = { state: "failed_check", reason: status["reason"] };
  const retiring = one["retiring"];
  if (isRecord(retiring) && typeof retiring["on"] === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(retiring["on"])) facts.retiring = { on: retiring["on"], ...(typeof retiring["replacement"] === "string" && MODEL.test(retiring["replacement"]) ? { replacement: retiring["replacement"] } : {}) };
  const price = one["price"];
  if (isRecord(price) && money(price["input"]) && money(price["output"])) facts.price = { input: price["input"], output: price["output"] };
  if (Object.keys(facts).length > 0) out[model] = facts;
 }
 return Object.keys(out).length === 0 ? undefined : out;
}

function readFacts(raw: unknown): Record<string, ModelFacts> | undefined {
 if (raw === undefined) return undefined;
 if (!isRecord(raw)) throw new Error("not the company's step models");
 const facts: Record<string, ModelFacts> = {};
 for (const [model, one] of Object.entries(raw)) {
  if (!MODEL.test(model) || !isRecord(one) || (one["priceKnown"] !== undefined && one["priceKnown"] !== false) || (one["free"] !== undefined && one["free"] !== true) || (one["tested"] !== undefined && one["tested"] !== true)) throw new Error("not the company's step models");
  facts[model] = { ...(one["priceKnown"] === false ? { priceKnown: false as const } : {}), ...(one["free"] === true ? { free: true as const } : {}), ...(one["tested"] === true ? { tested: true as const } : {}) };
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
 const catalog = readCatalog(body["catalog"]);
 return { revision: body["revision"], steps: read, offered: (offered as string[]).slice(), canChange: body["canChange"], ...(facts === undefined ? {} : { facts }), ...(catalog === undefined ? {} : { catalog }), ...(displayNames === undefined ? {} : { displayNames }) };
}

/** "$3 in / $15 out per million tokens", or undefined when the price isn't known. */
export function priceText(price: { input: number; output: number } | undefined): string | undefined {
 if (price === undefined) return undefined;
 // Two decimals from a dollar up ($3.30); up to three significant digits below ($0.075, $0.0004), never rounded to $0.00.
 const usd = (n: number) => `$${Number.isInteger(n) ? String(n) : n >= 1 ? n.toFixed(2) : String(Number(n.toPrecision(3)))}`;
 return `${usd(price.input)} in / ${usd(price.output)} out per million tokens`;
}
