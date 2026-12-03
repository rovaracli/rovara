import { limitWords, spentWords, taskMoneyValue, type MoneyLimitScope, type TaskMoneyV1 } from "@agentx/contracts/web";
import { viewerTime } from "../../design/viewer-time.js";
import type { TaskBudgetPauseEvidence } from "./TaskBudgetPauseView.js";

/** The monthly limits a person can raise, and how the pause card names whose limit it was. */
const MONTHLY: Partial<Record<MoneyLimitScope, string>> = { company_month: "your company", project_month: "this project", person_month: "this member" };
/** Where each is raised: the company's monthly limit is set in AI and spending, a project's or a person's on Spending limits. */
const WHERE: Partial<Record<MoneyLimitScope, string>> = { company_month: "/app/admin/ai-spending", project_month: "/app/admin/money/limits", person_month: "/app/admin/money/limits" };

/** When the limit starts again, in the viewer's own time and zone: "7:00 PM your time on December 3". */
const resetWords = (iso: string | undefined): string | undefined => {
 const at = iso === undefined ? Number.NaN : Date.parse(iso);
 return Number.isNaN(at) ? undefined : viewerTime(at, { hour: "numeric", minute: "2-digit" }) + " your time on " + viewerTime(at, { month: "long", day: "numeric" });
};

/**
 * What the pause card says about a task that waits for money. When Code's own read says a monthly limit is the one that binds, the card names whose limit it is
 * and gives the task's cost so far, the limit and when it resets, and says where an administrator raises it. Otherwise it carries Code's own words for the pause
 * (never an invented reason).
 */
export function budgetPauseEvidence(input: { scope: string; message?: string | undefined; money?: TaskMoneyV1 | undefined; admin: boolean }): { evidence: TaskBudgetPauseEvidence; raiseAt: string | undefined } {
 const stop = input.money?.stop, binding = stop === undefined ? undefined : taskMoneyValue(stop.bindingScope);
 const owner = binding === undefined || binding === null ? undefined : MONTHLY[binding];
 if (stop === undefined || binding === undefined || binding === null || owner === undefined) {
  return { evidence: { kind: "generic_pause", detail: input.message ?? "Paused: this task needs more AI budget (" + input.scope + ")." }, raiseAt: undefined };
 }
 const limit = stop.limits.find(row => row.scope === binding), maximum = limit === undefined ? undefined : taskMoneyValue(limit.maximumMicros);
 const spent = input.money === undefined ? undefined : taskMoneyValue(input.money.spentMicros), reset = limit === undefined ? undefined : resetWords(taskMoneyValue(limit.resetAt));
 return {
  evidence: {
   kind: "monthly_limit_refusal", scope: owner,
   ...(spent === undefined ? {} : { cost: spentWords(spent) + " spent on this task so far" }),
   // A company or project limit is the company's figure: only an administrator sees it. A member sees their own task's cost and their own monthly limit.
   ...(maximum === undefined || (!input.admin && binding !== "person_month") ? {} : { allowance: limitWords(maximum) + " a month" }),
   ...(reset === undefined ? {} : { reset: "The limit starts again at " + reset }),
  },
  raiseAt: WHERE[binding],
 };
}
