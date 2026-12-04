import type { ModelEgressFamily } from "./schemes.js";
/** `not_found` is one word for "missing" and "another company's": nothing tells them apart. */
export declare const MODEL_EGRESS_REFUSALS: readonly ["not_found", "not_allowed", "cap", "key_refused", "rate_limit", "quota", "overloaded", "bad_request", "too_large", "ssrf"];
export type ModelEgressRefusal = (typeof MODEL_EGRESS_REFUSALS)[number];
/** The header our own refusals carry. A provider's answer never carries it past the sanitiser. */
export declare const MODEL_EGRESS_REFUSAL_HEADER = "x-rovara-refusal";
export declare const MODEL_EGRESS_REFUSAL_WORDS: Readonly<Record<ModelEgressRefusal, string>>;
/** The HTTP status each own refusal answers with. */
export declare const MODEL_EGRESS_REFUSAL_STATUS: Readonly<Record<ModelEgressRefusal, number>>;
/** One error body in the family's own shape: what a client of that provider already parses. `message` is always one of our fixed sentences. */
export declare function familyErrorBody(family: ModelEgressFamily, status: number, message: string, code: string): Uint8Array;
export interface ModelEgressRefusalResponse {
    readonly status: number;
    readonly headers: Array<[string, string]>;
    readonly body: Uint8Array;
}
/**
 * The answer for one of our own refusals: the fixed status, the family's error shape, the fixed sentence, and `x-rovara-refusal: <word>`. The cap refusal names the cap ("... ($2.00 per task)") when `capMicros` is given and
 * is a whole non-negative number; it is a 429 in every family.
 */
export declare function refusalResponse(family: ModelEgressFamily, word: ModelEgressRefusal, options?: {
    readonly capMicros?: number; /** The call before this one settled above its reservation: the words are the fixed overrun sentence. */
    readonly overrun?: boolean;
}): ModelEgressRefusalResponse;
