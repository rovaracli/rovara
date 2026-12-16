/**
 * Task 16: what a task says when its AI budget ran out and the limit is not named (an agent's, a chain's or a testing allowance, or a refusal that does not say which); the broker reads the category from it.
 * A refusal that names its limit ends with that limit's own words (`budgetExhaustedWords`); which limit stopped a run travels as a typed `stop` (budget-stop.ts), never read back out of these words.
 */
export declare const BUDGET_EXHAUSTED_FAILURE_MESSAGE = "Stopped: the AI budget for this task ran out. Raise the budget and choose Continue to resume.";
/**
 * Lead 4 TA12: which limit a stopped run reached. The first four are the gateway's refusals (Key= task, Project= project month, Team= company month, User= the person's month); `company_day` is the install's
 * own day limit. W-STOP adds `upkeep` (nightly upkeep's own monthly limit, the gateway's `Upkeep=` refusal) and `project_task` (the project's per-task limit, which lowers the task cap: the broker's own stop, worded the same
 * when a start is refused and when a run is stopped). Fixed words only, so a customer can tell which limit and what to do, never a figure of ours.
 */
export declare const BUDGET_LIMIT_KINDS: readonly ["task", "project", "org", "member", "company_day", "upkeep", "project_task", "planning", "keep_going", "rovara_allowance", "customer_source", "customer_source_held"];
export type BudgetLimitKind = typeof BUDGET_LIMIT_KINDS[number];
/** AI-ALLOWANCE 1214: what a task paused at the company's used-up Rovara AI allowance says on the task page, Today, Slack and Linear. */
export declare const ROVARA_AI_ALLOWANCE_STOP_WORDS = "Stopped: your company has used its Rovara AI allowance. The work so far is kept. Connect your own AI key in Admin, Models and spending, then choose Continue to resume.";
/** The project's per-task limit, in one sentence for the start's refusal and the run's stop alike (the words the start's refusal has always had). */
export declare const PROJECT_TASK_CAP_WORDS = "This task has reached its project's per-task spending limit. A project admin, or a company owner or admin, can raise it in the project's settings.";
/** The words a run stopped at `limit` ends with; any other scope (an agent's, a chain's, a testing allowance) or none: the generic words. */
export declare const budgetExhaustedWords: (limit: string | undefined) => string;
