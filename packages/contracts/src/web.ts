import "./web-init.js";
export { SCRIPT_TOKEN_PERMISSIONS, SCRIPT_TOKEN_DEFAULT_DAYS, SCRIPT_TOKEN_MAX_DAYS, CreateScriptTokenBodySchema, ScriptTokenMetadataListSchema, CreatedScriptTokenMetadataSchema, RevokedScriptTokenMetadataSchema, type CreateScriptTokenBody } from "./script-tokens.js";
export { configureZodForCsp } from "./web-init.js";
export { forwardReader, type ForwardReader, SessionViewSchema, type SessionView, SessionViewReaderSchema, SessionResponseSchema, SessionResponseReaderSchema, CLOSE_MESSAGES, SessionCloseResponseSchema, SessionCloseResponseReaderSchema, SessionBoundCloseBodySchema, type SessionBoundCloseBody, SessionStepTaskResponseSchema, SessionStepTaskResponseReaderSchema, SessionTileSchema, type SessionTile, SessionTileReaderSchema, SessionListSchema, type SessionList, SessionListReaderSchema, SessionEventReaderSchema, SessionEventPageSchema, type SessionEventPage, SessionEventPageReaderSchema, ProjectOverviewSchema, type ProjectOverview, ProjectOverviewReaderSchema, ProjectTasksSchema, type ProjectTasks, ProjectTasksReaderSchema, NeedsConfirmationSchema, type NeedsConfirmation } from "./session-views.js";
export { SESSION_MESSAGE_MAX_CHARS, PRESENCE_HEARTBEAT_SECONDS, SessionIdSchema, STATUS_WORDS, LEVEL_WORDS, SessionMessageSchema } from "./agent-sessions.js";
export { projectAllows, isAllowedDomain, firstRefusedDomainIndex, ProjectRoleSchema, type ProjectRole, type ProjectPermission, PROJECT_PERMISSIONS, ProjectStatusSchema, type ProjectStatus, ProjectSetupStatusSchema, type ProjectSetupStatus, AppProjectSummarySchema, type AppProjectSummary, AppProjectDomainStatusSchema, AppProjectDetailSchema, type AppProjectDetail, ProjectArchiveResponseSchema, type ProjectArchiveResponse, ProjectSetupCheckBodySchema, type ProjectSetupCheckBody, ProjectSetupCheckResponseSchema, type ProjectSetupCheckResponse, ProjectMemberSourceSchema, type ProjectMemberSource, ProjectMemberSchema, type ProjectMember, ProjectMembersResponseSchema, type ProjectMembersResponse, PutProjectMemberBodySchema, type PutProjectMemberBody, ProjectMemberChangeResponseSchema, type ProjectMemberChangeResponse, RemoveProjectMemberBodySchema, ProjectMemberRemoveResponseSchema, type ProjectMemberRemoveResponse, AppProjectsResponseSchema, type AppProjectsResponse, ALLOWED_DOMAIN_MESSAGE, StoredAllowedDomainSchema, AllowedDomainSchema, ProjectSettingsBodySchema, type ProjectSettingsBody, ProjectSettingsResponseSchema, type ProjectSettingsResponse, SettingsProofSchema, type SettingsProof, SettingsHeldSchema, type SettingsHeld, ProjectSettingsUndoBodySchema, type ProjectSettingsUndoBody } from "./app-projects.js";
export { ModelListSchema, principalKey, isBuiltinAgentId, atLeast, AGENT_NAME_MAX, AGENT_DESCRIPTION_MAX, BUILTIN_AGENT_IDS, ROVARA_CODE_AGENT_ID, AgentIdSchema, SkillIdSchema, AgentOwnerSchema, AgentPrincipalSchema, AGENT_ACCESS_LEVELS, AgentAccessLevelSchema, AutonomySchema, BaseRefSchema } from "./agent.js";
export { ThinkingLevelSchema } from "./models.js";
export { StepThinkingLevelSchema, MAX_RECIPE_STEPS, CODING_STEP_KINDS, AGENT_STEP_KINDS, STEP_TOOLS, ToolGrantSchema, StepSettingsSchema, StepSpecSchema, RecipeOverlaySchema, ResolvedRecipeSchema } from "./agent-recipe.js";
export { errorStatus, agentXError, AgentXErrorCodeSchema, type AgentXErrorCode, LAST_OWNER_MESSAGE, projectNameTakenMessage, projectArchivedMessage, INVITE_WRONG_EMAIL_MESSAGE, GITHUB_INSTALLATION_TAKEN_MESSAGE, AgentXError, githubNotConnectedMessage } from "./errors.js";
export { scopeKey, pauseKey, spendOriginKind, suggestedMonthTopUpUsd, LEAD_APPROVAL_THRESHOLD_USD, ADMIN_APPROVAL_THRESHOLD_USD, MAX_RUN_LIMIT_USD, type RunEstimateRange, DEFAULT_RUN_ESTIMATE_USD, RunEstimateSchema, type RunEstimate, RUN_LIMIT_BLOCK_PREFIX, RUN_LIMIT_WAITING_PREFIXES, runLimitWaitingText, isRunLimitBlockReason, runLimitBlockText, planRunLimitSubject, heldPlanStartKey, runLimitAskedKey, RUN_LIMIT_ASK_COOLDOWN_MS, TESTING_ALLOWANCE_USD, PER_TEST_CAP_USD, DEFAULT_MAX_AGENT_MONTHLY_USD, DEFAULT_MAX_PER_RUN_CEILING_USD, DEFAULT_OWNER_AGENT_BUDGET_CAP_USD, ESTIMATE_HISTORY_SIZE, ESTIMATE_MIN_SAMPLES, SPEND_REQUEST_TTL_DAYS, WRITE_APPROVAL_TTL_DAYS, CHANGE_APPROVAL_TTL_DAYS, OWNER_ANSWER_HOURS, MAX_PENDING_APPROVALS_PER_STEP, DEFAULT_MAX_AUTONOMY, APPROVAL_EXECUTING_RETRY_MINUTES, type BudgetScope, type PauseScope, FINALIZE_DELAY_MS, KEY_EXPIRY_GRACE_MS, FINALIZED_SETTLE_WINDOW_MS, sourceCounter, modelCounter, personalCounter, type SpendOriginKind, SPEND_ORIGIN_KINDS, originCounter, MAX_SPEND_SETTING_USD, ProjectAiSettingsSchema, DEFAULT_MEMBER_ACCEPT_RUN_LIMIT_USD, type ProjectAiSettings, defaultProjectAiSettings, SpendPolicyFieldsSchema, SpendPolicySchema, type SpendPolicy, memberAcceptRunLimitUsd, defaultSpendPolicy, TRIAL_LIMITS_R49, SPEND_REQUEST_KINDS, type SpendRequestKind, SPEND_REQUEST_STATUSES, type SpendRequestStatus, SPEND_APPROVER_ROLES, type SpendApproverRole, SPEND_REQUEST_REASON_MAX, SPEND_RESUME_INSTRUCTIONS, type OwnerCapChange, type SpendRequestRecord } from "./spend.js";

// PLAN6: export its reader schemas when the owning plan lands; Part A does not invent their shapes. The plan card reads the time estimate and the plan check's words (staging 0.4.10).
export { formatMinutes, CRITIC_NOT_CHECKED_LINE, MergeDoneReaderSchema, INTENT_ANSWER_MAX_CHARS, ANSWER_EVERY_QUESTION_MESSAGE, answerSourceLine, plainAnswerText, ANSWER_SOURCES_MAX } from "./rovara-code.js";
// MARK-READY round 2: the merge wait's asks that a person's press lets Rovara go on from ("Fix conflict"), as Code words them.
export { workflowMergeWaitRetryOffered, mergeWaitRetryLabel } from "./rovara-code.js";
// A coding run that needed no code change: the task page shows what the agent found (the words, and the stop they belong to).
export { NO_CHANGE_FOUND_HEADER, NO_CHANGE_NEEDED_LINE, NO_CHANGE_NO_CONCLUSION_LEAD, NO_CHANGE_COMMANDS_HEADER, NO_CHANGE_CHOICES_PAGE, NO_CHANGE_CHOICES_NO_THREAD, noChangeHasThread, isNoCodeChangedReason } from "./no-change-findings.js";

export { DeveloperSignInMethodSchema, AppMeResponseSchema, AppMeResponseReaderSchema, type AppMeResponse, LinkedIdentitySchema } from "./developer-web.js";
export { OrgRoleSchema, type OrgRole } from "./org.js";
export { RealtimeNoticeSchema, RealtimeTokenResponseSchema, parseRealtimeChannel, sessionChannel, type RealtimeNotice, type RealtimeTokenResponse } from "./realtime.js";
export { RealtimeNoticeReaderSchema, RealtimeTokenResponseReaderSchema, ChangesFeedPageReaderSchema, type ReadRealtimeNotice, type ReadFeedNotice } from "./realtime-readers.js";
export { PendingConfirmationReaderSchema, PendingAdminApprovalReaderSchema, ApiErrorResponseReaderSchema } from "./pending-api.js";

export type { OrgId } from "./org.js";

export * from "./app-nav.js";

export { TICKET_PATTERN } from "./confirmation.js";
export { AppOrgMembersResponseSchema, AppOrgMembersResponseReaderSchema, SetMyNameBodySchema, type SetMyNameBody, SetMyNameResponseSchema, type SetMyNameResponse, SetMyNameResponseReaderSchema } from "./developer-web.js";
export { SessionMessageReaderSchema, SessionMessagePageReaderSchema, SessionFollowResponseReaderSchema, SessionPresenceResponseReaderSchema } from "./session-views.js";
export { SessionMessageIdSchema, SessionAnchorInputSchema, type SessionAnchorInput, type SessionAnchorRef } from "./agent-sessions.js";
export { DeveloperTaskViewSchema, TASK_MESSAGE_MAX_CHARS, TaskMessageViewSchema, type TaskMessageView } from "./developer-tasks.js";
export { QUEUED_REASON, QUEUED_PLAIN, QUEUE_PER_PERSON_MAX, placeInLine, queuedLine, queuedConfirmation, queueFullWords } from "./queued-words.js";
/** Never quietly unverified: how Rovara's rerun of the builder's own tests ended for a task with no selected check, and the sentence that says it (the same words as Rovara Code's pull request). */
export { agentRerunOutcome, agentRerunSentence, type AgentRerunOutcome } from "./task-workflow.js";

export { TaskResponseSchema, TaskResponseReaderSchema } from "./task-response.js";

export { DeveloperTaskViewReaderSchema } from "./session-views.js";
export { SessionAnchorRefSchema } from "./agent-sessions.js";
export { DIFF_FILES_PAGE_MAX, DIFF_PATCH_MAX_BYTES, SessionDiffSchema, SessionDiffReaderSchema, type SessionDiff } from "./session-views.js";

export { HomeCardSchema, type HomeCard, HomeCardReaderSchema, HomeResponseSchema, type HomeResponse, HomeResponseReaderSchema, HomeButtonSchema, HomeCardIdSchema, HomeDismissResponseSchema, HomeDismissResponseReaderSchema, HOME_NOT_DISMISSIBLE } from "./home.js";
export { LiveFilterSchema, LiveTileSchema, LiveTileReaderSchema, LiveResponseSchema, LiveResponseReaderSchema, SessionWhereViewSchema, ProjectOverviewProjectSchema, ProjectOverviewYouSchema, ProjectOverviewAgentSchema, ProjectOverviewBudgetSchema, ProjectOverviewLearningSchema, type ProjectOverviewLearning } from "./session-views.js";
export { LIVE_FILTERS, LIVE_VIEWING_MAX, SESSION_STATUS_WORDS } from "./agent-sessions.js";

export * from "./agent-web-views.js";

export { SessionMakeAgentBodySchema, AgentOriginViewSchema } from "./agent-sessions.js";

export * from "./onboarding.js";

export { ChainRunViewReaderSchema } from "./chain-session.js";

export { OrgMemberRoleChangeBodySchema, OrgMemberRoleChangeResponseSchema, OrgMemberRoleChangeResponseReaderSchema } from "./developer-web.js";

export { MemberRemovalBodySchema, MemberRemovalPreviewSchema, MemberRemovalPreviewReaderSchema, MemberRemovalStartedSchema, MemberRemovalStartedReaderSchema, MemberRemovalStatusSchema, MemberRemovalStatusReaderSchema, PendingHandOversSchema, PendingHandOversReaderSchema, FinishHandOverBodySchema } from "./member-removal-web.js";

export { AppOrgInvitesResponseSchema, AppOrgInvitesResponseReaderSchema } from "./developer-web.js";

// Lane A: canonical invite review/recovery, isolated from other admin lanes.
export { OrgInvitePublicIdSchema, AppOrgInviteStatusSchema } from "./developer-web.js";
export { OrgIdSchema } from "./org.js";

// Lane A: safe reviewed invite creation receipts.
export { ReviewedInviteCreateBodySchema, InviteCreateReceiptSchema, ReviewedInviteCreateResponseSchema } from "./invite-creation.js";

// Lane A: strict read-only monthly base budget settings.
export { AdminBudgetMicrodollarsSchema, AdminMonthlyBaseLimitSchema, AdminBudgetSettingsSchema, type AdminBudgetSettings } from "./admin-budget.js";

// Lane A G1: pure finite stop calculation and exact display; no runtime admission.
export { calculateTaskStop, TaskStopAdmissionInputSchema, type TaskStopAdmissionInput, TaskStopCalculationInputSchema, TaskStopMicrousdSchema, type TaskStopCalculation, type TaskStopBindingScope } from "./task-stop.js";
export { UNDER_A_CENT, estimateWords, formatUsdMicrodollars, limitWords, microsOfUsd, spentWords } from "./money-format.js";
export { KEEP_GOING_LABEL, KEEP_GOING_LIMIT_LABEL, KEEP_GOING_TITLE, keepGoingQuestion, PLANNING_ALLOW_MORE_LABEL, PLANNING_CLOSE_TASK_LABEL, PLANNING_MORE_TITLE, PLANNING_REST_LINE, PLAN_CONFIRM_ABOVE_USD, PLAN_NEEDS_ADMIN_WORDS, PLAN_PRICED_MARK, WHO_APPROVES_ADMIN_VALUE, WHO_APPROVES_LABEL, isPricedFromPlanText, planEstimateWords, planNeedsAdminWords, planningEstimateWords, planningMoreQuestion } from "./money-words.js";
export { memberPreview, plannedOnly } from "./plan-priced-quote.js";

// Cost controls (owner decisions 2026-12-06, Code PR 1923): the task ceiling and the month's alerts and forecast, one rule for Code and Cloud.
export * from "./task-ceiling.js";
export { PAUSED_AT_LIMIT_STOPS, isPausedAtLimit, type PausedAtLimitFacts } from "./developer-tasks.js";
export * from "./monthly-limit-alerts.js";

// Lane A G1: current company ceiling read alias; other policy scopes are not loaded.
export { TaskStopCeilingReadSchema, type TaskStopCeilingRead } from "./task-stop-ceiling.js";

// Lane A G1: configured company default composed with the one existing ceiling.
export { TaskStopCompanyPolicySchema, TaskStopCompanyReadSchema, type TaskStopCompanyRead } from "./task-stop-company.js";

// Lane A G1: exact default micros and the narrow existing-agent limit read.
export { DEFAULT_MAX_PER_RUN_CEILING_MICROUSD } from "./spend.js";
export { TaskStopAgentReadSchema, type TaskStopAgentRead } from "./task-stop-agent.js";

// Lane A G1: versioned project intent, preserved but not set by legacy settings writes.
export { TaskStopProjectPolicySchema, type TaskStopProjectPolicy, TaskStopProjectReadSchema, type TaskStopProjectRead } from "./task-stop-project.js";

// Lane B reviewed project archive boundary.
export * from "./reviewed-project-archive.js";

// Lane B reviewed restore boundary.
export * from "./reviewed-project-restore.js";
export * from "./project-lifecycle.js";
export * from "./ticket-updates.js";
export * from "./project-setup-status.js";
export * from "./app-wiki.js";
export * from "./app-wiki-view.js";
export * from "./app-wiki-corrections.js";
export * from "./app-wiki-setup.js";
export * from "./app-package-tokens.js";
// Lead 4 J3: the smart Just answer's web door and the start box's path suggestion.
export * from "./app-answers.js";
export * from "./app-setup-repair.js";

// Lane B: browser-safe project-scoped working-branch page data.
export * from "./app-working-branches.js";
export { isPlaceholderDisplayName, isReservedDisplayName } from "./display-name.js";

// "How we work": the project playbook and its effective view (the How we work tab).
export * from "./project-playbook.js";
export * from "./design-review.js";
export * from "./design-review-state.js";
export { CODE_CITATION_UNCHECKED, codeCitationInPacket, codeCitationLinkPath, type CitablePacketItem } from "./design-review-citation-links.js";
export * from "./design-review-words.js";
export * from "./how-we-work.js";
export * from "./how-we-work-track-record.js";

// v1.2 learning loop: the schemas of a project's learning (stored shapes and the API the screens use).
export * from "./project-learning.js";

// Lane C17: bounded company Slack stored-evidence read, browser-safe metadata only.
export * from "./org-slack-workspace-evidence.js";

export { AUDIT_INDEX_PAGE_DEFAULT, AUDIT_INDEX_PAGE_MAX, AuditIndexedQuerySchema, AuditIndexedResultSchema, type AuditIndexedQuery, type AuditIndexedResult } from "./audit-search.js";

export * from "./stage-models.js";

export { SoleOwnerConfirmationSchema } from "./session-views.js";

// V3: the fixed line a refused process publish carries.
export * from "./stage-model-publish-refusal.js";

export { TaskStopEditablePolicySchema, type TaskStopEditablePolicy, TaskStopPendingChangeSchema, TaskStopEditingContextSchema, TaskStopEditBodySchema, TaskStopDecisionBodySchema, TaskStopEditResultSchema, taskStopEditKind } from "./task-stop-editing.js";
// Three modules that no browser code reads stay in the browser import graph: Code's pinned snapshot lists them (contract-drift requires web-safe-files.json to equal its file list), so
// they leave only with a snapshot re-take. Their readers (the ReaderSchema names) are not exported: a reader keeps a strict object or a closed enum, which decouple-t2 refuses.
export { OrgServiceStatusSchema, type OrgServiceStatus } from "./app-service-status.js";
export { JiraOrgAdminMutationBodySchema, type JiraOrgAdminMutationBody } from "./jira-org-admin-web.js";
export { TrackerPeopleMutationBodySchema, type TrackerPeople, type TrackerPeopleMutationBody } from "./tracker-people-web.js";

// Proof and evidence (W4/W5): browser-safe schemas for the evidence view, decision cards and the test environment.
export * from "./evidence.js";
export * from "./decision-cards.js";
export * from "./decision-focus.js";
// Setup and test health SH19: the four test results and their fixed words, for the task page's Evidence tab.
export * from "./verification-result.js";
export * from "./decision-card-tabs.js";
export * from "./plan-one-screen.js";
export * from "./test-environment.js";
// Setup wizard (E4): what the test-environment setup routes answer and take (browser-safe).
export { TestEnvironmentStateSchema, TestEnvSummarySchema, TestEnvRunsSchema, TestEnvProposeBodySchema, TestEnvProveBodySchema, TestEnvCheckBodySchema, TestEnvApproveBodySchema, TestEnvEditBodySchema, TestEnvApplyBodySchema, TestEnvApplyAnswerSchema, TestEnvRequestApprovalBodySchema, TestEnvRequestApprovalAnswerSchema, TestEnvApproveAnswerSchema, TEST_ENV_REFUSALS, TEST_ENV_APPLY_SKIPPED, type TestEnvironmentState, type TestEnvSummary, type TestEnvRuns, type TestEnvApplyAnswer, type TestEnvRequestApprovalAnswer, type TestEnvApproveAnswer, type TestEnvEditBody, type TestEnvApplyBody, type TestEnvCheckBody } from "./test-environment-wire.js";
// K1 C5b: what the agent loaded (browser-safe readers).
export * from "./knowledge-skills.js";
// Meta repo lane F: task intake (browser-safe).
export * from "./intake.js";
export * from "./loaded-knowledge.js";

// Meta repo lane B: the setup agent's proposal, its review rows and the per-item apply, and the contracts they cite (provenance, the meta project body).
export * from "./provenance.js";
export * from "./setup-proposal.js";
export * from "./setup-agent-web.js";
export * from "./eval-check-web.js";
export * from "./browser-testing-web.js";
export { CreateProjectFromMetaBodySchema, type CreateProjectFromMetaBody, META_KNOWLEDGE_DEFAULTS } from "./meta-project.js";
export { SetupDraftResponseSchema, type SetupDraftResponse, SetupDraftResponseReaderSchema, SetupDraftStartBodySchema, type SetupDraftStartBody, SETUP_DRAFT_STATUSES } from "./rovara-code.js";

// Learning v2 L3b: the Lessons tab, the Sources tab and the task page's lessons list.
export * from "./app-lessons.js";
export * from "./app-lessons-areas.js";
export * from "./app-lessons-extras.js";
// Team record source rows (learning v2): the Sources tab editor's bodies and views.
export * from "./team-record-sources.js";

export * from "./company-domains-web.js";
export * from "./app-design-review-company.js";
export * from "./app-known-failing.js";
export * from "./app-saved-env.js";
export * from "./app-environment.js";
export * from "./app-project-rules.js";
export * from "./app-project-secrets.js";
export { findingBlocks, findingAccepted } from "./task-workflow.js";
export * from "./app-second-review.js";

export * from "./task-stop-enrollment.js";
export { ASK_ANSWER_LABEL, ASK_QUESTION_MAX_CHARS, errorRefKey, type ErrorRef } from "./live-interaction.js";
export { AskStatusReaderSchema, type AskStatus } from "./live-ask.js";
export { DiagnosisStatusReaderSchema, DIAGNOSIS_ANSWER_LABEL, DIAGNOSIS_NO_PROVIDER_MESSAGE, DiagnosisIdSchema } from "./live-diagnosis.js";

export * from "./task-stop-start-preview.js";

export { INBOX_NOT_AVAILABLE_TEXT, INBOX_KINDS, INBOX_KIND_WORDS, INBOX_PAGE_MAX, INBOX_READ_IDS_MAX, INBOX_POLL_MS, InboxIdSchema, InboxOpenPathSchema, InboxItemSchema, type InboxItem, InboxPageSchema, InboxPageReaderSchema, InboxReadBodySchema, type InboxReadBody, InboxReadResponseSchema, InboxReadResponseReaderSchema, PROJECT_NOTICE_KINDS, PROJECT_NOTICE_KIND_WORDS, PROJECT_NOTICES_MAX, ProjectNoticeItemSchema, type ProjectNoticeItem, ProjectNoticesSchema, type ProjectNotices, ProjectNoticesReaderSchema } from "./app-inbox.js";
export { INBOX_HIDE_MODES, type InboxHideMode, INBOX_HIDDEN_FOR_YOU_WORDS, INBOX_HIDE_NOT_AVAILABLE_TEXT, InboxHideBodySchema, type InboxHideBody, InboxHideResponseSchema, InboxHideResponseReaderSchema, InboxUnhideBodySchema, type InboxUnhideBody, InboxUnhideResponseSchema, InboxUnhideResponseReaderSchema, InboxHiddenSchema, type InboxHidden, InboxHiddenItemSchema, type InboxHiddenItem, InboxHiddenPageSchema, InboxHiddenPageReaderSchema } from "./app-inbox-hide.js";
export { PEOPLE_NOT_AVAILABLE_TEXT, SESSION_PEOPLE_CANDIDATES_MAX, SESSION_PEOPLE_METHOD_LABELS, SessionPeopleRoleSchema, SessionPeopleAddRoleSchema, SessionPeopleEntrySchema, SessionPeopleViewSchema, type SessionPeopleView, SessionPeopleResponseSchema, SessionPeopleResponseReaderSchema, SessionPeopleRoleBodySchema, type SessionPeopleRoleBody, SessionPeopleAddBodySchema, type SessionPeopleAddBody, SessionPeopleOwnershipBodySchema, type SessionPeopleOwnershipBody, SessionPeopleCandidatesResponseSchema, SessionPeopleCandidatesResponseReaderSchema, SessionPeopleChangeResponseSchema, SessionPeopleChangeResponseReaderSchema, type SessionPeopleChangeResponse } from "./app-session-people.js";
export { SESSION_LOG_ENTRIES_MAX, SESSION_LOG_PERSON_MAX, SESSION_LOG_SURFACE_WORDS, SESSION_LOG_TEXT_MAX, SessionLogEntryReadSchema, SessionLogEntrySchema, SessionLogResponseReaderSchema, SessionLogResponseSchema, SessionLogSurfaceSchema, type SessionLogEntry, type SessionLogResponse } from "./app-session-log.js";

export * from "./task-money.js";
export * from "./task-money-schema.js";

export * from "./start-estimates.js";

export * from "./task-close-preview.js";
export { SESSION_ACTIVITY_CURSOR, SESSION_ACTIVITY_OPERATIONS_MAX, SESSION_ACTIVITY_PAGE_MAX, SESSION_ACTIVITY_POLL_MAX_MS, SESSION_ACTIVITY_POLL_MIN_MS, SESSION_ACTIVITY_TEXT_MAX, ActivityEventReadSchema, ActivityEventSchema, ActivityOperationReadSchema, ActivityOperationSchema, ActivityPayloadSchema, SessionActivityResponseReaderSchema, SessionActivityResponseSchema, clipActivityText, sessionActivityView, type ActivityEvent, type ActivityOperation, type SessionActivityItem, type SessionActivityResponse } from "./app-session-activity.js";

// ONE-PLAN 1210 (PLAN.md 5.2 to 5.5, Appendix A): the task view Code computes once per task and reader, its typed stop and wait, and its proof record. The web app renders these and works out no
// status, action or "needs you" of its own (P1); every read is tolerant (P4): `parseTaskView` keeps the action when a decoration is malformed and is undefined only when the core does not read.
export { TASK_VIEW_STAGES, TASK_VIEW_STATUSES, TASK_VIEW_OUTCOMES, TASK_SOURCE_KINDS, TASK_VIEW_HEADLINE_MAX, TASK_VIEW_TITLE_MAX, TASK_VIEW_SECONDARY_MAX, TaskViewSchema, parseTaskView, type TaskView as OneTaskView, type TaskViewStage, type TaskViewStatus, type TaskViewOutcome, type TaskSourceKind, type TaskViewPullRequest, type TaskViewCost, type TaskViewMergeApproval, type TaskViewApproval, type TaskViewQueue, type TaskViewNeeds, type TaskViewSpendSource } from "./task-view.js";
export { TaskViewActionSchema, PersonRefSchema, type TaskViewAction, type PersonRef } from "./task-view-action.js";
export { parseTaskRowView, type TaskRowProof, type TaskRowView } from "./task-view-core.js";
export { STOP_CODES, STOP_CODE_GROUPS, STOP_FIXERS, WAIT_CODES, stopGroupOf, TypedStopSchema, TaskWaitSchema, type StopCode, type StopFixer, type StopGroup, type TypedStop, type TaskWait, type WaitCode } from "./typed-stop.js";
export { PROOF_SHOWN_STATES, PROVEN_BY, type ProofShownState, type ProvenBy, type ProofSummaryLine, type ProofShownCounts, type ProofPictureTrace } from "./proof-record.js";
export { type BrowserTrace, type BrowserTraceConsole, type BrowserTraceRequest } from "./browser-evidence-trace.js";
// FALSE PROVEN 1213 (Code #2156): the words a test requirement's reason says in, so the page can tell "being reviewed" (not a fault) from a real "Couldn't check".
export { TEST_REQUIREMENT_WORDS } from "./test-requirement-proof.js";
export { PROOF_SHOWN_WORDS, PROVEN_BY_WORDS, provenByWordFor, proofReasonOf, proofShownWords, shownProofStateOf, proofSummaryLineOf, proofShownCounts, requirementShownState, proofSafeSentence, proofChangedSentence, mergeProofStandingOf, mergeDecidingCounts } from "./proof-words.js";
// JOURNEY-CLOUD 1213 (J14): the ONE status vocabulary and the ONE step-name set, Code's (`task-words.ts`): every surface that says where a task is reads these.
export { OUTCOME_LABEL, PULL_REQUEST_OPEN_LABEL, STAGE_ACTION_LABEL, STAGE_LABEL, STAGE_ORDER, STATUS_LABEL, stageActionOf, stageOfWorkflowStage, statusWordOf } from "./task-words.js";
// MERGE-HONEST 1213: the ONE merge ask table (Code `merge-ask.ts`): what a pull request that waits to be merged asks, by how much of it is proven. A list, a row and the task page draw `mergeAsk`; none words a merge ask of its own.
export { MERGE_ASK_TABLE, MERGE_PROOF_STATES, MergeAskSchema, type MergeAsk, type MergeProofState } from "./merge-ask.js";
// MERGE GATE 1213 (Code): the same tick also accepts "no requirements were written", "a check gave no result" and "no proof record"; a pending test review refuses Merge. The page reads them from Code's own standing, never its own count.
export { MERGE_FAILED_REASON_MAX, MERGE_FAILED_REASON_MIN, MERGE_GAP_WORDS, MERGE_PROOF_WORDS, mergeProofInputsOf, type MergeAcceptGaps, type MergeProofStanding } from "./merge-proof-rules.js";
export { PROOF_LEVELS, CHECK_RESULTS, REQUIREMENT_STATUSES, EMPTY_PROOF, ProofSummarySchema, type ProofSummary, type ProofLevel, type ProofCheck, type ProofRequirement, type ProofPicture, type NotCheckedItem, type EvidenceRef, type CheckResult } from "./proof-record.js";
// One-plan shell: the project profile (the Setup tab's capabilities).
export { ProjectProfileSchema, CAPABILITY_NAMES, type ProjectProfile, type UnitProfile, type CapabilityName, type CapabilityState } from "./project-profile.js";
// CONNECTIONS-CLOUD: the generic Connections cards (Jira first) and the connect form's body.
export { CONNECTIONS_PATH, connectionPath, CONNECTION_STATES, CONNECTION_FIELDS_MAX, CONNECTION_VALUE_MAX, CONNECTION_WORDS, CONNECTION_CODE_KEYS, HAND_BUILT_CONNECTORS, LINKED_CONNECTORS, connectionLinkPath, connectionLinkConfirmPath, ConnectionLinkReaderSchema, ConfirmLinkResultReaderSchema, ConnectBodySchema, ConnectionsViewReaderSchema, ConnectResultReaderSchema, DisconnectResultReaderSchema, type ConnectionCard, type ConnectionField, type ConnectionState, type ConnectBody, type ConnectResult, type DisconnectResult, type ConnectionLink, type ConfirmLinkResult } from "./app-connections.js";
// Batch B3 (Code #2231): which typed stop kinds are a spending limit (never a pause, an own-AI-account stop or an unknown kind), and the emergency stop's own words (Code's `install_paused`, never a limit).
export { OWN_AI_ACCOUNT_STOP_KINDS, SPENDING_LIMIT_KINDS, isSpendingLimitKind } from "./spending-limit-stop.js";
export { INSTALL_PAUSED_WORDS } from "./stop-reason.js";
