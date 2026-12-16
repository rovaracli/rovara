import { z } from "zod";
export declare const AgentXErrorCodeSchema: z.ZodEnum<{
    NOT_FOUND: "NOT_FOUND";
    CONFIG_INVALID: "CONFIG_INVALID";
    AUTH_REQUIRED: "AUTH_REQUIRED";
    CSRF_STALE: "CSRF_STALE";
    REAUTH_REQUIRED: "REAUTH_REQUIRED";
    FORBIDDEN: "FORBIDDEN";
    PROJECT_REVISION_MISMATCH: "PROJECT_REVISION_MISMATCH";
    WORKSPACE_NOT_READY: "WORKSPACE_NOT_READY";
    WORKSPACE_BUSY: "WORKSPACE_BUSY";
    IDEMPOTENCY_CONFLICT: "IDEMPOTENCY_CONFLICT";
    RUNTIME_UNAVAILABLE: "RUNTIME_UNAVAILABLE";
    SPENDING_APPROVAL_STALE: "SPENDING_APPROVAL_STALE";
    TASK_STOP_ZERO: "TASK_STOP_ZERO";
    TASK_STOP_REVIEW_TOO_LARGE: "TASK_STOP_REVIEW_TOO_LARGE";
    TASK_STOP_CONFIG_MISSING: "TASK_STOP_CONFIG_MISSING";
    TASK_STOP_CONFIG_INVALID: "TASK_STOP_CONFIG_INVALID";
    TASK_STOP_APPROVAL_ABOVE_CEILING: "TASK_STOP_APPROVAL_ABOVE_CEILING";
    OPERATION_INTERRUPTED: "OPERATION_INTERRUPTED";
    CONVERSATION_STATE_LOST: "CONVERSATION_STATE_LOST";
    CALLBACK_FORBIDDEN: "CALLBACK_FORBIDDEN";
    STALE_FENCE: "STALE_FENCE";
    PROJECT_NOT_FOUND: "PROJECT_NOT_FOUND";
    PROJECT_ACCESS_DENIED: "PROJECT_ACCESS_DENIED";
    PROJECT_TASKS_DISABLED: "PROJECT_TASKS_DISABLED";
    TASK_NOT_FOUND: "TASK_NOT_FOUND";
    TASK_ACCESS_DENIED: "TASK_ACCESS_DENIED";
    TASK_BUSY: "TASK_BUSY";
    CHANNEL_REQUIRED: "CHANNEL_REQUIRED";
    WORKSPACE_LIMIT: "WORKSPACE_LIMIT";
    SLACK_UNAVAILABLE: "SLACK_UNAVAILABLE";
    CHANNEL_AMBIGUOUS: "CHANNEL_AMBIGUOUS";
    CONFIRMATION_UNAVAILABLE: "CONFIRMATION_UNAVAILABLE";
    CONFIRMATION_DECLINED: "CONFIRMATION_DECLINED";
    CONFIRMATION_EXPIRED: "CONFIRMATION_EXPIRED";
    CHANGE_STALE: "CHANGE_STALE";
    POLICY_STALE: "POLICY_STALE";
    DRAFT_STALE: "DRAFT_STALE";
    ALREADY_IN_ORG: "ALREADY_IN_ORG";
    INVITE_INVALID: "INVITE_INVALID";
    INVITE_ALREADY_ACCEPTED: "INVITE_ALREADY_ACCEPTED";
    INVITE_ALREADY_REVOKED: "INVITE_ALREADY_REVOKED";
    INVITE_EXPIRED: "INVITE_EXPIRED";
    INVITE_WRONG_EMAIL: "INVITE_WRONG_EMAIL";
    SLACK_TEAM_TAKEN: "SLACK_TEAM_TAKEN";
    REMOVED_FROM_ORG: "REMOVED_FROM_ORG";
    LAST_OWNER: "LAST_OWNER";
    SUCCESSOR_INVALID: "SUCCESSOR_INVALID";
    MEMBER_ALREADY_REMOVED: "MEMBER_ALREADY_REMOVED";
    SLACK_TEAM_NOT_BOUND: "SLACK_TEAM_NOT_BOUND";
    SLACK_ACCOUNT_NOT_LINKED: "SLACK_ACCOUNT_NOT_LINKED";
    MODEL_PROXY_UNAVAILABLE: "MODEL_PROXY_UNAVAILABLE";
    BUDGET_EXCEEDED: "BUDGET_EXCEEDED";
    ORG_BUDGET_EXCEEDED: "ORG_BUDGET_EXCEEDED";
    TRIAL_LOCKED: "TRIAL_LOCKED";
    TRIAL_GITHUB_USED: "TRIAL_GITHUB_USED";
    MACHINE_TIME_EXCEEDED: "MACHINE_TIME_EXCEEDED";
    AGENT_REVISION_CONFLICT: "AGENT_REVISION_CONFLICT";
    AGENT_UNAVAILABLE: "AGENT_UNAVAILABLE";
    AGENT_NOT_ON_PROJECT: "AGENT_NOT_ON_PROJECT";
    AGENT_TOOL_NOT_GRANTED: "AGENT_TOOL_NOT_GRANTED";
    MODEL_NOT_ALLOWED: "MODEL_NOT_ALLOWED";
    WORKFLOW_MODE_UNMAPPED: "WORKFLOW_MODE_UNMAPPED";
    PROJECT_BUDGET_EXCEEDED: "PROJECT_BUDGET_EXCEEDED";
    AGENT_BUDGET_EXCEEDED: "AGENT_BUDGET_EXCEEDED";
    AGENT_BUDGET_REQUIRED: "AGENT_BUDGET_REQUIRED";
    TEST_ALLOWANCE_USED: "TEST_ALLOWANCE_USED";
    APPROVAL_CLOSED: "APPROVAL_CLOSED";
    AUDIT_RANGE_INVALID: "AUDIT_RANGE_INVALID";
    AUDIT_REASON_REQUIRED: "AUDIT_REASON_REQUIRED";
    AUDIT_UNAVAILABLE: "AUDIT_UNAVAILABLE";
    AUDIT_FILTER_TOO_WIDE: "AUDIT_FILTER_TOO_WIDE";
    PROJECT_NAME_TAKEN: "PROJECT_NAME_TAKEN";
    PROJECT_ARCHIVED: "PROJECT_ARCHIVED";
    GITHUB_NOT_CONNECTED: "GITHUB_NOT_CONNECTED";
    GITHUB_INSTALLATION_TAKEN: "GITHUB_INSTALLATION_TAKEN";
    TOO_MANY_REQUESTS: "TOO_MANY_REQUESTS";
    CHAIN_REVISION_CONFLICT: "CHAIN_REVISION_CONFLICT";
    CHAIN_UNAVAILABLE: "CHAIN_UNAVAILABLE";
    CHAIN_BUDGET_REQUIRED: "CHAIN_BUDGET_REQUIRED";
    CHAIN_BUDGET_EXCEEDED: "CHAIN_BUDGET_EXCEEDED";
    CHAIN_RUN_CLOSED: "CHAIN_RUN_CLOSED";
    SESSION_LEVEL_REQUIRED: "SESSION_LEVEL_REQUIRED";
    SESSION_ENDED: "SESSION_ENDED";
    SESSION_REVISION_CONFLICT: "SESSION_REVISION_CONFLICT";
    SESSION_ON_MAC: "SESSION_ON_MAC";
    LOCAL_AGENT_NOT_ALLOWED: "LOCAL_AGENT_NOT_ALLOWED";
    INTENT_NOT_WAITING: "INTENT_NOT_WAITING";
    MERGE_NOT_READY: "MERGE_NOT_READY";
    TRASH_EXPIRED: "TRASH_EXPIRED";
    PROCESS_UNAVAILABLE: "PROCESS_UNAVAILABLE";
    PLAYBOOK_STALE: "PLAYBOOK_STALE";
    PROCESS_SELF_CONFIRM: "PROCESS_SELF_CONFIRM";
    PROCESS_IN_USE: "PROCESS_IN_USE";
    LEARNING_LAYER_BUSY: "LEARNING_LAYER_BUSY";
    LEARNING_RULES_FULL: "LEARNING_RULES_FULL";
    LEARNING_SOURCES_GONE: "LEARNING_SOURCES_GONE";
    LEARNING_SETTINGS_CHANGED: "LEARNING_SETTINGS_CHANGED";
    LEARNING_SUGGESTIONS_OFF: "LEARNING_SUGGESTIONS_OFF";
    LEARNING_OFF: "LEARNING_OFF";
    LEARNING_LOCKED: "LEARNING_LOCKED";
    LESSONS_SWITCHED_OFF: "LESSONS_SWITCHED_OFF";
    LESSON_BUSY: "LESSON_BUSY";
    NOT_AVAILABLE_HERE: "NOT_AVAILABLE_HERE";
    GITHUB_IN_USE: "GITHUB_IN_USE";
    SLACK_WORKSPACE_TAKEN: "SLACK_WORKSPACE_TAKEN";
    SLACK_COMPANY_HAS_WORKSPACE: "SLACK_COMPANY_HAS_WORKSPACE";
    SLACK_NOT_CONNECTED: "SLACK_NOT_CONNECTED";
    SLACK_CHANNEL_TAKEN: "SLACK_CHANNEL_TAKEN";
    SLACK_CHANNEL_REFUSED: "SLACK_CHANNEL_REFUSED";
    LINEAR_WORKSPACE_TAKEN: "LINEAR_WORKSPACE_TAKEN";
    LINEAR_NOT_CONNECTED: "LINEAR_NOT_CONNECTED";
    GITHUB_ACCOUNT_TAKEN: "GITHUB_ACCOUNT_TAKEN";
    GITHUB_ACCOUNT_LINK_EXISTS: "GITHUB_ACCOUNT_LINK_EXISTS";
    LINK_START_AGAIN: "LINK_START_AGAIN";
    EXTERNAL_ACCOUNT_TAKEN: "EXTERNAL_ACCOUNT_TAKEN";
    EXTERNAL_ACCOUNT_OTHER_WORKSPACE: "EXTERNAL_ACCOUNT_OTHER_WORKSPACE";
    EXTERNAL_ACCOUNT_LINK_EXISTS: "EXTERNAL_ACCOUNT_LINK_EXISTS";
    COMMITTED_REFRESH_NEEDED: "COMMITTED_REFRESH_NEEDED";
    TASK_ACTION_NOT_OFFERED: "TASK_ACTION_NOT_OFFERED";
    TASK_ACTION_STALE: "TASK_ACTION_STALE";
    TASK_ACTION_NEEDS_INPUT: "TASK_ACTION_NEEDS_INPUT";
    TASK_ACTION_NEEDS_WEB: "TASK_ACTION_NEEDS_WEB";
    LINEAR_TEAM_TAKEN: "LINEAR_TEAM_TAKEN";
    ROUTE_NOT_SERVED: "ROUTE_NOT_SERVED";
    TASK_PART_NOT_SHOWN: "TASK_PART_NOT_SHOWN";
    ENVIRONMENT_UNREADABLE: "ENVIRONMENT_UNREADABLE";
    SLACK_CHANNEL_SHARED_CONFIRM: "SLACK_CHANNEL_SHARED_CONFIRM";
    PROJECT_NOT_ON_ENGINE: "PROJECT_NOT_ON_ENGINE";
}>;
/** A confirmed write whose current task view could not be read; never a pre-commit refusal. */
export declare const COMMITTED_REFRESH_NEEDED_MESSAGE = "The change was applied. Refresh to read the current task before acting again.";
export declare const CSRF_STALE_MESSAGE = "Your sign-in changed in another tab. Trying again.";
export type AgentXErrorCode = z.infer<typeof AgentXErrorCodeSchema>;
/** What INTENT_NOT_WAITING (409) says: answers arrived for a task that is not waiting for them. */
export declare const INTENT_NOT_WAITING_MESSAGE = "This task isn't waiting for answers.";
/** What ROUTE_NOT_SERVED (404) says: the route has a row in the table but Code does not serve its read yet. Fixed words, the same for every task. */
export declare const ROUTE_NOT_SERVED_MESSAGE = "This information is not available yet.";
/** What TRASH_EXPIRED (410) says: discarded work past its 7 days. */
export declare const TRASH_EXPIRED_MESSAGE = "This discarded work was removed after 7 days.";
/**
 * Owner DEC 254zzz91: what a company's most sensitive changes say (403 FORBIDDEN) when they come from anything but the Rovara website's own sign-in client (the operator-marked
 * `webApp` client): the command line, an AI tool, or another full-access client. There is no extra confirm step; the website's own client is the whole rule.
 */
export declare const ON_THE_WEBSITE_MESSAGE = "Do this on the Rovara website: the command line and AI tools cannot make this change.";
/**
 * #1648 (owner decision 2026-11-28): what a change to a company's people (a role, a removal, a hand-over, an invite's resend) says (403 FORBIDDEN) when it comes from a
 * sign-in client that is neither the Rovara website's own nor the Rovara CLI's own token. Those two may make it.
 */
export declare const PEOPLE_CHANGE_CLIENTS_MESSAGE = "Do this on the Rovara website or with the rovara CLI: this sign-in cannot make this change.";
/** What LAST_OWNER (409) says: the organization's last owner may not step down, leave or be removed. */
export declare const LAST_OWNER_MESSAGE = "An organization needs at least one owner. Make someone else an owner first.";
/**
 * #1612: what a signed-in person with no company membership on the install is told (403 FORBIDDEN). Not "sign in again": a fresh sign-in cannot change it, only an
 * administrator adding them can.
 */
export declare const NOT_IN_A_COMPANY_MESSAGE = "You are not in a company on this install: ask your administrator to add you.";
/** What PROJECT_NAME_TAKEN (409) says. The name is shown between backticks; the caller has checked it is a project name. */
export declare const projectNameTakenMessage: (name: string) => string;
/** What PROJECT_ARCHIVED (409) says, whichever new work or change it refuses. */
export declare const projectArchivedMessage: (name: string) => string;
/** What INVITE_WRONG_EMAIL (409) says: an email-targeted invite was presented by a sign-in whose verified email is another address. */
export declare const INVITE_WRONG_EMAIL_MESSAGE = "This invite is for a different email address. Sign in with the address it was sent to, or ask for an invite to yours.";
/** What GITHUB_INSTALLATION_TAKEN (409) says: the GitHub account's installation is bound to another Rovara organization. */
export declare const GITHUB_INSTALLATION_TAKEN_MESSAGE = "This GitHub account is already connected to another Rovara organization.";
/** What PROCESS_SELF_CONFIRM (403) says: the person who asked for a change to a project's process cannot confirm it themselves while someone else could. */
export declare const PROCESS_SELF_CONFIRM_MESSAGE = "Someone else who can approve changes in this project must confirm this.";
/** What PROCESS_IN_USE (409) says: a project's process layer can't be archived while it is the project's default process. */
export declare const PROCESS_IN_USE_MESSAGE = "Switch the project to another way of working before archiving this one.";
/**
 * S1: why a task action was refused, as a stable word beside the code (a surface picks its words by it and never reads the sentence). The F3 package moves this list with the codes (`packages/code-api/src/errors.ts`).
 * `not_linked` (no Rovara person for the chat account), `not_found` (the task is not this person's to see), `not_yours` (a reader who may not act), `not_offered` (the task moved on), `stale` (the card or the digest is old),
 * `busy` (a step holds the workspace), `over_limit` (the task's cap has no room), `needs_web` (the Rovara website's own), `needs_input` (a value or the confirm is missing), `closed`, `unavailable` (a fault: check before pressing again).
 */
export declare const TASK_ACTION_REFUSAL_REASONS: readonly ["not_linked", "not_found", "not_yours", "not_offered", "stale", "busy", "over_limit", "needs_web", "needs_input", "closed", "unavailable"];
export type TaskActionRefusalReason = (typeof TASK_ACTION_REFUSAL_REASONS)[number];
/**
 * S1: whether a refused move may have written something, set at the throw site by its position (before or after the round was admitted or the change committed), never mapped from a code or a sentence.
 * `none`: nothing was written. `maybe`: check the task before pressing again. `done`: it is already committed. An error that names none is `maybe` (fail safe).
 */
export type TaskActionWrites = "none" | "maybe" | "done";
/**
 * M1 ERRORS: the stable reasons beside a code that tell apart two causes of one code, beyond the task actions' (those stay in TASK_ACTION_REFUSAL_REASONS, a subset of ErrorReason). A client picks its
 * words by `code` + `reason` and never reads the sentence. Append-only: no reason changes meaning.
 * Company people: `own_membership` (a person may not change or remove themselves here), `owner_only` (only an owner may change or remove an owner, or accept an unrated model as a blocker), `not_admin` (the caller is not an owner or admin of
 * the company: for a route that hides itself it is a plain 404, for a visible one a 403), `handover_in_progress` (the removal's own remover is still finishing it), `no_pending_handover` (nothing waits to be
 * finished), `too_much_work` (the person has more work than one preview or hand-over can take).
 * Sessions: `no_such_session` (the session does not exist or is not the caller's to see). Task actions: `security_accept_on_page` (accepting a security finding is the Rovara web page's own act).
 * Models: `same_model` (a checking step set to the model of the step it checks), `second_person_required` (the change needs a different person to confirm), `model_not_offered` (the model is not on the company's
 * list), `models_unavailable` (the company's list could not be read).
 * Routes: `route_not_served` (no such route, or not wired here: the answer keeps its old code NOT_FOUND and its old words, which today's Cloud reads, and adds this reason).
 * The action door (`POST /v1/dev/tasks/{taskId}/actions/{actionId}`): `unknown_action` (Code has no such action id: 404 NOT_FOUND, words that are not the missing route's) and `link_action` (the id names a link, which is opened and never pressed: 400 CONFIG_INVALID).
 */
export declare const GENERAL_ERROR_REASONS: readonly ["own_membership", "owner_only", "not_admin", "handover_in_progress", "no_pending_handover", "too_much_work", "no_such_session", "security_accept_on_page", "same_model", "second_person_required", "model_not_offered", "models_unavailable", "route_not_served", "unknown_action", "link_action"];
export type GeneralErrorReason = (typeof GENERAL_ERROR_REASONS)[number];
/** Every reason Code puts on a refusal. A client reads `reason` as a plain string (a newer Code may send one this build does not know); `isKnownReason` narrows it. */
export declare const ERROR_REASONS: readonly ["not_linked", "not_found", "not_yours", "not_offered", "stale", "busy", "over_limit", "needs_web", "needs_input", "closed", "unavailable", "own_membership", "owner_only", "not_admin", "handover_in_progress", "no_pending_handover", "too_much_work", "no_such_session", "security_accept_on_page", "same_model", "second_person_required", "model_not_offered", "models_unavailable", "route_not_served", "unknown_action", "link_action"];
export type ErrorReason = TaskActionRefusalReason | GeneralErrorReason;
/** Whether a reason is one of the task actions' (a surface that words task-action refusals reads only these). */
export declare function isTaskActionRefusalReason(reason: string | undefined): reason is TaskActionRefusalReason;
export declare function isKnownReason(reason: string): reason is ErrorReason;
/** `said`: words for the person that say more than the reason's fixed line (a refused reminder says when the next is allowed); in-process only (never put on the wire by `errorShapeOf`): a surface that draws a refusal shows them instead of the reason's line, and the door sends them as the sentence. */
/**
 * B3 (one typed stop reason): the kind of stop a refusal is (`limit`: `company_day`, `install_paused`, `org`, ... the closed list in contracts stop-reason.ts), as data beside the code, so a reader (the worker's key mint, the broker's
 * dispatch, Cloud's Start) never tells two causes of one code apart by the sentence. A plain string on read: a kind a newer Code adds still reads.
 */
export interface RefusalStop {
    limit: string;
}
export interface AgentXErrorDetail {
    reason?: ErrorReason;
    writes?: TaskActionWrites;
    said?: string;
    stop?: RefusalStop;
}
export declare class AgentXError extends Error {
    readonly code: AgentXErrorCode;
    readonly statusCode: number;
    /** S1: the stable reason and the runtime `writes` of a refused task action (absent on every older throw). */
    readonly detail: AgentXErrorDetail;
    constructor(code: AgentXErrorCode, message: string, statusCode: number, 
    /** S1: the stable reason and the runtime `writes` of a refused task action (absent on every older throw). */
    detail?: AgentXErrorDetail);
}
export declare function errorStatus(code: AgentXErrorCode): number;
export declare function agentXError(code: AgentXErrorCode, message: string, detail?: AgentXErrorDetail): AgentXError;
/**
 * The unmatched or not-wired route's refusal. It keeps the wire code NOT_FOUND and the words the route always said ("route not found", or the route family's own "not found"), because a Cloud already
 * running reads that pair, and adds `reason: "route_not_served"` for a Cloud that reads reasons. (The code ROUTE_NOT_SERVED is the not-yet-filled reads' own answer and is not used here.)
 */
export declare function routeNotServed(words?: string): AgentXError;
/** The sentence of a refusal without its `CODE: ` prefix (what `message` carries on the wire). */
export declare function errorMessageOf(error: {
    code: string;
    message: string;
}): string;
/**
 * Guided onboarding PR 3: what GITHUB_NOT_CONNECTED (403) says when the company's own GitHub App installation was uninstalled or suspended on GitHub, or a token for it is asked
 * for after that (design section 3a). Said only to the company that installation is bound to; anyone else gets the ordinary refusal.
 */
export declare const GITHUB_DISCONNECTED_MESSAGE = "GitHub disconnected. Reconnect it in Company settings, Connections.";
/** What a refusal to reach a repository through the org's GitHub connection says (GITHUB_NOT_CONNECTED, Plan 2). */
export declare const githubNotConnectedMessage: (fullName: string) => string;
/** What CHAIN_REVISION_CONFLICT (409) says. */
export declare const CHAIN_REVISION_CONFLICT_MESSAGE = "Someone else changed this chain's draft. Reload it and make your change again.";
/** What CHAIN_RUN_CLOSED (409) says. */
export declare const CHAIN_RUN_CLOSED_MESSAGE = "This chain run has already ended.";
/** CHAIN_UNAVAILABLE (409), first text: the chain is archived. */
export declare const chainArchivedMessage: (chain: string) => string;
/** CHAIN_UNAVAILABLE (409), second text: a step's pinned agent version can't run now. */
export declare const chainStepUnavailableMessage: (chain: string, step: string, agent: string, version: number, reason: string) => string;
/** What CHAIN_BUDGET_REQUIRED (409) says. */
export declare const chainBudgetRequiredMessage: (chain: string) => string;
/** What CHAIN_BUDGET_EXCEEDED (402) says; dollars to the cent. */
export declare const chainBudgetExceededMessage: (chain: string, spentUsd: number, limitUsd: number) => string;
/**
 * Did anything happen? `none`: nothing was written, so a retry is safe. `done`: the change was committed. `maybe`: unknown, and what a refusal without it reads as (a timeout or a transport failure too).
 * Set at the throw site by its position (before or after the write), never mapped from a code or a sentence. Nothing sets it yet; the cuts that convert a route do.
 */
export declare const ErrorWritesSchema: z.ZodEnum<{
    none: "none";
    done: "done";
    maybe: "maybe";
}>;
export type ErrorWrites = z.infer<typeof ErrorWritesSchema>;
/**
 * The body of every refusal. `code` is a plain string on read: a code from a newer Code is a value, not a parse failure (`isKnownCode` narrows it). `message` is display text and no handler
 * branches on it. `reason` tells apart two causes of one code; `writes` says whether anything happened. Both are optional and read tolerantly, so a Code that sends neither is still read.
 */
export declare const ErrorEnvelopeSchema: z.ZodObject<{
    error: z.ZodObject<{
        code: z.ZodString;
        message: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
        writes: z.ZodOptional<z.ZodEnum<{
            none: "none";
            done: "done";
            maybe: "maybe";
        }>>;
        stop: z.ZodOptional<z.ZodObject<{
            limit: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type ErrorEnvelope = z.infer<typeof ErrorEnvelopeSchema>;
/**
 * The ONE builder of a refusal's HTTP body: `{ error: { code, message, reason?, writes? } }`. Every HTTP serializer calls it, so no route builds its own body and none can leave out the `reason`
 * a throw site set. Given an AgentXError it takes the code, the sentence (without its `CODE: ` prefix) and the error's `detail`; given a plain `{ code, message, reason?, writes? }` (a refusal that is
 * not an AgentXError, such as the sign-in-ended answer) it uses those. `reason` and `writes` appear only when set.
 */
export declare function errorBody(error: AgentXErrorShape | PlainRefusal): ErrorEnvelope;
/** A refusal that is not an AgentXError, as errorBody takes it. */
export interface PlainRefusal {
    code: string;
    message: string;
    reason?: ErrorReason;
    writes?: ErrorWrites;
    stop?: RefusalStop;
}
/** What errorBody reads of an AgentXError (or anything shaped like one). */
export interface AgentXErrorShape {
    code: string;
    message: string;
    statusCode: number;
    detail?: AgentXErrorDetail;
}
/** Whether a code read off the wire is one this build knows. */
export declare function isKnownCode(code: string): code is AgentXErrorCode;
