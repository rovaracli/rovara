import { z } from "zod";
import { type EvalBlockedReach } from "./eval-run-diagnostic.js";
/** A yes older than this is not run (a person asked a day ago; the eval, the approval or the people may all have changed since). */
export declare const EVAL_HEALTH_MAX_AGE_MS: number;
/**
 * A claimed run that has not reported in this long is over: it reads "Not run: it did not report back", and a new yes is allowed. A late result after this is not taken. It is SHORTER than the baseline's measuring
 * mark (60 minutes, `createDocumentBaseScoreCache`), so a task that arrives while a health run is live always reads "measuring" and never starts a second paid measurement of the same baseline.
 */
export declare const EVAL_HEALTH_RUN_MAX_MS: number;
/** The worker feature (listed on /ping) that takes the prepare payload's `evalHealth`. A worker without it is never sent the job. */
export declare const PREPARE_EVAL_HEALTH_FEATURE: "prepare.evalHealth.v1";
/** The callback actions of the health run's operation, and only its. */
export declare const EVAL_HEALTH_PLAN_PATH: "eval-health-plan";
export declare const EVAL_HEALTH_RESULT_PATH: "eval-health-result";
/** The result body's own bound: a measures file's bound plus its framing. */
export declare const EVAL_HEALTH_RESULT_MAX_BYTES: number;
/** The prepare payload's `evalHealth`: the request the run is for and the claim the broker made for it. Both are the broker's; neither is a credential on its own (the operation's signed capability is the other half). */
export declare const PrepareEvalHealthSchema: z.ZodObject<{
    requestId: z.ZodString;
    claimId: z.ZodString;
}, z.core.$strict>;
export type PrepareEvalHealth = z.infer<typeof PrepareEvalHealthSchema>;
/**
 * Why a health run did not measure: the worker's own refusals (`EvalHealthRefusal`, and "questions_changed" and "stopped") and the broker's own, each with fixed words (`evalHealthNotRunWords`). The broker
 * refuses before a worker is asked: "expired", "requester_not_allowed", "approval_changed", "main_unreadable", "already_measuring", "could_not_start" and "no_report" (a claim that never reported).
 */
export declare const EVAL_HEALTH_NOT_RUN_REASONS: readonly ["not_connected", "invalid_questions", "over_cap", "invalid_identity", "not_confirmed", "provider_not_connected", "monthly_cap", "provider_incomplete", "invalid_results", "incomplete_questions", "unavailable", "questions_changed", "stopped", "blocked_connection", "expired", "requester_not_allowed", "approval_changed", "main_unreadable", "already_measuring", "could_not_start", "no_report"];
export type EvalHealthNotRunReason = (typeof EVAL_HEALTH_NOT_RUN_REASONS)[number];
export declare const EvalHealthNotRunReasonSchema: z.ZodEnum<{
    expired: "expired";
    unavailable: "unavailable";
    not_connected: "not_connected";
    blocked_connection: "blocked_connection";
    provider_not_connected: "provider_not_connected";
    stopped: "stopped";
    questions_changed: "questions_changed";
    no_report: "no_report";
    over_cap: "over_cap";
    invalid_questions: "invalid_questions";
    invalid_identity: "invalid_identity";
    not_confirmed: "not_confirmed";
    monthly_cap: "monthly_cap";
    provider_incomplete: "provider_incomplete";
    invalid_results: "invalid_results";
    incomplete_questions: "incomplete_questions";
    requester_not_allowed: "requester_not_allowed";
    approval_changed: "approval_changed";
    main_unreadable: "main_unreadable";
    already_measuring: "already_measuring";
    could_not_start: "could_not_start";
}>;
/** The reasons a WORKER may report (the rest are the broker's own: a worker cannot say a request expired or a claim never reported). */
export declare const EVAL_HEALTH_WORKER_REASONS: readonly ["not_connected", "invalid_questions", "over_cap", "invalid_identity", "not_confirmed", "provider_not_connected", "monthly_cap", "provider_incomplete", "invalid_results", "incomplete_questions", "unavailable", "questions_changed", "stopped", "blocked_connection"];
/** What the worker posts. `measured` carries the baseline the three runs made, exactly as the cache would hold it; the broker checks it against its own plan before it keeps anything. */
export declare const EvalHealthResultBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    claimId: z.ZodString;
    result: z.ZodDiscriminatedUnion<[z.ZodObject<{
        status: z.ZodLiteral<"measured">;
        record: z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            standInSetVersion: z.ZodOptional<z.ZodString>;
            measures: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                unit: z.ZodString;
                direction: z.ZodEnum<{
                    up_good: "up_good";
                    down_good: "down_good";
                }>;
                value: z.ZodNumber;
                spread: z.ZodOptional<z.ZodNumber>;
                count: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                samples: z.ZodArray<z.ZodObject<{
                    pass: z.ZodBoolean;
                    answer: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>>>;
            caseCount: z.ZodNumber;
            recordedOn: z.ZodString;
            roundKind: z.ZodEnum<{
                check_unsealed: "check_unsealed";
                check_sealed: "check_sealed";
            }>;
            runnerSchemaVersion: z.ZodNumber;
        }, z.core.$strict>;
        standInSetVersion: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        status: z.ZodLiteral<"not_run">;
        reason: z.ZodEnum<{
            unavailable: "unavailable";
            not_connected: "not_connected";
            blocked_connection: "blocked_connection";
            provider_not_connected: "provider_not_connected";
            stopped: "stopped";
            questions_changed: "questions_changed";
            over_cap: "over_cap";
            invalid_questions: "invalid_questions";
            invalid_identity: "invalid_identity";
            not_confirmed: "not_confirmed";
            monthly_cap: "monthly_cap";
            provider_incomplete: "provider_incomplete";
            invalid_results: "invalid_results";
            incomplete_questions: "incomplete_questions";
        }>;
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
    }, z.core.$strict>], "status">;
}, z.core.$strict>;
export type EvalHealthResultBody = z.infer<typeof EvalHealthResultBodySchema>;
/** The fixed words for a reason. Never echoes a cause, a path or a provider word. */
export declare const evalHealthNotRunWords: (reason: EvalHealthNotRunReason, blocked?: EvalBlockedReach) => string;
/** Said beside a measured result whose baseline could not be kept (the numbers are still shown). */
export declare const EVAL_HEALTH_NOT_SAVED_WORDS: "Measured, but the result could not be saved as your baseline.";
