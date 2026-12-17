import { type PlanCheckDoubtType } from "./task-workflow.js";
export declare const PLAN_CRITIQUE_INFO_STRING = "rovara-plan-critique";
/** The most characters of one point. */
export declare const PLAN_CRITIQUE_POINT_MAX_CHARS = 500;
/** The header of the block that gives a planner the critic's points: they are advice, and the planner decides what to change. */
export declare const PLAN_CRITIC_BLOCK_HEADER = "A second model's review of this plan (advice; you decide what to change):";
export interface ReadPlanCritiquePoint {
    id: string;
    severity: "blocking" | "note";
    text: string;
    claimId?: string;
    /** The proposed check the point is about, by its id in the plan. */
    checkId?: string;
    /** P3 (owner D1): what a point about a check doubts (`cannot_prove`, `convention`, `broken`). Absent: untyped, read as `cannot_prove` for every claim of the check. */
    doubt?: PlanCheckDoubtType;
    /** With `doubt: "cannot_prove"`: the claims the check cannot show (plain claim ids only; others are left out). */
    claimIds?: string[];
}
export type ReadPlanCritique = {
    ok: true;
    verdict: "ok" | "revise";
    points: ReadPlanCritiquePoint[];
} | {
    ok: false;
    error: string;
};
/** A proposed check's id in a plan: `proposed-1`, `feedback-1-2`. */
export declare const PLAIN_CHECK_ID: RegExp;
/**
 * The critic's verdict and points from the last `rovara-plan-critique` block of its answer. A missing, unclosed or unreadable block, or a verdict that is neither `ok` nor
 * `revise`, is an `error` in words the critic can fix. A point that is not an object, has no text or has an unknown severity is left out; an id or claim id that is not plain
 * is replaced (the id) or left out (the claim id). The points are cut to `PLAN_CRITIC_POINTS_MAX`, blocking ones first, so a long list of notes never hides the one that matters.
 */
export declare function readPlanCritique(answer: string): ReadPlanCritique;
