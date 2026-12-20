import { z } from "zod";
/**
 * The independent review of a test Rovara wrote in its own change (owner decision, 2026-12-10). The test counts as proof of a requirement ONLY after a reviewer that is a separate model call, not the
 * builder, passes it. The reviewer sees only the requirement, the test file diff and the base and candidate test-proof results, and answers three questions, each with a one-line reason:
 *
 *  1. `checks`: does the test really check what the requirement asks (the named element or text, the named role)?
 *  2. `failsForRightReason`: does it fail on the old code for the right reason (an assertion about the requirement, not a load error or an unrelated failure)?
 *  3. `real`: is it a real test, not rigged to pass (no always-true asserts, no mocking the thing under test, no skipped branches)?
 *
 * All three must pass, or the requirement reads "Not proven: Rovara's test didn't pass review (<fixed sentence for the failed question>)". A reviewer that could not run (a model error, a spending limit, an answer that does not
 * read) is "not checked", never proven. The verdict and its reasons are kept on the proof record (`ProofRequirement.testReview`). Pure zod, browser-safe.
 */
export declare const TEST_REVIEW_QUESTIONS: readonly ["checks", "failsForRightReason", "real"];
export type TestReviewQuestion = (typeof TEST_REVIEW_QUESTIONS)[number];
/** The longest reason kept. A reason is a model's words: one line, cut, and never more than this on any page. */
export declare const TEST_REVIEW_REASON_MAX = 160;
/** One line, no control or format characters, cut at the limit. Nothing a model wrote reaches a page in any other shape. */
export declare function oneLineReason(text: string): string;
/**
 * WHY QUESTION 1 FAILED, in Rovara's own words (S2 gap 2, 1213). The reviewer's `reason` is a model's text and stays off pages; these three are what Rovara's OWN checks of the stated conditions found (`test-review.ts`
 * `conditionsAnswerOf`), kept as a code and worded by a fixed sentence (`GAP_WORDS`) that holds no test, claim or file text, so a page can say why without a word of the model's or the test's. Only Rovara sets it
 * (a `gap` in a reviewer's reply is dropped before the reply is read).
 */
export declare const CHECK_GAPS: readonly ["condition_not_created", "dependency_not_changed", "startup_not_run"];
export type CheckGap = (typeof CHECK_GAPS)[number];
declare const AnswerSchema: z.ZodObject<{
    pass: z.ZodBoolean;
    reason: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
}, z.core.$strict>;
export type TestReviewAnswer = z.infer<typeof AnswerSchema>;
/** What the reviewer answered. A pass with no reason is accepted; a refusal with no reason is not (a "no" has to say why). */
export declare const TestReviewVerdictSchema: z.ZodObject<{
    checks: z.ZodObject<{
        pass: z.ZodBoolean;
        reason: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
        gap: z.ZodOptional<z.ZodEnum<{
            condition_not_created: "condition_not_created";
            dependency_not_changed: "dependency_not_changed";
            startup_not_run: "startup_not_run";
        }>>;
    }, z.core.$strict>;
    failsForRightReason: z.ZodObject<{
        pass: z.ZodBoolean;
        reason: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    }, z.core.$strict>;
    real: z.ZodObject<{
        pass: z.ZodBoolean;
        reason: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    }, z.core.$strict>;
    kind: z.ZodOptional<z.ZodEnum<{
        detail: "detail";
        behaviour: "behaviour";
        keep: "keep";
        "file-text": "file-text";
        "run-inclusion": "run-inclusion";
        placement: "placement";
    }>>;
    doubt: z.ZodOptional<z.ZodObject<{
        pass: z.ZodBoolean;
        reason: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TestReviewVerdict = z.infer<typeof TestReviewVerdictSchema>;
/**
 * The version of the review rules a kept review was asked under (REVIEW PER REQUIREMENT, 1214). 1: one review per test check, one yes or no answering for every requirement the check covers (the requirements joined and cut
 * at 4,000 characters), so one failed requirement sank every other one and a kept review answered for requirements it was never shown. 2: the reviewer answers each requirement by its id, every requirement it is shown whole (the
 * list is split over several calls, never cut), and each answer is kept under that requirement's own key (`testReviewKeyForRequirement`). A kept row below this version is read as nothing reviewed and asked again
 * (`test-review-run.ts` `readKeptRow`); it is never a reason to skip a review (`REVIEW_RULES_SINCE` is about the proof's stamp, not this).
 */
export declare const TEST_REVIEW_RULES_VERSION = 2;
/** The verdict as the record keeps it: the reviewer's answers, or that it could not run. */
export type TestReviewOutcome = {
    ran: true;
    verdict: TestReviewVerdict;
} | {
    ran: false;
    failure: string;
};
/** Reads a reviewer's reply. The reply is untrusted: anything that is not exactly the three answers is `undefined` (the review did not run). A reason longer than the limit is cut, not refused. */
export declare function readTestReviewVerdict(reply: unknown): TestReviewVerdict | undefined;
/** All three questions passed. */
export declare const testReviewPasses: (verdict: TestReviewVerdict) => boolean;
/** The first question that failed, in the order asked, with its reason. */
export declare function firstFailedReview(verdict: TestReviewVerdict): {
    question: TestReviewQuestion;
    reason: string;
} | undefined;
export declare function testReviewFailureWords(verdict: TestReviewVerdict): string;
export {};
