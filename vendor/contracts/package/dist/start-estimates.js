import { estimateWords, planningEstimateWords } from "./money-words.js";
const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype ? v : undefined;
const exact = (v, keys) => Object.keys(v).sort().join(" ") === keys.split(" ").sort().join(" ");
const text = (v) => typeof v === "string" && v.length > 0 && v.length <= 2048;
const natural = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const time = (v) => typeof v === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/u.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v;
const word = (v, words) => words.split(" ").includes(v);
const scope = (v) => word(v, "engine_task project_task engine_day gateway_task project_month person_month company_month purpose_month");
const field = (v, valid) => { const f = record(v); return f !== undefined && (f.state === "available" ? exact(f, "state value") && valid(f.value) : exact(f, "state reason") && f.state === "unavailable" && word(f.reason, "not_measured missing_price unreadable restricted legacy_data not_applicable")); };
const shape = (v, keys, valid) => { const r = record(v); return r !== undefined && exact(r, keys) && valid(r); };
const range = (v) => shape(v, "lowMicros highMicros", r => natural(r.lowMicros) && natural(r.highMicros) && r.lowMicros <= r.highMicros);
const fraction = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1;
const basis = (v) => shape(v, "kind defaultVersion samples effectiveSamples newestSampleAt modelPriced confidence interval", b => word(b.kind, "default history blended") && field(b.defaultVersion, text) && natural(b.samples) && typeof b.effectiveSamples === "number" && Number.isFinite(b.effectiveSamples) && b.effectiveSamples >= 0 && b.effectiveSamples <= b.samples && field(b.newestSampleAt, time) && typeof b.modelPriced === "boolean" && word(b.confidence, "low medium high") && field(b.interval, x => shape(x, "lowQuantile highQuantile targetCoverage observedCoverage validationSamples", i => fraction(i.lowQuantile) && fraction(i.highQuantile) && i.lowQuantile < i.highQuantile && fraction(i.targetCoverage) && field(i.observedCoverage, fraction) && natural(i.validationSamples))));
const model = (v) => shape(v, "provider modelId", r => text(r.provider) && text(r.modelId));
const source = (v) => shape(v, "kind id name provider connectionRevision", r => word(r.kind, "rovara_ai company_key") && [r.id, r.name, r.provider, r.connectionRevision].every(text));
const price = (v) => shape(v, "authority version hash fetchedAt", r => word(r.authority, "gateway local_provider") && text(r.version) && text(r.hash) && time(r.fetchedAt));
const stage = (v) => shape(v, "stage optional included range basis model source price", s => text(s.stage) && typeof s.optional === "boolean" && typeof s.included === "boolean" && field(s.range, range) && basis(s.basis) && field(s.model, model) && field(s.source, source) && field(s.price, price));
const limit = (v) => shape(v, "scope maximumMicros availableMicros heldMicros resetAt", l => scope(l.scope) && [l.maximumMicros, l.availableMicros, l.heldMicros].every(f => field(f, natural)) && field(l.resetAt, time));
const binding = (v) => v === null || shape(v, record(v)?.bindingScope === undefined ? "scope blocked" : "scope blocked bindingScope", b => b.scope === "RESTRICTED" && (b.bindingScope === undefined || scope(b.bindingScope)) && (typeof b.blocked === "boolean" || b.blocked === null)) || shape(v, "scope appliesAt requiredMicros availableMicros blocked reason", b => scope(b.scope) && word(b.appliesAt, "start next_call task_total") && field(b.requiredMicros, natural) && natural(b.availableMicros) && (typeof b.blocked === "boolean" || b.blocked === null) && word(b.reason, "tightest_known held exhausted overrun") && (b.appliesAt !== "next_call" || (record(b.requiredMicros)?.state === "unavailable" && b.blocked === null)));
function pathQuote(v) {
    const raw = record(v);
    const bound = record(record(raw?.firstBindingLimit)?.value);
    if (bound?.scope === "RESTRICTED") {
        return shape(v, "path scope range taskMaximumMicros limitCoverage firstBindingLimit notices", q => word(q.path, "QUICK FULL") && word(q.scope, "whole_task planning") && field(q.range, range) && field(q.taskMaximumMicros, natural) && word(q.limitCoverage, "complete partial") && field(q.firstBindingLimit, b => record(b)?.scope === "RESTRICTED" && binding(b)) && Array.isArray(q.notices) && q.notices.length <= 5 && q.notices.every(n => word(n, "path_may_escalate legacy_dollar_default optional_cost_unavailable compute_excluded limits_partial")) && (q.limitCoverage !== "partial" || q.notices.includes("limits_partial")));
    }
    if (!shape(v, "path scope range basis stages planningAllowanceMicros initialHoldMicros limits limitCoverage firstBindingLimit notices", q => word(q.path, "QUICK FULL") && word(q.scope, "whole_task planning") && field(q.range, range) && basis(q.basis) && Array.isArray(q.stages) && q.stages.length > 0 && q.stages.length <= 32 && q.stages.every(stage) && field(q.planningAllowanceMicros, natural) && field(q.initialHoldMicros, natural) && Array.isArray(q.limits) && q.limits.length <= 8 && q.limits.every(limit) && word(q.limitCoverage, "complete partial") && field(q.firstBindingLimit, binding) && Array.isArray(q.notices) && q.notices.length <= 5 && q.notices.every(n => word(n, "path_may_escalate legacy_dollar_default optional_cost_unavailable compute_excluded limits_partial"))))
        return false;
    const q = v;
    if (new Set(q.limits.map(l => l.scope)).size !== q.limits.length || new Set(q.stages.map(s => s.stage)).size !== q.stages.length)
        return false;
    if (q.limitCoverage === "partial" && (q.firstBindingLimit.state === "available" && q.firstBindingLimit.value === null || !q.notices.includes("limits_partial")))
        return false;
    const fullBound = q.firstBindingLimit.state === "available" ? q.firstBindingLimit.value : undefined;
    if (fullBound != null && (fullBound.scope === "RESTRICTED" || !q.limits.some(l => l.scope === fullBound.scope)))
        return false;
    if (q.initialHoldMicros.state === "available" && q.planningAllowanceMicros.state === "available" && q.initialHoldMicros.value > q.planningAllowanceMicros.value)
        return false;
    if (q.range.state === "available") {
        const included = q.stages.filter(s => s.included);
        if (included.some(s => s.range.state !== "available"))
            return false;
        const sum = (key) => included.reduce((n, s) => n + (s.range.state === "available" ? s.range.value[key] : 0), 0);
        if (sum("lowMicros") !== q.range.value.lowMicros || sum("highMicros") !== q.range.value.highMicros)
            return false;
    }
    return true;
}
export function parsePreviewRequestV2(raw) {
    const r = record(raw);
    if (r === undefined || r.quoteVersion !== 2 || Object.keys(r).some(k => !["requestId", "quoteVersion", "inputText", "options", "scopeLabels"].includes(k)))
        return undefined;
    if (r.scopeLabels !== undefined && r.scopeLabels !== true)
        return undefined;
    if (r.requestId !== undefined && !(typeof r.requestId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u.test(r.requestId)))
        return undefined;
    if (r.inputText !== undefined && !(typeof r.inputText === "string" && r.inputText.length <= 4000))
        return undefined;
    if (r.options !== undefined) {
        const o = record(r.options);
        if (o === undefined || Object.keys(o).some(k => !["designReview", "secondReview", "eval"].includes(k) || typeof o[k] !== "boolean"))
            return undefined;
    }
    return structuredClone(r);
}
export function parsePreviewV2(raw) {
    if (!shape(raw, "quoteVersion kind orgId project quoteId asOf expiresAt inputsDigest policyRevision currency options", q => q.quoteVersion === 2 && q.kind === "comparison" && typeof q.orgId === "string" && /^org_[0-9a-z]{20}$/u.test(q.orgId) && typeof q.project === "string" && /^[a-z][a-z0-9-]{0,62}$/u.test(q.project) && text(q.quoteId) && time(q.asOf) && time(q.expiresAt) && Date.parse(q.expiresAt) > Date.parse(q.asOf) && typeof q.inputsDigest === "string" && /^[0-9a-f]{64}$/u.test(q.inputsDigest) && text(q.policyRevision) && q.currency === "USD" && Array.isArray(q.options) && q.options.length === 2 && q.options.every(pathQuote) && record(q.options[0])?.path === "QUICK" && record(q.options[1])?.path === "FULL"))
        return undefined;
    return structuredClone(raw);
}
/** Member view: only this task's range and per-task maximum carry figures.
 * Remaining amounts, holds, history and planning exposure never leave this boundary.
 * Idempotent so Cloud can restrict full and already-restricted Code quotes alike.
 */
export function restrictPreviewV2(quote) {
    const options = quote.options.map((q) => {
        const binding = q.firstBindingLimit.state === "available" ? q.firstBindingLimit.value : undefined;
        const maxima = "limits" in q ? q.limits.filter(l => ["engine_task", "project_task", "gateway_task"].includes(l.scope)).flatMap(l => l.maximumMicros.state === "available" ? [l.maximumMicros.value] : []) : [];
        return {
            path: q.path, scope: q.scope, range: structuredClone(q.range),
            taskMaximumMicros: "taskMaximumMicros" in q ? structuredClone(q.taskMaximumMicros) : maxima.length > 0 ? { state: "available", value: Math.min(...maxima) } : { state: "unavailable", reason: "not_applicable" },
            limitCoverage: q.limitCoverage,
            firstBindingLimit: { state: "available", value: { scope: "RESTRICTED", blocked: binding === null && q.limitCoverage === "complete" ? false : binding?.blocked ?? null, ...(binding == null ? {} : binding.scope === "RESTRICTED" ? (binding.bindingScope === undefined ? {} : { bindingScope: binding.bindingScope }) : { bindingScope: binding.scope }) } },
            notices: [...q.notices],
        };
    });
    return { ...structuredClone(quote), options: options };
}
/**
 * Whether an option's range prices the planning stages alone: a quote that labels it (`scope: "planning"`), or one whose stage list shows a stage that is not optional and not included (a Full path's build, test and review, priced from
 * the plan later). A member's restricted quote carries no stages, so only its label says it.
 */
export const quotePlanningOnly = (option) => option.scope === "planning" || (option.stages ?? []).some((stage) => !stage.optional && !stage.included);
/**
 * The words a Start box shows for an option's range: "Planning: up to $X" for a range that prices planning alone (so a Full path is never read as cheaper than a Quick path whose range is the whole task), "about $A to $B" otherwise.
 * Undefined when the range is not known.
 */
export function startQuoteWords(option) {
    if (option.range.state !== "available")
        return undefined;
    const { lowMicros, highMicros } = option.range.value;
    return quotePlanningOnly(option) ? planningEstimateWords(highMicros / 1_000_000) : estimateWords(lowMicros / 1_000_000, highMicros / 1_000_000);
}
