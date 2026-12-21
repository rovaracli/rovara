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
export const RUN_RECORD_REASONS = ["run_passed", "run_failed", "run_failed_before", "run_suite_weakened", "run_not_run", "run_setup_changed", "run_setup_unknown", "run_no_tests_shown", "run_not_recorded", "run_pass_not_recorded", "run_not_shown",
    "run_includes_new_tests", "run_inclusion_no_new_file", "run_inclusion_no_report", "run_inclusion_no_file_names", "run_inclusion_not_in_run", "run_inclusion_not_more", "run_inclusion_not_recorded", "run_inclusion_not_tied"];
/** The fixed sentences. Plain words with no check output, command or requirement text in them. */
export const RUN_RECORD_WORDS = {
    run_passed: "Shown by the run: the project's whole test suite ran and passed",
    run_failed: "Not proven: the test suite ran and failed, so the run shows a failure, not a clean result",
    run_failed_before: "Not proven: the test suite ran and failed, as it already did before this change",
    run_suite_weakened: "Not proven: the change removed or skipped tests, so the passing run does not show the project's whole suite passing",
    run_not_run: "Couldn't check: the test suite could not run, so the run does not show it",
    run_setup_changed: "Couldn't check: the change edits a file that sets up how the test suite runs, so the run may not be the project's whole suite",
    run_setup_unknown: "Couldn't check: the change's files are not known, so Rovara cannot confirm the run was the project's whole suite",
    run_no_tests_shown: "Couldn't check: the test suite's run passed, but no report of it shows any test ran",
    run_not_recorded: "Couldn't check: this asks for something to be run and reported, and the run record has no run of the project's whole test suite",
    run_pass_not_recorded: "Couldn't check: only the project's own run of its whole test suite can show the tests pass, and the run record has none",
    run_not_shown: "Couldn't check: this asks for something to be done and told that a run of the test suite does not show",
    run_includes_new_tests: "Shown by the run: the project's unchanged test command ran and passed tests from the test file the change adds",
    run_inclusion_no_new_file: "Couldn't check: the change adds no new test file, so the run cannot show which of its tests are new",
    run_inclusion_no_report: "Couldn't check: the test run kept no per-test report, so Rovara cannot tell the new tests ran in it",
    run_inclusion_no_file_names: "Couldn't check: the test run's report does not name each test's file, so Rovara cannot tell the new tests ran in it",
    run_inclusion_not_in_run: "Not proven: the project's test command ran, but its report shows no passing test from the test file the change adds",
    run_inclusion_not_more: "Not proven: the project's test command passed no more tests on the change than on the unchanged code",
    run_inclusion_not_recorded: "Couldn't check: only the project's own run of its test command can show the new tests are part of it, and the run record has none",
    run_inclusion_not_tied: "Couldn't check: the change adds several test files and nothing in the plan says which of them this is about",
};
/** Weakest first: the first state a claim's runs hold decides it. */
const ORDER = [
    ["failed", "checked_not_proven", "run_failed"],
    ["failed_before", "checked_not_proven", "run_failed_before"],
    ["weakened", "checked_not_proven", "run_suite_weakened"],
    ["not_run", "could_not_check", "run_not_run"],
    ["setup_changed", "could_not_check", "run_setup_changed"],
    ["setup_unknown", "could_not_check", "run_setup_unknown"],
    ["no_tests_shown", "could_not_check", "run_no_tests_shown"],
];
/**
 * R7: a run-inclusion requirement, once every run reads `passed` (the states R1 to R4 already decided anything weaker). Proven only when a test file is new and some run's report ties passing tests to it (and, where a control run
 * says, passed more than the unchanged code); a report that cannot tie tests to files is Couldn't check; a report that can and shows none is Not proven.
 */
function inclusionOfPassedRuns(facts) {
    if (facts.addedTestFiles === 0)
        return ["could_not_check", "run_inclusion_no_new_file"];
    if (facts.untied === true)
        return ["could_not_check", "run_inclusion_not_tied"];
    if (facts.runs.some((run) => run.moreThanBefore === false))
        return ["checked_not_proven", "run_inclusion_not_more"];
    if (facts.runs.some((run) => run.report === "read" && run.newFilePassed > 0))
        return ["proven", "run_includes_new_tests"];
    // Two different gaps, said apart: no per-test report at all (`no_report`), or a report that names no test's file (`no_file_names`). The no-report words are used only when every unread run kept no report; a report that exists but names no file always says so.
    const unread = facts.runs.filter((run) => run.report !== "read");
    if (unread.length > 0)
        return ["could_not_check", unread.every((run) => run.report === "no_report") ? "run_inclusion_no_report" : "run_inclusion_no_file_names"];
    return ["checked_not_proven", "run_inclusion_not_in_run"];
}
/** R7 over every run: no run is R5's "not recorded"; a run weaker than a clean pass decides as in R1a to R4 (the weakest first); only runs that all passed go on to `inclusionOfPassedRuns`. */
function inclusionOf(runs, facts) {
    if (runs.length === 0)
        return ["could_not_check", "run_inclusion_not_recorded"];
    for (const [state, result, reason] of ORDER)
        if (runs.includes(state))
            return [result, reason];
    // A run of a state the order does not name (a later one) is never read as passed.
    if (!runs.every((state) => state === "passed") || facts.runs.length !== runs.length)
        return ["could_not_check", "run_not_run"];
    return inclusionOfPassedRuns(facts);
}
/** One verdict per claim, in the order given. */
export function runRecordProofOf(claims) {
    return claims.map((claim) => {
        const verdict = (result, reason) => ({ claimId: claim.claimId, result, reason });
        if (claim.inclusion !== undefined)
            return verdict(...inclusionOf(claim.runs, claim.inclusion));
        if (claim.suiteRun !== true)
            return verdict("could_not_check", "run_not_shown");
        if (claim.runs.length === 0)
            return verdict("could_not_check", claim.suitePass === true ? "run_pass_not_recorded" : "run_not_recorded");
        for (const [state, result, reason] of ORDER)
            if (claim.runs.includes(state))
                return verdict(result, reason);
        return claim.runs.every((state) => state === "passed") ? verdict("proven", "run_passed") : verdict("could_not_check", "run_not_run");
    });
}
