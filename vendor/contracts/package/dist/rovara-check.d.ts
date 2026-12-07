import { z } from "zod";
import type { ChangeRequestStatus } from "./plugins/code-host.js";
/** The Check's name on the code host. One Check of this name per head, from Rovara's own App. */
export declare const ROVARA_CHECK_NAME = "Rovara";
/** GitHub's limit for a Check's summary and for its text. */
export declare const ROVARA_CHECK_TEXT_MAX = 65535;
/** The longest title written (code points). */
export declare const ROVARA_CHECK_TITLE_MAX = 200;
/** An in-progress Check older than this is neutral: no Rovara step on one head takes longer (the full-suite follow-up's own limit is the same four hours). */
export declare const ROVARA_CHECK_STALE_MS: number;
export declare const ROVARA_CHECK_PROBLEMS: readonly ["rovara_problem", "not_run"];
export declare const ROVARA_CHECK_FULL_SUITE: readonly ["not_needed", "pending", "passed", "failed", "not_run"];
declare const RovaraCheckInputSchema: z.ZodObject<{
    proof: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"not_judged">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"proceed">;
        warns: z.ZodBoolean;
        relaxed: z.ZodBoolean;
        provenCount: z.ZodNumber;
        reasons: z.ZodArray<z.ZodEnum<{
            proof_failed: "proof_failed";
            changed_code_not_run: "changed_code_not_run";
            test_absent_on_new: "test_absent_on_new";
            flaky_on_change: "flaky_on_change";
        }>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"held">;
        reasons: z.ZodArray<z.ZodEnum<{
            proof_failed: "proof_failed";
            changed_code_not_run: "changed_code_not_run";
            test_absent_on_new: "test_absent_on_new";
            flaky_on_change: "flaky_on_change";
        }>>;
        provenCount: z.ZodNumber;
    }, z.core.$strict>], "kind">;
    override: z.ZodOptional<z.ZodObject<{
        by: z.ZodString;
    }, z.core.$strict>>;
    problem: z.ZodOptional<z.ZodEnum<{
        not_run: "not_run";
        rovara_problem: "rovara_problem";
    }>>;
    ci: z.ZodEnum<{
        none: "none";
        unreadable: "unreadable";
        pending: "pending";
        passing: "passing";
        failing: "failing";
        required_missing: "required_missing";
    }>;
    ciMode: z.ZodEnum<{
        rovara_real_run: "rovara_real_run";
        sandbox_only: "sandbox_only";
        their_ci_watch: "their_ci_watch";
        their_ci_fix: "their_ci_fix";
    }>;
    fullSuite: z.ZodEnum<{
        failed: "failed";
        passed: "passed";
        not_run: "not_run";
        pending: "pending";
        not_needed: "not_needed";
    }>;
    firstSeenAtMs: z.ZodNumber;
    nowMs: z.ZodNumber;
    stopped: z.ZodOptional<z.ZodBoolean>;
    agentRerun: z.ZodOptional<z.ZodEnum<{
        failed: "failed";
        partly: "partly";
    }>>;
    verdict: z.ZodOptional<z.ZodUnknown>;
}, z.core.$strict>;
/** The verdict as the Check takes it, checked on its own: one that does not fit is left out (the Check is then what it was), never a reason to refuse the whole input or to change a conclusion. */
declare const VerdictSchema: z.ZodObject<{
    resultKind: z.ZodString;
    heading: z.ZodString;
    body: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type RovaraCheckVerdict = z.infer<typeof VerdictSchema>;
export type RovaraCheckInput = Omit<z.input<typeof RovaraCheckInputSchema>, "verdict"> & {
    verdict?: RovaraCheckVerdict | undefined;
};
export type RovaraCheckProblem = (typeof ROVARA_CHECK_PROBLEMS)[number];
export type RovaraCheckFullSuite = (typeof ROVARA_CHECK_FULL_SUITE)[number];
export type RovaraCheckConclusion = "success" | "failure" | "neutral";
/** What the code host is asked to show. `conclusion` is present exactly when `status` is `completed`. */
export interface RovaraCheckPayload {
    status: "in_progress" | "completed";
    conclusion?: RovaraCheckConclusion;
    title: string;
    summary: string;
    text: string;
}
/** G1204-100: said above the verdict while the Check is in progress, so a verdict heading such as "Rovara's checks passed" is never read as the gate's final result. */
export declare const CHECK_STILL_RUNNING_WORDS = "Still running: this is what Rovara's own checks showed so far. The result is not final.";
/** The Check for one head. Never throws: input that does not fit is a fixed neutral refusal. */
export declare function rovaraCheckOf(raw: RovaraCheckInput): RovaraCheckPayload;
/**
 * The status without Rovara's own Check, so the Check is never read as the customer's CI (no fix loop on Rovara's own failure, no wait on itself when a person makes it required).
 * Dropped: a check named "Rovara" whose source is Rovara's own App; a required entry named "Rovara" that names Rovara's own App; and one that names no source, only while Rovara's own Check is on the head
 * (so a customer's own job called "Rovara" is still waited for when Rovara has not posted). A check with no source is never taken for ours.
 * Without a known source the status is returned as it is (the same object).
 */
export declare function withoutOwnRovaraCheck(status: ChangeRequestStatus, ownSource: string | undefined): ChangeRequestStatus;
export {};
