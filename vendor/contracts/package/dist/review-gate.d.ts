import { z } from "zod";
import { type ModelIdentifier } from "./models-node.js";
import type { RatingSource } from "./model-ratings.js";
/** The jobs a model may be a gatekeeper in (the first three of the rating jobs). */
export type GateJob = "plan_check" | "code_review" | "security_review";
/** `unrated`: the gateway sent no rating for the model and job. `notes only`: the rating is below "full" (light or none), so it may not block in this job. */
export type GateRating = "full" | "notes only" | "unrated";
/** The gating job a review report's role stands for. */
export declare const GATE_JOB_OF_ROLE: {
    readonly CRITIC: "code_review";
    readonly SECURITY: "security_review";
};
/** How `model` is rated for `job`, from the rating the gateway sent. A model the gateway sent no rating for is `unrated`. Anything below "full" (light, none, an operator's removal) may not block. */
export declare function gateRatingFor(model: ModelIdentifier, job: GateJob): GateRating;
/** Where the rating comes from: the gate's word, the source the gateway named (stop-gap, gating-test, real-tasks, operator-removed) and its date. `source` and `at` are absent for an unrated model. */
export declare function gateRatingBasisFor(model: ModelIdentifier, job: GateJob): {
    rating: GateRating;
    source?: RatingSource;
    at?: string;
};
/**
 * The gate a review report or plan critique is under: the job and the rating used. NEVER STORED: it is worked out from the model the report or critique already records (its provider and version, or its model), so no
 * new key enters the strict task record that a build before this one, the web, the API readers and the Cloud mirror all parse (a rollback or a mixed-version fleet must never strand a task).
 */
export declare const ReviewGateSchema: z.ZodObject<{
    job: z.ZodEnum<{
        plan_check: "plan_check";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    rating: z.ZodEnum<{
        "notes only": "notes only";
        unrated: "unrated";
    }>;
}, z.core.$strict>;
export type ReviewGate = z.infer<typeof ReviewGateSchema>;
/** The gate `model` runs `job` under; undefined when the model is rated "full" and may block. */
export declare function reviewGateFor(model: ModelIdentifier, job: GateJob): ReviewGate | undefined;
/** The plain sentence for a gate, the same words on the task page, the pull request, Slack and the checks view. `model` is the report's own text: the caller makes the line inert for its surface. */
export declare function reviewGateLine(gate: ReviewGate, model: ModelIdentifier): string;
/**
 * The marker a gate-aware broker writes on every review report it records (`WorkflowReviewReport.reviewGate`). Only a marked report is gated: a report recorded by a build without the gate carries no marker and keeps the
 * blocking meaning it had, so deploying this build never changes the outcome or wording of a task that already finished or is waiting on a decision. The broker writes it itself; a worker's own value is dropped.
 */
export declare const REVIEW_GATE_MARKER: "v1";
/**
 * The gate a review report is under: set when the report's model (its `provider` and `version`) is not rated "full" for the review's job, else undefined. Only a review that gave an answer (PASS or FINDINGS) is
 * gated: one that could not finish blocks as it always did, and is not shown as a weak gate. A report without `REVIEW_GATE_MARKER` (recorded by a build without the gate) is not gated: it keeps its original
 * blocking meaning. Anything that is not a readable report is not gated. Read each time, from the report as stored, never stored itself.
 */
export declare function reviewGateOfReport(report: {
    role?: unknown;
    provider?: unknown;
    version?: unknown;
    status?: unknown;
    reviewGate?: unknown;
}): ReviewGate | undefined;
/**
 * A plan check's outcome as a gate leaves it: a model rated "full" for the plan check keeps its points and verdict; any other model's blocking points become notes and its verdict cannot ask for a revision.
 * The critique records only the model; the gate is read from it (`reviewGateFor(model, "plan_check")`).
 */
export declare function gatedPlanCheck<P extends {
    severity: "blocking" | "note";
}>(model: ModelIdentifier, outcome: {
    points: P[];
    verdict: "ok" | "revise";
}): {
    points: P[];
    verdict: "ok" | "revise";
};
/**
 * TESTS ONLY (it throws outside a test run): rates a test stand-in model "full" in every gating job, so a scripted reviewer can block in a test of the whole flow. The gateway's ratings are for real models and hold no stand-in.
 * The book is keyed by canonical name, as the gateway's ratings are.
 */
export declare function registerStandInGateRatings(models: readonly ModelIdentifier[]): void;
