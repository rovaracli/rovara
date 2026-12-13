/** Whether the output of a passing test command shows that at least one test ran. False for an empty output, a "no tests" line and any runner summary this does not know. */
export declare function showsTestsRan(output: string): boolean;
/** The most tests a recorded count can say (a bound, so a made-up huge number is none). */
export declare const TESTS_RAN_MAX = 10000000;
/**
 * How many tests the runner's own final summary says passed, as a lower bound: undefined when the output shows no summary this reads, a count under 1, or two summaries that disagree (a different count, or a different runner). Never a guess.
 * Only for the output of a check Rovara's own worker ran that PASSED; the caller never gives it an agent's own text.
 */
export declare function testsRanCountOf(output: string): number | undefined;
