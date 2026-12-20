import { z } from "zod";
import type { ProofSummary } from "./proof-record.js";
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
        kind: z.ZodLiteral<"standing">;
        state: z.ZodEnum<{
            none: "none";
            failed: "failed";
            proven: "proven";
            checking: "checking";
            partly: "partly";
            could_not_check: "could_not_check";
            host_blocked: "host_blocked";
        }>;
        counts: z.ZodOptional<z.ZodObject<{
            total: z.ZodNumber;
            proven: z.ZodNumber;
            couldNotCheck: z.ZodNumber;
            failed: z.ZodNumber;
            failedChecks: z.ZodNumber;
            noResultChecks: z.ZodNumber;
            detailsNotProven: z.ZodOptional<z.ZodNumber>;
            pendingKinds: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                tests: "tests";
                screenshots: "screenshots";
                "browser checks": "browser checks";
            }>>>;
        }, z.core.$strict>>;
        noRecord: z.ZodOptional<z.ZodLiteral<true>>;
        notReady: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>], "kind">;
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
    superseded: z.ZodOptional<z.ZodBoolean>;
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
/** The Check's title while a test review of the head's proof is still pending (in progress, never a result). */
export declare const CHECKING_TESTS_TITLE = "Rovara is still checking the tests";
/** BV9P: the Check's title while only the picture check of the head's proof is still owed (in progress, never a result). */
export declare const CHECKING_SCREENSHOTS_TITLE = "Rovara is still checking the screenshots";
/** The title of a head's run that a newer commit replaced (finished neutral once, never a merge decision). */
export declare const SUPERSEDED_CHECK_TITLE = "A newer commit replaced this one";
/** G1204-100: said above the verdict while the Check is in progress, so a verdict heading such as "Rovara's checks passed" is never read as the gate's final result. */
export declare const CHECK_STILL_RUNNING_WORDS = "Still running: this is what Rovara's own checks showed so far. The result is not final.";
/** The merge standing of a head's proof as the Check takes it (`rovaraProofOf`). */
export type RovaraCheckProofStanding = Extract<RovaraCheckInput["proof"], {
    kind: "standing";
}>;
type Standing = RovaraCheckProofStanding;
/**
 * The proof input the Check takes, from the proof record read the way the merge card and the door read it (`mergeProofStateOf`: the same standing, so GitHub, the card and the door never disagree). `undefined` proof: it could not be read
 * (`noRecord`: the task has none). `noCi`: the repository has no CI (`mergeNoCiOf`). `hostHold`: the code host's own rules hold the pull request (`mergeHostHoldOf`). `notReady`: the pull request is not ready to merge as the card reads it now (`pullRequestMergeableOf`, the live reading, never the "was once marked ready" stamp).
 */
export declare function rovaraProofOf(proof: ProofSummary | undefined, options?: {
    noCi?: boolean | undefined;
    noRecord?: boolean | undefined;
    hostHold?: boolean | undefined;
    notReady?: boolean | undefined;
}): Standing;
/** The proof input of a head whose proof could not be read at all (no source, or a read that failed): never green. */
export declare const ROVARA_PROOF_UNREAD: Standing;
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
