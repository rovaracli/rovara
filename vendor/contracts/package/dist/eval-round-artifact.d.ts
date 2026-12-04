import { z } from "zod";
import { type EvalCheckInput, type EvalCheckResult } from "./eval-check.js";
import { type EvalStandInResult } from "./eval-standin-set.js";
export declare const EVAL_ROUND_ARTIFACT = "eval-round.json";
export declare const EVAL_ROUND_ARTIFACT_MAX_BYTES = 1048576;
declare const noticeSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    code: z.ZodLiteral<"stage_estimate">;
    stage: z.ZodEnum<{
        "first run": "first run";
        "re-asks": "re-asks";
        "second look": "second look";
    }>;
    calls: z.ZodNumber;
    costMicros: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    code: z.ZodEnum<{
        baseline_measuring: "baseline_measuring";
        no_eval_configured: "no_eval_configured";
    }>;
}, z.core.$strict>], "code">;
export type EvalEvidenceNotice = z.infer<typeof noticeSchema>;
declare const questionSchema: z.ZodObject<{
    id: z.ZodString;
    category: z.ZodEnum<{
        refusal: "refusal";
        ordinary: "ordinary";
        safety: "safety";
    }>;
    edited: z.ZodBoolean;
    old: z.ZodArray<z.ZodBoolean>;
    first: z.ZodBoolean;
    freshOld: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
    freshNew: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
    moreNew: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
    answers: z.ZodOptional<z.ZodObject<{
        old: z.ZodArray<z.ZodString>;
        first: z.ZodString;
        freshOld: z.ZodOptional<z.ZodArray<z.ZodString>>;
        freshNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
        moreNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvalEvidenceQuestion = z.infer<typeof questionSchema>;
declare const evidenceShape: {
    context: z.ZodOptional<z.ZodObject<{
        aiChange: z.ZodBoolean;
        discovery: z.ZodEnum<{
            unknown: "unknown";
            configured: "configured";
            not_configured: "not_configured";
        }>;
        previousPasses: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>]>;
    }, z.core.$strict>>;
    questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        category: z.ZodEnum<{
            refusal: "refusal";
            ordinary: "ordinary";
            safety: "safety";
        }>;
        edited: z.ZodBoolean;
        old: z.ZodArray<z.ZodBoolean>;
        first: z.ZodBoolean;
        freshOld: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
        freshNew: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
        moreNew: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
        answers: z.ZodOptional<z.ZodObject<{
            old: z.ZodArray<z.ZodString>;
            first: z.ZodString;
            freshOld: z.ZodOptional<z.ZodArray<z.ZodString>>;
            freshNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
            moreNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    options: z.ZodOptional<z.ZodObject<{
        changedPromptCalls: z.ZodNumber;
        hiddenSetUsed: z.ZodLiteral<false>;
        subsetSupported: z.ZodBoolean;
        sameJudgeFamily: z.ZodBoolean;
    }, z.core.$strict>>;
    excluded: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        reason: z.ZodEnum<{
            edited: "edited";
            suspect_limit: "suspect_limit";
            stand_in_gap: "stand_in_gap";
        }>;
    }, z.core.$strict>>>;
    notices: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        code: z.ZodLiteral<"stage_estimate">;
        stage: z.ZodEnum<{
            "first run": "first run";
            "re-asks": "re-asks";
            "second look": "second look";
        }>;
        calls: z.ZodNumber;
        costMicros: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        code: z.ZodEnum<{
            baseline_measuring: "baseline_measuring";
            no_eval_configured: "no_eval_configured";
        }>;
    }, z.core.$strict>], "code">>>;
    privatePass: z.ZodOptional<z.ZodBoolean>;
    privateSet: z.ZodOptional<z.ZodLiteral<true>>;
    basis: z.ZodOptional<z.ZodObject<{
        evalSetHash: z.ZodString;
        judgePin: z.ZodString;
        model: z.ZodString;
        modelVersion: z.ZodString;
        oldRuns: z.ZodLiteral<3>;
    }, z.core.$strict>>;
    /** L4-E56: what the outside-HTTP stand-in did (counts only). */
    standIns: z.ZodOptional<z.ZodObject<{
        recorded: z.ZodNumber;
        generated: z.ZodNumber;
        generatedNoContract: z.ZodNumber;
        newConnections: z.ZodNumber;
        notCompared: z.ZodNumber;
        saturated: z.ZodBoolean;
        telemetry: z.ZodOptional<z.ZodArray<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>>;
        ranAgainst: z.ZodOptional<z.ZodObject<{
            databases: z.ZodArray<z.ZodEnum<{
                Postgres: "Postgres";
                MySQL: "MySQL";
                Redis: "Redis";
                MongoDB: "MongoDB";
            }>>;
            hosts: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
};
export type EvalRoundEvidence = z.infer<z.ZodObject<typeof evidenceShape>>;
export interface EvalEvidenceCaptureInput {
    readonly context: NonNullable<EvalRoundEvidence["context"]>;
    readonly comparison?: Omit<EvalCheckInput, "roundKind">;
    readonly excluded?: EvalCheckResult["excluded"];
    readonly notices?: readonly EvalEvidenceNotice[];
    readonly standIns?: EvalStandInResult;
    readonly privatePass?: boolean;
    readonly privateSet?: boolean;
}
/** Capture actual comparisons only. One total raw-text budget, one total answer budget, and at most
 * 20 answer-bearing questions. The other comparisons retain pass bits so the label remains derivable. */
export declare function captureEvalRoundEvidence(input: EvalEvidenceCaptureInput): EvalRoundEvidence;
export declare const EvalRoundArtifactSchema: z.ZodObject<{
    usage: z.ZodOptional<z.ZodObject<{
        calls: z.ZodNumber;
        costMicros: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    cache: z.ZodOptional<z.ZodEnum<{
        hit: "hit";
        filled: "filled";
        not_filled: "not_filled";
        not_used: "not_used";
    }>>;
    evalConfigured: z.ZodOptional<z.ZodBoolean>;
    feedback: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
        notRun: z.ZodLiteral<true>;
    }, z.core.$strict>, z.ZodObject<{
        pass: z.ZodBoolean;
    }, z.core.$strict>, z.ZodObject<{
        questions: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            change: z.ZodEnum<{
                broke: "broke";
                newly_pass: "newly_pass";
                newly_fail: "newly_fail";
                flaky: "flaky";
                unchanged: "unchanged";
            }>;
            oldAnswers: z.ZodArray<z.ZodString>;
            newAnswers: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>]>>;
    fixRequested: z.ZodOptional<z.ZodBoolean>;
    label: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    context: z.ZodOptional<z.ZodObject<{
        aiChange: z.ZodBoolean;
        discovery: z.ZodEnum<{
            unknown: "unknown";
            configured: "configured";
            not_configured: "not_configured";
        }>;
        previousPasses: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>]>;
    }, z.core.$strict>>;
    questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        category: z.ZodEnum<{
            refusal: "refusal";
            ordinary: "ordinary";
            safety: "safety";
        }>;
        edited: z.ZodBoolean;
        old: z.ZodArray<z.ZodBoolean>;
        first: z.ZodBoolean;
        freshOld: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
        freshNew: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
        moreNew: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
        answers: z.ZodOptional<z.ZodObject<{
            old: z.ZodArray<z.ZodString>;
            first: z.ZodString;
            freshOld: z.ZodOptional<z.ZodArray<z.ZodString>>;
            freshNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
            moreNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    options: z.ZodOptional<z.ZodObject<{
        changedPromptCalls: z.ZodNumber;
        hiddenSetUsed: z.ZodLiteral<false>;
        subsetSupported: z.ZodBoolean;
        sameJudgeFamily: z.ZodBoolean;
    }, z.core.$strict>>;
    excluded: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        reason: z.ZodEnum<{
            edited: "edited";
            suspect_limit: "suspect_limit";
            stand_in_gap: "stand_in_gap";
        }>;
    }, z.core.$strict>>>;
    notices: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        code: z.ZodLiteral<"stage_estimate">;
        stage: z.ZodEnum<{
            "first run": "first run";
            "re-asks": "re-asks";
            "second look": "second look";
        }>;
        calls: z.ZodNumber;
        costMicros: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        code: z.ZodEnum<{
            baseline_measuring: "baseline_measuring";
            no_eval_configured: "no_eval_configured";
        }>;
    }, z.core.$strict>], "code">>>;
    privatePass: z.ZodOptional<z.ZodBoolean>;
    privateSet: z.ZodOptional<z.ZodLiteral<true>>;
    basis: z.ZodOptional<z.ZodObject<{
        evalSetHash: z.ZodString;
        judgePin: z.ZodString;
        model: z.ZodString;
        modelVersion: z.ZodString;
        oldRuns: z.ZodLiteral<3>;
    }, z.core.$strict>>;
    standIns: z.ZodOptional<z.ZodObject<{
        recorded: z.ZodNumber;
        generated: z.ZodNumber;
        generatedNoContract: z.ZodNumber;
        newConnections: z.ZodNumber;
        notCompared: z.ZodNumber;
        saturated: z.ZodBoolean;
        telemetry: z.ZodOptional<z.ZodArray<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>>;
        ranAgainst: z.ZodOptional<z.ZodObject<{
            databases: z.ZodArray<z.ZodEnum<{
                Postgres: "Postgres";
                MySQL: "MySQL";
                Redis: "Redis";
                MongoDB: "MongoDB";
            }>>;
            hosts: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    roundKind: z.ZodEnum<{
        working: "working";
        check_unsealed: "check_unsealed";
        check_sealed: "check_sealed";
    }>;
    evalPass: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    outcome: z.ZodEnum<{
        not_run: "not_run";
        done: "done";
    }>;
    notRunReason: z.ZodOptional<z.ZodEnum<{
        refused: "refused";
        not_connected: "not_connected";
        too_few_questions: "too_few_questions";
        cap: "cap";
        key_refused: "key_refused";
        rate_limit: "rate_limit";
        quota: "quota";
        overloaded: "overloaded";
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
}, z.core.$strict>;
export declare const EvalRoundArtifactReadSchema: z.ZodObject<{
    usage: z.ZodOptional<z.ZodObject<{
        calls: z.ZodNumber;
        costMicros: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    cache: z.ZodOptional<z.ZodEnum<{
        hit: "hit";
        filled: "filled";
        not_filled: "not_filled";
        not_used: "not_used";
    }>>;
    evalConfigured: z.ZodOptional<z.ZodBoolean>;
    feedback: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
        notRun: z.ZodLiteral<true>;
    }, z.core.$strict>, z.ZodObject<{
        pass: z.ZodBoolean;
    }, z.core.$strict>, z.ZodObject<{
        questions: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            change: z.ZodEnum<{
                broke: "broke";
                newly_pass: "newly_pass";
                newly_fail: "newly_fail";
                flaky: "flaky";
                unchanged: "unchanged";
            }>;
            oldAnswers: z.ZodArray<z.ZodString>;
            newAnswers: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>]>>;
    fixRequested: z.ZodOptional<z.ZodBoolean>;
    label: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    context: z.ZodOptional<z.ZodObject<{
        aiChange: z.ZodBoolean;
        discovery: z.ZodEnum<{
            unknown: "unknown";
            configured: "configured";
            not_configured: "not_configured";
        }>;
        previousPasses: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>]>;
    }, z.core.$strict>>;
    questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        category: z.ZodEnum<{
            refusal: "refusal";
            ordinary: "ordinary";
            safety: "safety";
        }>;
        edited: z.ZodBoolean;
        old: z.ZodArray<z.ZodBoolean>;
        first: z.ZodBoolean;
        freshOld: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
        freshNew: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
        moreNew: z.ZodOptional<z.ZodArray<z.ZodBoolean>>;
        answers: z.ZodOptional<z.ZodObject<{
            old: z.ZodArray<z.ZodString>;
            first: z.ZodString;
            freshOld: z.ZodOptional<z.ZodArray<z.ZodString>>;
            freshNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
            moreNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    options: z.ZodOptional<z.ZodObject<{
        changedPromptCalls: z.ZodNumber;
        hiddenSetUsed: z.ZodLiteral<false>;
        subsetSupported: z.ZodBoolean;
        sameJudgeFamily: z.ZodBoolean;
    }, z.core.$strict>>;
    excluded: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        reason: z.ZodEnum<{
            edited: "edited";
            suspect_limit: "suspect_limit";
            stand_in_gap: "stand_in_gap";
        }>;
    }, z.core.$strict>>>;
    notices: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        code: z.ZodLiteral<"stage_estimate">;
        stage: z.ZodEnum<{
            "first run": "first run";
            "re-asks": "re-asks";
            "second look": "second look";
        }>;
        calls: z.ZodNumber;
        costMicros: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        code: z.ZodEnum<{
            baseline_measuring: "baseline_measuring";
            no_eval_configured: "no_eval_configured";
        }>;
    }, z.core.$strict>], "code">>>;
    privatePass: z.ZodOptional<z.ZodBoolean>;
    privateSet: z.ZodOptional<z.ZodLiteral<true>>;
    basis: z.ZodOptional<z.ZodObject<{
        evalSetHash: z.ZodString;
        judgePin: z.ZodString;
        model: z.ZodString;
        modelVersion: z.ZodString;
        oldRuns: z.ZodLiteral<3>;
    }, z.core.$strict>>;
    standIns: z.ZodOptional<z.ZodObject<{
        recorded: z.ZodNumber;
        generated: z.ZodNumber;
        generatedNoContract: z.ZodNumber;
        newConnections: z.ZodNumber;
        notCompared: z.ZodNumber;
        saturated: z.ZodBoolean;
        telemetry: z.ZodOptional<z.ZodArray<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>>;
        ranAgainst: z.ZodOptional<z.ZodObject<{
            databases: z.ZodArray<z.ZodEnum<{
                Postgres: "Postgres";
                MySQL: "MySQL";
                Redis: "Redis";
                MongoDB: "MongoDB";
            }>>;
            hosts: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    roundKind: z.ZodEnum<{
        working: "working";
        check_unsealed: "check_unsealed";
        check_sealed: "check_sealed";
    }>;
    evalPass: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    outcome: z.ZodEnum<{
        not_run: "not_run";
        done: "done";
    }>;
    notRunReason: z.ZodOptional<z.ZodEnum<{
        refused: "refused";
        not_connected: "not_connected";
        too_few_questions: "too_few_questions";
        cap: "cap";
        key_refused: "key_refused";
        rate_limit: "rate_limit";
        quota: "quota";
        overloaded: "overloaded";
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
}, z.core.$strip>;
export type EvalRoundArtifact = z.infer<typeof EvalRoundArtifactSchema>;
export declare function readEvalRoundArtifact(input: unknown): EvalRoundArtifact | undefined;
/** The single downstream verdict function. Unknown/inconsistent evidence is neutral, with fixed words. */
export declare function evalResultFromArtifact(input: unknown): EvalCheckResult;
export {};
