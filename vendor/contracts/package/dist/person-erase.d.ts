import { z } from "zod";
/** The body: only the request id that makes the call repeatable (the same id, or any repeat, records nothing new). Nothing else is accepted. */
export declare const PersonEraseRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export type PersonEraseRequest = z.infer<typeof PersonEraseRequestSchema>;
export declare const PersonEraseCountsSchema: z.ZodObject<{
    links: z.ZodNumber;
    tasks: z.ZodNumber;
    erased: z.ZodNumber;
    skipped: z.ZodNumber;
    refused: z.ZodNumber;
    incomplete: z.ZodNumber;
}, z.core.$strict>;
/** The answer: when the person was erased (the first time, on a repeat), whether this call repeated it, and whether their stored evidence is gone in every version or still owed. Counts only. */
export declare const PersonEraseReceiptSchema: z.ZodObject<{
    personId: z.ZodString;
    erasedAt: z.ZodString;
    alreadyErased: z.ZodBoolean;
    evidence: z.ZodEnum<{
        done: "done";
        owed: "owed";
    }>;
    counts: z.ZodObject<{
        links: z.ZodNumber;
        tasks: z.ZodNumber;
        erased: z.ZodNumber;
        skipped: z.ZodNumber;
        refused: z.ZodNumber;
        incomplete: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type PersonEraseReceipt = z.infer<typeof PersonEraseReceiptSchema>;
/** What the person is told when the evidence is still owed: the same request continues the walk from where it stopped. */
export declare const PERSON_ERASE_OWED_WORDS = "The person is erased, but some of their stored test evidence is not removed yet. Send the same request again to finish it.";
