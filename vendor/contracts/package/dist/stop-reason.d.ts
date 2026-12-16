/** The install's Rovara AI is paused by the operator (`ROVARA_AI_PAUSED_MESSAGE` in model-sources.ts: the same sentence, kept here so this module imports no model code). A test keeps the two equal. */
export declare const AI_PAUSED_WORDS = "Rovara's AI is paused on this install. Your work is safe; try again later or use your own AI source.";
/** The staff emergency stop (hosted admission's `install_paused`): new AI work is paused on the install. Not a spending limit, so it never says "limit" and never links to Spending limits. */
export declare const INSTALL_PAUSED_WORDS = "Rovara has paused new AI work for maintenance. Try again later.";
/** A run stopped because its spend could not be read as dollars (fails closed). */
export declare const SPEND_UNKNOWN_STOP_REASON = "Stopped: this task's spending could not be worked out";
/** A run that did not start because a read of the gateway FAILED (the pricing service did not answer). Nothing about the task's spending went wrong, so the words say nothing about spending or limits. */
export declare const SPEND_READ_FAILED_STOP_REASON = "Rovara couldn't reach its pricing service, so this run didn't start. Try again.";
/**
 * The kinds of stop that pause a run like a limit does (the run ends, Continue or Retry resumes it) but are no spending limit a customer sets: the operator's pause of Rovara AI (`ai_paused`) and the emergency stop
 * (`install_paused`), the gateway's fixed company stops (`limit_not_set`, `ai_not_confirmed`), the run's price grant no longer fitting (`price_rose`, `price_changed`), and the two money reads that fail closed
 * (`spend_unknown`, `spend_read_failed`: Rovara's side, with an incident ref).
 */
export declare const STOP_PAUSE_KINDS: readonly ["ai_paused", "install_paused", "limit_not_set", "ai_not_confirmed", "price_rose", "price_changed", "spend_unknown", "spend_read_failed"];
export type StopPauseKind = (typeof STOP_PAUSE_KINDS)[number];
/** Every kind a stop reason can name (the limits, the pauses above, and `other`: a limit no customer sets, or one this release does not know). */
export declare const STOP_REASON_KINDS: readonly ["task", "project", "org", "member", "company_day", "upkeep", "project_task", "planning", "keep_going", "rovara_allowance", "customer_source", "customer_source_held", "ai_paused", "install_paused", "limit_not_set", "ai_not_confirmed", "price_rose", "price_changed", "spend_unknown", "spend_read_failed", "other"];
export type StopReasonKind = (typeof STOP_REASON_KINDS)[number];
export declare const isStopPauseKind: (value: unknown) => value is StopPauseKind;
/**
 * Whether a run's end stopped at a budget (a spending limit, or `other`: a budget no customer sets), as opposed to a pause that is no limit (the emergency stop, paused AI, a failed money read, a moved price). A reader that treats
 * "the run had a stop" as "it reached its cap" (the design review's `stopped_at_cap`, the plan check's "stopped") asks this, so a pause is never told as a cap.
 */
export declare const isBudgetStop: (stop: {
    limit: string;
} | undefined) => boolean;
/** The words a run stopped for `kind` ends with (and the step is blocked with): a pause's own sentence, a limit's own words, or the generic budget words for any other kind. The ONE place a stop reason becomes its sentence. */
export declare const stopReasonWords: (kind: string | undefined) => string;
