import { z } from "zod";
import { type StopCode, type StopFixer, type StopParams, type TypedStop } from "./typed-stop.js";
import { workflowStopOf, type StopLimit } from "./budget-stop.js";
/** AI-ALLOWANCE 1214: the `reason` of the AI_NOT_SET_UP stop a task paused at the company's used-up one-time Rovara AI allowance carries (the stop limit `rovara_allowance`). */
export declare const ROVARA_ALLOWANCE_REASON = "allowance_used";
/** Its cause: the work is kept, and the company's own AI key continues it. */
export declare const ROVARA_AI_ALLOWANCE_CAUSE = "Your company has used its Rovara AI allowance. The work so far is kept. A company admin can connect your own AI key in Admin, Models and spending; then choose Continue.";
/** The label of the link to the place a company AI key is connected. */
export declare const CONNECT_OWN_AI_LABEL = "Connect your own AI";
/** What a row does: a button the task's action door handles, or a move that is someone's and has no button here (`whose`: shown as waiting on them, not pressable). A fix that lives on a page this contract cannot name (limits, AI choice, GitHub, network, CI) is the second kind: the cause says where. */
type RowAction = {
    id: string;
    label: string;
} | {
    whose: StopFixer;
};
type Row = {
    fixer: StopFixer;
    action: RowAction;
    cause: (params: StopParams, extras: StopExtras) => string; /** The fixer and action of one state of the code, where a state of it is fixed another way (a price that moved is retried by the person, not raised by the owner). */
    shape?: (params: StopParams) => {
        fixer: StopFixer;
        action: RowAction;
    } | undefined;
};
interface StopExtras {
    evidence?: string | undefined;
    attempts?: number | undefined;
    incidentRef?: string | undefined;
}
/** Whom a reader who cannot fix a stop asks (ONE-PLAN 1210 UX): a role the reader can go and find, since the view does not name people. */
export declare const STOP_ASK_WORDS: Readonly<Record<StopFixer, string>>;
/** The stop in a few words, one phrase per code (the pill and the Stopped row say it; the long cause is beside it). */
export declare const STOP_SHORT_WORDS: Readonly<Record<StopCode, string>>;
/** What Rovara tried, as lines, from the attempts the record holds (none when it holds none). */
export declare const stopTriedLines: (attempts: number | undefined) => string[] | undefined;
/**
 * The spending limits a run is stopped at that the company's people can read about (the `state` of a COMPANY_LIMIT_REACHED stop): the company's month, the project's, a person's, the install's day and nightly upkeep. Their sentences are the
 * limits' own words (`BUDGET_LIMIT_WORDS`, without the leading "Stopped:"); a test keeps the two tables equal.
 */
export declare const SPEND_LIMIT_STATES: readonly ["org", "project", "member", "company_day", "upkeep"];
export type SpendLimitState = (typeof SPEND_LIMIT_STATES)[number];
/** B3: rendered from the limits' own words (one table, `BUDGET_LIMIT_WORDS`), so the task page, Slack and Linear can never say two different sentences for one limit. */
export declare const SPEND_LIMIT_CAUSE: Readonly<Record<SpendLimitState, string>>;
/** The stop in a few words for each of those limits (the kicker, the Today row): which limit, never "the company limit" for a project's, a person's, the day's or upkeep's. */
export declare const SPEND_LIMIT_SHORT: Readonly<Record<SpendLimitState, string>>;
/**
 * GATEWAY-LIMIT-1215: the `state` of the COMPANY_LIMIT_REACHED stop a run carries when the model gateway paused the project's use of the company's OWN AI account (stop limit `customer_source`). It is in the limit family (it stops the run
 * the same way, and Continue resumes it) but it is NOT a spending limit: not in SPEND_LIMIT_STATES, so it never links to Spending limits and never names an admin to raise anything.
 */
export declare const CUSTOMER_SOURCE_STATE = "customer_source";
/** The same stop when it does not end by itself (OpenRouter, an unexpected write): only Rovara's team clears it, so its words promise no time. */
export declare const CUSTOMER_SOURCE_HELD_STATE = "customer_source_held";
/** B3 + B5-HOLDS: what a reader who is not a company owner or admin is told at a project's paused own AI account: only an owner or admin may choose Continue (it clears the pause, audited). */
export declare const SOURCE_STOP_ASK_ADMIN = "Ask a company owner or admin to choose Continue.";
/** Whether a typed stop is a project's paused own AI account, which an owner's or admin's Continue clears (never the held one, which only Rovara's team clears). */
export declare const isProjectSourceStop: (stop: Pick<TypedStop, "code" | "params"> | undefined) => boolean;
/** Its few words (the kicker, the Today row): never "the company limit". */
export declare const CUSTOMER_SOURCE_SHORT = "your own AI account is paused";
/** The label of the link to where a spending limit is raised. */
export declare const OPEN_SPENDING_LIMITS_LABEL = "Open spending limits";
/** B3: the `reason` of the AI_NOT_SET_UP stop the staff emergency stop is (stop kind `install_paused`): new AI work is paused on the install. Not a limit: no admin raises anything, the person tries again later. */
export declare const MAINTENANCE_REASON = "maintenance";
/** B3: the `state` of the COMPANY_LIMIT_REACHED stop a budget no customer sets is (stop kind `other`: an agent's, a chain's, a reviewer's ceiling, an eval stage's own budget, or a limit this release does not know). */
export declare const BUDGET_STATE = "budget";
/** B3: the `reason` of the PLATFORM_ERROR stops of the two money reads that fail closed (Rovara's side, with an incident ref): the pricing service did not answer, or the spend read is not usable. */
export declare const PRICING_UNREACHABLE_REASON = "pricing_unreachable";
export declare const SPEND_UNKNOWN_REASON = "spend_unknown";
/** What a stop reason is about (B3: code + scope + params): the task's own limit, its project's, the company's, a person's, the install's, the company's own AI account, or the one run. */
export declare const STOP_SCOPES: readonly ["task", "project", "company", "member", "install", "source", "run"];
export type StopScope = (typeof STOP_SCOPES)[number];
/** One row of the reason table: its scope, and either the planned gate it is (`wait`: the task's own limit is the "Keep going?" decision, never a stop) or the typed stop it renders as. */
type ReasonRow = {
    scope: StopScope;
    wait: "TASK_LIMIT_REACHED";
    stop?: undefined;
} | {
    scope: StopScope;
    wait?: undefined;
    stop: {
        code: StopCode;
        params: StopParams;
    };
};
/**
 * B3: the ONE table from a stop reason's kind (`Stop.limit`, the closed list in stop-reason.ts) to what it is: its scope and the typed stop every surface renders (or the planned gate). A `Record` over every kind, so a kind
 * added without its row (an L2 money state) fails the build. Whatever the source (the worker's terminal stop, the gateway's refusal, the admission's refusal, the broker's own run stop), the kind decides the stop here and nowhere else.
 */
export declare const STOP_REASON_ROWS: Readonly<Record<StopLimit, ReasonRow>>;
/** The scope of a stop reason's kind. */
export declare const stopReasonScopeOf: (kind: string) => StopScope;
/** Whether a stop reason is the task's own limit (the "Keep going?" decision, a planned gate): it renders as no stop. */
export declare const isWaitReason: (stop: {
    limit: string;
}) => boolean;
/**
 * B3: the typed stop a stop reason renders as, the ONE renderer every surface uses (the task page, Slack, Linear, the web notice, the ticket): the code and params from the reason table, the cause and the action from the words
 * table. Undefined for the task's own limit (a planned gate) and for no reason. `incidentRef`: the ref support looks up, for the reasons that are Rovara's side (PLATFORM_ERROR).
 */
export declare function typedStopOfReason(stop: {
    limit: string;
} | undefined, extras?: {
    incidentRef?: string | undefined;
}): TypedStop | undefined;
/**
 * The typed stop a stopped step's reason stands for (`workflow.stop`, read by `workflowStopOf`): every kind but the task's own limit (the "Keep going?" question). Kept under its old name for its callers; it is `typedStopOfReason`.
 */
export declare const limitStopOf: (stop: {
    limit: string;
} | undefined) => TypedStop | undefined;
/** The words table: one row per code (Appendix A.2). */
export declare const STOP_TABLE: Record<StopCode, Row>;
/** What a reader needs to be given a link to the page that fixes a stop: the task's project (the addresses are the web app's own paths). */
export interface StopLinkFacts {
    project?: string | undefined;
}
/** The addresses of the web app's pages a stop sends the person to (`/app/projects/<name>?tab=environment` is the project's setup page, where a run's result is also read). */
export declare const projectSettingsPath: (project: string) => string;
/** The link that fixes a stop, for a reader who can fix it: its label and address. Undefined for a code whose fix is not on another page. */
export declare function stopFixLinkOf(code: StopCode, links: StopLinkFacts, params?: StopParams): {
    label: string;
    href: string;
} | undefined;
/** "See what failed" (a failed install): the project's setup page, where the run and its result are read. Undefined when the project is not known. */
export declare const INSTALL_FAILED_LINK_LABEL = "See what failed";
export declare const installFailedLinkOf: (links: StopLinkFacts) => {
    label: string;
    href: string;
} | undefined;
/** The merge-time stop codes that no code path raises yet (kept until merge tracking maps to stops): they stay in the table and in the Code API's code list (a client may read them); a test names them so a later producer removes the name from this list. */
export declare const STOP_CODES_WITHOUT_PRODUCER: readonly StopCode[];
/** The stop for a code: its cause rendered from the table, the fixer and the action. Every code has an action; where nobody here can act it is an action that is not allowed and says whose move it is. */
export declare function stopOf(code: StopCode, params?: StopParams, extras?: StopExtras): TypedStop;
/** The stop a `StopError` stands for; undefined for any other error. */
export declare const stopOfError: (error: unknown) => TypedStop | undefined;
/** A stop together with the block reason it was written for: the stop holds only while the workflow is blocked with that reason (a task that moved on, or blocked again for another reason, has none). */
export declare const BlockStopSchema: z.ZodObject<{
    reason: z.ZodString;
    stop: z.ZodType<TypedStop, unknown, z.core.$ZodTypeInternals<TypedStop, unknown>>;
}, z.core.$strip>;
export type BlockStop = z.infer<typeof BlockStopSchema>;
/** The stop a blocked workflow carries, or undefined: only while BLOCKED with the very reason the stop was written for. */
export declare function typedStopOf(workflow: {
    state: string;
    blockReason?: string | undefined;
    blockStop?: BlockStop | undefined;
}): TypedStop | undefined;
/**
 * B3: the ONE stop of a blocked workflow every surface reads: the typed stop written where the block happened, else the typed stop its stop reason renders as (`workflow.stop`, only while blocked with that reason's own words; a task
 * blocked before the one ceiling by the older words is read by them, `legacyWorkflowStopOf`). Undefined for no stop, and for the task's own limit (the "Keep going?" decision is a planned gate).
 */
export declare function stopOfWorkflow(workflow: Parameters<typeof workflowStopOf>[0] & {
    blockStop?: BlockStop | undefined;
}): TypedStop | undefined;
/**
 * The stop of a review step that ended with a review that did NOT answer (its recorded failure reason), or undefined. A review that answered with findings is a gate (Needs you), never a stop, and a review a person
 * stopped (INTERRUPTED) is not a failure. Read from the typed failure reason the worker recorded, never from any text.
 */
export declare function reviewStopOf(reports: ReadonlyArray<{
    role: string;
    status: string;
    failureReason?: string | undefined;
    usageUnrecorded?: boolean | undefined;
}>): TypedStop | undefined;
/** The `blockStop` member a block writes (the stop beside the exact reason it was written for), or nothing when the block has no typed stop. */
export declare const blockStopMember: (reason: string, stop: TypedStop | undefined) => {
    blockStop?: BlockStop;
};
/** The `blockStop` member of a review that is blocking the step: a review that did not answer is a stop with its true reason; one held back by findings (or by the second review) is a gate and has none. */
export declare function reviewBlockStop(state: {
    complete: boolean;
    failed: boolean;
    heldBySecond: boolean;
}, reason: string, reports: ReadonlyArray<{
    role: string;
    status: string;
    failureReason?: string | undefined;
    usageUnrecorded?: boolean | undefined;
}>): {
    blockStop?: BlockStop;
};
/**
 * The stop as one reader sees it: the action stays in the stop, but it is `allowed` only when THIS reader may press it (`mayPress` answers per action id, from the reader's own live roles). A reader who may not sees who can
 * ("An admin can do this.") instead of a button that would be refused. The code, cause and fixer never change.
 */
export declare function stopForReader(stop: TypedStop, mayPress: (actionId: string) => boolean): TypedStop;
export {};
