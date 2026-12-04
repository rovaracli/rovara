import { type ChargeReceiptV1 } from "./charge-receipt.js";
import { type RunUsageCallV1 } from "./run-usage.js";
import { z } from "zod";
import { type ThinkingLevel } from "./models-node.js";
export type PiCacheRetention = "short" | "long";
export type TaskUsageOutcome = "SUCCEEDED" | "FAILED" | "CANCELLED";
export interface TaskUsageTelemetry {
    /** Optional evidence envelope. Worker-carried receipts are not authenticated or ingested by the engine. */
    chargeReceipts?: ChargeReceiptV1[];
    /** Assistant calls that ended without token usage or provider cost; absent on older workers. */
    usageMissingCalls?: number;
    /** #1395: on a zero report, the calls the provider refused before any stream (nothing spent); absent otherwise and on older workers. */
    refusedBeforeStreamCalls?: number;
    /** Optional unit history. Old workers omit it; readers accept it before new workers emit it. */
    calls?: RunUsageCallV1[];
    schemaVersion: 1;
    outcome: TaskUsageOutcome;
    provider: string;
    modelId: string;
    thinkingLevel?: ThinkingLevel;
    cacheRetention: PiCacheRetention;
    tokens: {
        input: number;
        output: number;
        cacheRead: number;
        cacheWrite: number;
        total: number;
    };
    cacheReadRatio: number;
    costUsd: number | null;
    /** Set for keyed providers: OpenRouter's total is its billed amount when the response carried it ("billed") and an estimate otherwise; direct providers' are Pi's list prices. */
    costSource?: "estimated" | "billed" | "list-price" | "unknown";
}
/** The part of Pi's SessionStats usage telemetry reads; SessionStats is assignable to it. */
export interface UsageStats {
    calls?: RunUsageCallV1[];
    tokens: {
        input: number;
        output: number;
        cacheRead: number;
        cacheWrite: number;
        total: number;
    };
    cost: number;
    /** True when every priced usage carried the provider's own billed total (Pi's `cost.totalFromProvider`); absent when unknown. */
    costFromProvider?: boolean;
}
export declare const TaskUsageTelemetrySchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    usageMissingCalls: z.ZodOptional<z.ZodNumber>;
    refusedBeforeStreamCalls: z.ZodOptional<z.ZodNumber>;
    chargeReceipts: z.ZodOptional<z.ZodArray<z.ZodCustom<ChargeReceiptV1, ChargeReceiptV1>>>;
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
}, z.core.$strict>;
export declare function effectiveCacheRetention(value: unknown): PiCacheRetention;
export declare function createTaskUsageTelemetry(stats: UsageStats, model: {
    provider: string;
    modelId: string;
    thinkingLevel?: ThinkingLevel;
    cacheRetention?: PiCacheRetention;
}, outcome: TaskUsageOutcome): TaskUsageTelemetry;
