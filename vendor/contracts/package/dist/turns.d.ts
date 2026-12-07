import { z } from "zod";
export declare const TURN_TEXT_LIMIT = 40000;
export declare const TURN_ARGUMENT_LIMIT = 2048;
export declare const TURN_CALL_LIMIT = 50;
export declare const TURN_RETENTION_DAYS = 30;
export declare const TURN_EXPORT_PAGE = 100;
export declare const TURN_EXPORT_PARTITION = "TURNS";
/** At most this many distinct recording-failure categories per turn. */
export declare const TURN_RECORDING_ERROR_LIMIT = 8;
export declare const TurnValidationSchema: z.ZodEnum<{
    ok: "ok";
    policy_denied: "policy_denied";
    schema_error: "schema_error";
    unknown_tool: "unknown_tool";
}>;
export declare const TurnOutcomeSchema: z.ZodEnum<{
    SUCCEEDED: "SUCCEEDED";
    FAILED: "FAILED";
    UNKNOWN: "UNKNOWN";
    IN_PROGRESS: "IN_PROGRESS";
}>;
/** Longest gate reason a turn record keeps (spec 014 FR-021). */
export declare const TURN_GATE_REASON_LIMIT = 200;
/**
 * The action gate's decision on one call (spec 014 FR-021): the outcome, what decided it, why it
 * asks, the 1-based administrator rule as text, and a short reason that carries no argument value.
 * Optional on a call, so records written before the gate still parse.
 */
export declare const TurnGateSchema: z.ZodObject<{
    outcome: z.ZodEnum<{
        allow: "allow";
        ask: "ask";
        deny: "deny";
    }>;
    source: z.ZodEnum<{
        default: "default";
        rule: "rule";
        classifier: "classifier";
        yes_to_all: "yes_to_all";
        confirmation: "confirmation";
        classifier_unavailable: "classifier_unavailable";
        gate_error: "gate_error";
    }>;
    kind: z.ZodOptional<z.ZodEnum<{
        read: "read";
        admin: "admin";
        deny: "deny";
        create: "create";
        destructive: "destructive";
        hint: "hint";
        allowed: "allowed";
        bulk: "bulk";
        classifier: "classifier";
    }>>;
    rule: z.ZodOptional<z.ZodString>;
    reason: z.ZodString;
}, z.core.$strict>;
export declare const TurnCallSchema: z.ZodObject<{
    name: z.ZodString;
    connector: z.ZodOptional<z.ZodString>;
    arguments: z.ZodString;
    argumentsFingerprint: z.ZodString;
    validation: z.ZodEnum<{
        ok: "ok";
        policy_denied: "policy_denied";
        schema_error: "schema_error";
        unknown_tool: "unknown_tool";
    }>;
    outcome: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        IN_PROGRESS: "IN_PROGRESS";
    }>;
    reason: z.ZodOptional<z.ZodString>;
    durationMs: z.ZodNumber;
    requestId: z.ZodOptional<z.ZodString>;
    operationId: z.ZodOptional<z.ZodString>;
    gate: z.ZodOptional<z.ZodObject<{
        outcome: z.ZodEnum<{
            allow: "allow";
            ask: "ask";
            deny: "deny";
        }>;
        source: z.ZodEnum<{
            default: "default";
            rule: "rule";
            classifier: "classifier";
            yes_to_all: "yes_to_all";
            confirmation: "confirmation";
            classifier_unavailable: "classifier_unavailable";
            gate_error: "gate_error";
        }>;
        kind: z.ZodOptional<z.ZodEnum<{
            read: "read";
            admin: "admin";
            deny: "deny";
            create: "create";
            destructive: "destructive";
            hint: "hint";
            allowed: "allowed";
            bulk: "bulk";
            classifier: "classifier";
        }>>;
        rule: z.ZodOptional<z.ZodString>;
        reason: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** What the orchestrator saw during one turn; the Slack service adds identity and text. */
export declare const TurnObservationSchema: z.ZodObject<{
    model: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    manifestHash: z.ZodOptional<z.ZodString>;
    offeredTools: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        descriptionHash: z.ZodString;
    }, z.core.$strict>>;
    calls: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        connector: z.ZodOptional<z.ZodString>;
        arguments: z.ZodString;
        argumentsFingerprint: z.ZodString;
        validation: z.ZodEnum<{
            ok: "ok";
            policy_denied: "policy_denied";
            schema_error: "schema_error";
            unknown_tool: "unknown_tool";
        }>;
        outcome: z.ZodEnum<{
            SUCCEEDED: "SUCCEEDED";
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            IN_PROGRESS: "IN_PROGRESS";
        }>;
        reason: z.ZodOptional<z.ZodString>;
        durationMs: z.ZodNumber;
        requestId: z.ZodOptional<z.ZodString>;
        operationId: z.ZodOptional<z.ZodString>;
        gate: z.ZodOptional<z.ZodObject<{
            outcome: z.ZodEnum<{
                allow: "allow";
                ask: "ask";
                deny: "deny";
            }>;
            source: z.ZodEnum<{
                default: "default";
                rule: "rule";
                classifier: "classifier";
                yes_to_all: "yes_to_all";
                confirmation: "confirmation";
                classifier_unavailable: "classifier_unavailable";
                gate_error: "gate_error";
            }>;
            kind: z.ZodOptional<z.ZodEnum<{
                read: "read";
                admin: "admin";
                deny: "deny";
                create: "create";
                destructive: "destructive";
                hint: "hint";
                allowed: "allowed";
                bulk: "bulk";
                classifier: "classifier";
            }>>;
            rule: z.ZodOptional<z.ZodString>;
            reason: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    callsTruncated: z.ZodOptional<z.ZodBoolean>;
    stopReason: z.ZodOptional<z.ZodString>;
    emptyResponse: z.ZodBoolean;
    usage: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        usageMissingCalls: z.ZodOptional<z.ZodNumber>;
        refusedBeforeStreamCalls: z.ZodOptional<z.ZodNumber>;
        chargeReceipts: z.ZodOptional<z.ZodArray<z.ZodCustom<import("./charge-receipt.js").ChargeReceiptV1, import("./charge-receipt.js").ChargeReceiptV1>>>;
        calls: z.ZodOptional<z.ZodArray<z.ZodObject<{
            callId: z.ZodString;
            stage: z.ZodString;
            granularity: z.ZodEnum<{
                session: "session";
                call: "call";
            }>;
            model: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            source: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodObject<{
                    kind: z.ZodEnum<{
                        rovara_ai: "rovara_ai";
                        company_key: "company_key";
                    }>;
                    id: z.ZodString;
                    name: z.ZodString;
                    provider: z.ZodString;
                    connectionRevision: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            usage: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodObject<{
                    input: z.ZodNumber;
                    output: z.ZodNumber;
                    cacheRead: z.ZodNumber;
                    cacheWrite5m: z.ZodNumber;
                    cacheWrite1h: z.ZodNumber;
                    cacheWriteUnknown: z.ZodNumber;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            price: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodObject<{
                    authority: z.ZodEnum<{
                        gateway: "gateway";
                        local_provider: "local_provider";
                    }>;
                    version: z.ZodString;
                    hash: z.ZodString;
                    fetchedAt: z.ZodISODateTime;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            settledMicros: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodNumber;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            status: z.ZodEnum<{
                final: "final";
                estimated: "estimated";
                awaiting_usage: "awaiting_usage";
            }>;
        }, z.core.$strict>>>;
        outcome: z.ZodEnum<{
            SUCCEEDED: "SUCCEEDED";
            FAILED: "FAILED";
            CANCELLED: "CANCELLED";
        }>;
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
        cacheRetention: z.ZodEnum<{
            short: "short";
            long: "long";
        }>;
        tokens: z.ZodObject<{
            input: z.ZodNumber;
            output: z.ZodNumber;
            cacheRead: z.ZodNumber;
            cacheWrite: z.ZodNumber;
            total: z.ZodNumber;
        }, z.core.$strict>;
        cacheReadRatio: z.ZodNumber;
        costUsd: z.ZodNullable<z.ZodNumber>;
        costSource: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            estimated: "estimated";
            billed: "billed";
            "list-price": "list-price";
        }>>;
    }, z.core.$strict>>;
    usageError: z.ZodOptional<z.ZodString>;
    recordingErrors: z.ZodOptional<z.ZodArray<z.ZodString>>;
    workerOperations: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
/**
 * How a turn ended. `confirmation_refused` (spec 014 FR-021): the message answered a confirmation
 * that could not be used (another member's, no longer pending, expired, or claimed by another
 * event), so nothing ran. `confirmation_cancelled`: the requester cancelled a pending confirmation.
 * `yes_to_all_granted`: a "yes to all" with no pending confirmation only granted it. `swebench_run`
 * and `eval_batch` (specs 043, 052; the commands were removed in #1539) stay so older turn records
 * still read. Like the workspace dispositions, none of these ran the orchestrator or counts in turn metrics.
 */
export declare const TurnDispositionSchema: z.ZodEnum<{
    failed: "failed";
    answered: "answered";
    workspace_limit: "workspace_limit";
    abandoned: "abandoned";
    workspace_close: "workspace_close";
    workspace_closed: "workspace_closed";
    workspace_unavailable: "workspace_unavailable";
    confirmation_refused: "confirmation_refused";
    confirmation_cancelled: "confirmation_cancelled";
    yes_to_all_granted: "yes_to_all_granted";
    model_list: "model_list";
    model_switch: "model_switch";
    swebench_run: "swebench_run";
    eval_batch: "eval_batch";
}>;
export declare const TurnRecordSchema: z.ZodObject<{
    model: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    manifestHash: z.ZodOptional<z.ZodString>;
    offeredTools: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        descriptionHash: z.ZodString;
    }, z.core.$strict>>;
    calls: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        connector: z.ZodOptional<z.ZodString>;
        arguments: z.ZodString;
        argumentsFingerprint: z.ZodString;
        validation: z.ZodEnum<{
            ok: "ok";
            policy_denied: "policy_denied";
            schema_error: "schema_error";
            unknown_tool: "unknown_tool";
        }>;
        outcome: z.ZodEnum<{
            SUCCEEDED: "SUCCEEDED";
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            IN_PROGRESS: "IN_PROGRESS";
        }>;
        reason: z.ZodOptional<z.ZodString>;
        durationMs: z.ZodNumber;
        requestId: z.ZodOptional<z.ZodString>;
        operationId: z.ZodOptional<z.ZodString>;
        gate: z.ZodOptional<z.ZodObject<{
            outcome: z.ZodEnum<{
                allow: "allow";
                ask: "ask";
                deny: "deny";
            }>;
            source: z.ZodEnum<{
                default: "default";
                rule: "rule";
                classifier: "classifier";
                yes_to_all: "yes_to_all";
                confirmation: "confirmation";
                classifier_unavailable: "classifier_unavailable";
                gate_error: "gate_error";
            }>;
            kind: z.ZodOptional<z.ZodEnum<{
                read: "read";
                admin: "admin";
                deny: "deny";
                create: "create";
                destructive: "destructive";
                hint: "hint";
                allowed: "allowed";
                bulk: "bulk";
                classifier: "classifier";
            }>>;
            rule: z.ZodOptional<z.ZodString>;
            reason: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    callsTruncated: z.ZodOptional<z.ZodBoolean>;
    stopReason: z.ZodOptional<z.ZodString>;
    emptyResponse: z.ZodBoolean;
    usage: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        usageMissingCalls: z.ZodOptional<z.ZodNumber>;
        refusedBeforeStreamCalls: z.ZodOptional<z.ZodNumber>;
        chargeReceipts: z.ZodOptional<z.ZodArray<z.ZodCustom<import("./charge-receipt.js").ChargeReceiptV1, import("./charge-receipt.js").ChargeReceiptV1>>>;
        calls: z.ZodOptional<z.ZodArray<z.ZodObject<{
            callId: z.ZodString;
            stage: z.ZodString;
            granularity: z.ZodEnum<{
                session: "session";
                call: "call";
            }>;
            model: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            source: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodObject<{
                    kind: z.ZodEnum<{
                        rovara_ai: "rovara_ai";
                        company_key: "company_key";
                    }>;
                    id: z.ZodString;
                    name: z.ZodString;
                    provider: z.ZodString;
                    connectionRevision: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            usage: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodObject<{
                    input: z.ZodNumber;
                    output: z.ZodNumber;
                    cacheRead: z.ZodNumber;
                    cacheWrite5m: z.ZodNumber;
                    cacheWrite1h: z.ZodNumber;
                    cacheWriteUnknown: z.ZodNumber;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            price: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodObject<{
                    authority: z.ZodEnum<{
                        gateway: "gateway";
                        local_provider: "local_provider";
                    }>;
                    version: z.ZodString;
                    hash: z.ZodString;
                    fetchedAt: z.ZodISODateTime;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            settledMicros: z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"available">;
                value: z.ZodNumber;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"unavailable">;
                reason: z.ZodEnum<{
                    unreadable: "unreadable";
                    not_applicable: "not_applicable";
                    restricted: "restricted";
                    not_measured: "not_measured";
                    missing_price: "missing_price";
                    legacy_data: "legacy_data";
                }>;
            }, z.core.$strict>], "state">;
            status: z.ZodEnum<{
                final: "final";
                estimated: "estimated";
                awaiting_usage: "awaiting_usage";
            }>;
        }, z.core.$strict>>>;
        outcome: z.ZodEnum<{
            SUCCEEDED: "SUCCEEDED";
            FAILED: "FAILED";
            CANCELLED: "CANCELLED";
        }>;
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
        cacheRetention: z.ZodEnum<{
            short: "short";
            long: "long";
        }>;
        tokens: z.ZodObject<{
            input: z.ZodNumber;
            output: z.ZodNumber;
            cacheRead: z.ZodNumber;
            cacheWrite: z.ZodNumber;
            total: z.ZodNumber;
        }, z.core.$strict>;
        cacheReadRatio: z.ZodNumber;
        costUsd: z.ZodNullable<z.ZodNumber>;
        costSource: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            estimated: "estimated";
            billed: "billed";
            "list-price": "list-price";
        }>>;
    }, z.core.$strict>>;
    usageError: z.ZodOptional<z.ZodString>;
    recordingErrors: z.ZodOptional<z.ZodArray<z.ZodString>>;
    workerOperations: z.ZodArray<z.ZodString>;
    eventId: z.ZodString;
    origin: z.ZodOptional<z.ZodLiteral<"slack">>;
    subject: z.ZodString;
    receivedAt: z.ZodString;
    requestedBy: z.ZodObject<{
        teamId: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>;
    project: z.ZodOptional<z.ZodString>;
    settingsRevision: z.ZodOptional<z.ZodNumber>;
    workspaceId: z.ZodOptional<z.ZodString>;
    conversationId: z.ZodOptional<z.ZodString>;
    taskId: z.ZodOptional<z.ZodString>;
    requesterName: z.ZodOptional<z.ZodString>;
    disposition: z.ZodEnum<{
        failed: "failed";
        answered: "answered";
        workspace_limit: "workspace_limit";
        abandoned: "abandoned";
        workspace_close: "workspace_close";
        workspace_closed: "workspace_closed";
        workspace_unavailable: "workspace_unavailable";
        confirmation_refused: "confirmation_refused";
        confirmation_cancelled: "confirmation_cancelled";
        yes_to_all_granted: "yes_to_all_granted";
        model_list: "model_list";
        model_switch: "model_switch";
        swebench_run: "swebench_run";
        eval_batch: "eval_batch";
    }>;
    startedAt: z.ZodString;
    finishedAt: z.ZodString;
    durationMs: z.ZodNumber;
    requestText: z.ZodString;
    responseText: z.ZodString;
    textTruncated: z.ZodOptional<z.ZodBoolean>;
    argumentsOmitted: z.ZodOptional<z.ZodBoolean>;
    error: z.ZodOptional<z.ZodObject<{
        name: z.ZodString;
        code: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TurnValidation = z.infer<typeof TurnValidationSchema>;
export type TurnOutcome = z.infer<typeof TurnOutcomeSchema>;
export type TurnGate = z.infer<typeof TurnGateSchema>;
export type TurnCall = z.infer<typeof TurnCallSchema>;
export type TurnObservation = z.infer<typeof TurnObservationSchema>;
export type TurnDisposition = z.infer<typeof TurnDispositionSchema>;
export type TurnRecord = z.infer<typeof TurnRecordSchema>;
export declare const EMPTY_TURN_OBSERVATION: TurnObservation;
export declare function capText(text: string, limit?: number): {
    text: string;
    truncated: boolean;
};
/** How much raw text redactAndCap looks at, as a multiple of the limit. Redaction can shrink
 * text (a long secret becomes a short marker), so it reads more than the limit, but never an
 * unbounded amount. */
export declare const REDACTION_CEILING_FACTOR = 4;
/** Redacts before capping, so a secret that would straddle the cut cannot leak a truncated
 * fragment: capping first and redacting afterward can leave a partial credential in the output.
 * Raw input past REDACTION_CEILING_FACTOR times the limit is dropped before redacting, and so is
 * the partial token at that cut (back to the last character outside the token alphabet), because
 * a secret cut short may no longer match its pattern. Text made only of token characters up to the
 * ceiling is dropped whole. */
export declare function redactAndCap(text: string, limit?: number): {
    text: string;
    truncated: boolean;
};
export declare const UNRECORDABLE_ARGUMENTS = "[unrecordable arguments]";
/** Tool arguments for a turn record: the parsed object is redacted by key and value with
 * redactSecrets, then serialized and capped. Callers must use this rather than text-redacting
 * a JSON string, which cannot see keys and escapes reliably. A value that cannot be redacted or
 * serialized (circular, too deeply nested, BigInt) gives UNRECORDABLE_ARGUMENTS instead of
 * throwing, so the turn record is still written. */
export declare function redactArguments(value: unknown, limit?: number): string;
export declare function turnRecordKeys(record: Pick<TurnRecord, "subject" | "receivedAt" | "eventId">): {
    readonly pk: string;
    readonly sk: `TURN#${string}`;
    readonly exportPk: "TURNS";
    readonly exportSk: string;
    readonly expiresAt: number;
};
/** Spec 025 FR-037: one developer action from an AI tool, keyed by task, in the same table and export. */
export declare const AiToolTurnRecordSchema: z.ZodObject<{
    origin: z.ZodLiteral<"ai_tool">;
    taskId: z.ZodString;
    turnId: z.ZodString;
    action: z.ZodEnum<{
        continue: "continue";
        pull_request: "pull_request";
        start: "start";
        close: "close";
        cancel: "cancel";
        share: "share";
    }>;
    phase: z.ZodEnum<{
        refused: "refused";
        completed: "completed";
        accepted: "accepted";
    }>;
    developer: z.ZodObject<{
        developerId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
        provider: z.ZodEnum<{
            slack: "slack";
            system: "system";
            github: "github";
            saml: "saml";
            cloud: "cloud";
            oidc: "oidc";
        }>;
        displayName: z.ZodString;
        slackUserId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    client: z.ZodString;
    admin: z.ZodOptional<z.ZodObject<{
        issuer: z.ZodString;
        subject: z.ZodString;
        displayName: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    receivedAt: z.ZodString;
    project: z.ZodOptional<z.ZodString>;
    settingsRevision: z.ZodOptional<z.ZodNumber>;
    workspaceId: z.ZodOptional<z.ZodString>;
    operationId: z.ZodOptional<z.ZodString>;
    outcome: z.ZodEnum<{
        refused: "refused";
        failed: "failed";
        cancelled: "cancelled";
        accepted: "accepted";
        interrupted: "interrupted";
        succeeded: "succeeded";
    }>;
    startedAt: z.ZodString;
    finishedAt: z.ZodString;
    durationMs: z.ZodNumber;
    requestText: z.ZodString;
    responseText: z.ZodString;
    textTruncated: z.ZodOptional<z.ZodBoolean>;
    error: z.ZodOptional<z.ZodObject<{
        code: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AiToolTurnRecord = z.infer<typeof AiToolTurnRecordSchema>;
export type ExportedTurnRecord = TurnRecord | AiToolTurnRecord;
/**
 * Narrows a page of ExportedTurnRecord to the Slack shape: true unless origin is "ai_tool".
 * A caller that only reads Slack turns (eventId, disposition, calls, and so on) filters with
 * this first, rather than asserting the type or disabling the lint rule that would otherwise
 * catch a Slack-only field read off an AI-tool record.
 */
export declare function isSlackTurnRecord(turn: ExportedTurnRecord): turn is TurnRecord;
export declare function aiToolTurnRecordKeys(record: Pick<AiToolTurnRecord, "taskId" | "receivedAt" | "turnId">): {
    readonly pk: string;
    readonly sk: `TURN#${string}`;
    readonly exportPk: "TURNS";
    readonly exportSk: string;
    readonly expiresAt: number;
};
