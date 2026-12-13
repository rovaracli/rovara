export declare const REACHABLE_VERSION = 1;
/** The source kinds a company connects (the gateway's AI_SOURCE_KINDS). */
export declare const REACHABLE_SOURCES: readonly ["anthropic", "openai", "openrouter", "bedrock", "endpoint"];
export type ReachableSource = (typeof REACHABLE_SOURCES)[number];
export declare const isReachableSource: (value: unknown) => value is ReachableSource;
/** A snapshot is read as current for a day; a read after that refreshes it (the cadence of the design: lists and access daily). */
export declare const REACHABLE_REFRESH_AFTER_MS: number;
/** A snapshot that holds a source that could not be read, or checks cut short by the time limit, is read as current for this long only (the cadence retried sooner). */
export declare const REACHABLE_RETRY_AFTER_MS: number;
/** The words a company sees when its day's model checks are used up: no error, only when they continue. */
export declare const REACHABLE_CHECKS_TOMORROW = "Rovara checks models again tomorrow.";
/** A model's tool-call and structured-output check is made again after a week (the design's "probes weekly"). */
export declare const REACHABLE_PROBE_AGAIN_AFTER_MS: number;
/** The most models one snapshot holds (the stored item stays far under DynamoDB's 400 KB). */
export declare const REACHABLE_MODELS_MAX = 200;
/** Why a model is not usable now, as a fixed word. Each has plain words (`reachableMessage`). */
export declare const REACHABLE_REASONS: readonly ["not_switched_on", "not_in_region", "blocked_by_account", "limited_access", "needs_account_setting", "not_in_role", "key_cannot_use", "provider_settings", "retired", "session_problem"];
export type ReachableReason = (typeof REACHABLE_REASONS)[number];
/** Why a whole source could not be read, as a fixed word. */
export declare const SOURCE_REASONS: readonly ["role_needs_update", "key_refused", "list_unavailable", "role_refused", "no_models", "not_switched_on_here", "key_cannot_list"];
export type SourceReason = (typeof SOURCE_REASONS)[number];
export type ReachableState = "ready" | "unavailable" | "unchecked";
export interface ReachableAvailability {
    state: ReachableState;
    reason?: ReachableReason; /** Plain words for a person, written by the gateway from the reason (fixed text, never provider text). */
    message?: string;
}
export type ToolUseFact = "passed" | "failed" | "unchecked";
/** How the model answers in a required shape: `strict` the provider enforces it, `tool` the model fills a declared tool correctly, `none` it did not, `unchecked` not tried yet. */
export type StructuredFact = "strict" | "tool" | "none" | "unchecked";
export type PriceBasis = "list" | "endpoint_dearest" | "typed" | "gateway";
/** Micro-dollars per million tokens, by class (the gateway's own unit). Cache classes are absent when the source lists none. */
export interface ReachablePrices {
    inputMicrosPerMTok: number;
    outputMicrosPerMTok: number;
    cacheReadMicrosPerMTok?: number;
    cacheWriteMicrosPerMTok?: number;
    basis: PriceBasis;
}
export interface ReachableModel {
    source: ReachableSource;
    /** The name Rovara offers it as (the agent model name). */
    name: string;
    /** The id the source is called with. */
    id: string;
    /** What two sources share for one model (the same model reached two ways has the same identity). */
    identity: string;
    displayName?: string;
    maker?: string;
    availability: ReachableAvailability;
    prices?: ReachablePrices;
    contextTokens?: number;
    maxOutputTokens?: number;
    /** ms (UTC): when the model was launched, and when its maker shuts it down, when the source says. */
    launchedAt?: number;
    shutsDownAt?: number;
    toolUse: ToolUseFact;
    structuredOutput: StructuredFact;
    /** ms (UTC) of the check that produced `toolUse` and `structuredOutput`, and the model version it ran for (a new version is checked again). */
    checkedAt?: number;
    checkedVersion?: string;
    /** The routing the id carries (`us.`, `eu.`, `global.`), when it has one. */
    routing?: string;
}
export declare const SOURCE_STATES: readonly ["ok", "needs_attention", "failed", "not_connected"];
export interface ReachableSourceStatus {
    source: ReachableSource;
    state: (typeof SOURCE_STATES)[number];
    reason?: SourceReason;
    message?: string;
    checkedAt: number;
    models: number;
    region?: string;
}
export interface ReachableSnapshot {
    v: typeof REACHABLE_VERSION;
    companyId: string;
    takenAt: number;
    sources: ReachableSourceStatus[];
    models: ReachableModel[];
    /** How long this snapshot is read as current, when shorter than a day (REACHABLE_RETRY_AFTER_MS: a source failed or the checks ran out of time). Absent: a day. */
    staleAfterMs?: number;
    /** One fixed sentence for a person (REACHABLE_CHECKS_TOMORROW when the company's day of model checks is used up). Never an error, never provider text. */
    notice?: string;
}
export interface MessageFacts {
    model: string;
    region?: string | undefined;
    role?: string | undefined;
}
/** The three actions the company's Rovara role needs for the model list (the statement the role template carries, bedrock-byo.ts). */
export declare const BEDROCK_DISCOVERY_ACTIONS: readonly ["bedrock:ListFoundationModels", "bedrock:ListInferenceProfiles", "bedrock:GetFoundationModelAvailability"];
/** The words for a model that is not usable now (AWS removed the Model access page: a third-party model is opened once in the model catalog). */
export declare function reachableMessage(reason: ReachableReason, facts: MessageFacts): string;
/** The words for a source that could not be read. `role_needs_update` names the exact statement to add to the role. */
export declare function sourceMessage(reason: SourceReason): string;
/** One Rovara call, in tokens: about 4K fresh input, 40K cached input, 4K cache write and 1.2K output (the broker's own CALL_MIX, pinned equal by a test). */
export declare const CALL_MIX_TOKENS: Readonly<{
    input: 4000;
    output: 1200;
    cacheRead: 40000;
    cacheWrite: 4000;
}>;
/**
 * Whether calls to this model get a cache discount: Claude on the Anthropic key or Bedrock InvokeModel, and every OpenAI or OpenRouter model (they cache on their own and report `cached_tokens`). The broker's
 * `modelHasPromptCache`, pinned equal by a test; this package cannot import the broker's contracts. Other Bedrock models and own endpoints get none.
 */
export declare const reachableHasPromptCache: (model: Pick<ReachableModel, "source" | "id">) => boolean;
/**
 * The price of one call on that mix, in micro-dollars. A model with no cached-input price pays its input price on the cached tokens; one with no cache-write price pays its input price on the write
 * tokens (design 2.3). A model named (`model`) that has no prompt cache pays its input price on both, whatever cache prices its list shows. Never negative; a model with no price has none.
 */
export declare function callPriceMicros(prices: Pick<ReachablePrices, "inputMicrosPerMTok" | "outputMicrosPerMTok" | "cacheReadMicrosPerMTok" | "cacheWriteMicrosPerMTok">, model?: Pick<ReachableModel, "source" | "id">): number;
export declare const PROPOSAL_SHUTDOWN_DAYS = 60;
export declare const PROPOSAL_MIN_CONTEXT_TOKENS = 200000;
export declare const DROP_WHY: readonly ["unavailable", "unchecked_access", "no_price", "tool_failed", "tool_unchecked", "no_structured_output", "shuts_down_soon", "context_too_small", "dearer_twin"];
export type DropWhy = (typeof DROP_WHY)[number];
/** A model the rule may choose from: reachable, priced, checked, with its price on Rovara's call mix. */
export interface ProposalCandidate {
    source: ReachableSource;
    name: string;
    id: string;
    identity: string;
    displayName?: string;
    maker?: string;
    prices: ReachablePrices;
    callPriceMicros: number;
    structuredOutput: "strict" | "tool";
    launchedAt?: number;
    contextTokens?: number;
    maxOutputTokens?: number;
    routing?: string;
}
export interface ProposalInput {
    candidates: ProposalCandidate[];
    dropped: Array<{
        source: ReachableSource;
        name: string;
        why: DropWhy;
    }>;
}
/**
 * The models the proposal rule may choose from, from facts only (steps A and B of the design): a model is dropped when the company cannot call it now, it has no exact price, it failed the tool-call check
 * or did not fill a required shape, it shuts down within 60 days, or its context is under 200K tokens. One price per model on Rovara's call mix; a model reached through two sources keeps the cheaper.
 * The order is stable (dearest first, then name), so a rule built on it is repeatable. No ratings, no model names.
 */
export declare function proposalInput(snapshot: Pick<ReachableSnapshot, "models">, nowMs: number): ProposalInput;
/** One model as stored, or undefined when it is not a model this release can read (the whole snapshot is then not read: never a partial list that looks complete). */
export declare function parseReachableModel(value: unknown): ReachableModel | undefined;
/** A snapshot as stored or sent: exactly this shape, or undefined. A newer version, an unknown source or reason, or one unreadable model leaves the whole thing unread. */
export declare function parseReachableSnapshot(value: unknown): ReachableSnapshot | undefined;
/** Whether a snapshot is older than the refresh cadence (a day, or its own shorter `staleAfterMs`), or has none. */
export declare const reachableStale: (snapshot: (Pick<ReachableSnapshot, "takenAt"> & {
    staleAfterMs?: number;
}) | undefined, nowMs: number) => boolean;
