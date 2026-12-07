import { z } from "zod";
import { type ReadList } from "./parts.js";
/** Who acted. `staff` is Rovara's own staff acting on a company's behalf; `api_key` is a key, not the person who made it. */
export declare const AUDIT_ACTOR_TYPES: readonly ["person", "agent", "api_key", "system", "staff"];
/** Where the request came from. */
export declare const AUDIT_CLIENT_KINDS: readonly ["web", "cli", "api", "slack"];
/** How it ended: it happened, it was tried and did not, or it was refused. */
export declare const AUDIT_OUTCOME_RESULTS: readonly ["success", "failure", "denied"];
declare const ActorRefSchema: z.ZodObject<{
    type: z.ZodEnum<{
        system: "system";
        agent: "agent";
        person: "person";
        api_key: "api_key";
        staff: "staff";
    }>;
    id: z.ZodString;
    display: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AuditActorRef = z.infer<typeof ActorRefSchema>;
/** The most settings one audit entry may change: a single save that changes several settings is one entry (one actor, one approval). */
export declare const AUDIT_CHANGES_MAX = 20;
/** The audit event a writer sends. No `seq`, no hash: the collector adds them. */
export declare const AuditEventV2Schema: z.ZodObject<{
    v: z.ZodLiteral<2>;
    id: z.ZodString;
    company: z.ZodString;
    time: z.ZodString;
    action: z.ZodEnum<{
        "pull_request.opened": "pull_request.opened";
        "system_runs.consent_set": "system_runs.consent_set";
        "address.allowed": "address.allowed";
        "address.removed": "address.removed";
        "admin_change.confirmed": "admin_change.confirmed";
        "admin_change.declined": "admin_change.declined";
        "admin_change.expired": "admin_change.expired";
        "admin_change.failed": "admin_change.failed";
        "after_merge.expected": "after_merge.expected";
        "after_merge.revert_requested": "after_merge.revert_requested";
        "after_merge.revert_retried": "after_merge.revert_retried";
        "agent.archived": "agent.archived";
        "agent.created": "agent.created";
        "agent.published": "agent.published";
        "agent.unarchived": "agent.unarchived";
        "automatic_runs.cap_changed": "automatic_runs.cap_changed";
        "automatic_runs.paused": "automatic_runs.paused";
        "automation.run_ended": "automation.run_ended";
        "chain.archived": "chain.archived";
        "chain.created": "chain.created";
        "chain.published": "chain.published";
        "chain.unarchived": "chain.unarchived";
        "ci_eval_check.set": "ci_eval_check.set";
        "company.ai_source_set": "company.ai_source_set";
        "company.created": "company.created";
        "company.guardrails_set": "company.guardrails_set";
        "company.import_undone": "company.import_undone";
        "company.imported": "company.imported";
        "company.install_adopted": "company.install_adopted";
        "company.install_created": "company.install_created";
        "company.install_ensured": "company.install_ensured";
        "company.install_owner_set": "company.install_owner_set";
        "company.invite_created": "company.invite_created";
        "company.invite_revoked": "company.invite_revoked";
        "company.invite_used": "company.invite_used";
        "company.issuer_set": "company.issuer_set";
        "company.learning_model_cleared": "company.learning_model_cleared";
        "company.learning_model_set": "company.learning_model_set";
        "company.learning_switch_set": "company.learning_switch_set";
        "company.limits_set": "company.limits_set";
        "company.members_listed": "company.members_listed";
        "company.model_test_confirmed": "company.model_test_confirmed";
        "company.preapproval_resent": "company.preapproval_resent";
        "company.preapproval_withdrawn": "company.preapproval_withdrawn";
        "company.preapprovals_listed": "company.preapprovals_listed";
        "company.preapproved": "company.preapproved";
        "company.records_copied": "company.records_copied";
        "company.renamed": "company.renamed";
        "company.rules_set": "company.rules_set";
        "company.second_review_choice_changed": "company.second_review_choice_changed";
        "company.second_review_context_changed": "company.second_review_context_changed";
        "company.second_review_mode_cancelled": "company.second_review_mode_cancelled";
        "company.second_review_mode_changed": "company.second_review_mode_changed";
        "company.second_review_mode_proposed": "company.second_review_mode_proposed";
        "company.second_review_replay_recorded": "company.second_review_replay_recorded";
        "company.second_review_verdict_recorded": "company.second_review_verdict_recorded";
        "company.second_review_verdict_withdrawn": "company.second_review_verdict_withdrawn";
        "company.self_created": "company.self_created";
        "company.self_serve_set": "company.self_serve_set";
        "company.signin_client_set": "company.signin_client_set";
        "company.signin_linked": "company.signin_linked";
        "company.signin_unlinked": "company.signin_unlinked";
        "company.slack_linked": "company.slack_linked";
        "company.slack_unlinked": "company.slack_unlinked";
        "connection.removed": "connection.removed";
        "connection.saved": "connection.saved";
        "context_source.applied": "context_source.applied";
        "context_source.proposed": "context_source.proposed";
        "context_source.rejected": "context_source.rejected";
        "decision.approved": "decision.approved";
        "decision.changes_requested": "decision.changes_requested";
        "decision.rejected": "decision.rejected";
        "environment.saved": "environment.saved";
        "eval.approve_requested": "eval.approve_requested";
        "eval.health_claimed": "eval.health_claimed";
        "eval.health_finished": "eval.health_finished";
        "eval.health_not_run": "eval.health_not_run";
        "eval.health_reused": "eval.health_reused";
        "eval_wrapper.dismissed": "eval_wrapper.dismissed";
        "eval_wrapper.pull_request_requested": "eval_wrapper.pull_request_requested";
        "eval_wrapper.reopened": "eval_wrapper.reopened";
        "github.account_linked": "github.account_linked";
        "github.account_unlinked": "github.account_unlinked";
        "intake.ticket_dismissed": "intake.ticket_dismissed";
        "intake.ticket_started": "intake.ticket_started";
        "known_failing.marked": "known_failing.marked";
        "known_failing.nightly_removed": "known_failing.nightly_removed";
        "known_failing.undone": "known_failing.undone";
        "lesson.activated": "lesson.activated";
        "lesson.approved": "lesson.approved";
        "lesson.digest_switched": "lesson.digest_switched";
        "lesson.edited": "lesson.edited";
        "lesson.expired": "lesson.expired";
        "lesson.kept": "lesson.kept";
        "lesson.knowledge_proposed": "lesson.knowledge_proposed";
        "lesson.knowledge_read": "lesson.knowledge_read";
        "lesson.knowledge_read_alert": "lesson.knowledge_read_alert";
        "lesson.learning_source_switched": "lesson.learning_source_switched";
        "lesson.local_tools_switched": "lesson.local_tools_switched";
        "lesson.mode_changed": "lesson.mode_changed";
        "lesson.model_set": "lesson.model_set";
        "lesson.preset_changed": "lesson.preset_changed";
        "lesson.preset_proposed": "lesson.preset_proposed";
        "lesson.promoted": "lesson.promoted";
        "lesson.proposed": "lesson.proposed";
        "lesson.refused": "lesson.refused";
        "lesson.rejected": "lesson.rejected";
        "lesson.replay_read": "lesson.replay_read";
        "lesson.replay_started": "lesson.replay_started";
        "lesson.retire_requested": "lesson.retire_requested";
        "lesson.retired": "lesson.retired";
        "lesson.rolled_back": "lesson.rolled_back";
        "lesson.skill_activated": "lesson.skill_activated";
        "lesson.skill_approved": "lesson.skill_approved";
        "lesson.skill_drafted": "lesson.skill_drafted";
        "lesson.skill_edited": "lesson.skill_edited";
        "lesson.skill_retired": "lesson.skill_retired";
        "lesson.snapshot_created": "lesson.snapshot_created";
        "lesson.sole_owner_switch_changed": "lesson.sole_owner_switch_changed";
        "lesson.sole_owner_switch_proposed": "lesson.sole_owner_switch_proposed";
        "lesson.tier0_setting_changed": "lesson.tier0_setting_changed";
        "lesson.tier0_setting_proposed": "lesson.tier0_setting_proposed";
        "lesson.trial_offer_answered": "lesson.trial_offer_answered";
        "lesson.trial_stable": "lesson.trial_stable";
        "lesson.withdrawn": "lesson.withdrawn";
        "linear.connected": "linear.connected";
        "linear.disconnected": "linear.disconnected";
        "linear.needs_reconnect": "linear.needs_reconnect";
        "linear.reconnected": "linear.reconnected";
        "linear.revoked": "linear.revoked";
        "linear.team_cleared": "linear.team_cleared";
        "linear.team_set": "linear.team_set";
        "mcp_server.added": "mcp_server.added";
        "mcp_server.approved": "mcp_server.approved";
        "mcp_server.changed_needs_review": "mcp_server.changed_needs_review";
        "mcp_server.disabled": "mcp_server.disabled";
        "mcp_server.egress_updated": "mcp_server.egress_updated";
        "mcp_server.installed": "mcp_server.installed";
        "mcp_server.probed": "mcp_server.probed";
        "mcp_server.removed": "mcp_server.removed";
        "mcp_server.task_started": "mcp_server.task_started";
        "mcp_server.task_stopped": "mcp_server.task_stopped";
        "mcp_server.token_changed": "mcp_server.token_changed";
        "member.removed": "member.removed";
        "member.restored": "member.restored";
        "member.revoked": "member.revoked";
        "member.role_changed": "member.role_changed";
        "model.policy.changed": "model.policy.changed";
        "package_registry.secret_adopted": "package_registry.secret_adopted";
        "package_registry.secret_restored": "package_registry.secret_restored";
        "package_registry.token_deleted": "package_registry.token_deleted";
        "package_registry.token_refused": "package_registry.token_refused";
        "package_registry.token_replaced": "package_registry.token_replaced";
        "package_registry.token_set": "package_registry.token_set";
        "person.erased": "person.erased";
        "playbook.design_review_changed": "playbook.design_review_changed";
        "playbook.file_changed": "playbook.file_changed";
        "policy_hook.answered": "policy_hook.answered";
        "policy_hook.no_answer": "policy_hook.no_answer";
        "project.archived": "project.archived";
        "project.restored": "project.restored";
        "project.rules_set": "project.rules_set";
        "project.second_review_narrowed": "project.second_review_narrowed";
        "project.settings_changed": "project.settings_changed";
        "project.setup_skip_changed": "project.setup_skip_changed";
        "project_secret.adopted": "project_secret.adopted";
        "project_secret.deleted": "project_secret.deleted";
        "project_secret.refused": "project_secret.refused";
        "project_secret.replaced": "project_secret.replaced";
        "project_secret.restored": "project_secret.restored";
        "project_secret.set": "project_secret.set";
        "project_secret.used": "project_secret.used";
        "pull_request.merge_requested": "pull_request.merge_requested";
        "pull_request.merged": "pull_request.merged";
        "pull_request.proof_overridden": "pull_request.proof_overridden";
        "registry_secret.used": "registry_secret.used";
        "report.feature_created": "report.feature_created";
        "report.feature_merged": "report.feature_merged";
        "report.feature_renamed": "report.feature_renamed";
        "report.feature_state_changed": "report.feature_state_changed";
        "report.task_feature_set": "report.task_feature_set";
        "repository_credential.issued": "repository_credential.issued";
        "repository_credential.requested": "repository_credential.requested";
        "saved_env.build_failed": "saved_env.build_failed";
        "saved_env.build_recorded": "saved_env.build_recorded";
        "saved_env.build_refused": "saved_env.build_refused";
        "saved_env.ceiling_walk": "saved_env.ceiling_walk";
        "saved_env.images_deleted": "saved_env.images_deleted";
        "saved_env.lease_refused": "saved_env.lease_refused";
        "saved_env.marked_stale": "saved_env.marked_stale";
        "saved_env.project_archived": "saved_env.project_archived";
        "saved_env.project_deleted": "saved_env.project_deleted";
        "saved_env.project_registered": "saved_env.project_registered";
        "saved_env.rebuild_queued": "saved_env.rebuild_queued";
        "saved_env.reset_requested": "saved_env.reset_requested";
        "saved_env.scan_started": "saved_env.scan_started";
        "saved_env.setting_changed": "saved_env.setting_changed";
        "script_token.created": "script_token.created";
        "script_token.revoked": "script_token.revoked";
        "script_token.used": "script_token.used";
        "session.close_requested": "session.close_requested";
        "session.closed": "session.closed";
        "session.message_sent": "session.message_sent";
        "session.retried": "session.retried";
        "session.stopped": "session.stopped";
        "setup_check.stop_requested": "setup_check.stop_requested";
        "setup_recheck.broken": "setup_recheck.broken";
        "setup_recheck.started": "setup_recheck.started";
        "setup_run.rerun_started": "setup_run.rerun_started";
        "setup_run.started": "setup_run.started";
        "setup_run.stop_requested": "setup_run.stop_requested";
        "signin.refused": "signin.refused";
        "signin.succeeded": "signin.succeeded";
        "slack.channel_linked": "slack.channel_linked";
        "slack.channel_paused": "slack.channel_paused";
        "slack.channel_unlinked": "slack.channel_unlinked";
        "slack.workspace_connected": "slack.workspace_connected";
        "slack.workspace_disconnected": "slack.workspace_disconnected";
        "slack.workspace_removed": "slack.workspace_removed";
        "system_run.not_started": "system_run.not_started";
        "system_run.requested": "system_run.requested";
        "task.asked": "task.asked";
        "task.closed": "task.closed";
        "task.continued": "task.continued";
        "task.evidence_read": "task.evidence_read";
        "task.feedback_decided": "task.feedback_decided";
        "task.feedback_kept": "task.feedback_kept";
        "task.findings_resolved": "task.findings_resolved";
        "task.limit_lifted": "task.limit_lifted";
        "task.mark_ready_pressed": "task.mark_ready_pressed";
        "task.merge_approval_waived": "task.merge_approval_waived";
        "task.merge_pressed": "task.merge_pressed";
        "task.merge_result": "task.merge_result";
        "task.merge_update_pressed": "task.merge_update_pressed";
        "task.pull_request": "task.pull_request";
        "task.questions_answered": "task.questions_answered";
        "task.questions_refused": "task.questions_refused";
        "task.queue_cancelled": "task.queue_cancelled";
        "task.queue_stopped": "task.queue_stopped";
        "task.queued": "task.queued";
        "task.reviewer_calls_reset": "task.reviewer_calls_reset";
        "task.second_review_acknowledged": "task.second_review_acknowledged";
        "task.sent_back": "task.sent_back";
        "task.shared": "task.shared";
        "task.start_refused": "task.start_refused";
        "task.started": "task.started";
        "task.stop_requested": "task.stop_requested";
        "ticket_updates.changed": "ticket_updates.changed";
        "ticket_updates.status_default_on": "ticket_updates.status_default_on";
        "tracker.account_linked": "tracker.account_linked";
        "tracker.account_unlinked": "tracker.account_unlinked";
        "upkeep.upkeep_switched": "upkeep.upkeep_switched";
        "wiki_build.agents_switched": "wiki_build.agents_switched";
        "wiki_build.continue_requested": "wiki_build.continue_requested";
        "wiki_build.delete_requested": "wiki_build.delete_requested";
        "wiki_build.refresh_requested": "wiki_build.refresh_requested";
        "wiki_build.start_requested": "wiki_build.start_requested";
        "wiki_build.stop_requested": "wiki_build.stop_requested";
    }>;
    outcome: z.ZodObject<{
        result: z.ZodEnum<{
            success: "success";
            failure: "failure";
            denied: "denied";
        }>;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    actor: z.ZodObject<{
        type: z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
            api_key: "api_key";
            staff: "staff";
        }>;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    onBehalfOf: z.ZodOptional<z.ZodObject<{
        type: z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
            api_key: "api_key";
            staff: "staff";
        }>;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    approvedBy: z.ZodOptional<z.ZodArray<z.ZodObject<{
        type: z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
            api_key: "api_key";
            staff: "staff";
        }>;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    runId: z.ZodOptional<z.ZodString>;
    targets: z.ZodOptional<z.ZodArray<z.ZodObject<{
        type: z.ZodString;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    scope: z.ZodOptional<z.ZodObject<{
        project: z.ZodOptional<z.ZodString>;
        task: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    changes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        sensitive: z.ZodOptional<z.ZodBoolean>;
        before: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
        after: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
        fingerprint: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    client: z.ZodOptional<z.ZodObject<{
        kind: z.ZodEnum<{
            slack: "slack";
            api: "api";
            web: "web";
            cli: "cli";
        }>;
        via: z.ZodOptional<z.ZodString>;
        requestId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    correlationId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AuditEventV2 = z.infer<typeof AuditEventV2Schema>;
/**
 * The same event with the action only well formed (a dotted name), not in Code's closed list. The collector checks this one: the list is enforced where an event is written (the writer's helper, a signed route),
 * so a collector never has to be deployed before a writer that knows a new action.
 */
export declare const AuditEventShapeSchema: z.ZodObject<{
    action: z.ZodString;
    v: z.ZodLiteral<2>;
    id: z.ZodString;
    company: z.ZodString;
    time: z.ZodString;
    outcome: z.ZodObject<{
        result: z.ZodEnum<{
            success: "success";
            failure: "failure";
            denied: "denied";
        }>;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    actor: z.ZodObject<{
        type: z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
            api_key: "api_key";
            staff: "staff";
        }>;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    onBehalfOf: z.ZodOptional<z.ZodObject<{
        type: z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
            api_key: "api_key";
            staff: "staff";
        }>;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    approvedBy: z.ZodOptional<z.ZodArray<z.ZodObject<{
        type: z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
            api_key: "api_key";
            staff: "staff";
        }>;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    runId: z.ZodOptional<z.ZodString>;
    targets: z.ZodOptional<z.ZodArray<z.ZodObject<{
        type: z.ZodString;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    scope: z.ZodOptional<z.ZodObject<{
        project: z.ZodOptional<z.ZodString>;
        task: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    changes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        sensitive: z.ZodOptional<z.ZodBoolean>;
        before: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
        after: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
        fingerprint: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    client: z.ZodOptional<z.ZodObject<{
        kind: z.ZodEnum<{
            slack: "slack";
            api: "api";
            web: "web";
            cli: "cli";
        }>;
        via: z.ZodOptional<z.ZodString>;
        requestId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    correlationId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AuditEventShape = z.infer<typeof AuditEventShapeSchema>;
/** The audit event a client keeps of what Code served. Unknown actions, results, actor types and client kinds stay strings; unknown members are dropped. */
export declare const AuditEventReaderSchema: z.ZodObject<{
    v: z.ZodNumber;
    id: z.ZodString;
    company: z.ZodString;
    time: z.ZodString;
    action: z.ZodString;
    outcome: z.ZodObject<{
        result: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    actor: z.ZodObject<{
        type: z.ZodString;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    onBehalfOf: z.ZodOptional<z.ZodObject<{
        type: z.ZodString;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    approvedBy: z.ZodOptional<z.ZodArray<z.ZodObject<{
        type: z.ZodString;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
    runId: z.ZodOptional<z.ZodString>;
    targets: z.ZodOptional<z.ZodArray<z.ZodObject<{
        type: z.ZodString;
        id: z.ZodString;
        display: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
    scope: z.ZodOptional<z.ZodObject<{
        project: z.ZodOptional<z.ZodString>;
        task: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    changes: z.ZodOptional<z.ZodArray<z.ZodPipe<z.ZodObject<{
        key: z.ZodString;
        sensitive: z.ZodOptional<z.ZodBoolean>;
        before: z.ZodOptional<z.ZodUnknown>;
        after: z.ZodOptional<z.ZodUnknown>;
        fingerprint: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>, z.ZodTransform<{
        key: string;
        sensitive?: boolean | undefined;
        fingerprint?: string | undefined;
    }, {
        key: string;
        sensitive?: boolean | undefined;
        before?: unknown;
        after?: unknown;
        fingerprint?: string | undefined;
    }>>>>;
    client: z.ZodOptional<z.ZodObject<{
        kind: z.ZodString;
        via: z.ZodOptional<z.ZodString>;
        requestId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    correlationId: z.ZodOptional<z.ZodString>;
    seq: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export type AuditEventRead = z.infer<typeof AuditEventReaderSchema>;
/** One audit event as a client reads it, or `undefined` when the value is not one. */
export declare function readAuditEvent(value: unknown): AuditEventRead | undefined;
/** The audit events of a list that read, and how many entries did not (a value that is not a list gives nothing and skips nothing). */
export declare function readAuditEvents(value: unknown): ReadList<AuditEventRead>;
export {};
