import { z } from "zod";
export declare const ModelIdentifierSchema: z.ZodObject<{
    provider: z.ZodString;
    modelId: z.ZodString;
}, z.core.$strict>;
export declare const ThinkingLevelSchema: z.ZodEnum<{
    off: "off";
    minimal: "minimal";
    low: "low";
    medium: "medium";
    high: "high";
    xhigh: "xhigh";
}>;
/** A model plus the thinking level to run it at, as carried by an invocation or an eval run. */
export declare const ModelSelectionSchema: z.ZodObject<{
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
}, z.core.$strict>;
/** The AI companies Rovara can name behind a model. `other` is anything it does not recognise, and never counts as different from another company. */
export declare const MODEL_COMPANIES: readonly ["anthropic", "openai", "google", "amazon", "meta", "mistral", "deepseek", "qwen", "cohere", "other"];
export declare const ModelCompanySchema: z.ZodEnum<{
    amazon: "amazon";
    anthropic: "anthropic";
    openai: "openai";
    google: "google";
    meta: "meta";
    mistral: "mistral";
    deepseek: "deepseek";
    qwen: "qwen";
    cohere: "cohere";
    other: "other";
}>;
