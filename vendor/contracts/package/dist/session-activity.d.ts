import { z } from "zod";
/** The most events one page of activity holds. */
export declare const SESSION_ACTIVITY_PAGE_MAX = 200;
/** The most steps (worker operations) a task's activity lists. */
export declare const SESSION_ACTIVITY_OPERATIONS_MAX = 200;
/** The longest text an item keeps (a message, a tool's arguments or result). A client may show less. */
export declare const SESSION_ACTIVITY_TEXT_MAX = 4000;
/** One step of the task: one worker operation, in the order the task ran them. */
export declare const SessionActivityOperationSchema: z.ZodObject<{
    operationId: z.ZodString;
    kind: z.ZodString;
    step: z.ZodOptional<z.ZodString>;
    name: z.ZodOptional<z.ZodString>;
    status: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>;
export type SessionActivityOperation = z.infer<typeof SessionActivityOperationSchema>;
export declare function activityStepName(kind: string, workflowMode: unknown): string | undefined;
/** One saved event, as the worker sent it. `sequence` counts from 1 within its operation. */
export declare const SessionActivityEventSchema: z.ZodObject<{
    operationId: z.ZodString;
    sequence: z.ZodNumber;
    type: z.ZodString;
    timestamp: z.ZodString;
    payload: z.ZodUnknown;
}, z.core.$strict>;
export type SessionActivityEvent = z.infer<typeof SessionActivityEventSchema>;
/**
 * A page of a task's activity (`GET /v1/app/sessions/<id>/activity?after=<cursor>`): every step so far, the events after the cursor, oldest first, and the cursor to ask from next.
 * `active` is whether more may come (a step is running or the session has not ended): a client stops asking when it is false.
 */
export declare const SessionActivityPageSchema: z.ZodObject<{
    operations: z.ZodArray<z.ZodObject<{
        operationId: z.ZodString;
        kind: z.ZodString;
        step: z.ZodOptional<z.ZodString>;
        name: z.ZodOptional<z.ZodString>;
        status: z.ZodString;
        createdAt: z.ZodString;
    }, z.core.$strict>>;
    events: z.ZodArray<z.ZodObject<{
        operationId: z.ZodString;
        sequence: z.ZodNumber;
        type: z.ZodString;
        timestamp: z.ZodString;
        payload: z.ZodUnknown;
    }, z.core.$strict>>;
    cursor: z.ZodOptional<z.ZodString>;
    active: z.ZodBoolean;
}, z.core.$strict>;
export type SessionActivityPage = z.infer<typeof SessionActivityPageSchema>;
interface ItemBase {
    operationId: string;
    sequence: number;
    at: string;
}
/** One thing to show. `step` starts each operation; `tool` is one call, from its start to its end. */
export type SessionActivityItem = ItemBase & {
    kind: "step";
    label: string;
    name?: string;
    status?: string;
} | ItemBase & {
    kind: "message";
    role: "assistant" | "user";
    text: string;
    thinking?: string;
    model?: string;
} | ItemBase & {
    kind: "tool";
    toolCallId: string;
    name: string;
    args: string;
    status: "running" | "done" | "failed";
    result?: string;
    durationMs?: number;
} | ItemBase & {
    kind: "note" | "retry" | "compaction" | "error" | "status";
    text: string;
};
/** `value` cut to `max` characters, ending in an ellipsis when it was cut. */
export declare function clipActivityText(value: string, max?: number): string;
/**
 * The items to show for a task's events so far, oldest first. Each operation starts with a `step` item (its label from `operations`, when it is listed). A client that polls keeps every
 * event it has read and calls this again with all of them: the items are rebuilt, so a tool that has since ended shows as ended.
 */
export declare function sessionActivityView(events: readonly SessionActivityEvent[], operations?: readonly SessionActivityOperation[]): SessionActivityItem[];
export {};
