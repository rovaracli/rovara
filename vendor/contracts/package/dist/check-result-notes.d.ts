import type { CheckEntry } from "./checks.js";
import { type SkippedTests, type TestService } from "./test-output-signals.js";
export declare const TEST_RESULT_WORDS: {
    /** "3 tests skipped" */
    readonly skipped: (count: number) => string;
    /** The lead of a passing result that skipped tests; it replaces "Checks passed". */
    readonly passedWithSkips: (count: number) => string;
    /** The result of a check in which no test ran. */
    readonly allSkipped: "Not tested: every test was skipped";
    /** The same, as a fragment of a line about one check. */
    readonly allSkippedShort: "not tested, every test was skipped";
    /** A failure that looks like a missing service: a hint, never a fact. */
    readonly needs: (services: readonly TestService[]) => string;
    readonly needsShort: (services: readonly TestService[]) => string;
};
export interface CheckResultNote {
    /** A passing check's skipped tests, when its output says some were. */
    skipped?: SkippedTests;
    /** A failing check's missing services, when its output says it could not reach any. */
    needs: TestService[];
}
/** What a check's output adds to its result: skips only on a check that passed, a missing service only on one that failed (a timed out or not-run check says nothing about either). */
export declare function checkResultNote(check: Pick<CheckEntry, "after" | "output">): CheckResultNote;
/** Whether a check report's text already opens with a test-result verdict ("Passed, 3 tests skipped ...", "Not tested: ..."): a surface that adds its own "Checks passed." lead leaves it off, so the two never disagree. */
export declare const opensWithTestResult: (text: string) => boolean;
declare const CHECK_REPORT_LEADS: {
    readonly passed: "Checks passed.";
    readonly failed: "Checks failed.";
    readonly unknown: "Checks have not finished.";
};
/** A check report as a chat message: its status as a lead, unless the text opens with its own result (the two would disagree). */
export declare const checkReportWords: (report: {
    status: keyof typeof CHECK_REPORT_LEADS;
    text: string;
}) => string;
/** The result a pass is said with when its checks skipped tests (the pull request's heading for a task with no Testing view): "Not tested" when every test was skipped, "Passed, N tests skipped" for some; undefined when nothing was skipped. */
export declare function skippedResultOf(facts: {
    skipped: number;
    allSkipped: boolean;
} | undefined): {
    kind: "checks_passed" | "checks_not_tested";
    words: string;
} | undefined;
/** The words every surface uses for a change nothing verified (a pull request's first lines, the task page's banner, the checks tab's note). */
export declare const NOT_VERIFIED_WORDS: {
    readonly headline: "Not verified";
    readonly detail: "Rovara found no tests or checks it could run for this change and the builder ran none, so nothing was run automatically. Review the code with that in mind.";
    /** The task page's one line under the headline. */
    readonly short: "No tests ran on this change. Rovara found none it could run, and the builder ran none.";
};
export {};
