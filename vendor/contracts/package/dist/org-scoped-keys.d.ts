import { type AgentId } from "./agent.js";
export { principalKey } from "./agent.js";
import type { AgentPrincipal, ApprovalId, SkillId } from "./agent-node.js";
import type { SessionId } from "./agent-sessions.js";
import type { SessionBinding } from "./agent-sessions-node.js";
import { type OrgId } from "./company-scope.js";
import { type OrgKey } from "./company-scope.js";
import type { ChainId, ChainRunId } from "./chains.js";
import type { EventSource } from "./trigger-specs.js";
import type { TriggerTarget } from "./triggers.js";
/** The partition holding every revision of one project (and its selection row) in one org. */
export declare function projectPk(orgId: OrgId, name: string): string;
/** The org a `projectPk` is scoped to, or undefined for a partition key that is not one. */
export declare function orgOfProjectPk(pk: string): OrgId | undefined;
export declare function projectRevisionKey(orgId: OrgId, name: string, revision: number): OrgKey;
/** The sort-key prefix of a project's revisions, for a query on `projectPk`. */
export declare const PROJECT_REVISION_SK_PREFIX = "REV#";
/**
 * A project's record beside its revisions: status (active or archived), description, who created it and the setup check. Absent on a
 * project registered before Plan 2, which reads as active, created by "unknown".
 */
export declare function projectMetaKey(orgId: OrgId, name: string): OrgKey;
export declare function projectSelectionKey(orgId: OrgId, name: string): OrgKey;
/** A project's setup approval: the proposal an administrator approved, held once per project name in one org. */
export declare function projectSetupApprovalKey(orgId: OrgId, projectName: string, proposalSha256: string): OrgKey;
/**
 * The value a workspace META item carries in the byWorkspaceProject index's partition attribute: the
 * project name prefixed with its org, so two orgs' same-named projects list separately.
 */
export declare function workspaceProjectIndexValue(orgId: OrgId, projectName: string): string;
/** The index attributes a workspace META item is written with (see WORKSPACE_PROJECT_INDEX); the project is prefixed with its org. */
export declare function workspaceProjectIndexAttributes(workspace: {
    orgId: OrgId;
    projectName: string;
    createdAt: string;
}): {
    workspaceProject: string;
    workspaceCreatedAt: string;
};
/** The partition holding one person's project grants in one org. */
export declare function memberGrantsPk(orgId: OrgId, ownerKey: string): string;
/** The sort-key prefix of a member's grants, for a query on `memberGrantsPk`. */
export declare const MEMBER_GRANT_SK_PREFIX = "PROJECT#";
export declare function projectMemberKey(orgId: OrgId, ownerKey: string, project: string): OrgKey;
/**
 * A person's default workspace for a project in one org: the map from (person, project) to the workspace an administrator prepared or the Slack channel started. A person has one
 * owner key across orgs, so the org is part of the key: leaving one org and joining another with a project of the same name never reads the old org's workspace.
 */
export declare function defaultWorkspaceKey(orgId: OrgId, ownerKey: string, project: string): OrgKey;
/** The company's own learning settings (the master "suggestions" switch): `ORG#<org>` / `LEARNING_SETTINGS`. Absent until the company first chooses. */
export declare function orgLearningSettingsKey(orgId: OrgId): OrgKey;
export type OrgSettingName = "WORKSPACE_LIMITS" | "MODEL_SELECTION_POLICY" | "LEARNING_MODEL" | "COMPANY_RULES" | "IDENTITY";
export declare function orgSettingsKey(orgId: OrgId, name: OrgSettingName): OrgKey;
/**
 * The company's old engine-model row, `ORG#<org>#SETTINGS` / `ENGINE_MODEL`. DEPRECATED (model system slice 3): nothing writes it any more. The company record (`MODEL_SELECTION_POLICY`, version 2) holds the same choice as pins;
 * the one reader is that record's migration, which folds a row still there into pins and deletes it in the same write. Delete this key with the migration once every company has been written at version 2.
 */
export declare function legacyEngineModelKey(orgId: OrgId): OrgKey;
/** The org-wide open-workspace counter; it replaces `DEVELOPER_LIMIT#ORGANIZATION`. */
export declare function orgLimitKey(orgId: OrgId): OrgKey;
/** One org's usage items for a UTC day (`day` is `YYYY-MM-DD`). */
export declare function orgUsageDayPk(orgId: OrgId, day: string): string;
export declare function orgUsageIndexKey(orgId: OrgId, at: string, opId: string): OrgKey;
/** One org's failure items for a UTC day (`day` is `YYYY-MM-DD`). */
export declare function orgFailureDayPk(orgId: OrgId, day: string): string;
export declare function orgFailureIndexKey(orgId: OrgId, endedAt: string, opId: string): OrgKey;
/** A3: the partition of an org's project catalog, one row per registered project. */
export declare function orgProjectCatalogPk(orgId: OrgId): string;
export declare function orgProjectCatalogKey(orgId: OrgId, name: string): OrgKey;
/** The partition holding every channel binding of one Slack team in one org. */
export declare function slackBindingPk(orgId: OrgId, teamId: string): string;
/** The sort-key prefix of a team's channel bindings, for a query on `slackBindingPk`. */
export declare const SLACK_BINDING_SK_PREFIX = "CHANNEL#";
export declare function slackBindingKey(orgId: OrgId, teamId: string, channelId: string): OrgKey;
/** The partition holding the workspace counters of one Slack team in one org. */
export declare function slackLimitPk(orgId: OrgId, teamId: string): string;
/** The sort-key prefix of a team's member counters, for a query on `slackLimitPk`. */
export declare const SLACK_LIMIT_MEMBER_SK_PREFIX = "MEMBER#";
export declare function slackMemberLimitKey(orgId: OrgId, teamId: string, userId: string): OrgKey;
export declare function slackOrganizationLimitKey(orgId: OrgId, teamId: string): OrgKey;
/** Whether a partition key is a `slackLimitPk`, which decides a counter's entity type. */
export declare function isSlackLimitPk(pk: string): boolean;
export type AgentItemSk = "META" | "DRAFT" | `VERSION#${string}` | `SHARE#${string}` | `EVENT#${string}`;
/** One agent's partition: its META, its DRAFT, immutable versions, shares and events. */
export declare function agentKey(orgId: OrgId, agentId: AgentId, sk: AgentItemSk): OrgKey;
/** The sort key of a published version; six digits keep a query on `VERSION#` in version order. */
export declare function agentVersionSk(version: number): `VERSION#${string}`;
/** The org's agent directory: one item per custom agent, for listing without reading every partition. */
export declare function agentDirectoryKey(orgId: OrgId, agentId: AgentId): OrgKey;
/** The item that makes an agent's name unique in its org, ignoring case and surrounding spaces. */
export declare function agentNameKey(orgId: OrgId, name: string): OrgKey;
/** The index item that lists, per principal, the agents shared with it. */
export declare function principalSharesKey(orgId: OrgId, principal: AgentPrincipal, agentId: AgentId): OrgKey;
/** The index item that lists, per principal, the chains shared with it (chains have their own partition, so an agent listing never sees them). */
export declare function principalChainSharesKey(orgId: OrgId, principal: AgentPrincipal, chainId: ChainId): OrgKey;
/** The roster item that puts an agent on a project. */
export declare function projectAgentKey(orgId: OrgId, project: string, agentId: AgentId): OrgKey;
export type SkillItemSk = "META" | `VERSION#${string}`;
export declare function skillKey(orgId: OrgId, skillId: SkillId, sk: SkillItemSk): OrgKey;
/** The org's skill directory: one item per skill, for listing without reading every partition. */
export declare function skillDirectoryKey(orgId: OrgId, skillId: SkillId): OrgKey;
/** The item that makes a skill's name unique in its org. A skill name is already lower case (`^[a-z0-9][a-z0-9-]{0,63}$`). */
export declare function skillNameKey(orgId: OrgId, name: string): OrgKey;
/** The index item that lists an agent's recent tasks, newest last; `createdAt` is an instant. */
export declare function agentTasksKey(orgId: OrgId, agentId: AgentId, createdAt: string, taskId: string): OrgKey;
/**
 * The item that remembers one run's start (H2): one per (org, request id), written in the same transaction as the run, so a repeat of the
 * request is answered from it. The org is in the key, so another org's request with the same id is a different request.
 */
export declare function runRequestKey(orgId: OrgId, requestId: string): OrgKey;
/** An org's settings for one built-in agent: the version it pinned, its budget and its accountable person. */
export declare function builtinSettingsKey(orgId: OrgId, agentId: AgentId): OrgKey;
/** An approval record: a pending change, a write waiting for a person, or a step waiting for one. */
export declare function approvalKey(orgId: OrgId, approvalId: ApprovalId): OrgKey;
/**
 * The global index of approvals still open, in the order they expire (ids only: the item names the org and the approval, and a
 * reader re-checks `orgId` on the record it points at). `expiresAt` is an instant.
 */
export declare function openApprovalKey(expiresAt: string, orgId: OrgId, approvalId: ApprovalId): OrgKey;
/** The item that lists one approval for one person who may be asked to decide it (an id it names, or a candidate of its rule). */
export declare function approverIndexKey(orgId: OrgId, developerId: string, approvalId: ApprovalId): OrgKey;
/**
 * The item that remembers what one request to change an agent did (R18): one per (org, developer, request id), written in the same
 * transaction as the change, so a repeat of the request is answered from it and writes nothing.
 */
export declare function agentRequestKey(orgId: OrgId, developerId: string, requestId: string): OrgKey;
/** A company's agent guardrails: one row holding the document and its revision. */
export declare function agentGuardrailsKey(orgId: OrgId): OrgKey;
/** An org's company AI sources (Plan 3 Task 24b): one item holding the sources, their order and its revision. */
export declare function modelSourcesKey(orgId: OrgId): OrgKey;
/** What one finished run cost, listed by project, agent and path for the estimates (`endedAt` is an instant). */
export declare function runCostKey(orgId: OrgId, project: string, agentId: AgentId, path: string, endedAt: string, taskId: string): OrgKey;
/** One track-record sample (a claim in one round of one task), listed by project and stage; `createdAt` is an instant, `round` a workflow revision or a candidate digest prefix. */
export declare function outcomeSampleKey(orgId: OrgId, project: string, stage: string, createdAt: string, taskId: string, claim: string, round: string): OrgKey;
/** The copy of a scored sample, listed by when it was scored, so the rate reads exactly the last 30 days by score time. */
export declare function outcomeScoredKey(orgId: OrgId, project: string, stage: string, scoredAt: string, taskId: string, claim: string, round: string): OrgKey;
/** What one run (a task, or the operation of Slack work) cost an agent in a month, for the agent's recent runs. */
export declare function agentRunsKey(orgId: OrgId, month: string, agentId: AgentId, runId: string): OrgKey;
/** The partition of an org's comment-trigger opt-outs: one item per (repository, project), listed with one query. */
export declare function commentTriggerOptOutsPk(orgId: OrgId): string;
/** The sort-key prefix of every project's opt-out for one repository (`owner/name`, lower case), for a query on `commentTriggerOptOutsPk`. */
export declare function commentTriggerOptOutRepositoryPrefix(repository: string): string;
/** An opt-out of the repository-level comment rule for one repository on one project. The repository is `owner/name` (letters, digits, `_`, `.`, `-`: no `#`). */
export declare function commentTriggerOptOutKey(orgId: OrgId, repository: string, project: string): OrgKey;
/** The partition of an org's comment-trigger events (an opt-out applied or lapsed); a lapse is also the notice maintainers and admins are shown. */
export declare function commentTriggerEventsPk(orgId: OrgId): string;
/** One event of `kind` ("applied" or "lapsed", so each kind lists on its own); `at` is an instant and `eventId` makes the key unique. */
export declare function commentTriggerEventKey(orgId: OrgId, kind: "applied" | "lapsed", at: string, eventId: string): OrgKey;
/** What one run looked up and keeps for its own length (a repository scan, a connector's label names): one item per (org, task, kind, name). */
export declare function runCacheKey(orgId: OrgId, taskId: string, kind: string, name: string): OrgKey;
/** The partition holding the items a task's agent created during its run (Task 20b): a later change to one of them is the run's own. */
export declare function agentItemsPk(orgId: OrgId, taskId: string): string;
/** One item the run created: `<connector>#<value>`, the value as the connector's item path names it. */
export declare function agentItemKey(orgId: OrgId, taskId: string, connector: string, value: string): OrgKey;
export type ChainItemSk = "META" | "DRAFT" | `VERSION#${string}` | `SHARE#${string}` | `EVENT#${string}`;
/** One chain's partition: its META, its DRAFT, immutable versions, shares and events. */
export declare function chainKey(orgId: OrgId, chainId: ChainId, sk: ChainItemSk): OrgKey;
/** The sort key of a published chain version; six digits keep a query on `VERSION#` in version order. */
export declare function chainVersionSk(version: number): `VERSION#${string}`;
/** The org's chain directory: one item per chain, for listing without reading every partition. */
export declare function chainDirectoryKey(orgId: OrgId, chainId: ChainId): OrgKey;
/** The item that makes a chain's name unique in its org, ignoring case and surrounding spaces. */
export declare function chainNameKey(orgId: OrgId, name: string): OrgKey;
export type ChainRunItemSk = "META" | `STEP#${string}` | `EVENT#${string}`;
/** One chain run's partition: its META, one item per step attempt and its event log. */
export declare function chainRunKey(orgId: OrgId, runId: ChainRunId, sk: ChainRunItemSk): OrgKey;
/** The sort key of a step attempt in a run; four digits keep a query on `STEP#` in order. */
export declare function stepSk(seq: number): `STEP#${string}`;
/** The sort key of a run event; six digits keep a query on `EVENT#` in order. */
export declare function runEventSk(seq: number): `EVENT#${string}`;
/** The index item that lists a chain's runs, newest last; `createdAt` is an instant. */
export declare function chainRunsByChainKey(orgId: OrgId, chainId: ChainId, createdAt: string, runId: ChainRunId): OrgKey;
/** The partition of a chain's run index: a list of the chain's runs queries it. */
export declare function chainRunsByChainPk(orgId: OrgId, chainId: ChainId): string;
/** The index item that lists a project's chain runs, newest last; `createdAt` is an instant. */
export declare function chainRunsByProjectKey(orgId: OrgId, project: string, createdAt: string, runId: ChainRunId): OrgKey;
/** The partition of a project's chain-run index: a list of the project's runs queries it. */
export declare function chainRunsByProjectPk(orgId: OrgId, project: string): string;
/**
 * The global index of chain runs still open, in the order they are next due (ids only: the item names the org and the run, and a reader
 * re-checks `orgId` on the record it points at). `dueAt` is an instant.
 */
export declare function openChainRunKey(dueAt: string, orgId: OrgId, runId: ChainRunId): OrgKey;
/** The name a trigger's target goes by in keys: `CHAIN#<id>` or `AGENT#<id>`. */
export declare function triggerTargetKey(target: TriggerTarget): string;
/** A trigger's record. */
export declare function triggerKey(orgId: OrgId, triggerId: string): OrgKey;
/** The index item that lists a target's triggers (`targetKey` is `triggerTargetKey(target)`), and its counter at `COUNT`. */
export declare function targetTriggersKey(orgId: OrgId, targetKey: string, triggerId: string): OrgKey;
/** The counter of a target's triggers, beside the index items: a transaction that adds a trigger is held to `MAX_TRIGGERS_PER_TARGET` by it. */
export declare function targetTriggerCountKey(orgId: OrgId, targetKey: string): OrgKey;
/** The index item that lists the triggers a member created, so a removed or merged member's can be found. */
export declare function triggersByCreatorKey(orgId: OrgId, developerId: string, triggerId: string): OrgKey;
/** The index item dispatch reads: the triggers of the receiving hook only (`hookId` is `"github"` for GitHub's, which have none). */
export declare function triggerMatchKey(orgId: OrgId, source: EventSource, project: string, hookId: string, triggerId: string): OrgKey;
/**
 * The global list of schedule triggers whose schedule the scheduler does not hold as the trigger says (`scheduleStatus: "pending"`), for the sweep that repairs them. Like the
 * open-run list it names the org and the trigger and nothing else: a reader reads the record under that org's own key.
 */
export declare function pendingTriggerScheduleKey(orgId: OrgId, triggerId: string): OrgKey;
/** One thing a trigger did or was told, newest last; it expires with `TRIGGER_ACTIVITY_TTL_DAYS`. */
export declare function triggerActivityKey(orgId: OrgId, triggerId: string, at: string, eventKey: string): OrgKey;
/** A notice stored for a member to be shown (Plan 7) and posted (Plan 9), as Plan 3 stores budget alerts. */
export declare function triggerNoticeKey(orgId: OrgId, developerId: string, at: string, triggerId: string): OrgKey;
/** The count of runs one trigger started in one UTC hour (`hour` is `YYYY-MM-DDTHH`); it expires after two hours. */
export declare function triggerRateKey(orgId: OrgId, triggerId: string, hour: string): OrgKey;
/** The count of runs events and schedules started for the whole org in one UTC day (`day` is `YYYY-MM-DD`); it expires after two days. */
export declare function orgAutonomousKey(orgId: OrgId, day: string): OrgKey;
/**
 * The note that one trigger started a run for one subject (a pull request, an issue, an incident...) and when: the sort key is the SHA-256 of what names the subject. Dispatch
 * reads it so that an event on the subject the trigger's own run may have caused is not started again within `TRIGGER_SUBJECT_GUARD_MINUTES`; it expires after two hours.
 */
export declare function triggerSubjectKey(orgId: OrgId, triggerId: string, subject: {
    kind: string;
    id: string;
    url?: string | undefined;
}): OrgKey;
/** The sort keys inside one session's partition. Events sort by time, then id (`sessionEventSk`); legs by number (`sessionLegSk`). */
export type AgentSessionItemSk = "META" | `SHARE#${string}` | `FOLLOWER#${string}` | `PRESENCE#${string}` | `MESSAGE#${string}` | `TURN#${string}` | "LOCAL" | `EVENT#${string}` | `LEG#${string}` | `TAKE_OVER_FOLLOW_UP#${string}` | `REQUEST#${string}` | `HANDOFF_PENDING#${string}` | `ASK#${string}` | `ASKREQ#${string}` | `ASKLOCK#${string}` | "RETRIED";
/** One session's partition: its META header, shares, followers, who is looking now, messages, local turns, events, legs and the marks a take-over owes (`TAKE_OVER_FOLLOW_UP#<approvalId>`), the requests a stop or retry answered (`REQUEST#<requestId>`) and the one retry a session had (`RETRIED`). */
export declare function agentSessionKey(orgId: OrgId, sessionId: SessionId, sk: AgentSessionItemSk): OrgKey;
/** Live interaction A5: one "Ask about this task" record, `ASK#<askId>`, in the session's own partition. */
export declare function sessionAskKey(orgId: OrgId, sessionId: SessionId, askId: string): OrgKey;
/**
 * Live interaction A3: an Ask that is waiting for the chat service to answer it (`ASKREQ#<askId>`, in the session's partition). It holds ids and the state only, never the question (the
 * question travels in the queue message), and expires on its own.
 */
export declare function askRequestKey(orgId: OrgId, sessionId: SessionId, askId: string): OrgKey;
/** The one-at-a-time lock of a person's Asks on a session (`ASKLOCK#<developerId>`): held while one of their Asks is being answered, and it expires on its own. */
export declare function askLockKey(orgId: OrgId, sessionId: SessionId, developerId: string): OrgKey;
/** The index of the Asks a person asked, so erasing the person finds them: partition `ASKBY#<developerId>`, one item per Ask. It holds ids only and goes with the Ask. */
export declare function askByPersonKey(orgId: OrgId, developerId: string, sessionId: SessionId, askId: string): OrgKey;
/** The partition of one person's Ask index (what erasing the person queries). */
export declare function askByPersonPk(orgId: OrgId, developerId: string): string;
/**
 * The index of the Asks whose stored text names a person by their fixed label (`p_` and six hex digits), so erasing that person finds the other people's answers that mention them. Partition
 * `ASKMENTION#<tag>`; ids only.
 */
export declare function askMentionKey(orgId: OrgId, personTag: string, sessionId: SessionId, askId: string): OrgKey;
/** The partition of the Asks that mention one person label (what erasing that person queries). */
export declare function askMentionPk(orgId: OrgId, personTag: string): string;
/**
 * The expiry bucket of the Asks that expire on one day (`YYYY-MM-DD`): partition `ASKEXP#<day>`. The State table deletes by TTL only in named environments, so the 30 days are enforced by a sweep
 * that reads these buckets; ids only.
 */
export declare function askExpiryKey(orgId: OrgId, day: string, sessionId: SessionId, askId: string): OrgKey;
/**
 * Public edition: the number of Asks a project had on one UTC day (`YYYY-MM-DD`), one item per project in the day's partition `ASKCOUNT#<day>`. The daily audit event is made from it once the day is over. A count and a
 * project name only; it expires on its own.
 */
export declare function askCountKey(orgId: OrgId, day: string, project: string): OrgKey;
/** The partition of one day's Ask counts. */
export declare function askCountPk(orgId: OrgId, day: string): string;
/**
 * The aliases of an erased person that an Ask still being answered must not write (`ASKERASED#`, one item per erased person, keyed by their person label tag `p_xxxxxx`, never their developer id; kept at most
 * `ASK_RETENTION_DAYS` days; see register LI-2 in the lane report). The partition is the org's.
 */
export declare function askErasedAliasKey(orgId: OrgId, personTag: string): OrgKey;
/** The partition of an org's erased-person aliases. */
export declare function askErasedAliasPk(orgId: OrgId): string;
/**
 * Live interaction L1: the note that a Linear comment was handled (answered, or told the link), so the same delivery again does nothing twice. One item per comment id, ids only, expires on its own. The
 * partition is the org's.
 */
export declare function askLinearCommentKey(orgId: OrgId, commentId: string): OrgKey;
/**
 * Lane ask-linear: a comment Rovara posted on a Linear issue that has to be rewritten because the person it names was erased. One item per Ask (`<sessionId>#<askId>`), in the org's `ASKLINEARFIX`
 * partition: ids only (the comment's id and issue), never words. The ask maintenance run reads the partition, rewrites the comment from the Ask's already-scrubbed record, and removes the item.
 */
export declare function askLinearScrubKey(orgId: OrgId, sessionId: SessionId, askId: string): OrgKey;
/**
 * Lane ask-linear: the lasting record of a Linear comment that could not be rewritten after an erase (given up after the bounded tries). One item per Ask in the org's `ASKLINEARKEPT` partition, for an
 * admin to read: ids, a fixed reason word and counts only, never words. It is kept for a year.
 */
export declare function askLinearKeptKey(orgId: OrgId, sessionId: SessionId, askId: string): OrgKey;
/** The partition of the comments Rovara could not rewrite. */
export declare function askLinearKeptPk(orgId: OrgId): string;
/** The partition of the Linear comments that wait to be rewritten (what the ask maintenance run queries). */
export declare function askLinearScrubPk(orgId: OrgId): string;
/**
 * Live interaction F2: the partition of one diagnosis (`DIAGNOSIS#<id>`): its request (`REQUEST`, ids, the state and, while it waits, the context text), its result (`RECORD`) and the link to the
 * person who asked (`PERSON`, kept apart so erasure removes the person and keeps the diagnosis).
 */
export declare function diagnosisKey(orgId: OrgId, diagnosisId: string, part: "REQUEST" | "RECORD" | "PERSON"): OrgKey;
/** The index of the diagnoses a person asked for (`DIAGNOSISBY#<developerId>`, one item per diagnosis), so erasing the person finds their person-link rows. Ids only. */
export declare function diagnosisByPersonKey(orgId: OrgId, developerId: string, diagnosisId: string): OrgKey;
/** The partition of one person's diagnosis index. */
export declare function diagnosisByPersonPk(orgId: OrgId, developerId: string): string;
/** "One open diagnosis per ErrorRef": the item that says a tier's diagnosis for this error (`errorRefKey`) is open until an hour has passed. The partition is the org's. */
export declare function diagnosisOpenKey(orgId: OrgId, tier: "light" | "deep", errorKey: string): OrgKey;
/** The fixed-window counters of diagnoses: `light_person#<id>` (an hour), `light_project#<name>` (a day) and `deep_person#<id>` (a day). The partition is the org's. (2026-11-03: `light_org#all`, the Rovara-paid org day counter, is gone; customers pay for diagnoses.) */
export declare function diagnosisRateKey(orgId: OrgId, kind: "light_person" | "light_project" | "deep_person", subject: string): OrgKey;
/** The partition of one day's expiring Asks. */
export declare function askExpiryPk(orgId: OrgId, day: string): string;
/** A local session's transcript line, `TURN#<number>`; six digits keep a query on `TURN#` in order. */
export declare function sessionTurnSk(seq: number): `TURN#${string}`;
/** An event's sort key: `EVENT#<instant>#<eventId>`, so a query on `EVENT#` reads them in order. */
export declare function sessionEventSk(at: string, eventId: string): `EVENT#${string}`;
/** A leg's sort key; six digits keep a query on `LEG#` in leg order. */
export declare function sessionLegSk(seq: number): `LEG#${string}`;
/** The org's live index: one item per open session (and recently ended ones), keyed by session id. */
export declare function liveSessionKey(orgId: OrgId, sessionId: SessionId): OrgKey;
/**
 * Who is looking at which session, for the whole org, so the Live wall reads every tile's viewers in one query instead of one per session: one item per (session, person), written
 * by the same heartbeat as the session's own presence item and expiring with it. Display only; the session's own `PRESENCE#` items stay what a session's view reads.
 */
export declare function livePresenceKey(orgId: OrgId, sessionId: SessionId, developerId: string): OrgKey;
/** The sessions one person owns, newest last; `createdAt` is an instant. */
export declare function mySessionsKey(orgId: OrgId, developerId: string, createdAt: string, sessionId: SessionId): OrgKey;
/**
 * The cards one person dismissed from Home (Plan 5 Task 15), one item per card, in a partition of their own: a person's dismissals are read in one query and are never another person's.
 * `cardId` is `<kind>:<id>`.
 */
export declare function homeDismissedKey(orgId: OrgId, developerId: string, cardId: string): OrgKey;
/** The sessions on one project, newest last; `createdAt` is an instant. */
export declare function projectSessionsKey(orgId: OrgId, project: string, createdAt: string, sessionId: SessionId): OrgKey;
/** The sessions shared with one principal (a member, a project or the org), for "Shared with me". */
export declare function sharedSessionsKey(orgId: OrgId, principal: AgentPrincipal, sessionId: SessionId): OrgKey;
/** The item that remembers what one request on a session did (R18): one per (org, developer, request id), written in the change's own transaction. */
export declare function sessionRequestKey(orgId: OrgId, developerId: string, requestId: string): OrgKey;
/**
 * The item that counts one person's comments (`kind` "comment") or changes to them ("change") on one session in the current ten-minute window, or their messages to the agent
 * ("steer") in the current hour: `<kind>#<developerId>` in the session's rate partition. `steer_all` counts every person's messages to the agent on the session (its `developerId` is the word `session`).
 */
export declare function sessionRateKey(orgId: OrgId, sessionId: SessionId, developerId: string, kind: "comment" | "change" | "steer" | "steer_all" | "local_update" | "local_status" | "local_stop" | "ask" | "ask_day" | "ask_spent"): OrgKey;
/**
 * The count of a session's messages to the agent that are still queued (not yet taken by a step or answered), in the session's own partition. It goes up in the transaction that writes
 * a queued message and down in the one that answers it, so "nothing is queued" is one read, and it sits among the messages so retention reaches it (its sort key is not a message's).
 */
export declare function sessionQueuedSteersKey(orgId: OrgId, sessionId: SessionId): OrgKey;
/** What one task has cost so far, added to when a model key settles, so a session shows cost without summing keys. */
export declare function taskSpendKey(orgId: OrgId, taskId: string): OrgKey;
/** The global list of open sessions, swept every few minutes. A named exception to org scoping: ids and the org only; a reader re-checks `orgId` on the record. */
export declare function openAgentSessionKey(orgId: OrgId, sessionId: SessionId): OrgKey;
/** The global list of sessions that ended on one UTC day (`day` is `YYYY-MM-DD`), for the retention job. Ids and the org only. */
export declare function endedSessionWorkKey(day: string, orgId: OrgId, sessionId: SessionId): OrgKey;
/** Where the sweep remembers how far it got. A global item holding no org. */
export declare const SESSION_SWEEP_CURSOR_KEY: OrgKey;
/**
 * A session's own record of an outside place it follows (`BINDING#<kind>`: `slack_thread`, `linear_issue` or `tracker_item`), in a partition of its own, not the session's. The Slack notifier writes it, and
 * an IAM grant can limit a writer by partition key only, so keeping it out of the session partition keeps that role away from the session's META, shares and everything else in it.
 */
export declare function sessionBindingKey(orgId: OrgId, sessionId: SessionId, kind: SessionBinding["kind"]): OrgKey;
/** The item that binds one outside surface (a Slack thread, a Linear issue or a tracker ticket) to one session: one binding per surface per org. */
export declare function sessionSurfaceKey(orgId: OrgId, binding: SessionBinding): OrgKey;
/** One person's change notice (ids only), kept for the catch-up feed; `at` is an instant and `n` orders notices written in one instant. */
export declare function changesKey(orgId: OrgId, developerId: string, at: string, n: number): OrgKey;
/** A project's session counts for one UTC month (`month` is `YYYY-MM`). */
export declare function projectMonthStatsKey(orgId: OrgId, project: string, month: string): OrgKey;
/** A script token's record (UX5b): its hash, scope and life. Read on every request the token makes. */
export declare function scriptTokenKey(orgId: OrgId, tokenId: string): OrgKey;
/** The company's list of script tokens, one row per token (who made it), for the settings screen and the per-person limit. */
export declare function orgScriptTokensKey(orgId: OrgId, tokenId: string): OrgKey;
/** A project's code settings (self-approval, merge method, reviewers). */
export declare function codeSettingsKey(orgId: OrgId, project: string): OrgKey;
/** A project's playbook ("How we work"): the process the project runs by default. */
export declare function projectPlaybookKey(orgId: OrgId, project: string): OrgKey;
/** The partition holding everything the learning loop keeps for one project: its corrections, suggestions, rules and counters. */
export declare function projectLearningPk(orgId: OrgId, project: string): string;
/** One item of a project's learning partition (`STATE`, `CORRECTION#<createdAt>#<id>`, `SUGGESTION#<id>`, ...). The sort key is the caller's, so it is checked to stay one segment list. */
export declare function projectLearningKey(orgId: OrgId, project: string, sk: string): OrgKey;
/** The resume point of a company-wide learning walk (`close`, `sweep`, `erase#<developerId>`); outside the project partitions, and it holds no text. */
export declare function learningWalkKey(orgId: OrgId, kind: string): OrgKey;
/** How long recent tasks of one project took, per path (`QUICK` or `FULL`), for the plan's time estimate. */
export declare function durationHistoryKey(orgId: OrgId, project: string, path: "QUICK" | "FULL"): OrgKey;
/** Which member of the org a GitHub account (by its numeric id) is linked to, for telling an approval from a requester's. */
export declare function githubMemberKey(orgId: OrgId, githubUserId: string): OrgKey;
/** The GitHub account a member of the org linked, the other way round from `githubMemberKey`. */
export declare function memberGithubKey(orgId: OrgId, developerId: string): OrgKey;
/** The setup draft Rovara wrote for a project, waiting for a maintainer. */
export declare function setupDraftKey(orgId: OrgId, project: string): OrgKey;
/** The company's locks on setup (SH29: the setup run's limits and the other locks), one row per company. */
export declare function setupLocksKey(orgId: OrgId): OrgKey;
/** A project's own limits for a setup run, in the project's setup partition beside the run's pointer (so a walk that removes the project's setup items finds it). */
export declare function setupLimitsKey(orgId: OrgId, project: string): OrgKey;
/** One person's discarded work, kept 7 days. */
export declare function trashKey(orgId: OrgId, developerId: string, taskId: string): OrgKey;
/**
 * Which Rovara task a GitHub pull request was merged as (SRL-3): one partition for the company, one item for each repository and merge commit (both lower-cased), so a revert that names a
 * commit finds the pull request, a commit id is never looked up across companies, and the company's close erases the whole partition without first finding its repositories.
 */
export declare function mergeCommitIndexKey(orgId: OrgId, repositoryFullName: string, mergeCommit: string): OrgKey;
/** Which task a pull request head belongs to, so a check or status event that carries only a commit finds its task. */
export declare function prHeadKey(orgId: OrgId, repositoryId: string, headSha: string): OrgKey;
/**
 * Items in the task's own partition (`DEVTASK#<taskId>`, a named exception to org scoping like the task itself): the items carry `orgId` and a reader
 * re-checks it. One tracking item per pull request of the task.
 */
export declare function mergeTrackingKey(taskId: string, repositoryId: string, number: number): {
    pk: string;
    sk: string;
};
/**
 * A reminder one reviewer was sent about one pull request (Plan 6 Task 18), in the reviewer's own partition of the org: Home reads it to show the reviewer the pull request
 * that waits for them. One item per reviewer and pull request.
 */
export declare function reviewWaitKey(orgId: OrgId, developerId: string, taskId: string, repositoryId: string, number: number): OrgKey;
/** Who one pull request's reminders went to, in the task's own partition (it carries `orgId`, and a reader re-checks it): so a reminder can be taken away when it no longer applies. */
export declare function reviewNudgeLedgerKey(taskId: string, repositoryId: string, number: number): {
    pk: string;
    sk: string;
};
/** One milestone of a task: the `n`th of its kind (`n` from 0; six digits keep them in order). */
export declare function codeMilestoneKey(taskId: string, kind: string, n: number): {
    pk: string;
    sk: string;
};
/**
 * The id of one ticket in its project's intake partition: the first 32 hex characters of the SHA-256 of `<system> NUL <id>`. The same ticket is always the same id, which is the
 * dedupe by `externalRef`; the id is what a route names, so a ticket's own text never goes into a path.
 */
export declare function intakeItemIdOf(system: string, id: string): string;
/**
 * One ticket an intake channel handed over, in its project's partition of the org. It says whether the ticket waits for a member, is starting or has started a session. Listing a
 * project's waiting items is one query on the partition.
 */
export declare function intakeItemKey(orgId: OrgId, project: string, itemId: string): OrgKey;
/**
 * One intake source (a place work is asked for, turned on by a maintainer's approval), in a global partition with the org and project in the sort key, so the poll finds every due
 * source with one query (the same shape as the open-session list). A project's own sources are the ones whose sort key begins with `<org>#<project>#`.
 */
export declare function intakeSourceKey(orgId: OrgId, project: string, sourceId: string): OrgKey;
/** How many sources a project holds, kept beside them so that the most a project may have is enforced in one conditional update (two applies at once cannot both take the last place). */
export declare function intakeSourceCountKey(orgId: OrgId, project: string): OrgKey;
/** What the poll counts a source's reads in, per hour (`hour` is `YYYY-MM-DDTHH`): the cap on reads an hour is a conditional count on this item. */
export declare function intakeCallsKey(orgId: OrgId, sourceId: string, hour: string): OrgKey;
/**
 * A notice to one maintainer that an intake source keeps failing (the poll could not read it for an hour), in the maintainer's own partition of the org like a trigger's notice
 * (`triggerNoticeKey`): fixed words and ids only. One per source and maintainer per notice window.
 */
export declare function intakeNoticeKey(orgId: OrgId, developerId: string, at: string, sourceId: string): OrgKey;
/** Slice 5: the project's ticket updates settings (comments on the ticket that started a task, and the opt-in status changes). One item per project. */
export declare function ticketUpdatesSettingsKey(orgId: OrgId, project: string): OrgKey;
/** Slice 5: how many ticket updates the org sent to one tracker (`system`: linear, jira or github) in one hour (`YYYY-MM-DDTHH`): the rate limit is a conditional count on this item. */
export declare function ticketUpdateCallsKey(orgId: OrgId, system: string, hour: string): OrgKey;
/** Slice 5: the last time a ticket update was skipped because the org's connection to a tracker may not write (or the tracker refused it). Ids and a code only. */
export declare function ticketWriteAccessKey(orgId: OrgId, system: string): OrgKey;
/**
 * A ticket's label event that intake has taken in (one item per event), so a webhook that is delivered again, or replayed, is the same event and starts nothing more. `eventId` is the
 * event's own key (the label added, the change, the time); it is hashed here, so nothing a person typed is a key.
 */
export declare function intakeEventKey(orgId: OrgId, project: string, itemId: string, eventId: string): OrgKey;
/**
 * A tracker act (a label added, or an assignee set, by one Jira changelog change) that intake has acted on for a company, one item per company, site, change and act, whichever project's hook
 * or poll it came through. It is how a real act that a person made is started from once: the same act handed to a second project (a replay by someone who holds that hook's secret) finds it
 * taken. The act (its kind and value) is part of the key because one change may add several labels, each a separate request. `site` is the tracker's host and `changeId` the tracker's own id
 * for the change; all are hashed together here, so nothing a sender typed is a key.
 */
export declare function intakeChangeKey(orgId: OrgId, system: string, site: string, changeId: string, act: {
    kind: string;
    value: string;
}): OrgKey;
/**
 * A note that Rovara itself wrote to a ticket (a label, an assignment, or any other change), so that the event the tracker sends back for it is told apart from a member's act whatever
 * account the write went through (a member's own key, an app acting as them). `kind` is what was written: `label` or `assignee` (with the value, hashed here) or `touch` (some other
 * change to the ticket; no value). `ticketId` is the ticket's intake item id, or for a write that made a new ticket, the id of its scope (the repository).
 */
export declare const INTAKE_OWN_WRITE_KINDS: readonly ["label", "assignee", "touch"];
export type IntakeOwnWriteKind = (typeof INTAKE_OWN_WRITE_KINDS)[number];
export declare function intakeOwnWriteKey(orgId: OrgId, ticketItemId: string, kind: IntakeOwnWriteKind, value: string): OrgKey;
/** TE-H1 browser evidence, slice 3: the project's recipe as its owner saved it on the recipe page (which pages to photograph, the app's start command, the sign-in's form). One row per project in one company; holds no secret. */
export declare function projectBrowserEvidenceRecipeKey(orgId: OrgId, name: string): OrgKey;
/**
 * Guided onboarding L2-1 (DEC 254o a): a company's claim on a project NAME it chose, beside the project's globally unique id. Only the company's
 * own partition is ever read or written for a name, so whether another company uses the same name is never asked.
 */
export declare function orgProjectNameClaimKey(orgId: OrgId, name: string): OrgKey;
/** "Test this model" (broker aws/company-test-model-routes.ts): the one cost preview a person may confirm next. One row per person (a new preview replaces it; its confirm deletes it). */
export declare function orgModelTestConfirmKey(orgId: OrgId, personId: string): OrgKey;
/** The company's identity-linking setting ("Recognise people by their work email"): `ORG#<org>#SETTINGS` / `IDENTITY`. Absent means ON. */
export declare function identityLinkingSettingKey(orgId: OrgId): OrgKey;
