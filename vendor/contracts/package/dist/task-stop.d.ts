import { z } from "zod";
export declare const TaskStopMicrousdSchema: z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>;
export declare const TaskStopCalculationInputSchema: z.ZodObject<{
    companyDefaultMicrousd: z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>;
    ceilingMicrousd: z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>;
    projectStopMicrousd: z.ZodOptional<z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>>;
    agentStopMicrousd: z.ZodOptional<z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>>;
}, z.core.$strict>;
export declare const TaskStopAdmissionInputSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<2>;
    companyDefault: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"limited">;
        stopMicrousd: z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"rovara_estimate">;
    }, z.core.$strict>], "kind">;
    projectStop: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"limited">;
        stopMicrousd: z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"inherit">;
    }, z.core.$strict>], "kind">;
    agentStop: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"limited">;
        stopMicrousd: z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"inherit">;
    }, z.core.$strict>], "kind">;
    ceilingMicrousd: z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>;
    pathLimitMicrousd: z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>;
    approvedRunLimitMicrousd: z.ZodOptional<z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>>;
    approvedMaxPerRunMicrousd: z.ZodOptional<z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>>;
    committedMaxPerRunMicrousd: z.ZodOptional<z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>>;
    requestedMicrousd: z.ZodOptional<z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>>;
    chainMicrousd: z.ZodOptional<z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>>;
    testingMicrousd: z.ZodOptional<z.ZodPipe<z.ZodNumber, z.ZodTransform<number, number>>>;
}, z.core.$strict>;
export type TaskStopAdmissionInput = z.infer<typeof TaskStopAdmissionInputSchema>;
export type TaskStopBindingScope = "company_ceiling" | "company_default" | "project" | "agent" | "path" | "approved_run" | "approved_max_per_run" | "committed_max_per_run" | "requested" | "chain" | "testing";
export type TaskStopCalculation = {
    kind: "resolved";
    effectiveStopMicrousd: number;
    bindingScopes: TaskStopBindingScope[];
    usesCompanyDefault: boolean;
    enforcement: "not_connected";
} | {
    kind: "resolved";
    effectiveStopMicrousd: number;
    approvalCapMicrousd: number;
    bindingScopes: TaskStopBindingScope[];
    usesCompanyDefault: boolean;
    enforcement: "not_connected";
} | {
    kind: "refused";
    reason: "TASK_STOP_APPROVAL_ABOVE_CEILING";
    approvalCapMicrousd: number;
    enforcement: "not_connected";
} | {
    kind: "unavailable";
    reason: "INVALID_OR_MISSING_POLICY";
    enforcement: "not_connected";
};
/** Finite known policies only. Unset overrides inherit; zero remains an explicit stop. */
export declare function calculateTaskStop(input: unknown): TaskStopCalculation;
