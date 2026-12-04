import { type ModelEgressRefusal } from "./refusals.js";
export declare const MODEL_EGRESS_CLASSES: readonly ["ok", "rate_limit", "quota", "overloaded", "cap", "key_refused", "provider_error", "refused"];
export type ModelEgressClass = (typeof MODEL_EGRESS_CLASSES)[number];
/** The classes that make a check "not run" and never "failed". */
export declare const NOT_RUN_CLASSES: readonly ["rate_limit", "quota", "overloaded", "cap", "key_refused"];
export type ModelEgressNotRunClass = (typeof NOT_RUN_CLASSES)[number];
export declare const NOT_RUN_SENTENCES: Readonly<Record<Exclude<ModelEgressNotRunClass, "cap">, string>>;
/** `not run: test model budget reached ($2.00 per task)`. Without a usable amount the sentence names no amount, never a made-up one. */
export declare function capSentence(capMicros?: number): string;
/**
 * The class of a provider's answer. 401 and 403 are the key being refused. The WORD rules (free text) apply only to 429, 503 and 529: a 429 is `quota` when the body says the quota or balance is used up (OpenAI `insufficient_quota`,
 * Google daily or billing quota) and `rate_limit` otherwise (Google `RESOURCE_EXHAUSTED` per minute, Anthropic `rate_limit_error`); 529, 503 and an `overloaded` body on those statuses are `overloaded`. On every other status only
 * STRUCTURED fields count: Google's `API_KEY_INVALID` reason is `key_refused`; `error.type` `overloaded_error` / `rate_limit_error`, `error.code` `insufficient_quota` / `rate_limit_exceeded`, Google `RESOURCE_EXHAUSTED`, and
 * Anthropic's structured credit-balance error (a 400 in its `type: "error"` envelope) are read; free text in a 400, 402, 404, 413 or 500 never reclassifies a failure. Any other non-2xx is `provider_error`. The body is bounded.
 */
export declare function classifyProviderResponse(args: {
    readonly status: number;
    readonly body?: Uint8Array | string;
}): ModelEgressClass;
export declare const classOfRefusal: (word: ModelEgressRefusal) => ModelEgressClass;
/** The class of one of OUR answers, from its head: `x-rovara-refusal` names the word. Without it the answer is a provider's, and `status` alone decides (a missing body means a 429 reads as a rate limit). */
export declare function classifyOwnResponse(args: {
    readonly status: number;
    readonly headers: ReadonlyArray<readonly [string, string]>;
    readonly body?: Uint8Array | string;
}): ModelEgressClass;
