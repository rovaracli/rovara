import { z } from "zod";
export declare const COMPANY_SPEND_OTHER = "other";
export declare const CompanySpendSplitSchema: z.ZodObject<{
    month: z.ZodString;
    spentUsd: z.ZodNumber;
    bySource: z.ZodArray<z.ZodObject<{
        spentUsd: z.ZodNumber;
        estimated: z.ZodOptional<z.ZodBoolean>;
        note: z.ZodOptional<z.ZodString>;
        source: z.ZodString;
    }, z.core.$loose>>;
    byStep: z.ZodArray<z.ZodObject<{
        spentUsd: z.ZodNumber;
        estimated: z.ZodOptional<z.ZodBoolean>;
        note: z.ZodOptional<z.ZodString>;
        step: z.ZodString;
    }, z.core.$loose>>;
    byProject: z.ZodArray<z.ZodObject<{
        project: z.ZodString;
        taskCount: z.ZodNumber;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type CompanySpendSplit = z.infer<typeof CompanySpendSplitSchema>;
export declare const COMPANY_SPEND_EXAMPLE: CompanySpendSplit;
