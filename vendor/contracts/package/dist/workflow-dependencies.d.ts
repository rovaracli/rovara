import { z } from "zod";
export declare const DigestSchema: z.ZodString;
export declare const TreeSchema: z.ZodString;
export declare const WorkflowDependencyApprovalSchema: z.ZodObject<{
    artifactDigest: z.ZodString;
    graphDigest: z.ZodString;
    workflowRevision: z.ZodNumber;
    actorId: z.ZodString;
    runId: z.ZodString;
}, z.core.$strict>;
export declare const WorkItemProgressV1Schema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    graphDigest: z.ZodString;
    runId: z.ZodString;
    itemId: z.ZodString;
    sequence: z.ZodNumber;
    state: z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        STARTED: "STARTED";
        IMPLEMENTED: "IMPLEMENTED";
    }>;
    operationId: z.ZodString;
    baseTreeSha: z.ZodString;
    candidateTreeSha: z.ZodOptional<z.ZodString>;
    integratedTreeSha: z.ZodOptional<z.ZodString>;
    at: z.ZodString;
    producer: z.ZodString;
}, z.core.$strict>;
