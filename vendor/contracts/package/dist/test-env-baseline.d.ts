import { z } from "zod";
import { type NightlyBaseline } from "./test-env-nightly.js";
/** A worker lists this when it checks the engine's candidates against the task's base commit (verification/baseline-ancestry.ts). The plan carries `baselineCandidates` only for a worker that lists it. */
export declare const TEST_ENV_BASELINE_FEATURE: "task.testEnvBaseline.v1";
/** The farthest back (in commits on the base's first-parent line) an ancestor may be and still be compared with. */
export declare const BASELINE_ANCESTOR_MAX = 50;
/** The most candidates a plan carries. */
export declare const BASELINE_CANDIDATES_MAX = 5;
/** Who wrote a row: `nightly` (the nightly run), `readiness` (the project's Get ready run, setup-baseline.ts); a final round is reserved (it needs TE-B1). */
export declare const BASELINE_WRITERS: readonly ["nightly", "readiness", "final_round"];
export declare const BaselineWriterSchema: z.ZodEnum<{
    nightly: "nightly";
    readiness: "readiness";
    final_round: "final_round";
}>;
export type BaselineWriter = z.infer<typeof BaselineWriterSchema>;
/**
 * One trusted run at one commit: the nightly baseline's own fields and rules (bounded lists, `failedUnlisted`, a whole failing set) without the coverage map, plus who wrote it. No person is named. The row's key holds the
 * environment revision and the commit; a reader checks that the row says the same.
 */
export declare const BaselineRowSchema: z.ZodObject<{
    branch: z.ZodString;
    failed: z.ZodArray<z.ZodString>;
    headSha: z.ZodString;
    tests: z.ZodObject<{
        total: z.ZodNumber;
        passed: z.ZodNumber;
        failed: z.ZodNumber;
        skipped: z.ZodNumber;
    }, z.core.$strict>;
    flaky: z.ZodArray<z.ZodString>;
    envRevision: z.ZodNumber;
    recordedAt: z.ZodString;
    finishedAt: z.ZodString;
    failedUnlisted: z.ZodOptional<z.ZodNumber>;
    writer: z.ZodEnum<{
        nightly: "nightly";
        readiness: "readiness";
        final_round: "final_round";
    }>;
}, z.core.$strict>;
export type BaselineRow = z.infer<typeof BaselineRowSchema>;
/** The nightly baseline's rule for a failing set that may excuse failures: every failing test is listed or counted (see `failingSetIsWhole` in the nightly). Truncated or inconsistent sets excuse nothing. */
export declare const baselineSetIsWhole: (baseline: Pick<NightlyBaseline, "failed" | "failedUnlisted" | "tests">) => boolean;
/**
 * ONE-PLAN 1210 M6a: what a Get ready run says about the test check it ran at its pinned commit, in counts and ids only (no output, no message). It comes from the check's own test report, read by the worker right after the
 * check ran. It is a CLAIM: the broker trusts none of it until `recordSetupBaseline` has checked the run, the commit, the branch and this arithmetic (setup-baseline.ts). The failing set is whole or absent: a run
 * with more failing tests than a baseline lists sends nothing, and a test whose id is not valid is counted in `unlisted`, as the nightly counts it.
 */
export declare const SetupTestSummarySchema: z.ZodObject<{
    total: z.ZodNumber;
    passed: z.ZodNumber;
    failed: z.ZodNumber;
    skipped: z.ZodNumber;
    failedIds: z.ZodArray<z.ZodString>;
    unlisted: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type SetupTestSummary = z.infer<typeof SetupTestSummarySchema>;
/** A commit the engine offers the worker to look for among the task's ancestors. A sha and nothing else. */
export declare const BaselineCandidateSchema: z.ZodObject<{
    sha: z.ZodString;
}, z.core.$strict>;
/** What the worker found: one of the offered shas and how far back it is. The engine uses it only for a sha it offered itself. */
export declare const RawBaselineSchema: z.ZodObject<{
    sha: z.ZodString;
    commitsBack: z.ZodNumber;
}, z.core.$strict>;
export type RawBaseline = z.infer<typeof RawBaselineSchema>;
/** TE-MR2b: the most repositories one combined baseline covers (a project's maximum). */
export declare const BASELINE_REPOSITORIES_MAX = 32;
/** One repository's part of a combined claim: its own nearest trusted commit and how far back it is. */
export declare const RawRepositoryBaselineSchema: z.ZodObject<{
    repositoryId: z.ZodString;
    sha: z.ZodString;
    commitsBack: z.ZodNumber;
}, z.core.$strict>;
export type RawRepositoryBaseline = z.infer<typeof RawRepositoryBaselineSchema>;
/**
 * TE-MR2b: the worker's claim for a task that holds two or more repositories: one part per repository, a repository once and a commit once (two repositories never share one row). Present only when EVERY repository
 * has a part; with fewer the worker claims nothing. The engine uses it only for shas it offered itself.
 */
export declare const RawRepositoryBaselinesSchema: z.ZodArray<z.ZodObject<{
    repositoryId: z.ZodString;
    sha: z.ZodString;
    commitsBack: z.ZodNumber;
}, z.core.$strict>>;
/** What the pull request and the task page read back for a task: the run the task was compared with, in numbers only. Kept beside the evidence pack (the pack's own shape is unchanged). */
export declare const EvidenceBaselineSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    sha: z.ZodString;
    branch: z.ZodString;
    writer: z.ZodEnum<{
        nightly: "nightly";
        readiness: "readiness";
        final_round: "final_round";
    }>;
    commitsBack: z.ZodNumber;
    ageHours: z.ZodNumber;
    knownFailing: z.ZodNumber;
    flaky: z.ZodNumber;
    repositories: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        sha: z.ZodString;
        commitsBack: z.ZodNumber;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type EvidenceBaseline = z.infer<typeof EvidenceBaselineSchema>;
export interface BaselineLineInput {
    branch: string;
    shortSha: string;
    /** A combined baseline: each repository and its commit (the line names them all). */
    repositories?: ReadonlyArray<{
        repositoryId: string;
        shortSha: string;
    }> | undefined;
    writer: BaselineWriter;
    ageHours: number;
    commitsBack: number;
    partial: boolean;
    knownFailing: number;
    flaky: number;
}
/**
 * "Compared with main at 4f2a9c1 (nightly, 2 h old): 3 known failing, 2 flaky", and "(nightly, 2 h old, 3 commits back; partial)" when the run is of an ancestor, not of the base itself. The branch name is the only
 * word a repository wrote: it goes through the inert-text function. The commit is shown only as 7 to 40 hex characters; anything else is "an unknown commit". Counts and fixed words otherwise.
 */
export declare function baselineLine(input: BaselineLineInput): string;
/** The line for the words a task kept (`EvidenceBaseline`). */
export declare const baselineWords: (stored: EvidenceBaseline) => string;
