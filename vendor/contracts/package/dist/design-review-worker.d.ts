import { z } from "zod";
/** The artifact the broker reads the design review's result from (beside `plan-critique.md` of the plan check). */
export declare const DESIGN_REVIEW_ARTIFACT = "design-review.json";
/** One reviewer's time (3.2). */
export declare const DESIGN_REVIEW_REVIEWER_TIMEOUT_MS: number;
/** The whole operation's time (3.2). A reviewer still running when it passes ends with what it has, which is nothing: the others count. */
export declare const DESIGN_REVIEW_STAGE_TIMEOUT_MS: number;
/** The most bytes of one answer that are uploaded; an over-long answer keeps its end, where the block is. */
export declare const DESIGN_REVIEW_ANSWER_MAX_BYTES = 65536;
/**
 * DR-KEY-1 (B): the structured reason a model call failed, carried from the worker to the broker beside the words: on a failed operation's result (`modelFailureCode`) and as a reviewer's failure
 * (`model_not_enabled`). `ModelNotEnabled` is Amazon Bedrock refusing the model for this ACCOUNT (the proxy's 403 PermissionDeniedError / AccessDeniedException "<model> is not available for this account"),
 * which the broker learns from (learn-not-enabled.ts) so the next default choice leaves the model out. A refused key or a missing permission is not this code.
 */
export declare const MODEL_NOT_ENABLED_CODE: "ModelNotEnabled";
export declare const MODEL_FAILURE_CODES: readonly ["ModelNotEnabled"];
export type ModelFailureCode = (typeof MODEL_FAILURE_CODES)[number];
/** The code an error object carries (`modelFailureCode`), when it is one of the fixed codes. */
export declare function modelFailureCodeOf(value: unknown): ModelFailureCode | undefined;
/** Why a reviewer (or the merge step) gave no result. Fixed codes; nothing the model or a provider wrote. */
export declare const DESIGN_REVIEW_RUN_FAILURES: readonly ["unreadable", "timeout", "stage_timeout", "cancelled", "model_failed", "budget_exhausted", "model_not_allowed", "model_not_enabled", "packet_changed", "sent_mismatch", "session_failed"];
export type DesignReviewRunFailure = (typeof DESIGN_REVIEW_RUN_FAILURES)[number];
/** What a reviewer session reports for fresh-context verification. The same fields as `WorkerReportSchema` in broker/src/design-review/verify.ts (a test holds them together). */
export declare const DesignReviewerReportSchema: z.ZodObject<{
    sessionId: z.ZodString;
    packetDigest: z.ZodString;
    firstRequestMessages: z.ZodNumber;
    filesRead: z.ZodArray<z.ZodString>;
    tools: z.ZodArray<z.ZodString>;
    modelKeyId: z.ZodOptional<z.ZodString>;
    sentDigest: z.ZodOptional<z.ZodString>;
    harnessSystemChars: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type DesignReviewerReport = z.infer<typeof DesignReviewerReportSchema>;
export declare const DesignReviewerOutcomeSchema: z.ZodObject<{
    role: z.ZodEnum<{
        comprehension: "comprehension";
        critic: "critic";
        codebase: "codebase";
        zoom_out: "zoom_out";
        critic_b: "critic_b";
    }>;
    keySlot: z.ZodString;
    status: z.ZodEnum<{
        answered: "answered";
        no_result: "no_result";
    }>;
    failure: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        timeout: "timeout";
        cancelled: "cancelled";
        unreadable: "unreadable";
        budget_exhausted: "budget_exhausted";
        model_failed: "model_failed";
        stage_timeout: "stage_timeout";
        model_not_allowed: "model_not_allowed";
        model_not_enabled: "model_not_enabled";
        packet_changed: "packet_changed";
        sent_mismatch: "sent_mismatch";
        session_failed: "session_failed";
    }>>>;
    retried: z.ZodBoolean;
    report: z.ZodOptional<z.ZodObject<{
        sessionId: z.ZodString;
        packetDigest: z.ZodString;
        firstRequestMessages: z.ZodNumber;
        filesRead: z.ZodArray<z.ZodString>;
        tools: z.ZodArray<z.ZodString>;
        modelKeyId: z.ZodOptional<z.ZodString>;
        sentDigest: z.ZodOptional<z.ZodString>;
        harnessSystemChars: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    answer: z.ZodOptional<z.ZodString>;
    tokensIn: z.ZodNumber;
    tokensOut: z.ZodNumber;
    costUsd: z.ZodNumber;
    startedAt: z.ZodString;
    endedAt: z.ZodString;
}, z.core.$strict>;
export type DesignReviewerOutcome = z.infer<typeof DesignReviewerOutcomeSchema>;
export declare const DesignReviewMergeOutcomeSchema: z.ZodObject<{
    status: z.ZodEnum<{
        skipped: "skipped";
        answered: "answered";
        no_result: "no_result";
    }>;
    failure: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        timeout: "timeout";
        cancelled: "cancelled";
        unreadable: "unreadable";
        budget_exhausted: "budget_exhausted";
        model_failed: "model_failed";
        stage_timeout: "stage_timeout";
        model_not_allowed: "model_not_allowed";
        model_not_enabled: "model_not_enabled";
        packet_changed: "packet_changed";
        sent_mismatch: "sent_mismatch";
        session_failed: "session_failed";
    }>>>;
    answer: z.ZodOptional<z.ZodString>;
    tokensIn: z.ZodNumber;
    tokensOut: z.ZodNumber;
    costUsd: z.ZodNumber;
}, z.core.$strict>;
export declare const DesignReviewWorkerResultSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    reviewers: z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            comprehension: "comprehension";
            critic: "critic";
            codebase: "codebase";
            zoom_out: "zoom_out";
            critic_b: "critic_b";
        }>;
        keySlot: z.ZodString;
        status: z.ZodEnum<{
            answered: "answered";
            no_result: "no_result";
        }>;
        failure: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            timeout: "timeout";
            cancelled: "cancelled";
            unreadable: "unreadable";
            budget_exhausted: "budget_exhausted";
            model_failed: "model_failed";
            stage_timeout: "stage_timeout";
            model_not_allowed: "model_not_allowed";
            model_not_enabled: "model_not_enabled";
            packet_changed: "packet_changed";
            sent_mismatch: "sent_mismatch";
            session_failed: "session_failed";
        }>>>;
        retried: z.ZodBoolean;
        report: z.ZodOptional<z.ZodObject<{
            sessionId: z.ZodString;
            packetDigest: z.ZodString;
            firstRequestMessages: z.ZodNumber;
            filesRead: z.ZodArray<z.ZodString>;
            tools: z.ZodArray<z.ZodString>;
            modelKeyId: z.ZodOptional<z.ZodString>;
            sentDigest: z.ZodOptional<z.ZodString>;
            harnessSystemChars: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        answer: z.ZodOptional<z.ZodString>;
        tokensIn: z.ZodNumber;
        tokensOut: z.ZodNumber;
        costUsd: z.ZodNumber;
        startedAt: z.ZodString;
        endedAt: z.ZodString;
    }, z.core.$strict>>;
    merge: z.ZodObject<{
        status: z.ZodEnum<{
            skipped: "skipped";
            answered: "answered";
            no_result: "no_result";
        }>;
        failure: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            timeout: "timeout";
            cancelled: "cancelled";
            unreadable: "unreadable";
            budget_exhausted: "budget_exhausted";
            model_failed: "model_failed";
            stage_timeout: "stage_timeout";
            model_not_allowed: "model_not_allowed";
            model_not_enabled: "model_not_enabled";
            packet_changed: "packet_changed";
            sent_mismatch: "sent_mismatch";
            session_failed: "session_failed";
        }>>>;
        answer: z.ZodOptional<z.ZodString>;
        tokensIn: z.ZodNumber;
        tokensOut: z.ZodNumber;
        costUsd: z.ZodNumber;
    }, z.core.$strict>;
    findings: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        severity: z.ZodEnum<{
            blocker: "blocker";
            major: "major";
            nit: "nit";
        }>;
        section: z.ZodEnum<{
            "\u00A71": "§1";
            "\u00A72": "§2";
            "\u00A73": "§3";
            "\u00A74": "§4";
            "\u00A75": "§5";
            "\u00A76": "§6";
            "\u00A77": "§7";
            "\u00A78": "§8";
        }>;
        text: z.ZodString;
        citations: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"design">;
            section: z.ZodEnum<{
                "\u00A71": "§1";
                "\u00A72": "§2";
                "\u00A73": "§3";
                "\u00A74": "§4";
                "\u00A75": "§5";
                "\u00A76": "§6";
                "\u00A77": "§7";
                "\u00A78": "§8";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"code">;
            repo: z.ZodString;
            path: z.ZodString;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
            anchor: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"source">;
            ref: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>]>>;
        origin: z.ZodOptional<z.ZodEnum<{
            rovara: "rovara";
            reviewers: "reviewers";
        }>>;
        scale: z.ZodOptional<z.ZodEnum<{
            must_fix: "must_fix";
            should_fix: "should_fix";
            note: "note";
        }>>;
        fromReviewers: z.ZodArray<z.ZodEnum<{
            comprehension: "comprehension";
            critic: "critic";
            codebase: "codebase";
            zoom_out: "zoom_out";
            critic_b: "critic_b";
        }>>;
        rawIds: z.ZodArray<z.ZodString>;
        rawFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
            rawId: z.ZodString;
            role: z.ZodEnum<{
                comprehension: "comprehension";
                critic: "critic";
                codebase: "codebase";
                zoom_out: "zoom_out";
                critic_b: "critic_b";
            }>;
            severity: z.ZodEnum<{
                blocker: "blocker";
                major: "major";
                nit: "nit";
            }>;
            text: z.ZodString;
        }, z.core.$strict>>>;
        fingerprint: z.ZodString;
    }, z.core.$strict>>;
    mergeSource: z.ZodEnum<{
        code: "code";
        model: "model";
    }>;
    mergeFallback: z.ZodOptional<z.ZodString>;
    omitted: z.ZodNumber;
    droppedCitations: z.ZodArray<z.ZodObject<{
        rawId: z.ZodString;
        role: z.ZodEnum<{
            comprehension: "comprehension";
            critic: "critic";
            codebase: "codebase";
            zoom_out: "zoom_out";
            critic_b: "critic_b";
        }>;
        reason: z.ZodEnum<{
            over_limit: "over_limit";
            source_not_in_packet: "source_not_in_packet";
            source_digest_mismatch: "source_digest_mismatch";
            code_not_allowed: "code_not_allowed";
        }>;
        citation: z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"design">;
            section: z.ZodEnum<{
                "\u00A71": "§1";
                "\u00A72": "§2";
                "\u00A73": "§3";
                "\u00A74": "§4";
                "\u00A75": "§5";
                "\u00A76": "§6";
                "\u00A77": "§7";
                "\u00A78": "§8";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"code">;
            repo: z.ZodString;
            path: z.ZodString;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
            anchor: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"source">;
            ref: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>]>;
    }, z.core.$strict>>;
    droppedFindings: z.ZodArray<z.ZodObject<{
        rawId: z.ZodString;
        role: z.ZodEnum<{
            comprehension: "comprehension";
            critic: "critic";
            codebase: "codebase";
            zoom_out: "zoom_out";
            critic_b: "critic_b";
        }>;
        severity: z.ZodEnum<{
            blocker: "blocker";
            major: "major";
            nit: "nit";
        }>;
        section: z.ZodEnum<{
            "\u00A71": "§1";
            "\u00A72": "§2";
            "\u00A73": "§3";
            "\u00A74": "§4";
            "\u00A75": "§5";
            "\u00A76": "§6";
            "\u00A77": "§7";
            "\u00A78": "§8";
        }>;
        reason: z.ZodLiteral<"no_valid_citation">;
    }, z.core.$strict>>;
    stageTimedOut: z.ZodBoolean;
}, z.core.$strict>;
export type DesignReviewWorkerResult = z.infer<typeof DesignReviewWorkerResultSchema>;
