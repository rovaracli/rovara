import { z } from "zod";
export declare const TEST_PROOF_ARTIFACT = "test-proof.json";
/**
 * proves_change: fails without the change and passes with it. `failed_on_old` (rules 3): the runner's own report shows the test RAN on the original code and failed; `needs_change_to_load` (rules 3): the test did not build or load on the
 * original code WHILE the original code's own tests ran green (the control run), so only the change's non-test files make it load; `assertion_failed_on_old` and `new_code_missing_on_old`: the same read from the output text, for a runner
 * with no report Rovara can read.
 * could_not_run_on_old: failed to load or compile on the original code (a missing file or symbol the change did not add, a file that does not parse) with no control run to tell why, the original code's own tests do not build or pass
 * here (`old_code_does_not_build`), or failed in a way AgentX could not tell.
 * does_not_prove: also passes on the original code (a warning).
 * not_checked: a timeout, a stop or an infrastructure fault, so nothing is known.
 * not_applicable: the check is not a test runner (a linter, a type check): it is neither counted nor warned about.
 */
export declare const TestProofVerdictSchema: z.ZodEnum<{
    proves_change: "proves_change";
    could_not_run_on_old: "could_not_run_on_old";
    does_not_prove: "does_not_prove";
    not_checked: "not_checked";
    not_applicable: "not_applicable";
}>;
export type TestProofVerdict = z.infer<typeof TestProofVerdictSchema>;
/** Fixed codes only: no command output or error text is ever stored here. */
export declare const TestProofReasonSchema: z.ZodEnum<{
    budget: "budget";
    timed_out: "timed_out";
    stopped: "stopped";
    assertion_failed_on_old: "assertion_failed_on_old";
    new_code_missing_on_old: "new_code_missing_on_old";
    load_failure_on_old: "load_failure_on_old";
    unrecognized_failure_on_old: "unrecognized_failure_on_old";
    passed_on_old: "passed_on_old";
    test_missing_on_old: "test_missing_on_old";
    infrastructure: "infrastructure";
    not_passed_on_new: "not_passed_on_new";
    not_a_test_check: "not_a_test_check";
    failed_on_old: "failed_on_old";
    needs_change_to_load: "needs_change_to_load";
    old_code_does_not_build: "old_code_does_not_build";
    hidden_environment_in_work_tree: "hidden_environment_in_work_tree";
}>;
export type TestProofReason = z.infer<typeof TestProofReasonSchema>;
export declare const TestProofItemSchema: z.ZodObject<{
    checkId: z.ZodString;
    label: z.ZodString;
    granularity: z.ZodEnum<{
        check: "check";
        test: "test";
    }>;
    test: z.ZodOptional<z.ZodString>;
    verdict: z.ZodEnum<{
        proves_change: "proves_change";
        could_not_run_on_old: "could_not_run_on_old";
        does_not_prove: "does_not_prove";
        not_checked: "not_checked";
        not_applicable: "not_applicable";
    }>;
    reason: z.ZodEnum<{
        budget: "budget";
        timed_out: "timed_out";
        stopped: "stopped";
        assertion_failed_on_old: "assertion_failed_on_old";
        new_code_missing_on_old: "new_code_missing_on_old";
        load_failure_on_old: "load_failure_on_old";
        unrecognized_failure_on_old: "unrecognized_failure_on_old";
        passed_on_old: "passed_on_old";
        test_missing_on_old: "test_missing_on_old";
        infrastructure: "infrastructure";
        not_passed_on_new: "not_passed_on_new";
        not_a_test_check: "not_a_test_check";
        failed_on_old: "failed_on_old";
        needs_change_to_load: "needs_change_to_load";
        old_code_does_not_build: "old_code_does_not_build";
        hidden_environment_in_work_tree: "hidden_environment_in_work_tree";
    }>;
}, z.core.$strict>;
export type TestProofItem = z.infer<typeof TestProofItemSchema>;
/** The most test ids one check names as "ran before, not now" (the count says the rest). */
export declare const ABSENT_ON_NEW_MAX = 100;
/** Why a check's untouched tests could not be compared with the run on the original code. Fixed codes only. `no_report`: one of the two runs left no report of its own that can be read. `original_run_incomplete`: the run on the original code did not end (timed out, stopped). `original_run_truncated`: it looks cut short (collection errors, a stop-at-first-failure option, far fewer untouched tests than this code's run), so a missing test or a skip count would only be the cut. */
export declare const TestProofNotComparedReasonSchema: z.ZodEnum<{
    no_report: "no_report";
    original_run_incomplete: "original_run_incomplete";
    original_run_truncated: "original_run_truncated";
}>;
export type TestProofNotComparedReason = z.infer<typeof TestProofNotComparedReasonSchema>;
export declare const TestProofWeakeningSchema: z.ZodObject<{
    checkId: z.ZodString;
    skippedBefore: z.ZodNumber;
    skippedAfter: z.ZodNumber;
    absentOnNew: z.ZodArray<z.ZodString>;
    absentOnNewCount: z.ZodNumber;
}, z.core.$strict>;
export type TestProofWeakening = z.infer<typeof TestProofWeakeningSchema>;
/**
 * The version of the proof rules a verification was written under (owner 2026-12-10, Rung 1). A proof stamped with it (2 or more) was measured for the rules that need an independent review of a test Rovara wrote: with no review kept,
 * a requirement such a test carries reads "not checked, review pending", never Proven. A proof with no stamp is from before the rules (a task verified earlier) and keeps the reading it always had.
 * 3 (ONE-PROOF-PATH P3): "fails without the change" is read from the runner's own report and a control run of the original code, not from output text (`failed_on_old`, `needs_change_to_load`, `old_code_does_not_build`). A review kept under an
 * older version for a proof of a newer one was asked about a different measurement: it is not read, and is asked again (`test-review-run.ts`).
 * 4 (Batch P): a requirement to keep is read from the control run C beside head per test (`controlRuns`, P1/P2, with `regressedCount`), BH reads in B's place when only the build differs (P1, C5), a new test's assertion beside unrelated
 * old-suite failures counts (D5), the planner's keep tag and the reviewer's own kind are read (P3), and a new test's snapshot is laid over B. Reviews kept under 3 were asked about other readings: they are asked again.
 */
export declare const PROOF_RULES_VERSION = 4;
/**
 * The first rules version under which a requirement a Rovara-written test carries needs the independent review (Rung 1). A proof stamped with THIS or any later version is read with the rules live; only a proof stamped below it (or not at
 * all) keeps the older reading. Never compare a stamp with `PROOF_RULES_VERSION` for this: a bump of the rules must never turn the review off for proofs written under an earlier version of them.
 */
export declare const REVIEW_RULES_SINCE = 2;
/** The most a test proof keeps of why its comparison was not made on a clean copy of the code (`cleanRerunNote`). */
export declare const TEST_PROOF_CLEAN_NOTE_MAX = 600;
/**
 * Review of #2236 (corpus): the raw runs on the ORIGINAL code (B: with the change's tests, C: the control, BH: with the change's build files), so a beta run gives a real replay case. Kept only in the clean round's proof (trusted:
 * Rovara's own runs, never the coding run's sandbox), each output redacted and cut to the same tail the checks section keeps (`checkOutputTail`, 4 000 characters), the command redacted, at most `TEST_PROOF_RAW_RUNS_MAX` runs and
 * `TEST_PROOF_RAW_TESTS_MAX` of a report's tests (failures first). Read by people and corpus tools only, never by a verdict; the first part dropped when the proof is too large.
 */
export declare const TEST_PROOF_RAW_RUNS_MAX = 12;
export declare const TEST_PROOF_RAW_OUTPUT_MAX = 4000;
export declare const TEST_PROOF_RAW_TESTS_MAX = 20;
export declare const TEST_PROOF_RAW_COMMAND_MAX = 500;
export declare const TestProofOriginalRunSchema: z.ZodObject<{
    checkId: z.ZodString;
    side: z.ZodEnum<{
        base_with_new_tests: "base_with_new_tests";
        base_control: "base_control";
        base_with_head_build: "base_with_head_build";
    }>;
    command: z.ZodString;
    cwd: z.ZodString;
    after: z.ZodEnum<{
        unknown: "unknown";
        failed: "failed";
        passed: "passed";
        not_run: "not_run";
        timed_out: "timed_out";
    }>;
    exitCode: z.ZodNullable<z.ZodNumber>;
    output: z.ZodString;
    report: z.ZodOptional<z.ZodObject<{
        totals: z.ZodObject<{
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            skipped: z.ZodNumber;
            error: z.ZodNumber;
        }, z.core.$strict>;
        truncated: z.ZodBoolean;
        tests: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            status: z.ZodEnum<{
                error: "error";
                skipped: "skipped";
                failed: "failed";
                passed: "passed";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TestProofOriginalRun = z.infer<typeof TestProofOriginalRunSchema>;
/**
 * Batch P, P1 (DEEP-DIVE-PROVEN-RATE C3b, C5, D5): per compared check, the control run C (the original code with its OWN tests) read per test beside head's own report H. Facts only: the broker's keep reading picks the checks a keep
 * requirement links to. The lists are filled only when `tests` is "read" (both reports trusted and complete for the statuses listed). `keptPassed`: tests that passed in C and in H and are in no test file the change touched.
 * `controlFailed`: C's own failing tests (the per-test C report). `regressedCount`: tests that passed in C and failed in H. `unrelatedFailuresSameOnHead` (D5): C's command run on head failed on exactly the same tests with the same statuses. See one-plan-1210/BATCH-P-FIELDS.md.
 */
export declare const TEST_PROOF_CONTROL_RUNS_MAX = 64;
export declare const TEST_PROOF_CONTROL_IDS_MAX = 100;
export declare const TestProofControlRunSchema: z.ZodObject<{
    checkId: z.ZodString;
    command: z.ZodEnum<{
        check: "check";
        planned: "planned";
    }>;
    after: z.ZodEnum<{
        unknown: "unknown";
        failed: "failed";
        passed: "passed";
        not_run: "not_run";
        timed_out: "timed_out";
    }>;
    exitCode: z.ZodNullable<z.ZodNumber>;
    tests: z.ZodEnum<{
        read: "read";
        no_control_report: "no_control_report";
        no_head_report: "no_head_report";
        report_cut: "report_cut";
        not_trusted: "not_trusted";
    }>;
    keptPassed: z.ZodArray<z.ZodString>;
    keptPassedCount: z.ZodNumber;
    controlPassedCount: z.ZodNumber;
    headPassedCount: z.ZodNumber;
    controlFailed: z.ZodArray<z.ZodString>;
    controlFailedCount: z.ZodNumber;
    unrelatedFailuresSameOnHead: z.ZodOptional<z.ZodLiteral<true>>;
    regressedCount: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type TestProofControlRun = z.infer<typeof TestProofControlRunSchema>;
/** What the WORKER writes (strict). */
export declare const TestProofWriteSchema: z.ZodObject<{
    scriptedReplies: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        taskMade: z.ZodNumber;
        counted: z.ZodNumber;
        independent: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>>>;
    madeByRovara: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        served: z.ZodNumber;
    }, z.core.$strict>>>>;
    weakening: z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        skippedBefore: z.ZodNumber;
        skippedAfter: z.ZodNumber;
        absentOnNew: z.ZodArray<z.ZodString>;
        absentOnNewCount: z.ZodNumber;
    }, z.core.$strict>>>;
    weakeningNotCompared: z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        reason: z.ZodEnum<{
            no_report: "no_report";
            original_run_incomplete: "original_run_incomplete";
            original_run_truncated: "original_run_truncated";
        }>;
    }, z.core.$strict>>>;
    cleanRerunNote: z.ZodOptional<z.ZodString>;
    originalRuns: z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        side: z.ZodEnum<{
            base_with_new_tests: "base_with_new_tests";
            base_control: "base_control";
            base_with_head_build: "base_with_head_build";
        }>;
        command: z.ZodString;
        cwd: z.ZodString;
        after: z.ZodEnum<{
            unknown: "unknown";
            failed: "failed";
            passed: "passed";
            not_run: "not_run";
            timed_out: "timed_out";
        }>;
        exitCode: z.ZodNullable<z.ZodNumber>;
        output: z.ZodString;
        report: z.ZodOptional<z.ZodObject<{
            totals: z.ZodObject<{
                passed: z.ZodNumber;
                failed: z.ZodNumber;
                skipped: z.ZodNumber;
                error: z.ZodNumber;
            }, z.core.$strict>;
            truncated: z.ZodBoolean;
            tests: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                status: z.ZodEnum<{
                    error: "error";
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    controlRuns: z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        command: z.ZodEnum<{
            check: "check";
            planned: "planned";
        }>;
        after: z.ZodEnum<{
            unknown: "unknown";
            failed: "failed";
            passed: "passed";
            not_run: "not_run";
            timed_out: "timed_out";
        }>;
        exitCode: z.ZodNullable<z.ZodNumber>;
        tests: z.ZodEnum<{
            read: "read";
            no_control_report: "no_control_report";
            no_head_report: "no_head_report";
            report_cut: "report_cut";
            not_trusted: "not_trusted";
        }>;
        keptPassed: z.ZodArray<z.ZodString>;
        keptPassedCount: z.ZodNumber;
        controlPassedCount: z.ZodNumber;
        headPassedCount: z.ZodNumber;
        controlFailed: z.ZodArray<z.ZodString>;
        controlFailedCount: z.ZodNumber;
        unrelatedFailuresSameOnHead: z.ZodOptional<z.ZodLiteral<true>>;
        regressedCount: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>>;
    readOnHeadBuild: z.ZodOptional<z.ZodArray<z.ZodString>>;
    schemaVersion: z.ZodLiteral<1>;
    proofRules: z.ZodOptional<z.ZodNumber>;
    candidateDigest: z.ZodString;
    status: z.ZodEnum<{
        not_checked: "not_checked";
        no_changed_tests: "no_changed_tests";
        checked: "checked";
    }>;
    note: z.ZodEnum<{
        budget: "budget";
        timed_out: "timed_out";
        completed: "completed";
        stopped: "stopped";
        hidden_environment_in_work_tree: "hidden_environment_in_work_tree";
        no_changed_tests: "no_changed_tests";
        no_project_checks: "no_project_checks";
        no_passing_checks: "no_passing_checks";
        no_test_checks: "no_test_checks";
        original_code_unavailable: "original_code_unavailable";
    }>;
    changedTests: z.ZodObject<{
        added: z.ZodNumber;
        changed: z.ZodNumber;
        deleted: z.ZodNumber;
    }, z.core.$strict>;
    items: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        label: z.ZodString;
        granularity: z.ZodEnum<{
            check: "check";
            test: "test";
        }>;
        test: z.ZodOptional<z.ZodString>;
        verdict: z.ZodEnum<{
            proves_change: "proves_change";
            could_not_run_on_old: "could_not_run_on_old";
            does_not_prove: "does_not_prove";
            not_checked: "not_checked";
            not_applicable: "not_applicable";
        }>;
        reason: z.ZodEnum<{
            budget: "budget";
            timed_out: "timed_out";
            stopped: "stopped";
            assertion_failed_on_old: "assertion_failed_on_old";
            new_code_missing_on_old: "new_code_missing_on_old";
            load_failure_on_old: "load_failure_on_old";
            unrecognized_failure_on_old: "unrecognized_failure_on_old";
            passed_on_old: "passed_on_old";
            test_missing_on_old: "test_missing_on_old";
            infrastructure: "infrastructure";
            not_passed_on_new: "not_passed_on_new";
            not_a_test_check: "not_a_test_check";
            failed_on_old: "failed_on_old";
            needs_change_to_load: "needs_change_to_load";
            old_code_does_not_build: "old_code_does_not_build";
            hidden_environment_in_work_tree: "hidden_environment_in_work_tree";
        }>;
    }, z.core.$strict>>;
    durationMs: z.ZodNumber;
}, z.core.$strict>;
/** What READERS parse: the same, but a key a newer writer added is dropped, and a weakening part that does not read is dropped alone (the rest of the proof still reads). */
export declare const TestProofSchema: z.ZodObject<{
    scriptedReplies: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        taskMade: z.ZodNumber;
        counted: z.ZodNumber;
        independent: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>>;
    madeByRovara: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        served: z.ZodNumber;
    }, z.core.$strip>>>>;
    weakening: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        skippedBefore: z.ZodNumber;
        skippedAfter: z.ZodNumber;
        absentOnNew: z.ZodArray<z.ZodString>;
        absentOnNewCount: z.ZodNumber;
    }, z.core.$strip>>>>;
    weakeningNotCompared: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        reason: z.ZodEnum<{
            no_report: "no_report";
            original_run_incomplete: "original_run_incomplete";
            original_run_truncated: "original_run_truncated";
        }>;
    }, z.core.$strip>>>>;
    cleanRerunNote: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    originalRuns: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        side: z.ZodEnum<{
            base_with_new_tests: "base_with_new_tests";
            base_control: "base_control";
            base_with_head_build: "base_with_head_build";
        }>;
        command: z.ZodString;
        cwd: z.ZodString;
        after: z.ZodEnum<{
            unknown: "unknown";
            failed: "failed";
            passed: "passed";
            not_run: "not_run";
            timed_out: "timed_out";
        }>;
        exitCode: z.ZodNullable<z.ZodNumber>;
        output: z.ZodString;
        report: z.ZodOptional<z.ZodObject<{
            totals: z.ZodObject<{
                passed: z.ZodNumber;
                failed: z.ZodNumber;
                skipped: z.ZodNumber;
                error: z.ZodNumber;
            }, z.core.$strict>;
            truncated: z.ZodBoolean;
            tests: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                status: z.ZodEnum<{
                    error: "error";
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strip>>>>;
    controlRuns: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        command: z.ZodEnum<{
            check: "check";
            planned: "planned";
        }>;
        after: z.ZodEnum<{
            unknown: "unknown";
            failed: "failed";
            passed: "passed";
            not_run: "not_run";
            timed_out: "timed_out";
        }>;
        exitCode: z.ZodNullable<z.ZodNumber>;
        tests: z.ZodEnum<{
            read: "read";
            no_control_report: "no_control_report";
            no_head_report: "no_head_report";
            report_cut: "report_cut";
            not_trusted: "not_trusted";
        }>;
        keptPassed: z.ZodArray<z.ZodString>;
        keptPassedCount: z.ZodNumber;
        controlPassedCount: z.ZodNumber;
        headPassedCount: z.ZodNumber;
        controlFailed: z.ZodArray<z.ZodString>;
        controlFailedCount: z.ZodNumber;
        unrelatedFailuresSameOnHead: z.ZodOptional<z.ZodLiteral<true>>;
        regressedCount: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>>;
    readOnHeadBuild: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    schemaVersion: z.ZodLiteral<1>;
    proofRules: z.ZodOptional<z.ZodNumber>;
    candidateDigest: z.ZodString;
    status: z.ZodEnum<{
        not_checked: "not_checked";
        no_changed_tests: "no_changed_tests";
        checked: "checked";
    }>;
    note: z.ZodEnum<{
        budget: "budget";
        timed_out: "timed_out";
        completed: "completed";
        stopped: "stopped";
        hidden_environment_in_work_tree: "hidden_environment_in_work_tree";
        no_changed_tests: "no_changed_tests";
        no_project_checks: "no_project_checks";
        no_passing_checks: "no_passing_checks";
        no_test_checks: "no_test_checks";
        original_code_unavailable: "original_code_unavailable";
    }>;
    changedTests: z.ZodObject<{
        added: z.ZodNumber;
        changed: z.ZodNumber;
        deleted: z.ZodNumber;
    }, z.core.$strict>;
    items: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        label: z.ZodString;
        granularity: z.ZodEnum<{
            check: "check";
            test: "test";
        }>;
        test: z.ZodOptional<z.ZodString>;
        verdict: z.ZodEnum<{
            proves_change: "proves_change";
            could_not_run_on_old: "could_not_run_on_old";
            does_not_prove: "does_not_prove";
            not_checked: "not_checked";
            not_applicable: "not_applicable";
        }>;
        reason: z.ZodEnum<{
            budget: "budget";
            timed_out: "timed_out";
            stopped: "stopped";
            assertion_failed_on_old: "assertion_failed_on_old";
            new_code_missing_on_old: "new_code_missing_on_old";
            load_failure_on_old: "load_failure_on_old";
            unrecognized_failure_on_old: "unrecognized_failure_on_old";
            passed_on_old: "passed_on_old";
            test_missing_on_old: "test_missing_on_old";
            infrastructure: "infrastructure";
            not_passed_on_new: "not_passed_on_new";
            not_a_test_check: "not_a_test_check";
            failed_on_old: "failed_on_old";
            needs_change_to_load: "needs_change_to_load";
            old_code_does_not_build: "old_code_does_not_build";
            hidden_environment_in_work_tree: "hidden_environment_in_work_tree";
        }>;
    }, z.core.$strict>>;
    durationMs: z.ZodNumber;
}, z.core.$strip>;
export type TestProof = z.infer<typeof TestProofSchema>;
