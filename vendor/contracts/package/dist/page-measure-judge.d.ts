import type { PageMeasurePolicy } from "./page-measure-policy.js";
import { type PageMeasureCouldNotCheck, type PageMeasureExpectation, type PageMeasureSide, type PageMeasuredValue } from "./page-measures.js";
/** Why a judgement is "couldn't check". Fixed codes; never built from a page's or a check's words. */
export declare const PAGE_JUDGE_COULD_NOT_CHECK: readonly ["wrong_measure_type", "invalid_measure", "within_band", "not_opaque", "family_border", "between_neutral_and_colour", "no_family", "unknown_family", "empty_box", "axe_incomplete", "inside_count_mismatch", "unknown_value", "too_few_reads", "unstable_read", "result_disagrees"];
export type PageJudgeCouldNotCheck = (typeof PAGE_JUDGE_COULD_NOT_CHECK)[number];
export type PageJudgement = {
    verdict: "pass";
} | {
    verdict: "fail";
} | {
    verdict: "could_not_check";
    reason: PageJudgeCouldNotCheck;
};
/**
 * A threshold with a band: pass when `margin >= 0`, fail when `margin < -band`, "couldn't check" between. `margin` is how far the measured value is on the passing side of the threshold. Non-finite input is "couldn't check".
 */
export declare function pageThresholdJudgement(margin: number, band: number): PageJudgement;
/** The judgement of one expectation from one measured read, under a policy. Pure. */
export declare function judgePageMeasure(expectation: PageMeasureExpectation, measured: PageMeasuredValue, policy: PageMeasurePolicy): PageJudgement;
export type PageSideJudgement = PageJudgement | {
    verdict: "could_not_check";
    reason: PageMeasureCouldNotCheck;
};
/**
 * The verdict of one side of one assertion: the executor's "couldn't check" as it is; otherwise the stable-read rule (at least `policy.stableReads` reads, all equal), then the recomputed judgement, which must equal the result the
 * executor reported. A side whose reads disagree with its result is "couldn't check" (`result_disagrees`), whichever way it leans.
 */
export declare function judgePageMeasureSide(expectation: PageMeasureExpectation, side: PageMeasureSide, policy: PageMeasurePolicy): PageSideJudgement;
