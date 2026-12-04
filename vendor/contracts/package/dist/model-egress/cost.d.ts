import type { ModelEgressFamily, ModelEgressPriceRates, ModelEgressRow } from "./schemes.js";
export declare const MICROS_PER_USD = 1000000;
/** What a model with no price (and a row with no fallback) is reserved at: $100 per million tokens each way. High on purpose: an unpriced model is charged its full reservation and marked estimated. */
export declare const UNPRICED_CEILING_RATES: ModelEgressPriceRates;
/** The most output tokens a request may name before the row's default is used instead: a larger number is not a plausible limit and would only make the estimate meaningless. */
/** What a request that names a file or cached content reserves as input when its row sets nothing: two million tokens, above the longest context a model serves today. */
export declare const DEFAULT_EXTERNAL_INPUT_RESERVE_TOKENS = 2000000;
export declare const MAX_REQUESTED_OUTPUT_TOKENS = 1000000000;
/** `$2.00` from micro-dollars, rounded UP to the cent (a budget line never reads lower than the truth). Throws RangeError on a number that is not a whole non-negative micro-dollar count. */
export declare function formatUsdMicros(micros: number): string;
/** The rates for `model` on `row`: its own price, else the row's fallback, else the ceiling. `priced` is true only for the model's own price. */
export declare function priceFor(row: Pick<ModelEgressRow, "prices" | "fallbackPrice">, model: string | undefined): {
    readonly rates: ModelEgressPriceRates;
    readonly priced: boolean;
};
/** Micro-dollars for a token count at a rate, rounded up, in BigInt so a large count at a large rate cannot lose precision. Throws RangeError when an input is not a whole number or the cost cannot be held exactly. */
export declare function microsFor(tokens: number, microsPerMTok: number): number;
/** The maximum output tokens the request names, in the family's own field, when it names a plausible one. The HIGHEST plausible figure among the fields a body names (the provider may honour any one of them), so the reservation never rests on the smallest. Undefined for a body that is not a JSON object or names none. */
export declare function requestedMaxOutputTokens(family: ModelEgressFamily, body: Uint8Array | string): number | undefined;
/**
 * Whether a JSON request hands the provider input of unknown size: a file or cached content (`fileData`, `cachedContent`, `file_id` in any spelling), a stored conversation (`previous_response_id`), the Gemini `urlContext` tool, an OpenAI
 * `image_url` that is not an inline `data:` URL, or an Anthropic content source of `type: "url"`. Any depth. False for a body that is not JSON. Bounded: a body too deep or too big to scan counts as holding one (fail high).
 */
export declare function hasExternalInput(body: Uint8Array | string): boolean;
/** The field a row's chat-completions maximum is written in: `max_completion_tokens` for OpenAI and Azure OpenAI (o-series and gpt-5 reject `max_tokens`), `max_tokens` for every other OpenAI-compatible row unless the row says otherwise. */
export declare function maxOutputFieldOf(row: Pick<ModelEgressRow, "id"> & {
    readonly maxOutputField?: "max_tokens" | "max_completion_tokens" | undefined;
}): "max_tokens" | "max_completion_tokens";
/**
 * The request with the row's default maximum output set when it names none, EDITED IN PLACE: the one number is spliced into the original text, so every other byte the client sent (big integers, number spelling, key order, white
 * space) is as it was. A present but unusable maximum (null, a quoted string, a negative or huge number, or one next to a smaller usable one) is treated as unnamed and overwritten with the effective figure. Only for operations that
 * generate an answer: chat completions (`chatField`, or `max_completion_tokens` for OpenAI itself) and Responses, `generateContent` and its stream, Cohere chat. Gemini keeps its one config object (`generationConfig` or
 * `generation_config`, in whichever spelling the client used); a second one is never added. Anthropic always sets `max_tokens`. A body that is not UTF-8 JSON, or not an object, is left as it is.
 */
export declare function withDefaultMaxOutput(family: ModelEgressFamily, operation: string, body: Uint8Array, defaultMax: number, chatField?: "max_tokens" | "max_completion_tokens"): {
    readonly body: Uint8Array;
    readonly injected: boolean;
};
/** The model a request names in its body (every family but Gemini and Vertex, which name it in the path). */
export declare function modelOfBody(body: Uint8Array | string): string | undefined;
export interface CostReservation {
    /** Micro-dollars held on the meter before the call. */
    readonly reserveMicros: number;
    readonly inputTokens: number;
    readonly outputTokens: number;
    readonly rates: ModelEgressPriceRates;
    /** False for a model with no price of its own: its settled cost is its reservation, marked estimated. */
    readonly priced: boolean;
}
/** The reservation for one call: input bytes / 4 (rounded up) tokens at the input rate, plus the request's maximum output tokens (or the row's default) at the output rate. */
export declare function reserveEstimate(args: {
    readonly row: Pick<ModelEgressRow, "prices" | "fallbackPrice" | "defaultMaxOutputTokens"> & {
        readonly externalInputReserveTokens?: number | undefined;
    };
    readonly model: string | undefined;
    readonly inputBytes: number;
    readonly maxOutputTokens: number | undefined;
    /** The request names a file or cached content (`hasExternalInput`): its input is unknown, so the input estimate is at least the row's external-input reservation. */
    readonly externalInput?: boolean;
}): CostReservation;
/** True when the spend on a meter is ABOVE its cap: the call that took it there was the one call the cap may be overrun by (DECISIONS 165), and the task takes no further call. */
export declare function isOverCap(spentMicros: number, capMicros: number): boolean;
/** The words for the call after an overrun, fixed in code. */
export declare const MODEL_EGRESS_OVERRUN_SENTENCE = "budget exceeded by one call";
export interface CostSettlement {
    /** True when the settled cost is above what was reserved. Informational: the cap is overrun only when the SPEND passes the cap (`isOverCap`), not whenever one call costs more than its estimate. */
    readonly aboveReservation: boolean;
    readonly costMicros: number;
    /** True when the cost is the reservation, not the provider's report: an unpriced model, a call with no usage, a stream that was cut off. */
    readonly estimated: boolean;
}
/**
 * The cost to settle on the meter. Complete answer, priced model, usage reported: exactly that usage at the rates. Anything else (unpriced model, no usage in the answer, a stream cut off) keeps the full reservation
 * (estimated); a cut-off stream that reported partial usage keeps whichever is HIGHER, so the meter never errs low.
 */
export declare function settleCost(args: {
    readonly reservation: CostReservation;
    readonly usage: {
        readonly inputTokens: number;
        readonly outputTokens: number;
    } | undefined;
    readonly complete: boolean;
}): CostSettlement;
