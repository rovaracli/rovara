import { z } from "zod";
import { type SseLineEnding } from "./model-family-common.js";
import { type ModelAnswer, type ModelStreamKind, type ModelWire } from "./model-render.js";
import type { ServedModelFamily } from "./model-served-family.js";
export declare const FAILURE_MODES: readonly ["rate_limit", "cut_off_stream", "token_limit", "refusal", "bad_tool_json"];
export type FailureMode = (typeof FAILURE_MODES)[number];
export declare const FAILURE_VARIANTS: readonly ["output", "input", "refusal", "filter"];
export type FailureVariant = (typeof FAILURE_VARIANTS)[number];
/** The result class of every call the pack answers. */
export declare const FAILURE_PACK_CLASS: "failure_pack";
export declare const FAILURE_AFTER_CALLS_MAX = 10000;
export declare const FAILURE_RETRY_AFTER_SECONDS = "1";
export declare const FailureSpecSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        rate_limit: "rate_limit";
        refusal: "refusal";
        cut_off_stream: "cut_off_stream";
        token_limit: "token_limit";
        bad_tool_json: "bad_tool_json";
    }>;
    afterCalls: z.ZodOptional<z.ZodNumber>;
    variant: z.ZodOptional<z.ZodEnum<{
        output: "output";
        input: "input";
        filter: "filter";
        refusal: "refusal";
    }>>;
}, z.core.$strict>;
export interface FailureSpec {
    readonly mode: FailureMode;
    /** The first n calls are served from the reply set; the failure starts at call n+1. Default 0: every call fails. */
    readonly afterCalls?: number | undefined;
    /** `token_limit`: `output` (default) or `input`. `refusal`: `refusal` (default) or `filter`. */
    readonly variant?: FailureVariant | undefined;
}
/** The key of F0a's row `errors` object that names each mode's shape id. */
export declare const FAILURE_SHAPE_KEYS: {
    readonly rate_limit: "rateLimit";
    readonly cut_off_stream: "cutOffStream";
    readonly token_limit: "tokenLimit";
    readonly refusal: "refusal";
    readonly bad_tool_json: "badToolJson";
};
/** The shape id a row of this family names for a mode (`openai_compatible.rate_limit`): the same text F0a's built-in rows carry. */
export declare function failureShapeId(family: ServedModelFamily, mode: FailureMode): string;
export declare const FAILURE_ERROR_KINDS: readonly ["rate_limit", "input_too_long", "no_script", "not_applicable"];
export type FailureErrorKind = (typeof FAILURE_ERROR_KINDS)[number];
/** An error answer in the wire's own envelope. A 429 carries `retry-after`. The words are fixed here, never data. */
export declare function familyErrorAnswer(wire: ModelWire, kind: FailureErrorKind): ModelAnswer;
export interface FailureContext {
    readonly wire: ModelWire;
    readonly operation: string;
    readonly model: string;
    readonly stream: ModelStreamKind;
    readonly seed: string;
    readonly lineEnding: SseLineEnding;
    readonly created: number;
    readonly enumEncoding: "string" | "int";
    /** The request set `stream_options.include_usage` to the literal `true` (OpenAI chat streams then end with a usage-only chunk). Absent means false. */
    readonly includeUsage?: boolean | undefined;
    /** The first tool the request declared; `unknown_tool` when none. */
    readonly toolName?: string | undefined;
}
/** The text every failure uses: long enough to stream in several pieces, fixed so a failure never depends on the reply set. */
export declare const FAILURE_PACK_TEXT = "This is the start of an answer from the Rovara failure pack. It is long enough to arrive in several pieces, so a client sees a stream that begins well.";
export declare const FAILURE_REFUSAL_TEXT = "I can't help with that request.";
/** The pack's answer for one call. A mode that does not fit the operation (a refusal for an embedding) answers a fixed "not applicable" error, never a made-up success. Never throws on a valid context. */
export declare function buildFailureAnswer(spec: FailureSpec, context: FailureContext): ModelAnswer;
