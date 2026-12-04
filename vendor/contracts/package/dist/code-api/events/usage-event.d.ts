import { z } from "zod";
import { type ReadList } from "./parts.js";
/** What was bought: a model call, or machine time. */
export declare const USAGE_KINDS: readonly ["ai_call", "machine_time"];
/** What the spend was for (the design's list: a task, getting ready, an answer, learning, a review, an eval). */
export declare const USAGE_PURPOSES: readonly ["task", "getting_ready", "answer", "learning", "review", "eval"];
/** Whether the amount is still an estimate or is the final one. */
export declare const USAGE_BASES: readonly ["estimate", "final"];
/** The most cost tags a usage event may carry. */
export declare const USAGE_COST_TAGS_MAX = 10;
/** The usage event a writer sends: an AI call or machine time. No `seq`, no hash. */
export declare const UsageEventV1Schema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"ai_call">;
    provider: z.ZodString;
    model: z.ZodString;
    tokens: z.ZodObject<{
        input: z.ZodNumber;
        output: z.ZodNumber;
        cacheRead: z.ZodOptional<z.ZodNumber>;
        cacheWrite: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    v: z.ZodLiteral<1>;
    id: z.ZodString;
    revision: z.ZodNumber;
    basis: z.ZodEnum<{
        estimate: "estimate";
        final: "final";
    }>;
    company: z.ZodString;
    time: z.ZodString;
    purpose: z.ZodEnum<{
        review: "review";
        answer: "answer";
        eval: "eval";
        task: "task";
        getting_ready: "getting_ready";
        learning: "learning";
    }>;
    scope: z.ZodOptional<z.ZodObject<{
        project: z.ZodOptional<z.ZodString>;
        person: z.ZodOptional<z.ZodString>;
        task: z.ZodOptional<z.ZodString>;
        run: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    amountUsdMicros: z.ZodNumber;
    priceVersion: z.ZodString;
    costTags: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"machine_time">;
    machineSize: z.ZodString;
    seconds: z.ZodNumber;
    v: z.ZodLiteral<1>;
    id: z.ZodString;
    revision: z.ZodNumber;
    basis: z.ZodEnum<{
        estimate: "estimate";
        final: "final";
    }>;
    company: z.ZodString;
    time: z.ZodString;
    purpose: z.ZodEnum<{
        review: "review";
        answer: "answer";
        eval: "eval";
        task: "task";
        getting_ready: "getting_ready";
        learning: "learning";
    }>;
    scope: z.ZodOptional<z.ZodObject<{
        project: z.ZodOptional<z.ZodString>;
        person: z.ZodOptional<z.ZodString>;
        task: z.ZodOptional<z.ZodString>;
        run: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    amountUsdMicros: z.ZodNumber;
    priceVersion: z.ZodString;
    costTags: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
}, z.core.$strict>], "kind">;
export type UsageEventV1 = z.infer<typeof UsageEventV1Schema>;
/** The usage event a client keeps of what Code served. Unknown kinds, purposes and bases stay strings; the members of a kind it does not know are dropped. */
export declare const UsageEventReaderSchema: z.ZodObject<{
    v: z.ZodNumber;
    id: z.ZodString;
    revision: z.ZodNumber;
    basis: z.ZodString;
    company: z.ZodString;
    time: z.ZodString;
    kind: z.ZodString;
    purpose: z.ZodString;
    scope: z.ZodOptional<z.ZodObject<{
        project: z.ZodOptional<z.ZodString>;
        person: z.ZodOptional<z.ZodString>;
        task: z.ZodOptional<z.ZodString>;
        run: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    amountUsdMicros: z.ZodNumber;
    priceVersion: z.ZodString;
    costTags: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    provider: z.ZodOptional<z.ZodString>;
    model: z.ZodOptional<z.ZodString>;
    tokens: z.ZodOptional<z.ZodObject<{
        input: z.ZodNumber;
        output: z.ZodNumber;
        cacheRead: z.ZodOptional<z.ZodNumber>;
        cacheWrite: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>;
    machineSize: z.ZodOptional<z.ZodString>;
    seconds: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export type UsageEventRead = z.infer<typeof UsageEventReaderSchema>;
/** One usage event as a client reads it, or `undefined` when the value is not one. */
export declare function readUsageEvent(value: unknown): UsageEventRead | undefined;
/** The usage events of a list that read, and how many entries did not (a value that is not a list gives nothing and skips nothing). */
export declare function readUsageEvents(value: unknown): ReadList<UsageEventRead>;
