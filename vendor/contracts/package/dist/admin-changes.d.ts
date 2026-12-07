import { z } from "zod";
export declare const ADMIN_CHANGE_TTL_MS: number;
export declare const ADMIN_CHANGE_SLACK_WAIT_MS: number;
export declare const ADMIN_CHANGE_PROGRESS_MS = 15000;
export declare const ADMIN_CHANGE_APPLYING_STALE_MS: number;
/**
 * 25e re-review: the change routes' answer to an error AgentX did not expect. Fixed words, never the
 * error's own: the request may or may not have taken effect, so a client says to check first.
 */
export declare const ADMIN_CHANGE_UNEXPECTED_MESSAGE = "Rovara met an unexpected error on this change request, so it may or may not have taken effect; check the change records before asking again";
/** A change whose handler failed: it ended failed, so it is no longer pending. */
export declare const adminChangeFailedMessage: (changeId: string, message: string) => string;
export declare const ADMIN_CHANGE_FAILED_PATTERN: RegExp;
export declare const ADMIN_CHANGE_RETENTION_DAYS = 30;
export declare const ADMIN_CHANGES_PARTITION = "CHANGES";
export declare const ADMIN_CHANGE_REFUSED_ATTEMPTS_MAX = 20;
export declare const ADMIN_CHANGE_EFFECT_MAX = 4000;
export declare const ADMIN_CHANGE_CONFIRM_ACTION = "agentx_admin_change_confirm";
export declare const ADMIN_CHANGE_CANCEL_ACTION = "agentx_admin_change_cancel";
export declare const AdminChangeKindSchema: z.ZodEnum<{
    register_project_revision: "register_project_revision";
    bind_channel: "bind_channel";
    unbind_channel: "unbind_channel";
    register_credential: "register_credential";
    stop_workspace: "stop_workspace";
    grant_project_access: "grant_project_access";
    revoke_project_access: "revoke_project_access";
    revoke_signin: "revoke_signin";
    set_workspace_limits: "set_workspace_limits";
    set_config: "set_config";
    set_chatgpt: "set_chatgpt";
    register_sign_in_client: "register_sign_in_client";
    remove_sign_in_client: "remove_sign_in_client";
    create_company_invite: "create_company_invite";
    revoke_company_invite: "revoke_company_invite";
    set_company_self_serve: "set_company_self_serve";
    import_install_company: "import_install_company";
    undo_install_company_import: "undo_install_company_import";
}>;
export type AdminChangeKind = z.infer<typeof AdminChangeKindSchema>;
export declare const ConfirmationMethodSchema: z.ZodEnum<{
    slack: "slack";
    cli: "cli";
    elicitation: "elicitation";
}>;
export type ConfirmationMethod = z.infer<typeof ConfirmationMethodSchema>;
export declare const AdminChangeInputSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"register_project_revision">;
    definition: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"bind_channel">;
    channel: z.ZodString;
    project: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"unbind_channel">;
    channel: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"register_credential">;
    ref: z.ZodString;
    type: z.ZodString;
    secretName: z.ZodString;
    host: z.ZodOptional<z.ZodString>;
    tokenUrl: z.ZodOptional<z.ZodString>;
    resource: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"stop_workspace">;
    workspaceId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"grant_project_access">;
    project: z.ZodString;
    developer: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"revoke_project_access">;
    project: z.ZodString;
    developer: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"revoke_signin">;
    developer: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"set_workspace_limits">;
    perPerson: z.ZodOptional<z.ZodNumber>;
    perOrganization: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"set_chatgpt">;
    enabled: z.ZodOptional<z.ZodBoolean>;
    preferredModel: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"register_sign_in_client">;
    clientId: z.ZodString;
    registration: z.ZodObject<{
        name: z.ZodString;
        audience: z.ZodString;
        redirectUris: z.ZodArray<z.ZodString>;
        loopback: z.ZodBoolean;
        secretHash: z.ZodOptional<z.ZodString>;
        scopes: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            "projects:members": "projects:members";
            "projects:create": "projects:create";
            "profile:name": "profile:name";
            "tasks:read": "tasks:read";
            "tasks:start": "tasks:start";
            "tasks:act": "tasks:act";
            "tasks:share": "tasks:share";
            "decisions:decide": "decisions:decide";
        }>>>;
        keepSecret: z.ZodOptional<z.ZodLiteral<true>>;
        fullAccess: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"remove_sign_in_client">;
    clientId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"create_company_invite">;
    codeHash: z.ZodString;
    expiresInHours: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"revoke_company_invite">;
    codeId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"set_company_self_serve">;
    open: z.ZodBoolean;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"import_install_company">;
    companyId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"undo_install_company_import">;
    companyId: z.ZodString;
}, z.core.$strict>], "kind">;
export type AdminChangeInput = z.infer<typeof AdminChangeInputSchema>;
/** FR-051: the AgentX CLI running the MCP server, and the MCP client's own name and version. */
export declare const AdminChangeClientSchema: z.ZodObject<{
    cliVersion: z.ZodString;
    mcpClient: z.ZodOptional<z.ZodObject<{
        name: z.ZodString;
        version: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const ProposeAdminChangeRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    change: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"register_project_revision">;
        definition: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"bind_channel">;
        channel: z.ZodString;
        project: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"unbind_channel">;
        channel: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"register_credential">;
        ref: z.ZodString;
        type: z.ZodString;
        secretName: z.ZodString;
        host: z.ZodOptional<z.ZodString>;
        tokenUrl: z.ZodOptional<z.ZodString>;
        resource: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"stop_workspace">;
        workspaceId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"grant_project_access">;
        project: z.ZodString;
        developer: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"revoke_project_access">;
        project: z.ZodString;
        developer: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"revoke_signin">;
        developer: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"set_workspace_limits">;
        perPerson: z.ZodOptional<z.ZodNumber>;
        perOrganization: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"set_chatgpt">;
        enabled: z.ZodOptional<z.ZodBoolean>;
        preferredModel: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"register_sign_in_client">;
        clientId: z.ZodString;
        registration: z.ZodObject<{
            name: z.ZodString;
            audience: z.ZodString;
            redirectUris: z.ZodArray<z.ZodString>;
            loopback: z.ZodBoolean;
            secretHash: z.ZodOptional<z.ZodString>;
            scopes: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                "projects:members": "projects:members";
                "projects:create": "projects:create";
                "profile:name": "profile:name";
                "tasks:read": "tasks:read";
                "tasks:start": "tasks:start";
                "tasks:act": "tasks:act";
                "tasks:share": "tasks:share";
                "decisions:decide": "decisions:decide";
            }>>>;
            keepSecret: z.ZodOptional<z.ZodLiteral<true>>;
            fullAccess: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"remove_sign_in_client">;
        clientId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"create_company_invite">;
        codeHash: z.ZodString;
        expiresInHours: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"revoke_company_invite">;
        codeId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"set_company_self_serve">;
        open: z.ZodBoolean;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"import_install_company">;
        companyId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"undo_install_company_import">;
        companyId: z.ZodString;
    }, z.core.$strict>], "kind">;
    client: z.ZodObject<{
        cliVersion: z.ZodString;
        mcpClient: z.ZodOptional<z.ZodObject<{
            name: z.ZodString;
            version: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    methods: z.ZodArray<z.ZodEnum<{
        slack: "slack";
        cli: "cli";
        elicitation: "elicitation";
    }>>;
}, z.core.$strict>;
export type ProposeAdminChangeRequest = z.infer<typeof ProposeAdminChangeRequestSchema>;
/** E4: a Slack press applies through its own path, never this route. */
export declare const ApplyAdminChangeRequestSchema: z.ZodObject<{
    method: z.ZodEnum<{
        cli: "cli";
        elicitation: "elicitation";
    }>;
    requestedAt: z.ZodOptional<z.ZodString>;
    answeredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ApplyAdminChangeRequest = z.infer<typeof ApplyAdminChangeRequestSchema>;
/** `requestedAt`: when the pop-up or prompt was shown, so a declined confirmation records it too (final review M3). */
export declare const DeclineAdminChangeRequestSchema: z.ZodObject<{
    method: z.ZodEnum<{
        cli: "cli";
        elicitation: "elicitation";
    }>;
    reason: z.ZodEnum<{
        failed: "failed";
        declined: "declined";
        cancelled: "cancelled";
    }>;
    requestedAt: z.ZodOptional<z.ZodString>;
    answeredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type DeclineAdminChangeRequest = z.infer<typeof DeclineAdminChangeRequestSchema>;
/**
 * Issue #205: agentx config set's keys whose value can be a secret (a webhook alert address). Their
 * change records name the key only: never a before or after value.
 */
export declare const SECRET_CONFIG_KEYS: ReadonlySet<string>;
/** Issue #205: what a recorded config change holds: the key, where it lives, and before and after (or `valueHidden`). */
export declare const ConfigChangeSchema: z.ZodObject<{
    kind: z.ZodLiteral<"set_config">;
    key: z.ZodString;
    target: z.ZodString;
    before: z.ZodOptional<z.ZodString>;
    after: z.ZodOptional<z.ZodString>;
    valueHidden: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type ConfigChange = z.infer<typeof ConfigChangeSchema>;
/** A secret-bearing key's failure is recorded by these words only: its error may quote the value. */
export declare const SECRET_CONFIG_ERROR_MESSAGE = "the change did not finish; its error is not recorded, since this setting is secret";
/**
 * Issue #205: POST /v1/admin/changes/config. The CLI asked and got a yes (the cli method), and is
 * about to apply the change itself; the record starts applying. `requestedAt` and `answeredAt` are
 * when the prompt was shown and answered.
 */
export declare const RecordConfigChangeRequestSchema: z.ZodObject<{
    requestId: z.ZodOptional<z.ZodString>;
    change: z.ZodObject<{
        kind: z.ZodLiteral<"set_config">;
        key: z.ZodString;
        target: z.ZodString;
        before: z.ZodOptional<z.ZodString>;
        after: z.ZodOptional<z.ZodString>;
        valueHidden: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>;
    client: z.ZodObject<{
        cliVersion: z.ZodString;
        mcpClient: z.ZodOptional<z.ZodObject<{
            name: z.ZodString;
            version: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    requestedAt: z.ZodOptional<z.ZodString>;
    answeredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type RecordConfigChangeRequest = z.infer<typeof RecordConfigChangeRequestSchema>;
/** Issue #205: POST /v1/admin/changes/<id>/outcome: how a recorded config change ended, once. */
export declare const ConfigChangeOutcomeRequestSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    outcome: z.ZodLiteral<"applied">;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"failed">;
    error: z.ZodObject<{
        code: z.ZodString;
        message: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>], "outcome">;
export type ConfigChangeOutcomeRequest = z.infer<typeof ConfigChangeOutcomeRequestSchema>;
export declare const AdminChangeStatusSchema: z.ZodEnum<{
    expired: "expired";
    failed: "failed";
    pending: "pending";
    applied: "applied";
    declined: "declined";
    applying: "applying";
}>;
export type AdminChangeStatus = z.infer<typeof AdminChangeStatusSchema>;
/** The statuses a change ends in; a pending change item drops its raw input on reaching one (R3). */
export declare const ADMIN_CHANGE_ENDED: ReadonlySet<AdminChangeStatus>;
export declare const AdminChangeOutcomeSchema: z.ZodEnum<{
    expired: "expired";
    failed: "failed";
    confirmed: "confirmed";
    declined: "declined";
}>;
export type AdminChangeOutcome = z.infer<typeof AdminChangeOutcomeSchema>;
export declare function outcomeOfStatus(status: AdminChangeStatus): AdminChangeOutcome | undefined;
export declare const AdminChangeViewSchema: z.ZodObject<{
    changeId: z.ZodString;
    kind: z.ZodEnum<{
        register_project_revision: "register_project_revision";
        bind_channel: "bind_channel";
        unbind_channel: "unbind_channel";
        register_credential: "register_credential";
        stop_workspace: "stop_workspace";
        grant_project_access: "grant_project_access";
        revoke_project_access: "revoke_project_access";
        revoke_signin: "revoke_signin";
        set_workspace_limits: "set_workspace_limits";
        set_config: "set_config";
        set_chatgpt: "set_chatgpt";
        register_sign_in_client: "register_sign_in_client";
        remove_sign_in_client: "remove_sign_in_client";
        create_company_invite: "create_company_invite";
        revoke_company_invite: "revoke_company_invite";
        set_company_self_serve: "set_company_self_serve";
        import_install_company: "import_install_company";
        undo_install_company_import: "undo_install_company_import";
    }>;
    status: z.ZodEnum<{
        expired: "expired";
        failed: "failed";
        pending: "pending";
        applied: "applied";
        declined: "declined";
        applying: "applying";
    }>;
    effect: z.ZodString;
    methodsOffered: z.ZodArray<z.ZodEnum<{
        slack: "slack";
        cli: "cli";
        elicitation: "elicitation";
    }>>;
    createdAt: z.ZodString;
    expiresAt: z.ZodString;
    methodUsed: z.ZodOptional<z.ZodEnum<{
        slack: "slack";
        cli: "cli";
        elicitation: "elicitation";
    }>>;
    result: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    error: z.ZodOptional<z.ZodObject<{
        code: z.ZodString;
        message: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AdminChangeView = z.infer<typeof AdminChangeViewSchema>;
export declare const AdminChangeResponseSchema: z.ZodObject<{
    change: z.ZodObject<{
        changeId: z.ZodString;
        kind: z.ZodEnum<{
            register_project_revision: "register_project_revision";
            bind_channel: "bind_channel";
            unbind_channel: "unbind_channel";
            register_credential: "register_credential";
            stop_workspace: "stop_workspace";
            grant_project_access: "grant_project_access";
            revoke_project_access: "revoke_project_access";
            revoke_signin: "revoke_signin";
            set_workspace_limits: "set_workspace_limits";
            set_config: "set_config";
            set_chatgpt: "set_chatgpt";
            register_sign_in_client: "register_sign_in_client";
            remove_sign_in_client: "remove_sign_in_client";
            create_company_invite: "create_company_invite";
            revoke_company_invite: "revoke_company_invite";
            set_company_self_serve: "set_company_self_serve";
            import_install_company: "import_install_company";
            undo_install_company_import: "undo_install_company_import";
        }>;
        status: z.ZodEnum<{
            expired: "expired";
            failed: "failed";
            pending: "pending";
            applied: "applied";
            declined: "declined";
            applying: "applying";
        }>;
        effect: z.ZodString;
        methodsOffered: z.ZodArray<z.ZodEnum<{
            slack: "slack";
            cli: "cli";
            elicitation: "elicitation";
        }>>;
        createdAt: z.ZodString;
        expiresAt: z.ZodString;
        methodUsed: z.ZodOptional<z.ZodEnum<{
            slack: "slack";
            cli: "cli";
            elicitation: "elicitation";
        }>>;
        result: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        error: z.ZodOptional<z.ZodObject<{
            code: z.ZodString;
            message: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type AdminChangeResponse = z.infer<typeof AdminChangeResponseSchema>;
export declare const RefusedAttemptReasonSchema: z.ZodEnum<{
    expired: "expired";
    another_person: "another_person";
    wrong_team: "wrong_team";
    stale_state: "stale_state";
    not_pending: "not_pending";
    method_not_offered: "method_not_offered";
    another_admin: "another_admin";
}>;
export type RefusedAttemptReason = z.infer<typeof RefusedAttemptReasonSchema>;
export declare const AdminChangeAuditRecordSchema: z.ZodObject<{
    changeId: z.ZodString;
    kind: z.ZodEnum<{
        register_project_revision: "register_project_revision";
        bind_channel: "bind_channel";
        unbind_channel: "unbind_channel";
        register_credential: "register_credential";
        stop_workspace: "stop_workspace";
        grant_project_access: "grant_project_access";
        revoke_project_access: "revoke_project_access";
        revoke_signin: "revoke_signin";
        set_workspace_limits: "set_workspace_limits";
        set_config: "set_config";
        set_chatgpt: "set_chatgpt";
        register_sign_in_client: "register_sign_in_client";
        remove_sign_in_client: "remove_sign_in_client";
        create_company_invite: "create_company_invite";
        revoke_company_invite: "revoke_company_invite";
        set_company_self_serve: "set_company_self_serve";
        import_install_company: "import_install_company";
        undo_install_company_import: "undo_install_company_import";
    }>;
    traceId: z.ZodString;
    admin: z.ZodObject<{
        issuer: z.ZodString;
        subject: z.ZodString;
        displayName: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    client: z.ZodObject<{
        cliVersion: z.ZodString;
        mcpClientName: z.ZodOptional<z.ZodString>;
        mcpClientVersion: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    change: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    effect: z.ZodString;
    methodsOffered: z.ZodArray<z.ZodEnum<{
        slack: "slack";
        cli: "cli";
        elicitation: "elicitation";
    }>>;
    methodUsed: z.ZodOptional<z.ZodEnum<{
        slack: "slack";
        cli: "cli";
        elicitation: "elicitation";
    }>>;
    pressedBy: z.ZodOptional<z.ZodString>;
    status: z.ZodEnum<{
        expired: "expired";
        failed: "failed";
        pending: "pending";
        applied: "applied";
        declined: "declined";
        applying: "applying";
    }>;
    outcome: z.ZodOptional<z.ZodEnum<{
        expired: "expired";
        failed: "failed";
        confirmed: "confirmed";
        declined: "declined";
    }>>;
    proposedAt: z.ZodString;
    confirmationRequestedAt: z.ZodOptional<z.ZodString>;
    answeredAt: z.ZodOptional<z.ZodString>;
    appliedAt: z.ZodOptional<z.ZodString>;
    failedAt: z.ZodOptional<z.ZodString>;
    expiredAt: z.ZodOptional<z.ZodString>;
    result: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    error: z.ZodOptional<z.ZodObject<{
        code: z.ZodString;
        message: z.ZodString;
    }, z.core.$strict>>;
    refusedAttempts: z.ZodOptional<z.ZodPreprocess<z.ZodArray<z.ZodObject<{
        at: z.ZodString;
        reason: z.ZodEnum<{
            expired: "expired";
            another_person: "another_person";
            wrong_team: "wrong_team";
            stale_state: "stale_state";
            not_pending: "not_pending";
            method_not_offered: "method_not_offered";
            another_admin: "another_admin";
        }>;
        slackUserId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>, unknown>>;
}, z.core.$strict>;
export type AdminChangeAuditRecord = z.infer<typeof AdminChangeAuditRecordSchema>;
export declare const AdminChangesResponseSchema: z.ZodObject<{
    changes: z.ZodArray<z.ZodObject<{
        changeId: z.ZodString;
        kind: z.ZodEnum<{
            register_project_revision: "register_project_revision";
            bind_channel: "bind_channel";
            unbind_channel: "unbind_channel";
            register_credential: "register_credential";
            stop_workspace: "stop_workspace";
            grant_project_access: "grant_project_access";
            revoke_project_access: "revoke_project_access";
            revoke_signin: "revoke_signin";
            set_workspace_limits: "set_workspace_limits";
            set_config: "set_config";
            set_chatgpt: "set_chatgpt";
            register_sign_in_client: "register_sign_in_client";
            remove_sign_in_client: "remove_sign_in_client";
            create_company_invite: "create_company_invite";
            revoke_company_invite: "revoke_company_invite";
            set_company_self_serve: "set_company_self_serve";
            import_install_company: "import_install_company";
            undo_install_company_import: "undo_install_company_import";
        }>;
        traceId: z.ZodString;
        admin: z.ZodObject<{
            issuer: z.ZodString;
            subject: z.ZodString;
            displayName: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        client: z.ZodObject<{
            cliVersion: z.ZodString;
            mcpClientName: z.ZodOptional<z.ZodString>;
            mcpClientVersion: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        change: z.ZodRecord<z.ZodString, z.ZodUnknown>;
        effect: z.ZodString;
        methodsOffered: z.ZodArray<z.ZodEnum<{
            slack: "slack";
            cli: "cli";
            elicitation: "elicitation";
        }>>;
        methodUsed: z.ZodOptional<z.ZodEnum<{
            slack: "slack";
            cli: "cli";
            elicitation: "elicitation";
        }>>;
        pressedBy: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            expired: "expired";
            failed: "failed";
            pending: "pending";
            applied: "applied";
            declined: "declined";
            applying: "applying";
        }>;
        outcome: z.ZodOptional<z.ZodEnum<{
            expired: "expired";
            failed: "failed";
            confirmed: "confirmed";
            declined: "declined";
        }>>;
        proposedAt: z.ZodString;
        confirmationRequestedAt: z.ZodOptional<z.ZodString>;
        answeredAt: z.ZodOptional<z.ZodString>;
        appliedAt: z.ZodOptional<z.ZodString>;
        failedAt: z.ZodOptional<z.ZodString>;
        expiredAt: z.ZodOptional<z.ZodString>;
        result: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        error: z.ZodOptional<z.ZodObject<{
            code: z.ZodString;
            message: z.ZodString;
        }, z.core.$strict>>;
        refusedAttempts: z.ZodOptional<z.ZodPreprocess<z.ZodArray<z.ZodObject<{
            at: z.ZodString;
            reason: z.ZodEnum<{
                expired: "expired";
                another_person: "another_person";
                wrong_team: "wrong_team";
                stale_state: "stale_state";
                not_pending: "not_pending";
                method_not_offered: "method_not_offered";
                another_admin: "another_admin";
            }>;
            slackUserId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>, unknown>>;
    }, z.core.$strict>>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AdminChangesResponse = z.infer<typeof AdminChangesResponseSchema>;
/** Issue #205: the recorded config change routes answer with the audit record itself. */
export declare const RecordedChangeResponseSchema: z.ZodObject<{
    change: z.ZodObject<{
        changeId: z.ZodString;
        kind: z.ZodEnum<{
            register_project_revision: "register_project_revision";
            bind_channel: "bind_channel";
            unbind_channel: "unbind_channel";
            register_credential: "register_credential";
            stop_workspace: "stop_workspace";
            grant_project_access: "grant_project_access";
            revoke_project_access: "revoke_project_access";
            revoke_signin: "revoke_signin";
            set_workspace_limits: "set_workspace_limits";
            set_config: "set_config";
            set_chatgpt: "set_chatgpt";
            register_sign_in_client: "register_sign_in_client";
            remove_sign_in_client: "remove_sign_in_client";
            create_company_invite: "create_company_invite";
            revoke_company_invite: "revoke_company_invite";
            set_company_self_serve: "set_company_self_serve";
            import_install_company: "import_install_company";
            undo_install_company_import: "undo_install_company_import";
        }>;
        traceId: z.ZodString;
        admin: z.ZodObject<{
            issuer: z.ZodString;
            subject: z.ZodString;
            displayName: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        client: z.ZodObject<{
            cliVersion: z.ZodString;
            mcpClientName: z.ZodOptional<z.ZodString>;
            mcpClientVersion: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        change: z.ZodRecord<z.ZodString, z.ZodUnknown>;
        effect: z.ZodString;
        methodsOffered: z.ZodArray<z.ZodEnum<{
            slack: "slack";
            cli: "cli";
            elicitation: "elicitation";
        }>>;
        methodUsed: z.ZodOptional<z.ZodEnum<{
            slack: "slack";
            cli: "cli";
            elicitation: "elicitation";
        }>>;
        pressedBy: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            expired: "expired";
            failed: "failed";
            pending: "pending";
            applied: "applied";
            declined: "declined";
            applying: "applying";
        }>;
        outcome: z.ZodOptional<z.ZodEnum<{
            expired: "expired";
            failed: "failed";
            confirmed: "confirmed";
            declined: "declined";
        }>>;
        proposedAt: z.ZodString;
        confirmationRequestedAt: z.ZodOptional<z.ZodString>;
        answeredAt: z.ZodOptional<z.ZodString>;
        appliedAt: z.ZodOptional<z.ZodString>;
        failedAt: z.ZodOptional<z.ZodString>;
        expiredAt: z.ZodOptional<z.ZodString>;
        result: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        error: z.ZodOptional<z.ZodObject<{
            code: z.ZodString;
            message: z.ZodString;
        }, z.core.$strict>>;
        refusedAttempts: z.ZodOptional<z.ZodPreprocess<z.ZodArray<z.ZodObject<{
            at: z.ZodString;
            reason: z.ZodEnum<{
                expired: "expired";
                another_person: "another_person";
                wrong_team: "wrong_team";
                stale_state: "stale_state";
                not_pending: "not_pending";
                method_not_offered: "method_not_offered";
                another_admin: "another_admin";
            }>;
            slackUserId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>, unknown>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type RecordedChangeResponse = z.infer<typeof RecordedChangeResponseSchema>;
export declare const AdminChangeViewWireSchema: z.ZodType<{
    changeId: string;
    createdAt: string;
    expiresAt: string;
    kind: string;
    status: string;
    effect: string;
    methodsOffered: string[];
    result?: Record<string, unknown> | undefined;
    methodUsed?: string | undefined;
    error?: {
        [x: string]: unknown;
        code: string;
        message: string;
    } | undefined;
}, unknown, z.core.$ZodTypeInternals<{
    changeId: string;
    createdAt: string;
    expiresAt: string;
    kind: string;
    status: string;
    effect: string;
    methodsOffered: string[];
    result?: Record<string, unknown> | undefined;
    methodUsed?: string | undefined;
    error?: {
        [x: string]: unknown;
        code: string;
        message: string;
    } | undefined;
}, unknown>>;
export type AdminChangeViewWire = z.infer<typeof AdminChangeViewWireSchema>;
export declare const AdminChangeResponseWireSchema: z.ZodObject<{
    change: z.ZodType<{
        changeId: string;
        createdAt: string;
        expiresAt: string;
        kind: string;
        status: string;
        effect: string;
        methodsOffered: string[];
        result?: Record<string, unknown> | undefined;
        methodUsed?: string | undefined;
        error?: {
            [x: string]: unknown;
            code: string;
            message: string;
        } | undefined;
    }, unknown, z.core.$ZodTypeInternals<{
        changeId: string;
        createdAt: string;
        expiresAt: string;
        kind: string;
        status: string;
        effect: string;
        methodsOffered: string[];
        result?: Record<string, unknown> | undefined;
        methodUsed?: string | undefined;
        error?: {
            [x: string]: unknown;
            code: string;
            message: string;
        } | undefined;
    }, unknown>>;
}, z.core.$loose>;
export type AdminChangeResponseWire = z.infer<typeof AdminChangeResponseWireSchema>;
export declare const AdminChangeAuditRecordWireSchema: z.ZodType<{
    changeId: string;
    admin: {
        issuer: string;
        subject: string;
        displayName?: string | undefined;
    };
    change: Record<string, unknown>;
    traceId: string;
    client: {
        cliVersion: string;
        mcpClientName?: string | undefined;
        mcpClientVersion?: string | undefined;
    };
    proposedAt: string;
    kind: string;
    status: string;
    effect: string;
    methodsOffered: string[];
    result?: Record<string, unknown> | undefined;
    outcome?: string | undefined;
    pressedBy?: string | undefined;
    confirmationRequestedAt?: string | undefined;
    answeredAt?: string | undefined;
    appliedAt?: string | undefined;
    failedAt?: string | undefined;
    expiredAt?: string | undefined;
    refusedAttempts?: {
        [x: string]: unknown;
        at: string;
        reason: string;
        slackUserId?: string | undefined;
    }[] | undefined;
    methodUsed?: string | undefined;
    error?: {
        [x: string]: unknown;
        code: string;
        message: string;
    } | undefined;
}, unknown, z.core.$ZodTypeInternals<{
    changeId: string;
    admin: {
        issuer: string;
        subject: string;
        displayName?: string | undefined;
    };
    change: Record<string, unknown>;
    traceId: string;
    client: {
        cliVersion: string;
        mcpClientName?: string | undefined;
        mcpClientVersion?: string | undefined;
    };
    proposedAt: string;
    kind: string;
    status: string;
    effect: string;
    methodsOffered: string[];
    result?: Record<string, unknown> | undefined;
    outcome?: string | undefined;
    pressedBy?: string | undefined;
    confirmationRequestedAt?: string | undefined;
    answeredAt?: string | undefined;
    appliedAt?: string | undefined;
    failedAt?: string | undefined;
    expiredAt?: string | undefined;
    refusedAttempts?: {
        [x: string]: unknown;
        at: string;
        reason: string;
        slackUserId?: string | undefined;
    }[] | undefined;
    methodUsed?: string | undefined;
    error?: {
        [x: string]: unknown;
        code: string;
        message: string;
    } | undefined;
}, unknown>>;
export type AdminChangeAuditRecordWire = z.infer<typeof AdminChangeAuditRecordWireSchema>;
export declare const AdminChangesResponseWireSchema: z.ZodObject<{
    changes: z.ZodArray<z.ZodType<{
        changeId: string;
        admin: {
            issuer: string;
            subject: string;
            displayName?: string | undefined;
        };
        change: Record<string, unknown>;
        traceId: string;
        client: {
            cliVersion: string;
            mcpClientName?: string | undefined;
            mcpClientVersion?: string | undefined;
        };
        proposedAt: string;
        kind: string;
        status: string;
        effect: string;
        methodsOffered: string[];
        result?: Record<string, unknown> | undefined;
        outcome?: string | undefined;
        pressedBy?: string | undefined;
        confirmationRequestedAt?: string | undefined;
        answeredAt?: string | undefined;
        appliedAt?: string | undefined;
        failedAt?: string | undefined;
        expiredAt?: string | undefined;
        refusedAttempts?: {
            [x: string]: unknown;
            at: string;
            reason: string;
            slackUserId?: string | undefined;
        }[] | undefined;
        methodUsed?: string | undefined;
        error?: {
            [x: string]: unknown;
            code: string;
            message: string;
        } | undefined;
    }, unknown, z.core.$ZodTypeInternals<{
        changeId: string;
        admin: {
            issuer: string;
            subject: string;
            displayName?: string | undefined;
        };
        change: Record<string, unknown>;
        traceId: string;
        client: {
            cliVersion: string;
            mcpClientName?: string | undefined;
            mcpClientVersion?: string | undefined;
        };
        proposedAt: string;
        kind: string;
        status: string;
        effect: string;
        methodsOffered: string[];
        result?: Record<string, unknown> | undefined;
        outcome?: string | undefined;
        pressedBy?: string | undefined;
        confirmationRequestedAt?: string | undefined;
        answeredAt?: string | undefined;
        appliedAt?: string | undefined;
        failedAt?: string | undefined;
        expiredAt?: string | undefined;
        refusedAttempts?: {
            [x: string]: unknown;
            at: string;
            reason: string;
            slackUserId?: string | undefined;
        }[] | undefined;
        methodUsed?: string | undefined;
        error?: {
            [x: string]: unknown;
            code: string;
            message: string;
        } | undefined;
    }, unknown>>>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export type AdminChangesResponseWire = z.infer<typeof AdminChangesResponseWireSchema>;
export declare const RecordedChangeResponseWireSchema: z.ZodObject<{
    change: z.ZodType<{
        changeId: string;
        admin: {
            issuer: string;
            subject: string;
            displayName?: string | undefined;
        };
        change: Record<string, unknown>;
        traceId: string;
        client: {
            cliVersion: string;
            mcpClientName?: string | undefined;
            mcpClientVersion?: string | undefined;
        };
        proposedAt: string;
        kind: string;
        status: string;
        effect: string;
        methodsOffered: string[];
        result?: Record<string, unknown> | undefined;
        outcome?: string | undefined;
        pressedBy?: string | undefined;
        confirmationRequestedAt?: string | undefined;
        answeredAt?: string | undefined;
        appliedAt?: string | undefined;
        failedAt?: string | undefined;
        expiredAt?: string | undefined;
        refusedAttempts?: {
            [x: string]: unknown;
            at: string;
            reason: string;
            slackUserId?: string | undefined;
        }[] | undefined;
        methodUsed?: string | undefined;
        error?: {
            [x: string]: unknown;
            code: string;
            message: string;
        } | undefined;
    }, unknown, z.core.$ZodTypeInternals<{
        changeId: string;
        admin: {
            issuer: string;
            subject: string;
            displayName?: string | undefined;
        };
        change: Record<string, unknown>;
        traceId: string;
        client: {
            cliVersion: string;
            mcpClientName?: string | undefined;
            mcpClientVersion?: string | undefined;
        };
        proposedAt: string;
        kind: string;
        status: string;
        effect: string;
        methodsOffered: string[];
        result?: Record<string, unknown> | undefined;
        outcome?: string | undefined;
        pressedBy?: string | undefined;
        confirmationRequestedAt?: string | undefined;
        answeredAt?: string | undefined;
        appliedAt?: string | undefined;
        failedAt?: string | undefined;
        expiredAt?: string | undefined;
        refusedAttempts?: {
            [x: string]: unknown;
            at: string;
            reason: string;
            slackUserId?: string | undefined;
        }[] | undefined;
        methodUsed?: string | undefined;
        error?: {
            [x: string]: unknown;
            code: string;
            message: string;
        } | undefined;
    }, unknown>>;
}, z.core.$loose>;
export type RecordedChangeResponseWire = z.infer<typeof RecordedChangeResponseWireSchema>;
export declare function adminChangeKey(changeId: string): {
    pk: string;
    sk: "META";
};
export declare function adminChangeRequestKey(ownerKey: string, requestId: string): {
    pk: string;
    sk: string;
};
/** Epoch seconds, ADMIN_CHANGE_RETENTION_DAYS after the proposal: the audit record's and the pending items' expiry. */
export declare function adminChangeItemExpiresAt(proposedAt: string): number;
/** E3: the audit record's keys in the TurnRecords table: its own export partition, and the table's TTL. */
export declare function adminChangeAuditKeys(changeId: string, proposedAt: string): {
    pk: string;
    sk: "AUDIT";
    exportPk: string;
    exportSk: string;
    expiresAt: number;
};
/**
 * E2: the pending change as stored, `ADMIN_CHANGE#<id>` / `META` in the State table. R2 (D29): it
 * carries the State table's TTL attribute (INDEX_EXPIRY_ATTRIBUTE, set only in named environments,
 * where admin changes exist) at proposedAt plus 30 days, so it outlives the audit's reads of it.
 */
export declare const AdminChangePendingRecordSchema: z.ZodObject<{
    pk: z.ZodString;
    sk: z.ZodLiteral<"META">;
    entityType: z.ZodLiteral<"ADMIN_CHANGE">;
    changeId: z.ZodString;
    kind: z.ZodEnum<{
        register_project_revision: "register_project_revision";
        bind_channel: "bind_channel";
        unbind_channel: "unbind_channel";
        register_credential: "register_credential";
        stop_workspace: "stop_workspace";
        grant_project_access: "grant_project_access";
        revoke_project_access: "revoke_project_access";
        revoke_signin: "revoke_signin";
        set_workspace_limits: "set_workspace_limits";
        set_config: "set_config";
        set_chatgpt: "set_chatgpt";
        register_sign_in_client: "register_sign_in_client";
        remove_sign_in_client: "remove_sign_in_client";
        create_company_invite: "create_company_invite";
        revoke_company_invite: "revoke_company_invite";
        set_company_self_serve: "set_company_self_serve";
        import_install_company: "import_install_company";
        undo_install_company_import: "undo_install_company_import";
    }>;
    input: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"register_project_revision">;
        definition: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"bind_channel">;
        channel: z.ZodString;
        project: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"unbind_channel">;
        channel: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"register_credential">;
        ref: z.ZodString;
        type: z.ZodString;
        secretName: z.ZodString;
        host: z.ZodOptional<z.ZodString>;
        tokenUrl: z.ZodOptional<z.ZodString>;
        resource: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"stop_workspace">;
        workspaceId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"grant_project_access">;
        project: z.ZodString;
        developer: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"revoke_project_access">;
        project: z.ZodString;
        developer: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"revoke_signin">;
        developer: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"set_workspace_limits">;
        perPerson: z.ZodOptional<z.ZodNumber>;
        perOrganization: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"set_chatgpt">;
        enabled: z.ZodOptional<z.ZodBoolean>;
        preferredModel: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"register_sign_in_client">;
        clientId: z.ZodString;
        registration: z.ZodObject<{
            name: z.ZodString;
            audience: z.ZodString;
            redirectUris: z.ZodArray<z.ZodString>;
            loopback: z.ZodBoolean;
            secretHash: z.ZodOptional<z.ZodString>;
            scopes: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                "projects:members": "projects:members";
                "projects:create": "projects:create";
                "profile:name": "profile:name";
                "tasks:read": "tasks:read";
                "tasks:start": "tasks:start";
                "tasks:act": "tasks:act";
                "tasks:share": "tasks:share";
                "decisions:decide": "decisions:decide";
            }>>>;
            keepSecret: z.ZodOptional<z.ZodLiteral<true>>;
            fullAccess: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"remove_sign_in_client">;
        clientId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"create_company_invite">;
        codeHash: z.ZodString;
        expiresInHours: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"revoke_company_invite">;
        codeId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"set_company_self_serve">;
        open: z.ZodBoolean;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"import_install_company">;
        companyId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"undo_install_company_import">;
        companyId: z.ZodString;
    }, z.core.$strict>], "kind">>;
    effect: z.ZodString;
    confirmationEffect: z.ZodOptional<z.ZodString>;
    details: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    stateHash: z.ZodString;
    admin: z.ZodObject<{
        issuer: z.ZodString;
        subject: z.ZodString;
        ownerKey: z.ZodString;
        orgId: z.ZodOptional<z.ZodString>;
        displayName: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    slackUserId: z.ZodOptional<z.ZodString>;
    methodsOffered: z.ZodArray<z.ZodEnum<{
        slack: "slack";
        cli: "cli";
        elicitation: "elicitation";
    }>>;
    status: z.ZodEnum<{
        expired: "expired";
        failed: "failed";
        pending: "pending";
        applied: "applied";
        declined: "declined";
        applying: "applying";
    }>;
    createdAt: z.ZodString;
    proposedAt: z.ZodString;
    expiresAt: z.ZodString;
    traceId: z.ZodString;
    claimedAt: z.ZodOptional<z.ZodString>;
    slackRequestedAt: z.ZodOptional<z.ZodString>;
    dm: z.ZodOptional<z.ZodObject<{
        channel: z.ZodString;
        ts: z.ZodString;
        postedAt: z.ZodString;
        editedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    dmClaimedAt: z.ZodOptional<z.ZodString>;
    dmEditedAt: z.ZodOptional<z.ZodString>;
    methodUsed: z.ZodOptional<z.ZodEnum<{
        slack: "slack";
        cli: "cli";
        elicitation: "elicitation";
    }>>;
    pressedBy: z.ZodOptional<z.ZodString>;
    result: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    error: z.ZodOptional<z.ZodObject<{
        code: z.ZodString;
        message: z.ZodString;
    }, z.core.$strict>>;
    indexExpiresAt: z.ZodNumber;
}, z.core.$strict>;
export type AdminChangePendingRecord = z.infer<typeof AdminChangePendingRecordSchema>;
/** The broker's and notifier's name for a stored pending change (Tasks 7, 8, 9). */
export type PendingChange = AdminChangePendingRecord;
/** E2: `ADMIN_CHANGE_REQUEST#<ownerKey>` / `<requestId>`, so a repeated request ID answers the change it made. */
export declare const AdminChangeRequestRecordSchema: z.ZodObject<{
    pk: z.ZodString;
    sk: z.ZodString;
    entityType: z.ZodLiteral<"ADMIN_CHANGE_REQUEST">;
    changeId: z.ZodString;
    changeHash: z.ZodOptional<z.ZodString>;
    indexExpiresAt: z.ZodNumber;
}, z.core.$strict>;
export type AdminChangeRequestRecord = z.infer<typeof AdminChangeRequestRecordSchema>;
/** E14: the ingress hands a Confirm or Cancel press to the broker by a direct, asynchronous invoke. */
export declare const AdminChangePressEventSchema: z.ZodObject<{
    source: z.ZodLiteral<"agentx.slack-ingress">;
    action: z.ZodLiteral<"admin-change-press">;
    changeId: z.ZodString;
    click: z.ZodEnum<{
        confirm: "confirm";
        cancel: "cancel";
    }>;
    slackUserId: z.ZodString;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AdminChangePressEvent = z.infer<typeof AdminChangePressEventSchema>;
export declare function isAdminChangePressEvent(value: unknown): value is AdminChangePressEvent;
/** FR-041: which methods the environment allows, reported in agentx-configuration (E16). */
export declare const AgentXConfigurationConfirmSchema: z.ZodObject<{
    elicitation: z.ZodBoolean;
    slack: z.ZodBoolean;
}, z.core.$strip>;
export type AgentXConfigurationConfirm = z.infer<typeof AgentXConfigurationConfirmSchema>;
