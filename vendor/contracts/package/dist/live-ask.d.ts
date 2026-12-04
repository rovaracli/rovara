import { z } from "zod";
export declare const AskIdSchema: z.ZodString;
/** The route value of an Ask on the chat service's request queue (the attribute name is the queue's, `SLACK_ROUTE_ATTRIBUTE`). */
export declare const SLACK_ROUTE_ASK: "ask";
export declare const ASK_ROUTE_ATTRIBUTE_NAME: "agentxRoute";
export declare function askRouteAttributes(): Record<string, {
    DataType: "String";
    StringValue: string;
}>;
export declare function isAskRoute(attributes: Readonly<Record<string, {
    StringValue?: string | undefined;
}>> | undefined): boolean;
/** Which audiences the queue can carry: a Slack question has its own thread route, so the queue's Ask is the web's and Linear's. */
export declare const ASK_QUEUE_AUDIENCES: readonly ["web", "linear"];
/** The queue body of one Ask. The question travels here (and is not stored in the broker's table while it waits). */
export declare const AskQueueMessageSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    eventId: z.ZodString;
    ask: z.ZodObject<{
        orgId: z.ZodString;
        sessionId: z.ZodString;
        askId: z.ZodString;
        audience: z.ZodEnum<{
            linear: "linear";
            web: "web";
        }>;
    }, z.core.$strict>;
    text: z.ZodString;
    receivedAt: z.ZodString;
}, z.core.$strict>;
export type AskQueueMessage = z.infer<typeof AskQueueMessageSchema>;
/** Names an Ask for the service's calls. The broker holds the Ask (its asker, audience and task); the service can name only an Ask the broker made. */
export declare const AskRefSchema: z.ZodObject<{
    orgId: z.ZodString;
    sessionId: z.ZodString;
    askId: z.ZodString;
}, z.core.$strict>;
export type AskRef = z.infer<typeof AskRefSchema>;
/** `POST /v1/service/asks/turn`: the context of one Ask, built now for its audience and its asker's level now. */
export declare const AskTurnRequestSchema: z.ZodObject<{
    orgId: z.ZodString;
    sessionId: z.ZodString;
    askId: z.ZodString;
}, z.core.$strict>;
export declare const AskTurnResultSchema: z.ZodObject<{
    workspaceId: z.ZodString;
    orchestratorInstructions: z.ZodString;
    taskContext: z.ZodString;
}, z.core.$strict>;
export type AskTurnResult = z.infer<typeof AskTurnResultSchema>;
/** `POST /v1/service/asks/model-access`: the key for the turn, as a Slack turn's, for the Ask's project and its asker. */
export declare const AskModelAccessRequestSchema: z.ZodObject<{
    orgId: z.ZodString;
    sessionId: z.ZodString;
    askId: z.ZodString;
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
/** `POST /v1/service/asks/answered`: the answer (or that there is none). A repeat of an outcome already recorded answers the same and writes nothing. */
export declare const ASK_ANSWER_MAX_CHARS = 8000;
export declare const AskAnsweredRequestSchema: z.ZodObject<{
    orgId: z.ZodString;
    sessionId: z.ZodString;
    askId: z.ZodString;
    outcome: z.ZodEnum<{
        FAILED: "FAILED";
        ANSWERED: "ANSWERED";
    }>;
    text: z.ZodOptional<z.ZodString>;
    question: z.ZodOptional<z.ZodString>;
    contextBytes: z.ZodOptional<z.ZodNumber>;
    model: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AskAnsweredRequest = z.infer<typeof AskAnsweredRequestSchema>;
/** What the asker reads back: where the Ask is, and its answer once there is one (web only; shown with `ASK_ANSWER_LABEL`). */
export declare const ASK_REQUEST_STATES: readonly ["queued", "answered", "failed"];
export declare const AskStatusSchema: z.ZodObject<{
    askId: z.ZodString;
    state: z.ZodEnum<{
        failed: "failed";
        queued: "queued";
        answered: "answered";
    }>;
    answer: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AskStatus = z.infer<typeof AskStatusSchema>;
/** The web app reads an Ask's status with this (a newer server's extra fields and states do not break an older page). */
export declare const AskStatusReaderSchema: z.ZodType<{
    askId: string;
    state: "unknown" | "failed" | "queued" | "answered";
    answer?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    askId: string;
    state: "unknown" | "failed" | "queued" | "answered";
    answer?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
/** The rules the turn's context starts with. The text below them is data; the person who wants the agent to act is pointed to "Tell the agent". */
export declare const ASK_TURN_RULES: string;
