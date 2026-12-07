/** The ceiling a task has when neither its project nor its company has set one (decision 2: a bootstrap, never a figure the code enforces beside the data). */
export declare const TASK_CEILING_BOOTSTRAP_USD = 10;
/** An approved plan whose up-to figure is above the task's limit raises the limit to this many times the up-to figure (decision 3). */
export declare const PLAN_CEILING_MULTIPLE = 2;
/** "Keep going" adds this share of the task's ceiling, never less than `KEEP_GOING_MIN_USD` (decision 4). */
export declare const KEEP_GOING_SHARE = 0.5;
export declare const KEEP_GOING_MIN_USD = 5;
/** Dollars rounded UP to a whole cent, with float noise taken off (a limit never says less than it is). */
export declare const ceilCents: (usd: number) => number;
/**
 * The ceiling a new task starts with, in dollars: the project's own setting, else the company's default, else the bootstrap. A figure that is not a positive amount of dollars is no setting (the next one stands), and a ceiling is never
 * above the hard maximum a run may have.
 */
export declare function taskCeilingUsd(settings?: {
    projectUsd?: number | null | undefined;
    companyUsd?: number | null | undefined;
}): number;
/**
 * The limit a task has once its plan is approved (decision 3): what it has already, or twice the plan's up-to figure when that is higher, never above `maximumUsd` (the install's safety net) nor the hard maximum. The limit is
 * never lowered by an approval, so what a person already allowed stays.
 */
export declare function limitAfterPlanApproval(input: {
    currentLimitUsd: number;
    upToUsd: number;
    maximumUsd?: number | undefined;
}): number;
/** What "Keep going" adds, in dollars: half the task's ceiling, at least $5 (decision 4). */
export declare const keepGoingMoreUsd: (ceilingUsd: number) => number;
/**
 * Who answers "Keep going" (owner decision D4, 2026-12-07, final): the task's owner, or a co-owner on its People list, may approve it up to the company's per-task maximum (`taskMaximumUsd`), and nobody else, an admin included, takes a
 * task's limit past it: the card offers only what is left under that maximum, and at the maximum it offers only Close. The month's budget still blocks new starts. Code now only ever answers with `task_owner`; the type keeps
 * `company_admin` for one version because Cloud still imports it.
 * @deprecated The `company_admin` member and `keepGoingAnswerer` below are gone from the rule; they stay as exports for one version (Cloud imports them) and no Code path uses them. Remove at the next contract bump.
 */
export type KeepGoingAnswerer = "task_owner" | "company_admin";
/** The only answerer Code gives now (D4 final). */
export type KeepGoingAnswererNow = "task_owner";
/** @deprecated Part of the withdrawn admin rule (D4 final); kept for one version, Cloud imports it. */
export declare const KEEP_GOING_OWNER_MULTIPLE = 2;
/**
 * @deprecated Withdrawn by D4 (final): nobody past the company's per-task maximum, and no admin path. Kept unchanged for one version because Cloud imports it (`company-settings.ts`, `ai-spend-routes.ts`); no Code path calls it.
 * Remove at the next contract bump.
 */
export declare function keepGoingAnswerer(input: {
    limitUsd: number;
    addedUsd: number;
    moreUsd: number;
}): KeepGoingAnswerer;
/**
 * The standing an answer was given under, recorded with it: `task_owner` (the task's own person) or `task_co_owner` (a co-owner on its People list). The other members are the withdrawn admin rule's and are never written now.
 * @deprecated `org_owner`, `org_admin` and `project_admin` stay for one version (Cloud imports the type); no Code path writes them.
 */
export type KeepGoingAnswerRole = "task_owner" | "task_co_owner" | "org_owner" | "org_admin" | "project_admin";
/** What one answer to "Keep going" is for the audit trail: the facts a reader needs to see who allowed how much, under which rule (`answerer`) and with which standing (`answeredAs`). */
export interface KeepGoingAuditFacts {
    revision: number;
    limitBeforeMicros: number;
    limitAfterMicros: number;
    addedMicros: number;
    answerer: KeepGoingAnswerer;
    answeredAs: KeepGoingAnswerRole;
}
/** What a change of the ceiling setting is for the audit trail, at either scope. */
export interface CeilingChangeAuditFacts {
    scope: "project" | "company";
    project?: string;
    beforeUsd: number | null;
    afterUsd: number | null;
}
export declare const ceilingChangeDetails: (facts: CeilingChangeAuditFacts) => Record<string, string | number | null>;
