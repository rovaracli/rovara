// The task ceiling (owner decisions 2026-12-06, "cost controls"): ONE flat per-task figure that replaces "twice the estimate". A task starts with the ceiling, an approved plan whose up-to figure is higher raises that task's
// limit to twice the up-to figure, and a stop at the limit is a question to a person ("Keep going?"), never a dead end. The ceiling itself is DATA: the project's per-task setting (`model_budget_usd`), or the company's default,
// or, with neither set, the bootstrap below. Pure and browser-safe: nothing here reads a store, every function takes the facts it needs.
import { MAX_RUN_LIMIT_USD } from "./run-estimate.js";
/** The ceiling a task has when neither its project nor its company has set one (decision 2: a bootstrap, never a figure the code enforces beside the data). */
export const TASK_CEILING_BOOTSTRAP_USD = 10;
/** An approved plan whose up-to figure is above the task's limit raises the limit to this many times the up-to figure (decision 3). */
export const PLAN_CEILING_MULTIPLE = 2;
/** "Keep going" adds this share of the task's ceiling, never less than `KEEP_GOING_MIN_USD` (decision 4). */
export const KEEP_GOING_SHARE = 0.5;
export const KEEP_GOING_MIN_USD = 5;
/** Dollars rounded UP to a whole cent, with float noise taken off (a limit never says less than it is). */
export const ceilCents = (usd) => Math.ceil(Math.round(usd * 1e8) / 1e6) / 100;
const isUsd = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
/**
 * The ceiling a new task starts with, in dollars: the project's own setting, else the company's default, else the bootstrap. A figure that is not a positive amount of dollars is no setting (the next one stands), and a ceiling is never
 * above the hard maximum a run may have.
 */
export function taskCeilingUsd(settings = {}) {
    for (const candidate of [settings.projectUsd, settings.companyUsd])
        if (isUsd(candidate) && candidate > 0)
            return Math.min(MAX_RUN_LIMIT_USD, ceilCents(candidate));
    return TASK_CEILING_BOOTSTRAP_USD;
}
/**
 * The limit a task has once its plan is approved (decision 3): what it has already, or twice the plan's up-to figure when that is higher, never above `maximumUsd` (the install's safety net) nor the hard maximum. The limit is
 * never lowered by an approval, so what a person already allowed stays.
 */
export function limitAfterPlanApproval(input) {
    const raised = isUsd(input.upToUsd) ? ceilCents(input.upToUsd * PLAN_CEILING_MULTIPLE) : 0;
    return Math.min(Math.max(input.currentLimitUsd, raised), input.maximumUsd ?? Infinity, Math.max(input.currentLimitUsd, MAX_RUN_LIMIT_USD));
}
/** What "Keep going" adds, in dollars: half the task's ceiling, at least $5 (decision 4). */
export const keepGoingMoreUsd = (ceilingUsd) => Math.max(KEEP_GOING_MIN_USD, ceilCents(ceilingUsd * KEEP_GOING_SHARE));
/** @deprecated Part of the withdrawn admin rule (D4 final); kept for one version, Cloud imports it. */
export const KEEP_GOING_OWNER_MULTIPLE = 2;
/**
 * @deprecated Withdrawn by D4 (final): nobody past the company's per-task maximum, and no admin path. Kept unchanged for one version because Cloud imports it (`company-settings.ts`, `ai-spend-routes.ts`); no Code path calls it.
 * Remove at the next contract bump.
 */
export function keepGoingAnswerer(input) {
    const ceiling = input.limitUsd - input.addedUsd;
    return input.limitUsd + input.moreUsd <= ceiling * KEEP_GOING_OWNER_MULTIPLE + 1e-9 ? "task_owner" : "company_admin";
}
export const ceilingChangeDetails = (facts) => ({
    scope: facts.scope, ...(facts.project === undefined ? {} : { project: facts.project }), beforeUsd: facts.beforeUsd, afterUsd: facts.afterUsd,
});
