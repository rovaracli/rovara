import { z } from "zod";
/** A1 (25d Q1) and E18 (25e Q11): 1.1 adds the change routes and GET /v1/admin/changes. */
export declare const ADMIN_API_VERSION = "1.1";
export declare const ADMIN_LIST_MAX = 100;
export declare const ADMIN_FAILURES_DEFAULT_LIMIT = 25;
export declare const ADMIN_WORKSPACES_DEFAULT_LIMIT = 50;
export declare const ADMIN_FAILURES_DEFAULT_HOURS = 24;
/** FR-038: index days are kept 30 days, like turn records (A6). */
export declare const ADMIN_INDEX_RETENTION_DAYS = 30;
export declare const ADMIN_ERROR_TEXT_MAX = 1000;
/** A9: the most usage items, and the most turn records, one usage answer reads. */
export declare const ADMIN_USAGE_READ_MAX = 5000;
/** A8: the most index pages one filtered turn read takes. */
export declare const ADMIN_TURN_FILTER_PAGES = 10;
/**
 * An ISO instant written one way (millisecond precision), so index keys sort by time whatever
 * precision the caller used. Refuses a time that only looks like ISO, such as month 13 or 30
 * February (Date would roll it over, so the date and time must round-trip unchanged).
 */
export declare function canonicalInstant(at: string): string;
/** The UTC day an index item belongs to. */
export declare function indexDay(at: string): string;
export declare function failureIndexKey(endedAt: string, operationId: string): {
    pk: string;
    sk: string;
};
export declare function usageIndexKey(at: string, operationId: string): {
    pk: string;
    sk: string;
};
/**
 * A6 (Q5, owner answer 2026-09-30): the TTL attribute of every failure and usage item. Named
 * environments' State table expires items on it; the legacy deployment's reconciler deletes them.
 */
export declare const INDEX_EXPIRY_ATTRIBUTE = "indexExpiresAt";
export declare function indexExpiresAt(at: string): number;
export declare const AdminOriginSchema: z.ZodEnum<{
    slack: "slack";
    ai_tool: "ai_tool";
}>;
export type AdminOrigin = z.infer<typeof AdminOriginSchema>;
/** A5: who asked for the operation, as the operation record says. Strict: the index side. */
export declare const AdminRequesterSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"slack">;
    teamId: z.ZodString;
    userId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"developer">;
    developerId: z.ZodString;
    provider: z.ZodEnum<{
        slack: "slack";
        github: "github";
        saml: "saml";
        cloud: "cloud";
        oidc: "oidc";
    }>;
    name: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"none">;
}, z.core.$strict>], "kind">;
export type AdminRequester = z.infer<typeof AdminRequesterSchema>;
export declare const FailureIndexRecordSchema: z.ZodObject<{
    kind: z.ZodString;
    status: z.ZodEnum<{
        FAILED: "FAILED";
        INTERRUPTED: "INTERRUPTED";
    }>;
    category: z.ZodEnum<{
        timed_out: "timed_out";
        setup_failed: "setup_failed";
        interrupted: "interrupted";
        worker_unavailable: "worker_unavailable";
        task_failed: "task_failed";
        publication_failed: "publication_failed";
        budget_exhausted: "budget_exhausted";
    }>;
    error: z.ZodString;
    endedAt: z.ZodString;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    project: z.ZodString;
    origin: z.ZodEnum<{
        slack: "slack";
        ai_tool: "ai_tool";
    }>;
    requester: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"slack">;
        teamId: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"developer">;
        developerId: z.ZodString;
        provider: z.ZodEnum<{
            slack: "slack";
            github: "github";
            saml: "saml";
            cloud: "cloud";
            oidc: "oidc";
        }>;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
    }, z.core.$strict>], "kind">;
    taskId: z.ZodOptional<z.ZodString>;
    thread: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type FailureIndexRecord = z.infer<typeof FailureIndexRecordSchema>;
export declare const UsageIndexRecordSchema: z.ZodObject<{
    at: z.ZodString;
    durationMs: z.ZodNumber;
    inputTokens: z.ZodNumber;
    outputTokens: z.ZodNumber;
    costUsd: z.ZodNullable<z.ZodNumber>;
    operationId: z.ZodString;
    workspaceId: z.ZodString;
    project: z.ZodString;
    origin: z.ZodEnum<{
        slack: "slack";
        ai_tool: "ai_tool";
    }>;
    requester: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"slack">;
        teamId: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"developer">;
        developerId: z.ZodString;
        provider: z.ZodEnum<{
            slack: "slack";
            github: "github";
            saml: "saml";
            cloud: "cloud";
            oidc: "oidc";
        }>;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
    }, z.core.$strict>], "kind">;
    taskId: z.ZodOptional<z.ZodString>;
    thread: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type UsageIndexRecord = z.infer<typeof UsageIndexRecordSchema>;
export declare const AdminProjectSchema: z.ZodObject<{
    name: z.ZodString;
    latestRevision: z.ZodNumber;
    registeredAt: z.ZodString;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        url: z.ZodString;
    }, z.core.$strip>>;
    runtimeMode: z.ZodString;
    connectors: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        type: z.ZodString;
    }, z.core.$strip>>;
    developerTasks: z.ZodType<{
        enabled: boolean;
        share: "optional" | "required";
        shareMode: {
            default: "view" | "continue";
            allowContinue: boolean;
        };
        channelMembersMayUse: boolean;
        optionalWorkflowChecks?: {
            id: string;
            label: string;
            command: {
                cwd: string;
                executable: string;
                args: string[];
                timeoutSeconds: number;
                env?: Record<string, string> | undefined;
                secretNames?: string[] | undefined;
            };
            repo?: string | undefined;
        }[] | undefined;
        e2eBaselineRound?: boolean | undefined;
    }, unknown, z.core.$ZodTypeInternals<{
        enabled: boolean;
        share: "optional" | "required";
        shareMode: {
            default: "view" | "continue";
            allowContinue: boolean;
        };
        channelMembersMayUse: boolean;
        optionalWorkflowChecks?: {
            id: string;
            label: string;
            command: {
                cwd: string;
                executable: string;
                args: string[];
                timeoutSeconds: number;
                env?: Record<string, string> | undefined;
                secretNames?: string[] | undefined;
            };
            repo?: string | undefined;
        }[] | undefined;
        e2eBaselineRound?: boolean | undefined;
    }, unknown>>;
}, z.core.$strip>;
export declare const AdminProjectsResponseSchema: z.ZodObject<{
    projects: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        latestRevision: z.ZodNumber;
        registeredAt: z.ZodString;
        repositories: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            url: z.ZodString;
        }, z.core.$strip>>;
        runtimeMode: z.ZodString;
        connectors: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            type: z.ZodString;
        }, z.core.$strip>>;
        developerTasks: z.ZodType<{
            enabled: boolean;
            share: "optional" | "required";
            shareMode: {
                default: "view" | "continue";
                allowContinue: boolean;
            };
            channelMembersMayUse: boolean;
            optionalWorkflowChecks?: {
                id: string;
                label: string;
                command: {
                    cwd: string;
                    executable: string;
                    args: string[];
                    timeoutSeconds: number;
                    env?: Record<string, string> | undefined;
                    secretNames?: string[] | undefined;
                };
                repo?: string | undefined;
            }[] | undefined;
            e2eBaselineRound?: boolean | undefined;
        }, unknown, z.core.$ZodTypeInternals<{
            enabled: boolean;
            share: "optional" | "required";
            shareMode: {
                default: "view" | "continue";
                allowContinue: boolean;
            };
            channelMembersMayUse: boolean;
            optionalWorkflowChecks?: {
                id: string;
                label: string;
                command: {
                    cwd: string;
                    executable: string;
                    args: string[];
                    timeoutSeconds: number;
                    env?: Record<string, string> | undefined;
                    secretNames?: string[] | undefined;
                };
                repo?: string | undefined;
            }[] | undefined;
            e2eBaselineRound?: boolean | undefined;
        }, unknown>>;
    }, z.core.$strip>>;
}, z.core.$loose>;
export type AdminProjectsResponse = z.infer<typeof AdminProjectsResponseSchema>;
export declare const AdminBindingSchema: z.ZodObject<{
    teamId: z.ZodString;
    channelId: z.ZodString;
    channelName: z.ZodOptional<z.ZodString>;
    private: z.ZodOptional<z.ZodBoolean>;
    projectName: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strip>;
export declare const AdminBindingsResponseSchema: z.ZodObject<{
    bindings: z.ZodArray<z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        channelName: z.ZodOptional<z.ZodString>;
        private: z.ZodOptional<z.ZodBoolean>;
        projectName: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strip>>;
    notices: z.ZodArray<z.ZodString>;
}, z.core.$loose>;
export type AdminBindingsResponse = z.infer<typeof AdminBindingsResponseSchema>;
export declare const AdminFailuresResponseSchema: z.ZodObject<{
    failures: z.ZodArray<z.ZodObject<{
        kind: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            INTERRUPTED: "INTERRUPTED";
        }>;
        error: z.ZodString;
        endedAt: z.ZodString;
        operationId: z.ZodString;
        workspaceId: z.ZodString;
        project: z.ZodString;
        origin: z.ZodEnum<{
            slack: "slack";
            ai_tool: "ai_tool";
        }>;
        taskId: z.ZodOptional<z.ZodString>;
        thread: z.ZodOptional<z.ZodString>;
        requester: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"slack">;
            teamId: z.ZodString;
            userId: z.ZodString;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"developer">;
            developerId: z.ZodString;
            provider: z.ZodEnum<{
                slack: "slack";
                github: "github";
                saml: "saml";
                cloud: "cloud";
                oidc: "oidc";
            }>;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"none">;
        }, z.core.$loose>], "kind">;
        category: z.ZodString;
    }, z.core.$loose>>;
    since: z.ZodString;
    until: z.ZodString;
    skipped: z.ZodOptional<z.ZodNumber>;
}, z.core.$loose>;
export type AdminFailuresResponse = z.infer<typeof AdminFailuresResponseSchema>;
export declare const AdminUsageGroupBySchema: z.ZodEnum<{
    origin: "origin";
    project: "project";
    day: "day";
    requester: "requester";
}>;
export type AdminUsageGroupBy = z.infer<typeof AdminUsageGroupBySchema>;
export declare const AdminUsageGroupSchema: z.ZodObject<{
    key: z.ZodString;
    turns: z.ZodNumber;
    tasks: z.ZodNumber;
    taskDurationMs: z.ZodNumber;
    inputTokens: z.ZodNumber;
    outputTokens: z.ZodNumber;
    costUsd: z.ZodNumber;
    costUnknown: z.ZodNumber;
}, z.core.$strip>;
export declare const AdminUsageResponseSchema: z.ZodObject<{
    groupBy: z.ZodEnum<{
        origin: "origin";
        project: "project";
        day: "day";
        requester: "requester";
    }>;
    since: z.ZodString;
    until: z.ZodString;
    groups: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        turns: z.ZodNumber;
        tasks: z.ZodNumber;
        taskDurationMs: z.ZodNumber;
        inputTokens: z.ZodNumber;
        outputTokens: z.ZodNumber;
        costUsd: z.ZodNumber;
        costUnknown: z.ZodNumber;
    }, z.core.$strip>>;
    truncated: z.ZodBoolean;
    skipped: z.ZodOptional<z.ZodNumber>;
}, z.core.$loose>;
export type AdminUsageResponse = z.infer<typeof AdminUsageResponseSchema>;
export declare const AdminWorkspaceSchema: z.ZodObject<{
    id: z.ZodString;
    project: z.ZodString;
    origin: z.ZodEnum<{
        slack: "slack";
        ai_tool: "ai_tool";
    }>;
    owner: z.ZodObject<{
        threadUrl: z.ZodOptional<z.ZodString>;
        taskId: z.ZodOptional<z.ZodString>;
        developerName: z.ZodOptional<z.ZodString>;
        developerId: z.ZodOptional<z.ZodString>;
        slackTeamId: z.ZodOptional<z.ZodString>;
        slackUserId: z.ZodOptional<z.ZodString>;
        slackName: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    status: z.ZodString;
    busy: z.ZodBoolean;
    lastActivityAt: z.ZodString;
}, z.core.$strip>;
export declare const AdminWorkspacesResponseSchema: z.ZodObject<{
    workspaces: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        project: z.ZodString;
        origin: z.ZodEnum<{
            slack: "slack";
            ai_tool: "ai_tool";
        }>;
        owner: z.ZodObject<{
            threadUrl: z.ZodOptional<z.ZodString>;
            taskId: z.ZodOptional<z.ZodString>;
            developerName: z.ZodOptional<z.ZodString>;
            developerId: z.ZodOptional<z.ZodString>;
            slackTeamId: z.ZodOptional<z.ZodString>;
            slackUserId: z.ZodOptional<z.ZodString>;
            slackName: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>;
        status: z.ZodString;
        busy: z.ZodBoolean;
        lastActivityAt: z.ZodString;
    }, z.core.$strip>>;
    limits: z.ZodObject<{
        perPerson: z.ZodNumber;
        perOrganization: z.ZodNumber;
        source: z.ZodEnum<{
            setting: "setting";
            parameters: "parameters";
        }>;
    }, z.core.$strip>;
    counts: z.ZodObject<{
        organization: z.ZodNumber;
        developerOrganization: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>;
    truncated: z.ZodBoolean;
}, z.core.$loose>;
export type AdminWorkspacesResponse = z.infer<typeof AdminWorkspacesResponseSchema>;
/**
 * Issue 206: the suffix of every alarm a named environment can create (`agentx-<env>-<suffix>`). The
 * admin health probe asks CloudWatch for exactly these names, because a call that names its alarms
 * is authorized against each alarm's ARN while a prefix listing is authorized against *. The infra
 * refuses to synthesize a named environment with an alarm missing from this list, and
 * tests/contract/admin-health-infrastructure.test.ts checks the list against a named app's alarms.
 */
export declare const HEALTH_ALARM_SUFFIXES: readonly ["AdminChangeEventSkipped", "ApiThrottled", "ApiVolumeHigh", "BedrockThrottling", "CanarySessionInvocations", "CanarySessionMints", "CanarySessionRefused", "ChannelRequestDeadLetters", "ChannelEventDeadLetters", "CheckerFailures", "ClassifierThrottling", "ConnectorBroken", "ConnectorNotConnected", "CoreDispatchDeadLetters", "DecisionsIndexMiss", "DeveloperNoticeDeadLetters", "DeveloperNoticeStreamFailures", "DispatchDeadLetters", "DispatchStaleAddress", "EmptyResponses", "EventsAuditDeadLetters", "EventsAuditDelayed", "EventsRelayFailed", "EventsUsageDeadLetters", "EventsUsageDelayed", "GatewayHealthyTasks", "GatewaySettleFailures", "GatewayTarget5xx", "GithubWebhookRejected", "LinearWebhookRejected", "MachineQueueWait", "MachineStartShortage", "ReconcilerLostInstances", "ReconcilerQualifiedAmiReadFailures", "ReconcilerQuarantinedVolumes", "ReconcilerStuckProvisioning", "RecordingFailures", "RuntimeRequalifyAgeUnreadable", "RuntimeRequalifyMachineFailures", "RuntimeRequalifyStale", "RuntimeRequalifyStepErrors", "SessionDeleterFailures", "SessionProvisionerFailures", "SessionReaperErrors", "SessionReconcilerErrors", "SessionStuckStopping", "SetupMachineUnverified", "SignInAuditFailed", "SlackDeadLetters", "SlackDeliveryFailed", "SlackHandOffFailures", "SlowTurns", "StuckCancels", "TestAlarm", "TurnErrors", "UnwaitedTaskFailures", "WorkerTerminalCallbackFailed"];
/** The listed alarms an environment creates only on Amazon Bedrock (or, for Gateway*, only when the self-hosted gateway stack is deployed; for RuntimeRequalify*, only with the automatic renewal on; for CanarySession*, only the beta install that holds the canary session function), so their absence is expected. */
export declare const HEALTH_ALARM_CONDITIONAL_SUFFIXES: readonly ["BedrockThrottling", "CanarySessionInvocations", "CanarySessionMints", "CanarySessionRefused", "ClassifierThrottling", "GatewayHealthyTasks", "GatewaySettleFailures", "GatewayTarget5xx", "RuntimeRequalifyAgeUnreadable", "RuntimeRequalifyMachineFailures", "RuntimeRequalifyStale", "RuntimeRequalifyStepErrors"];
/** The state the health route gives a listed alarm CloudWatch did not return. */
export declare const MISSING_ALARM_STATE = "MISSING";
export declare const AdminHealthCheckSchema: z.ZodObject<{
    status: z.ZodEnum<{
        unknown: "unknown";
        ok: "ok";
        failed: "failed";
        warn: "warn";
    }>;
    detail: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type AdminHealthCheck = z.infer<typeof AdminHealthCheckSchema>;
/**
 * One installed plug-in's health (item H3): `point` is the plug-in point it sits at (`channel`, `code-host`, ...) and `name` is the adapter's registered name. The list
 * grows with the install's plug-ins, so a second chat or code-host adapter adds a row and no field.
 */
export declare const AdminPluginHealthSchema: z.ZodObject<{
    point: z.ZodString;
    name: z.ZodString;
    status: z.ZodEnum<{
        unknown: "unknown";
        ok: "ok";
        failed: "failed";
        warn: "warn";
    }>;
    detail: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type AdminPluginHealth = z.infer<typeof AdminPluginHealthSchema>;
export declare const AdminHealthResponseSchema: z.ZodObject<{
    version: z.ZodObject<{
        developerApi: z.ZodString;
        adminApi: z.ZodString;
        release: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    alarms: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        state: z.ZodString;
    }, z.core.$strip>>;
    alarmsCheck: z.ZodObject<{
        status: z.ZodEnum<{
            unknown: "unknown";
            ok: "ok";
            failed: "failed";
            warn: "warn";
        }>;
        detail: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    deadLetterQueues: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        depth: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>>;
    deadLetterQueuesCheck: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            unknown: "unknown";
            ok: "ok";
            failed: "failed";
            warn: "warn";
        }>;
        detail: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    plugins: z.ZodOptional<z.ZodArray<z.ZodObject<{
        point: z.ZodString;
        name: z.ZodString;
        status: z.ZodEnum<{
            unknown: "unknown";
            ok: "ok";
            failed: "failed";
            warn: "warn";
        }>;
        detail: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>>;
    slack: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            unknown: "unknown";
            ok: "ok";
            failed: "failed";
            warn: "warn";
        }>;
        detail: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    github: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            unknown: "unknown";
            ok: "ok";
            failed: "failed";
            warn: "warn";
        }>;
        detail: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    workerModes: z.ZodArray<z.ZodObject<{
        mode: z.ZodString;
        configured: z.ZodBoolean;
        latestDispatchFailure: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            operationId: z.ZodString;
            error: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    workspaces: z.ZodRecord<z.ZodString, z.ZodNumber>;
    workspacesTruncated: z.ZodBoolean;
}, z.core.$loose>;
export type AdminHealthResponse = z.infer<typeof AdminHealthResponseSchema>;
export declare const AdminMeResponseSchema: z.ZodObject<{
    issuer: z.ZodString;
    subject: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
    email: z.ZodOptional<z.ZodString>;
    slack: z.ZodObject<{
        linked: z.ZodBoolean;
        userId: z.ZodOptional<z.ZodString>;
        reason: z.ZodOptional<z.ZodEnum<{
            not_set_up: "not_set_up";
            slack_unavailable: "slack_unavailable";
            no_email: "no_email";
            no_match: "no_match";
        }>>;
    }, z.core.$strip>;
}, z.core.$loose>;
export type AdminMeResponse = z.infer<typeof AdminMeResponseSchema>;
