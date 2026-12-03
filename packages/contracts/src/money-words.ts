// The two sentences Rovara Code says of a task's price now that each task is priced from its own plan (Code `packages/contracts/src/money-words.ts`: `planningEstimateWords` and `planEstimateWords`).
// Cloud mirrors the exact words here and `tests/web/plan-pricing-words.test.ts` pins them. When Code changes a word, change it here in the same step. Display only: no figure here is computed or enforced.

/** Code's `estimateWords(typicalUsd, upToUsd)`: "usually about $1.20, up to $2.80", or "about $3.00" when both are the same amount. The typical amount rounds to the nearest cent, the up-to amount UP. */
const codeEstimateWords = (typicalUsd: number | undefined, upToUsd: number): string => {
 const dollars = (value: number): string => "$" + value.toFixed(2);
 const cents = (value: number, direction: "nearest" | "up"): string => {
  const hundredths = Math.round(value * 1e6) / 1e4;
  return dollars((direction === "up" ? Math.ceil(hundredths) : Math.round(hundredths)) / 100);
 };
 const upTo = cents(upToUsd, "up");
 const typical = typicalUsd === undefined ? undefined : cents(Math.min(typicalUsd, upToUsd), "nearest");
 return typical === undefined || typical === upTo ? "about " + upTo : "usually about " + typical + ", up to " + upTo;
};

/** What Start says of a Full task, which commits only to its planning stages (Code `planningEstimateWords`): "Planning: up to about $0.60". */
export const planningEstimateWords = (upToUsd: number): string => "Planning: up to " + codeEstimateWords(undefined, upToUsd);

/** What the plan card says once the plan exists (Code `planEstimateWords`): "This plan: usually about $1.20, up to $2.80", or "This plan: about $3.00". */
export const planEstimateWords = (typicalUsd: number | undefined, upToUsd: number): string => "This plan: " + codeEstimateWords(typicalUsd, upToUsd);

/** The line under a Full task's planning figure at Start. */
export const PLANNING_REST_LINE = "The rest is priced from the plan, before any code changes.";

/** How the plan card's cost is marked as the plan's own price: the start of Code's `planEstimateWords`. Code's task view drops `RunEstimate.pricedFromPlan`, so the card's words are what Cloud reads it from. */
export const PLAN_PRICED_MARK = "This plan: ";
/** Whether a piece of Code's card or plan text carries the plan's own price ("Builds in 20 to 45 minutes, This plan: usually about $1.20, up to $2.80, and opens a pull request"). */
export const isPricedFromPlanText = (text: unknown): boolean => typeof text === "string" && text.includes(PLAN_PRICED_MARK);
