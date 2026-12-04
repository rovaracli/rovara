import { type ModelEgressClass } from "./classify.js";
/** Which round the lines are for. `working` and `check_unsealed` are unsealed (the by-name block only); `check_sealed` is the sealed round (no route out exists). An unknown value is read as unsealed. */
export declare const MODEL_EGRESS_ROUND_KINDS: readonly ["working", "check_unsealed", "check_sealed"];
export type ModelEgressRoundKind = (typeof MODEL_EGRESS_ROUND_KINDS)[number];
export interface ModelEgressLedger {
    /** The class of each call the round made. */
    readonly classes: readonly ModelEgressClass[];
    /** The task cap in micro-dollars, for the cap sentence. */
    readonly capMicros?: number;
    /** Every host the redirect catcher saw a client call (untrusted: a Host header or a TLS hello). */
    readonly observedHosts?: readonly unknown[];
    /** The hosts that must not be reached directly (F0a's `modelHostBlockList`). */
    readonly blockList?: readonly string[];
    /** The domain suffixes whose every subdomain is blocked (F0a's `modelHostSuffixBlockList`: Azure OpenAI). */
    readonly hostSuffixes?: readonly string[];
    /** Calls refused because the row is a Bedrock row (SigV4 is not built). */
    readonly bedrockCalls?: number;
}
/** At most this many escaped hosts get a line each; the rest are counted. */
export declare const MODEL_EGRESS_ESCAPE_LINES_MAX = 5;
/**
 * The lines for one round, in a fixed order: the residual line first when the round is unsealed, then one line per not-run class the ledger holds, then one line per escaped host or unlisted model host (at most five, then a count), then the Bedrock line.
 * Never throws; a malformed ledger gives fewer lines, never an invented one. No returned line has "sealed" without "not " before it.
 */
export declare function evidenceLinesFor(roundKind: ModelEgressRoundKind, ledger: ModelEgressLedger): string[];
