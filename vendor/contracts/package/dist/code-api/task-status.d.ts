import { z } from "zod";
/** The states the status serves today (a newer Code may add one: read `state` as a string). */
export declare const TASK_STATUS_STATES: readonly ["understanding", "planning", "reviewing_design", "building", "checking", "needs_you", "paused_budget", "ready_to_merge", "merged", "closed", "failed", "finished_run", "queued"];
export type TaskStatusState = (typeof TASK_STATUS_STATES)[number];
/** The one human word of each state. `needs_you` and `failed` are followed by ": <reason>" (`taskStatusText`). */
export declare const TASK_STATUS_WORDS: Readonly<Record<TaskStatusState, string>>;
export declare const TASK_STATUS_REASON_MAX = 200;
export declare const TASK_STATUS_NEXT_MAX = 400;
/** The status as a client reads it: a state kept as a plain string, an optional reason and next steps; unknown members pass through. Nothing is transformed. */
export declare const TaskStatusReaderSchema: z.ZodObject<{
    state: z.ZodString;
    reason: z.ZodOptional<z.ZodString>;
    next: z.ZodOptional<z.ZodString>;
    nextOthers: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export type TaskStatusReading = z.infer<typeof TaskStatusReaderSchema>;
/** "Needs you: the checks didn't pass", "Stopped: the repository would not clone", "Building", ... The one line every surface shows. A state this build does not know reads "Status unavailable". */
export declare function taskStatusText(status: {
    state: string;
    reason?: string | undefined;
}): string;
/** The next step for one reader: the owner's words, or `nextOthers` for anyone else when it is set. */
export declare function taskStatusNext(status: {
    next?: string | undefined;
    nextOthers?: string | undefined;
}, owner: boolean): string | undefined;
