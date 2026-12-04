import { type ModelEgressNotRunClass } from "./model-egress/classify.js";
import type { ModelEgress, ModelEgressScope } from "./ports/model-egress.js";
import type { ModelEgressFrame } from "./model-egress/frame.js";
/** The five classes the model-call ledger calls "not run", plus a provider error: an eval case whose call got no usable answer (an outage, a 5xx, a dropped connection) has no answer to score (DECISIONS 170: "a provider outage gives not run, never a pass"). */
/** And a refusal by the adapter itself (`not_found`, `not_allowed`, `bad_request`, `too_large`, `ssrf`): no model answered, so there is nothing to score. Decided explicitly for every refusal word (a harness fault is not a measured answer). */
export type EvalNotRunClass = ModelEgressNotRunClass | "provider_error" | "refused";
export declare const EVAL_NOT_RUN_CLASSES: readonly EvalNotRunClass[];
/** Above this share of cases not run, the whole eval is not run (a score over too few cases says nothing). */
export declare const EVAL_NOT_RUN_FRACTION_MAX = 0.2;
/** The most calls in flight at once, whatever a project's settings ask for. */
export declare const EVAL_MAX_IN_FLIGHT_CEILING = 4;
export interface EvalPacingLimits {
    /** Calls at once; at most `EVAL_MAX_IN_FLIGHT_CEILING`. */
    readonly maxInFlight: number;
    /** The task's call budget (D5 default 200). */
    readonly maxCalls: number;
    /** The task's cost budget in micro-dollars (D5 default $2.00). */
    readonly maxCostMicros: number;
    /** The least time between two starts, in milliseconds. */
    readonly spacingMs: number;
}
export declare const EVAL_PACING_DEFAULTS: EvalPacingLimits;
/** What one call settled as: the evidence class word, the whole micro-dollars it cost, and whether it took the spend past the cap. Structural: the egress port's settle fits it. */
export interface EvalCallSettle {
    readonly class: string;
    readonly costMicros: number;
    readonly overrun?: boolean;
}
/** The injected clock: `now` in milliseconds and a `sleep` that resolves after that many. */
export interface EvalClock {
    now(): number;
    sleep(ms: number): Promise<void>;
}
/** One case's call, by position. */
export type EvalCaseCall = (index: number) => Promise<EvalCallSettle>;
export type EvalCaseState = {
    readonly index: number;
    readonly state: "ran";
    readonly class: string;
} | {
    readonly index: number;
    readonly state: "not_run";
    readonly class: EvalNotRunClass;
};
/** What a round leaves behind about its cases: counts only. */
export interface EvalRoundFacts {
    readonly total: number;
    readonly run: number;
    readonly notRun: number;
    readonly byClass: Readonly<Partial<Record<EvalNotRunClass, number>>>;
    /** A call settled over the task's cap, so no further call was made. */
    readonly overrunStop: boolean;
}
/** The facts for a round whose cases each settled with one class word. A word that is not one of the five is a case that ran. */
export declare function evalFactsFromClasses(classes: readonly string[], overrunStop?: boolean): EvalRoundFacts;
/** The facts for a round with no model call that could be refused (an eval that calls nothing outside the process). */
export declare function evalFactsAllRun(total: number): EvalRoundFacts;
export interface EvalPacingResult {
    readonly facts: EvalRoundFacts;
    /** One entry per case, in order: its position, whether it ran, and the class word. */
    readonly cases: readonly EvalCaseState[];
    readonly peakInFlight: number;
    readonly started: number;
    readonly spentMicros: number;
    /** "budget exceeded by one call" when the round stopped after an overrun; absent otherwise. */
    readonly overrunSentence?: string;
}
/**
 * Runs `cases` calls with the pacing rules and returns the facts. Never throws for a call that throws (that case is answered as a provider error and ran). A call that settles with an unreadable cost is treated as having used the
 * whole cost budget, so the round stops starting calls (fail closed).
 */
export declare function runEvalCasesPaced(args: {
    readonly cases: number;
    readonly call: EvalCaseCall;
    readonly clock: EvalClock;
    readonly limits?: Partial<EvalPacingLimits>;
}): Promise<EvalPacingResult>;
/**
 * One eval case's call through the model-egress port: forwards the frame for that case and reads the stream to its settle. The settle's class, cost and overrun flag are all that is kept (never a head, header or body). A stream
 * that ends without a settle, or that throws, answers as a provider error. This is the ONE place the round reads the port, so the wiring step when a real adapter lands is handing a `ModelEgress` and a scope to this function.
 */
export declare function evalCaseCallVia(egress: ModelEgress, scope: ModelEgressScope, frameFor: (index: number) => ModelEgressFrame): EvalCaseCall;
