// Batch B3 (Rovara Code #2231, one typed stop reason end to end): which typed stop kinds Cloud may call a spending limit. A task read's `workflow.stop.limit` (and an operation's `stopLimit`) is the stop reason's KIND, picked from
// Code's one closed list (`STOP_REASON_KINDS`, stop-reason.ts): the spending limits (`BUDGET_LIMIT_KINDS`), the pauses that are no limit (`STOP_PAUSE_KINDS`: the emergency stop, paused AI, a failed money read, a moved price) and
// `other` (a budget no customer sets). Cloud words "Stopped: spending limit" ONLY for a spending limit a customer sets:
//   - a pause kind (`install_paused`, `spend_unknown`, `spend_read_failed`, ...) is never a limit (Code's own `isBudgetStop` says no);
//   - the two stops of the company's OWN AI account (`customer_source`, `customer_source_held`) travel in the limit list but their own words say "No spending limit was reached", so they are not a limit either;
//   - `other`, and any kind this build does not know (a newer Code adds one), is generic: never read as a spending limit on a guess.
// Browser-safe: the two vendored modules import nothing but words.
import { BUDGET_LIMIT_KINDS } from "./limit-words.js";
import { isBudgetStop } from "./stop-reason.js";

/** The kinds in Code's limit list that are NOT a spending limit: the pauses of the company's own AI account (no limit was reached; an owner's or admin's Continue, or Rovara's team, ends them). */
export const OWN_AI_ACCOUNT_STOP_KINDS: readonly string[] = Object.freeze(["customer_source", "customer_source_held"]);
/** The kinds Cloud calls a spending limit: Code's limit list less the own-AI-account pauses. */
export const SPENDING_LIMIT_KINDS: readonly string[] = Object.freeze(BUDGET_LIMIT_KINDS.filter(kind => !OWN_AI_ACCOUNT_STOP_KINDS.includes(kind)));
/** Whether a typed stop kind is a spending limit a customer sets (see the head of this file). Anything else, unknown kinds included, is generic. */
export const isSpendingLimitKind = (kind: unknown): kind is string => typeof kind === "string" && isBudgetStop({ limit: kind }) && SPENDING_LIMIT_KINDS.includes(kind);
