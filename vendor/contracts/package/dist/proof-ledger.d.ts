import { z } from "zod";
/** The worker file the proof pack is written to, beside `checks.json`, `test-proof.json` and `evidence-raw.json` (which are still written for one release, so an older broker keeps reading what it knows). */
export declare const PROOF_PACK_ARTIFACT = "proof-pack.json";
export declare const PROOF_PACK_SCHEMA_VERSION: 3;
/** The most bytes of a proof pack the broker reads. A pack of 200 rows is a few tens of kilobytes. */
export declare const PROOF_PACK_MAX_BYTES: number;
export declare const PROOF_LEDGER_ROWS_MAX = 200;
/** The kinds of check a plan can hold (the check-kind x run-mode matrix test's dimension; `static_reader` and `baseline_scan` are carried in every mode and have no planned row in P1). */
export declare const LEDGER_CHECK_KINDS: readonly ["verified_command", "planner_command", "static_reader", "page_check", "signed_in_check", "scenario", "prompt_check", "baseline_scan"];
export type LedgerCheckKind = (typeof LEDGER_CHECK_KINDS)[number];
/**
 * Why a planned check did not run. Fixed codes only, never a command's or an error's own text. `worker_no_ledger` and `not_reported` are the broker's own: a worker that predates the pack (or wrote none) and a pack that names
 * no row for the check.
 */
export declare const COULDNT_RUN_REASONS: readonly ["capture_off", "no_recipe", "app_not_started", "no_page_to_open", "round_not_clean", "timed_out", "stopped", "command_not_run", "checks_failed", "worker_cannot_run", "no_ai_source", "run_not_saved", "not_reported", "worker_no_ledger"];
export type CouldntRunReason = (typeof COULDNT_RUN_REASONS)[number];
/** The words of each reason, each one finishing "Couldn't check: the check was not run (...)". */
export declare const COULDNT_RUN_WORDS: Readonly<Record<CouldntRunReason, string>>;
/** The one fixed sentence for a planned check that did not run, whatever the kind. */
export declare const ledgerCouldntCheckLine: (reason: CouldntRunReason) => string;
/**
 * The same sentences as VERDICT reasons, so a page, signed-in or AI behaviour verdict that has no result because the check was never run carries the ledger's reason through the one requirement rule (which only ever reads a verdict's
 * `reason` code and looks its words up). `ledger_<reason>`.
 */
export type LedgerVerdictReason = `ledger_${CouldntRunReason}`;
export declare const LEDGER_VERDICT_REASONS: readonly LedgerVerdictReason[];
export declare const LEDGER_VERDICT_WORDS: Readonly<Record<"ledger_timed_out" | "ledger_no_recipe" | "ledger_app_not_started" | "ledger_no_page_to_open" | "ledger_checks_failed" | "ledger_stopped" | "ledger_capture_off" | "ledger_round_not_clean" | "ledger_command_not_run" | "ledger_worker_cannot_run" | "ledger_no_ai_source" | "ledger_run_not_saved" | "ledger_not_reported" | "ledger_worker_no_ledger", string>>;
/** The same sentences without the leading "Couldn't check: " (for a row of evidence that already sits under a "Couldn't check" state). */
export declare const LEDGER_VERDICT_LABELS: Readonly<Record<"ledger_timed_out" | "ledger_no_recipe" | "ledger_app_not_started" | "ledger_no_page_to_open" | "ledger_checks_failed" | "ledger_stopped" | "ledger_capture_off" | "ledger_round_not_clean" | "ledger_command_not_run" | "ledger_worker_cannot_run" | "ledger_no_ai_source" | "ledger_run_not_saved" | "ledger_not_reported" | "ledger_worker_no_ledger", string>>;
export declare const ledgerVerdictReasonOf: (reason: CouldntRunReason) => LedgerVerdictReason;
export declare const isLedgerVerdictReason: (reason: string) => reason is LedgerVerdictReason;
/** One row of the ledger. `ran` carries no reason; `couldnt_run` carries exactly one. `testsRan` (command checks only) is the runner's own summary count, as on a check result. */
export declare const LedgerRowSchema: z.ZodObject<{
    checkId: z.ZodString;
    kind: z.ZodEnum<{
        prompt_check: "prompt_check";
        scenario: "scenario";
        verified_command: "verified_command";
        planner_command: "planner_command";
        static_reader: "static_reader";
        page_check: "page_check";
        signed_in_check: "signed_in_check";
        baseline_scan: "baseline_scan";
    }>;
    status: z.ZodEnum<{
        ran: "ran";
        couldnt_run: "couldnt_run";
    }>;
    reason: z.ZodOptional<z.ZodEnum<{
        timed_out: "timed_out";
        no_recipe: "no_recipe";
        app_not_started: "app_not_started";
        no_page_to_open: "no_page_to_open";
        checks_failed: "checks_failed";
        stopped: "stopped";
        capture_off: "capture_off";
        round_not_clean: "round_not_clean";
        command_not_run: "command_not_run";
        worker_cannot_run: "worker_cannot_run";
        no_ai_source: "no_ai_source";
        run_not_saved: "run_not_saved";
        not_reported: "not_reported";
        worker_no_ledger: "worker_no_ledger";
    }>>;
    testsRan: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type LedgerRow = z.infer<typeof LedgerRowSchema>;
export declare const LedgerSchema: z.ZodArray<z.ZodObject<{
    checkId: z.ZodString;
    kind: z.ZodEnum<{
        prompt_check: "prompt_check";
        scenario: "scenario";
        verified_command: "verified_command";
        planner_command: "planner_command";
        static_reader: "static_reader";
        page_check: "page_check";
        signed_in_check: "signed_in_check";
        baseline_scan: "baseline_scan";
    }>;
    status: z.ZodEnum<{
        ran: "ran";
        couldnt_run: "couldnt_run";
    }>;
    reason: z.ZodOptional<z.ZodEnum<{
        timed_out: "timed_out";
        no_recipe: "no_recipe";
        app_not_started: "app_not_started";
        no_page_to_open: "no_page_to_open";
        checks_failed: "checks_failed";
        stopped: "stopped";
        capture_off: "capture_off";
        round_not_clean: "round_not_clean";
        command_not_run: "command_not_run";
        worker_cannot_run: "worker_cannot_run";
        no_ai_source: "no_ai_source";
        run_not_saved: "run_not_saved";
        not_reported: "not_reported";
        worker_no_ledger: "worker_no_ledger";
    }>>;
    testsRan: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>>;
/**
 * The worker's pack v3 (the WRITER's schema is strict; the broker's reader strips what it does not know, row by row, so a broker ships the reader before any worker writes a new part). Every part a writer cannot fill is `null`
 * ("not measured by this writer"), never an empty list that would read as "none".
 */
export declare const ProofPackV3Schema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<3>;
    bound: z.ZodObject<{
        headDigest: z.ZodString;
        planDigest: z.ZodOptional<z.ZodString>;
        proofRules: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    round: z.ZodObject<{
        clean: z.ZodNullable<z.ZodBoolean>;
        reason: z.ZodOptional<z.ZodEnum<{
            timed_out: "timed_out";
            no_recipe: "no_recipe";
            app_not_started: "app_not_started";
            no_page_to_open: "no_page_to_open";
            checks_failed: "checks_failed";
            stopped: "stopped";
            capture_off: "capture_off";
            round_not_clean: "round_not_clean";
            command_not_run: "command_not_run";
            worker_cannot_run: "worker_cannot_run";
            no_ai_source: "no_ai_source";
            run_not_saved: "run_not_saved";
            not_reported: "not_reported";
            worker_no_ledger: "worker_no_ledger";
        }>>;
        cleanRerunNote: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    ledger: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        kind: z.ZodEnum<{
            prompt_check: "prompt_check";
            scenario: "scenario";
            verified_command: "verified_command";
            planner_command: "planner_command";
            static_reader: "static_reader";
            page_check: "page_check";
            signed_in_check: "signed_in_check";
            baseline_scan: "baseline_scan";
        }>;
        status: z.ZodEnum<{
            ran: "ran";
            couldnt_run: "couldnt_run";
        }>;
        reason: z.ZodOptional<z.ZodEnum<{
            timed_out: "timed_out";
            no_recipe: "no_recipe";
            app_not_started: "app_not_started";
            no_page_to_open: "no_page_to_open";
            checks_failed: "checks_failed";
            stopped: "stopped";
            capture_off: "capture_off";
            round_not_clean: "round_not_clean";
            command_not_run: "command_not_run";
            worker_cannot_run: "worker_cannot_run";
            no_ai_source: "no_ai_source";
            run_not_saved: "run_not_saved";
            not_reported: "not_reported";
            worker_no_ledger: "worker_no_ledger";
        }>>;
        testsRan: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    testsRan: z.ZodObject<{
        head: z.ZodNullable<z.ZodNumber>;
        base: z.ZodNullable<z.ZodNumber>;
        source: z.ZodEnum<{
            none: "none";
            report: "report";
            summary_line: "summary_line";
        }>;
    }, z.core.$strict>;
    weakening: z.ZodObject<{
        weakenedTestFiles: z.ZodNullable<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            path: z.ZodString;
        }, z.core.$strict>>>;
        skipRise: z.ZodNullable<z.ZodNumber>;
        lostTests: z.ZodNullable<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    commandRuns: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type ProofPackV3 = z.infer<typeof ProofPackV3Schema>;
/**
 * What the broker keeps of a run's ledger beside the evidence pack (`<digest>.ledger.json`; the pack's own shape is unchanged): the rows it knows, and whether the worker reported a ledger at all (`workerReported: false`: an older
 * worker, so a planned check with no row reads `worker_no_ledger` and not `not_reported`).
 */
export declare const ProofLedgerRecordSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    workerReported: z.ZodBoolean;
    rows: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        kind: z.ZodEnum<{
            prompt_check: "prompt_check";
            scenario: "scenario";
            verified_command: "verified_command";
            planner_command: "planner_command";
            static_reader: "static_reader";
            page_check: "page_check";
            signed_in_check: "signed_in_check";
            baseline_scan: "baseline_scan";
        }>;
        status: z.ZodEnum<{
            ran: "ran";
            couldnt_run: "couldnt_run";
        }>;
        reason: z.ZodOptional<z.ZodEnum<{
            timed_out: "timed_out";
            no_recipe: "no_recipe";
            app_not_started: "app_not_started";
            no_page_to_open: "no_page_to_open";
            checks_failed: "checks_failed";
            stopped: "stopped";
            capture_off: "capture_off";
            round_not_clean: "round_not_clean";
            command_not_run: "command_not_run";
            worker_cannot_run: "worker_cannot_run";
            no_ai_source: "no_ai_source";
            run_not_saved: "run_not_saved";
            not_reported: "not_reported";
            worker_no_ledger: "worker_no_ledger";
        }>>;
        testsRan: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ProofLedgerRecord = z.infer<typeof ProofLedgerRecordSchema>;
