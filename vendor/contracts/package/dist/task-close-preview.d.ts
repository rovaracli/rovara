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
        CANCELLED: "CANCELLED";
        INTERRUPTED: "INTERRUPTED";
        RUNNING: "RUNNING";
        CLOSED: "CLOSED";
        STARTING: "STARTING";
    }>;
    workflow: z.ZodNullable<z.ZodObject<{
        revision: z.ZodNumber;
        stage: z.ZodString;
        state: z.ZodString;
    }, z.core.$strict>>;
    workspace: z.ZodObject<{
        status: z.ZodEnum<{
            READY: "READY";
            STOPPED: "STOPPED";
            CLOSED: "CLOSED";
            PREPARING: "PREPARING";
            PREPARATION_FAILED: "PREPARATION_FAILED";
            BUSY: "BUSY";
            UNHEALTHY: "UNHEALTHY";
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
/**
 * An open pull request Rovara itself opened for the task. Not part of the preview's digest: it says what a close can also tidy up (`closePullRequests` on the close), never what a close is safe to do.
 * Sent only when the reader asks (`?include=pull_requests`), so a client that does not know the field never gets it.
 */
export declare const TaskClosePullRequestSchema: z.ZodObject<{
    repository: z.ZodString;
    number: z.ZodNumber;
    url: z.ZodString;
}, z.core.$strict>;
export declare const TASK_CLOSE_PULL_REQUESTS_MAX = 32;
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
            CANCELLED: "CANCELLED";
            INTERRUPTED: "INTERRUPTED";
            RUNNING: "RUNNING";
            CLOSED: "CLOSED";
            STARTING: "STARTING";
        }>;
        workflow: z.ZodNullable<z.ZodObject<{
            revision: z.ZodNumber;
            stage: z.ZodString;
            state: z.ZodString;
        }, z.core.$strict>>;
        workspace: z.ZodObject<{
            status: z.ZodEnum<{
                READY: "READY";
                STOPPED: "STOPPED";
                CLOSED: "CLOSED";
                PREPARING: "PREPARING";
                PREPARATION_FAILED: "PREPARATION_FAILED";
                BUSY: "BUSY";
                UNHEALTHY: "UNHEALTHY";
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
    pullRequests: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        number: z.ZodNumber;
        url: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>, z.ZodObject<{
    preview: z.ZodNull;
    unavailable: z.ZodEnum<{
        unsupported: "unsupported";
        busy: "busy";
        inspection_required: "inspection_required";
    }>;
    pullRequests: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        number: z.ZodNumber;
        url: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>]>;
export type TaskClosePreview = z.infer<typeof TaskClosePreviewSchema>;
export type TaskClosePreviewResponse = z.infer<typeof TaskClosePreviewResponseSchema>;
export type TaskCloseAction = z.infer<typeof TaskCloseActionSchema>;
export type TaskClosePullRequest = z.infer<typeof TaskClosePullRequestSchema>;
export type TaskCloseInspection = z.infer<typeof TaskCloseInspectionSchema>;
