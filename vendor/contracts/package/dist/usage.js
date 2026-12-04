import { parseChargeReceiptV1 } from "./charge-receipt.js";
import { RunUsageCallSchema } from "./run-usage.js";
import { z } from "zod";
import { isKeyedModelProvider } from "./model-providers.js";
import { ThinkingLevelSchema } from "./models.js";
import {} from "./models-node.js";
const TokenCount = z.number().int().nonnegative();
export const TaskUsageTelemetrySchema = z.object({
    schemaVersion: z.literal(1),
    usageMissingCalls: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).optional(),
    refusedBeforeStreamCalls: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).optional(),
    chargeReceipts: z.array(z.custom(v => parseChargeReceiptV1(v) !== undefined)).min(1).max(64).optional(),
    calls: z.array(RunUsageCallSchema).max(2000).optional(),
    outcome: z.enum(["SUCCEEDED", "FAILED", "CANCELLED"]),
    provider: z.string().min(1).max(128),
    modelId: z.string().min(1).max(256),
    thinkingLevel: ThinkingLevelSchema.optional(),
    cacheRetention: z.enum(["short", "long"]),
    tokens: z.object({ input: TokenCount, output: TokenCount, cacheRead: TokenCount, cacheWrite: TokenCount, total: TokenCount }).strict(),
    cacheReadRatio: z.number().min(0).max(1),
    costUsd: z.number().nonnegative().nullable(),
    costSource: z.enum(["estimated", "billed", "list-price", "unknown"]).optional(),
}).strict();
export function effectiveCacheRetention(value) {
    return value === "long" ? "long" : "short";
}
export function createTaskUsageTelemetry(stats, model, outcome) {
    if (!model.provider || !model.modelId)
        throw new Error("usage telemetry requires a provider and model ID");
    const tokens = {
        input: nonNegativeInteger(stats.tokens.input, "input tokens"),
        output: nonNegativeInteger(stats.tokens.output, "output tokens"),
        cacheRead: nonNegativeInteger(stats.tokens.cacheRead, "cache-read tokens"),
        cacheWrite: nonNegativeInteger(stats.tokens.cacheWrite, "cache-write tokens"),
        total: nonNegativeInteger(stats.tokens.total, "total tokens"),
    };
    const inputSideTokens = tokens.input + tokens.cacheRead + tokens.cacheWrite;
    return {
        schemaVersion: 1,
        ...(stats.calls === undefined ? {} : { calls: stats.calls }),
        outcome,
        provider: model.provider,
        modelId: model.modelId,
        ...(model.thinkingLevel === undefined ? {} : { thinkingLevel: model.thinkingLevel }),
        cacheRetention: effectiveCacheRetention(model.cacheRetention),
        tokens,
        cacheReadRatio: inputSideTokens === 0 ? 0 : tokens.cacheRead / inputSideTokens,
        costUsd: isKeyedModelProvider(model.provider) && stats.cost === 0 ? null : nonNegativeNumber(stats.cost, "session cost"),
        ...(isKeyedModelProvider(model.provider) ? { costSource: costSource(model.provider, stats.cost, stats.costFromProvider === true) } : {}),
    };
}
function costSource(provider, cost, fromProvider) {
    if (cost <= 0)
        return "unknown";
    if (provider !== "openrouter")
        return "list-price";
    return fromProvider ? "billed" : "estimated";
}
function nonNegativeInteger(value, label) {
    if (!Number.isSafeInteger(value) || value < 0)
        throw new Error(`${label} must be a non-negative safe integer`);
    return value;
}
function nonNegativeNumber(value, label) {
    if (!Number.isFinite(value) || value < 0)
        throw new Error(`${label} must be a non-negative finite number`);
    return value;
}
