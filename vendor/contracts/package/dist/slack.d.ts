import { z } from "zod";
import { SlackChannelIdSchema, SlackMessageTimestampSchema, SlackTeamIdSchema, SlackUserIdSchema } from "./browser-ids.js";
export declare const SLACK_THREAD_OWNER_ISSUER = "slack-thread";
export { SlackTeamIdSchema, SlackChannelIdSchema, SlackMessageTimestampSchema, SlackUserIdSchema };
export declare const SlackThreadSchema: z.ZodObject<{
    teamId: z.ZodString;
    channelId: z.ZodString;
    threadTs: z.ZodString;
}, z.core.$strict>;
export declare const SlackRequesterSchema: z.ZodObject<{
    teamId: z.ZodString;
    userId: z.ZodString;
}, z.core.$strict>;
export declare const SlackChannelBindingSchema: z.ZodObject<{
    teamId: z.ZodString;
    channelId: z.ZodString;
    projectName: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strict>;
export declare const SlackWorkspaceLimitSchema: z.ZodEnum<{
    MEMBER: "MEMBER";
    ORGANIZATION: "ORGANIZATION";
}>;
/** The longest task context the broker sends a chat agent in task mode (characters; the broker keeps it far smaller). */
export declare const SLACK_TASK_CONTEXT_MAX_CHARS = 40000;
/**
 * What a Slack service adds to POST /v1/threads/workspace to ask for task mode in a task's own thread. `commentId` names
 * a task page comment being answered, so the broker adds that comment's place and thread to the task context.
 */
export declare const SlackTaskAnswerRequestSchema: z.ZodObject<{
    taskId: z.ZodString;
    commentId: z.ZodOptional<z.ZodString>;
    noteTs: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type SlackTaskAnswerRequest = z.infer<typeof SlackTaskAnswerRequestSchema>;
/** The body of POST /v1/service/tasks/thread-notes/answered: which saved thread note a question answer covers. */
export declare const SlackThreadNoteAnsweredRequestSchema: z.ZodObject<{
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
export type SlackThreadNoteAnsweredRequest = z.infer<typeof SlackThreadNoteAnsweredRequestSchema>;
/** The answer: the note is marked answered (a repeat is the same answer). */
export declare const SlackThreadNoteAnsweredResultSchema: z.ZodObject<{
    outcome: z.ZodLiteral<"ANSWERED">;
}, z.core.$strict>;
/**
 * The body of POST /v1/service/model-access: the per-turn model key the Slack orchestrator asks for. The org is the one the
 * thread's Slack team is bound to (ruling R32); `orgId` is optional, and when sent it must equal that org. The member the key
 * answers to comes from the signed Slack user header, never from the body.
 */
export declare const SlackModelAccessRequestSchema: z.ZodObject<{
    orgId: z.ZodOptional<z.ZodString>;
    turnId: z.ZodString;
    model: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    classifierModel: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SlackModelAccessRequest = z.infer<typeof SlackModelAccessRequestSchema>;
export declare const SlackThreadWorkspaceResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
export declare const SlackThreadPrepareResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
export declare const SlackWorkspaceCloseStartResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
export declare const SlackWorkspaceCloseCompleteResultSchema: z.ZodObject<{
    outcome: z.ZodLiteral<"CLOSED">;
    workspaceId: z.ZodString;
    operationId: z.ZodString;
    closedAt: z.ZodString;
    storageReleased: z.ZodBoolean;
    discardedUnpublished: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const SLACK_MESSAGE_CHUNK_LENGTH = 3500;
export declare const SlackRequestMessageSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    eventId: z.ZodString;
    thread: z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        threadTs: z.ZodString;
    }, z.core.$strict>;
    userId: z.ZodString;
    text: z.ZodString;
    receivedAt: z.ZodString;
}, z.core.$strict>;
/**
 * A task page comment someone asked AgentX to answer, queued by the broker on the Slack request queue. The body has a
 * field (`pageComment`) that `SlackRequestMessageSchema` does not know, so a Slack service built before page comments
 * refuses and discards it rather than running it as a chat request. Nothing is ever posted in Slack for it.
 */
export declare const SlackPageCommentMessageSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    eventId: z.ZodString;
    thread: z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        threadTs: z.ZodString;
    }, z.core.$strict>;
    userId: z.ZodString;
    text: z.ZodString;
    receivedAt: z.ZodString;
    pageComment: z.ZodObject<{
        taskId: z.ZodString;
        commentId: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type SlackPageCommentMessage = z.infer<typeof SlackPageCommentMessageSchema>;
/** The queue event ID of a page comment's answer request: stable per comment, in Slack's event ID form (for deduplication). */
export declare function pageCommentEventId(commentId: string): string;
/** The body of POST /v1/service/tasks/comments/answered: AgentX's answer to a page comment, or that it could not answer. */
export declare const SlackCommentAnsweredRequestSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
export type SlackCommentAnsweredRequest = z.infer<typeof SlackCommentAnsweredRequestSchema>;
/**
 * Spec 014 FR-026: the queue message attribute through which the ingress tells the Slack service how
 * many earlier requests in the thread a request was queued behind. It travels outside the body,
 * because an older Slack service parses the body strictly and would discard a message with a new field.
 */
export declare const SLACK_QUEUED_BEHIND_ATTRIBUTE = "queuedBehind";
export declare function queuedBehindAttributes(queuedBehind: number): Record<string, {
    DataType: "Number";
    StringValue: string;
}>;
/** The count a received message carries, or undefined when it carries none (an older ingress) or a malformed one. */
export declare function queuedBehindOf(attributes: Readonly<Record<string, {
    StringValue?: string | undefined;
}>> | undefined): number | undefined;
export declare function slackThreadSubject(thread: SlackThread): string;
export declare function slackThreadUrl(thread: SlackThread): string;
/** C10: the hourly marker for a shared thread's fixed notice, in the Slack threads table. */
export declare function sharedNoticeKey(subject: string): {
    pk: string;
    sk: "SHARED_NOTICE";
};
export declare function parseSlackThreadSubject(subject: string): SlackThread;
export declare function slackRequestText(text: string, botUserId?: string): string;
export declare function isStopCommand(text: string): boolean;
export declare function splitSlackMessage(text: string): string[];
export type SlackThread = z.infer<typeof SlackThreadSchema>;
export type SlackRequester = z.infer<typeof SlackRequesterSchema>;
export type SlackChannelBinding = z.infer<typeof SlackChannelBindingSchema>;
export type SlackWorkspaceLimit = z.infer<typeof SlackWorkspaceLimitSchema>;
export type SlackThreadWorkspaceResult = z.infer<typeof SlackThreadWorkspaceResultSchema>;
export type SlackThreadPrepareResult = z.infer<typeof SlackThreadPrepareResultSchema>;
export type SlackWorkspaceCloseStartResult = z.infer<typeof SlackWorkspaceCloseStartResultSchema>;
export type SlackWorkspaceCloseCompleteResult = z.infer<typeof SlackWorkspaceCloseCompleteResultSchema>;
export type SlackRequestMessage = z.infer<typeof SlackRequestMessageSchema>;
