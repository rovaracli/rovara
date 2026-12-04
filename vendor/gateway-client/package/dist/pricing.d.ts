/**
 * The size of request text counted as one input token: low (most text and code runs 3.5 to 4 per token), so a count made at it is high, never low.
 * The worker's pre-call bound and the gateway's own-key hold both count a request's size at this one rate, rounded up.
 */
export declare const REQUEST_SIZE_PER_TOKEN = 3;
/** The input tokens a request of this size (characters, or UTF-8 bytes) is counted at: its size over `REQUEST_SIZE_PER_TOKEN`, rounded UP. */
export declare function inputTokensOfSize(size: number): number;
/** Micro-dollars in one US dollar. */
export declare const MICROS_PER_USD = 1000000;
/** The providers a price is keyed by. Anything else is `other` (a company's own gateway address, an aggregator, a self-hosted model). */
export declare const PRICE_PROVIDERS: readonly ["bedrock", "anthropic", "openai", "openrouter", "google-ai-studio", "vertex", "azure", "other"];
export type PriceProvider = (typeof PRICE_PROVIDERS)[number];
/** The price provider a name used anywhere in the product stands for: the gateway's (`bedrock`, `gemini`, `vertex`), Pi's catalog (`amazon-bedrock`, `google`), LiteLLM's (`bedrock_converse`, `vertex_ai-*`) and the egress rows (`azure-openai`). */
export declare function priceProviderOf(name: string): PriceProvider;
/** What a model costs, in whole micro-dollars per million tokens. A cache rate a source does not carry is absent, never zero. */
/** All four rates, every one given. */
export interface FullRatesMicrosPerMTok {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
}
export interface RatesMicrosPerMTok {
    input: number;
    output: number;
    cacheRead?: number | undefined;
    cacheWrite?: number | undefined;
}
/** The tokens of one call or one task, by class. `input` is the uncached input; the cache classes are counted apart. */
export interface TokenCounts {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
}
/** Dollars (as a catalog lists them, per million tokens) as whole micro-dollars, to the nearest. */
export declare function usdToMicros(usd: number): number;
/** Micro-dollars as dollars. */
export declare function microsToUsd(micros: number): number;
/** The dearer of two rates, class by class. A cache rate a side lacks counts at that side's input rate, as the metering port reads it. */
export declare function dearerRates(left: RatesMicrosPerMTok, right: RatesMicrosPerMTok): FullRatesMicrosPerMTok;
/** What a usage costs at a rate, in whole micro-dollars, to the NEAREST (the broker's ledger). A cache rate that is absent counts at the input rate. */
export declare function costMicrosNearest(tokens: TokenCounts, rates: RatesMicrosPerMTok): number;
/** A whole-number product (tokens times micro-dollars per million) as micro-dollars, rounded UP: the gateway's and the egress meter's rule, so a call is never counted below what it cost. */
export declare function ceilMicros(perMillionProduct: bigint): number;
/** What a usage costs at a rate, in whole micro-dollars, rounded UP, in BigInt so a large count at a large rate loses nothing. Cache rates must be given (a quote states all four). */
export declare function costMicrosUp(tokens: TokenCounts, rates: FullRatesMicrosPerMTok): number;
/** Micro-dollars for one token class at one rate, rounded up. Throws RangeError when an input is not a whole number or the cost cannot be held exactly. */
export declare function microsForTokens(tokens: number, microsPerMTok: number): number;
/** The rate, both ways, of a model nothing prices when nothing known bounds it: $100 per million tokens. High on purpose: an unpriced model is charged its full hold and marked estimated, never $0. */
export declare const UNKNOWN_MODEL_FLAT_MICROS_PER_MTOK = 100000000;
/** DEC 172: a model nothing prices is counted at this multiple of the dearest rate the provider is known to charge (a newly listed model may cost half as much again). */
export declare const UNKNOWN_MODEL_CAUTION_FACTOR = 1.5;
/** Unknown cached reads cannot cost more than the model's own input rate. */
export declare const UNKNOWN_CACHE_READ_FACTOR = 1;
/** The highest current provider cache-write multiplier (a 1-hour write), applied to the model's own input rate when the source states no write rate. */
export declare const UNKNOWN_CACHE_WRITE_FACTOR = 2;
/** Conservative unknown long-context rate: this multiple of the model's own base rate. */
export declare const UNKNOWN_LONG_CONTEXT_FACTOR = 2;
/**
 * The rate, both ways, a model nothing prices is counted at: 1.5 times the dearest rate known for its provider when there is one (`dearestKnown`), else `ceiling` when it is a valid rate (an operator's own
 * flat bound), else the flat $100. One rule for the gateway's endpoint and snapshot paths; the broker's own cautious figure (`BROKER_UNKNOWN_MODEL_RATES`) is kept apart until the owner decides to join them.
 */
export declare function unknownModelRate(dearestKnown?: number, ceiling?: number): number;
/** A rate scaled by exactly 1.5 (a whole number plus its half, rounded up), saturating at the largest safe integer instead of losing precision. */
export declare const cautionScale: (rate: number) => number;
/** The scale above would saturate: the rate is too large to count exactly, so the price needs an operator's eyes. */
export declare const cautionOverflows: (rate: number) => boolean;
/**
 * What the broker's ledger charges a model no table prices, per million tokens: a cautious fixed price (a top-tier frontier model's list price; not the catalog's maximum). Never $0 (DEC 172/216).
 * Kept at its own figure ($15 in, $75 out) so the move to one vocabulary changes no charge; whether it joins the gateway's rule is the owner's call (pricing review P11).
 */
export declare const BROKER_UNKNOWN_MODEL_RATES: FullRatesMicrosPerMTok;
/** Where a rate came from: a price list, the gateway's own answer, an administrator's typed figure, or the unknown-model rule. */
export type RateBasis = "listed" | "gateway-reported" | "admin-typed" | "cautious";
export interface BookedRates {
    rates: RatesMicrosPerMTok;
    basis: RateBasis;
}
export interface RateBook {
    /** Adds a rate. A model booked twice (two rows that name one identity, such as a model's regional profiles) keeps the dearer rate class by class, so a count is never below either row. */
    set(provider: string, model: string, rates: RatesMicrosPerMTok, basis?: RateBasis): void;
    /** The booked rate of a model, or undefined when none is booked. */
    find(provider: string, model: string): BookedRates | undefined;
    /** The booked rate, or the unknown-model rule's (`basis: "cautious"`, 1.5 times the dearest rate booked for that provider, else the flat ceiling): never undefined, never $0. */
    rateFor(provider: string, model: string): BookedRates;
    readonly size: number;
}
export declare function createRateBook(): RateBook;
