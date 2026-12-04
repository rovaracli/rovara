import type { ActionOffer } from "./task-actions.js";
import type { PhaseKey, PillView, RoleKey, StepStateKey } from "./task-words.js";
/** What Code serves: the standing of a task for the person reading it. */
export interface TaskStandingMembers {
    /** Omitted for a merged or closed task. */
    phase?: {
        key: PhaseKey;
        words: string;
    } | undefined;
    step?: {
        key: string;
        title: string;
        phase: PhaseKey;
        state: StepStateKey;
    } | undefined;
    /** The strip, in order, for this task's pipeline. */
    steps?: Array<{
        key: string;
        title: string;
        phase: PhaseKey;
        state: StepStateKey;
    }> | undefined;
    pill: PillView;
    /** Set when the pill is not "Needs you" for this reader but someone else is needed: who. */
    waitingOn?: {
        role: RoleKey;
        words: string;
    } | undefined;
    /** S1's offers for this person, unchanged: ONE actions field. */
    actions: ActionOffer[];
}
export { LooseActionOfferSchema, TaskStandingSchema as TaskStandingReaderSchema, readLooseOffers, type LooseActionOffer, type TaskStanding as TaskStandingReading } from "./code-api/index.js";
/**
 * M1 STATUS: the part of a standing a WORK-LIST ROW carries (`GET /v1/dev/tasks?detail=1` and `?involved=1`): the pill, phase, step and who it waits on for this reader, cut from the ONE standing (never worked out again). The offers (`actions`)
 * and the strip (`steps`) stay the task read's: a list of rows must not carry each task's moves, and the strip is drawn on the task's own page. Its reader is the package's `TaskRowStandingSchema`.
 */
export declare function rowStandingOf(standing: TaskStandingMembers): Pick<TaskStandingMembers, "pill" | "phase" | "step" | "waitingOn">;
