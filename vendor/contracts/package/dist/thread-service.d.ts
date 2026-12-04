import type { z } from "zod";
export declare const WorkspaceLimitSchema: z.ZodEnum<{
    MEMBER: "MEMBER";
    ORGANIZATION: "ORGANIZATION";
}>;
export declare const ThreadWorkspaceResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    outcome: z.ZodLiteral<"WORKSPACE">;
    workspaceId: z.ZodString;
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
    operationId: z.ZodNullable<z.ZodString>;
    created: z.ZodBoolean;
    orchestratorInstructions: z.ZodString;
    githubMcpRepositories: z.ZodOptional<z.ZodArray<z.ZodString>>;
    connectors: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        type: z.ZodString;
        label: z.ZodString;
        scopes: z.ZodArray<z.ZodString>;
        connected: z.ZodBoolean;
    }, z.core.$strict>>>;
    repositories: z.ZodOptional<z.ZodArray<z.ZodString>>;
    recoverableOperations: z.ZodOptional<z.ZodArray<z.ZodString>>;
    settingsRevision: z.ZodOptional<z.ZodNumber>;
    actionPolicy: z.ZodOptional<z.ZodObject<{
        rules: z.ZodArray<z.ZodObject<{
            tool: z.ZodString;
            connector: z.ZodOptional<z.ZodString>;
            whenArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
            outcome: z.ZodOptional<z.ZodEnum<{
                allow: "allow";
                ask: "ask";
                deny: "deny";
            }>>;
            treatAs: z.ZodOptional<z.ZodEnum<{
                read: "read";
                create: "create";
                change: "change";
                destructive: "destructive";
            }>>;
            reason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    sharedTask: z.ZodOptional<z.ZodObject<{
        taskId: z.ZodString;
        developerName: z.ZodString;
    }, z.core.$strict>>;
    activeOperation: z.ZodOptional<z.ZodLiteral<"developer">>;
    mode: z.ZodOptional<z.ZodLiteral<"task-answer">>;
    taskContext: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"LIMIT_REACHED">;
    limit: z.ZodEnum<{
        MEMBER: "MEMBER";
        ORGANIZATION: "ORGANIZATION";
    }>;
    maximum: z.ZodNumber;
    starterThreads: z.ZodArray<z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        threadTs: z.ZodString;
    }, z.core.$strict>>;
    openTaskCount: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"CLOSED">;
    workspaceId: z.ZodString;
    closedAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"VIEW_ONLY">;
    taskId: z.ZodString;
    closed: z.ZodBoolean;
}, z.core.$strict>], "outcome">;
export declare const ThreadPrepareResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    outcome: z.ZodLiteral<"WORKSPACE">;
    workspaceId: z.ZodString;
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
    operationId: z.ZodNullable<z.ZodString>;
    created: z.ZodBoolean;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"LIMIT_REACHED">;
    limit: z.ZodEnum<{
        MEMBER: "MEMBER";
        ORGANIZATION: "ORGANIZATION";
    }>;
    maximum: z.ZodNumber;
    starterThreads: z.ZodArray<z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        threadTs: z.ZodString;
    }, z.core.$strict>>;
    openTaskCount: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"CLOSED">;
    workspaceId: z.ZodString;
    closedAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"VIEW_ONLY">;
    taskId: z.ZodString;
    closed: z.ZodBoolean;
}, z.core.$strict>], "outcome">;
export declare const WorkspaceCloseStartResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    outcome: z.ZodLiteral<"NOT_FOUND">;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"CLOSED">;
    workspaceId: z.ZodString;
    closedAt: z.ZodString;
    discardedUnpublished: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"PREFLIGHT">;
    workspaceId: z.ZodString;
    operationId: z.ZodString;
    status: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        INTERRUPTED: "INTERRUPTED";
        RUNNING: "RUNNING";
        CANCELLED: "CANCELLED";
        ACCEPTED: "ACCEPTED";
        DISPATCHING: "DISPATCHING";
        CANCEL_REQUESTED: "CANCEL_REQUESTED";
    }>;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"REFUSED">;
    reason: z.ZodEnum<{
        not_owner: "not_owner";
        shared_task: "shared_task";
    }>;
}, z.core.$strict>], "outcome">;
export declare const WorkspaceCloseCompleteResultSchema: z.ZodObject<{
    outcome: z.ZodLiteral<"CLOSED">;
    workspaceId: z.ZodString;
    operationId: z.ZodString;
    closedAt: z.ZodString;
    storageReleased: z.ZodBoolean;
    discardedUnpublished: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const CommentAnsweredRequestSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    taskId: z.ZodString;
    commentId: z.ZodString;
    thread: z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        threadTs: z.ZodString;
    }, z.core.$strict>;
    outcome: z.ZodLiteral<"ANSWERED">;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    taskId: z.ZodString;
    commentId: z.ZodString;
    thread: z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        threadTs: z.ZodString;
    }, z.core.$strict>;
    outcome: z.ZodLiteral<"FAILED">;
}, z.core.$strict>], "outcome">;
export declare const ThreadNoteAnsweredRequestSchema: z.ZodObject<{
    taskId: z.ZodString;
    messageTs: z.ZodString;
    thread: z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        threadTs: z.ZodString;
    }, z.core.$strict>;
    ask: z.ZodOptional<z.ZodObject<{
        question: z.ZodString;
        answer: z.ZodString;
        contextBytes: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const ThreadNoteAnsweredResultSchema: z.ZodObject<{
    outcome: z.ZodLiteral<"ANSWERED">;
}, z.core.$strict>;
export type WorkspaceLimit = z.infer<typeof WorkspaceLimitSchema>;
export type ThreadWorkspaceResult = z.infer<typeof ThreadWorkspaceResultSchema>;
export type ThreadPrepareResult = z.infer<typeof ThreadPrepareResultSchema>;
export type WorkspaceCloseStartResult = z.infer<typeof WorkspaceCloseStartResultSchema>;
export type WorkspaceCloseCompleteResult = z.infer<typeof WorkspaceCloseCompleteResultSchema>;
export type CommentAnsweredRequest = z.infer<typeof CommentAnsweredRequestSchema>;
export type ThreadNoteAnsweredRequest = z.infer<typeof ThreadNoteAnsweredRequestSchema>;
