import { type ModelReply, type SseLineEnding } from "./model-family-common.js";
export declare const OPENAI_OPERATIONS: readonly ["chat_completions", "embeddings", "responses", "models"];
export type OpenAiOperation = (typeof OPENAI_OPERATIONS)[number];
/** The operation a path tail names (`chat/completions`, `embeddings`, `responses`, `models`), or undefined. The tail has no version and no prefix. */
export declare function openAiOperationOfTail(tail: string): OpenAiOperation | undefined;
export type OpenAiRouteResult = {
    ok: true;
    operation: OpenAiOperation;
} | {
    ok: false;
    reason: "method_not_allowed" | "bad_path" | "unsupported_path" | "too_large";
};
/**
 * The operation of an OpenAI-compatible request. The row's `pathPrefix` (the provider's own, like `/v1beta/openai`) is stripped when present. The operation is the END of the path (`chat/completions`, `embeddings`,
 * `responses`, `models`); what comes before it (a version, a Cloudflare `/v1/<account>/<gateway>/openai`, an Azure `/openai/deployments/<name>`) is at most six plain segments and is not looked at, because the client's base
 * URL decides it. `models` is a GET; every other operation is a POST.
 */
export declare function routeOpenAiCompatibleRequest(request: {
    method: string;
    path: string;
    pathPrefix: string | undefined;
}): OpenAiRouteResult;
export interface OpenAiBuildOptions {
    readonly model: string;
    readonly seed: string;
    /** `created` is a passed-in number (this code has no clock). */
    readonly created: number;
    readonly chunkChars?: number;
}
/** One `chat.completion` object. */
export declare function buildChatCompletion(reply: ModelReply, options: OpenAiBuildOptions): Record<string, unknown>;
/** A streamed answer: a role chunk, the text pieces, the last chunk with the finish reason, then `data: [DONE]`. */
export declare function buildChatCompletionStream(reply: ModelReply, options: OpenAiBuildOptions, lineEnding: SseLineEnding): string;
/** A model name from a request body that is safe to put in an answer: a plain name, or `unknown-model`. */
export declare function echoableModelName(candidate: unknown): string;
