import { z } from "zod";
/** A run's limit is its estimate's high end times this. */
export declare const RUN_LIMIT_MULTIPLIER = 2;
/** The least a task's limit is, in dollars, whatever its estimate says: a tiny estimate never leaves a task a limit it cannot finish a retry under. */
export declare const TASK_LIMIT_FLOOR_USD = 1;
/** The most a single run may be limited to, whoever approves it. */
export declare const MAX_RUN_LIMIT_USD = 1000;
export interface RunEstimateRange {
    lowUsd: number;
    highUsd: number;
}
/** The estimate words every surface says: the one function in money-words.ts ("usually about $1.20, up to $2.80"), kept under this name for the plan card and the plan one-screen. */
export declare const estimateMoneyWords: (typicalUsd: number | undefined, upToUsd: number) => string;
/** The longest time an estimate of a task's duration may show, in minutes: a task that sat waiting for a person is counted as no more than this. */
export declare const RUN_MINUTES_MAX = 480;
/**
 * Rovara Code version 2 (Plan 6 Task 7): the expected time from the task's start to its pull request, in minutes, from the project's recent tasks or, with too little
 * history, the defaults (`basis`). An estimate for a person to read, never a limit.
 */
export declare const RunMinutesSchema: z.ZodObject<{
    low: z.ZodNumber;
    high: z.ZodNumber;
    basis: z.ZodEnum<{
        default: "default";
        history: "history";
    }>;
    samples: z.ZodNumber;
}, z.core.$strict>;
export type RunMinutes = z.infer<typeof RunMinutesSchema>;
/** A run's expected cost and the limits that follow from it (Task 34); `basis` says whether the range came from the org's own runs or the default. `minutes` is Plan 6's time estimate, on version 2 tasks only. */
export declare const RunEstimateSchema: z.ZodObject<{
    lowUsd: z.ZodNumber;
    highUsd: z.ZodNumber;
    runLimitUsd: z.ZodNumber;
    stopAtUsd: z.ZodNumber;
    basis: z.ZodEnum<{
        default: "default";
        history: "history";
    }>;
    samples: z.ZodNumber;
    minutes: z.ZodOptional<z.ZodObject<{
        low: z.ZodNumber;
        high: z.ZodNumber;
        basis: z.ZodEnum<{
            default: "default";
            history: "history";
        }>;
        samples: z.ZodNumber;
    }, z.core.$strict>>;
    updatedAfterPlanning: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type RunEstimate = z.infer<typeof RunEstimateSchema>;
/** Decision journey slice 2: whether approving a coding plan sets a higher run limit than the task has (or its first one). Such an approval is taken only with the limit acknowledged. */
export declare const runLimitRaises: (currentUsd: number | undefined, proposedUsd: number) => boolean;
/**
 * An amount of US dollars as a person reads it in a run limit: whole dollars without cents ("$12"), cents with two places ("$2.50"), and any finer amount exactly as it is
 * ("$2.125"), so the figure shown is never a rounded version of the one that is set. A run limit is whole dollars unless the start asked for a lower, fractional one.
 */
export declare const formatRunLimitUsd: (usd: number) => string;
/**
 * 0.5.11 (QA6-12b): the words every surface that is not the web page shows before a coding plan's approval raises the run limit, exactly: "This raises the run limit from $A to $B".
 * This replaces slice 2's rule that Slack and tools could not show the limit and so were sent to the card: they show it, and the approval carries it.
 */
export declare const runLimitRaiseText: (currentUsd: number, proposedUsd: number) => string;
/**
 * A plan whose up-to figure is above this many dollars is approved only by a company owner or admin (owner decision 2026-12-03, "Confirm above $25"). The card says so plainly; a plain approver who tries is refused in `PLAN_NEEDS_ADMIN_WORDS`.
 * At this figure or below, approval works as it always did.
 */
export declare const PLAN_CONFIRM_ABOVE_USD = 25;
export declare const PLAN_NEEDS_ADMIN_WORDS: string;
/** What the card says of such a plan, for a person who may see money (the figure) and for one who may not (the rule alone). */
export declare const planNeedsAdminWords: (showMoney: boolean) => string;
/** Whether a plan's up-to figure needs an owner or admin to approve it. */
export declare const planNeedsAdmin: (upToUsd: number | undefined) => boolean;
/** How the words a workflow blocks with begin when approving its plan needs a higher tier to accept the run limit (Task 34). */
export declare const RUN_LIMIT_BLOCK_PREFIX = "This plan's run limit is $";
/**
 * Owner decision 3 (option E): when the project or an agent's owner pays, the plan waits for the person who may accept the run limit, in these words. The block
 * is still a run-limit block (`isRunLimitBlockReason`), which only that person's approval of the request lifts.
 */
export declare const RUN_LIMIT_WAITING_PREFIXES: readonly ["Waiting for a project maintainer to accept the $", "Waiting for the agent's owner to accept the $"];
export declare const runLimitWaitingText: (runLimitUsd: number, waitingFor: "project_maintainer" | "agent_owner") => string;
/** Whether a workflow's block reason is the wait for a run limit's acceptance, in either set of words. */
export declare const isRunLimitBlockReason: (reason: string | undefined) => boolean;
/**
 * The words the workflow blocks with when the approver may not accept the run limit: who has to approve and, only when a request was actually made, that it
 * has been asked for.
 */
export declare const runLimitBlockText: (runLimitUsd: number, needs: "maintainer" | "admin", asked?: boolean) => string;
/**
 * The subject a plan's `run_limit` request (the one that resumes coding) keeps its one-open-request slot under: apart from the task's other `run_limit`
 * request, which resumes nothing. The broker makes it, and the task view looks for the open one by it.
 */
export declare const planRunLimitSubject: (taskId: string) => string;
/** The limit on a workflow task's planning phase, before a plan is approved. */
export declare const DEFAULT_PLANNING_LIMIT_USD: {
    readonly QUICK: 2;
    readonly FULL: 6;
};
/** Estimates come from the last `ESTIMATE_HISTORY_SIZE` runs once there are `ESTIMATE_MIN_SAMPLES` of them. */
export declare const ESTIMATE_HISTORY_SIZE = 20;
export declare const ESTIMATE_MIN_SAMPLES = 5;
