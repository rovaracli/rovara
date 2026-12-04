import { z } from "zod";
export declare const DesignReviewStateReaderSchema: z.ZodObject<{
    taskId: z.ZodString;
    status: z.ZodString;
    facts: z.ZodArray<z.ZodString>;
    findings: z.ZodArray<z.ZodObject<{
        severity: z.ZodCatch<z.ZodEnum<{
            blocker: "blocker";
            major: "major";
            nit: "nit";
        }>>;
        section: z.ZodString;
        text: z.ZodString;
        from: z.ZodString;
        open: z.ZodBoolean;
        resolution: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
    hold: z.ZodOptional<z.ZodObject<{
        why: z.ZodString;
        note: z.ZodOptional<z.ZodString>;
        choices: z.ZodArray<z.ZodString>;
    }, z.core.$loose>>;
    questions: z.ZodOptional<z.ZodObject<{
        round: z.ZodNumber;
        items: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
            }, z.core.$loose>>;
        }, z.core.$loose>>;
    }, z.core.$loose>>;
    parked: z.ZodBoolean;
    blockerReasonNeeded: z.ZodBoolean;
}, z.core.$loose>;
export type DesignReviewStateRead = z.infer<typeof DesignReviewStateReaderSchema>;
