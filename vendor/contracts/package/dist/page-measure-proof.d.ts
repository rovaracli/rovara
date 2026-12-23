import { z } from "zod";
import { type PageCheckProofResult } from "./page-checks.js";
import { type LedgerVerdictReason } from "./proof-ledger.js";
import { type PageJudgeCouldNotCheck } from "./page-measure-judge.js";
import type { PageMeasurePolicy, PageViewportSize } from "./page-measure-policy.js";
import { type PageMeasureCheck, type PageMeasureCouldNotCheck, type PageMeasureOutcome, type PageMeasureRun, type PageMeasureSide } from "./page-measures.js";
/** One reviewer's word on one requirement, or why there is none. `checkIds` are the checks it saw; a review counts only for exactly the checks linked to the requirement. */
export declare const PageMeasureReviewVerdictSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    status: z.ZodLiteral<"reviewed">;
    claimId: z.ZodString;
    reviewerId: z.ZodString;
    policyId: z.ZodString;
    verdict: z.ZodEnum<{
        agrees: "agrees";
        disagrees: "disagrees";
    }>;
    rule: z.ZodOptional<z.ZodNumber>;
    checkIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"not_asked">;
    claimId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"not_set_up">;
    claimId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"gave_up">;
    claimId: z.ZodString;
}, z.core.$strict>], "status">;
export type PageMeasureReviewVerdict = z.infer<typeof PageMeasureReviewVerdictSchema>;
/** What the reviewer is sent: the requirement in the plan's words, the typed checks with their screen sizes in pixels, and the measured values of both sides. Numbers, enums and the plan's own words only. */
export interface PageMeasureReviewInput {
    schemaVersion: "page-measure-review-input/v1";
    policyId: string;
    claimId: string;
    requirement: string;
    /** `role`: the test role a signed-in measure check (BV6) is read as; absent for a signed-out check. */
    checks: Array<{
        id: string;
        role?: string;
        route: string;
        viewport: PageViewportSize | undefined;
        steps: PageMeasureCheck["steps"];
        expect: PageMeasureCheck["expect"];
    }>;
    measured: Array<{
        id: string;
        role?: string;
        viewport: PageViewportSize;
        before: PageMeasureSide;
        after: PageMeasureSide;
        canary?: PageMeasureOutcome["canary"];
    }>;
}
/** The review input for one requirement, or undefined when no measure check is linked to it. */
export declare function pageMeasureReviewInputOf(input: {
    claim: {
        claimId: string;
        text: string;
    };
    checks: readonly PageMeasureCheck[];
    run: PageMeasureRun | undefined;
    policy: PageMeasurePolicy;
}): PageMeasureReviewInput | undefined;
/** FX3 item 5: the reviewer's rule number (`PAGE_REVIEW_RULES` in the broker) that failed, as the reason the row is worded from. Rule 4 is the one BV-06 met: the old page did not have what the check measures. */
export declare const PAGE_MEASURE_REVIEW_RULE_REASONS: readonly ["review_disagrees_element", "review_disagrees_comparator", "review_disagrees_screen_size", "review_disagrees_old_state", "review_disagrees_part_missing", "review_disagrees_letter_case", "review_disagrees_roles"];
/** The reason for a rule number (1 to 7); the generic "review_disagrees" for none or one that is not a rule. */
export declare const pageMeasureReviewReasonOf: (rule: number | undefined) => "review_disagrees" | (typeof PAGE_MEASURE_REVIEW_RULE_REASONS)[number];
export declare const PAGE_MEASURE_PROOF_REASONS: readonly ["failed_before_passes_now", "candidate_failed", "candidate_not_run", "candidate_unreadable", "passes_without_change", "negative_only", "base_not_run", "base_unreadable", "needs_sign_in", "app_not_started", "no_page_to_open", "policy_mismatch", "unknown_policy_term", "canary_not_caught", "canary_not_run", "review_disagrees", "review_disagrees_element", "review_disagrees_comparator", "review_disagrees_screen_size", "review_disagrees_old_state", "review_disagrees_part_missing", "review_disagrees_letter_case", "review_disagrees_roles", "review_not_asked", "review_not_set_up", "review_gave_up"];
/** Deep check 12-20, issue 1b: a measure check no run took may carry the ledger's reason (`ledger_<reason>`, `proof-ledger.ts`), as a page check's does: "the check was not run (<why>)", never "did not run on the change". */
export type PageMeasureProofReason = (typeof PAGE_MEASURE_PROOF_REASONS)[number] | LedgerVerdictReason;
/** The fixed sentences. Reasons rung 2 also has keep rung 2's words. */
export declare const PAGE_MEASURE_PROOF_WORDS: Readonly<Record<PageMeasureProofReason, string>>;
export interface PageMeasureProofInput {
    /** The approved plan's measure checks. */
    checks: readonly PageMeasureCheck[];
    claims: ReadonlyArray<{
        claimId: string;
        text: string;
    }>;
    /** The run's outcomes, or undefined when no run took them. */
    run: PageMeasureRun | undefined;
    /** Why no run took them, when the pack says so; used only when `run` is undefined. */
    notRun?: "app_not_started" | "no_page_to_open" | undefined;
    /** The reviews, or undefined when none were asked. */
    reviews: readonly PageMeasureReviewVerdict[] | undefined;
    /** The builder's and the planner's model-call ids: their word never counts as a review. */
    notReviewers: readonly string[];
    policy: PageMeasurePolicy;
}
export interface PageMeasureProofVerdict {
    claimId: string;
    result: PageCheckProofResult;
    reason: PageMeasureProofReason;
    /** The checks that carry the verdict: the witnesses for `proven`, every linked check otherwise. */
    checkIds: string[];
    /** The first "couldn't check" of a side that decided the verdict, for the card's line of measured facts. */
    detail?: PageMeasureCouldNotCheck | PageJudgeCouldNotCheck | "viewport_mismatch";
}
/** One verdict per claim that has at least one linked measure check, in the order of `claims`. Pure. */
export declare function pageMeasureProofOf(input: PageMeasureProofInput): PageMeasureProofVerdict[];
