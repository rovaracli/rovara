import { z } from "zod";
import { WorkflowDependencyApprovalSchema, WorkItemProgressV1Schema } from "./workflow-dependencies.js";
export declare const TASK_GRAPH_ITEMS_MAX = 8;
export declare const TASK_GRAPH_EDGES_MAX = 12;
export declare const TASK_GRAPH_CANONICAL_BYTES_MAX = 16384;
export declare const TaskGraphV1Schema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    taskId: z.ZodString;
    version: z.ZodNumber;
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        description: z.ZodString;
        repository: z.ZodString;
        dependsOn: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TaskGraphV1 = z.infer<typeof TaskGraphV1Schema>;
export type WorkflowDependencyApproval = z.infer<typeof WorkflowDependencyApprovalSchema>;
export type WorkItemProgressV1 = z.infer<typeof WorkItemProgressV1Schema>;
export declare const WorkflowDependencyResultSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    taskId: z.ZodString;
    graphDigest: z.ZodString;
    runId: z.ZodString;
    operationId: z.ZodString;
    workflowRevision: z.ZodNumber;
    status: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
    }>;
    items: z.ZodArray<z.ZodObject<{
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
    }, z.core.$strict>>;
    candidateDigest: z.ZodOptional<z.ZodString>;
    at: z.ZodString;
}, z.core.$strict>;
export type WorkflowDependencyResult = z.infer<typeof WorkflowDependencyResultSchema>;
/**
 * Independent parts that build at once on the task's one machine (Rovara Code v2 only). `max` is the most that run together, never above PARALLEL_PARTS_MAX. It is the
 * only knob: parts have no spending limit of their own. They all draw on the operation's one model key, so their total can never pass the task's limits.
 */
export declare const WorkflowParallelSchema: z.ZodObject<{
    max: z.ZodNumber;
}, z.core.$strict>;
export type WorkflowParallel = z.infer<typeof WorkflowParallelSchema>;
/** How many parts may run together when the org has room for `capacity` of them: at most the plan's cap, at least one (one part is the serial run). */
export declare function parallelPartsFor(capacity: number): number;
export declare const WorkflowDependencyInvocationSchema: z.ZodObject<{
    approval: z.ZodObject<{
        artifactDigest: z.ZodString;
        graphDigest: z.ZodString;
        workflowRevision: z.ZodNumber;
        actorId: z.ZodString;
        runId: z.ZodString;
    }, z.core.$strict>;
    graph: z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        taskId: z.ZodString;
        version: z.ZodNumber;
        items: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            description: z.ZodString;
            repository: z.ZodString;
            dependsOn: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    parallel: z.ZodOptional<z.ZodObject<{
        max: z.ZodNumber;
    }, z.core.$strict>>;
    resumeTreeSha: z.ZodOptional<z.ZodString>;
    sequenceStart: z.ZodOptional<z.ZodNumber>;
    peopleRevision: z.ZodOptional<z.ZodNumber>;
    resumeProgress: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type WorkflowDependencyInvocation = z.infer<typeof WorkflowDependencyInvocationSchema>;
export type TaskGraphValidation = {
    ok: true;
    graph: TaskGraphV1;
} | {
    ok: false;
    errors: string[];
};
export interface TaskGraphValidationContext {
    taskId: string;
    repositoryId: string;
}
export declare function validateTaskGraph(input: unknown, expected: TaskGraphValidationContext): TaskGraphValidation;
/** SHA-256 of canonical graph bytes; arrays retain their submitted order. */
export declare function taskGraphDigest(graph: TaskGraphV1): string;
/** Stable Kahn ordering. Among currently-ready items, submitted position wins ties. */
export declare function taskGraphOrder(input: unknown): string[];
/**
 * Project terminal checkpoints for one immutable operation attempt. The durable event log is the
 * audit history; snapshot progress is a bounded checkpoint window. Only the binding's explicit
 * retained prefix and acknowledgements after its cursor can qualify this attempt.
 */
export declare function workflowDependencyAttemptTerminalProgress(input: {
    graph: TaskGraphV1;
    approval: WorkflowDependencyApproval;
    operationId: string | undefined;
    sequenceStart: number | undefined;
    resumeProgress: readonly WorkItemProgressV1[] | undefined;
    history: readonly WorkItemProgressV1[];
    /** The operation's parallel setting (Rovara Code v2). With it several items may run at once; without it the rules are the serial ones, unchanged. */
    parallel?: WorkflowParallel | undefined;
}): WorkItemProgressV1[] | undefined;
export { DigestSchema, TreeSchema, WorkflowDependencyApprovalSchema, WorkItemProgressV1Schema } from "./workflow-dependencies.js";
