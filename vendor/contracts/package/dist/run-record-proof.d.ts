import type { ScenarioProofResult } from "./scenario-proof.js";
/**
 * The proof rule for a requirement that asks for a PROCESS ("the whole test suite is run and reported", `isProcessRequirement`), or says only that the tests pass ("All tests pass", `isSuitePassRequirement`, Fable 1213B P0-1), read from the
 * task's own RUN RECORD (FALSE PROVEN 1213, trial 4 cell W7). ONE rule for "the suite passed / ran" (`isWholeSuiteRequirement`). A pure function.
 *
 * A test of the code never proves such a requirement: it does not run the process the requirement names. The run record can: it says whether the project's test suite was run for this task and what came of it.
 *  R1. The requirement asks for the project's TEST SUITE to be run or to pass (`isWholeSuiteRequirement`), a run of the project's own whole suite is in the record (its verified check from Get ready, never a check the plan proposed, never a filtered
 *      run), every such run PASSED, its per-test report shows tests ran (or, only when there is no such report, the test runner's own summary line the broker read from the run's output: `testsRan`), and the change edits no file that sets up how the suite runs: shown by the run ("Proven: shown by the run").
 *  R1a. A run passed but the change WEAKENED the suite (Fable 1213B P1-1): it deletes a test file, adds a skip, xfail or only to a test, or the run on the original code shows a test this run no longer has or fewer skips: not proven,
 *      "the change removed or skipped tests". A suite made green by taking its failing tests out never reads Proven.
 *  R2. A run is in the record and one FAILED: not proven. A run that failed the same way before the change is not proven too, and says so ("ran and failed, as it already did"), never "could not run".
 *  R3. A run is in the record but could not run (a missing secret, a service that did not start, a command that was not found): couldn't check.
 *  R4. A run passed but Rovara cannot confirm it was the whole suite, unchanged: the change edits a file that sets up how the suite runs (package.json, a test config), the change's files are not known, or neither its report nor the runner's summary line shows a test
 *      ran (a script that only exits 0): couldn't check.
 *  R5. No run of the suite is in the record: couldn't check. Nothing shows the process happened.
 *  R6. The requirement is a process the run of the suite does not show ("investigate why the build is slow", "tell me which tests fail", "run the linter and report"): couldn't check, whatever ran.
 *  R7. (DEEP-CHECK-1220 Issue 2, owner 12-20.) The requirement says the change's new tests are part of the project's own test run (`isRunInclusionRequirement`). It is shown by the run ("Proven: shown by the run") only when every run of the
 *      project's whole suite in the record reads `passed` as in R1 (so the command is the project's own verified one and unchanged: a change to how the suite runs is R4, a weakened suite R1a, a failure R2), the change ADDED a test file
 *      (so the run on the unchanged code could hold none of its tests), and a run's per-test report names that file for tests that PASSED. When a trusted control run of the same check on the unchanged code says how many tests passed
 *      there, the change's run passed more. A run that kept no per-test report at all (`run_inclusion_no_report`) and a report that names no test's file (`run_inclusion_no_file_names`: node:test's old JUnit names none) are each Couldn't check, never Proven, and say which; a report that names files and none of the new file's is Not proven.
 *      When the change adds several test files and the requirement names none, only a file the plan ties to it counts (its linked checks' files, its parts' paths); with none tied it is Couldn't check (review TP-2309 follow-up 2).
 * The weakest run wins, like every other kind.
 */
export declare const RUN_RECORD_REASONS: readonly ["run_passed", "run_failed", "run_failed_before", "run_suite_weakened", "run_not_run", "run_setup_changed", "run_setup_unknown", "run_no_tests_shown", "run_not_recorded", "run_pass_not_recorded", "run_not_shown", "run_includes_new_tests", "run_inclusion_no_new_file", "run_inclusion_no_report", "run_inclusion_no_file_names", "run_inclusion_not_in_run", "run_inclusion_not_more", "run_inclusion_not_recorded", "run_inclusion_not_tied"];
export type RunRecordReason = (typeof RUN_RECORD_REASONS)[number];
/** The fixed sentences. Plain words with no check output, command or requirement text in them. */
export declare const RUN_RECORD_WORDS: Readonly<Record<RunRecordReason, string>>;
/** How one run of the project's whole test suite stands in the task's run record. */
export type RunRecordState = "passed" | "failed" | "failed_before" | "weakened" | "not_run" | "setup_changed" | "setup_unknown" | "no_tests_shown";
export interface RunRecordClaim {
    claimId: string;
    /** The requirement asks for the project's test suite to be run or to pass (`isWholeSuiteRequirement`): only then can the run show it. False: a process the run does not show (R6). */
    suiteRun: boolean;
    /** The requirement says only that the tests pass (`isSuitePassRequirement`): with no run in the record it says so in its own words. */
    suitePass?: boolean | undefined;
    /** Every run of the project's whole test suite the record holds for the task, as it stands (empty: none was recorded). */
    runs: readonly RunRecordState[];
    /** R7: the requirement says the change's new tests are part of the project's own run (`isRunInclusionRequirement`): what each run's report shows of them, in the order of `runs`. Present only for such a requirement. */
    inclusion?: RunInclusionFacts | undefined;
}
/** What one whole-suite run's per-test report shows of the tests in the test files the change ADDED (R7). */
export interface RunInclusionRun {
    /** `no_report`: the run kept no per-test report; `no_file_names`: its report names no test's file, so no test can be tied to a file; `read`: its report names test files. */
    report: "no_report" | "no_file_names" | "read";
    /** Tests from an added test file the report lists as PASSED (0 unless `report` is `read`). */
    newFilePassed: number;
    /** A trusted control run of the same check on the unchanged code says how many tests passed there and here: true when here is more, false when it is not, undefined when there is no such run (the added file alone then shows the base had none). */
    moreThanBefore?: boolean | undefined;
}
export interface RunInclusionFacts {
    /** How many test files the change ADDED (that the requirement names, when it names one). 0: no test file is new, so the run cannot tell its new tests from old ones. */
    addedTestFiles: number;
    /** The change adds several test files, the requirement names none, and the plan ties none of them to it: nothing says which file it is about, so no run can show it (`run_inclusion_not_tied`). */
    untied?: boolean | undefined;
    /** One per run in `runs`, same order. */
    runs: readonly RunInclusionRun[];
}
export interface RunRecordVerdict {
    claimId: string;
    result: ScenarioProofResult;
    reason: RunRecordReason;
}
/** One verdict per claim, in the order given. */
export declare function runRecordProofOf(claims: readonly RunRecordClaim[]): RunRecordVerdict[];
