import { z } from "zod";
import type { WorkerInvocation } from "./protocol.js";
export declare const WorkflowPublicationContextV1Schema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"workflow-publication-context/v1">;
    workspaceId: z.ZodString;
    operationId: z.ZodString;
    fence: z.ZodNumber;
    projectRevision: z.ZodNumber;
    kind: z.ZodLiteral<"publish">;
    mode: z.ZodLiteral<"create">;
    publicationMode: z.ZodEnum<{
        COMMITTED_HEAD: "COMMITTED_HEAD";
        CHECKED_TREE: "CHECKED_TREE";
    }>;
    repository: z.ZodString;
    repositoryUrl: z.ZodString;
    repositoryPath: z.ZodString;
    defaultBranch: z.ZodString;
    headBranch: z.ZodString;
    candidateTreeSha: z.ZodString;
    candidateCommitSha: z.ZodNullable<z.ZodString>;
    workflowBaseCommit: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
export type WorkflowPublicationContextV1 = z.infer<typeof WorkflowPublicationContextV1Schema>;
/** Extracts the immutable destination and candidate tuple from a workflow publish invocation. */
export declare function workflowPublicationContext(invocation: WorkerInvocation): WorkflowPublicationContextV1 | undefined;
/** Hashes a fixed-order primitive tuple; nullable fields remain explicit in the signed context. */
export declare function workflowPublicationContextDigest(context: WorkflowPublicationContextV1): string;
