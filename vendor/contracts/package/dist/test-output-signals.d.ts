export declare const TEST_SERVICES: readonly ["Postgres", "MySQL", "Redis", "MongoDB"];
export type TestService = (typeof TEST_SERVICES)[number];
/** `skipped` tests were not run; `all` is true when nothing else ran (no test passed or failed), so the check tested nothing. */
export interface SkippedTests {
    skipped: number;
    all: boolean;
}
/**
 * The skipped tests the output's summary lines state, or undefined when it states none (or states zero). With several runners in one command the skips add up, and the check is "all" only when every runner that
 * printed a summary ran nothing but skips. A recognised runner summary that says zero skips ends the search: the generic reader (which would pick up jest's "Test Suites: 1 skipped" line) runs only when no runner was recognised.
 */
export declare function skippedTestsOf(output: string): SkippedTests | undefined;
/**
 * The test services a failing check's output says it could not reach, in a fixed order. A refusal AND the service's own marker must sit within three lines of each other (libpq splits its message over three lines),
 * so a port number or a refusal elsewhere in the output proves nothing. A hint to show with "looks like", never a fact.
 */
export declare function missingServicesOf(output: string): TestService[];
