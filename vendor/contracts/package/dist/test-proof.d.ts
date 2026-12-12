import { z } from "zod";
export declare const TEST_PROOF_ARTIFACT = "test-proof.json";
/**
 * proves_change: failed with an assertion on the original code and passes now, or (`new_code_missing_on_old`) failed only because it could not find code the change itself added (a new function the new test calls).
 * could_not_run_on_old: failed to load or compile on the original code (a missing file or symbol the change did not add, a file that does not parse), or failed in a way AgentX could not tell.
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
 */
export declare const PROOF_RULES_VERSION = 2;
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
        }>;
    }, z.core.$strict>>;
    durationMs: z.ZodNumber;
}, z.core.$strip>;
export type TestProof = z.infer<typeof TestProofSchema>;
