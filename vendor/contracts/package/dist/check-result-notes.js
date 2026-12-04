import { missingServicesOf, skippedTestsOf } from "./test-output-signals.js";
const tests = (count) => `${count} ${count === 1 ? "test" : "tests"} skipped`;
const named = (services) => (services.length < 3 ? services.join(" and ") : `${services.slice(0, -1).join(", ")} and ${services.at(-1)}`);
export const TEST_RESULT_WORDS = {
    /** "3 tests skipped" */
    skipped: tests,
    /** The lead of a passing result that skipped tests; it replaces "Checks passed". */
    passedWithSkips: (count) => `Passed, ${tests(count)}`,
    /** The result of a check in which no test ran. */
    allSkipped: "Not tested: every test was skipped",
    /** The same, as a fragment of a line about one check. */
    allSkippedShort: "not tested, every test was skipped",
    /** A failure that looks like a missing service: a hint, never a fact. */
    needs: (services) => `Looks like it needs ${named(services)}: Rovara didn't start ${services.length === 1 ? "one" : "them"}`,
    needsShort: (services) => `looks like it needs ${named(services)}: Rovara didn't start ${services.length === 1 ? "one" : "them"}`,
};
/** What a check's output adds to its result: skips only on a check that passed, a missing service only on one that failed (a timed out or not-run check says nothing about either). */
export function checkResultNote(check) {
    const skipped = check.after === "passed" ? skippedTestsOf(check.output) : undefined;
    return { ...(skipped === undefined ? {} : { skipped }), needs: check.after === "failed" ? missingServicesOf(check.output) : [] };
}
/** Whether a check report's text already opens with a test-result verdict ("Passed, 3 tests skipped ...", "Not tested: ..."): a surface that adds its own "Checks passed." lead leaves it off, so the two never disagree. */
export const opensWithTestResult = (text) => text.startsWith("Passed, ") || text.startsWith(TEST_RESULT_WORDS.allSkipped);
const CHECK_REPORT_LEADS = { passed: "Checks passed.", failed: "Checks failed.", unknown: "Checks have not finished." };
/** A check report as a chat message: its status as a lead, unless the text opens with its own result (the two would disagree). */
export const checkReportWords = (report) => (opensWithTestResult(report.text) ? report.text : `${CHECK_REPORT_LEADS[report.status]} ${report.text}`);
/** The result a pass is said with when its checks skipped tests (the pull request's heading for a task with no Testing view): "Not tested" when every test was skipped, "Passed, N tests skipped" for some; undefined when nothing was skipped. */
export function skippedResultOf(facts) {
    if (facts?.allSkipped === true)
        return { kind: "checks_not_tested", words: TEST_RESULT_WORDS.allSkipped };
    return facts !== undefined && Number.isInteger(facts.skipped) && facts.skipped > 0 ? { kind: "checks_passed", words: TEST_RESULT_WORDS.passedWithSkips(facts.skipped) } : undefined;
}
/** The words every surface uses for a change nothing verified (a pull request's first lines, the task page's banner, the checks tab's note). */
export const NOT_VERIFIED_WORDS = {
    headline: "Not verified",
    detail: "Rovara found no tests or checks it could run for this change and the builder ran none, so nothing was run automatically. Review the code with that in mind.",
    /** The task page's one line under the headline. */
    short: "No tests ran on this change. Rovara found none it could run, and the builder ran none.",
};
