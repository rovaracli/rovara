export declare const PLAN_UNREADABLE_CATEGORIES: readonly ["e2e-shape", "checks-shape", "claims-shape", "too-long", "wrong-e2e-version", "work-breakdown", "other"];
export type PlanUnreadableCategory = (typeof PLAN_UNREADABLE_CATEGORIES)[number];
/** What the owner is told when a plan could not be read: one fixed sentence per category, never the validator's words. */
export declare const PLAN_UNREADABLE_SENTENCES: Readonly<Record<PlanUnreadableCategory, string>>;
/**
 * The category of an unreadable plan, from the fixed field words the validator puts at the start of each problem (its
 * `<subject>: <field> <problem>` form) and from the broker's own fixed sentences (too long, version not offered, ordered work, the task graph's checks), never from the model's own text. Several categories: the most telling one wins.
 */
export declare function planUnreadableCategory(errors: readonly string[]): PlanUnreadableCategory;
/** What was wrong with a planner's answer, as the worker found it on one try. */
export interface PlanTryProblems {
    /** The reader's problems with the answer's shape (empty when it read). */
    readErrors: readonly string[];
    /** How many places the plan cites code that does not match the files. */
    citationIssues: number;
    /** The answer is longer than the limit. */
    tooLong: boolean;
}
/** The reasons a try failed, in plain words, most telling first. Empty when nothing was wrong. */
export declare function planTryReasons(problems: PlanTryProblems): string[];
/** The line the activity feed says when the planner is asked once more: the reason, and that this is the one more try. */
export declare const planAskedAgainLine: (problems: PlanTryProblems) => string;
/** The line the activity feed says when that one more try failed too: the reason, and that Rovara stops asking the agent in this step. */
export declare const planGaveUpLine: (problems: PlanTryProblems) => string;
