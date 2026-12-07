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

/** A plan whose up-to figure is above this many dollars is approved only by a company owner or admin (Code `PLAN_CONFIRM_ABOVE_USD`, owner decision 2026-12-03). */
export const PLAN_CONFIRM_ABOVE_USD = 25;
/** What a plan card refuses a plain approver with (Code `PLAN_NEEDS_ADMIN_WORDS`, a FORBIDDEN answer): shown as it is. */
export const PLAN_NEEDS_ADMIN_WORDS = "This plan can cost more than $" + String(PLAN_CONFIRM_ABOVE_USD) + ", so only a company owner or admin can approve it. Ask one of them to approve it, or send it back.";
/** What the card says of such a plan, for a person who may see money (the figure) and for one who may not (the rule alone) (Code `planNeedsAdminWords`). */
export const planNeedsAdminWords = (showMoney: boolean): string => (showMoney ? "This plan can cost more than $" + String(PLAN_CONFIRM_ABOVE_USD) + ". Only a company owner or admin can approve it." : "This plan is large. Only a company owner or admin can approve it.");
/** The plan card's chip for it (Code `adminChips`): its label and value. */
export const WHO_APPROVES_LABEL = "Who approves";
export const WHO_APPROVES_ADMIN_VALUE = "A company owner or admin";

/**
 * The card a task waits on when it reached its limit (owner decision 2026-12-06, Code PR 1923 `KEEP_GOING_TITLE`, `keepGoingQuestion`): the question names the amount for a person who may see money, and only says more is asked for to anyone else.
 * Its buttons are Keep going (adds that amount) and Close task.
 */
export const KEEP_GOING_TITLE = "Keep going?";
export const KEEP_GOING_LABEL = "Keep going";
export const keepGoingQuestion = (moreUsd?: number): string => (moreUsd === undefined ? KEEP_GOING_TITLE + " This task reached its limit." : KEEP_GOING_TITLE + " This task reached its limit. Add $" + moreUsd.toFixed(2) + " more?");
/**
 * Past twice the task's limit only an admin answers (Code PR 1923, `task.keep_going_beyond`): a company owner, a company admin, or the project's administrator, who need not own the task. Code marks such a card with the chip
 * "Who answers" and gives the person who may not answer no Keep going button; a person who may sees the second line.
 */
export const KEEP_GOING_WHO_ANSWERS_LABEL = "Who answers";
/** The card's other chip: "Reached; $5.00 more asked" (the amount only for a person who may see money). */
export const KEEP_GOING_LIMIT_LABEL = "Task limit";
/** The line for a person who may not answer the card because the amount takes the task past twice its limit (Code's own refusal words, word for word). */
export const KEEP_GOING_NEEDS_ADMIN_WORDS = "This would take the task past twice its limit, so only a company owner or admin, or the project's administrator, can add more. Ask one of them, or close the task.";
/** The line for a person who may answer it as an admin, whether or not the task is theirs. */
export const KEEP_GOING_ADMIN_MAY_WORDS = "This task is past twice its limit. As a company owner, company admin or project admin you can allow more.";
/** What closing says to an admin who is not the task's owner: only its owner closes it; they may allow more. */
export const KEEP_GOING_ONLY_OWNER_CLOSES_WORDS = "Only the task's owner can close it. You can allow more instead.";
/** What an older Code (before Code PR 1923) says for a task whose planning used what it was allowed: the same decision under its old title. Read only, so a card from an older Code still draws; new Code never sends it. */
export const PLANNING_MORE_TITLE = "Planning needs more than expected";
export const planningMoreQuestion = (moreUsd?: number): string => PLANNING_MORE_TITLE + ": allow " + (moreUsd === undefined ? "more" : "up to $" + moreUsd.toFixed(2) + " more") + "?";
/** The planning card's two buttons (Code `DECISION_LABELS.allowMore` and `closeTask`): Approve adds one planning allowance and goes on; the reject ends the task. */
export const PLANNING_ALLOW_MORE_LABEL = "Allow more";
export const PLANNING_CLOSE_TASK_LABEL = "Close task";
