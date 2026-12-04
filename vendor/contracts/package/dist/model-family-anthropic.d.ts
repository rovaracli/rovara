import { type ModelReply, type SseLineEnding } from "./model-family-common.js";
import { type NamedSseEvent } from "./model-sse-named.js";
export declare const ANTHROPIC_OPERATIONS: readonly ["messages", "count_tokens"];
export type AnthropicOperation = (typeof ANTHROPIC_OPERATIONS)[number];
export type AnthropicRouteResult = {
    ok: true;
    operation: AnthropicOperation;
} | {
    ok: false;
    reason: "method_not_allowed" | "bad_path" | "unsupported_path" | "too_large";
};
/**
 * The operation of an Anthropic request: the END of the path is `messages` or `messages/count_tokens`. The row's `pathPrefix` (`/v1`, or a gateway's own) is stripped when present; what comes before the operation (a version,
 * a gateway's segments) is at most six plain segments and is not looked at, because the client's base URL decides it (the same rule as F0a's OpenAI router). Both operations are POST. Never throws; looks at the length first.
 */
export declare function routeAnthropicRequest(request: {
    method: string;
    path: string;
    pathPrefix: string | undefined;
}): AnthropicRouteResult;
export interface AnthropicBuildOptions {
    readonly model: string;
    readonly seed: string;
    readonly chunkChars?: number;
}
type JsonObject = Record<string, unknown>;
/** The stop reason of a reply: its own, except that a reply with tool calls that ended normally stops for `tool_use`. */
export declare function anthropicStopReason(reply: ModelReply): string;
/** One `message` (the whole body of a non-streamed `POST /v1/messages`): a text block when there is text (or no tool call), then one `tool_use` block per tool call. */
export declare function buildAnthropicMessage(reply: ModelReply, options: AnthropicBuildOptions): JsonObject;
/**
 * The events of a streamed answer, in the documented order: `message_start`, `content_block_start`, one `ping`, the `content_block_delta`s, `content_block_stop`, the tool blocks the same way (the arguments as
 * `input_json_delta` pieces), `message_delta` with the stop reason and the output tokens, `message_stop`.
 */
export declare function buildAnthropicMessageStreamEvents(reply: ModelReply, options: AnthropicBuildOptions): NamedSseEvent[];
/** The SSE text of a streamed answer: `event: <name>`, `data: <json>`, a blank line after each. It ends with `message_stop`. */
export declare function anthropicStreamBody(events: readonly NamedSseEvent[], lineEnding: SseLineEnding): string;
/** The body of `POST /v1/messages/count_tokens`. */
export declare function buildAnthropicCountTokens(inputTokens: number): JsonObject;
export declare const ANTHROPIC_ERROR_TYPES: readonly ["invalid_request_error", "authentication_error", "permission_error", "not_found_error", "request_too_large", "rate_limit_error", "api_error", "overloaded_error"];
export type AnthropicErrorType = (typeof ANTHROPIC_ERROR_TYPES)[number];
/** The error envelope: `{"type":"error","error":{"type":<type>,"message":<message>}}`. */
export declare function anthropicErrorBody(type: AnthropicErrorType, message: string): JsonObject;
export {};
