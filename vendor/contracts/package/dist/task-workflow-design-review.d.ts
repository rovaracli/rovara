import { z } from "zod";
import { DESIGN_REVIEW_NOT_RUN_REASONS, type DesignReviewTier } from "./design-review.js";
import type { AskSurface } from "./ask-card.js";
import { type WorkflowSnapshot } from "./task-workflow-node.js";
/** The most the stored review may weigh as JSON. A task's whole record is limited to 400 KB, and the review shares it with everything else; an over-large review is refused, not trimmed. */
export declare const DESIGN_REVIEW_RECORD_MAX_BYTES = 150000;
/** Why a task whose design nobody decided was closed (30 days parked, 3.7). Fixed text: no model words. */
export declare const DESIGN_NOT_DECIDED_MESSAGE = "Closed: nobody decided the design.";
declare const StartSchema: z.ZodObject<{
    decidedBy: z.ZodEnum<{
        person: "person";
        auto: "auto";
        always: "always";
    }>;
    reasons: z.ZodArray<z.ZodEnum<{
        auth: "auth";
        money: "money";
        infrastructure: "infrastructure";
        new_api: "new_api";
        api_change: "api_change";
        data_model: "data_model";
        cross_repo_or_service: "cross_repo_or_service";
        new_dependency: "new_dependency";
        pii: "pii";
        small_change: "small_change";
        bug_fix: "bug_fix";
    }>>;
    note: z.ZodOptional<z.ZodString>;
    tier: z.ZodEnum<{
        light: "light";
        standard: "standard";
        thorough: "thorough";
    }>;
    capUsd: z.ZodNumber;
    by: z.ZodOptional<z.ZodObject<{
        actorId: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type DesignReviewStart = z.input<typeof StartSchema>;
/**
 * Design review is ON for this task. The caller has already resolved the mode (the person's words, the project setting, Understand's reading); this records it and the cost cap, and it forces
 * the Full path (a task that was Quick becomes Full and starts at the requirements, as the person is told). Allowed in a version 2 workflow whose sequence has a plan check step (the design
 * review runs in that step), in two places:
 * - while the task is ready to plan (PLAN/READY), before any design or plan exists, in the requirements or design phase (or still Quick);
 * - Q4's one-tap "Design first" on a Quick plan's card (PLAN_REVIEW/WAITING): only a person (`decidedBy: "person"`, recorded with who), no design yet. The task goes back to PLAN/READY on the Full
 *   path at the requirements; the Quick plan stays on the task as history and its plan check is dropped. Nothing is approved by this.
 * With it OFF nothing changes anywhere: the snapshot has no `designReview`.
 */
export declare function enableDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    start: DesignReviewStart;
    now: string;
}): WorkflowSnapshot;
/** The estimate is over the cap, or there is no price: a person decides the spend (the approve_spend card). Nothing runs until they do. */
export declare function holdDesignReviewForCost(currentInput: unknown, input: {
    expectedRevision: number;
    estimateUsd?: number;
    now: string;
}): WorkflowSnapshot;
/**
 * B2-m6: a round that a person's approval of an UNPRICED run started from the cost hold is held again (the gate now finds an estimate over the cap, which an approval never lifts). The hold stays at PLAN_CRITIQUE/WAITING
 * "waiting_cost" but is recorded afresh, at a new revision and with the estimate the gate found: the approval named the old revision, so it is not carried over or used up in silence, the card shows the new figure, and a new
 * tap (a raise, a lower tier or a skip) is what goes on. It records no approval.
 */
export declare function reholdDesignReviewForCost(currentInput: unknown, input: {
    expectedRevision: number;
    estimateUsd?: number;
    now: string;
}): WorkflowSnapshot;
/**
 * The reviewers start: from READY, or from the cost hold once a person approved the spend. Round 1 and round 2 start the same way. The cost cap stored on the review is checked HERE, before
 * any round, whoever calls:
 * - no cap on the record, or nothing left under it: refused;
 * - `estimateUsd` (what the round or rounds still to run are expected to cost; the stored estimate is used when none is given) is more than what is left under the cap: refused. A person
 *   raises the cap or picks a lower tier (`raiseDesignReviewCap`, `lowerDesignReviewTier`); an approval of the spend never lifts the cap;
 * - no price known: a person's one tap is needed (`costApproved`, who approved it is recorded), and the cap still holds.
 * From the cost hold `costApproved` is always needed.
 */
export declare function startDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    estimateUsd?: number;
    costApproved?: {
        by: {
            actorId: string;
        };
        approvedUsd?: number;
    };
    now: string;
}): WorkflowSnapshot;
/**
 * The reviewers' model could not be used (the account has no access to it): the same round is tried again on the next model. The caller bounds the attempts; this only moves the workflow.
 * `addedSpendUsd` is what the reviewers of the failed attempt already cost (a lost run still spent it): it is added to the total, which only goes up.
 */
export declare function retryDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    addedSpendUsd?: number;
    now: string;
}): WorkflowSnapshot;
/**
 * A person raises the cost cap for this task (the approve_spend card's "raise the cap", or after a cost stop). The new cap must be higher and inside the limits; who raised it is recorded.
 * Re-reviews and retries start counting again. The review goes back to "estimating" and the cap check runs again when it starts.
 */
export declare function raiseDesignReviewCap(currentInput: unknown, input: {
    expectedRevision: number;
    capUsd: number;
    by: {
        actorId: string;
    };
    estimateUsd?: number;
    now: string;
}): WorkflowSnapshot;
/** A person picks a lower tier (fewer reviewers) so the estimate fits (the approve_spend card's "run at the next lower tier"); who chose it is recorded. `estimateUsd` is the new, lower estimate. */
export declare function lowerDesignReviewTier(currentInput: unknown, input: {
    expectedRevision: number;
    tier: DesignReviewTier;
    by: {
        actorId: string;
    };
    estimateUsd?: number;
    now: string;
}): WorkflowSnapshot;
/**
 * "Retry review" (3.13), the one tap after a review that did not run (`not_run`, or `done` with the reason set for a later round): the design was fine, the review failed, so the same design is reviewed
 * again and the planner is not asked to redo it. At most DESIGN_REVIEW_RETRIES_MAX times; after that a person raises the cap or picks a lower tier. What the failed attempt cost stays counted and the
 * cap check runs again when it starts. A review that stopped at the cap, or hit the re-review limit, is not retried: those need a raised cap or a lower tier.
 */
export declare function retryDesignReviewNotRun(currentInput: unknown, input: {
    expectedRevision: number;
    by: {
        actorId: string;
    };
    estimateUsd?: number;
    now: string;
}): WorkflowSnapshot;
/**
 * The "Retry review" offer for the task page, by the SAME rule as `retryDesignReviewNotRun` (the route re-checks it on every press): undefined when the review is not one that did not run (a skip, the re-review
 * limit, a cap stop, a review that ran or is running); otherwise whether a retry is left and how many.
 */
export declare function designReviewRetryOffer(currentInput: unknown): {
    allowed: boolean;
    retriesLeft: number;
} | undefined;
/**
 * A person chose Skip on the spend card (the cost hold, or the cost question before a design exists). Records `decidedBy: "person_skip"` with who (`skippedBy`), the fixed reason `skipped`, and ends the review without
 * running it: from the cost hold (PLAN_CRITIQUE/WAITING, "waiting_cost") the design goes to the person's card (PLAN_REVIEW/WAITING; "not run" before any round, "done" after one); from PLAN/READY, before a
 * design exists, the task goes on to its design with the review off. Nothing here approves anything. The skip stands: `retryDesignReviewNotRun`, a raised cap and a lower tier refuse it, and a REQUEST_CHANGES
 * does not re-arm it (`rearmedDesignReview`). The caller (the spend handler) has already applied the skip rules for this person.
 */
export declare function skipDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    by: {
        actorId: string;
    };
    now: string;
}): WorkflowSnapshot;
/**
 * The plan check's Retry for a design review that BLOCKED (a rule file that could not be verified, a leftover process, a planner run that failed or ran out of budget): BLOCKED goes back to
 * READY (WAITING when it was waiting for answers) and the block's reason is cleared. A review in the plan check step is "estimating" again, so the cost cap is checked when it starts; one in the
 * planner's step keeps "resolving". Spend is kept. Nothing is approved. (`closeDesignReview` also ends a blocked review.)
 */
export declare function resumeBlockedDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    addedSpendUsd?: number;
    now: string;
}): WorkflowSnapshot;
type NotRunReason = (typeof DESIGN_REVIEW_NOT_RUN_REASONS)[number];
/**
 * One round's result: the reviewers' runs (with whether each was verified fresh and read-only), the merged findings, and what the round spent. Only verified reviewers count: a finding
 * from any other is refused. Where it goes next:
 * - no reviewer gave a result: the person decides (PLAN_REVIEW). The first round is `not_run` with the reason; a later round leaves the review `done` with `notRunReason` set;
 * - the cost cap was reached (`stoppedAtCap`, or the round took the total past the cap stored on the review): `stopped_at_cap`, the findings go to the person unresolved;
 * - no findings, or the loop ended early (a finding of round 2 would undo an earlier fix: `undoesEarlierFix`): `done`, the person decides;
 * - otherwise the planner resolves each finding (PLAN/READY, "resolving"). A finding that an earlier round's contest or decline already settled stays settled (it is carried over, and the
 *   planner is not asked about it again) only when the new finding is no more severe than the one that was settled and the same resolution would be allowed for it (a comprehension finding is never
 *   settled by a contest, a blocker never by a decline or by a lesser finding's resolution); anything else is open for the planner. If nothing is left for the planner, the review is `done`.
 * - two findings of one round may not share a fingerprint (the merge step dedupes exact duplicates), and an oscillation names the round-1 finding it undoes, which must have been fixed.
 */
export declare function submitDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    designDigest: string;
    reviewers: readonly unknown[];
    findings: readonly unknown[];
    mergeModel?: unknown;
    mergeCostUsd?: number;
    undoesEarlierFix?: readonly {
        findingId: string;
        earlierFindingId: string;
    }[];
    stoppedAtCap?: true;
    droppedFindings?: readonly unknown[];
    unreadableFindings?: number;
    now: string;
}): WorkflowSnapshot;
/**
 * The planner cannot resolve every finding without a person (it would otherwise guess): it asks. One question card per round, one to DESIGN_REVIEW_QUESTIONS_MAX questions. The workflow
 * waits (PLAN/WAITING, "waiting_answers") and nothing runs or spends until `answerDesignQuestions`. Nobody approves or answers for the person.
 */
export declare function askDesignQuestions(currentInput: unknown, input: {
    expectedRevision: number;
    questions: readonly unknown[];
    now: string;
}): WorkflowSnapshot;
/**
 * A person answered the question card. Every question needs one answer (an option of that question, words, or both), the answers are cleaned (credentials redacted, control characters made
 * spaces) and kept with who gave them and from which surface, and the planner runs again to resolve the findings (PLAN/READY). `by` is the person the broker authenticated and allowed (the task's owner or a People
 * co-owner, by the Ask's rule `askMayAnswer`; owner decision G1206-256); nothing from the answer's own words says who they are.
 */
export declare function answerDesignQuestions(currentInput: unknown, input: {
    expectedRevision: number;
    answers: readonly unknown[];
    by: {
        actorId: string;
    };
    surface?: AskSurface;
    now: string;
}): WorkflowSnapshot;
/**
 * The wait on people has lasted DESIGN_REVIEW_PARK_AFTER_MS (7 days): the task is parked ("Paused: waiting for the design decision"). The stage and state do not change; the record says it is parked, so the
 * broker releases the model keys and nothing spends. Refused before the time is up. Any eligible person can then resume it, or answer or decide, from the card.
 */
export declare function parkDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    now: string;
}): WorkflowSnapshot;
/** A person resumes a parked design review without answering or deciding: it waits again and the clock starts over. Who resumed it is recorded. */
export declare function resumeParkedDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    by: {
        actorId: string;
    };
    now: string;
}): WorkflowSnapshot;
/**
 * Nobody answered or decided for DESIGN_REVIEW_CLOSE_AFTER_PARKED_MS (30 days parked): the task is closed as "not decided" (CLOSED/COMPLETE, outcome CLOSED). The design, findings and questions stay on the record.
 * It records no decision and approves nothing. Refused before the time is up.
 */
export declare function closeParkedDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    now: string;
}): WorkflowSnapshot;
/**
 * The planner's resolution of the round's findings (PLAN/RUNNING, "resolving"): exactly one for each finding the round did not already settle. Each is fixed (the design changed: a new design
 * document must come with it), contested (with evidence; never a comprehension finding), asked (after the question card was answered) or declined (a nit only). In the last round only fixed
 * or contested are allowed. Code sets `settled` (contested, declined and asked are settled; a fix is not, and stays open until a reviewer reads it again); the planner's value is ignored.
 * Where it goes next: a fixed or asked blocker or major (3.2 as changed 2026-11-03: an asked one whose answer changed the design deserves a second read too), with a round left AND a changed design
 * document, sends the revised design to its second round (PLAN_CRITIQUE/READY, "estimating"; the broker passes a fresh estimate for it); anything else, including an answer that left the design as it
 * was, ends at the person (PLAN_REVIEW). Disagreements are never resolved here: a contested blocker is listed for the approver (`designReviewDisagreements`).
 */
export declare function resolveDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    resolutions: readonly unknown[]; /** B2-m1: findings the planner answered in a way this round does not allow (asked or declined in the last round). They get no resolution and stay open, listed for the person as unresolved; only the last round may leave findings open. */
    leaveOpen?: readonly string[];
    artifact?: unknown;
    now: string;
}): WorkflowSnapshot;
/**
 * The review ends and the design goes to the person (PLAN_REVIEW/WAITING, the approve_design card) with whatever was found. Allowed from any step except while a person's answer is owed
 * (no answer, no approval: that wait is parked and closed by its own timers, never ended here) and from PLAN while the planner has not resolved (its revision failed: the design goes as
 * reviewed, findings unresolved). A BLOCKED step ends here too, as the plan check's does (the block's reason is cleared), so a blocked review is never stuck; `resumeBlockedDesignReview` is the other way out.
 * - `addedSpendUsd` adds what the reviewers of a round that was killed (the stage timeout, a lost run) already cost, so spend toward the cap is not under-counted.
 * - `not_run` needs a reason; with no round recorded the review is `not_run`, with one it stays `done` and `notRunReason` says the later round did not run;
 * - `stopped_at_cap` is the cost cap reached before or between rounds;
 * - `finished` ends a review that has at least one round.
 */
export declare function closeDesignReview(currentInput: unknown, input: {
    expectedRevision: number;
    outcome: "finished" | "stopped_at_cap" | "not_run";
    notRunReason?: NotRunReason;
    addedSpendUsd?: number;
    now: string;
}): WorkflowSnapshot;
export {};
