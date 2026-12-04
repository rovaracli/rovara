// Quick size (SWITCH-TO-FULL, SF-1a): the record of how big a Quick plan looked when it was written. Code wrote it once, at plan write, from the plan's own files, its setup changes and Understand's closed reasons; it
// is stored beside the plan on the task row (`task.quickSize`), never inside the workflow (the workflow's snapshot schemas are strict, and an older release would refuse a new member).
// Version 0 only RECORDS: no surface offers anything from it. A later version (1) turns the buttons on; the record says which version wrote it.
//
// Reads are tolerant (arch rule 8): `readQuickSize` takes what is stored member by member, ignores what it does not know, drops a reason it cannot read and never throws. A record that is absent, or has no class or no
// plan digest, is "no record", which every caller reads as "nothing to offer"; nothing here falls back to computing the answer again (arch rule 9).
import { DESIGN_REASONS } from "./design-review.js";
import { designReasonPhrase } from "./design-review-words.js";
import { QUICK_SIZE_UNKNOWN_WORD, QUICK_SIZE_WORDS } from "./task-words.js";
/** One strong reason is enough to offer Full. */
export const QUICK_SIZE_STRONG_CODES = ["data_change", "infra_change", "many_files", "new_service", "design_reading"];
/** Two different medium reasons together offer Full; one alone never does. */
export const QUICK_SIZE_MEDIUM_CODES = ["mid_size", "sensitive_area", "interface_file"];
/** Lines shown under an offer something else caused. They never count, alone or together. */
export const QUICK_SIZE_DISPLAY_CODES = ["build_file", "env_file", "git_settings_file", "package_source_setting", "setup_small", "instruction_file", "hook_file"];
export const QUICK_SIZE_CODES = [...QUICK_SIZE_STRONG_CODES, ...QUICK_SIZE_MEDIUM_CODES, ...QUICK_SIZE_DISPLAY_CODES];
export const isQuickSizeCode = (value) => typeof value === "string" && QUICK_SIZE_CODES.includes(value);
/** What made the plan an offer: one strong reason, a pair of different medium reasons, or nothing. */
export const QUICK_SIZE_CLASSES = ["strong", "pair", "none"];
/** The version the first build writes: recorded, never offers. */
export const QUICK_SIZE_RECORDING_VERSION = 0;
/** The first version that offers (written when the buttons ship). */
export const QUICK_SIZE_OFFERING_VERSION = 1;
export const QUICK_SIZE_REASONS_MAX = 16;
/** Paths (or names) kept with one reason; `total` says how many there were. */
export const QUICK_SIZE_ITEMS_MAX = 3;
export const QUICK_SIZE_TEXT_MAX = 200;
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const wholeNumber = (value) => (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined);
const text = (value, max = QUICK_SIZE_TEXT_MAX) => (typeof value === "string" && value.length > 0 && value.length <= max ? value : undefined);
const CODE_SHAPE = /^[a-z][a-z0-9_]{0,39}$/u;
function readReason(value) {
    if (!isObject(value) || typeof value["code"] !== "string" || !CODE_SHAPE.test(value["code"]))
        return undefined;
    const items = (member) => {
        if (!Array.isArray(member))
            return undefined;
        const kept = member.flatMap((item) => { const line = text(item); return line === undefined ? [] : [line]; }).slice(0, QUICK_SIZE_ITEMS_MAX);
        return kept.length === 0 ? undefined : kept;
    };
    const paths = items(value["paths"]);
    const names = items(value["names"]);
    const total = wholeNumber(value["total"]);
    return { code: value["code"], ...(paths === undefined ? {} : { paths }), ...(names === undefined ? {} : { names }), ...(total === undefined ? {} : { total }) };
}
function readCounts(value) {
    const source = isObject(value) ? value : {};
    const optional = (key) => { const number = wholeNumber(source[key]); return number === undefined ? {} : { [key]: number }; };
    return { counted: wholeNumber(source["counted"]) ?? 0, named: wholeNumber(source["named"]) ?? 0, modules: wholeNumber(source["modules"]) ?? 0, ...optional("citedOnly"), ...optional("textOnly"), ...optional("ciFiles") };
}
function readKept(value) {
    if (!isObject(value) || !Array.isArray(value["codes"]))
        return undefined;
    const by = text(value["by"]);
    const at = text(value["at"], 64);
    const requestId = text(value["requestId"]);
    if (by === undefined || at === undefined || requestId === undefined)
        return undefined;
    const codes = value["codes"].filter((code) => typeof code === "string" && CODE_SHAPE.test(code)).slice(0, QUICK_SIZE_REASONS_MAX);
    return { codes, by, at, requestId };
}
/**
 * The record a task row holds under `quickSize`, or undefined (no record: absent, not an object, no known class, no plan digest). Members are read one by one: an unreadable count is zero, an unreadable reason is dropped,
 * a code this release does not know is kept (a newer release's reason is shown with the one generic sentence), and anything else in the record is ignored. Never throws.
 */
export function readQuickSize(value) {
    if (!isObject(value))
        return undefined;
    const rulesVersion = wholeNumber(value["rulesVersion"]);
    const planDigest = text(value["planDigest"], 128);
    const at = text(value["at"], 64);
    const quickClass = QUICK_SIZE_CLASSES.find((candidate) => candidate === value["class"]);
    if (rulesVersion === undefined || planDigest === undefined || at === undefined || quickClass === undefined)
        return undefined;
    const reasons = (Array.isArray(value["reasons"]) ? value["reasons"] : []).flatMap((item) => { const reason = readReason(item); return reason === undefined ? [] : [reason]; }).slice(0, QUICK_SIZE_REASONS_MAX);
    const workflowRevision = wholeNumber(value["workflowRevision"]);
    const kept = readKept(value["kept"]);
    return {
        rulesVersion, planDigest, at, class: quickClass, triggered: value["triggered"] === true && quickClass !== "none" && value["unread"] !== true,
        ...(workflowRevision === undefined ? {} : { workflowRevision }), ...(value["unread"] === true ? { unread: true } : {}), ...(value["designReviewOff"] === true ? { designReviewOff: true } : {}), ...(value["settingUnread"] === true ? { settingUnread: true } : {}),
        counts: readCounts(value["counts"]), ...(kept === undefined ? {} : { kept }), reasons,
    };
}
/** "a.ts, b.ts, c.ts and 2 more": at most three paths, then how many were left out. */
const pathsWords = (reason) => {
    const shown = (reason.paths ?? []).slice(0, QUICK_SIZE_ITEMS_MAX);
    if (shown.length === 0)
        return "";
    const more = Math.max(0, (reason.total ?? shown.length) - shown.length);
    return `${shown.join(", ")}${more > 0 ? ` and ${String(more)} more` : ""}`;
};
/** The fixed phrases of Understand's closed reasons, joined ("touches money or billing and touches personal data"). A code that is not a design reason is left out. */
const designWords = (names) => {
    const known = (names ?? []).filter((name) => DESIGN_REASONS.includes(name));
    return known.map((name) => designReasonPhrase(name)).join(" and ");
};
/**
 * The sentence for one stored reason. A code the table does not know, or a sentence that cannot be completed (a path-less line for a code that needs paths), is the one generic sentence: a card never shows a hole.
 * The paths and names were flattened to one line when they were stored; a surface still draws them as inert text.
 */
export function quickSizeSentence(reason, counts) {
    const template = Object.hasOwn(QUICK_SIZE_WORDS, reason.code) ? QUICK_SIZE_WORDS[reason.code] : undefined;
    if (template === undefined)
        return QUICK_SIZE_UNKNOWN_WORD;
    const paths = pathsWords(reason);
    const service = (reason.names ?? []).slice(0, QUICK_SIZE_ITEMS_MAX).join(", ");
    const design = designWords(reason.names);
    // A count the record could not give is a hole, not "0 code files".
    if (template.includes("{count}") && counts.counted <= 0)
        return QUICK_SIZE_UNKNOWN_WORD;
    if ((template.includes("{paths}") && paths === "") || (template.includes("{service}") && service === "") || (template.includes("{design}") && design === ""))
        return QUICK_SIZE_UNKNOWN_WORD;
    // One pass over the template: plan text such as `{count}` or `$&` is a word here, never a placeholder or a replacement pattern.
    const values = { paths, count: String(counts.counted), service, design };
    return template.replace(/\{(paths|count|service|design)\}/gu, (_match, key) => values[key] ?? "");
}
