import { z } from "zod";
/** The most flaky test ids the evidence lists for one check (the count says how many there are in all). */
export declare const FLAKY_ON_RERUN_MAX = 50;
/**
 * The tests that were flaky in this round's rerun and are not known flaky on the base, in the order given, each once, at most `FLAKY_ON_RERUN_MAX`.
 * `baseFlaky` undefined means the base's flaky set could not be read or is not usable: then no test is known flaky on the base.
 */
export declare function flakyOnChangeOf(rerunFlaky: readonly string[], baseFlaky: readonly string[] | undefined): string[];
/** The line about tests that failed once and passed on the rerun: a count in fixed words, or undefined when there were none. */
export declare function flakyRerunLine(count: number): string | undefined;
/** The artifact a worker saves when a task round's rerun found a check fully flaky (every failing test of it passed on the rerun). */
export declare const FLAKY_RERUN_ARTIFACT = "flaky-rerun.json";
/** The most the broker reads of it. */
export declare const FLAKY_RERUN_FILE_MAX_BYTES: number;
export declare const FlakyRerunFileSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    checks: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        flaky: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type FlakyRerunFile = z.infer<typeof FlakyRerunFileSchema>;
/**
 * The checks the file may excuse, with their rerun-flaky ids: a check the BROKER's own report shows as a project check that failed (not timed out, not skipped) and is a regression (the only class the worker reruns).
 * A check the broker has no entry for, an agent command, an already-failing check, a timeout or a check that did not run is never excused, whatever the file says.
 */
export declare function flakyOnlyChecks(file: FlakyRerunFile | undefined, entries: ReadonlyArray<{
    id: string;
    source: string;
    after: string;
    class: string;
}>): Map<string, string[]>;
/** What the workflow carries for B5's hold: the rerun-flaky tests (across the excused checks) that the base does not already have as flaky. Undefined when there are none: flaky on both is no hold. */
export declare function flakyHoldFactOf(flakyIdsByCheck: Iterable<readonly string[]>, baseFlaky: readonly string[] | undefined): {
    count: number;
    ids: string[];
} | undefined;
