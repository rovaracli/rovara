/** Internal primitives. Work counts UTF-16 visits (including native linear passes), tokens, hashes and comparisons;
 * bytes counts examined UTF-8 source/path/diff bytes. No source text is retained in stats. */
import { sha256HexOf } from "./service-catalog-verify.js";
import { PROMPT_CHANGE_LIMITS } from "./prompt-change.js";
export const newWork = () => ({ stats: { steps: 0, bytes: 0, scannedFiles: 0, skippedFiles: 0 }, reasons: new Set() });
export function limit(value, maximum) { return value !== undefined && Number.isFinite(value) ? Math.max(0, Math.min(maximum, Math.floor(value))) : maximum; }
export function limits(options) { return { files: limit(options.maxFiles, PROMPT_CHANGE_LIMITS.files), fileBytes: limit(options.maxFileBytes, PROMPT_CHANGE_LIMITS.fileBytes), totalBytes: limit(options.maxTotalBytes, PROMPT_CHANGE_LIMITS.totalBytes) }; }
const encoder = new TextEncoder();
export function hash(text, work) { work.stats.steps += text.length + 1; return sha256HexOf(encoder.encode(text)); }
export function byteLength(text, work) { work.stats.steps += text.length + 1; return encoder.encode(text).length; }
/** Collapse all whitespace (including line wraps), discard Unicode format/bidi characters. Linear, no backtracking. */
export function normalizePromptText(text, work) {
    work.stats.steps += text.length * 3 + 1;
    return text.replace(/\p{Cf}/gu, "").replace(/\s+/gu, " ").trim();
}
export function fingerprint(text, work) { return hash(normalizePromptText(text, work), work); }
