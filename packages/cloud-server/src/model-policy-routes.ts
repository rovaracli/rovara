// Model system slice 7 (MODEL-SYSTEM-FINAL-DESIGN 6.6): the Admin > AI screen's routes. Rovara Code keeps the company's one AI record (limits, rules and pins) and the
// "Test this model" button (Code #1925 and #1926); Cloud passes the signed-in person's request on and checks what comes back:
//
//   GET  /v1/app/org/model-policy          -> Code GET /v1/dev/company/model-policy          (any member)      { revision, rules, pins, migratesOnSave, canChange }
//   POST /v1/app/org/model-policy/preview  -> Code GET /v1/dev/company/model-policy/preview  (any member)      the draft in, { revision, before, after, changes, lessSafe } out. Changes nothing.
//   PUT  /v1/app/org/model-policy          -> Code PUT /v1/dev/company/model-policy          (owner or admin)  the draft in, { ok, revision, lessSafe, changes } out. Audited by Code with before and after.
//   POST /v1/app/org/test-model            -> Code POST /v1/dev/company/test-model           (owner or admin)  { provider, model } shows the cost and spends nothing; { confirm } runs the one test.
//
// Rules:
//   - The browser never names a company. Code takes the company from the person's live membership; only the checked draft below reaches Code.
//   - Cloud refuses first where it can tell (no company; a plain member's save or test), so Code is not asked. Code then decides itself (live role, the offered list, the revision,
//     an owner's accept). Cloud adds no rule that could widen Code's.
//   - A pin is named by the model's gateway name (`claude-...`, a Bedrock id, `vendor/model`); Cloud turns it into Code's model identity and back.
//   - Code's answers are checked (shape) before they reach the app; anything else is "couldn't be read". An older Code that does not serve a route answers 404: "not available yet", never an error.
//   - Code's refusals reach the app as Code's own sentence (engine-text.ts) or the fixed words below. A key, a prompt or a provider's text is never read or echoed: the test shows a cost and a result word.
import { isCodeOutcomeUnknown, CodeError } from "./code-client.js";
import { engineRefusal } from "./engine-text.js";
import { AGENT_MODEL_STAGES, isModelName, modelIdentityOf, modelNameOf } from "./agent-models-routes.js";
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

export const MODEL_POLICY_CODE_PATH = "/v1/dev/company/model-policy";
export const MODEL_POLICY_PREVIEW_CODE_PATH = "/v1/dev/company/model-policy/preview";
export const TEST_MODEL_CODE_PATH = "/v1/dev/company/test-model";

export const MODEL_POLICY_WORDS = Object.freeze({
  notAdmin: "Only a company owner or admin can change the AI limits, rules and pins.",
  invalid: "That is not a change this page can make. Reload and try again.",
  notYet: "Setting the company's AI rules isn't available on this Rovara yet.",
  unavailable: "The company's AI settings couldn't be read or saved just now. Try again.",
  stale: "The AI settings changed since this page was opened. Reload and try again.",
  testNotAdmin: "Only a company owner or admin can test a model.",
  testInvalid: "Pick a model on your own OpenAI, Anthropic or OpenRouter key to test.",
  testNotYet: "Testing a model isn't available on this Rovara yet.",
  testUnavailable: "The model test couldn't be run just now. Nothing was spent unless the result says so. Try again.",
});
const W = MODEL_POLICY_WORDS;
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const MODEL_POLICY_ANSWERS = Object.freeze({
  notAdmin: answer(403, "FORBIDDEN", W.notAdmin),
  invalid: answer(400, "CONFIG_INVALID", W.invalid),
  notYet: answer(501, "NOT_ON_CODE_YET", W.notYet),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", W.unavailable),
  stale: answer(409, "CHANGE_STALE", W.stale),
  testNotAdmin: answer(403, "FORBIDDEN", W.testNotAdmin),
  testInvalid: answer(400, "CONFIG_INVALID", W.testInvalid),
  testNotYet: answer(501, "NOT_ON_CODE_YET", W.testNotYet),
  testUnavailable: answer(503, "RUNTIME_UNAVAILABLE", W.testUnavailable),
});
const A = MODEL_POLICY_ANSWERS;

type Plain = Record<string, unknown>;
const plain = (value: unknown): value is Plain => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const exactly = (value: Plain, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
const only = (value: Plain, keys: readonly string[]) => Object.keys(value).every((key) => keys.includes(key));
const whole = (value: unknown, max = Number.MAX_SAFE_INTEGER - 1): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= max;
const BODY_BYTES_MAX = 8_192;
const tooLarge = (body: unknown) => Buffer.byteLength(JSON.stringify(body) ?? "", "utf8") > BODY_BYTES_MAX;
/** A source or maker word (Code's `Name`): one plain line. */
const NAME = /^[A-Za-z0-9][A-Za-z0-9._ -]{0,63}$/u;
const PERSON_MAX = 200;
const LINE_MAX = 400;
const TIERS = ["small", "standard", "risky"] as const;
const JOBS: readonly string[] = AGENT_MODEL_STAGES;
const isJob = (value: unknown): value is string => typeof value === "string" && JOBS.includes(value);
const line = (value: unknown): value is string => typeof value === "string" && value.length > 0 && Array.from(value).length <= LINE_MAX && !/[\p{Cc}\p{Cf}]/u.test(value);
const instant = (value: unknown): value is string => typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));
const person = (value: unknown): value is string => typeof value === "string" && value.length > 0 && Array.from(value).length <= PERSON_MAX && !/[\p{Cc}\p{Cf}]/u.test(value);
/** The longest list of sources or makers a rule names. */
const NAMES_MAX = 64;

export interface PolicyRules { sources: "all" | string[]; rovaraAi: "fallback" | "never"; makersAllowed: "all" | string[]; minimumTier: typeof TIERS[number] }
export interface PolicyPin { model: string | null; source: string; by: string; at: string; keptFromBefore?: true; accept?: { by: string; at: string; wordsVersion: number }; locked?: boolean }
export interface PolicyView { revision: number; rules: PolicyRules; pins: Record<string, PolicyPin> }

function namesOf(value: unknown): "all" | string[] | undefined {
  if (value === "all") return "all";
  if (!Array.isArray(value) || value.length > NAMES_MAX || !value.every((name) => typeof name === "string" && NAME.test(name)) || new Set(value).size !== value.length) return undefined;
  return (value as string[]).slice();
}
function rulesOf(value: unknown): PolicyRules | undefined {
  if (!plain(value) || !exactly(value, ["sources", "rovaraAi", "makersAllowed", "minimumTier"])) return undefined;
  const sources = namesOf(value["sources"]), makersAllowed = namesOf(value["makersAllowed"]);
  const { rovaraAi, minimumTier } = value;
  if (sources === undefined || makersAllowed === undefined || (rovaraAi !== "fallback" && rovaraAi !== "never") || !(TIERS as readonly unknown[]).includes(minimumTier)) return undefined;
  return { sources, rovaraAi, makersAllowed, minimumTier: minimumTier as PolicyRules["minimumTier"] };
}
/** One pin as Code keeps it: the model is Code's identity; the app gets its gateway name. A pin Cloud cannot read makes the whole record unreadable. */
function pinOf(value: unknown): PolicyPin | undefined {
  if (!plain(value) || !only(value, ["model", "thinkingLevel", "fallbackModel", "differentFrom", "source", "by", "at", "keptFromBefore", "accept", "locked", "via"])) return undefined;
  const { source, by, at, keptFromBefore, accept, locked } = value;
  if (typeof source !== "string" || !NAME.test(source) || !person(by) || !instant(at)) return undefined;
  let model: string | null = null;
  if (value["model"] !== undefined) {
    const name = modelNameOf(value["model"]);
    if (name === undefined) return undefined;
    model = name;
  }
  if (keptFromBefore !== undefined && keptFromBefore !== true) return undefined;
  if (locked !== undefined && typeof locked !== "boolean") return undefined;
  let kept: PolicyPin["accept"];
  if (accept !== undefined) {
    if (!plain(accept) || !exactly(accept, ["by", "at", "wordsVersion"]) || !person(accept["by"]) || !instant(accept["at"]) || !whole(accept["wordsVersion"], 1_000) || accept["wordsVersion"] < 1) return undefined;
    kept = { by: accept["by"], at: accept["at"], wordsVersion: accept["wordsVersion"] };
  }
  return { model, source, by, at, ...(keptFromBefore === true ? { keptFromBefore: true as const } : {}), ...(kept === undefined ? {} : { accept: kept }), ...(locked === undefined ? {} : { locked }) };
}
function pinsOf(value: unknown): Record<string, PolicyPin> | undefined {
  if (!plain(value)) return undefined;
  const pins: Record<string, PolicyPin> = {};
  for (const [job, raw] of Object.entries(value)) {
    if (!isJob(job)) return undefined;
    const pin = pinOf(raw);
    if (pin === undefined) return undefined;
    pins[job] = pin;
  }
  return pins;
}
/** Code's record, strictly: undefined when anything is off. */
export function policyViewOf(value: unknown): PolicyView | undefined {
  if (!plain(value) || !whole(value["revision"])) return undefined;
  const rules = rulesOf(value["rules"]), pins = pinsOf(value["pins"]);
  return rules === undefined || pins === undefined ? undefined : { revision: value["revision"], rules, pins };
}
/** `GET .../model-policy` answers `{ record }` (Code #1925): the record and whether the first Save will migrate an older row. */
export function policyCurrentOf(value: unknown): (PolicyView & { migratesOnSave: boolean }) | undefined {
  if (!plain(value)) return undefined;
  const record = plain(value["record"]) ? value["record"] : undefined;
  if (record === undefined) return undefined;
  const { migratesOnSave, ...rest } = record;
  if (typeof migratesOnSave !== "boolean") return undefined;
  const view = policyViewOf(rest);
  return view === undefined ? undefined : { ...view, migratesOnSave };
}
interface PolicyChange { what: string; before: string; after: string; effects: string[] }
function changesOf(value: unknown): PolicyChange[] | undefined {
  if (!Array.isArray(value) || value.length > 32) return undefined;
  const changes: PolicyChange[] = [];
  for (const entry of value) {
    if (!plain(entry) || !exactly(entry, ["what", "before", "after", "effects"]) || !line(entry["what"]) || !line(entry["before"]) || !line(entry["after"])) return undefined;
    const effects = entry["effects"];
    if (!Array.isArray(effects) || effects.length > 8 || !effects.every(line)) return undefined;
    changes.push({ what: entry["what"], before: entry["before"], after: entry["after"], effects: effects.slice() });
  }
  return changes;
}
/** Code's preview, `{ preview: { revision, before, after, changes }, lessSafe }`. */
export function previewOf(value: unknown): (Plain & { revision: number; before: PolicyView; after: PolicyView; changes: PolicyChange[]; lessSafe: boolean }) | undefined {
  if (!plain(value) || !plain(value["preview"])) return undefined;
  const preview = value["preview"];
  if (!exactly(preview, ["revision", "before", "after", "changes"]) || !whole(preview["revision"])) return undefined;
  const before = policyViewOf(preview["before"]), after = policyViewOf(preview["after"]), changes = changesOf(preview["changes"]);
  if (before === undefined || after === undefined || changes === undefined) return undefined;
  return { revision: preview["revision"], before, after, changes, lessSafe: value["lessSafe"] === true };
}

/** The browser's draft, checked, as Code's ModelPolicyDraft; undefined when it is not a change this page makes. A pin is `null` ("Let Rovara pick") or a model name with an optional owner's accept. */
export function policyDraftOf(body: unknown): Plain | undefined {
  if (!plain(body) || tooLarge(body) || !only(body, ["expectedRevision", "rules", "pins"]) || !whole(body["expectedRevision"]) || !plain(body["pins"])) return undefined;
  const draft: Plain = { expectedRevision: body["expectedRevision"] };
  if (body["rules"] !== undefined) {
    const rules = rulesOf(body["rules"]);
    if (rules === undefined) return undefined;
    draft["rules"] = rules;
  }
  const pins: Plain = {};
  for (const [job, pin] of Object.entries(body["pins"])) {
    if (!isJob(job)) return undefined;
    if (pin === null) { pins[job] = null; continue; }
    if (!plain(pin) || !only(pin, ["model", "accept"]) || !isModelName(pin["model"])) return undefined;
    if (pin["accept"] !== undefined && pin["accept"] !== true) return undefined;
    pins[job] = { model: modelIdentityOf(pin["model"]), ...(pin["accept"] === true ? { accept: true } : {}) };
  }
  draft["pins"] = pins;
  return draft;
}

/** Code's refusal of the model policy routes. A 404 means this Code does not serve them: "not available yet". */
export function modelPolicyRefusal(error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  if (error.status === 404) return A.notYet;
  const code = plain(error.body) && plain(error.body["error"]) ? error.body["error"]["code"] : undefined;
  if (code === "CHANGE_STALE") return A.stale;
  const shown = engineRefusal(error);
  if (shown !== undefined) return shown;
  if (error.status === 403) return A.notAdmin;
  if (error.status === 409) return A.stale;
  if (error.status === 400) return A.invalid;
  return A.unavailable;
}
/** Code's refusal of the test route: its own sentence (a closed list on its side), else fixed words. */
export function testModelRefusal(error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  if (error.status === 404) return A.testNotYet;
  const shown = engineRefusal(error);
  if (shown !== undefined) return shown;
  if (error.status === 403) return A.testNotAdmin;
  if (error.status === 400) return A.testInvalid;
  return A.testUnavailable;
}

type Got = { value: unknown } | { refusal: RouteAnswer };
async function askCode(context: RouteContext, path: string, init: { method: string; body?: unknown }, refusal: (error: CodeError) => RouteAnswer): Promise<Got> {
  try {
    return { value: await context.client.json<unknown>(context.session, path, init) };
  } catch (error) {
    if (error instanceof CodeError) return { refusal: refusal(error) };
    throw error;
  }
}

async function readPolicy(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  const got = await askCode(context, MODEL_POLICY_CODE_PATH, { method: "GET" }, modelPolicyRefusal);
  if ("refusal" in got) return got.refusal;
  const current = policyCurrentOf(got.value);
  return current === undefined ? A.unavailable : { status: 200, body: { ...current, canChange: isCompanyAdmin(who.companyRole) } };
}

async function previewPolicy(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  const draft = policyDraftOf(context.body);
  if (draft === undefined) return A.invalid;
  const got = await askCode(context, `${MODEL_POLICY_PREVIEW_CODE_PATH}?draft=${encodeURIComponent(JSON.stringify(draft))}`, { method: "GET" }, modelPolicyRefusal);
  if ("refusal" in got) return got.refusal;
  const preview = previewOf(got.value);
  return preview === undefined ? A.unavailable : { status: 200, body: preview };
}

async function savePolicy(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  // The role first (as Code does): a plain member learns nothing more, and Code is not asked.
  if (!isCompanyAdmin(who.companyRole)) return A.notAdmin;
  const draft = policyDraftOf(context.body);
  if (draft === undefined) return A.invalid;
  const got = await askCode(context, MODEL_POLICY_CODE_PATH, { method: "PUT", body: draft }, modelPolicyRefusal);
  if ("refusal" in got) return got.refusal;
  const saved = got.value;
  if (!plain(saved) || saved["ok"] !== true || !whole(saved["revision"])) return A.unavailable;
  const changes = saved["changes"] === undefined ? [] : changesOf(saved["changes"]);
  return changes === undefined ? A.unavailable : { status: 200, body: { ok: true, revision: saved["revision"], lessSafe: saved["lessSafe"] === true, changes } };
}

const TEST_PROVIDERS = ["openai", "anthropic", "openrouter"] as const;
const CONFIRM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
const RESULT_WORD = /^[a-z_]{1,40}$/u;
const micros = (value: unknown): value is number => whole(value, 1_000_000_000);
const usd = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000;

/** Code's answer to a test request, as the app reads it: the cost to confirm, the result, a refusal word, or a moved price. Anything else is not Code's answer. */
export function testModelAnswerOf(value: unknown): Plain | undefined {
  if (!plain(value)) return undefined;
  const { state } = value;
  if (state === "preview") {
    if (!(TEST_PROVIDERS as readonly unknown[]).includes(value["provider"]) || typeof value["model"] !== "string" || !isModelName(value["model"]) || !micros(value["maxCostMicros"]) || !usd(value["maxCostUsd"])) return undefined;
    if (typeof value["confirmId"] !== "string" || !CONFIRM_ID.test(value["confirmId"]) || !instant(value["validUntil"]) || !line(value["note"])) return undefined;
    return { state, provider: value["provider"], model: value["model"], maxCostMicros: value["maxCostMicros"], maxCostUsd: value["maxCostUsd"], confirmId: value["confirmId"], validUntil: value["validUntil"], note: value["note"] };
  }
  if (state === "done") {
    if (!(TEST_PROVIDERS as readonly unknown[]).includes(value["provider"]) || typeof value["model"] !== "string" || !isModelName(value["model"]) || typeof value["passed"] !== "boolean" || typeof value["result"] !== "string" || !RESULT_WORD.test(value["result"]) || !micros(value["costMicros"]) || !usd(value["costUsd"])) return undefined;
    return { state, provider: value["provider"], model: value["model"], passed: value["passed"], result: value["result"], costMicros: value["costMicros"], costUsd: value["costUsd"] };
  }
  if (state === "refused") {
    if (typeof value["reason"] !== "string" || !RESULT_WORD.test(value["reason"])) return undefined;
    return { state, reason: value["reason"], ...(micros(value["maxCostMicros"]) && usd(value["maxCostUsd"]) ? { maxCostMicros: value["maxCostMicros"], maxCostUsd: value["maxCostUsd"] } : {}) };
  }
  if (state === "price_changed") {
    if (!micros(value["maxCostMicros"]) || !usd(value["maxCostUsd"])) return undefined;
    return { state, maxCostMicros: value["maxCostMicros"], maxCostUsd: value["maxCostUsd"] };
  }
  return undefined;
}

/** The browser's request, checked: a model to show the cost of, or the one confirm of a cost it was shown. */
function testRequestOf(body: unknown): Plain | undefined {
  if (!plain(body) || tooLarge(body)) return undefined;
  if (exactly(body, ["confirm"])) return typeof body["confirm"] === "string" && CONFIRM_ID.test(body["confirm"]) ? { confirm: body["confirm"] } : undefined;
  if (!exactly(body, ["provider", "model"]) || typeof body["model"] !== "string" || !isModelName(body["model"])) return undefined;
  const provider = body["provider"];
  return (TEST_PROVIDERS as readonly unknown[]).includes(provider) ? { provider, model: body["model"] } : undefined;
}

async function testModel(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  // The role first: a plain member learns nothing more, and Code is not asked.
  if (!isCompanyAdmin(who.companyRole)) return A.testNotAdmin;
  const asked = testRequestOf(context.body);
  if (asked === undefined) return A.testInvalid;
  const got = await askCode(context, TEST_MODEL_CODE_PATH, { method: "POST", body: asked }, testModelRefusal);
  if ("refusal" in got) return got.refusal;
  const read = testModelAnswerOf(got.value);
  return read === undefined ? A.testUnavailable : { status: 200, body: read };
}

/** Added to the route table (routes.ts): Code answers them, so they need no company backend in Cloud. */
export const MODEL_POLICY_ROUTES: Route[] = [
  { method: "GET", path: /^\/org\/model-policy$/u, answer: readPolicy },
  { method: "POST", path: /^\/org\/model-policy\/preview$/u, answer: previewPolicy },
  { method: "PUT", path: /^\/org\/model-policy$/u, answer: savePolicy },
  { method: "POST", path: /^\/org\/test-model$/u, answer: testModel },
];
