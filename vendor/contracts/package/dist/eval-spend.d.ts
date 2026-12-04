import { z } from "zod";
export declare const EVAL_DEFAULT_CALL_BUDGET = 400;
export declare const EVAL_DEFAULT_COST_BUDGET_MICROS = 4000000;
/**
 * L4-EVC (DEC 254zzz20 D8): the dollars the person approved, in the words of the setup card: "about $low-$high per PR, at most $monthlyCap a month". Set by the broker at confirm from its own numbers
 * (never a request's): `perCheckLowMicros` is one run of every case, `perCheckHighMicros` the most a check can cost (the whole approved per-check limit), `monthlyCapMicros` the company's monthly cap
 * at approval. Covered by the item's digest, so what a person approves is exactly what the card showed. Absent (an item approved before): no dollar card, and an edit to the eval always asks again.
 */
export declare const EvalSpendDollarsSchema: z.ZodObject<{
    perCheckLowMicros: z.ZodNumber;
    perCheckHighMicros: z.ZodNumber;
    monthlyCapMicros: z.ZodNumber;
}, z.core.$strict>;
export type EvalSpendDollars = z.infer<typeof EvalSpendDollarsSchema>;
export declare const EvalSpendInputsSchema: z.ZodObject<{
    evalSetHash: z.ZodString;
    judgePin: z.ZodString;
    modelVersion: z.ZodString;
    model: z.ZodString;
    catalogRowId: z.ZodString;
    commandFingerprint: z.ZodString;
    settingsFingerprint: z.ZodString;
}, z.core.$strict>;
export type EvalSpendInputs = z.infer<typeof EvalSpendInputsSchema>;
export declare const EvalSpendPlanSchema: z.ZodObject<{
    selection: z.ZodString;
    inputs: z.ZodObject<{
        evalSetHash: z.ZodString;
        judgePin: z.ZodString;
        modelVersion: z.ZodString;
        model: z.ZodString;
        catalogRowId: z.ZodString;
        commandFingerprint: z.ZodString;
        settingsFingerprint: z.ZodString;
    }, z.core.$strict>;
    estimate: z.ZodObject<{
        calls: z.ZodNumber;
        costMicros: z.ZodNumber;
    }, z.core.$strict>;
    budget: z.ZodObject<{
        usual: z.ZodObject<{
            calls: z.ZodNumber;
            costMicros: z.ZodNumber;
        }, z.core.$strict>;
        maximum: z.ZodObject<{
            calls: z.ZodNumber;
            costMicros: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>;
    evalPlanDigest: z.ZodOptional<z.ZodString>;
    dollars: z.ZodOptional<z.ZodObject<{
        perCheckLowMicros: z.ZodNumber;
        perCheckHighMicros: z.ZodNumber;
        monthlyCapMicros: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvalSpendPlan = z.infer<typeof EvalSpendPlanSchema>;
export declare const EvalSpendRoleSchema: z.ZodEnum<{
    owner: "owner";
    admin: "admin";
    maintainer: "maintainer";
}>;
export declare const EvalSpendApprovalRecordSchema: z.ZodObject<{
    entityType: z.ZodLiteral<"EVAL_SPEND_APPROVAL">;
    schemaVersion: z.ZodLiteral<1>;
    company: z.ZodString;
    project: z.ZodString;
    revision: z.ZodNumber;
    digest: z.ZodString;
    inputsDigest: z.ZodString;
    plan: z.ZodObject<{
        selection: z.ZodString;
        inputs: z.ZodObject<{
            evalSetHash: z.ZodString;
            judgePin: z.ZodString;
            modelVersion: z.ZodString;
            model: z.ZodString;
            catalogRowId: z.ZodString;
            commandFingerprint: z.ZodString;
            settingsFingerprint: z.ZodString;
        }, z.core.$strict>;
        estimate: z.ZodObject<{
            calls: z.ZodNumber;
            costMicros: z.ZodNumber;
        }, z.core.$strict>;
        budget: z.ZodObject<{
            usual: z.ZodObject<{
                calls: z.ZodNumber;
                costMicros: z.ZodNumber;
            }, z.core.$strict>;
            maximum: z.ZodObject<{
                calls: z.ZodNumber;
                costMicros: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>;
        evalPlanDigest: z.ZodOptional<z.ZodString>;
        dollars: z.ZodOptional<z.ZodObject<{
            perCheckLowMicros: z.ZodNumber;
            perCheckHighMicros: z.ZodNumber;
            monthlyCapMicros: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    state: z.ZodEnum<{
        approved: "approved";
        waiting: "waiting";
        rejected: "rejected";
    }>;
    carriedFrom: z.ZodOptional<z.ZodNumber>;
    asksAgain: z.ZodOptional<z.ZodObject<{
        reason: z.ZodEnum<{
            changed: "changed";
            grew: "grew";
        }>;
        approvedHighMicros: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    setupRevision: z.ZodOptional<z.ZodNumber>;
    approvedBy: z.ZodOptional<z.ZodObject<{
        personId: z.ZodString;
        provider: z.ZodString;
        role: z.ZodEnum<{
            owner: "owner";
            admin: "admin";
            maintainer: "maintainer";
        }>;
        at: z.ZodISODateTime;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvalSpendApprovalRecord = z.infer<typeof EvalSpendApprovalRecordSchema>;
/** Code commits may change during refresh. Eval data, scoring, model and measurement settings may not. */
export declare const evalSpendInputsDigest: (inputs: EvalSpendInputs) => string;
/** A separate digest entry; the existing setup-command digest is deliberately unchanged. */
export declare const evalSpendDigest: (company: string, project: string, plan: EvalSpendPlan) => string;
