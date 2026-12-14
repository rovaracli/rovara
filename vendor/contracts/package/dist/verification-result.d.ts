import { z } from "zod";
export declare const TESTING_RESULTS: readonly ["verified", "code_failed", "partially_verified", "blocked_by_environment"];
export type TestingResult = (typeof TESTING_RESULTS)[number];
export declare const TestingResultSchema: z.ZodEnum<{
    verified: "verified";
    code_failed: "code_failed";
    partially_verified: "partially_verified";
    blocked_by_environment: "blocked_by_environment";
}>;
/** The four results in their fixed words (design 4.1). */
export declare const TESTING_RESULT_LABELS: Readonly<Record<TestingResult, string>>;
/** Why a result is "Code failed": what the change broke. */
export declare const TESTING_CODE_REASONS: readonly ["check_failed", "regression_found", "new_failing_test", "e2e_assertion_failed", "app_failed", "round_refused"];
/** Why a check was "Blocked by environment": the environment, not the code, gave no verdict. */
export declare const TESTING_BLOCKED_REASONS: readonly ["check_could_not_start", "check_runner_failed", "check_command_broken", "timed_out", "executor_failed", "mock_unavailable", "provider_outage", "runner_busy", "test_machine_renewed", "test_machine_expired", "test_machine_unusable", "test_machine_drifted", "login_failed", "setup_changed_files", "leftover_processes", "fails_on_original_code", "setup_failed_in_task", "host_blocked", "build_host_offline", "browser_runner_missing"];
/** Why a result is only "Partially verified", or why a row did not run. */
export declare const TESTING_PARTIAL_REASONS: readonly ["full_suite_pending", "full_suite_not_run", "claim_not_tested", "scenario_not_tested", "check_not_run", "real_service_not_tested", "no_checks_ran", "evidence_missing", "evidence_unreadable", "known_failing_only"];
export declare const TESTING_REASONS: readonly ["check_failed", "regression_found", "new_failing_test", "e2e_assertion_failed", "app_failed", "round_refused", "check_could_not_start", "check_runner_failed", "check_command_broken", "timed_out", "executor_failed", "mock_unavailable", "provider_outage", "runner_busy", "test_machine_renewed", "test_machine_expired", "test_machine_unusable", "test_machine_drifted", "login_failed", "setup_changed_files", "leftover_processes", "fails_on_original_code", "setup_failed_in_task", "host_blocked", "build_host_offline", "browser_runner_missing", "full_suite_pending", "full_suite_not_run", "claim_not_tested", "scenario_not_tested", "check_not_run", "real_service_not_tested", "no_checks_ran", "evidence_missing", "evidence_unreadable", "known_failing_only"];
export type TestingCodeReason = (typeof TESTING_CODE_REASONS)[number];
export type TestingBlockedReason = (typeof TESTING_BLOCKED_REASONS)[number];
export type TestingPartialReason = (typeof TESTING_PARTIAL_REASONS)[number];
export type TestingReason = (typeof TESTING_REASONS)[number];
export declare const TestingReasonSchema: z.ZodEnum<{
    provider_outage: "provider_outage";
    timed_out: "timed_out";
    check_failed: "check_failed";
    host_blocked: "host_blocked";
    regression_found: "regression_found";
    new_failing_test: "new_failing_test";
    e2e_assertion_failed: "e2e_assertion_failed";
    app_failed: "app_failed";
    round_refused: "round_refused";
    check_could_not_start: "check_could_not_start";
    check_runner_failed: "check_runner_failed";
    check_command_broken: "check_command_broken";
    executor_failed: "executor_failed";
    mock_unavailable: "mock_unavailable";
    runner_busy: "runner_busy";
    test_machine_renewed: "test_machine_renewed";
    test_machine_expired: "test_machine_expired";
    test_machine_unusable: "test_machine_unusable";
    test_machine_drifted: "test_machine_drifted";
    login_failed: "login_failed";
    setup_changed_files: "setup_changed_files";
    leftover_processes: "leftover_processes";
    fails_on_original_code: "fails_on_original_code";
    setup_failed_in_task: "setup_failed_in_task";
    build_host_offline: "build_host_offline";
    browser_runner_missing: "browser_runner_missing";
    full_suite_pending: "full_suite_pending";
    full_suite_not_run: "full_suite_not_run";
    claim_not_tested: "claim_not_tested";
    scenario_not_tested: "scenario_not_tested";
    check_not_run: "check_not_run";
    real_service_not_tested: "real_service_not_tested";
    no_checks_ran: "no_checks_ran";
    evidence_missing: "evidence_missing";
    evidence_unreadable: "evidence_unreadable";
    known_failing_only: "known_failing_only";
}>;
/** Each reason in its fixed sentence. Product words; none is built from output. */
export declare const TESTING_REASON_TEXT: Readonly<Record<TestingReason, string>>;
export declare const TESTING_REASON_CLASS: {
    readonly code: Set<string>;
    readonly blocked: Set<string>;
    readonly partial: Set<string>;
};
export declare const TESTING_ROW_STATUSES: readonly ["passed", "failed", "blocked", "not_run", "pending", "known_failing"];
export type TestingRowStatus = (typeof TESTING_ROW_STATUSES)[number];
export declare const TESTING_ROW_STATUS_LABELS: Readonly<Record<TestingRowStatus, string>>;
export declare const TESTING_ROWS_MAX = 100;
export declare const TESTING_REASONS_MAX = 16;
export declare const TESTING_COMMAND_MAX = 120;
export declare const TESTING_LABEL_MAX = 120;
export declare const TESTING_WHAT_MAX = 160;
export declare const TESTING_PASSED_DETAIL_MAX = 100000000;
/**
 * One command of the approved environment for this task, in order. `command` is the command as approved, inert and cut to 120 characters by the builder of the view. A blocked row names its
 * environment reason, a not-run or pending row names why it did not run, a failed row may name what the change broke, and a passed row names nothing.
 */
export declare const TestingRowSchema: z.ZodObject<{
    label: z.ZodString;
    command: z.ZodString;
    what: z.ZodOptional<z.ZodString>;
    status: z.ZodEnum<{
        failed: "failed";
        passed: "passed";
        not_run: "not_run";
        blocked: "blocked";
        pending: "pending";
        known_failing: "known_failing";
    }>;
    reason: z.ZodOptional<z.ZodEnum<{
        provider_outage: "provider_outage";
        timed_out: "timed_out";
        check_failed: "check_failed";
        host_blocked: "host_blocked";
        regression_found: "regression_found";
        new_failing_test: "new_failing_test";
        e2e_assertion_failed: "e2e_assertion_failed";
        app_failed: "app_failed";
        round_refused: "round_refused";
        check_could_not_start: "check_could_not_start";
        check_runner_failed: "check_runner_failed";
        check_command_broken: "check_command_broken";
        executor_failed: "executor_failed";
        mock_unavailable: "mock_unavailable";
        runner_busy: "runner_busy";
        test_machine_renewed: "test_machine_renewed";
        test_machine_expired: "test_machine_expired";
        test_machine_unusable: "test_machine_unusable";
        test_machine_drifted: "test_machine_drifted";
        login_failed: "login_failed";
        setup_changed_files: "setup_changed_files";
        leftover_processes: "leftover_processes";
        fails_on_original_code: "fails_on_original_code";
        setup_failed_in_task: "setup_failed_in_task";
        build_host_offline: "build_host_offline";
        browser_runner_missing: "browser_runner_missing";
        full_suite_pending: "full_suite_pending";
        full_suite_not_run: "full_suite_not_run";
        claim_not_tested: "claim_not_tested";
        scenario_not_tested: "scenario_not_tested";
        check_not_run: "check_not_run";
        real_service_not_tested: "real_service_not_tested";
        no_checks_ran: "no_checks_ran";
        evidence_missing: "evidence_missing";
        evidence_unreadable: "evidence_unreadable";
        known_failing_only: "known_failing_only";
    }>>;
    passedTests: z.ZodOptional<z.ZodNumber>;
    madeByRovara: z.ZodOptional<z.ZodLiteral<true>>;
    proofNote: z.ZodOptional<z.ZodString>;
    docsFake: z.ZodOptional<z.ZodString>;
    detail: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type TestingRow = z.infer<typeof TestingRowSchema>;
/**
 * The Testing view of a task or pull request. The invariants keep a view from saying more than its result allows: Verified lists only passed rows and no reasons, Partially verified has no failed
 * or blocked row (it may have rows already failing before the change, with known_failing_only), Blocked by environment has no failed row, and the reasons of a result are of its own kind (Code failed may also list the blocked reasons, which are still shown).
 */
export declare const TestingViewSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    result: z.ZodEnum<{
        verified: "verified";
        code_failed: "code_failed";
        partially_verified: "partially_verified";
        blocked_by_environment: "blocked_by_environment";
    }>;
    reasons: z.ZodArray<z.ZodEnum<{
        provider_outage: "provider_outage";
        timed_out: "timed_out";
        check_failed: "check_failed";
        host_blocked: "host_blocked";
        regression_found: "regression_found";
        new_failing_test: "new_failing_test";
        e2e_assertion_failed: "e2e_assertion_failed";
        app_failed: "app_failed";
        round_refused: "round_refused";
        check_could_not_start: "check_could_not_start";
        check_runner_failed: "check_runner_failed";
        check_command_broken: "check_command_broken";
        executor_failed: "executor_failed";
        mock_unavailable: "mock_unavailable";
        runner_busy: "runner_busy";
        test_machine_renewed: "test_machine_renewed";
        test_machine_expired: "test_machine_expired";
        test_machine_unusable: "test_machine_unusable";
        test_machine_drifted: "test_machine_drifted";
        login_failed: "login_failed";
        setup_changed_files: "setup_changed_files";
        leftover_processes: "leftover_processes";
        fails_on_original_code: "fails_on_original_code";
        setup_failed_in_task: "setup_failed_in_task";
        build_host_offline: "build_host_offline";
        browser_runner_missing: "browser_runner_missing";
        full_suite_pending: "full_suite_pending";
        full_suite_not_run: "full_suite_not_run";
        claim_not_tested: "claim_not_tested";
        scenario_not_tested: "scenario_not_tested";
        check_not_run: "check_not_run";
        real_service_not_tested: "real_service_not_tested";
        no_checks_ran: "no_checks_ran";
        evidence_missing: "evidence_missing";
        evidence_unreadable: "evidence_unreadable";
        known_failing_only: "known_failing_only";
    }>>;
    rows: z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        command: z.ZodString;
        what: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            failed: "failed";
            passed: "passed";
            not_run: "not_run";
            blocked: "blocked";
            pending: "pending";
            known_failing: "known_failing";
        }>;
        reason: z.ZodOptional<z.ZodEnum<{
            provider_outage: "provider_outage";
            timed_out: "timed_out";
            check_failed: "check_failed";
            host_blocked: "host_blocked";
            regression_found: "regression_found";
            new_failing_test: "new_failing_test";
            e2e_assertion_failed: "e2e_assertion_failed";
            app_failed: "app_failed";
            round_refused: "round_refused";
            check_could_not_start: "check_could_not_start";
            check_runner_failed: "check_runner_failed";
            check_command_broken: "check_command_broken";
            executor_failed: "executor_failed";
            mock_unavailable: "mock_unavailable";
            runner_busy: "runner_busy";
            test_machine_renewed: "test_machine_renewed";
            test_machine_expired: "test_machine_expired";
            test_machine_unusable: "test_machine_unusable";
            test_machine_drifted: "test_machine_drifted";
            login_failed: "login_failed";
            setup_changed_files: "setup_changed_files";
            leftover_processes: "leftover_processes";
            fails_on_original_code: "fails_on_original_code";
            setup_failed_in_task: "setup_failed_in_task";
            build_host_offline: "build_host_offline";
            browser_runner_missing: "browser_runner_missing";
            full_suite_pending: "full_suite_pending";
            full_suite_not_run: "full_suite_not_run";
            claim_not_tested: "claim_not_tested";
            scenario_not_tested: "scenario_not_tested";
            check_not_run: "check_not_run";
            real_service_not_tested: "real_service_not_tested";
            no_checks_ran: "no_checks_ran";
            evidence_missing: "evidence_missing";
            evidence_unreadable: "evidence_unreadable";
            known_failing_only: "known_failing_only";
        }>>;
        passedTests: z.ZodOptional<z.ZodNumber>;
        madeByRovara: z.ZodOptional<z.ZodLiteral<true>>;
        proofNote: z.ZodOptional<z.ZodString>;
        docsFake: z.ZodOptional<z.ZodString>;
        detail: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TestingView = z.infer<typeof TestingViewSchema>;
/** The one-line summary under the section title, in fixed words, from the result and the rows' counts. */
export declare function testingSummary(view: Pick<TestingView, "result" | "rows">): string;
