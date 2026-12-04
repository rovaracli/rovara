import { z } from "zod";
import { type Proposed, type ProposalRisk } from "./provenance.js";
export declare const SETUP_PROPOSAL_VERSION = 2;
/** Every kind of thing a proposal item can be. The id of an item starts with its kind (`setup-api`, `repository-web`), assigned by the reader, never by the model. */
export declare const SETUP_ITEM_KINDS: readonly ["repository", "setup", "tests", "check", "test_environment", "devcontainer", "knowledge", "spec_target", "source", "intake", "allowed_domain", "secret", "browser_evidence", "prompt_location"];
export type SetupItemKind = (typeof SETUP_ITEM_KINDS)[number];
export declare const SETUP_COMMANDS_MAX = 16;
export declare const SETUP_COMMAND_MAX_CHARS = 500;
/** A proposed devcontainer file is sent to a pull request intent (8 KiB with its instructions), so it is cut well below that. */
export declare const SETUP_DEVCONTAINER_MAX_BYTES = 6000;
export declare const SETUP_SECRETS_MAX = 20;
export declare const SETUP_ITEM_LIMITS: {
    readonly repositories: 31;
    readonly setup: 32;
    readonly tests: 32;
    readonly checks: 20;
    readonly testEnvironment: 10;
    readonly knowledge: 40;
    readonly sources: 16;
    readonly intake: 8;
    readonly allowedDomains: 50;
    readonly secrets: 20;
    readonly flagged: 40;
    readonly found: 20;
    readonly promptLocations: 40;
};
/** The only places a dev container's configuration lives. */
export declare const DEVCONTAINER_PATH_PATTERN: RegExp;
/** Lane F: the least time (seconds) a setup or test command may be given when a model chooses the limit. Real test suites take minutes; 185 s and 125 s timeouts were a model's own guess. */
export declare const SETUP_COMMAND_MIN_TIMEOUT_SECONDS = 600;
/** The most time (seconds) one setup or test command may be given. */
export declare const SETUP_COMMAND_MAX_TIMEOUT_SECONDS = 3600;
/** A recorded time limit as a whole number of seconds between the least and the most; `undefined` for anything that is not a finite number. */
export declare function clampSetupCommandTimeout(value: unknown): number | undefined;
export declare const SetupRepositoryValueSchema: z.ZodObject<{
    name: z.ZodString;
    url: z.ZodString;
    defaultBranch: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * One setup or test item. `timeoutSeconds` (lane F, optional so every proposal stored before it reads as before): how long each command of the item may run, recorded by the setup agent from what it saw and
 * editable by an admin; later runs use it. Absent: today's limits (900 s for setup, 1,800 s for tests).
 */
export declare const SetupCommandsValueSchema: z.ZodObject<{
    repo: z.ZodString;
    commands: z.ZodArray<z.ZodString>;
    timeoutSeconds: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const SetupCheckValueSchema: z.ZodObject<{
    name: z.ZodString;
    repo: z.ZodString;
    command: z.ZodString;
}, z.core.$strict>;
export declare const SetupTestEnvironmentValueSchema: z.ZodObject<{
    hint: z.ZodString;
}, z.core.$strict>;
export declare const SetupDevcontainerValueSchema: z.ZodObject<{
    repository: z.ZodString;
    configPath: z.ZodString;
    exists: z.ZodBoolean;
    proposedContent: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const SETUP_KNOWLEDGE_KINDS: readonly ["rule", "skill", "spec", "runbook", "keyDoc"];
export declare const SETUP_KNOWLEDGE_ACTIVATIONS: readonly ["always", "file_match", "manual", "auto"];
export declare const SetupKnowledgeValueSchema: z.ZodObject<{
    path: z.ZodString;
    kind: z.ZodEnum<{
        rule: "rule";
        spec: "spec";
        skill: "skill";
        runbook: "runbook";
        keyDoc: "keyDoc";
    }>;
    activation: z.ZodOptional<z.ZodEnum<{
        auto: "auto";
        always: "always";
        file_match: "file_match";
        manual: "manual";
    }>>;
}, z.core.$strict>;
export declare const SETUP_SPEC_FORMATS: readonly ["kiro", "spec_kit", "other"];
export declare const SetupSpecTargetValueSchema: z.ZodObject<{
    format: z.ZodEnum<{
        other: "other";
        kiro: "kiro";
        spec_kit: "spec_kit";
    }>;
    path: z.ZodString;
}, z.core.$strict>;
export declare const SETUP_SOURCE_FOUND_IN: readonly ["mcp_config", "readme", "connection"];
/** A source is a NAME. Never an address, a command or a secret: a repository's MCP config is reported as found, not connected. */
export declare const SetupSourceValueSchema: z.ZodObject<{
    name: z.ZodString;
    foundIn: z.ZodEnum<{
        connection: "connection";
        readme: "readme";
        mcp_config: "mcp_config";
    }>;
    matchesConnection: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const SETUP_INTAKE_CHANNELS: readonly ["slack", "linear", "jira", "github_issue", "tracker", "other"];
/**
 * One place work is asked for, as the setup agent proposes it. `system` names a team's own tracker (a `tracker` channel); `connection` names an org connection (a name, never an address or a secret);
 * `label` is the label that asks for work (a routing hint only: whether work starts depends on who put it on, never on the label). The approval card is what turns this into an intake source.
 */
export declare const SetupIntakeValueSchema: z.ZodObject<{
    channel: z.ZodEnum<{
        slack: "slack";
        other: "other";
        jira: "jira";
        linear: "linear";
        tracker: "tracker";
        github_issue: "github_issue";
    }>;
    hint: z.ZodString;
    system: z.ZodOptional<z.ZodString>;
    connection: z.ZodOptional<z.ZodString>;
    label: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** TE-H1 slice 3: how the app starts, on which port, and which pages which repository files make (a recipe's own fields, nothing secret). Shown with where it came from; saved only through the browser evidence page, by the owner. */
export declare const SetupBrowserEvidenceValueSchema: z.ZodObject<{
    startCommand: z.ZodString;
    port: z.ZodNumber;
    readyPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
    framework: z.ZodOptional<z.ZodEnum<{
        nextjs: "nextjs";
    }>>;
    routes: z.ZodArray<z.ZodObject<{
        path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
        files: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SetupBrowserEvidenceValue = z.infer<typeof SetupBrowserEvidenceValueSchema>;
export declare const SetupAllowedDomainValueSchema: z.ZodString;
export declare const SetupSecretValueSchema: z.ZodObject<{
    name: z.ZodString;
    why: z.ZodString;
}, z.core.$strict>;
export type SetupIntakeValue = z.infer<typeof SetupIntakeValueSchema>;
export type SetupRepositoryValue = z.infer<typeof SetupRepositoryValueSchema>;
export type SetupCommandsValue = z.infer<typeof SetupCommandsValueSchema>;
export type SetupDevcontainerValue = z.infer<typeof SetupDevcontainerValueSchema>;
export declare const SetupFlaggedCommandSchema: z.ZodObject<{
    command: z.ZodString;
    reason: z.ZodString;
    from: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            file: "file";
            manifest: "manifest";
            connector: "connector";
            person: "person";
            ci: "ci";
            readme: "readme";
            inferred: "inferred";
        }>;
        repo: z.ZodOptional<z.ZodString>;
        commit: z.ZodOptional<z.ZodString>;
        path: z.ZodOptional<z.ZodString>;
        line: z.ZodOptional<z.ZodNumber>;
        quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** Things the agent found and will not use: a repository's MCP config (reported "found, not connected") and its hooks ("found, not run"). */
export declare const SetupFoundNotUsedSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        mcp_config: "mcp_config";
        hook: "hook";
    }>;
    repo: z.ZodString;
    path: z.ZodString;
}, z.core.$strict>;
export declare const SetupProposalSchema: z.ZodObject<{
    version: z.ZodLiteral<2>;
    basedOnRevision: z.ZodNumber;
    metaRepo: z.ZodOptional<z.ZodObject<{
        name: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>;
    repositories: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            name: z.ZodString;
            url: z.ZodString;
            defaultBranch: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    setup: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            repo: z.ZodString;
            commands: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    tests: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            repo: z.ZodString;
            commands: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    checks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            name: z.ZodString;
            repo: z.ZodString;
            command: z.ZodString;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    testEnvironment: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            hint: z.ZodString;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    devcontainer: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            repository: z.ZodString;
            configPath: z.ZodString;
            exists: z.ZodBoolean;
            proposedContent: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    knowledge: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            path: z.ZodString;
            kind: z.ZodEnum<{
                rule: "rule";
                spec: "spec";
                skill: "skill";
                runbook: "runbook";
                keyDoc: "keyDoc";
            }>;
            activation: z.ZodOptional<z.ZodEnum<{
                auto: "auto";
                always: "always";
                file_match: "file_match";
                manual: "manual";
            }>>;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    specTarget: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            format: z.ZodEnum<{
                other: "other";
                kiro: "kiro";
                spec_kit: "spec_kit";
            }>;
            path: z.ZodString;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    sources: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            name: z.ZodString;
            foundIn: z.ZodEnum<{
                connection: "connection";
                readme: "readme";
                mcp_config: "mcp_config";
            }>;
            matchesConnection: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    intake: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            channel: z.ZodEnum<{
                slack: "slack";
                other: "other";
                jira: "jira";
                linear: "linear";
                tracker: "tracker";
                github_issue: "github_issue";
            }>;
            hint: z.ZodString;
            system: z.ZodOptional<z.ZodString>;
            connection: z.ZodOptional<z.ZodString>;
            label: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    allowedDomains: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodString;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    secretsNeeded: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            name: z.ZodString;
            why: z.ZodString;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    browserEvidence: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            startCommand: z.ZodString;
            port: z.ZodNumber;
            readyPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
            framework: z.ZodOptional<z.ZodEnum<{
                nextjs: "nextjs";
            }>>;
            routes: z.ZodArray<z.ZodObject<{
                path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                files: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>;
    promptLocations: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        value: z.ZodObject<{
            repo: z.ZodString;
            path: z.ZodString;
            kind: z.ZodEnum<{
                function: "function";
                file: "file";
                variable: "variable";
                decorator: "decorator";
                yaml_key: "yaml_key";
            }>;
            symbol: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
        confidence: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        risk: z.ZodEnum<{
            flagged: "flagged";
            safe: "safe";
            needs_admin: "needs_admin";
            needs_second_person: "needs_second_person";
        }>;
    }, z.core.$strict>>>;
    flaggedCommands: z.ZodArray<z.ZodObject<{
        command: z.ZodString;
        reason: z.ZodString;
        from: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                file: "file";
                manifest: "manifest";
                connector: "connector";
                person: "person";
                ci: "ci";
                readme: "readme";
                inferred: "inferred";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
            note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    foundNotUsed: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            mcp_config: "mcp_config";
            hook: "hook";
        }>;
        repo: z.ZodString;
        path: z.ZodString;
    }, z.core.$strict>>;
    notes: z.ZodString;
}, z.core.$strict>;
export type SetupProposal = z.infer<typeof SetupProposalSchema>;
/** One proposed item, whatever its kind: what the proposal page and the apply route walk. */
export interface SetupItem {
    id: string;
    kind: SetupItemKind;
    proposed: Proposed<unknown>;
}
/** Every item of a proposal, in the order the page shows them. */
export declare function setupItemsOf(proposal: Pick<SetupProposal, "repositories" | "setup" | "tests" | "checks" | "testEnvironment" | "devcontainer" | "knowledge" | "specTarget" | "sources" | "intake" | "allowedDomains" | "secretsNeeded"> & Partial<Pick<SetupProposal, "browserEvidence" | "promptLocations">>): SetupItem[];
/**
 * What applying an item does:
 *   - `settings`: the broker saves it through the project settings (a maintainer's save, with the same checks), unless a person's own value is there;
 *   - `approval`: it gets its OWN approval card (a person decides it on the confirmation page after signing in again); nothing changes until then;
 *   - `website_proposal`: allowed websites are widened only through the browser proposal flow, so the item hands off to it;
 *   - `info`: shown with where it came from; nothing in the project settings holds it yet.
 */
export declare const SETUP_ITEM_HANDLINGS: readonly ["settings", "approval", "website_proposal", "info"];
export type SetupItemHandling = (typeof SETUP_ITEM_HANDLINGS)[number];
/** How an item is handled. Decided here, from the kind and the value: the model's own opinion of an item's risk is never read. */
export declare function setupItemHandling(kind: SetupItemKind, value: unknown): SetupItemHandling;
/** The risk class an item carries on the proposal page (provenance.ts `ProposalRisk`): safe for what a maintainer's save applies and what is only shown, needs_admin for the rest. */
export declare function setupItemRisk(kind: SetupItemKind, value: unknown): ProposalRisk;
/** Whether an item's citations were re-read by the broker. `unchecked`: nothing to re-read (an inferred item) or GitHub could not be asked; `unverified`: it was read and does not match. */
export declare const SETUP_VERIFICATION_STATES: readonly ["verified", "unverified", "unchecked"];
export type SetupVerification = (typeof SETUP_VERIFICATION_STATES)[number];
/** What the page shows beside an item: how it is handled, whether its citations hold and, for a setting, what the project has now ("You typed X. Rovara suggests Y."). */
export declare const SetupReviewEntrySchema: z.ZodObject<{
    id: z.ZodString;
    handling: z.ZodEnum<{
        approval: "approval";
        settings: "settings";
        info: "info";
        website_proposal: "website_proposal";
    }>;
    verification: z.ZodEnum<{
        unchecked: "unchecked";
        verified: "verified";
        unverified: "unverified";
    }>;
    current: z.ZodOptional<z.ZodObject<{
        state: z.ZodEnum<{
            empty: "empty";
            same: "same";
            differs: "differs";
            managed_by_file: "managed_by_file";
        }>;
        yours: z.ZodOptional<z.ZodArray<z.ZodString>>;
        setBy: z.ZodOptional<z.ZodEnum<{
            agent: "agent";
            person: "person";
        }>>;
    }, z.core.$strict>>;
    unavailable: z.ZodOptional<z.ZodString>;
    approval: z.ZodOptional<z.ZodObject<{
        approvalId: z.ZodString;
        state: z.ZodEnum<{
            expired: "expired";
            approved: "approved";
            declined: "declined";
            pending: "pending";
        }>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SetupReviewEntry = z.infer<typeof SetupReviewEntrySchema>;
export declare const SETUP_APPLY_ITEMS_MAX = 64;
/**
 * `POST …/setup-draft/apply`: the items the person ticked, each by id. Nothing is applied that is not named. `useSuggestion` is the per-item "Use Rovara's" tick: without it
 * an item never replaces a value the project already has.
 */
export declare const SetupApplyBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        useSuggestion: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    checkAgain: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type SetupApplyBody = z.infer<typeof SetupApplyBodySchema>;
/** `checking`: the commands are being run on a fresh machine and nothing is saved yet; `check_failed`: they did not pass, so nothing was saved. */
/** `proposed` (owner decision 11, one apply path): setup and test commands went to the test environment as its proposal, to be checked, proved and approved there; nothing was saved. */
export declare const SETUP_APPLY_OUTCOMES: readonly ["applied", "already_set", "kept_yours", "approval_needed", "website_proposal", "not_available", "managed_by_file", "unknown_item", "failed", "checking", "check_failed", "proposed"];
export type SetupApplyOutcome = (typeof SETUP_APPLY_OUTCOMES)[number];
export declare const SetupApplyResultItemSchema: z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodEnum<{
        check: "check";
        repository: "repository";
        setup: "setup";
        source: "source";
        secret: "secret";
        tests: "tests";
        devcontainer: "devcontainer";
        intake: "intake";
        knowledge: "knowledge";
        browser_evidence: "browser_evidence";
        test_environment: "test_environment";
        spec_target: "spec_target";
        allowed_domain: "allowed_domain";
        prompt_location: "prompt_location";
    }>;
    outcome: z.ZodEnum<{
        failed: "failed";
        proposed: "proposed";
        not_available: "not_available";
        applied: "applied";
        checking: "checking";
        website_proposal: "website_proposal";
        managed_by_file: "managed_by_file";
        already_set: "already_set";
        kept_yours: "kept_yours";
        approval_needed: "approval_needed";
        unknown_item: "unknown_item";
        check_failed: "check_failed";
    }>;
    message: z.ZodOptional<z.ZodString>;
    reason: z.ZodOptional<z.ZodString>;
    approval: z.ZodOptional<z.ZodObject<{
        approvalId: z.ZodString;
        confirmUrl: z.ZodString;
    }, z.core.$strict>>;
    proposalDigest: z.ZodOptional<z.ZodString>;
    domains: z.ZodOptional<z.ZodArray<z.ZodString>>;
    pullRequest: z.ZodOptional<z.ZodObject<{
        taskId: z.ZodString;
        sessionId: z.ZodOptional<z.ZodString>;
        sessionUrl: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SetupApplyResultItem = z.infer<typeof SetupApplyResultItemSchema>;
/** What `POST …/setup-draft/apply` answers: the project as the app shows it, and what happened to each named item. */
export declare const SetupApplyResponseSchema: z.ZodObject<{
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
    setupCheck: z.ZodEnum<{
        started: "started";
        not_started: "not_started";
        not_needed: "not_needed";
    }>;
    setupCheckMessage: z.ZodOptional<z.ZodString>;
    results: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodEnum<{
            check: "check";
            repository: "repository";
            setup: "setup";
            source: "source";
            secret: "secret";
            tests: "tests";
            devcontainer: "devcontainer";
            intake: "intake";
            knowledge: "knowledge";
            browser_evidence: "browser_evidence";
            test_environment: "test_environment";
            spec_target: "spec_target";
            allowed_domain: "allowed_domain";
            prompt_location: "prompt_location";
        }>;
        outcome: z.ZodEnum<{
            failed: "failed";
            proposed: "proposed";
            not_available: "not_available";
            applied: "applied";
            checking: "checking";
            website_proposal: "website_proposal";
            managed_by_file: "managed_by_file";
            already_set: "already_set";
            kept_yours: "kept_yours";
            approval_needed: "approval_needed";
            unknown_item: "unknown_item";
            check_failed: "check_failed";
        }>;
        message: z.ZodOptional<z.ZodString>;
        reason: z.ZodOptional<z.ZodString>;
        approval: z.ZodOptional<z.ZodObject<{
            approvalId: z.ZodString;
            confirmUrl: z.ZodString;
        }, z.core.$strict>>;
        proposalDigest: z.ZodOptional<z.ZodString>;
        domains: z.ZodOptional<z.ZodArray<z.ZodString>>;
        pullRequest: z.ZodOptional<z.ZodObject<{
            taskId: z.ZodString;
            sessionId: z.ZodOptional<z.ZodString>;
            sessionUrl: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SetupApplyResponse = z.infer<typeof SetupApplyResponseSchema>;
