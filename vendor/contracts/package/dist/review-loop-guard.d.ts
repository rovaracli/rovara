import { z } from "zod";
import type { TypedStop } from "./typed-stop.js";
/** The most times Rovara reviews the same change (the same candidate) on its own: the review, and one retry. A third request is a stop. */
export declare const REVIEW_SAME_CHANGE_MAX = 2;
/** The most reviews Rovara starts on its own for one task, however many times the code changed, before a person is asked. */
export declare const REVIEW_AUTOMATIC_PER_TASK_MAX = 8;
/** The count: the candidate it is for, the reviews started on it, and the automatic reviews started for the task since a person last started one. */
export declare const ReviewStartsSchema: z.ZodObject<{
    candidateDigest: z.ZodString;
    sameChange: z.ZodNumber;
    total: z.ZodNumber;
}, z.core.$strict>;
export type ReviewStarts = z.infer<typeof ReviewStartsSchema>;
export type ReviewStartDecision = {
    allowed: true;
    starts: ReviewStarts;
} | {
    allowed: false;
    starts: ReviewStarts;
    stop: TypedStop;
};
/**
 * Whether a review of `candidateDigest` may start now, and the count after it. `automatic` is a review Rovara starts by itself; a person's start (`automatic: false`) always runs and starts the count again at one.
 * A refusal leaves the count as it was and carries the stop: REVIEW_COULD_NOT_RUN with the reason `LOOP_CAP` and the number of reviews already run, whose action is "Retry the review".
 */
export declare function reviewStartDecision(previous: ReviewStarts | undefined, candidateDigest: string, automatic: boolean): ReviewStartDecision;
