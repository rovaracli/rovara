// TE-F10 (M2, 0.5.20): old vs new prompt outputs on the same inputs, side by side, judged by an independent judge. This file holds the types, the choice of cases (seeded, deterministic), the pairing rules, the table of when the layer is
// on, and the eval-set case source. The runner is `side-by-side-run.ts`, the judge's input and answer rules are `side-by-side-judge.ts`, the two renderings are `side-by-side-render.ts`.
//
// A side-by-side result is NEVER proof that a change works: it shows what two prompts said and what an independent reader made of them. It carries no trust class and no proof basis, and its check kind (`prompt_side_by_side`) does not count toward the
// proof (check-kinds.ts). Pure and browser-safe apart from the hash: no clock, no randomness, no file, no network. No callers yet.
import { createHash } from "node:crypto";
import { modelOfBody } from "./model-egress/cost.js";
import { ModelEgressFrameSchema } from "./model-egress/frame.js";
import { promptChangesNeedSideBySide } from "./prompt-change.js";
export const SIDE_BY_SIDE_SCHEMA_VERSION = 1;
/** The id of the check kind in the registry (`check-kinds.ts`). */
export const SIDE_BY_SIDE_CHECK_KIND = "prompt_side_by_side";
/** The most cases ever compared (a ceiling; the count asked for is data). */
export const SIDE_BY_SIDE_MAX_CASES = 5;
/** The default per-task limit on calls through the product key (two per case, five cases): defence in depth next to the meter's cap. */
export const SIDE_BY_SIDE_DEFAULT_CALL_CAP = 10;
/** The most characters of one answer that are kept (and shown to the judge). */
export const SIDE_BY_SIDE_OUTPUT_MAX_CHARS = 8_000;
/** The most examples a full rendering shows. */
export const SIDE_BY_SIDE_EXAMPLES_MAX = 3;
const CASE_ID_MAX = 200;
/** The most cases a source may OFFER in one run (not the five compared): over it the run is refused, never silently cut. */
export const SIDE_BY_SIDE_OFFER_MAX_ITEMS = 1_000;
/** The most bytes of frames (bodies, paths, queries, headers) a source may offer in one run, before any of them is parsed. */
export const SIDE_BY_SIDE_OFFER_MAX_BYTES = 16 * 1_048_576;
/** The families whose answers the runner can read (`modelOutputText`): a case of any other family is refused before any call. */
export const SIDE_BY_SIDE_FAMILIES = ["gemini", "vertex", "anthropic_messages", "openai_compatible", "cohere"];
/** What the judge concluded, from the NEW prompt's point of view. */
export const SIDE_BY_SIDE_VERDICTS = ["same", "better", "worse", "unclear"];
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
/** Up to `max` cases (never more than five), chosen by a seeded hash of the case id: the same cases for the same seed whatever order they arrive in. A repeated case id counts once. */
export function selectSideBySideCases(cases, options) {
    const max = options.max;
    const limit = typeof max === "number" && Number.isFinite(max) ? Math.min(SIDE_BY_SIDE_MAX_CASES, Math.max(0, Math.floor(max))) : SIDE_BY_SIDE_MAX_CASES;
    const seen = new Set();
    const ranked = [];
    for (const item of cases) {
        if (seen.has(item.caseId))
            continue;
        seen.add(item.caseId);
        ranked.push({ rank: sha256(`${options.seed}\u0000select\u0000${item.caseId}`), item });
    }
    ranked.sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : a.item.caseId < b.item.caseId ? -1 : a.item.caseId > b.item.caseId ? 1 : 0));
    return ranked.slice(0, limit).map((entry) => entry.item);
}
/** Bytes a frame of unknown shape holds, counted cheaply and without parsing it (strings by length, the body by byte length); more than `limit` stops the count early. */
function frameBytes(frame, limit) {
    if (typeof frame !== "object" || frame === null)
        return 0;
    const held = frame;
    let total = held.body instanceof Uint8Array ? held.body.byteLength : 0;
    total += (typeof held.path === "string" ? held.path.length : 0) + (typeof held.query === "string" ? held.query.length : 0);
    if (Array.isArray(held.headers)) {
        for (const header of held.headers) {
            total += 1 + (Array.isArray(header) ? header.reduce((sum, part) => sum + (typeof part === "string" ? part.length : 0), 0) : 0);
            if (total > limit)
                break;
        }
    }
    return total;
}
/** Whether what a source offered is within the total limits (number of cases and bytes of frames). Checked BEFORE any frame is parsed or any case id is hashed. */
export function sideBySideOfferWithinLimits(cases) {
    if (cases.length > SIDE_BY_SIDE_OFFER_MAX_ITEMS)
        return false;
    let total = 0;
    for (const item of cases) {
        total += frameBytes(item?.old, SIDE_BY_SIDE_OFFER_MAX_BYTES) + frameBytes(item?.new, SIDE_BY_SIDE_OFFER_MAX_BYTES);
        if (total > SIDE_BY_SIDE_OFFER_MAX_BYTES)
            return false;
    }
    return true;
}
/** Which answer the judge sees as A: decided by the seed and the case id alone, so it is repeatable and the mapping back is by code. */
export function sideBySideOrder(seed, caseId) {
    return parseInt(sha256(`${seed}\u0000order\u0000${caseId}`).slice(0, 2), 16) % 2 === 0 ? "old_first" : "new_first";
}
/** The model a frame names: in the path for Gemini and Vertex, in the body for the rest (an Azure deployment is named by the path and is the same on both sides). */
export function modelOfFrame(frame, family) {
    if (family === "gemini" || family === "vertex")
        return /\/models\/([^/:?]+)/u.exec(frame.path)?.[1];
    return modelOfBody(frame.body);
}
/**
 * Keeps the cases whose two frames the port would accept and which differ in nothing but the prompt as far as the row and the model go. A case whose sides use different rows or different models is refused, unless the change IS a
 * model change (then the model is the thing under test). Never echoes a frame.
 */
export function pairSideBySideCases(cases, options) {
    const paired = [];
    const refused = [];
    for (const item of cases) {
        const caseId = typeof item?.caseId === "string" ? item.caseId : "";
        const idOk = caseId.length > 0 && caseId.length <= CASE_ID_MAX;
        const family = SIDE_BY_SIDE_FAMILIES.includes(item?.family) ? item.family : undefined;
        const oldFrame = ModelEgressFrameSchema.safeParse(item?.old);
        const newFrame = ModelEgressFrameSchema.safeParse(item?.new);
        if (!idOk || family === undefined || !oldFrame.success || !newFrame.success)
            refused.push({ caseId: idOk ? caseId : "", reason: "bad_frame" });
        else if (oldFrame.data.row !== newFrame.data.row)
            refused.push({ caseId, reason: "different_row" });
        else if (!options.modelChange && modelOfFrame(oldFrame.data, family) !== modelOfFrame(newFrame.data, family))
            refused.push({ caseId, reason: "different_model" });
        else
            paired.push({ caseId, family, old: oldFrame.data, new: newFrame.data });
    }
    return { paired, refused };
}
export const SIDE_BY_SIDE_PRESETS = ["lightweight", "balanced", "careful"];
/** On for Careful projects and the AI pilot, opt-in elsewhere, and only when F4 found a prompt-affecting change (an incomplete report counts as one). Anything that is not exactly the right value is off. */
export function sideBySideIsOn(report, policy) {
    if (!promptChangesNeedSideBySide(report).needed)
        return { on: false, reason: "no_prompt_change" };
    if (policy.preset === "careful")
        return { on: true, reason: "careful" };
    if (policy.aiPilot === true)
        return { on: true, reason: "ai_pilot" };
    if (policy.optIn === true)
        return { on: true, reason: "opt_in" };
    return { on: false, reason: "not_enabled" };
}
const MODEL_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/u;
const encode = (value) => new TextEncoder().encode(JSON.stringify(value));
const JSON_HEADERS = [["content-type", "application/json"]];
/** The frame a client of this family sends for one prompt and one input. Throws on a model name that is not a plain name, so no text reaches a path. */
function generateFrame(family, row, variant, input) {
    if (!MODEL_NAME.test(variant.model))
        throw new Error("a side-by-side prompt names a model that is not a plain model name");
    const headers = JSON_HEADERS.map(([name, value]) => [name, value]);
    switch (family) {
        case "gemini":
            return { row, method: "POST", path: `/v1beta/models/${variant.model}:generateContent`, query: "", headers, body: encode({ systemInstruction: { parts: [{ text: variant.system }] }, contents: [{ role: "user", parts: [{ text: input }] }] }) };
        case "anthropic_messages":
            return { row, method: "POST", path: "/v1/messages", query: "", headers, body: encode({ model: variant.model, max_tokens: 1024, system: variant.system, messages: [{ role: "user", content: input }] }) };
        case "openai_compatible":
            return { row, method: "POST", path: "/v1/chat/completions", query: "", headers, body: encode({ model: variant.model, messages: [{ role: "system", content: variant.system }, { role: "user", content: input }] }) };
    }
}
/**
 * The cases from the eval set: each input asked of the old prompt and of the new. Both sides use the same row and family; the prompt (and, for a model change, the model) are the only differences. The old and new prompt texts come from the
 * caller (F4's report holds fingerprints, never text).
 */
export function evalSetCaseSource(args) {
    return {
        company: args.company,
        kind: "eval_set",
        cases: () => args.cases.map((item) => ({ caseId: item.caseId, family: args.family, old: generateFrame(args.family, args.row, args.old, item.input), new: generateFrame(args.family, args.row, args.new, item.input) })),
    };
}
