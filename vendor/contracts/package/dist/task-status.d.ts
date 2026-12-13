import { z } from "zod";
import { type TaskStatusState } from "./task-words.js";
export { TASK_STATUS_NEXT_MAX, TASK_STATUS_REASON_MAX, TaskStatusReaderSchema, taskStatusNext, taskStatusText } from "./code-api/index.js";
/**
 * JOURNEY-CODE (J14): the older status line said in the ONE status vocabulary (`STATUS_LABEL`: Working, Needs you, Waiting on someone, Done, Stopped, Queued), for the surfaces that only hold the person-free status: DM, email and the inbox.
 * A ready pull request said "Ready to merge" there while Slack said "Needs you"; a step said "Planning" where the web said "Working". Now the first words are the same on every surface, and the step or the reason follows after a colon.
 */
export declare function taskStatusInViewWords(status: {
    state: string;
    reason?: string | undefined;
}): string;
/** The states that are over: nothing more happens on the task. */
export declare const TASK_STATUS_ENDED: readonly TaskStatusState[];
/**
 * Where a task stands, as every surface says it. `reason` is a whole sentence (no codes) for `needs_you` and `failed`, and may say more for others; `next` is what happens next or what to do,
 * written for the task's owner; `nextOthers`, when present, is the same for anyone else reading (a teammate is not the one who approves). Fixed words from the broker, never task content.
 */
export declare const TaskStatusSchema: z.ZodObject<{
    state: z.ZodEnum<{
        failed: "failed";
        queued: "queued";
        checking: "checking";
        merged: "merged";
        planning: "planning";
        closed: "closed";
        needs_you: "needs_you";
        building: "building";
        understanding: "understanding";
        reviewing_design: "reviewing_design";
        paused_budget: "paused_budget";
        ready_to_merge: "ready_to_merge";
        finished_run: "finished_run";
    }>;
    reason: z.ZodOptional<z.ZodString>;
    next: z.ZodOptional<z.ZodString>;
    nextOthers: z.ZodOptional<z.ZodString>;
    retryable: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type TaskStatus = z.infer<typeof TaskStatusSchema>;
/** What a failed run's category says to a person: a cause sentence, never the code. */
export declare const FAILURE_CAUSE_WORDS: Record<string, string>;
export declare const failureCause: (category: string | undefined) => string;
/**
 * The status of a session from its plain session status, for a session whose summary was written before the status model (and for a chain or a Mac session, which have no task stage).
 * Every session status maps to one state; nothing reads as a raw code.
 */
export declare function taskStatusFromSession(summary: {
    status: string;
    lastRunFailed?: true | undefined;
    step?: string | undefined;
}, closed?: boolean): TaskStatus;
/** The status a session shows: its summary's own (`display`) when it has one, else what its plain status says. */
export declare function sessionTaskStatus(summary: {
    status: string;
    lastRunFailed?: true | undefined;
    step?: string | undefined;
    display?: unknown;
}): TaskStatus;
/** Whether a status asks a person to act now (the one "needs you" list holds it). */
export declare const statusNeedsSomeone: (status: {
    state: string;
}) => boolean;
export declare const budgetRaisers: (scopeKind: string | undefined) => string;
export declare const budgetScopeName: (scopeKind: string | undefined) => string;
/** The next step of a budget pause for the person reading: they may raise it themselves, or who can (and whether Rovara has asked them: a budget request is open). */
export declare const budgetPauseNext: (scopeKind: string | undefined, mayDecide: boolean, asked: boolean) => string;
