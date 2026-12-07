import { z } from "zod";
export { normalizeEmail } from "./email.js";
/** The Code API's version: one number, defined in @preplabsai/rovara-code-api (version.ts) and kept here under its old name. */
export declare const DEVELOPER_API_VERSION = "1.39";
export declare const AGENTX_CLI_CLIENT_ID = "agentx-cli";
export declare const DEVELOPER_TOKEN_AUDIENCE = "agentx-developer";
export declare const DEVELOPER_ACCESS_TOKEN_SECONDS = 3600;
export declare const DEVELOPER_SESSION_SECONDS: number;
export declare const DEVELOPER_CODE_SECONDS = 300;
export declare const DEVELOPER_AUTH_REQUEST_SECONDS = 600;
export declare const SLACK_OIDC_ISSUER = "https://slack.com";
export { DeveloperSignInMethodSchema, type DeveloperSignInMethod } from "./developer-web.js";
/** FR-001: the only redirect URIs agentx-cli may use. */
export declare function isLoopbackRedirectUri(value: string): boolean;
export declare function developerIssuer(apiEndpoint: string): string;
/** FR-048: a different major refuses; a newer server minor shows an upgrade notice. */
export declare function apiVersionCompatible(server: string, client: string): {
    compatible: boolean;
    upgradeNotice: boolean;
};
export declare const AgentXConfigurationSchema: z.ZodObject<{
    env: z.ZodString;
    apiVersion: z.ZodString;
    issuer: z.ZodString;
    authorizationEndpoint: z.ZodString;
    tokenEndpoint: z.ZodString;
    revocationEndpoint: z.ZodString;
    clientId: z.ZodLiteral<"agentx-cli">;
    methods: z.ZodObject<{
        slack: z.ZodBoolean;
        oidc: z.ZodNullable<z.ZodObject<{
            displayName: z.ZodString;
        }, z.core.$strip>>;
        saml: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            displayName: z.ZodString;
        }, z.core.$strip>>>;
        cloud: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            displayName: z.ZodString;
        }, z.core.$strip>>>;
        github: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            displayName: z.ZodString;
        }, z.core.$strip>>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type AgentXConfiguration = z.infer<typeof AgentXConfigurationSchema>;
export declare const DeveloperTokenResponseSchema: z.ZodObject<{
    access_token: z.ZodString;
    token_type: z.ZodLiteral<"Bearer">;
    expires_in: z.ZodNumber;
    refresh_token: z.ZodString;
}, z.core.$strip>;
export type DeveloperTokenResponse = z.infer<typeof DeveloperTokenResponseSchema>;
export declare const DeveloperSummarySchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    provider: z.ZodString;
    slackUserId: z.ZodOptional<z.ZodString>;
    account: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        tenant: z.ZodUnion<readonly [z.ZodLiteral<"">, z.ZodString]>;
        accountId: z.ZodString;
    }, z.core.$strict>>;
    email: z.ZodOptional<z.ZodString>;
    orgRole: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type DeveloperSummary = z.infer<typeof DeveloperSummarySchema>;
export { LinkedIdentitySchema, type LinkedIdentity, AppMeResponseSchema, type AppMeResponse } from "./developer-web.js";
/** `DELETE /v1/app/me/identities/{provider}`: the sign-in methods still linked after one was removed (Plan 2, Task 8). */
export declare const UnlinkIdentityAppResponseSchema: z.ZodObject<{
    identities: z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        email: z.ZodOptional<z.ZodString>;
        login: z.ZodOptional<z.ZodString>;
        linkedAt: z.ZodString;
        lastSignInAt: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type UnlinkIdentityAppResponse = z.infer<typeof UnlinkIdentityAppResponseSchema>;
/** `POST /v1/app/me/identities/{provider}`: the sign-in link that adds a method the person removed earlier back to their account (Plan 2, Task 8b). */
export declare const StartIdentityLinkAppResponseSchema: z.ZodObject<{
    authorizeUrl: z.ZodString;
}, z.core.$strip>;
export type StartIdentityLinkAppResponse = z.infer<typeof StartIdentityLinkAppResponseSchema>;
export declare const DeveloperProjectSchema: z.ZodObject<{
    name: z.ZodString;
    latestRevision: z.ZodNumber;
    access: z.ZodEnum<{
        channel: "channel";
        granted: "granted";
    }>;
    channels: z.ZodArray<z.ZodObject<{
        channelId: z.ZodString;
        name: z.ZodOptional<z.ZodString>;
        isPrivate: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>>;
    tasks: z.ZodOptional<z.ZodType<{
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
    }, unknown>>>;
    role: z.ZodOptional<z.ZodEnum<{
        maintainer: "maintainer";
        contributor: "contributor";
        viewer: "viewer";
    }>>;
    roleSource: z.ZodOptional<z.ZodEnum<{
        grant: "grant";
        org_role: "org_role";
        channel: "channel";
    }>>;
    addedBy: z.ZodOptional<z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type DeveloperProject = z.infer<typeof DeveloperProjectSchema>;
export declare const DeveloperProjectsResponseSchema: z.ZodObject<{
    developer: z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        provider: z.ZodString;
        slackUserId: z.ZodOptional<z.ZodString>;
        account: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            tenant: z.ZodUnion<readonly [z.ZodLiteral<"">, z.ZodString]>;
            accountId: z.ZodString;
        }, z.core.$strict>>;
        email: z.ZodOptional<z.ZodString>;
        orgRole: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    projects: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        latestRevision: z.ZodNumber;
        access: z.ZodEnum<{
            channel: "channel";
            granted: "granted";
        }>;
        channels: z.ZodArray<z.ZodObject<{
            channelId: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            isPrivate: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strip>>;
        tasks: z.ZodOptional<z.ZodType<{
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
        }, unknown>>>;
        role: z.ZodOptional<z.ZodEnum<{
            maintainer: "maintainer";
            contributor: "contributor";
            viewer: "viewer";
        }>>;
        roleSource: z.ZodOptional<z.ZodEnum<{
            grant: "grant";
            org_role: "org_role";
            channel: "channel";
        }>>;
        addedBy: z.ZodOptional<z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    notices: z.ZodArray<z.ZodEnum<{
        slack_unavailable: "slack_unavailable";
    }>>;
}, z.core.$strip>;
export type DeveloperProjectsResponse = z.infer<typeof DeveloperProjectsResponseSchema>;
/** POST /v1/dev/projects (ruling R55): what the CLI reads of the answer; the rest of the registration is the broker's. */
export declare const DeveloperCreateProjectResponseSchema: z.ZodObject<{
    duplicate: z.ZodBoolean;
    project: z.ZodObject<{
        definition: z.ZodObject<{
            name: z.ZodString;
            revision: z.ZodNumber;
        }, z.core.$strip>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type DeveloperCreateProjectResponse = z.infer<typeof DeveloperCreateProjectResponseSchema>;
/**
 * Spec 041: one workspace as a developer may see it. It names what the workspace is and how it is
 * doing, and nothing about how it runs: no owner key, no instance, no ARN, no manifest.
 */
export declare const DeveloperWorkspaceSchema: z.ZodObject<{
    id: z.ZodString;
    projectName: z.ZodString;
    projectRevision: z.ZodNumber;
    status: z.ZodEnum<{
        CLOSED: "CLOSED";
        READY: "READY";
        PREPARING: "PREPARING";
        PREPARATION_FAILED: "PREPARATION_FAILED";
        BUSY: "BUSY";
        UNHEALTHY: "UNHEALTHY";
        STOPPED: "STOPPED";
        RESUMING: "RESUMING";
        CLOSING: "CLOSING";
        UNPREPARED: "UNPREPARED";
    }>;
    busy: z.ZodBoolean;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strip>;
export type DeveloperWorkspace = z.infer<typeof DeveloperWorkspaceSchema>;
/** The projects the caller may use, each with the workspaces that exist in it, newest first. */
export declare const DeveloperWorkspacesResponseSchema: z.ZodObject<{
    developer: z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        provider: z.ZodString;
        slackUserId: z.ZodOptional<z.ZodString>;
        account: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            tenant: z.ZodUnion<readonly [z.ZodLiteral<"">, z.ZodString]>;
            accountId: z.ZodString;
        }, z.core.$strict>>;
        email: z.ZodOptional<z.ZodString>;
        orgRole: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    projects: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        latestRevision: z.ZodNumber;
        access: z.ZodEnum<{
            channel: "channel";
            granted: "granted";
        }>;
        channels: z.ZodArray<z.ZodObject<{
            channelId: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            isPrivate: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strip>>;
        tasks: z.ZodOptional<z.ZodType<{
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
        }, unknown>>>;
        role: z.ZodOptional<z.ZodEnum<{
            maintainer: "maintainer";
            contributor: "contributor";
            viewer: "viewer";
        }>>;
        roleSource: z.ZodOptional<z.ZodEnum<{
            grant: "grant";
            org_role: "org_role";
            channel: "channel";
        }>>;
        addedBy: z.ZodOptional<z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    workspaces: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        projectName: z.ZodString;
        projectRevision: z.ZodNumber;
        status: z.ZodEnum<{
            CLOSED: "CLOSED";
            READY: "READY";
            PREPARING: "PREPARING";
            PREPARATION_FAILED: "PREPARATION_FAILED";
            BUSY: "BUSY";
            UNHEALTHY: "UNHEALTHY";
            STOPPED: "STOPPED";
            RESUMING: "RESUMING";
            CLOSING: "CLOSING";
            UNPREPARED: "UNPREPARED";
        }>;
        busy: z.ZodBoolean;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strip>>;
    notices: z.ZodArray<z.ZodEnum<{
        slack_unavailable: "slack_unavailable";
    }>>;
}, z.core.$strip>;
export type DeveloperWorkspacesResponse = z.infer<typeof DeveloperWorkspacesResponseSchema>;
/** The most workspaces one listing returns per project, newest first. */
export declare const DEVELOPER_WORKSPACES_PER_PROJECT = 200;
/** The most channels one channel-members request may name; callers split longer lists. The
 * DeveloperIdentity function allows twice this many Slack calls per request, so a full batch of
 * cold channels fits, with room for a second page of members each. */
export declare const CHANNEL_MEMBERS_MAX_CHANNELS = 50;
/** Internal Slack authority context. Receivers recheck the workspace binding before credentials. */
export declare const SlackWorkspaceScopeSchema: z.ZodObject<{
    companyId: z.ZodString;
    teamId: z.ZodString;
}, z.core.$strict>;
export type SlackWorkspaceScope = z.infer<typeof SlackWorkspaceScopeSchema>;
export declare const ChannelMembersRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"channel-members">;
    workspace: z.ZodOptional<z.ZodObject<{
        companyId: z.ZodString;
        teamId: z.ZodString;
    }, z.core.$strict>>;
    slackUserId: z.ZodString;
    channelIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type ChannelMembersRequest = z.infer<typeof ChannelMembersRequestSchema>;
/** `invalid_request` means the caller sent a request the identity function refused: a caller bug. */
export type ChannelMembersResponse = {
    ok: true;
    memberOf: string[];
} | {
    ok: false;
    error: "slack_unavailable";
} | {
    ok: false;
    error: "invalid_request";
};
/** Internal, fresh identity and membership proof for a task person. It is never an HTTP route. */
export declare const TaskPersonProofRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"task-person-proof">;
    workspace: z.ZodOptional<z.ZodObject<{
        companyId: z.ZodString;
        teamId: z.ZodString;
    }, z.core.$strict>>;
    slackUserId: z.ZodString;
    channelIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type TaskPersonProofRequest = z.infer<typeof TaskPersonProofRequestSchema>;
export declare const TaskPersonProofResponseSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    ok: z.ZodLiteral<true>;
    user: z.ZodObject<{
        id: z.ZodString;
        teamId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>;
    memberOf: z.ZodArray<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    ok: z.ZodLiteral<false>;
    error: z.ZodEnum<{
        invalid_request: "invalid_request";
        slack_unavailable: "slack_unavailable";
        ineligible: "ineligible";
    }>;
}, z.core.$strict>], "ok">;
export type TaskPersonProofResponse = z.infer<typeof TaskPersonProofResponseSchema>;
/** Claim-only internal request for the separately deployed invitation endpoint. */
export declare const TaskPersonInviteClaimRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"task-person-invite-claimed">;
    taskId: z.ZodString;
    requestId: z.ZodString;
    claimDigest: z.ZodString;
    admission: z.ZodObject<{
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        deadlineAt: z.ZodNumber;
        remainingMs: z.ZodNumber;
        authorityRemainingMs: z.ZodNumber;
        slackCallsLimit: z.ZodNumber;
        stateReadsLimit: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TaskPersonInviteClaimRequest = z.infer<typeof TaskPersonInviteClaimRequestSchema>;
export declare const TaskPersonInviteReasonSchema: z.ZodEnum<{
    disabled: "disabled";
    scope_unavailable: "scope_unavailable";
    claim_refused: "claim_refused";
    authorization_refused: "authorization_refused";
    capability_refused: "capability_refused";
    effect_rejected: "effect_rejected";
    effect_unknown: "effect_unknown";
    transport_unknown: "transport_unknown";
    receipt_conflict: "receipt_conflict";
}>;
/** Internal result binds any effect outcome to the claim and the endpoint's durable receipt. */
export declare const TaskPersonInviteOutcomeSchema: z.ZodObject<{
    taskId: z.ZodString;
    requestId: z.ZodString;
    claimDigest: z.ZodString;
    admissionId: z.ZodString;
    status: z.ZodEnum<{
        unknown: "unknown";
        failed: "failed";
        accepted: "accepted";
    }>;
    executionReceiptId: z.ZodOptional<z.ZodString>;
    reason: z.ZodOptional<z.ZodEnum<{
        disabled: "disabled";
        scope_unavailable: "scope_unavailable";
        claim_refused: "claim_refused";
        authorization_refused: "authorization_refused";
        capability_refused: "capability_refused";
        effect_rejected: "effect_rejected";
        effect_unknown: "effect_unknown";
        transport_unknown: "transport_unknown";
        receipt_conflict: "receipt_conflict";
    }>>;
}, z.core.$strict>;
export type TaskPersonInviteOutcome = z.infer<typeof TaskPersonInviteOutcomeSchema>;
/** Storage-neutral retained execution receipt shape. No Slack credentials or tokens are permitted. */
export declare const TaskPersonInviteExecutionReceiptSchema: z.ZodObject<{
    pk: z.ZodString;
    sk: z.ZodLiteral<"META">;
    entityType: z.ZodLiteral<"TASK_PERSON_INVITE_EXECUTION">;
    executionReceiptId: z.ZodString;
    taskId: z.ZodString;
    requestId: z.ZodString;
    claimDigest: z.ZodString;
    actorDeveloperId: z.ZodString;
    targetDeveloperId: z.ZodString;
    teamId: z.ZodString;
    channelId: z.ZodString;
    slackUserId: z.ZodString;
    admissionId: z.ZodString;
    attempt: z.ZodLiteral<1>;
    status: z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        STARTED: "STARTED";
        ACCEPTED: "ACCEPTED";
    }>;
    startedAt: z.ZodString;
    updatedAt: z.ZodString;
    reason: z.ZodOptional<z.ZodEnum<{
        disabled: "disabled";
        scope_unavailable: "scope_unavailable";
        claim_refused: "claim_refused";
        authorization_refused: "authorization_refused";
        capability_refused: "capability_refused";
        effect_rejected: "effect_rejected";
        effect_unknown: "effect_unknown";
        transport_unknown: "transport_unknown";
        receipt_conflict: "receipt_conflict";
    }>>;
}, z.core.$strict>;
export type TaskPersonInviteExecutionReceipt = z.infer<typeof TaskPersonInviteExecutionReceiptSchema>;
/** Internal complete fresh channel directory for Task People. It is never an HTTP route. */
export declare const TaskChannelPeopleRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"task-channel-people">;
    workspace: z.ZodOptional<z.ZodObject<{
        companyId: z.ZodString;
        teamId: z.ZodString;
    }, z.core.$strict>>;
    channelIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type TaskChannelPeopleRequest = z.infer<typeof TaskChannelPeopleRequestSchema>;
export declare const TaskChannelPeopleResponseSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    ok: z.ZodLiteral<true>;
    users: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        teamId: z.ZodString;
        name: z.ZodString;
        memberOf: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    ok: z.ZodLiteral<false>;
    error: z.ZodEnum<{
        invalid_request: "invalid_request";
        slack_unavailable: "slack_unavailable";
        capacity_exceeded: "capacity_exceeded";
    }>;
}, z.core.$strict>], "ok">;
export type TaskChannelPeopleResponse = z.infer<typeof TaskChannelPeopleResponseSchema>;
export declare const TaskPeopleDisplayReadRequestSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"task-people-display-read">;
    operation: z.ZodLiteral<"proof">;
    admission: z.ZodObject<{
        version: z.ZodLiteral<1>;
        deadlineAt: z.ZodNumber;
        slackCallsLimit: z.ZodNumber;
    }, z.core.$strict>;
    request: z.ZodObject<{
        kind: z.ZodLiteral<"task-person-proof">;
        workspace: z.ZodOptional<z.ZodObject<{
            companyId: z.ZodString;
            teamId: z.ZodString;
        }, z.core.$strict>>;
        slackUserId: z.ZodString;
        channelIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"task-people-display-read">;
    operation: z.ZodLiteral<"directory">;
    admission: z.ZodObject<{
        version: z.ZodLiteral<1>;
        deadlineAt: z.ZodNumber;
        slackCallsLimit: z.ZodNumber;
    }, z.core.$strict>;
    request: z.ZodObject<{
        kind: z.ZodLiteral<"task-channel-people">;
        workspace: z.ZodOptional<z.ZodObject<{
            companyId: z.ZodString;
            teamId: z.ZodString;
        }, z.core.$strict>>;
        channelIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    remainingNewIdentities: z.ZodNumber;
    knownNativeSlackUserIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>], "operation">;
export type TaskPeopleDisplayReadRequest = z.infer<typeof TaskPeopleDisplayReadRequestSchema>;
export declare const TaskPeopleDisplayReadResponseSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    operation: z.ZodLiteral<"proof">;
    admission: z.ZodObject<{
        version: z.ZodLiteral<1>;
        slackCallsUsed: z.ZodNumber;
    }, z.core.$strict>;
    result: z.ZodDiscriminatedUnion<[z.ZodObject<{
        ok: z.ZodLiteral<true>;
        user: z.ZodObject<{
            id: z.ZodString;
            teamId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strict>;
        memberOf: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        ok: z.ZodLiteral<false>;
        error: z.ZodEnum<{
            invalid_request: "invalid_request";
            slack_unavailable: "slack_unavailable";
            ineligible: "ineligible";
        }>;
    }, z.core.$strict>], "ok">;
}, z.core.$strict>, z.ZodObject<{
    operation: z.ZodLiteral<"directory">;
    admission: z.ZodObject<{
        version: z.ZodLiteral<1>;
        slackCallsUsed: z.ZodNumber;
    }, z.core.$strict>;
    result: z.ZodDiscriminatedUnion<[z.ZodObject<{
        ok: z.ZodLiteral<true>;
        users: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            teamId: z.ZodString;
            name: z.ZodString;
            memberOf: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        ok: z.ZodLiteral<false>;
        error: z.ZodEnum<{
            invalid_request: "invalid_request";
            slack_unavailable: "slack_unavailable";
            capacity_exceeded: "capacity_exceeded";
        }>;
    }, z.core.$strict>], "ok">;
}, z.core.$strict>], "operation">;
export type TaskPeopleDisplayReadResponse = z.infer<typeof TaskPeopleDisplayReadResponseSchema>;
/** R10: the names and privacy of bound channels, read by DeveloperIdentity with the bot token. */
export declare const ChannelInfoRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"channel-info">;
    workspace: z.ZodOptional<z.ZodObject<{
        companyId: z.ZodString;
        teamId: z.ZodString;
    }, z.core.$strict>>;
    channelIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type ChannelInfoRequest = z.infer<typeof ChannelInfoRequestSchema>;
export type ChannelInfoResponse = {
    ok: true;
    channels: Array<{
        channelId: string;
        name: string;
        isPrivate: boolean;
    }>;
} | {
    ok: false;
    error: "slack_unavailable";
} | {
    ok: false;
    error: "invalid_request";
};
/**
 * Team record source rows (lane task 7): what Slack says a channel IS, read fresh (never cached) by DeveloperIdentity with the bot token. Unlike `channel-info` it also answers for a DM and a group DM
 * (ids starting with D), says whether another organisation shares the channel (Slack Connect), and only answers for the team the bot token belongs to. `{ ok: true }` without a channel: Slack does not know it.
 */
export declare const ChannelClassRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"channel-class">;
    teamId: z.ZodString;
    channelId: z.ZodString;
}, z.core.$strict>;
export type ChannelClassRequest = z.infer<typeof ChannelClassRequestSchema>;
export type ChannelClassResponse = {
    ok: true;
    channel: {
        kind: "public" | "private" | "im" | "mpim";
        extShared: boolean;
    };
} | {
    ok: true;
} | {
    ok: false;
    error: "slack_unavailable";
} | {
    ok: false;
    error: "invalid_request";
};
/**
 * Team record source pickers (lane task 10): the channels the bot can see, one page of `conversations.list` at a time, read fresh with the same bot token. Only for the team the bot token belongs to.
 * Public channels only: private channels (their names would reach people who are not in them), direct messages and group messages are never listed; they are added by typing the ID. `private` stays in the type so a reply
 * that carries one can be read and dropped on the broker side. `joined` says whether the bot is in the
 * channel (`is_member`; missing is not joined). `cursor` is Slack's own, passed back as Slack gave it.
 * `missing_scope`: the Slack app was installed without the scopes that listing needs (the broker says so in one fixed sentence).
 */
export declare const ChannelListRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"channel-list">;
    teamId: z.ZodString;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ChannelListRequest = z.infer<typeof ChannelListRequestSchema>;
export type ChannelListEntry = {
    id: string;
    name: string;
    kind: "public" | "private";
    extShared: boolean;
    joined: boolean;
};
export type ChannelListResponse = {
    ok: true;
    channels: ChannelListEntry[];
    next?: string;
} | {
    ok: false;
    error: "slack_unavailable" | "missing_scope" | "invalid_request";
};
/**
 * Team record source pickers (lane task 11): "your private channels". One Slack user's private channels that the bot is also in: `users.conversations` with `user` and `types=private_channel` (with a bot token Slack returns
 * only the private channels the bot shares with that user). The user id is the editor's own linked Slack id, chosen by the broker from its sign-in store, never from a request. Only for the install's own team. The reply is a
 * `ChannelListResponse` whose entries are private channels only. A Slack user who is not in this workspace has no channels here (an empty list).
 */
export declare const MemberChannelsRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"member-channels">;
    teamId: z.ZodString;
    userId: z.ZodString;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type MemberChannelsRequest = z.infer<typeof MemberChannelsRequestSchema>;
/** Spec 025 A12: the broker asks DeveloperIdentity which Slack user owns a verified email (FR-012's lookup). */
export declare const SlackUserByEmailRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"slack-user-by-email">;
    workspace: z.ZodOptional<z.ZodObject<{
        companyId: z.ZodString;
        teamId: z.ZodString;
    }, z.core.$strict>>;
    email: z.ZodString;
}, z.core.$strict>;
export type SlackUserByEmailRequest = z.infer<typeof SlackUserByEmailRequestSchema>;
export type SlackUserByEmailResponse = {
    ok: true;
    userId?: string;
} | {
    ok: false;
    error: "slack_unavailable" | "invalid_request";
};
/** Spec 025 A13: the health route's Slack token check (auth.test), through DeveloperIdentity. */
export declare const SlackAuthCheckRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"slack-auth-check">;
    workspace: z.ZodOptional<z.ZodObject<{
        companyId: z.ZodString;
        teamId: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SlackAuthCheckRequest = z.infer<typeof SlackAuthCheckRequestSchema>;
export type SlackAuthCheckResponse = {
    ok: true;
    teamId: string;
} | {
    ok: false;
    error: string;
};
/** Spec 025 E9 (Q3): an admin ends every sign-in session a developer has; they may sign in again. */
export declare const EndDeveloperSessionsRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"end-developer-sessions">;
    developerId: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>;
export type EndDeveloperSessionsRequest = z.infer<typeof EndDeveloperSessionsRequestSchema>;
export type EndDeveloperSessionsResponse = {
    ok: true;
} | {
    ok: false;
    error: "not_found" | "invalid_request" | "unavailable";
};
/**
 * ERASE-NAME-1: a person's erase clears the name their sign-in record holds (the broker has no write on that table, so it asks DeveloperIdentity). The record then holds the placeholder name, and a later sign-in
 * leaves it alone. Not found is an answer (the person never signed in).
 */
export declare const EraseDeveloperNameRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"erase-developer-name">;
    developerId: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>;
export type EraseDeveloperNameRequest = z.infer<typeof EraseDeveloperNameRequestSchema>;
export type EraseDeveloperNameResponse = {
    ok: true;
} | {
    ok: false;
    error: "not_found" | "invalid_request" | "unavailable";
};
/**
 * The sign-in methods a person may unlink from their account (Plan 2, Task 8): the two that cloud installs link by verified email, and Slack, which a signed-in web user links
 * to their own account by signing in with Slack (owner decision, 2026-11-05).
 */
export declare const UnlinkableSignInMethodSchema: z.ZodEnum<{
    slack: "slack";
    github: "github";
    cloud: "cloud";
}>;
export type UnlinkableSignInMethod = z.infer<typeof UnlinkableSignInMethodSchema>;
/**
 * Plan 2, Task 8 and 8b: unlinks one sign-in method from the caller's own developer, through DeveloperIdentity (the broker may not write
 * the sign-in table). `developerId` and `sessionId` are the caller's verified token's, never body values of the public route. The session
 * is what proves the person signed in freshly with a method that is not the one being removed.
 */
export declare const UnlinkIdentityRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"unlink-identity">;
    developerId: z.ZodString;
    sessionId: z.ZodString;
    provider: z.ZodEnum<{
        slack: "slack";
        github: "github";
        cloud: "cloud";
    }>;
}, z.core.$strict>;
export type UnlinkIdentityRequest = z.infer<typeof UnlinkIdentityRequestSchema>;
/**
 * `refused` carries the person's words (the store's fixed refusal text); `not_found` is a method that is not linked.
 */
export type UnlinkIdentityResponse = {
    ok: true;
} | {
    ok: false;
    error: "refused";
    message: string;
} | {
    ok: false;
    error: "not_found" | "invalid_request" | "unavailable";
};
/**
 * Plan 2, Task 8b: starts adding a sign-in method the person removed earlier back to their own account. It is made under a fresh session
 * of the caller, which must be fresh again when the person finishes at the provider. The result is the sign-in link to open.
 */
export declare const StartIdentityLinkRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"start-identity-link">;
    developerId: z.ZodString;
    sessionId: z.ZodString;
    provider: z.ZodEnum<{
        slack: "slack";
        github: "github";
        cloud: "cloud";
    }>;
    browser: z.ZodOptional<z.ZodLiteral<true>>;
    returnTo: z.ZodOptional<z.ZodEnum<{
        "/app": "/app";
        "/app/onboard": "/app/onboard";
        "/app/admin/connections": "/app/admin/connections";
    }>>;
}, z.core.$strict>;
export type StartIdentityLinkRequest = z.infer<typeof StartIdentityLinkRequestSchema>;
export type StartIdentityLinkResponse = {
    ok: true;
    authorizeUrl: string;
} | {
    ok: false;
    error: "refused";
    message: string;
} | {
    ok: false;
    error: "invalid_request" | "unavailable";
};
/** Spec 025 E12 (Q8): a public channel of the environment's team, by its name. */
export declare const ChannelByNameRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"channel-by-name">;
    workspace: z.ZodOptional<z.ZodObject<{
        companyId: z.ZodString;
        teamId: z.ZodString;
    }, z.core.$strict>>;
    name: z.ZodString;
}, z.core.$strict>;
export type ChannelByNameRequest = z.infer<typeof ChannelByNameRequestSchema>;
export type ChannelByNameResponse = {
    ok: true;
    channel?: {
        channelId: string;
        name: string;
    };
} | {
    ok: false;
    error: "slack_unavailable" | "invalid_request";
};
