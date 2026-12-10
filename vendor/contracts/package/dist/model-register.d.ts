import { z } from "zod";
export declare const ModelRatesSchema: z.ZodObject<{
    inputUsdPerMillion: z.ZodNumber;
    outputUsdPerMillion: z.ZodNumber;
    cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
    cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type ModelRates = z.infer<typeof ModelRatesSchema>;
/** A long-context row: calls whose whole input is above `aboveTokens` are priced at these rates. */
export declare const LongContextRowSchema: z.ZodObject<{
    inputUsdPerMillion: z.ZodNumber;
    outputUsdPerMillion: z.ZodNumber;
    cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
    cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
    aboveTokens: z.ZodNumber;
}, z.core.$strict>;
export type LongContextRow = z.infer<typeof LongContextRowSchema>;
/** `flat`: one price at every context length (no long-context rows). `banded`: the base rates up to the first row, then the rows. */
export declare const ModelPricesSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    inputUsdPerMillion: z.ZodNumber;
    outputUsdPerMillion: z.ZodNumber;
    cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
    cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
    context: z.ZodLiteral<"flat">;
}, z.core.$strict>, z.ZodObject<{
    inputUsdPerMillion: z.ZodNumber;
    outputUsdPerMillion: z.ZodNumber;
    cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
    cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
    context: z.ZodLiteral<"banded">;
    longContext: z.ZodArray<z.ZodObject<{
        inputUsdPerMillion: z.ZodNumber;
        outputUsdPerMillion: z.ZodNumber;
        cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
        cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
        aboveTokens: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>], "context">;
export type ModelPrices = z.infer<typeof ModelPricesSchema>;
export declare const MODEL_ENVIRONMENTS: readonly ["dev", "beta", "prod"];
export type ModelEnvironment = (typeof MODEL_ENVIRONMENTS)[number];
/** A step (plan, build, review, ...) a model passed the 8-cell subset for, on one environment, and the matrix runs that show it (section 8.6). */
export declare const ModelQualificationSchema: z.ZodObject<{
    step: z.ZodString;
    environment: z.ZodEnum<{
        beta: "beta";
        dev: "dev";
        prod: "prod";
    }>;
    runIds: z.ZodArray<z.ZodString>;
    at: z.ZodISODateTime;
}, z.core.$strict>;
export type ModelQualification = z.infer<typeof ModelQualificationSchema>;
/** A model held off an environment (all steps, or the named ones), why, and since when. */
export declare const ModelHoldSchema: z.ZodObject<{
    environment: z.ZodEnum<{
        beta: "beta";
        dev: "dev";
        prod: "prod";
    }>;
    steps: z.ZodOptional<z.ZodArray<z.ZodString>>;
    reason: z.ZodString;
    since: z.ZodISODateTime;
}, z.core.$strict>;
export type ModelHold = z.infer<typeof ModelHoldSchema>;
export declare const ModelRegisterEntrySchema: z.ZodObject<{
    provider: z.ZodString;
    model: z.ZodString;
    friendlyName: z.ZodString;
    prices: z.ZodDiscriminatedUnion<[z.ZodObject<{
        inputUsdPerMillion: z.ZodNumber;
        outputUsdPerMillion: z.ZodNumber;
        cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
        cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
        context: z.ZodLiteral<"flat">;
    }, z.core.$strict>, z.ZodObject<{
        inputUsdPerMillion: z.ZodNumber;
        outputUsdPerMillion: z.ZodNumber;
        cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
        cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
        context: z.ZodLiteral<"banded">;
        longContext: z.ZodArray<z.ZodObject<{
            inputUsdPerMillion: z.ZodNumber;
            outputUsdPerMillion: z.ZodNumber;
            cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
            cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
            aboveTokens: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>], "context">;
    qualified: z.ZodArray<z.ZodObject<{
        step: z.ZodString;
        environment: z.ZodEnum<{
            beta: "beta";
            dev: "dev";
            prod: "prod";
        }>;
        runIds: z.ZodArray<z.ZodString>;
        at: z.ZodISODateTime;
    }, z.core.$strict>>;
    holds: z.ZodArray<z.ZodObject<{
        environment: z.ZodEnum<{
            beta: "beta";
            dev: "dev";
            prod: "prod";
        }>;
        steps: z.ZodOptional<z.ZodArray<z.ZodString>>;
        reason: z.ZodString;
        since: z.ZodISODateTime;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelRegisterEntry = z.infer<typeof ModelRegisterEntrySchema>;
/** The whole register: `version` rises on every change. A model appears once per provider. */
export declare const ModelRegisterSchema: z.ZodObject<{
    version: z.ZodNumber;
    updatedAt: z.ZodISODateTime;
    entries: z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        model: z.ZodString;
        friendlyName: z.ZodString;
        prices: z.ZodDiscriminatedUnion<[z.ZodObject<{
            inputUsdPerMillion: z.ZodNumber;
            outputUsdPerMillion: z.ZodNumber;
            cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
            cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
            context: z.ZodLiteral<"flat">;
        }, z.core.$strict>, z.ZodObject<{
            inputUsdPerMillion: z.ZodNumber;
            outputUsdPerMillion: z.ZodNumber;
            cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
            cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
            context: z.ZodLiteral<"banded">;
            longContext: z.ZodArray<z.ZodObject<{
                inputUsdPerMillion: z.ZodNumber;
                outputUsdPerMillion: z.ZodNumber;
                cacheWriteUsdPerMillion: z.ZodOptional<z.ZodNumber>;
                cacheReadUsdPerMillion: z.ZodOptional<z.ZodNumber>;
                aboveTokens: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>], "context">;
        qualified: z.ZodArray<z.ZodObject<{
            step: z.ZodString;
            environment: z.ZodEnum<{
                beta: "beta";
                dev: "dev";
                prod: "prod";
            }>;
            runIds: z.ZodArray<z.ZodString>;
            at: z.ZodISODateTime;
        }, z.core.$strict>>;
        holds: z.ZodArray<z.ZodObject<{
            environment: z.ZodEnum<{
                beta: "beta";
                dev: "dev";
                prod: "prod";
            }>;
            steps: z.ZodOptional<z.ZodArray<z.ZodString>>;
            reason: z.ZodString;
            since: z.ZodISODateTime;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelRegister = z.infer<typeof ModelRegisterSchema>;
/** A tolerant read of an entry for display (the picker): only the names, unknown fields ignored. */
export declare const ModelRegisterEntryReaderSchema: z.ZodObject<{
    provider: z.ZodString;
    model: z.ZodString;
    friendlyName: z.ZodString;
}, z.core.$loose>;
/** Whether `entry` may be offered for `step` on `environment` (section 8.6): qualified there for that step, and not held. */
export declare function modelOfferedFor(entry: Pick<ModelRegisterEntry, "qualified" | "holds">, environment: ModelEnvironment, step: string): boolean;
