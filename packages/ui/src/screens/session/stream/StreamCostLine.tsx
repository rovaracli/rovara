import { Text } from "@mantine/core";
import { estimateWords, isPricedFromPlanText, limitWords, microsOfUsd, planEstimateWords, spentWords, taskMoneyValue, taskMoneyWords, type TaskMoneyV1 } from "@agentx/contracts/web";

/** The task's own estimate, as the plan carried it (dollars). */
export interface CostEstimate { lowUsd?: number | undefined; highUsd?: number | undefined; runLimitUsd?: number | undefined }

/**
 * "usually about $0.50, up to $2.00" (the owner's wording: the usual cost, then the most it should cost): the low end to the nearest cent, the high end rounded up, so the range never promises less than the
 * estimate. Rovara serves a low and a high end, not a median and a 90th percentile, so they stand in for them. Both ends equal reads "about $2.00".
 */
export function usuallyUpToWords(lowMicros: number, highMicros: number): string {
 if (lowMicros >= highMicros) return estimateWords(highMicros, highMicros);
 return "usually about " + spentWords(lowMicros) + ", up to " + estimateWords(highMicros, highMicros).replace(/^about /u, "");
}
/** The estimate of the plan as dollars, in the same words. */
export function estimateRange(estimate: CostEstimate | undefined): string | undefined {
 if (estimate?.lowUsd === undefined || estimate.highUsd === undefined) return undefined;
 const low = microsOfUsd(estimate.lowUsd), high = microsOfUsd(estimate.highUsd);
 if (Number.isNaN(low) || Number.isNaN(high)) return undefined;
 return usuallyUpToWords(Math.min(low, high), Math.max(low, high));
}

/**
 * The one cost line on the task page: what the task has spent so far (the words every task screen uses), its limit, and the estimate Rovara gave when the plan was approved.
 * Only facts Rovara served are told; a part that was not served is left out. Undefined when nothing was served.
 */
export function costLine(money: TaskMoneyV1 | undefined, estimate: CostEstimate | undefined, planApproved = true, planning = false, limitStopped = false): string | undefined {
 const limit = limitOf(money, estimate), range = estimateRange(estimate);
 if (money === undefined && limit === undefined && range === undefined) return undefined;
 // While a Full task is still planning, the number Rovara holds is not the limit the task will work under, so the line says when the limit is set and never shows that number.
 const limitPart = planning ? LIMIT_AFTER_PLANNING_WORDS : limit === undefined ? undefined : planApproved ? "limit " + limit : LIMIT_WHEN_APPROVED_WORDS;
 const parts = [limitStopped ? aboutSpentWords(spentWords_(money)) : spentWords_(money), ...(limitPart === undefined ? [] : [limitPart])];
 // "Cost updating…" and "Cost unavailable" already begin with the word, so the label is not put before them.
 const lead = /^cost\b/iu.test(parts[0]!) ? "" : "Cost: ";
 return lead + parts.join(" · ") + (range === undefined ? "" : " (estimate " + range + ")");
}
/** What the line says while Code has not measured the spend. Code says "not measured" whenever it cannot prove nothing was spent (usage not booked yet, a total that moved during the read, an unreadable receipt), so it is never told as $0. */
export const SPEND_UPDATING_WORDS = "Cost updating…";
/** A spend Code proved to be zero (a real 0, not a missing figure). */
export const NOTHING_SPENT_WORDS = "$0.00 so far";
const spentWords_ = (money: TaskMoneyV1 | undefined): string => {
 if (money?.state === "unavailable" && money.spentMicros.state === "unavailable" && money.spentMicros.reason === "not_measured") return SPEND_UPDATING_WORDS;
 const words = taskMoneyWords(money);
 return words === "No spend yet" ? NOTHING_SPENT_WORDS : words;
};
/** Said for a Full task's limit until its planning is done: the same phrase as the plan card's (G1204-99), because the limit is set at the one moment, when the person approves the plan. */
export const LIMIT_AFTER_PLANNING_WORDS = "Limit set when you approve the plan";
const PLANNING_STAGES: ReadonlySet<string> = new Set(["UNDERSTAND", "PLAN", "PLAN_CRITIQUE"]);
/** Whether the task is a Full one that is still planning (before its plan is ready for review; once a plan card waits, the line says the limit is set when the plan is approved): a Quick task has no plan to approve, and a task with no workflow has none. */
export const stillPlanning = (workflow: { stage?: string | undefined; state?: string | undefined; path?: string | undefined } | undefined): boolean =>
 workflow?.stage !== undefined && PLANNING_STAGES.has(workflow.stage) && workflow.state !== "COMPLETE" && workflow.path !== "QUICK";
/**
 * A task a spending limit stopped passed its limit by what its last call cost, and the cost is booked a moment later: the spend is told as "about $0.02", at cent precision, beside a limit of "$0.01" so the figures
 * are never rounded into agreeing. Words that already say "about", "under", or that no cost is known are left as they are.
 */
export const aboutSpentWords = (words: string): string => (/^(about|under|cost unavailable|cost updating|no spend)/iu.test(words) ? words : "about " + words);
/** Before the plan is approved the task's maximum is not the task's limit (approving the plan sets it), so the page says when the limit is set rather than showing the bare maximum. */
export const LIMIT_WHEN_APPROVED_WORDS = "Limit set when you approve the plan";
const limitOf = (money: TaskMoneyV1 | undefined, estimate: CostEstimate | undefined): string | undefined => {
 const limitMicros = money === undefined ? undefined : taskMoneyValue(money.stop.taskMaximumMicros);
 return limitMicros !== undefined ? limitWords(limitMicros) : estimate?.runLimitUsd !== undefined && !Number.isNaN(microsOfUsd(estimate.runLimitUsd)) ? limitWords(microsOfUsd(estimate.runLimitUsd)) : undefined;
};
/** What an approval card says about cost, so the person sees it where they decide: "Estimate: usually about $1.00, up to $3.00 · limit $6.00". Only what was served; undefined when neither is. */
export function approvalCostLine(money: TaskMoneyV1 | undefined, estimate: CostEstimate | undefined): string | undefined {
 const limit = limitOf(money, estimate), range = estimateRange(estimate);
 if (limit === undefined && range === undefined) return undefined;
 return [range === undefined ? undefined : "Estimate: " + range, limit === undefined ? undefined : LIMIT_WHEN_APPROVED_WORDS].filter(part => part !== undefined).join(" · ");
}

/**
 * Whether a task's estimate is the plan's own price for the work still to do (Code PR 1832). The task's `runEstimateFromPlan` says so (it lives beside `runEstimate`, never inside it); the words of Code's own card or plan line
 * ("This plan: ...") say the same for a Code that does not serve the field yet.
 */
export const pricedFromPlan = (task: { runEstimateFromPlan?: true | undefined } | undefined, words: unknown): boolean => task?.runEstimateFromPlan === true || isPricedFromPlanText(words);

/** The limit line on a plan priced from its own plan: what is spent so far plus the up-to figure, which is the limit approving freezes. */
export const LIMIT_IF_APPROVED_WORDS = "Limit if you approve";
/**
 * The cost lines of a plan card whose cost is the plan's own price (`RunEstimate.pricedFromPlan`; Code's task view drops the flag, so the caller reads it from the card's words): "This plan: usually about $1.20, up to $2.80", then
 * "Limit if you approve: $4.00 (spent so far plus up to)". The limit line is told only when Code served the limit (the card's own, else the estimate's): it is never worked out here. Nothing when no figure was served (a member's card).
 */
export function planPricedCostLines(estimate: CostEstimate | undefined, served: { highUsd?: number | undefined; limitUsd?: number | undefined; /** The card's own choices state the limit: leave this line out so it is said once. */ omitLimit?: boolean | undefined }): string[] {
 const high = estimate?.highUsd ?? served.highUsd, low = estimate?.lowUsd;
 const limit = served.omitLimit === true ? undefined : served.limitUsd ?? estimate?.runLimitUsd, limitMicros = limit === undefined ? Number.NaN : microsOfUsd(limit);
 return [
  ...(high === undefined || Number.isNaN(microsOfUsd(high)) ? [] : [planEstimateWords(low === undefined || Number.isNaN(microsOfUsd(low)) ? undefined : low, high)]),
  ...(Number.isNaN(limitMicros) ? [] : [LIMIT_IF_APPROVED_WORDS + ": " + limitWords(limitMicros) + " (spent so far plus up to)"]),
 ];
}

/** The cost line under the task's title: small and quiet, so it is there without competing with the agent's work. */
export function StreamCostLine({ money, estimate, planApproved = true, planning = false, waiting = false, limitStopped = false }: { money: TaskMoneyV1 | undefined; estimate: CostEstimate | undefined; /** A spending limit stopped the task: the spend is told as "about". */ limitStopped?: boolean; /** False while a plan, requirements or design card still waits: the limit is then said to be set when the plan is approved. */ planApproved?: boolean; /** A Full task still planning: its limit is said to be set after planning. */ planning?: boolean; /** The task waits in its person's line (Code 1.21): it holds no workspace and has spent nothing, so the line says that instead of a spend Code has not measured. */ waiting?: boolean }) {
 // A task that waits in line says "nothing is spent while it waits" in its own card, so the cost line is not said a second time.
 const line = waiting ? undefined : costLine(money, estimate, planApproved, planning, limitStopped);
 return line === undefined ? null : <Text size="xs" c="dimmed" data-testid="session-cost-line">{line}</Text>;
}
