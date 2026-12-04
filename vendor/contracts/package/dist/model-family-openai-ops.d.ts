import { type ModelReply, type SseLineEnding } from "./model-family-common.js";
import { type NamedSseEvent } from "./model-sse-named.js";
export interface OpenAiResponsesBuildOptions {
    readonly model: string;
    readonly seed: string;
    readonly created: number;
    readonly chunkChars?: number;
    /** Render the text as a refusal content part (`{"type":"refusal"}`) instead of `output_text`. */
    readonly refusal?: boolean;
}
type JsonObject = Record<string, unknown>;
/** One `response` object (the whole body of a non-streamed `POST /v1/responses`). `length` is an incomplete response (`max_output_tokens`), `safety` an incomplete one with `content_filter`. */
export declare function buildOpenAiResponse(reply: ModelReply, options: OpenAiResponsesBuildOptions): JsonObject;
/** The events of a streamed Responses answer, in order, each with its `sequence_number`. The last is `response.completed` (or `response.incomplete`); there is no `[DONE]`. */
export declare function buildOpenAiResponseStreamEvents(reply: ModelReply, options: OpenAiResponsesBuildOptions): NamedSseEvent[];
/** The SSE text of a streamed Responses answer: `event: <type>` then `data: <json>`, a blank line after each. */
export declare function openAiResponseStreamBody(reply: ModelReply, options: OpenAiResponsesBuildOptions, lineEnding: SseLineEnding): string;
export interface OpenAiEmbeddingsOptions {
    readonly model: string;
    readonly seed: string;
    /** How many inputs the request had (1 to 2,048). */
    readonly inputCount: number;
    /** The requested `dimensions`, or undefined for the default (1536). Clamped to 1..4096. */
    readonly dimensions: number | undefined;
    /** `encoding_format: "base64"`: the Python SDK asks for it by default and decodes little-endian float32. */
    readonly base64: boolean;
    readonly promptTokens: number;
}
export declare const OPENAI_EMBEDDING_DEFAULT_DIMENSIONS = 1536;
/** A `list` of `embedding` objects. The numbers are seeded filler; the count of items equals the count of inputs. */
export declare function buildOpenAiEmbeddings(options: OpenAiEmbeddingsOptions): JsonObject;
/** `GET /v1/models`: a `list` of `model` objects, one per id. Ids must be plain names; others are dropped. At most 128. */
export declare function buildOpenAiModelsList(ids: readonly string[], created: number): JsonObject;
/** `GET /v1/models/<id>`: one `model` object. UNVERIFIED: `owned_by` is a placeholder. */
export declare function buildOpenAiModel(id: string, created: number): JsonObject;
export {};
