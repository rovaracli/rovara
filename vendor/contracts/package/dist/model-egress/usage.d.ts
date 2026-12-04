import type { ModelEgressFamily } from "./schemes.js";
export interface ModelEgressUsage {
    readonly inputTokens: number;
    readonly outputTokens: number;
}
/** The most text a stream scan keeps unparsed at once. A stream with an unterminated event longer than this reports no usage. */
export declare const MODEL_USAGE_SCAN_MAX_CHARS: number;
interface Partial2 {
    input?: number;
    output?: number;
    /** A count was PRESENT but not a whole number of a plausible size (negative, fractional, over 10^10, not a number): the whole report is then not credible and settles as no usage, never as a smaller one. */
    bad?: boolean;
}
/** The usage one parsed JSON value carries, for the family. Fields it does not carry are undefined. */
export declare function usageFromJson(family: ModelEgressFamily, value: unknown): Partial2;
/** The usage in one whole (non-streamed) JSON body. Undefined when the body is not JSON or reports none. */
export declare function usageFromBody(family: ModelEgressFamily, body: Uint8Array | string): ModelEgressUsage | undefined;
export interface UsageScanner {
    push(chunk: Uint8Array | string): void;
    /** The usage seen so far (the latest value of each count; both Anthropic's cumulative output and Gemini's per-chunk metadata end at the final figure). */
    finish(): ModelEgressUsage | undefined;
}
/**
 * A scanner for a streamed body, in whichever framing it uses: SSE events (`data: {...}` lines, a `[DONE]` sentinel ignored), a JSON array of events, or JSON lines. It keeps only an unfinished tail, never the whole stream. A frame it
 * cannot parse is skipped; the figures it did read stand.
 */
export declare function createUsageScanner(family: ModelEgressFamily): UsageScanner;
export {};
