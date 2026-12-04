import { type SseLineEnding } from "./model-family-common.js";
import { type ModelHelperRequest, type ServableRow } from "./model-serve.js";
import { type ModelCredentialKind } from "./model-families.js";
import { type FailureMode, type FailureSpec } from "./model-failure-pack.js";
import { type ReplyProvenance, type ReplyResultClass } from "./model-reply-provenance.js";
import { type ModelReplySet } from "./model-reply-set.js";
import { type ModelAnswer } from "./model-render.js";
import { type ServedModelFamily } from "./model-served-family.js";
export declare const SERVE_KINDS: readonly ["scripted", "failure_pack", "unmatched", "not_served"];
export type ServeKind = (typeof SERVE_KINDS)[number];
/** The status of an unmatched call: a 4xx no SDK retries, so one unmatched call is one ledger row. */
export declare const UNMATCHED_STATUS = 400;
export interface ServeState {
    /** Calls that reached a served operation so far (any outcome). */
    readonly callCount: number;
    /** Per reply id, the number of calls that matched its other criteria (for `sequence`). */
    readonly matchCounts: ReadonlyMap<string, number>;
}
export declare const INITIAL_SERVE_STATE: ServeState;
export interface ServeRepliesOptions {
    /** Ids in an answer come from this seed. */
    readonly seed: string;
    readonly lineEnding?: SseLineEnding | undefined;
    /** The `created` time in an OpenAI-shaped answer; this code has no clock. */
    readonly created?: number | undefined;
    /** Serve the failure pack: from call `afterCalls + 1` on (default 0: every call). */
    readonly failure?: FailureSpec | undefined;
    readonly state?: ServeState | undefined;
}
export interface ServeRepliesResult {
    readonly answer: ModelAnswer;
    readonly kind: ServeKind;
    readonly resultClass: ReplyResultClass;
    readonly countsTowardProof: boolean;
    /** The row and the operation, once the request reached one. */
    readonly rowId: string | undefined;
    readonly family: ServedModelFamily | undefined;
    readonly operation: string | undefined;
    readonly model: string | undefined;
    readonly credential: ModelCredentialKind | undefined;
    readonly replyId: string | undefined;
    readonly provenance: ReplyProvenance | undefined;
    /** SHA-256 of the served reply's response (never the response itself). */
    readonly replySha256: string | undefined;
    readonly failureMode: FailureMode | undefined;
    /** The fixed sentence the evidence uses for an unmatched or Bedrock call. */
    readonly evidenceSentence: string | undefined;
    readonly nextState: ServeState;
}
/**
 * One request, one answer, one ledger fact set. Finds the row by `/p/<rowId>`, routes by the row's family, then (in this order): serves the failure pack when `options.failure` is set and `afterCalls` calls have already
 * been served; otherwise picks the reply (first match wins) and renders it; otherwise answers "unmatched". Never throws on a request.
 */
export declare function serveModelRequestWithReplies(rows: readonly ServableRow[], replySet: ModelReplySet | undefined, request: ModelHelperRequest, options: ServeRepliesOptions): ServeRepliesResult;
