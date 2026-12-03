import { Text } from "@mantine/core";
import { estimateWords, limitWords, microsOfUsd, spentWords, taskMoneyValue, taskMoneyWords, type TaskMoneyV1 } from "@agentx/contracts/web";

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
export function costLine(money: TaskMoneyV1 | undefined, estimate: CostEstimate | undefined, planApproved = true): string | undefined {
 const limit = limitOf(money, estimate), range = estimateRange(estimate);
 if (money === undefined && limit === undefined && range === undefined) return undefined;
 const parts = [taskMoneyWords(money), ...(limit === undefined ? [] : [planApproved ? "limit " + limit : LIMIT_WHEN_APPROVED_WORDS])];
 return "Cost: " + parts.join(" · ") + (range === undefined ? "" : " (estimate " + range + ")");
}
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

/** The cost line under the task's title: small and quiet, so it is there without competing with the agent's work. */
export function StreamCostLine({ money, estimate, planApproved = true }: { money: TaskMoneyV1 | undefined; estimate: CostEstimate | undefined; /** False while a plan, requirements or design card still waits: the limit is then said to be set when the plan is approved. */ planApproved?: boolean }) {
 const line = costLine(money, estimate, planApproved);
 return line === undefined ? null : <Text size="xs" c="dimmed" data-testid="session-cost-line">{line}</Text>;
}
