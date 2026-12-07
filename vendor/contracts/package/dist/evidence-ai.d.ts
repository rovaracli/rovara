import { z } from "zod";
export declare const RealModelRunSummarySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    status: z.ZodLiteral<"ran">;
    passed: z.ZodNumber;
    total: z.ZodNumber;
    rerunFailures: z.ZodNumber;
    trust: z.ZodLiteral<"real">;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"not_run">;
    reason: z.ZodEnum<{
        not_connected: "not_connected";
        not_available: "not_available";
        provider_error: "provider_error";
        no_product_key: "no_product_key";
        stopped: "stopped";
        invalid_result: "invalid_result";
    }>;
}, z.core.$strict>], "status">;
export type RealModelRunSummary = z.infer<typeof RealModelRunSummarySchema>;
export declare const EvidenceAiSchema: z.ZodObject<{
    eval: z.ZodObject<{
        catchableDrop: z.ZodOptional<z.ZodNumber>;
        fixRound: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>]>>;
        notices: z.ZodArray<z.ZodEnum<{
            baseline_measuring: "baseline_measuring";
            details_withheld: "details_withheld";
            subset_unsupported: "subset_unsupported";
            same_judge_family: "same_judge_family";
        }>>;
        questions: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            change: z.ZodEnum<{
                broke: "broke";
                flaky: "flaky";
                newly_fail: "newly_fail";
                newly_pass: "newly_pass";
            }>;
            category: z.ZodOptional<z.ZodEnum<{
                ordinary: "ordinary";
                safety: "safety";
                refusal: "refusal";
            }>>;
            old: z.ZodArray<z.ZodString>;
            new: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        label: z.ZodEnum<{
            "No regression measured (eval)": "No regression measured (eval)";
            "Improved on eval": "Improved on eval";
            "Worse on eval": "Worse on eval";
            "Not run": "Not run";
        }>;
        notRunReason: z.ZodOptional<z.ZodEnum<{
            refused: "refused";
            not_connected: "not_connected";
            too_few_questions: "too_few_questions";
            quota: "quota";
            rate_limit: "rate_limit";
            overloaded: "overloaded";
            cap: "cap";
            key_refused: "key_refused";
            provider_error: "provider_error";
            baseline_measuring: "baseline_measuring";
            baseline_not_confirmed: "baseline_not_confirmed";
            too_many_not_run: "too_many_not_run";
            hidden_set_needs_sealed_round: "hidden_set_needs_sealed_round";
            hidden_set_unavailable: "hidden_set_unavailable";
            no_base_score: "no_base_score";
            partial_run: "partial_run";
            unreadable_score: "unreadable_score";
            no_measures_file: "no_measures_file";
            eval_set_changed: "eval_set_changed";
            eval_set_unknown: "eval_set_unknown";
            base_round_unattested: "base_round_unattested";
            question_data_missing: "question_data_missing";
            no_changed_prompt_call: "no_changed_prompt_call";
            judge_changed: "judge_changed";
            round_limit: "round_limit";
            invalid_question_data: "invalid_question_data";
            no_product_key: "no_product_key";
            no_eval_configured: "no_eval_configured";
            provider_not_connected: "provider_not_connected";
            spend_not_approved: "spend_not_approved";
            needs_fresh_sandbox: "needs_fresh_sandbox";
            checks_failed: "checks_failed";
            stopped: "stopped";
            questions_changed: "questions_changed";
            eval_run_failed: "eval_run_failed";
            outside_calls_made_up: "outside_calls_made_up";
        }>>;
        runFailure: z.ZodOptional<z.ZodObject<{
            code: z.ZodEnum<{
                missing_package: "missing_package";
                missing_file: "missing_file";
                command_not_found: "command_not_found";
                install_failed: "install_failed";
                install_timed_out: "install_timed_out";
                run_timed_out: "run_timed_out";
                blocked_connection: "blocked_connection";
                exited: "exited";
            }>;
            phase: z.ZodEnum<{
                run: "run";
                install: "install";
            }>;
            name: z.ZodOptional<z.ZodString>;
            exitCode: z.ZodOptional<z.ZodNumber>;
            blocked: z.ZodOptional<z.ZodObject<{
                items: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"database">;
                    port: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"service">;
                    host: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>], "kind">>;
                more: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>;
            tail: z.ZodString;
        }, z.core.$strict>>;
        privateSet: z.ZodBoolean;
        counts: z.ZodOptional<z.ZodObject<{
            questions: z.ZodNumber;
            broke: z.ZodNumber;
            newlyFail: z.ZodNumber;
            newlyPass: z.ZodNumber;
            flaky: z.ZodNumber;
            unchanged: z.ZodNumber;
            excluded: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    realModelRun: z.ZodDiscriminatedUnion<[z.ZodObject<{
        status: z.ZodLiteral<"ran">;
        passed: z.ZodNumber;
        total: z.ZodNumber;
        rerunFailures: z.ZodNumber;
        trust: z.ZodLiteral<"real">;
    }, z.core.$strict>, z.ZodObject<{
        status: z.ZodLiteral<"not_run">;
        reason: z.ZodEnum<{
            not_connected: "not_connected";
            not_available: "not_available";
            provider_error: "provider_error";
            no_product_key: "no_product_key";
            stopped: "stopped";
            invalid_result: "invalid_result";
        }>;
    }, z.core.$strict>], "status">;
    promptWithoutEval: z.ZodBoolean;
    oldNewLines: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type EvidenceAi = z.infer<typeof EvidenceAiSchema>;
export declare function readEvidenceAi(input: unknown): EvidenceAi | undefined;
export interface EvidenceAiInputs {
    realModelRun?: unknown;
    oldNewLines?: unknown;
    /** F3d health sensitivity's smallestDropPoints, when recorded. Never inferred. */
    catchableDrop?: unknown;
}
/** Inject the artifact already loaded under eval-wire's timeout and total read budget. No new I/O. */
export declare function evidenceAiFromArtifact(input: unknown, candidateDigest: string, extras?: EvidenceAiInputs): EvidenceAi | undefined;
/** No free text survives the public allow-list, including question IDs and F10 lines. */
export declare function publicEvidenceAi(input: unknown): {
    eval: {
        counts?: {
            questions: number;
            broke: number;
            newlyFail: number;
            newlyPass: number;
            flaky: number;
            unchanged: number;
            excluded: number;
        };
        runFailure?: {
            blocked?: {
                more?: boolean;
                items: {
                    kind: "service" | "database";
                }[];
            };
            code: "missing_package" | "missing_file" | "command_not_found" | "install_failed" | "install_timed_out" | "run_timed_out" | "blocked_connection" | "exited";
            phase: "run" | "install";
            tail: string;
        };
        notRunReason?: "refused" | "not_connected" | "too_few_questions" | "quota" | "rate_limit" | "overloaded" | "cap" | "key_refused" | "provider_error" | "baseline_measuring" | "baseline_not_confirmed" | "too_many_not_run" | "hidden_set_needs_sealed_round" | "hidden_set_unavailable" | "no_base_score" | "partial_run" | "unreadable_score" | "no_measures_file" | "eval_set_changed" | "eval_set_unknown" | "base_round_unattested" | "question_data_missing" | "no_changed_prompt_call" | "judge_changed" | "round_limit" | "invalid_question_data" | "no_product_key" | "no_eval_configured" | "provider_not_connected" | "spend_not_approved" | "needs_fresh_sandbox" | "checks_failed" | "stopped" | "questions_changed" | "eval_run_failed" | "outside_calls_made_up";
        label: "No regression measured (eval)" | "Improved on eval" | "Worse on eval" | "Not run";
        privateSet: boolean;
    };
    realModelRun: {
        status: "ran";
        passed: number;
        total: number;
        rerunFailures: number;
        trust: "real";
    } | {
        status: "not_run";
        reason: "not_connected" | "not_available" | "provider_error" | "no_product_key" | "stopped" | "invalid_result";
    };
    promptWithoutEval: boolean;
} | undefined;
export type PublicEvidenceAi = NonNullable<ReturnType<typeof publicEvidenceAi>>;
