import { z } from "zod";
export declare const OUTCOME_CLAIMS: readonly ["plan_ready", "review_pass:CRITIC", "review_pass:SECURITY", "proves_change", "risk_low"];
export declare const OutcomeClaimSchema: z.ZodEnum<{
    proves_change: "proves_change";
    plan_ready: "plan_ready";
    "review_pass:CRITIC": "review_pass:CRITIC";
    "review_pass:SECURITY": "review_pass:SECURITY";
    risk_low: "risk_low";
}>;
export type OutcomeClaim = z.infer<typeof OutcomeClaimSchema>;
/** pending: not known yet. held / not_held: the outcome matched / contradicted the claim. closed_unmerged: the PR closed without merging. no_outcome: nothing to score against. */
export declare const OUTCOME_STATES: readonly ["pending", "held", "not_held", "closed_unmerged", "no_outcome"];
export declare const OutcomeStateSchema: z.ZodEnum<{
    pending: "pending";
    held: "held";
    closed_unmerged: "closed_unmerged";
    not_held: "not_held";
    no_outcome: "no_outcome";
}>;
export type OutcomeState = z.infer<typeof OutcomeStateSchema>;
/** Fixed codes for why a sample ended as it did; never free text. */
export declare const OUTCOME_REASONS: readonly ["plan_approved", "plan_skipped", "plan_changes_requested", "plan_rejected", "merged_no_changes_requested", "merged_without_person_review", "changes_requested_by_person", "feedback_round_approved", "ci_passing", "ci_failing", "ci_none", "ci_pending", "proof_unavailable", "closed_unmerged", "task_closed", "superseded", "code_host_unavailable", "github_unavailable"];
export declare const OutcomeReasonSchema: z.ZodEnum<{
    plan_approved: "plan_approved";
    task_closed: "task_closed";
    closed_unmerged: "closed_unmerged";
    plan_rejected: "plan_rejected";
    ci_none: "ci_none";
    plan_skipped: "plan_skipped";
    plan_changes_requested: "plan_changes_requested";
    merged_no_changes_requested: "merged_no_changes_requested";
    merged_without_person_review: "merged_without_person_review";
    changes_requested_by_person: "changes_requested_by_person";
    feedback_round_approved: "feedback_round_approved";
    ci_passing: "ci_passing";
    ci_failing: "ci_failing";
    ci_pending: "ci_pending";
    proof_unavailable: "proof_unavailable";
    superseded: "superseded";
    code_host_unavailable: "code_host_unavailable";
    github_unavailable: "github_unavailable";
}>;
export type OutcomeReason = z.infer<typeof OutcomeReasonSchema>;
/** The stage a claim is kept under: the recipe step the claim is about (`risk` is no step: it is recorded for the task owner's private view only). */
export declare const OUTCOME_STAGES: readonly ["plan_critic", "review", "check", "risk"];
export declare const OutcomeStageSchema: z.ZodEnum<{
    check: "check";
    plan_critic: "plan_critic";
    review: "review";
    risk: "risk";
}>;
export type OutcomeStage = z.infer<typeof OutcomeStageSchema>;
export declare function outcomeStageOf(claim: OutcomeClaim): OutcomeStage;
/** The rate counts samples scored in this many days. */
export declare const OUTCOME_WINDOW_DAYS = 30;
/** Below this many held plus not held, the card says "Not enough history yet". */
export declare const OUTCOME_ENOUGH_SAMPLES = 10;
/** A rate reads at most this many items of one stage (the newest by score time); past it the rate is "based on the latest 2000". */
export declare const OUTCOME_READ_CAP = 2000;
/** One page of the rate's read. */
export declare const OUTCOME_READ_PAGE = 500;
/** A scored sample and its copy are kept this many days after `scoredAt`. */
export declare const OUTCOME_SCORED_KEPT_DAYS = 180;
/** A sample not yet scored is kept this many days after `createdAt`, so one that is never scored still goes away. */
export declare const OUTCOME_PENDING_KEPT_DAYS = 365;
export declare const OutcomeSampleKeySchema: z.ZodObject<{
    pk: z.ZodString;
    sk: z.ZodString;
}, z.core.$strict>;
export type OutcomeSampleKey = z.infer<typeof OutcomeSampleKeySchema>;
export declare const OutcomePullRequestSchema: z.ZodObject<{
    repositoryId: z.ZodString;
    number: z.ZodNumber;
    mergeCommit: z.ZodOptional<z.ZodString>;
    mergedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type OutcomePullRequest = z.infer<typeof OutcomePullRequestSchema>;
/** One sample as the writer gives it (`recordOutcomeSample`). The keys, the entity type and the expiry are added by the store. */
export declare const OutcomeSampleSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    stage: z.ZodEnum<{
        check: "check";
        plan_critic: "plan_critic";
        review: "review";
        risk: "risk";
    }>;
    taskId: z.ZodString;
    claim: z.ZodEnum<{
        proves_change: "proves_change";
        plan_ready: "plan_ready";
        "review_pass:CRITIC": "review_pass:CRITIC";
        "review_pass:SECURITY": "review_pass:SECURITY";
        risk_low: "risk_low";
    }>;
    round: z.ZodString;
    state: z.ZodEnum<{
        pending: "pending";
        held: "held";
        closed_unmerged: "closed_unmerged";
        not_held: "not_held";
        no_outcome: "no_outcome";
    }>;
    reason: z.ZodOptional<z.ZodEnum<{
        plan_approved: "plan_approved";
        task_closed: "task_closed";
        closed_unmerged: "closed_unmerged";
        plan_rejected: "plan_rejected";
        ci_none: "ci_none";
        plan_skipped: "plan_skipped";
        plan_changes_requested: "plan_changes_requested";
        merged_no_changes_requested: "merged_no_changes_requested";
        merged_without_person_review: "merged_without_person_review";
        changes_requested_by_person: "changes_requested_by_person";
        feedback_round_approved: "feedback_round_approved";
        ci_passing: "ci_passing";
        ci_failing: "ci_failing";
        ci_pending: "ci_pending";
        proof_unavailable: "proof_unavailable";
        superseded: "superseded";
        code_host_unavailable: "code_host_unavailable";
        github_unavailable: "github_unavailable";
    }>>;
    unreviewedMerge: z.ZodOptional<z.ZodLiteral<true>>;
    pr: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        mergeCommit: z.ZodOptional<z.ZodString>;
        mergedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    agent: z.ZodObject<{
        id: z.ZodString;
        version: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>;
    model: z.ZodString;
    createdAt: z.ZodString;
    scoredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type OutcomeSample = z.infer<typeof OutcomeSampleSchema>;
/** What a score changes on a pending sample. */
export declare const OutcomeScoreSchema: z.ZodObject<{
    state: z.ZodEnum<{
        held: "held";
        closed_unmerged: "closed_unmerged";
        not_held: "not_held";
        no_outcome: "no_outcome";
    }>;
    reason: z.ZodEnum<{
        plan_approved: "plan_approved";
        task_closed: "task_closed";
        closed_unmerged: "closed_unmerged";
        plan_rejected: "plan_rejected";
        ci_none: "ci_none";
        plan_skipped: "plan_skipped";
        plan_changes_requested: "plan_changes_requested";
        merged_no_changes_requested: "merged_no_changes_requested";
        merged_without_person_review: "merged_without_person_review";
        changes_requested_by_person: "changes_requested_by_person";
        feedback_round_approved: "feedback_round_approved";
        ci_passing: "ci_passing";
        ci_failing: "ci_failing";
        ci_pending: "ci_pending";
        proof_unavailable: "proof_unavailable";
        superseded: "superseded";
        code_host_unavailable: "code_host_unavailable";
        github_unavailable: "github_unavailable";
    }>;
    scoredAt: z.ZodString;
    unreviewedMerge: z.ZodOptional<z.ZodLiteral<true>>;
    pr: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        mergeCommit: z.ZodOptional<z.ZodString>;
        mergedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type OutcomeScore = z.infer<typeof OutcomeScoreSchema>;
/** What the card reads: counts only. The rate is held ÷ (held + notHeld). */
export interface OutcomeRate {
    held: number;
    notHeld: number;
    closedUnmerged: number;
    noOutcome: number;
    /** Held samples that were merged with no review by a person (already counted in `held`). */
    unreviewedMerges: number;
    /** More than `OUTCOME_READ_CAP` items were scored in the window: the figures are for the newest ones. */
    capped: boolean;
    enough: boolean;
}
