import { z } from "zod";
/**
 * What the owner of a task reads on the task page when its pull request was published with risk "low": how PRs this project rated low risk went in the last 30 days. Private: the broker sets it only
 * when the viewer is the task's owner, and it is never on the shared card, in a thread or on the pull request. It stays private even above ten samples.
 */
export declare const EarlyRiskSignalSchema: z.ZodObject<{
    held: z.ZodNumber;
    notHeld: z.ZodNumber;
    closedUnmerged: z.ZodNumber;
    noOutcome: z.ZodNumber;
    unreviewedMerges: z.ZodNumber;
    windowDays: z.ZodNumber;
    capped: z.ZodBoolean;
    enough: z.ZodBoolean;
}, z.core.$strip>;
export type EarlyRiskSignal = z.infer<typeof EarlyRiskSignalSchema>;
/** The score as a view carries it: one this version cannot read is left out, and the rest of the view loads. */
export declare const EarlyRiskSignalReadSchema: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
    held: number;
    notHeld: number;
    closedUnmerged: number;
    noOutcome: number;
    unreviewedMerges: number;
    windowDays: number;
    capped: boolean;
    enough: boolean;
} | undefined, unknown>>;
