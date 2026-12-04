import { z } from "zod";
export declare const CI_EVIDENCE_LIMITS: {
    readonly markedChecksMax: 20;
    readonly checkNameMax: 200;
    readonly calledAsMax: 80;
    readonly sourceMax: 200;
    readonly waitCapMinutesMin: 15;
    readonly waitCapMinutesMax: 1440;
    readonly waitCapMinutesDefault: 120;
    readonly expectedMinutesMax: 1440;
    /** The most characters of one test's failure text that may be kept (B: capped failure text). */
    readonly failureTextMax: 2000;
};
/** One check the customer marked at setup as running in their test environment. Matched by name (and by `source`, the reporting app, when given), never by position. */
export declare const MarkedCheckSchema: z.ZodObject<{
    name: z.ZodString;
    source: z.ZodOptional<z.ZodString>;
    calledAs: z.ZodString;
    longOrPaid: z.ZodBoolean;
    expectedMinutes: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type MarkedCheck = z.infer<typeof MarkedCheckSchema>;
/**
 * L4-EVCI (owner decision D7): the ONE check of the customer's CI that is their eval, named at setup. Rovara reads that check's result on its pull request and says it as "Eval (reported
 * by your CI)", next to its own eval line when it has one. Advisory only: it is never a marked check (no waiting for readiness, no fix round, no comment) and never changes the Rovara Check. Matched by name (and by
 * `source`, the reporting app, when given), exactly as a marked check is.
 */
export declare const EvalCheckSchema: z.ZodObject<{
    name: z.ZodString;
    source: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type EvalCheck = z.infer<typeof EvalCheckSchema>;
export declare const CiEvidenceSettingsSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    markedChecks: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        source: z.ZodOptional<z.ZodString>;
        calledAs: z.ZodString;
        longOrPaid: z.ZodBoolean;
        expectedMinutes: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    waitCapMinutes: z.ZodNumber;
    perTestReports: z.ZodBoolean;
    shareLogs: z.ZodBoolean;
    evalCheck: z.ZodOptional<z.ZodObject<{
        name: z.ZodString;
        source: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type CiEvidenceSettings = z.infer<typeof CiEvidenceSettingsSchema>;
/** A project with no settings: nothing marked, so every check is treated exactly as today. */
export declare const DEFAULT_CI_EVIDENCE_SETTINGS: CiEvidenceSettings;
/** The one refusal a bad settings value gets. It never echoes the value. */
export declare const CI_EVIDENCE_SETTINGS_INVALID = "The CI evidence settings could not be read.";
/** Reads settings from anywhere (a store, a port, a request) at run time. Unknown fields, wrong types and unknown versions are refused with fixed words, never guessed. */
export declare function parseCiEvidenceSettings(value: unknown): {
    ok: true;
    settings: CiEvidenceSettings;
} | {
    ok: false;
    message: typeof CI_EVIDENCE_SETTINGS_INVALID;
};
/** The label of every marked check's line: the customer's declaration, said as theirs. */
export declare const CI_EVIDENCE_REAL_LABEL = "Real: reported by your pipeline";
/** "40 min", "2 h", "1 h 30 min". A value that is not a positive finite number prints "?". */
export declare function waitWords(ms: number): string;
/** Test counts a pipeline reported for a run (from a per-test report). */
export interface PipelineCounts {
    passed: number;
    failed: number;
    skipped: number;
}
/** A marked check that answered: "Real: reported by your pipeline: real model (e2e-real) passed on run 2, commit 4f2a9c1, 212 passed, 0 failed". Never a plain pass: the run is always said. */
export declare function realCheckLine(input: {
    calledAs: string;
    check: string;
    outcome: "passed" | "failed";
    attempt?: number | undefined;
    commit: string;
    counts?: PipelineCounts | undefined;
    proven?: number | undefined;
    flaky?: number | undefined;
}): string;
/** A marked check still running: Rovara holds no machine while it waits. */
export declare function waitingCheckLine(input: {
    calledAs: string;
    check: string;
    expectedMs: number;
}): string;
/** Why a marked check did not run. `timed_out` is never "failed": nothing answered. */
export type NotRunReason = "timed_out" | "skipped" | "neutral";
/** "Not run: no result from e2e-real after 2 h". */
export declare function notRunLine(input: {
    check: string;
    reason: NotRunReason;
    afterMs?: number | undefined;
}): string;
/** Why a red marked check is the customer's environment, not the change. */
export type EnvironmentReason = "failed_before_tests" | "red_on_main";
/** What a person reads when the failure is their environment: no fix, and where to re-run it. The link is shown only when it is a plain https address. */
export declare function environmentLine(input: {
    check: string;
    reason: EnvironmentReason;
    baseBranch?: string | undefined;
    rerunUrl?: string | undefined;
}): string;
/** Why Rovara stops and asks a person about a marked check. */
export type CiEvidenceAskReason = "timed_out" | "cap_reached" | "no_detail" | "weakens_test" | "skipped";
/** Every stop for a marked check starts with one of these, so a person's Retry knows it (`isCiFixBlockReason`). */
export declare const CI_EVIDENCE_ENVIRONMENT_PREFIX = "Your environment: ";
export declare const CI_EVIDENCE_ASK_PREFIX = "Your pipeline: ";
export declare const CI_EVIDENCE_BLOCK_PREFIXES: readonly ["Your environment: ", "Your pipeline: "];
export declare const CI_EVIDENCE_ASK_WORDS: Record<CiEvidenceAskReason, (check: string) => string>;
/** What setup tells the customer about draft pull requests: their CI skips them (in these workflow files), runs on them, or Rovara could not tell. */
export declare function draftSkipWords(skip: {
    verdict: "skips_drafts";
    workflows: readonly string[];
} | {
    verdict: "runs_on_drafts";
} | {
    verdict: "unknown";
}): string;
/** The label of the customer's own eval result: said as theirs, and never merged with Rovara's own eval verdict ("Improved on eval", "Worse on eval", ...). */
export declare const EVAL_CI_LABEL = "Eval (reported by your CI)";
/** What the customer's eval check said on one head. `not_run`: the CI never reported it in time, skipped it or called it neutral. */
export interface EvalCiResult {
    outcome: "passed" | "failed" | "not_run";
    /** Why it did not run (`not_run` only). */
    reason?: NotRunReason | undefined;
    /** How long Rovara waited, for a `timed_out` (`not_run` only). */
    afterMs?: number | undefined;
    /** The test counts of the run's per-test report, when it exposed one Rovara could read. */
    counts?: PipelineCounts | undefined;
    /** The run's address, shown only when it is a plain https address. */
    url?: string | undefined;
}
/**
 * The one line: "Eval (reported by your CI): failed, 3 of 42 cases failing, https://...". Only fixed words, numbers and a plain https address are printed: nothing the customer or the repository wrote (not
 * the check's name, not a test's name, not a failure text), so the line is safe in a pull request, a chat message and a ticket as it stands.
 */
export declare function evalCiLine(result: EvalCiResult): string;
/** The line exactly as `evalCiLine` writes it (any outcome, with or without cases or an address): the only line of this kind Rovara will change or take out of a description. */
export declare const EVAL_CI_LINE_PATTERN: RegExp;
/** The most tests one pipeline report keeps (the report adapters' own cap). */
export declare const PIPELINE_REPORT_TESTS_MAX = 50000;
/** The most failed tests whose text is kept, and the most characters of all failure text together. */
export declare const PIPELINE_FAILURE_TEXTS_MAX = 20;
export declare const PIPELINE_FAILURE_TEXT_TOTAL_MAX = 8000;
/** One test in a pipeline's per-test report: its id as the report gives it, its outcome, and (failed only) its capped failure text. Untrusted text. */
export declare const PipelineReportTestSchema: z.ZodObject<{
    id: z.ZodString;
    outcome: z.ZodEnum<{
        skipped: "skipped";
        failed: "failed";
        passed: "passed";
    }>;
    failureText: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type PipelineReportTest = z.infer<typeof PipelineReportTestSchema>;
/** A parsed per-test report: names, outcomes and capped failure text only (logs and other artifacts are never part of it). */
export declare const PipelineReportSchema: z.ZodObject<{
    tests: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        outcome: z.ZodEnum<{
            skipped: "skipped";
            failed: "failed";
            passed: "passed";
        }>;
        failureText: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type PipelineReport = z.infer<typeof PipelineReportSchema>;
/** What the parser says of one file: a report read whole, a file that is not a test report, or one that claims to be and could not be read whole (never a partial report). */
export type PipelineReportReading = {
    kind: "report";
    report: PipelineReport;
} | {
    kind: "not_report";
} | {
    kind: "unreadable";
};
/**
 * The port that reads a report file's text (JUnit and the other formats of the report adapters, #529). The host fills it with the worker's adapters (`parsePipelineReport`); the broker never parses a
 * report itself.
 */
export type PipelineReportParser = (text: string) => PipelineReportReading;
