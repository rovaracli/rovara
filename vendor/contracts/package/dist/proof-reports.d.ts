import { z } from "zod";
/** The report formats a runner's own report can be (`libtest-json` is the design's, for a nightly cargo; no worker writes it yet). */
export declare const COMMAND_REPORT_KINDS: readonly ["junit", "vitest-json", "jest-json", "go-json", "trx", "rspec-json", "libtest-json"];
export type CommandReportKind = (typeof COMMAND_REPORT_KINDS)[number];
/** Who asked for the report: Rovara's flag (or variable), a flag the customer's own command already carried, or the folder the tool always writes. */
export declare const COMMAND_REPORT_SOURCES: readonly ["rovara_flag", "customer_flag", "default_folder"];
/** The status of one test in a runner's report. `error` is a test or suite that could not run (a collection or load error, a crash), which a report counts apart from a failed assertion. */
export declare const TEST_RESULT_STATUSES: readonly ["passed", "failed", "skipped", "error"];
export type TestResultStatus = (typeof TEST_RESULT_STATUSES)[number];
/** Why a command run has no structured report. Fixed codes only; never the runner's own text. */
export declare const REPORT_NONE_REASONS: readonly ["no_runner_report", "flag_not_added", "flag_refused", "not_written", "unreadable", "output_cut", "disagrees_with_exit", "stale_files", "timed_out"];
export type ReportNoneReason = (typeof REPORT_NONE_REASONS)[number];
/**
 * The sides a command runs on in the clean round (design 1.2): the candidate; the original code with the change's test files laid over it; the original code as it was; and (P3's build-file guard) the original code with the change's test files
 * AND its build files laid over it.
 */
export declare const COMMAND_RUN_SIDES: readonly ["head", "base_with_new_tests", "base_control", "base_with_head_build"];
export type CommandRunSide = (typeof COMMAND_RUN_SIDES)[number];
/** The most tests one run's report keeps in the pack; the totals count all of them. A report with more than `TEST_REPORT_MAX_TESTS` tests (50 000) is not read at all. */
export declare const COMMAND_RUN_TESTS_MAX = 5000;
export declare const COMMAND_RUNS_MAX = 100;
/** The longest message kept for a failed, errored or skipped test (redacted before it is stored). */
export declare const TEST_RESULT_MESSAGE_MAX = 300;
export declare const TestResultSchema: z.ZodObject<{
    id: z.ZodString;
    status: z.ZodEnum<{
        error: "error";
        skipped: "skipped";
        failed: "failed";
        passed: "passed";
    }>;
    message: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type TestResult = z.infer<typeof TestResultSchema>;
export declare const CommandRunReportSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    state: z.ZodLiteral<"read">;
    kind: z.ZodEnum<{
        junit: "junit";
        "vitest-json": "vitest-json";
        "jest-json": "jest-json";
        "go-json": "go-json";
        trx: "trx";
        "rspec-json": "rspec-json";
        "libtest-json": "libtest-json";
    }>;
    source: z.ZodEnum<{
        rovara_flag: "rovara_flag";
        customer_flag: "customer_flag";
        default_folder: "default_folder";
    }>;
    totals: z.ZodObject<{
        passed: z.ZodNumber;
        failed: z.ZodNumber;
        skipped: z.ZodNumber;
        error: z.ZodNumber;
    }, z.core.$strict>;
    tests: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        status: z.ZodEnum<{
            error: "error";
            skipped: "skipped";
            failed: "failed";
            passed: "passed";
        }>;
        message: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    truncated: z.ZodBoolean;
    digest: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    state: z.ZodLiteral<"none">;
    reason: z.ZodEnum<{
        unreadable: "unreadable";
        timed_out: "timed_out";
        not_written: "not_written";
        no_runner_report: "no_runner_report";
        flag_not_added: "flag_not_added";
        flag_refused: "flag_refused";
        output_cut: "output_cut";
        disagrees_with_exit: "disagrees_with_exit";
        stale_files: "stale_files";
    }>;
}, z.core.$strict>], "state">;
export type CommandRunReport = z.infer<typeof CommandRunReportSchema>;
export declare const CommandRunSchema: z.ZodObject<{
    checkId: z.ZodString;
    side: z.ZodEnum<{
        head: "head";
        base_with_new_tests: "base_with_new_tests";
        base_control: "base_control";
        base_with_head_build: "base_with_head_build";
    }>;
    exitCode: z.ZodNullable<z.ZodNumber>;
    report: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"read">;
        kind: z.ZodEnum<{
            junit: "junit";
            "vitest-json": "vitest-json";
            "jest-json": "jest-json";
            "go-json": "go-json";
            trx: "trx";
            "rspec-json": "rspec-json";
            "libtest-json": "libtest-json";
        }>;
        source: z.ZodEnum<{
            rovara_flag: "rovara_flag";
            customer_flag: "customer_flag";
            default_folder: "default_folder";
        }>;
        totals: z.ZodObject<{
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            skipped: z.ZodNumber;
            error: z.ZodNumber;
        }, z.core.$strict>;
        tests: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            status: z.ZodEnum<{
                error: "error";
                skipped: "skipped";
                failed: "failed";
                passed: "passed";
            }>;
            message: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        truncated: z.ZodBoolean;
        digest: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            timed_out: "timed_out";
            not_written: "not_written";
            no_runner_report: "no_runner_report";
            flag_not_added: "flag_not_added";
            flag_refused: "flag_refused";
            output_cut: "output_cut";
            disagrees_with_exit: "disagrees_with_exit";
            stale_files: "stale_files";
        }>;
    }, z.core.$strict>], "state">;
}, z.core.$strict>;
export type CommandRun = z.infer<typeof CommandRunSchema>;
export declare const CommandRunsSchema: z.ZodArray<z.ZodObject<{
    checkId: z.ZodString;
    side: z.ZodEnum<{
        head: "head";
        base_with_new_tests: "base_with_new_tests";
        base_control: "base_control";
        base_with_head_build: "base_with_head_build";
    }>;
    exitCode: z.ZodNullable<z.ZodNumber>;
    report: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"read">;
        kind: z.ZodEnum<{
            junit: "junit";
            "vitest-json": "vitest-json";
            "jest-json": "jest-json";
            "go-json": "go-json";
            trx: "trx";
            "rspec-json": "rspec-json";
            "libtest-json": "libtest-json";
        }>;
        source: z.ZodEnum<{
            rovara_flag: "rovara_flag";
            customer_flag: "customer_flag";
            default_folder: "default_folder";
        }>;
        totals: z.ZodObject<{
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            skipped: z.ZodNumber;
            error: z.ZodNumber;
        }, z.core.$strict>;
        tests: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            status: z.ZodEnum<{
                error: "error";
                skipped: "skipped";
                failed: "failed";
                passed: "passed";
            }>;
            message: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        truncated: z.ZodBoolean;
        digest: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            timed_out: "timed_out";
            not_written: "not_written";
            no_runner_report: "no_runner_report";
            flag_not_added: "flag_not_added";
            flag_refused: "flag_refused";
            output_cut: "output_cut";
            disagrees_with_exit: "disagrees_with_exit";
            stale_files: "stale_files";
        }>;
    }, z.core.$strict>], "state">;
}, z.core.$strict>>;
/** The totals of a list of results (what a report that kept every test would say). */
export declare function totalsOf(tests: ReadonlyArray<Pick<TestResult, "status">>): {
    passed: number;
    failed: number;
    skipped: number;
    error: number;
};
/**
 * The command runs of a worker's pack, read row by row: a row that does not fit its schema is dropped (a later writer's new row kind never costs the rows this reader knows), and a (check, side) pair keeps its first row. Anything that
 * is not a list is no runs. Untrusted input: nothing here is a verdict.
 */
export declare function readCommandRuns(value: unknown): CommandRun[];
