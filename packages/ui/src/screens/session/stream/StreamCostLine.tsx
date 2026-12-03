import { Text } from "@mantine/core";
import { estimateWords, limitWords, microsOfUsd, spentWords, taskMoneyValue, taskMoneyWords, type TaskMoneyV1 } from "@agentx/contracts/web";

/** The task's own estimate, as the plan carried it (dollars). */
export interface CostEstimate { lowUsd?: number | undefined; highUsd?: number | undefined; runLimitUsd?: number | undefined }

/** "usually about $0.50, up to $2.00": the low end to the nearest cent, the high end rounded up, so the range never promises less than the estimate. */
export function estimateRange(estimate: CostEstimate | undefined): string | undefined {
 if (estimate?.lowUsd === undefined || estimate.highUsd === undefined) return undefined;
 const low = microsOfUsd(estimate.lowUsd), high = microsOfUsd(estimate.highUsd);
 if (Number.isNaN(low) || Number.isNaN(high)) return undefined;
 return "usually about " + spentWords(Math.min(low, high)) + ", up to " + estimateWords(high, high).replace(/^about /u, "");
}

/**
 * The one cost line on the task page: what the task has spent so far (the words every task screen uses), its limit, and the estimate Rovara gave when the plan was approved.
 * Only facts Rovara served are told; a part that was not served is left out. Undefined when nothing was served.
 */
export function costLine(money: TaskMoneyV1 | undefined, estimate: CostEstimate | undefined): string | undefined {
 const limitMicros = money === undefined ? undefined : taskMoneyValue(money.stop.taskMaximumMicros);
 const limit = limitMicros !== undefined ? limitWords(limitMicros) : estimate?.runLimitUsd !== undefined && !Number.isNaN(microsOfUsd(estimate.runLimitUsd)) ? limitWords(microsOfUsd(estimate.runLimitUsd)) : undefined;
 const range = estimateRange(estimate);
 if (money === undefined && limit === undefined && range === undefined) return undefined;
 const parts = [taskMoneyWords(money), ...(limit === undefined ? [] : ["limit " + limit])];
 return "Cost: " + parts.join(" · ") + (range === undefined ? "" : " (estimate " + range + ")");
}

/** The cost line under the task's title: small and quiet, so it is there without competing with the agent's work. */
export function StreamCostLine({ money, estimate }: { money: TaskMoneyV1 | undefined; estimate: CostEstimate | undefined }) {
 const line = costLine(money, estimate);
 return line === undefined ? null : <Text size="xs" c="dimmed" data-testid="session-cost-line">{line}</Text>;
}
