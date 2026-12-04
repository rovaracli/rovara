export declare const MODEL_REPLY_MAX_CHARS = 1000000;
export declare const MODEL_NAME_MAX_CHARS = 128;
/** A stream is never cut into more chunks than this: a long reply grows its chunks instead. */
export declare const MODEL_STREAM_MAX_CHUNKS = 20000;
export declare const MODEL_REQUEST_BODY_MAX_BYTES: number;
export declare const MODEL_SSE_PARSE_MAX_CHARS: number;
export type ModelFinish = "stop" | "length" | "safety" | "tool_calls" | "other";
export interface ModelToolCall {
    readonly name: string;
    /** Plain JSON. */
    readonly args: Readonly<Record<string, unknown>>;
}
/** One scripted answer, in no family's shape: TE-F2 writes these, a family builder renders them. */
export interface ModelReply {
    readonly text: string;
    readonly toolCalls?: readonly ModelToolCall[];
    readonly finish: ModelFinish;
    readonly usage?: {
        readonly inputTokens: number;
        readonly outputTokens: number;
    };
}
export type SseLineEnding = "lf" | "crlf";
/** A model name in a Gemini path. */
export declare const MODEL_NAME_PATTERN: RegExp;
/** A model name a builder may write into an answer: gateways name models `google/gemini-2.5-flash` or `openai/gpt-4o:free`. */
export declare const MODEL_ECHO_PATTERN: RegExp;
/** Refuses (RangeError, fixed words) what a builder must never render: a reply or a name past its bound, a token count that is not a small integer. */
export declare function assertReplyBounds(reply: ModelReply, model: string): void;
/** Token counts for a reply: the scripted ones, or a rough count (a quarter of the characters) when none was scripted. */
export declare function replyUsage(reply: ModelReply): {
    inputTokens: number;
    outputTokens: number;
};
/** A 16-hex-digit id that depends only on the text: two 32-bit FNV-1a passes with different offsets. Not a security function; ids in a scripted reply only have to be stable. */
export declare function seededId(seed: string): string;
/** The text in pieces of at most `maxChars` code points (never splitting a surrogate pair), at most `MODEL_STREAM_MAX_CHUNKS` of them: a longer text gets bigger pieces. An empty text is no pieces. */
export declare function chunkText(text: string, maxChars: number): string[];
/** One SSE body: each payload as `data: <payload>` and a blank line. The payload must not hold a newline (JSON text never does). */
export declare function sseBody(payloads: readonly string[], lineEnding: SseLineEnding): string;
export type ParsedSse = {
    ok: true;
    events: string[];
} | {
    ok: false;
    reason: "too_large" | "missing_space";
};
/**
 * The events of an SSE text the way the clients of the redirect check read it: events end at a blank line (`\n\n`, `\r\r` or `\r\n\r\n`), each data line starts with `data:`. `requireSpace` models the Python client,
 * which needs `data: ` WITH the space. Used by the tests and by the helper's own checks; bounded.
 */
export declare function parseSseText(text: string, options: {
    requireSpace: boolean;
}): ParsedSse;
/** A header map from a request: lowercase names, a value each (the first of an array), own properties only, at most 200 of them. */
export declare function lowerHeaders(headers: Readonly<Record<string, string | readonly string[] | undefined>>): Map<string, string>;
export type HeaderBag = Readonly<Record<string, string | readonly string[] | undefined>>;
/** The decoded query pairs of a raw query string (a leading `?` is tolerated), or undefined when it is too long, has too many pairs or does not decode. Never builds an object from the keys. */
export declare function parseQuery(raw: string): Map<string, string> | undefined;
