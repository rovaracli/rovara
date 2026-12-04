import { type ModelReply, type SseLineEnding } from "./model-family-common.js";
import type { ModelRequestFacts } from "./model-request-facts.js";
export declare const MODEL_WIRES: readonly ["openai", "anthropic", "cohere", "gemini"];
export type ModelWire = (typeof MODEL_WIRES)[number];
export type ModelStreamKind = "none" | "sse" | "json_array";
/** One answer: a status, lowercase header names, a body. */
export interface ModelAnswer {
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
    readonly body: string;
    /** Failure-pack dropped connection: send these partial bytes without completing HTTP framing. */
    readonly truncated?: true;
}
export interface RenderContext {
    readonly wire: ModelWire;
    readonly operation: string;
    readonly model: string;
    readonly stream: ModelStreamKind;
    readonly seed: string;
    readonly lineEnding: SseLineEnding;
    readonly created: number;
    readonly enumEncoding: "string" | "int";
    /** The request set `stream_options.include_usage` to the literal `true`: only then an OpenAI chat stream ends with a usage-only chunk. Absent means false. */
    readonly includeUsage?: boolean | undefined;
}
export declare const JSON_CONTENT_TYPE = "application/json";
export declare const SSE_CONTENT_TYPE = "text/event-stream";
export declare const jsonAnswer: (status: number, value: unknown) => ModelAnswer;
export declare const sseAnswer: (body: string) => ModelAnswer;
/** The operations whose answer is built from a reply's text, tool calls, finish reason and usage. */
export declare function isChatOperation(wire: ModelWire, operation: string): boolean;
/** A reply as the answer of a chat-like operation, or undefined when the operation is not one (the caller says so). May throw RangeError for a reply or a model name past its bound. */
export declare function renderModelReply(reply: ModelReply, context: RenderContext): ModelAnswer | undefined;
/**
 * The operations that need a matched reply to be "expected" but whose bytes do not come from its text: token counts, embeddings and rerank. The numbers are filler that depends on the request's counts and the seed only.
 * Undefined when the operation is not one of these.
 */
/** What the helper serves for an embedding call: at most this many inputs and dimensions per family, and at most `EMBEDDING_NUMBERS_MAX` numbers (inputs x dimensions x types) in one answer. */
export declare const EMBEDDING_LIMITS: {
    readonly openai: {
        readonly inputs: 2048;
        readonly dimensions: 3072;
        readonly defaultDimensions: 1536;
    };
    readonly cohere: {
        readonly inputs: 96;
        readonly dimensions: 4096;
        readonly defaultDimensions: 1024;
    };
    readonly gemini: {
        readonly inputs: 100;
        readonly dimensions: 3072;
        readonly defaultDimensions: 768;
    };
};
export declare const EMBEDDING_NUMBERS_MAX = 262144;
export declare const EMBEDDING_TOO_BIG_SENTENCE = "not run: this embedding request is larger than the model helper serves";
export declare function renderUtilityOperation(facts: ModelRequestFacts, requestBytes: number, context: RenderContext): ModelAnswer | undefined;
/** Adds a usage-only chunk immediately before the stream terminator, as OpenAI does ONLY when the request set `stream_options.include_usage` to true; otherwise the body is returned unchanged. */
export declare function appendOpenAiStreamUsage(body: string, reply: ModelReply, context: Pick<RenderContext, "seed" | "model" | "created" | "lineEnding" | "includeUsage">): string;
