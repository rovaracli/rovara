import { z } from "zod";
/**
 * PRICE-BANDS: the model's BASE band, beside the pooled maxima of the run price. A call whose whole input (plain + cache read + cache write) is at most `upToInputTokens` is settled at these rates; a bigger one at a
 * long-context band, which the pooled figures bound. Optional: a run price without it is the pooled ceiling alone, exactly as before. The gateway's signed task token carries it inside `runPrice` (Cloud
 * `parseRunPrice`); on the wire to a worker and in the gateway's quote it rides BESIDE `runPrice` (`runPriceBaseBand`), so an older reader of the strict `runPrice` object is not broken.
 */
export declare const RunPriceBaseBandSchema: z.ZodObject<{
    upToInputTokens: z.ZodNumber;
    inputUsdPerMillion: z.ZodNumber;
    outputUsdPerMillion: z.ZodNumber;
    cacheWriteUsdPerMillion: z.ZodNumber;
    cacheReadUsdPerMillion: z.ZodNumber;
}, z.core.$strict>;
export type RunPriceBaseBand = z.infer<typeof RunPriceBaseBandSchema>;
export declare const RunPriceSchema: z.ZodObject<{
    companyId: z.ZodString;
    model: z.ZodString;
    provider: z.ZodString;
    sourceId: z.ZodString;
    connectionRevision: z.ZodString;
    catalogModel: z.ZodString;
    snapshotHash: z.ZodString;
    snapshotVersion: z.ZodNumber;
    expiresAt: z.ZodNumber;
    inputUsdPerMillion: z.ZodNumber;
    outputUsdPerMillion: z.ZodNumber;
    cacheWriteUsdPerMillion: z.ZodNumber;
    cacheReadUsdPerMillion: z.ZodNumber;
    baseBand: z.ZodOptional<z.ZodObject<{
        upToInputTokens: z.ZodNumber;
        inputUsdPerMillion: z.ZodNumber;
        outputUsdPerMillion: z.ZodNumber;
        cacheWriteUsdPerMillion: z.ZodNumber;
        cacheReadUsdPerMillion: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type RunPrice = z.infer<typeof RunPriceSchema>;
/** The run price with a base band the gateway's quote stated beside it. A band that does not parse or is not inside the pooled rates is left out (the pooled ceiling alone, never a guess). */
export declare function runPriceWithBaseBand(price: RunPrice, band: unknown): RunPrice;
/** The two parts of a run price for a worker: `runPrice` in its pooled shape (what every older worker parses strictly) and the base band beside it, when there is one. */
export declare function splitRunPriceBaseBand(price: RunPrice): {
    runPrice: Omit<RunPrice, "baseBand">;
    runPriceBaseBand?: RunPriceBaseBand;
};
