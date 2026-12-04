import { z } from "zod";
import { AgentXError } from "./errors.js";
import { ProjectCommandSchema } from "./project.js";
import { type GitHubMcpPolicy } from "./github-mcp.js";
import { type SettingOrigin } from "./provenance.js";
export declare const OCI_DIGEST_PATTERN: RegExp;
export { GitBranchNameSchema } from "./git-branch.js";
/** A name AgentX, the worker or the system relies on (PATH, AWS_*, GIT_*, ...): no command env and no project secret may use it. */
export declare function reservedEnvName(name: string): boolean;
/**
 * What registration refuses in a command's `env` (#54): names AgentX, the worker or the system rely
 * on, and names or values that look like credentials. Only `ProjectDefinitionSchema` applies it, so
 * a later, stricter rule never stops a stored revision from being read. Messages name a variable,
 * never its value.
 */
export declare function projectCommandEnvProblems(env: Readonly<Record<string, string>>): Array<{
    name: string;
    message: string;
}>;
export declare const CodeBuildGateDefinitionSchema: z.ZodObject<{
    name: z.ZodString;
    projectName: z.ZodString;
    timeoutMinutes: z.ZodNumber;
}, z.core.$strict>;
/** The check-runner provider whose checks a worker of this release runs: the provider name of the CodeBuild runner (`CODEBUILD_RUNNER_KIND`). */
export declare const CODEBUILD_CHECK_PROVIDER = "codebuild";
/** The providers whose external checks something in this release runs. A project that names another is refused when it is saved and when a task starts, never after a machine has started. */
export declare const RUNNABLE_EXTERNAL_CHECK_PROVIDERS: readonly string[];
export declare const UNRUNNABLE_EXTERNAL_CHECK_MESSAGE = "This project has an external check that nothing in this release runs, so a task cannot start. Remove that check, or use a build system this release runs.";
/**
 * Item C5: a gate that runs outside the worker, in a build system, as the project record states it: which provider runs it, the name it is reported under and the provider's own handle for what to run (`reference`: for
 * CodeBuild its project name; opaque to everything but the provider's adapter). `codeBuildGates` is the same thing in CodeBuild's words and stays readable as an alias: the two lists are one list, with one set of names.
 */
export declare const ExternalCheckSchema: z.ZodObject<{
    provider: z.ZodString;
    name: z.ZodString;
    reference: z.ZodString;
    timeoutMinutes: z.ZodNumber;
}, z.core.$strict>;
export type ExternalCheck = z.infer<typeof ExternalCheckSchema>;
/** CodeBuild's gate as the generic external check it is. */
export declare function externalCheckOfGate(gate: CodeBuildGateDefinition): ExternalCheck;
/**
 * An external check as the CodeBuild gate the worker's job line carries. Throws (CONFIG_INVALID) for another provider's check: nothing in this release runs it, and a gate that is not run must never be skipped silently.
 * This is the last line of defence. A project like that is already refused when it is saved (`ProjectDefinitionSchema`) and when a task starts (`unrunnableExternalCheck`), and the dispatcher turns this throw into a failed operation.
 */
export declare function gateOfExternalCheck(check: ExternalCheck): CodeBuildGateDefinition;
/**
 * Plug-in foundations, task P7: where a repository lives, by plug-in kind. A GitHub host carries the installation and the immutable repository id that
 * `installationId` / `githubRepositoryId` carried at the top of the record (both stay readable for one release: see `repositoryHostOf`). Any other kind
 * is a plug-in registered by its adapter; it carries one opaque reference of its own. Control-plane only, like the pins: a worker never reads it.
 */
export declare const RepositoryHostSchema: z.ZodUnion<readonly [z.ZodObject<{
    kind: z.ZodLiteral<"github">;
    installationId: z.ZodOptional<z.ZodNumber>;
    repositoryId: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodString;
    provider: z.ZodOptional<z.ZodString>;
    ref: z.ZodOptional<z.ZodString>;
    installationId: z.ZodOptional<z.ZodNumber>;
    repositoryId: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>]>;
export type RepositoryHost = z.infer<typeof RepositoryHostSchema>;
export declare const RepositoryDefinitionSchema: z.ZodObject<{
    name: z.ZodString;
    url: z.ZodString;
    path: z.ZodString;
    defaultBranch: z.ZodString;
    credentialRef: z.ZodString;
    codeBuildGates: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        projectName: z.ZodString;
        timeoutMinutes: z.ZodNumber;
    }, z.core.$strict>>>;
    externalChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        name: z.ZodString;
        reference: z.ZodString;
        timeoutMinutes: z.ZodNumber;
    }, z.core.$strict>>>;
    installationId: z.ZodOptional<z.ZodNumber>;
    githubRepositoryId: z.ZodOptional<z.ZodNumber>;
    role: z.ZodOptional<z.ZodEnum<{
        code: "code";
        meta: "meta";
    }>>;
    alsoCode: z.ZodOptional<z.ZodBoolean>;
    host: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"github">;
        installationId: z.ZodOptional<z.ZodNumber>;
        repositoryId: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodString;
        provider: z.ZodOptional<z.ZodString>;
        ref: z.ZodOptional<z.ZodString>;
        installationId: z.ZodOptional<z.ZodNumber>;
        repositoryId: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>]>>;
}, z.core.$strict>;
/**
 * The development container a project's commands run in (#121): `setup`, `readiness` and the
 * agent's shell. `configPath` is relative to the repository and defaults to
 * `.devcontainer/devcontainer.json`. Only EC2 workers can run one; registration refuses it on
 * other deployment modes.
 */
export declare const DevcontainerDefinitionSchema: z.ZodObject<{
    repository: z.ZodString;
    configPath: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * The websites a project's machines may reach beyond the install-wide defaults (Plan 2, Task 17). The revision stores what a maintainer
 * asked for; whether each is approved is the egress item's to say (Task 18). Control-plane only: a worker never reads it, so the broker
 * leaves it out of every invocation (`workerProjectDefinition`), and a worker of an earlier release, whose definition is strict, still parses one.
 * Only the shape of a domain is checked here, so a stored revision stays readable when the Public Suffix List is refreshed; the list is
 * checked wherever a definition is written (`ProjectDefinitionSchema`).
 */
export declare const ProjectNetworkSchema: z.ZodObject<{
    allowedDomains: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strict>;
export type ProjectNetwork = z.infer<typeof ProjectNetworkSchema>;
export declare const DEFAULT_DEVCONTAINER_CONFIG_PATH = ".devcontainer/devcontainer.json";
/**
 * Fields the project definition carried while AgentX had a local client. `schemaVersion` marked a
 * file format, `controlPlaneUrl` and `auth` told that client where to connect, and
 * `environment.image` pinned nothing: the runtime runs the image the release deployed. Definitions
 * registered before they were removed still contain them, so readers drop them and registration
 * refuses them.
 */
export declare const LEGACY_PROJECT_FIELDS: readonly ["schemaVersion", "controlPlaneUrl", "auth", "environment"];
export declare const WorkflowOptionalCheckSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    command: z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    repo: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type WorkflowOptionalCheck = z.infer<typeof WorkflowOptionalCheckSchema>;
/** Spec 025 FR-014: how a project treats tasks started from an AI tool. Part of the revision. */
export declare const DeveloperTaskPolicySchema: z.ZodObject<{
    enabled: z.ZodDefault<z.ZodBoolean>;
    share: z.ZodDefault<z.ZodEnum<{
        optional: "optional";
        required: "required";
    }>>;
    shareMode: z.ZodDefault<z.ZodObject<{
        default: z.ZodDefault<z.ZodEnum<{
            view: "view";
            continue: "continue";
        }>>;
        allowContinue: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>>;
    channelMembersMayUse: z.ZodDefault<z.ZodBoolean>;
    optionalWorkflowChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        repo: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    e2eBaselineRound: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type DeveloperTaskPolicy = z.output<typeof DeveloperTaskPolicySchema>;
export declare const DEFAULT_DEVELOPER_TASK_POLICY: DeveloperTaskPolicy;
/**
 * The policy a stored definition carries, or the defaults when it has none. A value that no longer
 * parses turns tasks and channel access off, so a damaged record never widens access.
 */
export declare function developerTaskPolicy(definition: {
    developerTasks?: unknown;
}): DeveloperTaskPolicy;
/** The settings a person, an agent or a meta repo's config file can set, by the name the project record gives them (see `ProjectOriginsSchema`). */
export declare const PROJECT_ORIGIN_FIELDS: readonly ["repositories", "setup", "readiness", "devcontainer", "network", "checks", "knowledge", "specTarget", "sources", "intake"];
export type ProjectOriginField = (typeof PROJECT_ORIGIN_FIELDS)[number];
/**
 * Meta repo lane A: who last set each setting. A field with no entry was set by a person (a project that predates origins). Control-plane only
 * (`workerProjectDefinition` leaves it out). Only fields that were set by an agent or a file are worth an entry; a person's edit removes the entry.
 */
export declare const ProjectOriginsSchema: z.ZodRecord<z.ZodEnum<{
    checks: "checks";
    setup: "setup";
    sources: "sources";
    devcontainer: "devcontainer";
    intake: "intake";
    knowledge: "knowledge";
    specTarget: "specTarget";
    readiness: "readiness";
    repositories: "repositories";
    network: "network";
}> & z.core.$partial, z.ZodEnum<{
    file: "file";
    agent: "agent";
    person: "person";
}>>;
export type ProjectOrigins = z.infer<typeof ProjectOriginsSchema>;
/**
 * DEC 254zzz495 / N3: where a setup run may say it looked for tests, as fixed words (never free text: the line is shown on the setup card and written to the log, and nothing from a repository can be added).
 * `testPlacesLooked` (broker `setup-agent/end-summary.ts`) picks them from a run's commands.
 */
export declare const SETUP_TEST_PLACES: readonly ["pytest_config", "tests_folder", "test_py_files", "conftest", "package_scripts", "js_test_files", "go_test_files", "java_src_test", "makefile", "ci_workflows", "readme"];
export type SetupTestPlace = (typeof SETUP_TEST_PLACES)[number];
/**
 * DEC 254zzz495 / N3: the project's setup was APPROVED with no test command ("Ready, no automated tests"): `at` is when the candidate that carried it was made, `looked` where the setup run looked for tests (fixed words).
 * A fact of the project's own approved revision, kept as an attribute of the revision ROW beside `definition` (like `setupApproval` and `runtimeBinding`), NOT inside the strict `definition`: an older release parses only
 * `definition` and ignores unknown row attributes, so a rollback stays safe. Written only by a setup candidate (`confirmSetupAgent` through `storeSetupCandidate`) that a person approves; no registration body can carry it
 * (it is not a definition field). It means something only while the revision's `readiness` is empty (`noAutomatedTestsOf`): a revision that gains a test command ignores it, and a candidate with test commands drops it.
 */
export declare const NoAutomatedTestsSchema: z.ZodObject<{
    at: z.ZodString;
    looked: z.ZodArray<z.ZodEnum<{
        readme: "readme";
        pytest_config: "pytest_config";
        tests_folder: "tests_folder";
        test_py_files: "test_py_files";
        conftest: "conftest";
        package_scripts: "package_scripts";
        js_test_files: "js_test_files";
        go_test_files: "go_test_files";
        java_src_test: "java_src_test";
        makefile: "makefile";
        ci_workflows: "ci_workflows";
    }>>;
}, z.core.$strict>;
export type NoAutomatedTests = z.infer<typeof NoAutomatedTestsSchema>;
/**
 * The no-automated-tests fact of a project revision, or undefined. Fail-safe: a revision that has any test (readiness) command reads as having tests whatever the stored fact says, so a person who adds a test command turns
 * the tests-before-a-PR rule back on without anyone clearing a flag. Pure.
 */
export declare function noAutomatedTestsOf(definition: {
    readiness?: readonly unknown[] | undefined;
    noAutomatedTests?: NoAutomatedTests | undefined;
}): NoAutomatedTests | undefined;
/** The no-automated-tests fact as a revision ROW holds it (`row.noAutomatedTests`), read through its schema again; undefined when the row has none or it does not read. Pure. */
export declare function noAutomatedTestsOfRow(row: unknown): NoAutomatedTests | undefined;
/**
 * M7 slice 2: the project's `afterMergeWatch` setting (decision 160 item 5: its own setting, not an automation). OFF unless `enabled` is true. `windowMinutes` (default 30) is how long the project's alarms are watched after a
 * deploy of a merge Rovara made; `environments` names the environments that count (compared without case; empty: all); `revert` says whether a revert is only reported on or also offered (a person's press still starts it).
 * Control-plane only (`workerProjectDefinition`). The watcher checks the stored value again every time it reads it (a value that does not check is off).
 */
export declare const AfterMergeWatchSettingSchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    windowMinutes: z.ZodOptional<z.ZodNumber>;
    environments: z.ZodOptional<z.ZodArray<z.ZodString>>;
    revert: z.ZodOptional<z.ZodEnum<{
        report_only: "report_only";
        offer_revert: "offer_revert";
    }>>;
}, z.core.$strict>;
export type AfterMergeWatchSetting = z.infer<typeof AfterMergeWatchSettingSchema>;
export declare const ProjectDefinitionSchema: z.ZodObject<{
    name: z.ZodString;
    revision: z.ZodNumber;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        url: z.ZodString;
        path: z.ZodString;
        defaultBranch: z.ZodString;
        credentialRef: z.ZodString;
        codeBuildGates: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            projectName: z.ZodString;
            timeoutMinutes: z.ZodNumber;
        }, z.core.$strict>>>;
        externalChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            provider: z.ZodString;
            name: z.ZodString;
            reference: z.ZodString;
            timeoutMinutes: z.ZodNumber;
        }, z.core.$strict>>>;
        installationId: z.ZodOptional<z.ZodNumber>;
        githubRepositoryId: z.ZodOptional<z.ZodNumber>;
        role: z.ZodOptional<z.ZodEnum<{
            code: "code";
            meta: "meta";
        }>>;
        alsoCode: z.ZodOptional<z.ZodBoolean>;
        host: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"github">;
            installationId: z.ZodOptional<z.ZodNumber>;
            repositoryId: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodString;
            provider: z.ZodOptional<z.ZodString>;
            ref: z.ZodOptional<z.ZodString>;
            installationId: z.ZodOptional<z.ZodNumber>;
            repositoryId: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>]>>;
    }, z.core.$strict>>;
    setup: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    readiness: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    devcontainer: z.ZodOptional<z.ZodObject<{
        repository: z.ZodString;
        configPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    network: z.ZodOptional<z.ZodObject<{
        allowedDomains: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    }, z.core.$strict>>;
    registries: z.ZodOptional<z.ZodArray<z.ZodType<{
        kind: "codeartifact";
        name: string;
        format: "npm" | "maven" | "pypi";
        domain: string;
        domainOwner: string;
        repository: string;
        region: string;
        scope?: string | undefined;
    }, unknown, z.core.$ZodTypeInternals<{
        kind: "codeartifact";
        name: string;
        format: "npm" | "maven" | "pypi";
        domain: string;
        domainOwner: string;
        repository: string;
        region: string;
        scope?: string | undefined;
    }, unknown>>>>;
    orchestratorInstructions: z.ZodString;
    models: z.ZodOptional<z.ZodObject<{
        default: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
            label: z.ZodOptional<z.ZodString>;
            lastCheck: z.ZodOptional<z.ZodObject<{
                status: z.ZodEnum<{
                    ok: "ok";
                    failed: "failed";
                    unchecked: "unchecked";
                }>;
                class: z.ZodOptional<z.ZodEnum<{
                    unknown: "unknown";
                    "limit-or-rate-limited": "limit-or-rate-limited";
                    "key-rejected": "key-rejected";
                    "model-not-found": "model-not-found";
                    unreachable: "unreachable";
                    "request-rejected": "request-rejected";
                    "provider-outage": "provider-outage";
                    "secret-unreadable": "secret-unreadable";
                    "not-in-catalog": "not-in-catalog";
                }>>;
                checkedAt: z.ZodString;
                acceptedReason: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        approved: z.ZodArray<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
            label: z.ZodOptional<z.ZodString>;
            lastCheck: z.ZodOptional<z.ZodObject<{
                status: z.ZodEnum<{
                    ok: "ok";
                    failed: "failed";
                    unchecked: "unchecked";
                }>;
                class: z.ZodOptional<z.ZodEnum<{
                    unknown: "unknown";
                    "limit-or-rate-limited": "limit-or-rate-limited";
                    "key-rejected": "key-rejected";
                    "model-not-found": "model-not-found";
                    unreachable: "unreachable";
                    "request-rejected": "request-rejected";
                    "provider-outage": "provider-outage";
                    "secret-unreadable": "secret-unreadable";
                    "not-in-catalog": "not-in-catalog";
                }>>;
                checkedAt: z.ZodString;
                acceptedReason: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    integrations: z.ZodOptional<z.ZodObject<{
        githubMcp: z.ZodOptional<z.ZodObject<{
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        connectors: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"github">;
            scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"linear">;
            credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                teamId: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"jira">;
            credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            identity: z.ZodOptional<z.ZodLiteral<"service">>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                cloudId: z.ZodGUID;
                siteUrl: z.ZodOptional<z.ZodString>;
                projectKey: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"asana">;
            credentialRef: z.ZodString;
            identity: z.ZodOptional<z.ZodLiteral<"service">>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                projectGid: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"mcp">;
            endpoint: z.ZodString;
            label: z.ZodString;
            vendor: z.ZodString;
            scopeNoun: z.ZodOptional<z.ZodString>;
            permissionsHint: z.ZodOptional<z.ZodString>;
            credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            auth: z.ZodOptional<z.ZodObject<{
                header: z.ZodOptional<z.ZodString>;
                prefix: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                values: z.ZodRecord<z.ZodString, z.ZodString>;
            }, z.core.$strict>>;
            bind: z.ZodOptional<z.ZodObject<{
                required: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
                optional: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
            }, z.core.$strict>>;
            itemArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
            attributionKeys: z.ZodOptional<z.ZodArray<z.ZodString>>;
            scoping: z.ZodDiscriminatedUnion<[z.ZodObject<{
                mode: z.ZodLiteral<"credential">;
                acknowledgeUnscopedWrites: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                mode: z.ZodLiteral<"ownership">;
                itemNoun: z.ZodString;
                itemNounPlural: z.ZodOptional<z.ZodString>;
                references: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
                lookup: z.ZodObject<{
                    tool: z.ZodString;
                    argument: z.ZodString;
                    arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>>;
                }, z.core.$strict>;
                field: z.ZodString;
                equals: z.ZodString;
                caseInsensitive: z.ZodOptional<z.ZodBoolean>;
                parent: z.ZodOptional<z.ZodObject<{
                    field: z.ZodString;
                    maxDepth: z.ZodInt;
                }, z.core.$strict>>;
                maxLookups: z.ZodOptional<z.ZodInt>;
                refuse: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    tools: z.ZodArray<z.ZodString>;
                    arguments: z.ZodArray<z.ZodString>;
                    equals: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
                    message: z.ZodString;
                }, z.core.$strict>>>;
                require: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    tools: z.ZodArray<z.ZodString>;
                    argument: z.ZodString;
                    message: z.ZodString;
                }, z.core.$strict>>>;
                targetArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>], "mode">;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"sentry">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                projectSlug: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"datadog">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                tags: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"cloudwatch">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                region: z.ZodEnum<{
                    "us-east-1": "us-east-1";
                    "us-east-2": "us-east-2";
                    "us-west-1": "us-west-1";
                    "us-west-2": "us-west-2";
                    "af-south-1": "af-south-1";
                    "ap-east-1": "ap-east-1";
                    "ap-east-2": "ap-east-2";
                    "ap-south-1": "ap-south-1";
                    "ap-south-2": "ap-south-2";
                    "ap-northeast-1": "ap-northeast-1";
                    "ap-northeast-2": "ap-northeast-2";
                    "ap-northeast-3": "ap-northeast-3";
                    "ap-southeast-1": "ap-southeast-1";
                    "ap-southeast-2": "ap-southeast-2";
                    "ap-southeast-3": "ap-southeast-3";
                    "ap-southeast-4": "ap-southeast-4";
                    "ap-southeast-5": "ap-southeast-5";
                    "ap-southeast-6": "ap-southeast-6";
                    "ap-southeast-7": "ap-southeast-7";
                    "ca-central-1": "ca-central-1";
                    "ca-west-1": "ca-west-1";
                    "eu-central-1": "eu-central-1";
                    "eu-central-2": "eu-central-2";
                    "eu-west-1": "eu-west-1";
                    "eu-west-2": "eu-west-2";
                    "eu-west-3": "eu-west-3";
                    "eu-north-1": "eu-north-1";
                    "eu-south-1": "eu-south-1";
                    "eu-south-2": "eu-south-2";
                    "il-central-1": "il-central-1";
                    "me-central-1": "me-central-1";
                    "me-south-1": "me-south-1";
                    "mx-central-1": "mx-central-1";
                    "sa-east-1": "sa-east-1";
                    "cn-north-1": "cn-north-1";
                    "cn-northwest-1": "cn-northwest-1";
                    "us-gov-east-1": "us-gov-east-1";
                    "us-gov-west-1": "us-gov-west-1";
                }>;
                logGroupPrefixes: z.ZodOptional<z.ZodArray<z.ZodString>>;
                alarmNamePrefix: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"github-actions">;
            scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"grafana">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                folderUids: z.ZodOptional<z.ZodArray<z.ZodString>>;
                datasourceUid: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"vercel">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                projectId: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"pagerduty">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                serviceIds: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>], "type">>>;
    }, z.core.$strict>>;
    actionPolicy: z.ZodOptional<z.ZodObject<{
        rules: z.ZodArray<z.ZodObject<{
            tool: z.ZodString;
            connector: z.ZodOptional<z.ZodString>;
            whenArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
            outcome: z.ZodOptional<z.ZodEnum<{
                allow: "allow";
                ask: "ask";
                deny: "deny";
            }>>;
            treatAs: z.ZodOptional<z.ZodEnum<{
                read: "read";
                create: "create";
                change: "change";
                destructive: "destructive";
            }>>;
            reason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    developerTasks: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        share: z.ZodDefault<z.ZodEnum<{
            optional: "optional";
            required: "required";
        }>>;
        shareMode: z.ZodDefault<z.ZodObject<{
            default: z.ZodDefault<z.ZodEnum<{
                view: "view";
                continue: "continue";
            }>>;
            allowContinue: z.ZodDefault<z.ZodBoolean>;
        }, z.core.$strict>>;
        channelMembersMayUse: z.ZodDefault<z.ZodBoolean>;
        optionalWorkflowChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            repo: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        e2eBaselineRound: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    e2e: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        policyRevision: z.ZodNumber;
        executionMode: z.ZodLiteral<"trusted-scenarios">;
        baselineScenarioIds: z.ZodArray<z.ZodString>;
        targets: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"web">;
            browser: z.ZodEnum<{
                chromium: "chromium";
                firefox: "firefox";
                webkit: "webkit";
            }>;
            viewport: z.ZodObject<{
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"api">;
            protocol: z.ZodLiteral<"http">;
            originRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"mobile">;
            os: z.ZodEnum<{
                android: "android";
                ios: "ios";
            }>;
            appId: z.ZodString;
            deviceProfileId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"desktop">;
            os: z.ZodEnum<{
                linux: "linux";
                macos: "macos";
                windows: "windows";
            }>;
            driver: z.ZodEnum<{
                electron: "electron";
                native: "native";
            }>;
            appId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"contract">;
            requestedTargetId: z.ZodString;
            adapterProfileId: z.ZodString;
        }, z.core.$strict>], "kind">>;
        defaultSandboxProfileId: z.ZodString;
        fallback: z.ZodLiteral<"mock-unconnected">;
        modelRouteRevision: z.ZodNullable<z.ZodString>;
        capture: z.ZodObject<{
            screenshots: z.ZodBoolean;
            traces: z.ZodBoolean;
            video: z.ZodBoolean;
            downloads: z.ZodBoolean;
            screenshotMode: z.ZodOptional<z.ZodEnum<{
                failed: "failed";
                all: "all";
            }>>;
            apiSamples: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>;
        limits: z.ZodObject<{
            runTimeoutMs: z.ZodNumber;
            startupTimeoutMs: z.ZodNumber;
            preparationTimeoutMs: z.ZodNumber;
            caseTimeoutMs: z.ZodNumber;
            maxActionsPerCase: z.ZodNumber;
            maxModelRequests: z.ZodNumber;
            maxInputTokens: z.ZodNumber;
            maxOutputTokens: z.ZodNumber;
            maxSpendUsd: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    specTarget: z.ZodOptional<z.ZodObject<{
        where: z.ZodDefault<z.ZodEnum<{
            meta_repo: "meta_repo";
            code_repo: "code_repo";
            pr_description: "pr_description";
        }>>;
        pathTemplate: z.ZodOptional<z.ZodString>;
        format: z.ZodDefault<z.ZodString>;
        templatePath: z.ZodOptional<z.ZodString>;
        when: z.ZodDefault<z.ZodEnum<{
            always: "always";
            features: "features";
            medium_and_large: "medium_and_large";
            on_request: "on_request";
        }>>;
        linkStyle: z.ZodDefault<z.ZodEnum<{
            together: "together";
            spec_first: "spec_first";
        }>>;
        checklist: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    }, z.core.$strict>>;
    generalFakes: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        services: z.ZodArray<z.ZodObject<{
            variable: z.ZodString;
            spec: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    afterMergeWatch: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        windowMinutes: z.ZodOptional<z.ZodNumber>;
        environments: z.ZodOptional<z.ZodArray<z.ZodString>>;
        revert: z.ZodOptional<z.ZodEnum<{
            report_only: "report_only";
            offer_revert: "offer_revert";
        }>>;
    }, z.core.$strict>>;
    promptLocations: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
    }, z.core.$strict>>>;
    origins: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
        checks: "checks";
        setup: "setup";
        sources: "sources";
        devcontainer: "devcontainer";
        intake: "intake";
        knowledge: "knowledge";
        specTarget: "specTarget";
        readiness: "readiness";
        repositories: "repositories";
        network: "network";
    }> & z.core.$partial, z.ZodEnum<{
        file: "file";
        agent: "agent";
        person: "person";
    }>>>;
}, z.core.$strict>;
/** Parses a definition that may predate the removal of {@link LEGACY_PROJECT_FIELDS}, and that may
 * carry a connector of a type this release does not know (see `StoredConnectorsSchema`). */
export declare const StoredProjectDefinitionSchema: z.ZodPreprocess<z.ZodObject<{
    name: z.ZodString;
    revision: z.ZodNumber;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        url: z.ZodString;
        path: z.ZodString;
        defaultBranch: z.ZodString;
        credentialRef: z.ZodString;
        codeBuildGates: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            projectName: z.ZodString;
            timeoutMinutes: z.ZodNumber;
        }, z.core.$strict>>>;
        externalChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            provider: z.ZodString;
            name: z.ZodString;
            reference: z.ZodString;
            timeoutMinutes: z.ZodNumber;
        }, z.core.$strict>>>;
        installationId: z.ZodOptional<z.ZodNumber>;
        githubRepositoryId: z.ZodOptional<z.ZodNumber>;
        role: z.ZodOptional<z.ZodEnum<{
            code: "code";
            meta: "meta";
        }>>;
        alsoCode: z.ZodOptional<z.ZodBoolean>;
        host: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"github">;
            installationId: z.ZodOptional<z.ZodNumber>;
            repositoryId: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodString;
            provider: z.ZodOptional<z.ZodString>;
            ref: z.ZodOptional<z.ZodString>;
            installationId: z.ZodOptional<z.ZodNumber>;
            repositoryId: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>]>>;
    }, z.core.$strict>>;
    setup: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    readiness: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    devcontainer: z.ZodOptional<z.ZodObject<{
        repository: z.ZodString;
        configPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    network: z.ZodOptional<z.ZodObject<{
        allowedDomains: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    }, z.core.$strict>>;
    registries: z.ZodOptional<z.ZodPreprocess<z.ZodArray<z.ZodType<{
        kind: "codeartifact";
        name: string;
        format: "npm" | "maven" | "pypi";
        domain: string;
        domainOwner: string;
        repository: string;
        region: string;
        scope?: string | undefined;
    }, unknown, z.core.$ZodTypeInternals<{
        kind: "codeartifact";
        name: string;
        format: "npm" | "maven" | "pypi";
        domain: string;
        domainOwner: string;
        repository: string;
        region: string;
        scope?: string | undefined;
    }, unknown>>>, unknown>>;
    orchestratorInstructions: z.ZodString;
    models: z.ZodOptional<z.ZodObject<{
        default: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
            label: z.ZodOptional<z.ZodString>;
            lastCheck: z.ZodOptional<z.ZodObject<{
                status: z.ZodEnum<{
                    ok: "ok";
                    failed: "failed";
                    unchecked: "unchecked";
                }>;
                class: z.ZodOptional<z.ZodEnum<{
                    unknown: "unknown";
                    "limit-or-rate-limited": "limit-or-rate-limited";
                    "key-rejected": "key-rejected";
                    "model-not-found": "model-not-found";
                    unreachable: "unreachable";
                    "request-rejected": "request-rejected";
                    "provider-outage": "provider-outage";
                    "secret-unreadable": "secret-unreadable";
                    "not-in-catalog": "not-in-catalog";
                }>>;
                checkedAt: z.ZodString;
                acceptedReason: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        approved: z.ZodArray<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
            label: z.ZodOptional<z.ZodString>;
            lastCheck: z.ZodOptional<z.ZodObject<{
                status: z.ZodEnum<{
                    ok: "ok";
                    failed: "failed";
                    unchecked: "unchecked";
                }>;
                class: z.ZodOptional<z.ZodEnum<{
                    unknown: "unknown";
                    "limit-or-rate-limited": "limit-or-rate-limited";
                    "key-rejected": "key-rejected";
                    "model-not-found": "model-not-found";
                    unreachable: "unreachable";
                    "request-rejected": "request-rejected";
                    "provider-outage": "provider-outage";
                    "secret-unreadable": "secret-unreadable";
                    "not-in-catalog": "not-in-catalog";
                }>>;
                checkedAt: z.ZodString;
                acceptedReason: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    integrations: z.ZodOptional<z.ZodObject<{
        githubMcp: z.ZodOptional<z.ZodObject<{
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        connectors: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodDiscriminatedUnion<[z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"github">;
            scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"linear">;
            credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                teamId: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"jira">;
            credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            identity: z.ZodOptional<z.ZodLiteral<"service">>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                cloudId: z.ZodGUID;
                siteUrl: z.ZodOptional<z.ZodString>;
                projectKey: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"asana">;
            credentialRef: z.ZodString;
            identity: z.ZodOptional<z.ZodLiteral<"service">>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                projectGid: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"mcp">;
            endpoint: z.ZodString;
            label: z.ZodString;
            vendor: z.ZodString;
            scopeNoun: z.ZodOptional<z.ZodString>;
            permissionsHint: z.ZodOptional<z.ZodString>;
            credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            auth: z.ZodOptional<z.ZodObject<{
                header: z.ZodOptional<z.ZodString>;
                prefix: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                values: z.ZodRecord<z.ZodString, z.ZodString>;
            }, z.core.$strict>>;
            bind: z.ZodOptional<z.ZodObject<{
                required: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
                optional: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
            }, z.core.$strict>>;
            itemArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
            attributionKeys: z.ZodOptional<z.ZodArray<z.ZodString>>;
            scoping: z.ZodDiscriminatedUnion<[z.ZodObject<{
                mode: z.ZodLiteral<"credential">;
                acknowledgeUnscopedWrites: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                mode: z.ZodLiteral<"ownership">;
                itemNoun: z.ZodString;
                itemNounPlural: z.ZodOptional<z.ZodString>;
                references: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
                lookup: z.ZodObject<{
                    tool: z.ZodString;
                    argument: z.ZodString;
                    arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>>;
                }, z.core.$strict>;
                field: z.ZodString;
                equals: z.ZodString;
                caseInsensitive: z.ZodOptional<z.ZodBoolean>;
                parent: z.ZodOptional<z.ZodObject<{
                    field: z.ZodString;
                    maxDepth: z.ZodInt;
                }, z.core.$strict>>;
                maxLookups: z.ZodOptional<z.ZodInt>;
                refuse: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    tools: z.ZodArray<z.ZodString>;
                    arguments: z.ZodArray<z.ZodString>;
                    equals: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
                    message: z.ZodString;
                }, z.core.$strict>>>;
                require: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    tools: z.ZodArray<z.ZodString>;
                    argument: z.ZodString;
                    message: z.ZodString;
                }, z.core.$strict>>>;
                targetArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>], "mode">;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"sentry">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                projectSlug: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"datadog">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                tags: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"cloudwatch">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                region: z.ZodEnum<{
                    "us-east-1": "us-east-1";
                    "us-east-2": "us-east-2";
                    "us-west-1": "us-west-1";
                    "us-west-2": "us-west-2";
                    "af-south-1": "af-south-1";
                    "ap-east-1": "ap-east-1";
                    "ap-east-2": "ap-east-2";
                    "ap-south-1": "ap-south-1";
                    "ap-south-2": "ap-south-2";
                    "ap-northeast-1": "ap-northeast-1";
                    "ap-northeast-2": "ap-northeast-2";
                    "ap-northeast-3": "ap-northeast-3";
                    "ap-southeast-1": "ap-southeast-1";
                    "ap-southeast-2": "ap-southeast-2";
                    "ap-southeast-3": "ap-southeast-3";
                    "ap-southeast-4": "ap-southeast-4";
                    "ap-southeast-5": "ap-southeast-5";
                    "ap-southeast-6": "ap-southeast-6";
                    "ap-southeast-7": "ap-southeast-7";
                    "ca-central-1": "ca-central-1";
                    "ca-west-1": "ca-west-1";
                    "eu-central-1": "eu-central-1";
                    "eu-central-2": "eu-central-2";
                    "eu-west-1": "eu-west-1";
                    "eu-west-2": "eu-west-2";
                    "eu-west-3": "eu-west-3";
                    "eu-north-1": "eu-north-1";
                    "eu-south-1": "eu-south-1";
                    "eu-south-2": "eu-south-2";
                    "il-central-1": "il-central-1";
                    "me-central-1": "me-central-1";
                    "me-south-1": "me-south-1";
                    "mx-central-1": "mx-central-1";
                    "sa-east-1": "sa-east-1";
                    "cn-north-1": "cn-north-1";
                    "cn-northwest-1": "cn-northwest-1";
                    "us-gov-east-1": "us-gov-east-1";
                    "us-gov-west-1": "us-gov-west-1";
                }>;
                logGroupPrefixes: z.ZodOptional<z.ZodArray<z.ZodString>>;
                alarmNamePrefix: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"github-actions">;
            scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"grafana">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                folderUids: z.ZodOptional<z.ZodArray<z.ZodString>>;
                datasourceUid: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"vercel">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                projectId: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"pagerduty">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                serviceIds: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>], "type">, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodString;
        }, z.core.$loose>]>>>;
    }, z.core.$strict>>;
    actionPolicy: z.ZodOptional<z.ZodObject<{
        rules: z.ZodArray<z.ZodObject<{
            tool: z.ZodString;
            connector: z.ZodOptional<z.ZodString>;
            whenArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
            outcome: z.ZodOptional<z.ZodEnum<{
                allow: "allow";
                ask: "ask";
                deny: "deny";
            }>>;
            treatAs: z.ZodOptional<z.ZodEnum<{
                read: "read";
                create: "create";
                change: "change";
                destructive: "destructive";
            }>>;
            reason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    developerTasks: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        share: z.ZodDefault<z.ZodEnum<{
            optional: "optional";
            required: "required";
        }>>;
        shareMode: z.ZodDefault<z.ZodObject<{
            default: z.ZodDefault<z.ZodEnum<{
                view: "view";
                continue: "continue";
            }>>;
            allowContinue: z.ZodDefault<z.ZodBoolean>;
        }, z.core.$strict>>;
        channelMembersMayUse: z.ZodDefault<z.ZodBoolean>;
        optionalWorkflowChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            repo: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        e2eBaselineRound: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    e2e: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        policyRevision: z.ZodNumber;
        executionMode: z.ZodLiteral<"trusted-scenarios">;
        baselineScenarioIds: z.ZodArray<z.ZodString>;
        targets: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"web">;
            browser: z.ZodEnum<{
                chromium: "chromium";
                firefox: "firefox";
                webkit: "webkit";
            }>;
            viewport: z.ZodObject<{
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"api">;
            protocol: z.ZodLiteral<"http">;
            originRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"mobile">;
            os: z.ZodEnum<{
                android: "android";
                ios: "ios";
            }>;
            appId: z.ZodString;
            deviceProfileId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"desktop">;
            os: z.ZodEnum<{
                linux: "linux";
                macos: "macos";
                windows: "windows";
            }>;
            driver: z.ZodEnum<{
                electron: "electron";
                native: "native";
            }>;
            appId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"contract">;
            requestedTargetId: z.ZodString;
            adapterProfileId: z.ZodString;
        }, z.core.$strict>], "kind">>;
        defaultSandboxProfileId: z.ZodString;
        fallback: z.ZodLiteral<"mock-unconnected">;
        modelRouteRevision: z.ZodNullable<z.ZodString>;
        capture: z.ZodObject<{
            screenshots: z.ZodBoolean;
            traces: z.ZodBoolean;
            video: z.ZodBoolean;
            downloads: z.ZodBoolean;
            screenshotMode: z.ZodOptional<z.ZodEnum<{
                failed: "failed";
                all: "all";
            }>>;
            apiSamples: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>;
        limits: z.ZodObject<{
            runTimeoutMs: z.ZodNumber;
            startupTimeoutMs: z.ZodNumber;
            preparationTimeoutMs: z.ZodNumber;
            caseTimeoutMs: z.ZodNumber;
            maxActionsPerCase: z.ZodNumber;
            maxModelRequests: z.ZodNumber;
            maxInputTokens: z.ZodNumber;
            maxOutputTokens: z.ZodNumber;
            maxSpendUsd: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    specTarget: z.ZodOptional<z.ZodObject<{
        where: z.ZodDefault<z.ZodEnum<{
            meta_repo: "meta_repo";
            code_repo: "code_repo";
            pr_description: "pr_description";
        }>>;
        pathTemplate: z.ZodOptional<z.ZodString>;
        format: z.ZodDefault<z.ZodString>;
        templatePath: z.ZodOptional<z.ZodString>;
        when: z.ZodDefault<z.ZodEnum<{
            always: "always";
            features: "features";
            medium_and_large: "medium_and_large";
            on_request: "on_request";
        }>>;
        linkStyle: z.ZodDefault<z.ZodEnum<{
            together: "together";
            spec_first: "spec_first";
        }>>;
        checklist: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    }, z.core.$strict>>;
    generalFakes: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        services: z.ZodArray<z.ZodObject<{
            variable: z.ZodString;
            spec: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    afterMergeWatch: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        windowMinutes: z.ZodOptional<z.ZodNumber>;
        environments: z.ZodOptional<z.ZodArray<z.ZodString>>;
        revert: z.ZodOptional<z.ZodEnum<{
            report_only: "report_only";
            offer_revert: "offer_revert";
        }>>;
    }, z.core.$strict>>;
    promptLocations: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
    }, z.core.$strict>>>;
    origins: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
        checks: "checks";
        setup: "setup";
        sources: "sources";
        devcontainer: "devcontainer";
        intake: "intake";
        knowledge: "knowledge";
        specTarget: "specTarget";
        readiness: "readiness";
        repositories: "repositories";
        network: "network";
    }> & z.core.$partial, z.ZodEnum<{
        file: "file";
        agent: "agent";
        person: "person";
    }>>>;
}, z.core.$strict>, unknown>;
export declare const StoredProjectReadSchema: z.ZodPreprocess<z.ZodObject<{
    name: z.ZodString;
    revision: z.ZodNumber;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        url: z.ZodString;
        path: z.ZodString;
        defaultBranch: z.ZodString;
        credentialRef: z.ZodString;
        codeBuildGates: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            projectName: z.ZodString;
            timeoutMinutes: z.ZodNumber;
        }, z.core.$strict>>>;
        externalChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            provider: z.ZodString;
            name: z.ZodString;
            reference: z.ZodString;
            timeoutMinutes: z.ZodNumber;
        }, z.core.$strict>>>;
        installationId: z.ZodOptional<z.ZodNumber>;
        githubRepositoryId: z.ZodOptional<z.ZodNumber>;
        role: z.ZodOptional<z.ZodEnum<{
            code: "code";
            meta: "meta";
        }>>;
        alsoCode: z.ZodOptional<z.ZodBoolean>;
        host: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"github">;
            installationId: z.ZodOptional<z.ZodNumber>;
            repositoryId: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodString;
            provider: z.ZodOptional<z.ZodString>;
            ref: z.ZodOptional<z.ZodString>;
            installationId: z.ZodOptional<z.ZodNumber>;
            repositoryId: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>]>>;
    }, z.core.$strict>>;
    setup: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    readiness: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    devcontainer: z.ZodOptional<z.ZodObject<{
        repository: z.ZodString;
        configPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    network: z.ZodOptional<z.ZodObject<{
        allowedDomains: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    }, z.core.$strict>>;
    registries: z.ZodOptional<z.ZodPreprocess<z.ZodArray<z.ZodType<{
        kind: "codeartifact";
        name: string;
        format: "npm" | "maven" | "pypi";
        domain: string;
        domainOwner: string;
        repository: string;
        region: string;
        scope?: string | undefined;
    }, unknown, z.core.$ZodTypeInternals<{
        kind: "codeartifact";
        name: string;
        format: "npm" | "maven" | "pypi";
        domain: string;
        domainOwner: string;
        repository: string;
        region: string;
        scope?: string | undefined;
    }, unknown>>>, unknown>>;
    orchestratorInstructions: z.ZodString;
    models: z.ZodOptional<z.ZodObject<{
        default: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
            label: z.ZodOptional<z.ZodString>;
            lastCheck: z.ZodOptional<z.ZodObject<{
                status: z.ZodEnum<{
                    ok: "ok";
                    failed: "failed";
                    unchecked: "unchecked";
                }>;
                class: z.ZodOptional<z.ZodEnum<{
                    unknown: "unknown";
                    "limit-or-rate-limited": "limit-or-rate-limited";
                    "key-rejected": "key-rejected";
                    "model-not-found": "model-not-found";
                    unreachable: "unreachable";
                    "request-rejected": "request-rejected";
                    "provider-outage": "provider-outage";
                    "secret-unreadable": "secret-unreadable";
                    "not-in-catalog": "not-in-catalog";
                }>>;
                checkedAt: z.ZodString;
                acceptedReason: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        approved: z.ZodArray<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
            label: z.ZodOptional<z.ZodString>;
            lastCheck: z.ZodOptional<z.ZodObject<{
                status: z.ZodEnum<{
                    ok: "ok";
                    failed: "failed";
                    unchecked: "unchecked";
                }>;
                class: z.ZodOptional<z.ZodEnum<{
                    unknown: "unknown";
                    "limit-or-rate-limited": "limit-or-rate-limited";
                    "key-rejected": "key-rejected";
                    "model-not-found": "model-not-found";
                    unreachable: "unreachable";
                    "request-rejected": "request-rejected";
                    "provider-outage": "provider-outage";
                    "secret-unreadable": "secret-unreadable";
                    "not-in-catalog": "not-in-catalog";
                }>>;
                checkedAt: z.ZodString;
                acceptedReason: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    integrations: z.ZodOptional<z.ZodObject<{
        githubMcp: z.ZodOptional<z.ZodObject<{
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        connectors: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"github">;
            scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"linear">;
            credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                teamId: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"jira">;
            credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            identity: z.ZodOptional<z.ZodLiteral<"service">>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                cloudId: z.ZodGUID;
                siteUrl: z.ZodOptional<z.ZodString>;
                projectKey: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"asana">;
            credentialRef: z.ZodString;
            identity: z.ZodOptional<z.ZodLiteral<"service">>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                projectGid: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"mcp">;
            endpoint: z.ZodString;
            label: z.ZodString;
            vendor: z.ZodString;
            scopeNoun: z.ZodOptional<z.ZodString>;
            permissionsHint: z.ZodOptional<z.ZodString>;
            credentialRef: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            auth: z.ZodOptional<z.ZodObject<{
                header: z.ZodOptional<z.ZodString>;
                prefix: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                values: z.ZodRecord<z.ZodString, z.ZodString>;
            }, z.core.$strict>>;
            bind: z.ZodOptional<z.ZodObject<{
                required: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
                optional: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
            }, z.core.$strict>>;
            itemArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
            attributionKeys: z.ZodOptional<z.ZodArray<z.ZodString>>;
            scoping: z.ZodDiscriminatedUnion<[z.ZodObject<{
                mode: z.ZodLiteral<"credential">;
                acknowledgeUnscopedWrites: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                mode: z.ZodLiteral<"ownership">;
                itemNoun: z.ZodString;
                itemNounPlural: z.ZodOptional<z.ZodString>;
                references: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
                lookup: z.ZodObject<{
                    tool: z.ZodString;
                    argument: z.ZodString;
                    arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>>;
                }, z.core.$strict>;
                field: z.ZodString;
                equals: z.ZodString;
                caseInsensitive: z.ZodOptional<z.ZodBoolean>;
                parent: z.ZodOptional<z.ZodObject<{
                    field: z.ZodString;
                    maxDepth: z.ZodInt;
                }, z.core.$strict>>;
                maxLookups: z.ZodOptional<z.ZodInt>;
                refuse: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    tools: z.ZodArray<z.ZodString>;
                    arguments: z.ZodArray<z.ZodString>;
                    equals: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
                    message: z.ZodString;
                }, z.core.$strict>>>;
                require: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    tools: z.ZodArray<z.ZodString>;
                    argument: z.ZodString;
                    message: z.ZodString;
                }, z.core.$strict>>>;
                targetArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>], "mode">;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
            attribution: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"sentry">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                projectSlug: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"datadog">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                tags: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"cloudwatch">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                region: z.ZodEnum<{
                    "us-east-1": "us-east-1";
                    "us-east-2": "us-east-2";
                    "us-west-1": "us-west-1";
                    "us-west-2": "us-west-2";
                    "af-south-1": "af-south-1";
                    "ap-east-1": "ap-east-1";
                    "ap-east-2": "ap-east-2";
                    "ap-south-1": "ap-south-1";
                    "ap-south-2": "ap-south-2";
                    "ap-northeast-1": "ap-northeast-1";
                    "ap-northeast-2": "ap-northeast-2";
                    "ap-northeast-3": "ap-northeast-3";
                    "ap-southeast-1": "ap-southeast-1";
                    "ap-southeast-2": "ap-southeast-2";
                    "ap-southeast-3": "ap-southeast-3";
                    "ap-southeast-4": "ap-southeast-4";
                    "ap-southeast-5": "ap-southeast-5";
                    "ap-southeast-6": "ap-southeast-6";
                    "ap-southeast-7": "ap-southeast-7";
                    "ca-central-1": "ca-central-1";
                    "ca-west-1": "ca-west-1";
                    "eu-central-1": "eu-central-1";
                    "eu-central-2": "eu-central-2";
                    "eu-west-1": "eu-west-1";
                    "eu-west-2": "eu-west-2";
                    "eu-west-3": "eu-west-3";
                    "eu-north-1": "eu-north-1";
                    "eu-south-1": "eu-south-1";
                    "eu-south-2": "eu-south-2";
                    "il-central-1": "il-central-1";
                    "me-central-1": "me-central-1";
                    "me-south-1": "me-south-1";
                    "mx-central-1": "mx-central-1";
                    "sa-east-1": "sa-east-1";
                    "cn-north-1": "cn-north-1";
                    "cn-northwest-1": "cn-northwest-1";
                    "us-gov-east-1": "us-gov-east-1";
                    "us-gov-west-1": "us-gov-west-1";
                }>;
                logGroupPrefixes: z.ZodOptional<z.ZodArray<z.ZodString>>;
                alarmNamePrefix: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"github-actions">;
            scopes: z.ZodUnion<readonly [z.ZodLiteral<"all-repositories">, z.ZodArray<z.ZodString>]>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"grafana">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                folderUids: z.ZodOptional<z.ZodArray<z.ZodString>>;
                datasourceUid: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"vercel">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                projectId: z.ZodString;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
            type: z.ZodLiteral<"pagerduty">;
            credentialRef: z.ZodString;
            scopes: z.ZodArray<z.ZodObject<{
                alias: z.ZodString;
                serviceIds: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
            tools: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                access: z.ZodEnum<{
                    read: "read";
                    write: "write";
                }>;
                allowedArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
                argumentValues: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
                description: z.ZodOptional<z.ZodString>;
                examples: z.ZodOptional<z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>], "type">>>;
    }, z.core.$strict>>;
    actionPolicy: z.ZodOptional<z.ZodObject<{
        rules: z.ZodArray<z.ZodObject<{
            tool: z.ZodString;
            connector: z.ZodOptional<z.ZodString>;
            whenArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
            outcome: z.ZodOptional<z.ZodEnum<{
                allow: "allow";
                ask: "ask";
                deny: "deny";
            }>>;
            treatAs: z.ZodOptional<z.ZodEnum<{
                read: "read";
                create: "create";
                change: "change";
                destructive: "destructive";
            }>>;
            reason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    developerTasks: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        share: z.ZodDefault<z.ZodEnum<{
            optional: "optional";
            required: "required";
        }>>;
        shareMode: z.ZodDefault<z.ZodObject<{
            default: z.ZodDefault<z.ZodEnum<{
                view: "view";
                continue: "continue";
            }>>;
            allowContinue: z.ZodDefault<z.ZodBoolean>;
        }, z.core.$strict>>;
        channelMembersMayUse: z.ZodDefault<z.ZodBoolean>;
        optionalWorkflowChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            repo: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        e2eBaselineRound: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    e2e: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        policyRevision: z.ZodNumber;
        executionMode: z.ZodLiteral<"trusted-scenarios">;
        baselineScenarioIds: z.ZodArray<z.ZodString>;
        targets: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"web">;
            browser: z.ZodEnum<{
                chromium: "chromium";
                firefox: "firefox";
                webkit: "webkit";
            }>;
            viewport: z.ZodObject<{
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"api">;
            protocol: z.ZodLiteral<"http">;
            originRef: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"mobile">;
            os: z.ZodEnum<{
                android: "android";
                ios: "ios";
            }>;
            appId: z.ZodString;
            deviceProfileId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"desktop">;
            os: z.ZodEnum<{
                linux: "linux";
                macos: "macos";
                windows: "windows";
            }>;
            driver: z.ZodEnum<{
                electron: "electron";
                native: "native";
            }>;
            appId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
            kind: z.ZodLiteral<"contract">;
            requestedTargetId: z.ZodString;
            adapterProfileId: z.ZodString;
        }, z.core.$strict>], "kind">>;
        defaultSandboxProfileId: z.ZodString;
        fallback: z.ZodLiteral<"mock-unconnected">;
        modelRouteRevision: z.ZodNullable<z.ZodString>;
        capture: z.ZodObject<{
            screenshots: z.ZodBoolean;
            traces: z.ZodBoolean;
            video: z.ZodBoolean;
            downloads: z.ZodBoolean;
            screenshotMode: z.ZodOptional<z.ZodEnum<{
                failed: "failed";
                all: "all";
            }>>;
            apiSamples: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>;
        limits: z.ZodObject<{
            runTimeoutMs: z.ZodNumber;
            startupTimeoutMs: z.ZodNumber;
            preparationTimeoutMs: z.ZodNumber;
            caseTimeoutMs: z.ZodNumber;
            maxActionsPerCase: z.ZodNumber;
            maxModelRequests: z.ZodNumber;
            maxInputTokens: z.ZodNumber;
            maxOutputTokens: z.ZodNumber;
            maxSpendUsd: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    specTarget: z.ZodOptional<z.ZodObject<{
        where: z.ZodDefault<z.ZodEnum<{
            meta_repo: "meta_repo";
            code_repo: "code_repo";
            pr_description: "pr_description";
        }>>;
        pathTemplate: z.ZodOptional<z.ZodString>;
        format: z.ZodDefault<z.ZodString>;
        templatePath: z.ZodOptional<z.ZodString>;
        when: z.ZodDefault<z.ZodEnum<{
            always: "always";
            features: "features";
            medium_and_large: "medium_and_large";
            on_request: "on_request";
        }>>;
        linkStyle: z.ZodDefault<z.ZodEnum<{
            together: "together";
            spec_first: "spec_first";
        }>>;
        checklist: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    }, z.core.$strict>>;
    generalFakes: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        services: z.ZodArray<z.ZodObject<{
            variable: z.ZodString;
            spec: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    afterMergeWatch: z.ZodOptional<z.ZodObject<{
        enabled: z.ZodBoolean;
        windowMinutes: z.ZodOptional<z.ZodNumber>;
        environments: z.ZodOptional<z.ZodArray<z.ZodString>>;
        revert: z.ZodOptional<z.ZodEnum<{
            report_only: "report_only";
            offer_revert: "offer_revert";
        }>>;
    }, z.core.$strict>>;
    promptLocations: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
    }, z.core.$strict>>>;
    origins: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
        checks: "checks";
        setup: "setup";
        sources: "sources";
        devcontainer: "devcontainer";
        intake: "intake";
        knowledge: "knowledge";
        specTarget: "specTarget";
        readiness: "readiness";
        repositories: "repositories";
        network: "network";
    }> & z.core.$partial, z.ZodEnum<{
        file: "file";
        agent: "agent";
        person: "person";
    }>>>;
}, z.core.$strict>, unknown>;
/** Reads a stored project revision's `definition` (see `StoredProjectReadSchema`). Never throws. */
export declare function readStoredProject(value: unknown): {
    success: true;
    data: ProjectDefinition;
} | {
    success: false;
};
/** Arch rule 9: what is said when a project's CURRENT revision cannot be read. The stable id ends the sentence; nothing is run on another revision instead. The one definition: every reader refuses with it. */
export declare const PROJECT_REVISION_UNREADABLE = "This project's current settings can't be read, so nothing was started. Ask an admin to look at the project's settings. [project_revision_unreadable]";
export declare const PROJECT_REVISION_UNREADABLE_RULE = "project_revision_unreadable";
/**
 * The refusal of a project whose current revision cannot be read (missing, or does not read). A class, so a reader that must leave ONE such project out of a list (or count it) decides by `instanceof`, never by the text.
 * Its name stays "AgentXError": code that recognises an AgentX error by name keeps doing so. CONFIG_INVALID, as the sentence has always said.
 */
export declare class ProjectRevisionUnreadableError extends AgentXError {
    constructor();
}
/** The stable ids of the rules a stored project is held to when it is USED (they are not applied when it is read). */
export declare const PROJECT_USE_RULES: readonly ["project_external_check", "project_allowed_domain", "project_command_env", "project_e2e_reserved_id"];
export type ProjectUseRule = (typeof PROJECT_USE_RULES)[number];
/** Fixed sentences, one per rule: they name no value (a refusal reaches logs and other people's screens). The external check's is the one a task start has always said. */
export declare const PROJECT_USE_MESSAGES: Readonly<Record<ProjectUseRule, string>>;
/** The rules of {@link PROJECT_USE_RULES} that a stored project breaks, in a fixed order. Pure; empty when the project may be used. */
export declare function projectUseProblems(project: Pick<ProjectDefinition, "repositories" | "setup" | "readiness"> & {
    network?: ProjectDefinition["network"];
    e2e?: ProjectDefinition["e2e"];
}): ProjectUseRule[];
/**
 * The refusal for a stored project that may not be used, or undefined. CONFIG_INVALID with the rule's fixed sentence; every rule but the external check's (whose sentence is unchanged) ends with its stable id in
 * brackets, so a log line or a person's report names the rule. The first broken rule is the one said.
 */
export declare function projectUseRefusal(project: Parameters<typeof projectUseProblems>[0]): AgentXError | undefined;
/** The legacy fields a value carries, so a caller can name them in its own error. */
export declare function legacyProjectFields(value: unknown): string[];
export type ProjectDefinition = z.infer<typeof ProjectDefinitionSchema>;
/**
 * A project definition as a worker is sent it: without `network`, and without any repository's `installationId` and `githubRepositoryId`.
 * Workers of an earlier release parse the definition with a strict schema that does not know the fields, and they are the control plane's
 * alone (the DNS firewall enforces `network`, the broker's start check the pins).
 * `includeMeta` keeps a meta repository that is not also code, for the one run that reads it whole (the setup draft).
 */
export declare function workerProjectDefinition<Definition extends object>(definition: Definition, options?: {
    includeMeta?: boolean;
}): Omit<Definition, "network" | "origins" | "specTarget" | "registries" | "generalFakes" | "afterMergeWatch" | "promptLocations">;
export declare function isPureMetaRepository(entry: unknown): boolean;
/** A project definition as `StoredProjectDefinitionSchema` parses it: its connectors may include
 * an entry of a type this release's schema does not know, passed through unexamined. */
export type StoredProjectDefinition = z.infer<typeof StoredProjectDefinitionSchema>;
export type ProjectCommand = z.infer<typeof ProjectCommandSchema>;
export type DevcontainerDefinition = z.infer<typeof DevcontainerDefinitionSchema>;
export type CodeBuildGateDefinition = z.infer<typeof CodeBuildGateDefinitionSchema>;
export type RepositoryDefinition = z.infer<typeof RepositoryDefinitionSchema>;
/** Item C5: every external check of a repository, generic ones first, then the CodeBuild gates in their generic form. */
export declare function repositoryExternalChecks(repository: Pick<RepositoryDefinition, "codeBuildGates" | "externalChecks">): ExternalCheck[];
/** The first external check of these repositories whose provider nothing in this release runs, or undefined. Asked when a project is saved and when a task starts. */
export declare function unrunnableExternalCheck(repositories: ReadonlyArray<Pick<RepositoryDefinition, "externalChecks">>): ExternalCheck | undefined;
/**
 * Item C5: the CodeBuild gates a repository's checks come to, in the shape the worker's job line and the broker's publication scope carry (that line is unchanged), in the order of `repositoryExternalChecks`.
 * It throws when a check names a provider no runner of this release runs (a project like that is refused when it is saved and when a task starts; this is the backstop, so a gate is never run without it).
 */
export declare function codeBuildGatesOf(repository: Pick<RepositoryDefinition, "codeBuildGates" | "externalChecks">): CodeBuildGateDefinition[];
/**
 * P7 dual read: the host of a repository record. The explicit `host` wins; a record without one (every record written before P7) is a GitHub repository with
 * the pins it carried. Never throws, never returns a kind the record did not name or imply.
 */
export declare function repositoryHostOf(repository: Pick<RepositoryDefinition, "host" | "installationId" | "githubRepositoryId">): RepositoryHost;
/**
 * The lazy rewrite of a record on its way to storage. A GitHub repository is NOT given a `host` in this release: its old pins say the same thing, the release before this one reads only
 * those, and a rewrite that added `host` would make the project unreadable after a rollback (the exact step if a later release has written it: save the project again with this
 * release, which drops `host`). So this returns the record unchanged; it exists so the day writes are turned on there is one place that decides, and a test that fails if it starts writing early.
 */
export declare function withRepositoryHost<Repository extends Pick<RepositoryDefinition, "host" | "installationId" | "githubRepositoryId">>(repository: Repository): Repository;
export interface ResolvedGitHubConnector {
    name: string;
    repositories: RepositoryDefinition[];
    policy: GitHubMcpPolicy;
    attribution: boolean;
}
/**
 * The project's GitHub connector from either configuration form. Definitions registered with the
 * feature 007 `githubMcp` policy read as a connector named `github` over every repository.
 */
export declare function githubConnectorOf(project: Pick<ProjectDefinition, "repositories" | "integrations">): ResolvedGitHubConnector | undefined;
/** How a project relates to its meta repo: `separate` (a meta repository beside the code), `self` (its one repository is its own meta repo), `none` (a project that predates meta repos). */
export type ProjectMetaShape = "separate" | "self" | "none";
type RepositoryRoleFields = {
    role?: "code" | "meta" | undefined;
    alsoCode?: boolean | undefined;
};
/** The project's meta repository, or undefined when it has none. */
export declare function metaRepositoryOf<Repository extends RepositoryRoleFields>(project: {
    repositories: readonly Repository[];
}): Repository | undefined;
export declare function projectMetaShape(project: {
    repositories: readonly RepositoryRoleFields[];
}): ProjectMetaShape;
/** The repositories that hold code: every one but a meta repository that is not also code. */
export declare function codeRepositoriesOf<Repository extends RepositoryRoleFields>(project: {
    repositories: readonly Repository[];
}): Repository[];
/** Who last set a setting: a field with no entry was set by a person. */
export declare function settingOriginOf(project: {
    origins?: ProjectOrigins | undefined;
}, field: ProjectOriginField): SettingOrigin;
/** The settings a meta repo's config file manages (read-only in the app; changed by changing the file). */
export declare function fileManagedFields(project: {
    origins?: ProjectOrigins | undefined;
}): ProjectOriginField[];
/**
 * The origins after `fields` were set by `origin`. A person's edit removes the entry (no entry means a person), so the record only holds what an agent or a
 * file set; an empty record is left out.
 */
export declare function withSettingOrigins(origins: ProjectOrigins | undefined, fields: readonly ProjectOriginField[], origin: SettingOrigin): ProjectOrigins | undefined;
export { AGENTX_NAME_PATTERN } from "./names.js";
export { AgentXNameSchema } from "./names.js";
export { RelativeWorkspacePathSchema, RepositoryCheckoutPathSchema, RESERVED_CHECKOUT_FOLDER_NAMES, PROJECT_COMMAND_ENV_MAX_ENTRIES, PROJECT_COMMAND_ENV_VALUE_MAX, PROJECT_COMMAND_ENV_TOTAL_MAX_BYTES, ENV_NAME_PATTERN, ProjectCommandEnvSchema, ProjectCommandSchema, DeveloperShareModeSchema } from "./project.js";
