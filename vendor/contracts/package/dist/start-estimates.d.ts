/** Negotiated advisory quote. No reservation or spending authority is conveyed. */
export type QuoteField<T> = {
    state: "available";
    value: T;
} | {
    state: "unavailable";
    reason: "not_measured" | "missing_price" | "unreadable" | "restricted" | "legacy_data" | "not_applicable";
};
/**
 * `scopeLabels`: the caller can read a Full option that prices its planning alone (`scope: "planning"`). Only a caller that says so is sent that label; every other caller reads the option as it always did (`whole_task`), so a client from before the
 * label never refuses a quote. What a Full option's range covers is also readable from its stages (`quotePlanningOnly`), which no older client needs to understand.
 */
export interface PreviewRequestV2 {
    requestId?: string;
    quoteVersion: 2;
    inputText?: string;
    options?: {
        designReview?: boolean;
        secondReview?: boolean;
        eval?: boolean;
    };
    scopeLabels?: true;
}
/** What an option's range covers: the whole task (a Quick path, or any quote an older client asks for), or only the planning stages (a Full path: build, test and review are priced from the plan once it exists). */
export type QuoteScope = "whole_task" | "planning";
export interface QuoteRange {
    lowMicros: number;
    highMicros: number;
}
export interface QuoteModel {
    provider: string;
    modelId: string;
}
export interface QuoteSource {
    kind: "rovara_ai" | "company_key";
    id: string;
    name: string;
    provider: string;
    connectionRevision: string;
}
export interface QuotePrice {
    authority: "gateway" | "local_provider";
    version: string;
    hash: string;
    fetchedAt: string;
}
export type QuoteLimitScope = "engine_task" | "project_task" | "engine_day" | "gateway_task" | "project_month" | "person_month" | "company_month" | "purpose_month";
export interface QuoteLimit {
    scope: QuoteLimitScope;
    maximumMicros: QuoteField<number>;
    availableMicros: QuoteField<number>;
    heldMicros: QuoteField<number>;
    resetAt: QuoteField<string>;
}
export interface EstimateBasis {
    kind: "default" | "history" | "blended";
    defaultVersion: QuoteField<string>;
    samples: number;
    effectiveSamples: number;
    newestSampleAt: QuoteField<string>;
    modelPriced: boolean;
    confidence: "low" | "medium" | "high";
    interval: QuoteField<{
        lowQuantile: number;
        highQuantile: number;
        targetCoverage: number;
        observedCoverage: QuoteField<number>;
        validationSamples: number;
    }>;
}
export interface StageQuote {
    stage: string;
    optional: boolean;
    included: boolean;
    range: QuoteField<QuoteRange>;
    basis: EstimateBasis;
    model: QuoteField<QuoteModel>;
    source: QuoteField<QuoteSource>;
    price: QuoteField<QuotePrice>;
}
export interface RestrictedQuoteBinding {
    scope: "RESTRICTED";
    blocked: boolean | null;
    bindingScope?: QuoteLimitScope;
}
export interface PathQuote {
    path: "QUICK" | "FULL";
    scope: QuoteScope;
    range: QuoteField<QuoteRange>;
    basis: EstimateBasis;
    stages: StageQuote[];
    planningAllowanceMicros: QuoteField<number>;
    initialHoldMicros: QuoteField<number>;
    limits: QuoteLimit[];
    limitCoverage: "complete" | "partial";
    firstBindingLimit: QuoteField<RestrictedQuoteBinding | {
        scope: QuoteLimitScope;
        appliesAt: "start" | "next_call" | "task_total";
        requiredMicros: QuoteField<number>;
        availableMicros: number;
        blocked: boolean | null;
        reason: "tightest_known" | "held" | "exhausted" | "overrun";
    } | null>;
    notices: Array<"path_may_escalate" | "legacy_dollar_default" | "optional_cost_unavailable" | "compute_excluded" | "limits_partial">;
}
export interface RestrictedPathQuote {
    path: "QUICK" | "FULL";
    scope: QuoteScope;
    range: QuoteField<QuoteRange>;
    taskMaximumMicros: QuoteField<number>;
    limitCoverage: "complete" | "partial";
    firstBindingLimit: QuoteField<RestrictedQuoteBinding>;
    notices: PathQuote["notices"];
}
export interface PreviewV2 {
    quoteVersion: 2;
    kind: "comparison";
    orgId: string;
    project: string;
    quoteId: string;
    asOf: string;
    expiresAt: string;
    inputsDigest: string;
    policyRevision: string;
    currency: "USD";
    options: [(PathQuote | RestrictedPathQuote) & {
        path: "QUICK";
    }, (PathQuote | RestrictedPathQuote) & {
        path: "FULL";
    }];
}
export declare function parsePreviewRequestV2(raw: unknown): PreviewRequestV2 | undefined;
export declare function parsePreviewV2(raw: unknown): PreviewV2 | undefined;
/** Member view: only this task's range and per-task maximum carry figures.
 * Remaining amounts, holds, history and planning exposure never leave this boundary.
 * Idempotent so Cloud can restrict full and already-restricted Code quotes alike.
 */
export declare function restrictPreviewV2(quote: PreviewV2): PreviewV2;
/**
 * Whether an option's range prices the planning stages alone: a quote that labels it (`scope: "planning"`), or one whose stage list shows a stage that is not optional and not included (a Full path's build, test and review, priced from
 * the plan later). A member's restricted quote carries no stages, so only its label says it.
 */
export declare const quotePlanningOnly: (option: Pick<PathQuote | RestrictedPathQuote, "scope"> & {
    stages?: ReadonlyArray<{
        optional: boolean;
        included: boolean;
    }>;
}) => boolean;
/**
 * The words a Start box shows for an option's range: "Planning: up to $X" for a range that prices planning alone (so a Full path is never read as cheaper than a Quick path whose range is the whole task), "about $A to $B" otherwise.
 * Undefined when the range is not known.
 */
export declare function startQuoteWords(option: Pick<PathQuote | RestrictedPathQuote, "scope" | "range"> & {
    stages?: ReadonlyArray<{
        optional: boolean;
        included: boolean;
    }>;
}): string | undefined;
