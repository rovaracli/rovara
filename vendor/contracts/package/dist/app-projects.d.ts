import { z } from "zod";
export declare const ProjectRoleSchema: z.ZodEnum<{
    maintainer: "maintainer";
    contributor: "contributor";
    viewer: "viewer";
}>;
export type ProjectRole = z.infer<typeof ProjectRoleSchema>;
export declare const ProjectStatusSchema: z.ZodEnum<{
    active: "active";
    archived: "archived";
}>;
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;
export declare const ProjectSetupStatusSchema: z.ZodEnum<{
    failed: "failed";
    unchecked: "unchecked";
    outdated: "outdated";
    checking: "checking";
    ready: "ready";
}>;
export type ProjectSetupStatus = z.infer<typeof ProjectSetupStatusSchema>;
export declare const AppProjectSummarySchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    status: z.ZodEnum<{
        active: "active";
        archived: "archived";
    }>;
    latestRevision: z.ZodNumber;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodOptional<z.ZodString>;
        fullName: z.ZodString;
        defaultBranch: z.ZodString;
    }, z.core.$strip>>;
    myRole: z.ZodEnum<{
        maintainer: "maintainer";
        contributor: "contributor";
        viewer: "viewer";
    }>;
    setup: z.ZodObject<{
        status: z.ZodEnum<{
            failed: "failed";
            unchecked: "unchecked";
            outdated: "outdated";
            checking: "checking";
            ready: "ready";
        }>;
        checkedRevision: z.ZodOptional<z.ZodNumber>;
        checkedAt: z.ZodOptional<z.ZodString>;
        failedStep: z.ZodOptional<z.ZodString>;
        errorRef: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                workflow_block: "workflow_block";
                operation_failed: "operation_failed";
                setup_check: "setup_check";
                connector_health: "connector_health";
                model_access: "model_access";
                intake_failure: "intake_failure";
            }>;
            code: z.ZodString;
            subject: z.ZodUnion<readonly [z.ZodObject<{
                taskId: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            }, z.core.$strict>, z.ZodObject<{
                project: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                connectorId: z.ZodString;
            }, z.core.$strict>]>;
            operationId: z.ZodOptional<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type AppProjectSummary = z.infer<typeof AppProjectSummarySchema>;
export declare const AppProjectDomainStatusSchema: z.ZodEnum<{
    approved: "approved";
    pending: "pending";
    rejected: "rejected";
}>;
/**
 * TE-4 (owner decision 2026-11-02): whether the setup and test commands and the dev container now in a project's settings have been PROVED by a check on a fresh machine.
 *   `proven`   these exact commands passed a check (or are the setup restored to one that did)
 *   `checking` a check of them is running
 *   `unproven` they were saved and not (yet) proved: the check failed, did not start, or was never run
 * `held` is the change an API key asked for: it is NOT in the settings. It is written only if its own check passes at the settings revision it was made against.
 * Fixed words and short reasons only: never a command.
 */
export declare const SettingsHeldFieldSchema: z.ZodEnum<{
    devcontainer: "devcontainer";
    setupCommands: "setupCommands";
    testCommands: "testCommands";
}>;
export declare const SettingsHeldSchema: z.ZodObject<{
    status: z.ZodEnum<{
        refused: "refused";
        failed: "failed";
        stale: "stale";
        checking: "checking";
        not_started: "not_started";
    }>;
    fields: z.ZodArray<z.ZodEnum<{
        devcontainer: "devcontainer";
        setupCommands: "setupCommands";
        testCommands: "testCommands";
    }>>;
    heldAt: z.ZodString;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type SettingsHeld = z.infer<typeof SettingsHeldSchema>;
export declare const SettingsProofSchema: z.ZodObject<{
    status: z.ZodEnum<{
        proven: "proven";
        checking: "checking";
        unproven: "unproven";
    }>;
    provenAt: z.ZodOptional<z.ZodString>;
    reason: z.ZodOptional<z.ZodString>;
    lastProvenAt: z.ZodOptional<z.ZodString>;
    canUndo: z.ZodBoolean;
    notice: z.ZodOptional<z.ZodObject<{
        message: z.ZodString;
        at: z.ZodString;
        savedBy: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    held: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            refused: "refused";
            failed: "failed";
            stale: "stale";
            checking: "checking";
            not_started: "not_started";
        }>;
        fields: z.ZodArray<z.ZodEnum<{
            devcontainer: "devcontainer";
            setupCommands: "setupCommands";
            testCommands: "testCommands";
        }>>;
        heldAt: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SettingsProof = z.infer<typeof SettingsProofSchema>;
/** `POST /v1/app/projects/{name}/settings/undo`: write the last proved setup back as a new revision. A maintainer, in a browser session, signed in within the last 10 minutes. */
export declare const ProjectSettingsUndoBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
}, z.core.$strict>;
export type ProjectSettingsUndoBody = z.infer<typeof ProjectSettingsUndoBodySchema>;
export declare const AppProjectDetailSchema: z.ZodObject<{
    name: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    status: z.ZodEnum<{
        active: "active";
        archived: "archived";
    }>;
    latestRevision: z.ZodNumber;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodOptional<z.ZodString>;
        fullName: z.ZodString;
        defaultBranch: z.ZodString;
    }, z.core.$strip>>;
    myRole: z.ZodEnum<{
        maintainer: "maintainer";
        contributor: "contributor";
        viewer: "viewer";
    }>;
    setup: z.ZodObject<{
        status: z.ZodEnum<{
            failed: "failed";
            unchecked: "unchecked";
            outdated: "outdated";
            checking: "checking";
            ready: "ready";
        }>;
        checkedRevision: z.ZodOptional<z.ZodNumber>;
        checkedAt: z.ZodOptional<z.ZodString>;
        failedStep: z.ZodOptional<z.ZodString>;
        errorRef: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                workflow_block: "workflow_block";
                operation_failed: "operation_failed";
                setup_check: "setup_check";
                connector_health: "connector_health";
                model_access: "model_access";
                intake_failure: "intake_failure";
            }>;
            code: z.ZodString;
            subject: z.ZodUnion<readonly [z.ZodObject<{
                taskId: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            }, z.core.$strict>, z.ZodObject<{
                project: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                connectorId: z.ZodString;
            }, z.core.$strict>]>;
            operationId: z.ZodOptional<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strip>;
    savedWorkingBranches: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        fullName: z.ZodString;
        branch: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strip>>>;
    settings: z.ZodObject<{
        setupCommands: z.ZodArray<z.ZodString>;
        testCommands: z.ZodArray<z.ZodString>;
        devcontainer: z.ZodNullable<z.ZodObject<{
            repository: z.ZodString;
            configPath: z.ZodString;
        }, z.core.$strip>>;
        allowedDomains: z.ZodArray<z.ZodObject<{
            domain: z.ZodString;
            status: z.ZodEnum<{
                approved: "approved";
                pending: "pending";
                rejected: "rejected";
            }>;
            reason: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
    }, z.core.$strip>;
    createdAt: z.ZodString;
    createdBy: z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strip>;
    settingsProof: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            proven: "proven";
            checking: "checking";
            unproven: "unproven";
        }>;
        provenAt: z.ZodOptional<z.ZodString>;
        reason: z.ZodOptional<z.ZodString>;
        lastProvenAt: z.ZodOptional<z.ZodString>;
        canUndo: z.ZodBoolean;
        notice: z.ZodOptional<z.ZodObject<{
            message: z.ZodString;
            at: z.ZodString;
            savedBy: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        held: z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                refused: "refused";
                failed: "failed";
                stale: "stale";
                checking: "checking";
                not_started: "not_started";
            }>;
            fields: z.ZodArray<z.ZodEnum<{
                devcontainer: "devcontainer";
                setupCommands: "setupCommands";
                testCommands: "testCommands";
            }>>;
            heldAt: z.ZodString;
            reason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strip>;
export type AppProjectDetail = z.infer<typeof AppProjectDetailSchema>;
/** The answer to archiving or restoring a project (Plan 2, Task 20): the project as the app now shows it, and a warning when the firewall could not be told at once. */
export declare const ProjectArchiveResponseSchema: z.ZodObject<{
    project: z.ZodObject<{
        name: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            active: "active";
            archived: "archived";
        }>;
        latestRevision: z.ZodNumber;
        repositories: z.ZodArray<z.ZodObject<{
            name: z.ZodOptional<z.ZodString>;
            fullName: z.ZodString;
            defaultBranch: z.ZodString;
        }, z.core.$strip>>;
        myRole: z.ZodEnum<{
            maintainer: "maintainer";
            contributor: "contributor";
            viewer: "viewer";
        }>;
        setup: z.ZodObject<{
            status: z.ZodEnum<{
                failed: "failed";
                unchecked: "unchecked";
                outdated: "outdated";
                checking: "checking";
                ready: "ready";
            }>;
            checkedRevision: z.ZodOptional<z.ZodNumber>;
            checkedAt: z.ZodOptional<z.ZodString>;
            failedStep: z.ZodOptional<z.ZodString>;
            errorRef: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    workflow_block: "workflow_block";
                    operation_failed: "operation_failed";
                    setup_check: "setup_check";
                    connector_health: "connector_health";
                    model_access: "model_access";
                    intake_failure: "intake_failure";
                }>;
                code: z.ZodString;
                subject: z.ZodUnion<readonly [z.ZodObject<{
                    taskId: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                }, z.core.$strict>, z.ZodObject<{
                    project: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    connectorId: z.ZodString;
                }, z.core.$strict>]>;
                operationId: z.ZodOptional<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strip>;
        savedWorkingBranches: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            fullName: z.ZodString;
            branch: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strip>>>;
        settings: z.ZodObject<{
            setupCommands: z.ZodArray<z.ZodString>;
            testCommands: z.ZodArray<z.ZodString>;
            devcontainer: z.ZodNullable<z.ZodObject<{
                repository: z.ZodString;
                configPath: z.ZodString;
            }, z.core.$strip>>;
            allowedDomains: z.ZodArray<z.ZodObject<{
                domain: z.ZodString;
                status: z.ZodEnum<{
                    approved: "approved";
                    pending: "pending";
                    rejected: "rejected";
                }>;
                reason: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        createdAt: z.ZodString;
        createdBy: z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strip>;
        settingsProof: z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                proven: "proven";
                checking: "checking";
                unproven: "unproven";
            }>;
            provenAt: z.ZodOptional<z.ZodString>;
            reason: z.ZodOptional<z.ZodString>;
            lastProvenAt: z.ZodOptional<z.ZodString>;
            canUndo: z.ZodBoolean;
            notice: z.ZodOptional<z.ZodObject<{
                message: z.ZodString;
                at: z.ZodString;
                savedBy: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            held: z.ZodOptional<z.ZodObject<{
                status: z.ZodEnum<{
                    refused: "refused";
                    failed: "failed";
                    stale: "stale";
                    checking: "checking";
                    not_started: "not_started";
                }>;
                fields: z.ZodArray<z.ZodEnum<{
                    devcontainer: "devcontainer";
                    setupCommands: "setupCommands";
                    testCommands: "testCommands";
                }>>;
                heldAt: z.ZodString;
                reason: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strip>;
    warnings: z.ZodArray<z.ZodString>;
}, z.core.$strip>;
export type ProjectArchiveResponse = z.infer<typeof ProjectArchiveResponseSchema>;
/**
 * `POST /v1/app/projects/{name}/setup-check` (Plan 2, Task 22): a maintainer asks for the project's setup and test commands to run on a fresh workspace.
 * The answer is the project as the app now shows it (its `setup.status` is `checking`, or whatever a replayed request's check has become).
 */
export declare const ProjectSetupCheckBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export type ProjectSetupCheckBody = z.infer<typeof ProjectSetupCheckBodySchema>;
export declare const ProjectSetupCheckResponseSchema: z.ZodObject<{
    project: z.ZodObject<{
        name: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            active: "active";
            archived: "archived";
        }>;
        latestRevision: z.ZodNumber;
        repositories: z.ZodArray<z.ZodObject<{
            name: z.ZodOptional<z.ZodString>;
            fullName: z.ZodString;
            defaultBranch: z.ZodString;
        }, z.core.$strip>>;
        myRole: z.ZodEnum<{
            maintainer: "maintainer";
            contributor: "contributor";
            viewer: "viewer";
        }>;
        setup: z.ZodObject<{
            status: z.ZodEnum<{
                failed: "failed";
                unchecked: "unchecked";
                outdated: "outdated";
                checking: "checking";
                ready: "ready";
            }>;
            checkedRevision: z.ZodOptional<z.ZodNumber>;
            checkedAt: z.ZodOptional<z.ZodString>;
            failedStep: z.ZodOptional<z.ZodString>;
            errorRef: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    workflow_block: "workflow_block";
                    operation_failed: "operation_failed";
                    setup_check: "setup_check";
                    connector_health: "connector_health";
                    model_access: "model_access";
                    intake_failure: "intake_failure";
                }>;
                code: z.ZodString;
                subject: z.ZodUnion<readonly [z.ZodObject<{
                    taskId: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                }, z.core.$strict>, z.ZodObject<{
                    project: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    connectorId: z.ZodString;
                }, z.core.$strict>]>;
                operationId: z.ZodOptional<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strip>;
        savedWorkingBranches: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            fullName: z.ZodString;
            branch: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strip>>>;
        settings: z.ZodObject<{
            setupCommands: z.ZodArray<z.ZodString>;
            testCommands: z.ZodArray<z.ZodString>;
            devcontainer: z.ZodNullable<z.ZodObject<{
                repository: z.ZodString;
                configPath: z.ZodString;
            }, z.core.$strip>>;
            allowedDomains: z.ZodArray<z.ZodObject<{
                domain: z.ZodString;
                status: z.ZodEnum<{
                    approved: "approved";
                    pending: "pending";
                    rejected: "rejected";
                }>;
                reason: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        createdAt: z.ZodString;
        createdBy: z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strip>;
        settingsProof: z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                proven: "proven";
                checking: "checking";
                unproven: "unproven";
            }>;
            provenAt: z.ZodOptional<z.ZodString>;
            reason: z.ZodOptional<z.ZodString>;
            lastProvenAt: z.ZodOptional<z.ZodString>;
            canUndo: z.ZodBoolean;
            notice: z.ZodOptional<z.ZodObject<{
                message: z.ZodString;
                at: z.ZodString;
                savedBy: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            held: z.ZodOptional<z.ZodObject<{
                status: z.ZodEnum<{
                    refused: "refused";
                    failed: "failed";
                    stale: "stale";
                    checking: "checking";
                    not_started: "not_started";
                }>;
                fields: z.ZodArray<z.ZodEnum<{
                    devcontainer: "devcontainer";
                    setupCommands: "setupCommands";
                    testCommands: "testCommands";
                }>>;
                heldAt: z.ZodString;
                reason: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type ProjectSetupCheckResponse = z.infer<typeof ProjectSetupCheckResponseSchema>;
/** Where a person's role in a project comes from: a grant on the project, or their org role (an owner or admin maintains every project). */
export declare const ProjectMemberSourceSchema: z.ZodEnum<{
    grant: "grant";
    org_role: "org_role";
}>;
export type ProjectMemberSource = z.infer<typeof ProjectMemberSourceSchema>;
/** One person in a project (Plan 2, Task 21), as `GET /v1/app/projects/{name}/members` lists them. `grantedBy` is absent when the operator console made the grant. */
export declare const ProjectMemberSchema: z.ZodObject<{
    developerId: z.ZodString;
    name: z.ZodString;
    email: z.ZodOptional<z.ZodString>;
    role: z.ZodEnum<{
        maintainer: "maintainer";
        contributor: "contributor";
        viewer: "viewer";
    }>;
    source: z.ZodEnum<{
        grant: "grant";
        org_role: "org_role";
    }>;
    grantedBy: z.ZodOptional<z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type ProjectMember = z.infer<typeof ProjectMemberSchema>;
export declare const ProjectMembersResponseSchema: z.ZodObject<{
    members: z.ZodArray<z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
        email: z.ZodOptional<z.ZodString>;
        role: z.ZodEnum<{
            maintainer: "maintainer";
            contributor: "contributor";
            viewer: "viewer";
        }>;
        source: z.ZodEnum<{
            grant: "grant";
            org_role: "org_role";
        }>;
        grantedBy: z.ZodOptional<z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type ProjectMembersResponse = z.infer<typeof ProjectMembersResponseSchema>;
/** `PUT /v1/app/projects/{name}/members/{developerId}`: a maintainer gives a member of the org a role in the project. */
export declare const PutProjectMemberBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    role: z.ZodEnum<{
        maintainer: "maintainer";
        contributor: "contributor";
        viewer: "viewer";
    }>;
}, z.core.$strict>;
export type PutProjectMemberBody = z.infer<typeof PutProjectMemberBodySchema>;
export declare const ProjectMemberChangeResponseSchema: z.ZodObject<{
    member: z.ZodObject<{
        developerId: z.ZodString;
        role: z.ZodEnum<{
            maintainer: "maintainer";
            contributor: "contributor";
            viewer: "viewer";
        }>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type ProjectMemberChangeResponse = z.infer<typeof ProjectMemberChangeResponseSchema>;
/** `DELETE /v1/app/projects/{name}/members/{developerId}`: the body carries only the request id; `removed` is false when the person had no grant. */
export declare const RemoveProjectMemberBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export declare const ProjectMemberRemoveResponseSchema: z.ZodObject<{
    developerId: z.ZodString;
    removed: z.ZodBoolean;
}, z.core.$strip>;
export type ProjectMemberRemoveResponse = z.infer<typeof ProjectMemberRemoveResponseSchema>;
/**
 * `PUT /v1/app/projects/{name}/slack-channel` (release 0.4.17): an org owner or admin binds a Slack channel of the org's Slack workspace to the project.
 * `teamId` is optional: without it the org's single Slack workspace is used. `changed` is false when the channel was already bound to this project.
 */
export declare const PutProjectSlackChannelBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    channelId: z.ZodString;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type PutProjectSlackChannelBody = z.infer<typeof PutProjectSlackChannelBodySchema>;
export declare const ProjectSlackChannelResponseSchema: z.ZodObject<{
    binding: z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        projectName: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strip>;
    changed: z.ZodBoolean;
}, z.core.$strip>;
export type ProjectSlackChannelResponse = z.infer<typeof ProjectSlackChannelResponseSchema>;
/** `DELETE /v1/app/projects/{name}/slack-channel`: unbinds one channel of the project; `removed` is false when it was not bound. */
export declare const RemoveProjectSlackChannelBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    channelId: z.ZodString;
    teamId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const ProjectSlackChannelRemoveResponseSchema: z.ZodObject<{
    teamId: z.ZodString;
    channelId: z.ZodString;
    removed: z.ZodBoolean;
}, z.core.$strip>;
export type ProjectSlackChannelRemoveResponse = z.infer<typeof ProjectSlackChannelRemoveResponseSchema>;
export declare const AppProjectsResponseSchema: z.ZodObject<{
    projects: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            active: "active";
            archived: "archived";
        }>;
        latestRevision: z.ZodNumber;
        repositories: z.ZodArray<z.ZodObject<{
            name: z.ZodOptional<z.ZodString>;
            fullName: z.ZodString;
            defaultBranch: z.ZodString;
        }, z.core.$strip>>;
        myRole: z.ZodEnum<{
            maintainer: "maintainer";
            contributor: "contributor";
            viewer: "viewer";
        }>;
        setup: z.ZodObject<{
            status: z.ZodEnum<{
                failed: "failed";
                unchecked: "unchecked";
                outdated: "outdated";
                checking: "checking";
                ready: "ready";
            }>;
            checkedRevision: z.ZodOptional<z.ZodNumber>;
            checkedAt: z.ZodOptional<z.ZodString>;
            failedStep: z.ZodOptional<z.ZodString>;
            errorRef: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    workflow_block: "workflow_block";
                    operation_failed: "operation_failed";
                    setup_check: "setup_check";
                    connector_health: "connector_health";
                    model_access: "model_access";
                    intake_failure: "intake_failure";
                }>;
                code: z.ZodString;
                subject: z.ZodUnion<readonly [z.ZodObject<{
                    taskId: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                }, z.core.$strict>, z.ZodObject<{
                    project: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    connectorId: z.ZodString;
                }, z.core.$strict>]>;
                operationId: z.ZodOptional<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strip>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type AppProjectsResponse = z.infer<typeof AppProjectsResponseSchema>;
/** What an allowed-domain refusal says. It names no value: a refusal reaches logs and other people's screens. */
export declare const ALLOWED_DOMAIN_MESSAGE = "must be a domain name such as artifacts.acme.dev or *.acme.dev";
/**
 * Whether a lower-cased entry is a hostname, or `*.` and a hostname, that is not a public suffix and does not sit over one. It is the one check
 * between a domain and the DNS firewall: upper case, a trailing dot, `*`, a bare TLD and anything not ASCII (punycode is) all fail it.
 */
export declare function isAllowedDomain(value: string): boolean;
/**
 * A domain as a stored revision holds it: lower-cased and shaped like a hostname, with an optional leading `*.`. The Public Suffix List is
 * not consulted: it is checked when a domain is written (`AllowedDomainSchema`), so a later refresh of the list cannot make a stored
 * project unreadable.
 */
export declare const StoredAllowedDomainSchema: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
/** The index of the first entry a write refuses (the list check `AllowedDomainSchema` makes), or undefined when every entry passes. */
export declare function firstRefusedDomainIndex(domains: ReadonlyArray<string>): number | undefined;
/**
 * A domain a project's machines may reach, as written: a hostname, lower-cased, of up to 253 characters, with an optional leading `*.`
 * (subdomains only, as the DNS firewall reads it). Refused: `*` alone, IP address literals, single-label names, a public suffix, and a
 * wildcard over a public suffix or over names that are all public suffixes. The Public Suffix List decides the last three
 * (`amazonaws.com` is not one, `s3.amazonaws.com` is, and `*.sch.uk` covers only suffixes).
 */
export declare const AllowedDomainSchema: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
/**
 * `PUT /v1/app/projects/{name}/settings`: only the fields given change. Commands and domains replace their whole list. `devcontainer: null`
 * removes the devcontainer. `expectedRevision` is the revision the person was looking at; a newer one refuses the change.
 */
export declare const ProjectSettingsBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    description: z.ZodOptional<z.ZodString>;
    setupCommands: z.ZodOptional<z.ZodArray<z.ZodString>>;
    testCommands: z.ZodOptional<z.ZodArray<z.ZodString>>;
    devcontainer: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        repository: z.ZodString;
        configPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    allowedDomains: z.ZodOptional<z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>>;
    addRepositories: z.ZodOptional<z.ZodArray<z.ZodString>>;
    removeRepositories: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type ProjectSettingsBody = z.infer<typeof ProjectSettingsBodySchema>;
/** `held` (TE-4): present when an API key asked to change commands or the dev container: they are not in the settings yet, and are written only if their check passes. */
export declare const ProjectSettingsResponseSchema: z.ZodObject<{
    project: z.ZodObject<{
        name: z.ZodString;
        description: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            active: "active";
            archived: "archived";
        }>;
        latestRevision: z.ZodNumber;
        repositories: z.ZodArray<z.ZodObject<{
            name: z.ZodOptional<z.ZodString>;
            fullName: z.ZodString;
            defaultBranch: z.ZodString;
        }, z.core.$strip>>;
        myRole: z.ZodEnum<{
            maintainer: "maintainer";
            contributor: "contributor";
            viewer: "viewer";
        }>;
        setup: z.ZodObject<{
            status: z.ZodEnum<{
                failed: "failed";
                unchecked: "unchecked";
                outdated: "outdated";
                checking: "checking";
                ready: "ready";
            }>;
            checkedRevision: z.ZodOptional<z.ZodNumber>;
            checkedAt: z.ZodOptional<z.ZodString>;
            failedStep: z.ZodOptional<z.ZodString>;
            errorRef: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    workflow_block: "workflow_block";
                    operation_failed: "operation_failed";
                    setup_check: "setup_check";
                    connector_health: "connector_health";
                    model_access: "model_access";
                    intake_failure: "intake_failure";
                }>;
                code: z.ZodString;
                subject: z.ZodUnion<readonly [z.ZodObject<{
                    taskId: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
                }, z.core.$strict>, z.ZodObject<{
                    project: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    connectorId: z.ZodString;
                }, z.core.$strict>]>;
                operationId: z.ZodOptional<z.ZodString>;
                at: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strip>;
        savedWorkingBranches: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            fullName: z.ZodString;
            branch: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strip>>>;
        settings: z.ZodObject<{
            setupCommands: z.ZodArray<z.ZodString>;
            testCommands: z.ZodArray<z.ZodString>;
            devcontainer: z.ZodNullable<z.ZodObject<{
                repository: z.ZodString;
                configPath: z.ZodString;
            }, z.core.$strip>>;
            allowedDomains: z.ZodArray<z.ZodObject<{
                domain: z.ZodString;
                status: z.ZodEnum<{
                    approved: "approved";
                    pending: "pending";
                    rejected: "rejected";
                }>;
                reason: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>>;
        }, z.core.$strip>;
        createdAt: z.ZodString;
        createdBy: z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strip>;
        settingsProof: z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                proven: "proven";
                checking: "checking";
                unproven: "unproven";
            }>;
            provenAt: z.ZodOptional<z.ZodString>;
            reason: z.ZodOptional<z.ZodString>;
            lastProvenAt: z.ZodOptional<z.ZodString>;
            canUndo: z.ZodBoolean;
            notice: z.ZodOptional<z.ZodObject<{
                message: z.ZodString;
                at: z.ZodString;
                savedBy: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            held: z.ZodOptional<z.ZodObject<{
                status: z.ZodEnum<{
                    refused: "refused";
                    failed: "failed";
                    stale: "stale";
                    checking: "checking";
                    not_started: "not_started";
                }>;
                fields: z.ZodArray<z.ZodEnum<{
                    devcontainer: "devcontainer";
                    setupCommands: "setupCommands";
                    testCommands: "testCommands";
                }>>;
                heldAt: z.ZodString;
                reason: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strip>;
    warnings: z.ZodArray<z.ZodString>;
    held: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            refused: "refused";
            failed: "failed";
            stale: "stale";
            checking: "checking";
            not_started: "not_started";
        }>;
        fields: z.ZodArray<z.ZodEnum<{
            devcontainer: "devcontainer";
            setupCommands: "setupCommands";
            testCommands: "testCommands";
        }>>;
        heldAt: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strip>;
export type ProjectSettingsResponse = z.infer<typeof ProjectSettingsResponseSchema>;
