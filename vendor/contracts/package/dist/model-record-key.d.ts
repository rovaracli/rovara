import type { ModelEgressFamily } from "./model-egress/schemes.js";
export declare const MODEL_RECORD_KEY_VERSION = 1;
/** The deepest JSON nesting the key reads; a body nested deeper is `too_deep` (never a stack overflow). */
export declare const MODEL_RECORD_DEPTH_MAX = 64;
/** The most text segments one request yields for prompt matching (the rest are not matched: a request with more is matched on the first ones only). */
export declare const MODEL_RECORD_SEGMENTS_MAX = 2000;
/** The longest single text segment that is fingerprinted. */
export declare const MODEL_RECORD_SEGMENT_CHARS_MAX: number;
export declare const MODEL_RECORD_KEY_REFUSALS: readonly ["bad_frame", "body_not_json", "too_deep"];
export type ModelRecordKeyRefusal = (typeof MODEL_RECORD_KEY_REFUSALS)[number];
/** Body fields that differ per run and never change what the call means, per family. Top level only. */
export declare const MODEL_RECORD_VOLATILE_FIELDS: Readonly<Record<ModelEgressFamily, readonly string[]>>;
/** The request headers that change what a provider answers, so they are part of the key. Every other header (credentials, request ids, user agents, SDK versions) is ignored. */
export declare const MODEL_RECORD_KEPT_HEADERS: readonly ["anthropic-beta", "anthropic-version", "openai-beta"];
export interface ModelRequestView {
    readonly family: ModelEgressFamily;
    readonly row: string;
    /** The path with its version segment and any project or location left out: `chat/completions`, `messages`, `<model>:generateContent`. */
    readonly operation: string;
    readonly model: string | undefined;
    readonly streaming: boolean;
    /** The kept query pairs (`alt`, `$alt` as `alt`, `api-version`), sorted. */
    readonly query: ReadonlyArray<readonly [string, string]>;
    /** The kept headers, lower-cased names, sorted. */
    readonly headers: ReadonlyArray<readonly [string, string]>;
    /** The parsed JSON body (an object). */
    readonly body: Readonly<Record<string, unknown>>;
}
export type ModelRequestRead = {
    readonly ok: true;
    readonly view: ModelRequestView;
} | {
    readonly ok: false;
    readonly reason: ModelRecordKeyRefusal;
};
/** Reads the frame and its JSON body. Never throws. */
export declare function readModelRequest(input: unknown, options?: {
    readonly family?: ModelEgressFamily;
}): ModelRequestRead;
export type ModelRecordKeyResult = {
    readonly ok: true;
    readonly key: string;
    readonly view: ModelRequestView;
} | {
    readonly ok: false;
    readonly reason: ModelRecordKeyRefusal;
};
/** The key of an already-read request. Never throws. */
export declare function modelRecordKeyOfView(view: ModelRequestView): {
    readonly ok: true;
    readonly key: string;
} | {
    readonly ok: false;
    readonly reason: "too_deep";
};
/**
 * THE record key: 64 lower-case hex characters. `family` is inferred from the path unless the caller says (a caller that has the catalog row passes its family). Never throws; never echoes the frame.
 */
export declare function modelRecordKey(frame: unknown, options?: {
    readonly family?: ModelEgressFamily;
}): ModelRecordKeyResult;
export declare const MODEL_RECORD_KEY_PATTERN: RegExp;
export interface ModelPromptSegments {
    /** Text of system and developer messages, `system`, `instructions`, `systemInstruction`, `preamble`. */
    readonly system: readonly string[];
    /** Text of every other message and prompt field. */
    readonly prompt: readonly string[];
}
/**
 * The text segments of a request, for matching against F4's fingerprints: every string content and every text part on its own, and the joined text of a message with several parts. Bounded in count, length and depth;
 * never throws; a request in a shape it does not know yields no segments (which matches no changed prompt: fail closed on money).
 */
export declare function modelPromptSegments(view: ModelRequestView): ModelPromptSegments;
