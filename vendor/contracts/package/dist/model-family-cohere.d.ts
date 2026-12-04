import { type ModelReply, type SseLineEnding } from "./model-family-common.js";
import { type NamedSseEvent } from "./model-sse-named.js";
export declare const COHERE_OPERATIONS: readonly ["chat", "embed", "rerank"];
export type CohereOperation = (typeof COHERE_OPERATIONS)[number];
export type CohereRouteResult = {
    ok: true;
    operation: CohereOperation;
} | {
    ok: false;
    reason: "method_not_allowed" | "bad_path" | "unsupported_path" | "too_large";
};
/** Chat v2, embed and rerank: the path ENDS in `v2/<operation>`. The row's `pathPrefix` (a gateway's own) is stripped first; what comes before `v2` is at most six plain segments and is not looked at. All three are POST. */
export declare function routeCohereRequest(request: {
    method: string;
    path: string;
    pathPrefix: string | undefined;
}): CohereRouteResult;
export interface CohereBuildOptions {
    readonly model: string;
    readonly seed: string;
    readonly chunkChars?: number;
}
type JsonObject = Record<string, unknown>;
/** The finish reason of a reply: its own, except that a reply with tool calls that ended normally is `TOOL_CALL`. */
export declare function cohereFinishReason(reply: ModelReply): string;
/** One v2 chat answer: `finish_reason`, a `message` with text content (or a `tool_plan` and `tool_calls` when the reply calls tools) and `usage`. */
export declare function buildCohereChat(reply: ModelReply, options: CohereBuildOptions): JsonObject;
/** The events of a streamed chat answer, in the documented order, ending with `message-end` that carries the finish reason and usage. */
export declare function buildCohereChatStreamEvents(reply: ModelReply, options: CohereBuildOptions): NamedSseEvent[];
/** The SSE text of a streamed chat answer: `event: <type>`, `data: <json>`, a blank line after each. */
export declare function cohereStreamBody(events: readonly NamedSseEvent[], lineEnding: SseLineEnding): string;
export declare const COHERE_EMBEDDING_TYPES: readonly ["float", "int8", "uint8", "binary", "ubinary", "base64"];
export type CohereEmbeddingType = (typeof COHERE_EMBEDDING_TYPES)[number];
export declare const COHERE_EMBEDDING_DEFAULT_DIMENSIONS = 1024;
export interface CohereEmbedOptions {
    readonly seed: string;
    /** The texts in the request (1 to 2,048; Cohere takes at most 96, which is not enforced here). */
    readonly textCount: number;
    readonly dimensions: number | undefined;
    /** The requested `embedding_types`; empty means `float`. Types this builder does not know are dropped. */
    readonly types: readonly string[];
    readonly inputTokens: number;
}
/** An `embeddings_by_type` answer: one list per requested type, one vector per text (seeded filler). */
export declare function buildCohereEmbed(options: CohereEmbedOptions): JsonObject;
export interface CohereRerankOptions {
    readonly seed: string;
    readonly documentCount: number;
    /** `top_n`; undefined returns every document. */
    readonly topN: number | undefined;
}
/** Rerank results, best first: the documents in order with falling scores (document 0 scores highest), cut to `top_n`. Filler that depends only on the counts. */
export declare function buildCohereRerank(options: CohereRerankOptions): JsonObject;
/** The error body: `{"message": <message>}`. UNVERIFIED against the SDK's error parsing. */
export declare function cohereErrorBody(message: string): JsonObject;
export {};
