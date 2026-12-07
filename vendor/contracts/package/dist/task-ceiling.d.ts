/** The ceiling a task has when neither its project nor its company has set one (decision 2: a bootstrap, never a figure the code enforces beside the data). */
export declare const TASK_CEILING_BOOTSTRAP_USD = 10;
/** An approved plan whose up-to figure is above the task's limit raises the limit to this many times the up-to figure (decision 3). */
export declare const PLAN_CEILING_MULTIPLE = 2;
/** "Keep going" adds this share of the task's ceiling, never less than `KEEP_GOING_MIN_USD` (decision 4). */
export declare const KEEP_GOING_SHARE = 0.5;
export declare const KEEP_GOING_MIN_USD = 5;
/** The task's owner may keep going until the task's limit reaches this many times its ceiling; past it only an admin may: a company owner or admin, or the project's administrator (decision 4). */
export declare const KEEP_GOING_OWNER_MULTIPLE = 2;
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
/** Who has to answer "Keep going": the task's owner until the task's limit would pass twice its ceiling, an admin (company owner or admin, or the project's administrator) beyond that. `addedUsd` is what earlier answers already added: the ceiling is the limit without them. */
export type KeepGoingAnswerer = "task_owner" | "company_admin";
export declare function keepGoingAnswerer(input: {
    limitUsd: number;
    addedUsd: number;
    moreUsd: number;
}): KeepGoingAnswerer;
/**
 * The standing under which a person gave an answer, read live when they pressed: the task's owner (an ordinary answer only), or, for an answer past twice the ceiling, a company owner, a company admin or an administrator of the
 * task's project (who need not be the task's owner). Recorded with every answer.
 */
export type KeepGoingAnswerRole = "task_owner" | "org_owner" | "org_admin" | "project_admin";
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
