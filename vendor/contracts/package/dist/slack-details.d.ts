import { z } from "zod";
/** The Details button's action ID (spec 014 FR-024), routed by the signed interactivity endpoint. */
export declare const DETAILS_ACTION = "agentx_details";
export declare const DETAILS_BLOCK_ID = "agentx_details";
/** Which turn a Details button names. The thread is never part of it: it comes from the clicked message. */
export interface DetailsReference {
    receivedAt: string;
    eventId: string;
}
/** The button's value: the record's sort key without `TURN#`, or undefined when the reference cannot be carried. */
export declare function detailsButtonValue(reference: DetailsReference): string | undefined;
/**
 * Reads a button value back, refusing anything but exactly one turn reference. `receivedAt` must be
 * the form toISOString writes, which is how the ingress stamps it; an impossible date such as
 * February 31 does not survive that round trip.
 */
export declare function parseDetailsButtonValue(value: string): DetailsReference | undefined;
/** The record's primary key: the clicked message's thread plus the button's reference. */
export declare function turnDetailsKey(subject: string, reference: DetailsReference): {
    pk: string;
    sk: string;
};
/** When the record's TTL falls due, in epoch milliseconds: receivedAt plus TURN_RETENTION_DAYS. */
export declare function detailsExpireAt(reference: DetailsReference): number;
/** Splits text into section-sized parts, at a line break or space when one is near, never inside a surrogate pair. */
export declare function splitSectionText(text: string, limit?: number): string[];
/**
 * A reply chunk with a Details button under it. Slack shows blocks instead of `text` (which stays
 * the notification fallback), so the chunk is carried in sections.
 */
export declare function detailsReplyBlocks(text: string, value: string): unknown[];
/**
 * The turn record attributes the Details view may read: what it shows or checks, never the request
 * or response text, the workspace or the worker operations. The ingress Lambda's IAM grant allows
 * exactly these plus the table and index keys (TURN_DETAILS_READ_ATTRIBUTES in
 * infra/lib/control-plane.ts; a contract test compares the two).
 */
export declare const TURN_DETAILS_ATTRIBUTES: readonly ["eventId", "subject", "receivedAt", "requestedBy", "disposition", "durationMs", "model", "offeredTools", "calls", "callsTruncated", "emptyResponse", "usage", "usageError", "recordingErrors", "argumentsOmitted", "error", "expiresAt"];
/** A gate decision as the Details view shows it (spec 014 FR-021; TurnGateSchema in turns.ts). Lenient on purpose. */
export declare const DetailsGateSchema: z.ZodObject<{
    outcome: z.ZodString;
    source: z.ZodString;
    kind: z.ZodOptional<z.ZodString>;
    rule: z.ZodOptional<z.ZodString>;
    reason: z.ZodString;
}, z.core.$strip>;
/** A recorded call; `gate` is read as data so a record with any gate shape still opens. */
export declare const TurnDetailsCallSchema: z.ZodObject<{
    gate: z.ZodOptional<z.ZodUnknown>;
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
}, z.core.$strip>;
/** The part of a turn record the Details view reads, validated with the record's own field schemas. */
export declare const TurnDetailsSchema: z.ZodObject<{
    eventId: z.ZodString;
    subject: z.ZodString;
    receivedAt: z.ZodString;
    requestedBy: z.ZodObject<{
        teamId: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>;
    disposition: z.ZodEnum<{
        failed: "failed";
        workspace_limit: "workspace_limit";
        answered: "answered";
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
    durationMs: z.ZodNumber;
    model: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    offeredTools: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        descriptionHash: z.ZodString;
    }, z.core.$strict>>;
    calls: z.ZodArray<z.ZodObject<{
        gate: z.ZodOptional<z.ZodUnknown>;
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
    }, z.core.$strip>>;
    callsTruncated: z.ZodOptional<z.ZodBoolean>;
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
    argumentsOmitted: z.ZodOptional<z.ZodBoolean>;
    error: z.ZodOptional<z.ZodObject<{
        name: z.ZodString;
        code: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strip>;
export type DetailsGate = z.infer<typeof DetailsGateSchema>;
export type TurnDetailsCall = z.infer<typeof TurnDetailsCallSchema>;
export type TurnDetails = z.infer<typeof TurnDetailsSchema>;
/**
 * Parses a stored item for the Details view. When it cannot, it names top-level field names only:
 * issue messages and nested paths can quote stored values.
 */
export declare function turnDetailsFromItem(item: Record<string, unknown>): {
    ok: true;
    details: TurnDetails;
} | {
    ok: false;
    fields: string[];
};
