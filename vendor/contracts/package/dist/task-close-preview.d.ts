import { z } from "zod";
export declare const TaskCloseDigestSchema: z.ZodString;
export declare const TaskCloseActionSchema: z.ZodEnum<{
    close: "close";
    discard: "discard";
}>;
export declare const TaskCloseInspectionSchema: z.ZodObject<{
    operationId: z.ZodString;
    workspaceFence: z.ZodNumber;
    contentDigest: z.ZodString;
}, z.core.$strict>;
export declare const TaskClosePreviewSchema: z.ZodObject<{
    action: z.ZodEnum<{
        close: "close";
        discard: "discard";
    }>;
    taskId: z.ZodString;
    digest: z.ZodString;
    taskStatus: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        INTERRUPTED: "INTERRUPTED";
        CLOSED: "CLOSED";
        RUNNING: "RUNNING";
        CANCELLED: "CANCELLED";
        STARTING: "STARTING";
    }>;
    workflow: z.ZodNullable<z.ZodObject<{
        revision: z.ZodNumber;
        stage: z.ZodString;
        state: z.ZodString;
    }, z.core.$strict>>;
    workspace: z.ZodObject<{
        status: z.ZodEnum<{
            CLOSED: "CLOSED";
            READY: "READY";
            PREPARING: "PREPARING";
            PREPARATION_FAILED: "PREPARATION_FAILED";
            BUSY: "BUSY";
            UNHEALTHY: "UNHEALTHY";
            STOPPED: "STOPPED";
            RESUMING: "RESUMING";
            CLOSING: "CLOSING";
            UNPREPARED: "UNPREPARED";
        }>;
        fence: z.ZodNumber;
        activeOperationId: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    unpublished: z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        reasons: z.ZodArray<z.ZodEnum<{
            worktree_changes: "worktree_changes";
            untracked_files: "untracked_files";
            unpushed_head: "unpushed_head";
            unpushed_branch: "unpushed_branch";
        }>>;
    }, z.core.$strict>>;
    inspection: z.ZodNullable<z.ZodObject<{
        operationId: z.ZodString;
        workspaceFence: z.ZodNumber;
        contentDigest: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const TaskClosePreviewResponseSchema: z.ZodUnion<readonly [z.ZodObject<{
    preview: z.ZodObject<{
        action: z.ZodEnum<{
            close: "close";
            discard: "discard";
        }>;
        taskId: z.ZodString;
        digest: z.ZodString;
        taskStatus: z.ZodEnum<{
            SUCCEEDED: "SUCCEEDED";
            FAILED: "FAILED";
            INTERRUPTED: "INTERRUPTED";
            CLOSED: "CLOSED";
            RUNNING: "RUNNING";
            CANCELLED: "CANCELLED";
            STARTING: "STARTING";
        }>;
        workflow: z.ZodNullable<z.ZodObject<{
            revision: z.ZodNumber;
            stage: z.ZodString;
            state: z.ZodString;
        }, z.core.$strict>>;
        workspace: z.ZodObject<{
            status: z.ZodEnum<{
                CLOSED: "CLOSED";
                READY: "READY";
                PREPARING: "PREPARING";
                PREPARATION_FAILED: "PREPARATION_FAILED";
                BUSY: "BUSY";
                UNHEALTHY: "UNHEALTHY";
                STOPPED: "STOPPED";
                RESUMING: "RESUMING";
                CLOSING: "CLOSING";
                UNPREPARED: "UNPREPARED";
            }>;
            fence: z.ZodNumber;
            activeOperationId: z.ZodNullable<z.ZodString>;
        }, z.core.$strict>;
        unpublished: z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            reasons: z.ZodArray<z.ZodEnum<{
                worktree_changes: "worktree_changes";
                untracked_files: "untracked_files";
                unpushed_head: "unpushed_head";
                unpushed_branch: "unpushed_branch";
            }>>;
        }, z.core.$strict>>;
        inspection: z.ZodNullable<z.ZodObject<{
            operationId: z.ZodString;
            workspaceFence: z.ZodNumber;
            contentDigest: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    preview: z.ZodNull;
    unavailable: z.ZodEnum<{
        unsupported: "unsupported";
        busy: "busy";
        inspection_required: "inspection_required";
    }>;
}, z.core.$strict>]>;
export type TaskClosePreview = z.infer<typeof TaskClosePreviewSchema>;
export type TaskClosePreviewResponse = z.infer<typeof TaskClosePreviewResponseSchema>;
export type TaskCloseAction = z.infer<typeof TaskCloseActionSchema>;
export type TaskCloseInspection = z.infer<typeof TaskCloseInspectionSchema>;
