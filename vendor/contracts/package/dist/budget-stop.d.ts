import { z } from "zod";
/** B3: every kind a stop reason names (stop-reason.ts): the spending limits, the pauses that are no limit, and `other`. The field keeps its W-STOP name `limit`, so every reader and record of it stays valid. */
export declare const STOP_LIMITS: readonly ["task", "project", "org", "member", "company_day", "upkeep", "project_task", "planning", "keep_going", "rovara_allowance", "customer_source", "customer_source_held", "ai_paused", "install_paused", "limit_not_set", "ai_not_confirmed", "price_rose", "price_changed", "spend_unknown", "spend_read_failed", "other"];
export type StopLimit = (typeof STOP_LIMITS)[number];
export declare const StopLimitSchema: z.ZodEnum<{
    other: "other";
    member: "member";
    project: "project";
    org: "org";
    planning: "planning";
    upkeep: "upkeep";
    task: "task";
    company_day: "company_day";
    project_task: "project_task";
    price_rose: "price_rose";
    keep_going: "keep_going";
    rovara_allowance: "rovara_allowance";
    customer_source: "customer_source";
    customer_source_held: "customer_source_held";
    ai_paused: "ai_paused";
    install_paused: "install_paused";
    limit_not_set: "limit_not_set";
    ai_not_confirmed: "ai_not_confirmed";
    price_changed: "price_changed";
    spend_unknown: "spend_unknown";
    spend_read_failed: "spend_read_failed";
}>;
/**
 * `overMicros`: a call on the customer's OWN key is checked after it runs (OPENROUTER-LIVE), so a limit can be passed by what that call really cost; the gateway says by how much (`error.overMicros`, spent minus the limit) and
 * the stop carries it, so the words can say it ("went $X over"). Optional and additive: a reader that does not know it reads the limit alone (and an older broker shows the generic words).
 */
export interface Stop {
    limit: StopLimit;
    overMicros?: number; /** PRICING-REVIEW-1202 PR2: what the task had spent and the limit it was held to when it stopped (micro-dollars), only for the task's own limits (`task`, `project_task`): the words then say "($4.98 spent of $5.00)". Both or neither. */
    spentMicros?: number;
    limitMicros?: number;
    /** TODAY-SPEED 1214: what the NEXT step would have cost (micro-dollars, an estimate), when the stop came from that estimate BEFORE anything was spent (the pre-call check refused a call that could carry the task past its limit). Only with the task's own figures; absent for a stop that real spend reached. */ nextMicros?: number;
}
/** The limits whose figures a person may be shown with the stop: the task's own (a company's or a person's month is not that task's to know, Z160). */
export declare const STOP_FIGURE_LIMITS: readonly StopLimit[];
/** The most an over-limit figure may be (a safe, believable bound: $1,000,000 in micro-dollars). */
export declare const STOP_OVER_MAX_MICROS = 1000000000000;
/** The stop a worker's result carries, read tolerantly: a limit this release does not know is `other` (still a stop), and anything that is not a stop with a limit is none. */
export declare function readStop(value: unknown): Stop | undefined;
/** The stop a run-side scope stands for (the model runtime's `ModelBudgetScope`): a limit a customer sets keeps its name, any other scope is `other`. */
export declare const stopLimitOfScope: (scope: string | undefined) => StopLimit;
/** The words a stop ends a run with: its limit's own, or the generic ones for `other`. */
export declare const stopWords: (stop: Stop) => string;
/**
 * The line a task held at its own spending limit says on the task page, Slack and Linear (beta 2026-12-13: "The task is blocked. Retry it, or ask for changes." never named the limit): "Stopped: reached this task's $0.10 spending limit
 * (spent $0.03)." The limit and the spend are the task's own figures (to the nearest cent; spend under half a cent says "under $0.01", never "$0.00") and are shown only to a reader who may see them (`showFigures`); anyone else, and a stop
 * with no figures, reads "Stopped: reached this task's spending limit." Planning's own allowance says so.
 */
export declare function limitStopHeadline(stop: Stop | undefined, showFigures: boolean): string;
/**
 * The words a run ends with when a call on the customer's own key passed a limit (the call is checked after it runs, so its cost was not known in advance): the task's own limit says the task went over it; the others say
 * the limit was passed by the last call. The figure is rounded UP to the cent. A limit with no such words (`other`, the install's day limit) keeps its generic words.
 */
export declare function afterSpendWords(limit: StopLimit, overMicros: number): string;
/**
 * Whether `words` are a stop's words: the current ones, or the ones written before 2026-12-13, which read a spend under half a cent as "about $0.00 spent of $0.10" (now "under $0.01 spent of $0.10"). A task blocked by the old words
 * (or a worker that still writes them) is still read as that stop, never stranded.
 */
export declare const sameStopWords: (words: string | undefined, stop: Stop, current?: string) => boolean;
/**
 * The stop a blocked workflow carries (`workflow.stop`), read tolerantly: only while the step is BLOCKED with that stop's own words (`blockReason`). A workflow that moved on, or was blocked again for another reason, has none,
 * whatever a record left behind says. Every writer and reader of the field goes through this, so a stale stop is never shown.
 */
export declare function workflowStopOf(workflow: {
    state: string;
    blockReason?: string | undefined;
    stop?: {
        limit: string;
        overMicros?: number | undefined;
        spentMicros?: number | undefined;
        limitMicros?: number | undefined;
        nextMicros?: number | undefined;
    } | undefined;
}): Stop | undefined;
/** The task-limit or planning stop of a workflow blocked by the words those stops had before the one ceiling (see `legacyStopWords`); undefined for any other block. */
export declare function legacyWorkflowStopOf(workflow: {
    state: string;
    blockReason?: string | undefined;
    stop?: {
        limit: string;
        overMicros?: number | undefined;
        spentMicros?: number | undefined;
        limitMicros?: number | undefined;
        nextMicros?: number | undefined;
    } | undefined;
}): Stop | undefined;
/** A stop's words as the sentence that follows "Rovara stopped this run.": a leading "Stopped: " is dropped (the line already says it) and the first letter is a capital. The worker writes it and the broker's check for a line already said uses it. */
export declare const stopSentence: (words: string) => string;
