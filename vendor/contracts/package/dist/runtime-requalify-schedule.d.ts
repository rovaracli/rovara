import { z } from "zod";
/**
 * ARGUARD: what makes the weekly renewal impossible to switch off silently. Small rows beside the renewal lock, written by the renewal's own Lambda (and, for the first,
 * by the `requalify-schedule` deploy unit):
 *  - SCHEDULE_ENABLED: the daily schedule was enabled at least once. Written once, never rewritten. With it, a schedule found DISABLED later is an error, not a quiet state.
 *  - LAST_SUCCESS: the time of the last successful renewal, rewritten by each one.
 *  - LAST_FAILURE: the time and reason code of the last renewal that did not finish, rewritten by each failure alert (the planner says "the automatic renewal last failed at ..." from it).
 * The daily check turns them into one number, the age in days of the last success (or, before any success, of the first enable), and `RuntimeRequalifyStale` alarms on it.
 */
/** Same partition key as the lock, so the renewal Lambda's existing `RUNTIME_REQUALIFY*` state grant already covers both rows. */
export declare const requalifyScheduleEnabledKey: (profileId: string) => {
    pk: string;
    sk: string;
};
export declare const requalifyLastSuccessKey: (profileId: string) => {
    pk: string;
    sk: string;
};
/** The time and fixed reason code of the last renewal that did not finish (written by its failure alert; the planner's words say when the automatic renewal last failed). */
export declare const requalifyLastFailureKey: (profileId: string) => {
    pk: string;
    sk: string;
};
export declare const RequalifyScheduleEnabledSchema: z.ZodObject<{
    entityType: z.ZodLiteral<"RUNTIME_REQUALIFY_SCHEDULE_ENABLED">;
    at: z.ZodString;
}, z.core.$strict>;
export declare const RequalifyLastSuccessSchema: z.ZodObject<{
    entityType: z.ZodLiteral<"RUNTIME_REQUALIFY_LAST_SUCCESS">;
    at: z.ZodString;
    runId: z.ZodString;
}, z.core.$strict>;
export declare const RequalifyLastFailureSchema: z.ZodObject<{
    entityType: z.ZodLiteral<"RUNTIME_REQUALIFY_LAST_FAILURE">;
    at: z.ZodString;
    runId: z.ZodString;
    reason: z.ZodString;
}, z.core.$strict>;
/** The metric the daily check emits on every scheduled run: days since the last successful renewal (since the first enable until there is one). */
export declare const REQUALIFY_AGE_METRIC = "RequalifyAgeDays";
/** `RuntimeRequalifyStale` breaches at this age. The registration lasts seven days and a renewal starts three days before the end, so six means two missed days. */
export declare const REQUALIFY_STALE_AFTER_DAYS = 6;
