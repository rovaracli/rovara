// What ONE company can reach through its own connected sources (model combinations design 2026-12-07, section 4): the snapshot the gateway keeps per company, and the facts the model proposal reads from it.
//
// The gateway builds a snapshot with the company's own key or role (never Rovara's) and stores it with the time it was taken; Code's broker reads it through a signed service call. Both ends import this
// module, so the shape and the plain-word messages are written once. Nothing here is secret: a snapshot names models, prices and states. It never holds a key, a role ARN, an account id or an address.
//
// The proposal rule itself (Strong, Fast, step up, cheaper) is NOT here: it belongs to the setup lane (`proposeSlots`). This module only says which models the company can call now, what each costs on
// Rovara's own call mix, and why a model is not usable (steps A and B of the rule: facts only).
import { record, whole } from "./model-gateway-token.js";
export const REACHABLE_VERSION = 1;
/** The source kinds a company connects (the gateway's AI_SOURCE_KINDS). */
export const REACHABLE_SOURCES = ["anthropic", "openai", "openrouter", "bedrock", "endpoint"];
export const isReachableSource = (value) => REACHABLE_SOURCES.includes(value);
/** A snapshot is read as current for a day; a read after that refreshes it (the cadence of the design: lists and access daily). */
export const REACHABLE_REFRESH_AFTER_MS = 24 * 60 * 60_000;
/** A snapshot that holds a source that could not be read, or checks cut short by the time limit, is read as current for this long only (the cadence retried sooner). */
export const REACHABLE_RETRY_AFTER_MS = 60 * 60_000;
/** The words a company sees when its day's model checks are used up: no error, only when they continue. */
export const REACHABLE_CHECKS_TOMORROW = "Rovara checks models again tomorrow.";
/** A model's tool-call and structured-output check is made again after a week (the design's "probes weekly"). */
export const REACHABLE_PROBE_AGAIN_AFTER_MS = 7 * 24 * 60 * 60_000;
/** The most models one snapshot holds (the stored item stays far under DynamoDB's 400 KB). */
export const REACHABLE_MODELS_MAX = 200;
/** Why a model is not usable now, as a fixed word. Each has plain words (`reachableMessage`). */
export const REACHABLE_REASONS = [
    "not_switched_on", "not_in_region", "blocked_by_account", "limited_access", "needs_account_setting", "not_in_role",
    "key_cannot_use", "provider_settings", "retired", "session_problem",
];
/** Why a whole source could not be read, as a fixed word. */
export const SOURCE_REASONS = ["role_needs_update", "key_refused", "list_unavailable", "role_refused", "no_models", "not_switched_on_here", "key_cannot_list"];
export const SOURCE_STATES = ["ok", "needs_attention", "failed", "not_connected"];
/** The three actions the company's Rovara role needs for the model list (the statement the role template carries, bedrock-byo.ts). */
export const BEDROCK_DISCOVERY_ACTIONS = ["bedrock:ListFoundationModels", "bedrock:ListInferenceProfiles", "bedrock:GetFoundationModelAvailability"];
/** The words for a model that is not usable now (AWS removed the Model access page: a third-party model is opened once in the model catalog). */
export function reachableMessage(reason, facts) {
    const m = facts.model;
    const region = facts.region === undefined ? "your Region" : `Region ${facts.region}`;
    switch (reason) {
        case "not_switched_on": return `${m} is not switched on in your AWS account. Open it once in the Amazon Bedrock model catalog (${region}) with a role that may subscribe in AWS Marketplace. It can take up to 15 minutes. Then press Check again.`;
        case "not_in_region": return `${m} is not offered in ${region}. It may be offered through another routing. Choose another model, or allow global routing in AI and spending.`;
        case "blocked_by_account": return `Your AWS account's rules stop Rovara from calling ${m}. Ask your AWS administrator to allow it for the role ${facts.role ?? "Rovara uses"}.`;
        case "limited_access": return `${m} is open only to AWS customers that AWS has approved. Ask your AWS contact, or choose another model.`;
        case "needs_account_setting": return `${m} needs a setting on your AWS account first. See the model's page in Amazon Bedrock.`;
        case "not_in_role": return `${m} is available in your AWS account, but the Rovara role does not allow it yet. Add it in AI and spending, then run the set-up command again.`;
        case "key_cannot_use": return `Your key cannot use ${m}. Allow it for this key's project or workspace with the provider, or choose another model.`;
        case "provider_settings": return `Your OpenRouter settings do not allow ${m} (your account's provider or privacy settings exclude it). Change them at openrouter.ai, or choose another model.`;
        case "retired": return `${m} has been shut down by its maker. Choose another model.`;
        case "session_problem": return `AWS refused the call to ${m} before it reached the model, so the problem is the role session, not the model. Check the Rovara role and its trust settings in AWS, then press Check again.`;
    }
}
/** The words for a source that could not be read. `role_needs_update` names the exact statement to add to the role. */
export function sourceMessage(reason) {
    switch (reason) {
        case "role_needs_update": return `Update your Rovara role. It was made before Rovara could list the models in your AWS account. Add one statement to the role: allow ${BEDROCK_DISCOVERY_ACTIONS.join(", ")} on all resources (or run the set-up command again, which does it). Until then Rovara offers only the models you already chose.`;
        case "key_refused": return "The provider did not accept this key. Check that it is active, then press Check again.";
        case "list_unavailable": return "The provider did not answer just now. Press Check again in a few minutes.";
        case "role_refused": return "AWS refused the Rovara role. Check the role and its trust settings in AWS, then press Check again.";
        case "no_models": return "The source answered, but none of the models it lists can be used for coding work.";
        case "not_switched_on_here": return "This kind of source is not switched on for this install.";
        case "key_cannot_list": return "This key cannot list models (it may be a restricted key without read access to Models). Rovara shows the models it already knows for this provider and checks each one with a real call. To see every model, allow this key to read Models, then press Check again.";
    }
}
// ---- Prices on Rovara's own call mix ----
/** One Rovara call, in tokens: about 4K fresh input, 40K cached input, 4K cache write and 1.2K output (the broker's own CALL_MIX, pinned equal by a test). */
export const CALL_MIX_TOKENS = Object.freeze({ input: 4_000, output: 1_200, cacheRead: 40_000, cacheWrite: 4_000 });
/**
 * Whether calls to this model get a cache discount: Claude on the Anthropic key or Bedrock InvokeModel, and every OpenAI or OpenRouter model (they cache on their own and report `cached_tokens`). The broker's
 * `modelHasPromptCache`, pinned equal by a test; this package cannot import the broker's contracts. Other Bedrock models and own endpoints get none.
 */
export const reachableHasPromptCache = (model) => model.source === "openai" || model.source === "openrouter" || ((model.source === "anthropic" || model.source === "bedrock") && /(?:^|\.)claude-/iu.test(model.id));
/**
 * The price of one call on that mix, in micro-dollars. A model with no cached-input price pays its input price on the cached tokens; one with no cache-write price pays its input price on the write
 * tokens (design 2.3). A model named (`model`) that has no prompt cache pays its input price on both, whatever cache prices its list shows. Never negative; a model with no price has none.
 */
export function callPriceMicros(prices, model) {
    const cached = model === undefined || reachableHasPromptCache(model);
    const read = cached ? prices.cacheReadMicrosPerMTok ?? prices.inputMicrosPerMTok : prices.inputMicrosPerMTok;
    const write = cached ? prices.cacheWriteMicrosPerMTok ?? prices.inputMicrosPerMTok : prices.inputMicrosPerMTok;
    const total = CALL_MIX_TOKENS.input * prices.inputMicrosPerMTok + CALL_MIX_TOKENS.output * prices.outputMicrosPerMTok + CALL_MIX_TOKENS.cacheRead * read + CALL_MIX_TOKENS.cacheWrite * write;
    return Math.round(total / 1_000_000);
}
// ---- Steps A and B of the proposal rule: which models can be proposed, and what each costs ----
export const PROPOSAL_SHUTDOWN_DAYS = 60;
export const PROPOSAL_MIN_CONTEXT_TOKENS = 200_000;
const DAY_MS = 86_400_000;
export const DROP_WHY = ["unavailable", "unchecked_access", "no_price", "tool_failed", "tool_unchecked", "no_structured_output", "shuts_down_soon", "context_too_small", "dearer_twin"];
const whyNot = (model, nowMs) => {
    if (model.availability.state === "unavailable")
        return "unavailable";
    if (model.availability.state !== "ready")
        return "unchecked_access";
    if (model.prices === undefined)
        return "no_price";
    if (model.toolUse === "failed")
        return "tool_failed";
    if (model.toolUse !== "passed")
        return "tool_unchecked";
    if (model.structuredOutput === "none" || model.structuredOutput === "unchecked")
        return "no_structured_output";
    if (model.shutsDownAt !== undefined && model.shutsDownAt - nowMs <= PROPOSAL_SHUTDOWN_DAYS * DAY_MS)
        return "shuts_down_soon";
    if (model.contextTokens !== undefined && model.contextTokens < PROPOSAL_MIN_CONTEXT_TOKENS)
        return "context_too_small";
    return undefined;
};
/** A model that passed the facts, as a candidate with its price on Rovara's call mix. */
function candidateOf(model) {
    return {
        source: model.source, name: model.name, id: model.id, identity: model.identity, prices: model.prices, callPriceMicros: callPriceMicros(model.prices, model), structuredOutput: model.structuredOutput,
        ...(model.displayName === undefined ? {} : { displayName: model.displayName }), ...(model.maker === undefined ? {} : { maker: model.maker }),
        ...(model.launchedAt === undefined ? {} : { launchedAt: model.launchedAt }), ...(model.contextTokens === undefined ? {} : { contextTokens: model.contextTokens }),
        ...(model.maxOutputTokens === undefined ? {} : { maxOutputTokens: model.maxOutputTokens }), ...(model.routing === undefined ? {} : { routing: model.routing }),
    };
}
/**
 * The models the proposal rule may choose from, from facts only (steps A and B of the design): a model is dropped when the company cannot call it now, it has no exact price, it failed the tool-call check
 * or did not fill a required shape, it shuts down within 60 days, or its context is under 200K tokens. One price per model on Rovara's call mix; a model reached through two sources keeps the cheaper.
 * The order is stable (dearest first, then name), so a rule built on it is repeatable. No ratings, no model names.
 */
export function proposalInput(snapshot, nowMs) {
    const dropped = [];
    const best = new Map();
    for (const model of snapshot.models) {
        const why = whyNot(model, nowMs);
        if (why !== undefined || model.prices === undefined) {
            dropped.push({ source: model.source, name: model.name, why: why ?? "no_price" });
            continue;
        }
        const candidate = candidateOf({ ...model, prices: model.prices });
        const twin = best.get(model.identity);
        if (twin === undefined || candidate.callPriceMicros < twin.callPriceMicros) {
            if (twin !== undefined)
                dropped.push({ source: twin.source, name: twin.name, why: "dearer_twin" });
            best.set(model.identity, candidate);
        }
        else
            dropped.push({ source: candidate.source, name: candidate.name, why: "dearer_twin" });
    }
    const candidates = [...best.values()].sort((a, b) => b.callPriceMicros - a.callPriceMicros || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    return { candidates, dropped };
}
// ---- The wire: strict reading of a snapshot (the store and the broker both read it) ----
const text = (value, max) => typeof value === "string" && value.length >= 1 && value.length <= max && ![...value].some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127);
const rate = (value) => whole(value) && value >= 1 && value <= 1_000_000_000_000;
const COMPANY_ID = /^org_[0-9a-z]{20}$/u;
const FACT = new Set(["passed", "failed", "unchecked"]);
const STRUCTURED = new Set(["strict", "tool", "none", "unchecked"]);
function pricesOf(value) {
    if (value === undefined)
        return undefined;
    const p = record(value);
    if (p === undefined || !rate(p.inputMicrosPerMTok) || !rate(p.outputMicrosPerMTok) || !["list", "endpoint_dearest", "typed", "gateway"].includes(p.basis))
        return false;
    if ((p.cacheReadMicrosPerMTok !== undefined && !rate(p.cacheReadMicrosPerMTok)) || (p.cacheWriteMicrosPerMTok !== undefined && !rate(p.cacheWriteMicrosPerMTok)))
        return false;
    return { inputMicrosPerMTok: p.inputMicrosPerMTok, outputMicrosPerMTok: p.outputMicrosPerMTok, basis: p.basis,
        ...(p.cacheReadMicrosPerMTok === undefined ? {} : { cacheReadMicrosPerMTok: p.cacheReadMicrosPerMTok }), ...(p.cacheWriteMicrosPerMTok === undefined ? {} : { cacheWriteMicrosPerMTok: p.cacheWriteMicrosPerMTok }) };
}
const TEXT_KEYS = ["displayName", "maker", "checkedVersion", "routing"];
const WHOLE_KEYS = ["contextTokens", "maxOutputTokens", "launchedAt", "shutsDownAt", "checkedAt"];
/** A stored availability, or undefined when it is not one this release can read. */
function availabilityOf(value) {
    const availability = record(value);
    if (availability === undefined || !["ready", "unavailable", "unchecked"].includes(availability.state))
        return undefined;
    if (availability.reason !== undefined && !REACHABLE_REASONS.includes(availability.reason))
        return undefined;
    if (availability.message !== undefined && !text(availability.message, 800))
        return undefined;
    return { state: availability.state, ...(availability.reason === undefined ? {} : { reason: availability.reason }), ...(availability.message === undefined ? {} : { message: availability.message }) };
}
/** The optional text and whole-number fields a stored model carries, each only when present and well formed; undefined when one present is not. */
function optionalFieldsOf(m) {
    const out = {};
    for (const key of TEXT_KEYS)
        if (m[key] !== undefined) {
            if (!text(m[key], 300))
                return undefined;
            out[key] = m[key];
        }
    for (const key of WHOLE_KEYS)
        if (m[key] !== undefined) {
            if (!whole(m[key]))
                return undefined;
            out[key] = m[key];
        }
    return out;
}
/** One model as stored, or undefined when it is not a model this release can read (the whole snapshot is then not read: never a partial list that looks complete). */
export function parseReachableModel(value) {
    const m = record(value);
    if (m === undefined || !isReachableSource(m.source) || !text(m.name, 200) || !text(m.id, 300) || !text(m.identity, 300))
        return undefined;
    const availability = availabilityOf(m.availability);
    const prices = pricesOf(m.prices);
    if (availability === undefined || prices === false || !FACT.has(m.toolUse) || !STRUCTURED.has(m.structuredOutput))
        return undefined;
    const optional = optionalFieldsOf(m);
    if (optional === undefined)
        return undefined;
    return {
        source: m.source, name: m.name, id: m.id, identity: m.identity, availability, toolUse: m.toolUse, structuredOutput: m.structuredOutput,
        ...(prices === undefined ? {} : { prices }), ...optional,
    };
}
function parseStatus(value) {
    const s = record(value);
    if (s === undefined || !isReachableSource(s.source) || !SOURCE_STATES.includes(s.state) || !whole(s.checkedAt) || !whole(s.models))
        return undefined;
    if (s.reason !== undefined && !SOURCE_REASONS.includes(s.reason))
        return undefined;
    if (s.message !== undefined && !text(s.message, 800))
        return undefined;
    if (s.region !== undefined && !text(s.region, 40))
        return undefined;
    return { source: s.source, state: s.state, checkedAt: s.checkedAt, models: s.models,
        ...(s.reason === undefined ? {} : { reason: s.reason }), ...(s.message === undefined ? {} : { message: s.message }), ...(s.region === undefined ? {} : { region: s.region }) };
}
/** A snapshot as stored or sent: exactly this shape, or undefined. A newer version, an unknown source or reason, or one unreadable model leaves the whole thing unread. */
export function parseReachableSnapshot(value) {
    const s = record(value);
    if (s === undefined || s.v !== REACHABLE_VERSION || typeof s.companyId !== "string" || !COMPANY_ID.test(s.companyId) || !whole(s.takenAt) || !Array.isArray(s.sources) || !Array.isArray(s.models))
        return undefined;
    if (s.sources.length > REACHABLE_SOURCES.length || s.models.length > REACHABLE_MODELS_MAX)
        return undefined;
    if (s.staleAfterMs !== undefined && !(whole(s.staleAfterMs) && s.staleAfterMs >= 60_000 && s.staleAfterMs <= REACHABLE_REFRESH_AFTER_MS))
        return undefined;
    if (s.notice !== undefined && !text(s.notice, 200))
        return undefined;
    const sources = s.sources.map(parseStatus);
    const models = s.models.map(parseReachableModel);
    if (sources.some((x) => x === undefined) || models.some((x) => x === undefined))
        return undefined;
    return { v: REACHABLE_VERSION, companyId: s.companyId, takenAt: s.takenAt, sources: sources, models: models,
        ...(s.staleAfterMs === undefined ? {} : { staleAfterMs: s.staleAfterMs }), ...(s.notice === undefined ? {} : { notice: s.notice }) };
}
/** Whether a snapshot is older than the refresh cadence (a day, or its own shorter `staleAfterMs`), or has none. */
export const reachableStale = (snapshot, nowMs) => snapshot === undefined || nowMs - snapshot.takenAt >= (snapshot.staleAfterMs ?? REACHABLE_REFRESH_AFTER_MS) || snapshot.takenAt > nowMs + 60_000;
