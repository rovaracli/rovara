import { type DesignFinding, type DesignReviewActor, type DesignReviewRound, type FindingResolution, type WorkflowDesignReview } from "./design-review.js";
/** The review is switched on and waits for its first design: the only state in which a submitted design document is admitted to the review. */
export declare function designReviewAwaitsDesign(review: WorkflowDesignReview | undefined): boolean;
/** The review has begun and has not ended: any status but the three that ended it. */
export declare function designReviewActive(review: WorkflowDesignReview | undefined): boolean;
/** Whether a workflow's plan-check stage is the design review's, not the plan check's. A design is only reviewed in the DESIGN phase of a Full task. */
export declare function workflowIsDesignReviewing(workflow: {
    designReview?: WorkflowDesignReview | undefined;
    reviewPhase?: string | undefined;
}): boolean;
/** Money is kept to the micro-dollar: no floating-point drift can push a total over a cap or under zero. */
export declare const addDesignUsd: (a: number, b: number) => number;
export type DesignReviewCapRoom = {
    kind: "fits";
    roomUsd: number;
} | {
    kind: "no_cap";
}
/** Nothing is left under the cap. */
 | {
    kind: "at_cap";
}
/** The estimate is known and is more than what is left under the cap: a person raises the cap or picks a lower tier. */
 | {
    kind: "over_cap";
    roomUsd: number;
}
/** There is no price: a person's one tap approves the spend (the cap still holds). */
 | {
    kind: "no_price";
    roomUsd: number;
};
/**
 * Whether a round may start under the cap stored on the review (3.2: spend never exceeds the cap; 3.6: no price needs a tap). `estimateUsd` is what the round or rounds still to run are
 * expected to cost; spend so far is already in `spentUsd`. The broker reads this to choose between starting and holding for the cost card; `startDesignReview` enforces it.
 */
export declare function designReviewCapRoom(review: Pick<WorkflowDesignReview, "capUsd" | "spentUsd" | "estimateUsd">, estimateUsd?: number): DesignReviewCapRoom;
/**
 * A person asked for changes to the design: it is reviewed afresh (two new rounds), and what it cost stays counted toward the task's cap. The paid rounds of the design that was sent
 * back are archived on the record (bounded), not thrown away, so "what did we pay for" and the proof line keep their source.
 * - A review that stopped at the cost cap (or has no room left under it) stays stopped: only a person's raised cap or lower tier opens it again.
 * - After DESIGN_REVIEW_REARMS_MAX re-reviews the review does not run again: it is "not run" (`rearm_limit`) until a person changes the cap or the tier.
 * - Only a review a person or the setting asked for is re-armed; one that was skipped or never on is left as it is.
 */
export declare function rearmedDesignReview(review: WorkflowDesignReview, sentBack: {
    at: string;
    by: DesignReviewActor;
}): WorkflowDesignReview;
/** A finding and what the planner did with it, for one round. */
export declare function resolutionOf(round: DesignReviewRound, findingId: string): FindingResolution | undefined;
/** Every finding of the round has a resolution. */
export declare function designRoundResolved(round: DesignReviewRound): boolean;
/** Whether a round has a reviewer whose result counts (the broker verified it was fresh and read-only). */
export declare function designRoundHasResult(round: DesignReviewRound): boolean;
/** The finding of an earlier round with the same fingerprint (section plus normalised text), if the round raised it before: the card shows "raised again". */
export declare function designFindingRaisedBefore(review: Pick<WorkflowDesignReview, "rounds">, roundNumber: number, finding: Pick<DesignFinding, "fingerprint">): DesignFinding | undefined;
export declare const DESIGN_DISAGREEMENT_KINDS: readonly ["contested", "unresolved", "unchecked_fix", "oscillation"];
export type DesignDisagreementKind = (typeof DESIGN_DISAGREEMENT_KINDS)[number];
export interface DesignDisagreement {
    round: 1 | 2;
    findingId: string;
    severity: "blocker" | "major";
    /**
     * contested: the planner contested a blocker with evidence (both sides are shown);
     * unresolved: nobody resolved it (the review stopped at the cost cap, the planner's revision failed, or the loop ended);
     * unchecked_fix: the planner says it fixed it in the last round, and no reviewer read the fix;
     * oscillation: fixing it would undo an earlier fix, so the loop ended and a person decides.
     */
    kind: DesignDisagreementKind;
    raisedAgain: boolean;
}
/**
 * What the approver sees under "Disagreements" once the review is over: every blocker or major of the last round that has a result, unless it was fixed and read again, or answered by a
 * person, plus every contested blocker. A contested major is settled (3.2 lists contested blockers only). A nit is never listed. An empty list is also the answer while the review is still
 * running: the list belongs to a review that has ended. The card is at least medium risk while this list has anything in it.
 */
export declare function designReviewDisagreements(review: WorkflowDesignReview | undefined): DesignDisagreement[];
/** How many planner revisions the review has used: one for each round whose findings the planner resolved. Never more than DESIGN_REVIEW_ROUNDS_MAX. */
export declare function designReviewRevisionsUsed(review: Pick<WorkflowDesignReview, "rounds">): number;
/** The three places a design review waits on people (3.7): the question card, the cost hold's card, and the design card's decision. */
export type DesignWaitKind = "answers" | "cost" | "decision";
export interface DesignWait {
    kind: DesignWaitKind;
    /** When this wait began (or began again, after a person resumed it): the clock for the reminders and the park. */
    since: string;
    parkedAt?: string;
    closedAt?: string;
    resumedBy?: {
        actorId: string;
    };
}
/**
 * Which wait on people a workflow is in right now, or undefined. Pure, browser-safe, and read from the snapshot alone: the answers wait is PLAN/WAITING with the review "waiting_answers" (its record is
 * `waiting`); the cost hold is PLAN_CRITIQUE/WAITING "waiting_cost"; the decision is PLAN_REVIEW/WAITING once the review has ended ("done", "not_run" or "stopped_at_cap"), in the design phase of a Full task.
 * The last two keep a record only once parked or resumed, and only the one that names this very revision counts (a record from an earlier wait is ignored), so they start at the workflow's `updatedAt`.
 */
export declare function designWaitOf(workflow: {
    stage: string;
    state: string;
    revision: number;
    updatedAt: string;
    path?: string | undefined;
    reviewPhase?: string | undefined;
    designReview?: WorkflowDesignReview | undefined;
}): DesignWait | undefined;
