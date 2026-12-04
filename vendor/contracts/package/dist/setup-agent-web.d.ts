import { z } from "zod";
export declare const SETUP_AGENT_VIEW_STATUSES: readonly ["none", "running", "ready", "failed"];
export declare const SetupAgentViewSchema: z.ZodObject<{
    status: z.ZodEnum<{
        none: "none";
        failed: "failed";
        running: "running";
        ready: "ready";
    }>;
    basedOnRevision: z.ZodNumber;
    limits: z.ZodObject<{
        commands: z.ZodNumber;
        sameStepTries: z.ZodNumber;
        wallClockMin: z.ZodNumber;
        budgetCents: z.ZodNumber;
        hostAsks: z.ZodNumber;
    }, z.core.$strict>;
    taskId: z.ZodOptional<z.ZodString>;
    startedAt: z.ZodOptional<z.ZodString>;
    sessionId: z.ZodOptional<z.ZodString>;
    stop: z.ZodOptional<z.ZodEnum<{
        infrastructure: "infrastructure";
        attempts_used: "attempts_used";
        time_used: "time_used";
        budget_used: "budget_used";
        hosts_waiting: "hosts_waiting";
        proposed: "proposed";
        stopped_by_person: "stopped_by_person";
        needs_code_change: "needs_code_change";
        changed_repository_files: "changed_repository_files";
    }>>;
    summary: z.ZodOptional<z.ZodObject<{
        stop: z.ZodEnum<{
            infrastructure: "infrastructure";
            attempts_used: "attempts_used";
            time_used: "time_used";
            budget_used: "budget_used";
            hosts_waiting: "hosts_waiting";
            proposed: "proposed";
            stopped_by_person: "stopped_by_person";
            needs_code_change: "needs_code_change";
            changed_repository_files: "changed_repository_files";
        }>;
        commandsRun: z.ZodNumber;
        spendCents: z.ZodNumber;
        elapsedMs: z.ZodNumber;
        hostAsks: z.ZodNumber;
        partial: z.ZodBoolean;
        pause: z.ZodOptional<z.ZodEnum<{
            no_budget: "no_budget";
            monthly_limit: "monthly_limit";
            cost_too_high: "cost_too_high";
        }>>;
        cannot: z.ZodOptional<z.ZodEnum<{
            company_off: "company_off";
            company_limit_not_set: "company_limit_not_set";
            rovara_ai_not_confirmed: "rovara_ai_not_confirmed";
        }>>;
        limit: z.ZodOptional<z.ZodEnum<{
            other: "other";
            member: "member";
            project: "project";
            org: "org";
            upkeep: "upkeep";
            task: "task";
            company_day: "company_day";
            project_task: "project_task";
        }>>;
    }, z.core.$strict>>;
    proposal: z.ZodOptional<z.ZodObject<{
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
    }, z.core.$strict>>;
    failure: z.ZodOptional<z.ZodString>;
    verification: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodEnum<{
        unchecked: "unchecked";
        verified: "verified";
        unverified: "unverified";
    }>>>;
    unmatched: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    verified: z.ZodOptional<z.ZodBoolean>;
    companySetupOff: z.ZodOptional<z.ZodLiteral<true>>;
    companyLocksUnreadable: z.ZodOptional<z.ZodLiteral<true>>;
    stoppedBy: z.ZodOptional<z.ZodObject<{
        name: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
    standInWriter: z.ZodOptional<z.ZodObject<{
        ceilingCents: z.ZodOptional<z.ZodNumber>;
        connected: z.ZodBoolean;
        words: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$loose>;
export type SetupAgentView = z.infer<typeof SetupAgentViewSchema>;
export declare const SetupAgentRequestBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export declare const SetupAgentCommandRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    command: z.ZodString;
}, z.core.$strict>;
export declare const SetupAgentCommandReplySchema: z.ZodObject<{
    seq: z.ZodNumber;
    state: z.ZodEnum<{
        done: "done";
        queued: "queued";
        taken: "taken";
    }>;
}, z.core.$loose>;
export declare const SetupHostAskViewSchema: z.ZodObject<{
    host: z.ZodString;
    status: z.ZodEnum<{
        refused: "refused";
        approved: "approved";
        open: "open";
    }>;
    journalN: z.ZodOptional<z.ZodNumber>;
    from: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$loose>;
export type SetupHostAskView = z.infer<typeof SetupHostAskViewSchema>;
export declare const SetupJournalReplySchema: z.ZodObject<{
    status: z.ZodEnum<{
        none: "none";
        failed: "failed";
        running: "running";
        ready: "ready";
    }>;
    entries: z.ZodArray<z.ZodObject<{
        n: z.ZodNumber;
        source: z.ZodEnum<{
            agent: "agent";
            person: "person";
        }>;
        command: z.ZodString;
        exitCode: z.ZodNullable<z.ZodNumber>;
        durationMs: z.ZodNumber;
        timedOut: z.ZodBoolean;
        flagged: z.ZodBoolean;
        blockedHosts: z.ZodArray<z.ZodString>;
        afterPersonCommandN: z.ZodOptional<z.ZodNumber>;
        tail: z.ZodString;
        startedAt: z.ZodString;
        repo: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    hostAsks: z.ZodArray<z.ZodObject<{
        host: z.ZodString;
        status: z.ZodEnum<{
            refused: "refused";
            approved: "approved";
            open: "open";
        }>;
        journalN: z.ZodOptional<z.ZodNumber>;
        from: z.ZodOptional<z.ZodObject<{
            path: z.ZodString;
            line: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type SetupJournalReply = z.infer<typeof SetupJournalReplySchema>;
export declare const SetupConfirmRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    itemIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    useAnyway: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export declare const SETUP_CONFIRM_LEFT_OUT: readonly ["unverified", "refused_command", "not_a_command_item", "too_many", "invalid_command"];
export declare const SetupConfirmReplySchema: z.ZodObject<{
    digest: z.ZodString;
    used: z.ZodArray<z.ZodString>;
    unchecked: z.ZodArray<z.ZodString>;
    left: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        reason: z.ZodEnum<{
            too_many: "too_many";
            unverified: "unverified";
            refused_command: "refused_command";
            not_a_command_item: "not_a_command_item";
            invalid_command: "invalid_command";
        }>;
    }, z.core.$strict>>;
    proved: z.ZodBoolean;
    next: z.ZodLiteral<"check">;
}, z.core.$loose>;
export type SetupConfirmReply = z.infer<typeof SetupConfirmReplySchema>;
