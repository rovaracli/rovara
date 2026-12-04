import { z } from "zod";
/** The Jira tools AgentX can hold to one project, and the access each must be approved with. */
export declare const JIRA_PROJECT_TOOL_ACCESS: {
    readonly getJiraIssue: "read";
    readonly searchJiraIssuesUsingJql: "read";
    readonly createJiraIssue: "write";
    readonly editJiraIssue: "write";
    readonly transitionJiraIssue: "write";
    readonly addOrEditJiraIssueComment: "write";
};
/**
 * The Asana tools AgentX can hold to one project, and the access each must be approved with.
 * An Asana connector may approve only these.
 */
export declare const ASANA_PROJECT_TOOL_ACCESS: {
    readonly get_task: "read";
    readonly get_task_stories: "read";
    readonly get_tasks: "read";
    readonly search_tasks: "read";
    readonly get_project: "read";
    readonly create_tasks: "write";
    readonly update_tasks: "write";
    readonly add_comment: "write";
};
/**
 * What a connector's `credentialRef` names: a credential an administrator registered (an AgentX name, as on an install of your own), or on
 * a hosted install an org connection (`con_` and 20 base36 characters, Plan 3). The registry the install reads decides which can be found; the shape only allows both.
 */
export declare const CredentialRefSchema: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
/** A scope alias such as a repository name. */
export declare const ConnectorAliasSchema: z.ZodString;
/** GitHub uses each scoped repository's own GitHub App credential, as feature 007 does. */
export declare const GitHubConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
/**
 * Jira reads a static-secret service-account API token through the credential registry. Each
 * scope is one Atlassian site, optionally held to one project. The project guard does nothing
 * for a scope without a projectKey, so a project-scoped connector sets it on every scope and
 * approves only the tools the guard can hold to the project.
 */
export declare const JiraConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
export declare const LinearScopeSchema: z.ZodObject<{
    alias: z.ZodString;
    teamId: z.ZodString;
}, z.core.$strict>;
/** Linear reads a static-secret API key through the credential registry; each scope is one team. */
export declare const LinearConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
export declare const AsanaScopeSchema: z.ZodObject<{
    alias: z.ZodString;
    projectGid: z.ZodString;
}, z.core.$strict>;
/**
 * Asana reads an oauth-refresh-token credential (a bot user signed in once) through the credential
 * registry. Each scope is one Asana project, and only the tools the project guard can hold to a
 * project may be approved, each with its pinned access.
 */
export declare const AsanaConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
/** One scope of a generic connector: the alias the model sees and the values the binder and guard read. */
export declare const McpScopeSchema: z.ZodObject<{
    alias: z.ZodString;
    values: z.ZodRecord<z.ZodString, z.ZodString>;
}, z.core.$strict>;
/**
 * Spec 055: any remote MCP server, described entirely by data. The credential must be pinned to the
 * endpoint's host (credential `host`), and `scoping` says what keeps a call inside its scope: the
 * credential's own reach, or a declarative ownership rule.
 */
export declare const McpConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
/** The most connectors one project may hold: the five older types and the seven that Plan 4 adds, with room for a few of the generic `mcp` kind. */
export declare const MAX_PROJECT_CONNECTORS = 12;
/** A Sentry project slug. */
export declare const SentryProjectSlugSchema: z.ZodString;
export declare const SentryScopeSchema: z.ZodObject<{
    alias: z.ZodString;
    projectSlug: z.ZodString;
}, z.core.$strict>;
/** Sentry reads an org connection's auth token; each scope is one project of the connection's Sentry organization. */
export declare const SentryConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
/**
 * A Datadog tag, `key:value`, which goes into a query as it is written. The key starts with a lowercase letter and neither part may hold a space, a
 * quote, a bracket, a comma or any other character a query reads as syntax, so a tag can only narrow a search.
 */
export declare const DatadogTagSchema: z.ZodString;
export declare const DatadogScopeSchema: z.ZodObject<{
    alias: z.ZodString;
    tags: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
/** Datadog reads an org connection's two keys; each scope is a set of tags every query is narrowed to. */
export declare const DatadogConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
export declare const CloudWatchScopeSchema: z.ZodObject<{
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
}, z.core.$strict>;
/** CloudWatch assumes the org connection's role; each scope is one region, optionally held to log groups and alarms by name prefix. */
export declare const CloudWatchConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
/** GitHub Actions reads workflow runs and deployments through the project's GitHub App, as `github` does: no connection, and scopes that are repositories of the project. */
export declare const GitHubActionsConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
/** A Grafana folder or data source UID. */
export declare const GrafanaUidSchema: z.ZodString;
export declare const GrafanaScopeSchema: z.ZodObject<{
    alias: z.ZodString;
    folderUids: z.ZodOptional<z.ZodArray<z.ZodString>>;
    datasourceUid: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** Grafana reads an org connection's service account token at its base URL. */
export declare const GrafanaConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
/** A Vercel project id. */
export declare const VercelProjectIdSchema: z.ZodString;
export declare const VercelScopeSchema: z.ZodObject<{
    alias: z.ZodString;
    projectId: z.ZodString;
}, z.core.$strict>;
/** Vercel reads an org connection's token; each scope is one project. */
export declare const VercelConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
/** A PagerDuty service id. */
export declare const PagerDutyServiceIdSchema: z.ZodString;
export declare const PagerDutyScopeSchema: z.ZodObject<{
    alias: z.ZodString;
    serviceIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
/** PagerDuty reads an org connection's API key; each scope is a set of services. */
export declare const PagerDutyConnectorSchema: z.ZodObject<{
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
}, z.core.$strict>;
export declare const ConnectorConfigSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
}, z.core.$strict>], "type">;
/**
 * A connector entry whose type this release's schema does not know, for example one written by a
 * later control plane before a rollback. Only its name and type are checked; every other field
 * passes through unexamined, because a stored definition may carry a shape this release cannot
 * interpret. A `github` entry never matches this schema: it must match `GitHubConnectorSchema`
 * instead, so a malformed github connector still fails, never passes through as unknown.
 */
export declare const UnknownConnectorEntrySchema: z.ZodObject<{
    name: z.ZodString;
    type: z.ZodString;
}, z.core.$loose>;
/**
 * A connector entry for a stored (already-registered) project definition: a known type validates
 * strictly, exactly as `ConnectorConfigSchema` does, and any other type passes through as
 * `UnknownConnectorEntrySchema`. Registration must still refuse an unknown type, so it parses with
 * `ConnectorConfigSchema` (via `ConnectorsSchema`), never with this one.
 */
export declare const StoredConnectorConfigSchema: z.ZodUnion<readonly [z.ZodDiscriminatedUnion<[z.ZodObject<{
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
}, z.core.$loose>]>;
export declare const ConnectorsSchema: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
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
}, z.core.$strict>], "type">>;
export declare const StoredConnectorsSchema: z.ZodArray<z.ZodUnion<readonly [z.ZodDiscriminatedUnion<[z.ZodObject<{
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
}, z.core.$loose>]>>;
/**
 * The two MCP tool annotations the action gate reads (feature 014). They come from the vendor, so
 * the gate lets them make a tool stricter, never looser.
 */
export declare const ToolHintsSchema: z.ZodObject<{
    readOnlyHint: z.ZodOptional<z.ZodBoolean>;
    destructiveHint: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const PresentedToolSchema: z.ZodObject<{
    name: z.ZodString;
    upstreamName: z.ZodString;
    description: z.ZodString;
    inputSchema: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    access: z.ZodEnum<{
        read: "read";
        write: "write";
    }>;
    scopes: z.ZodArray<z.ZodObject<{
        alias: z.ZodString;
        schemaHash: z.ZodString;
    }, z.core.$strict>>;
    hints: z.ZodOptional<z.ZodObject<{
        readOnlyHint: z.ZodOptional<z.ZodBoolean>;
        destructiveHint: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    itemArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export declare const ConnectorCatalogSchema: z.ZodObject<{
    connector: z.ZodString;
    notConnected: z.ZodOptional<z.ZodLiteral<true>>;
    tools: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        upstreamName: z.ZodString;
        description: z.ZodString;
        inputSchema: z.ZodRecord<z.ZodString, z.ZodUnknown>;
        access: z.ZodEnum<{
            read: "read";
            write: "write";
        }>;
        scopes: z.ZodArray<z.ZodObject<{
            alias: z.ZodString;
            schemaHash: z.ZodString;
        }, z.core.$strict>>;
        hints: z.ZodOptional<z.ZodObject<{
            readOnlyHint: z.ZodOptional<z.ZodBoolean>;
            destructiveHint: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        itemArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    skipped: z.ZodArray<z.ZodObject<{
        tool: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const ConnectorCallRequestSchema: z.ZodObject<{
    requestId: z.ZodUUID;
    scope: z.ZodString;
    tool: z.ZodString;
    schemaHash: z.ZodString;
    arguments: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>;
export declare const ConnectorResultReasonSchema: z.ZodEnum<{
    not_connected: "not_connected";
    schema_changed: "schema_changed";
    policy_denied: "policy_denied";
    vendor_error: "vendor_error";
}>;
export declare const ConnectorResultSchema: z.ZodObject<{
    requestId: z.ZodUUID;
    status: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        IN_PROGRESS: "IN_PROGRESS";
    }>;
    text: z.ZodString;
    truncated: z.ZodBoolean;
    replayed: z.ZodBoolean;
    reason: z.ZodOptional<z.ZodEnum<{
        not_connected: "not_connected";
        schema_changed: "schema_changed";
        policy_denied: "policy_denied";
        vendor_error: "vendor_error";
    }>>;
}, z.core.$strict>;
export declare const ThreadConnectorSchema: z.ZodObject<{
    name: z.ZodString;
    type: z.ZodString;
    label: z.ZodString;
    scopes: z.ZodArray<z.ZodString>;
    connected: z.ZodBoolean;
}, z.core.$strict>;
export type ToolHints = z.infer<typeof ToolHintsSchema>;
export type PresentedTool = z.infer<typeof PresentedToolSchema>;
export type ConnectorCatalog = z.infer<typeof ConnectorCatalogSchema>;
export type ConnectorCallRequest = z.infer<typeof ConnectorCallRequestSchema>;
export type ConnectorResult = z.infer<typeof ConnectorResultSchema>;
export type ThreadConnector = z.infer<typeof ThreadConnectorSchema>;
export type GitHubConnectorConfig = z.infer<typeof GitHubConnectorSchema>;
export type JiraConnectorConfig = z.infer<typeof JiraConnectorSchema>;
export type LinearConnectorConfig = z.infer<typeof LinearConnectorSchema>;
export type AsanaConnectorConfig = z.infer<typeof AsanaConnectorSchema>;
export type McpConnectorConfig = z.infer<typeof McpConnectorSchema>;
export type SentryConnectorConfig = z.infer<typeof SentryConnectorSchema>;
export type DatadogConnectorConfig = z.infer<typeof DatadogConnectorSchema>;
export type CloudWatchConnectorConfig = z.infer<typeof CloudWatchConnectorSchema>;
export type GitHubActionsConnectorConfig = z.infer<typeof GitHubActionsConnectorSchema>;
export type GrafanaConnectorConfig = z.infer<typeof GrafanaConnectorSchema>;
export type VercelConnectorConfig = z.infer<typeof VercelConnectorSchema>;
export type PagerDutyConnectorConfig = z.infer<typeof PagerDutyConnectorSchema>;
export type McpScope = z.infer<typeof McpScopeSchema>;
export type ConnectorConfig = z.infer<typeof ConnectorConfigSchema>;
/** Six in-house tools when recovery tools are shown; kept equal to ORCHESTRATION_TOOL_NAMES by a test. */
export declare const IN_HOUSE_TOOL_COUNT = 6;
/**
 * Above this many connector or context-source tools, a session does not declare them: it declares `tool_search`, and the model loads the tools it
 * needs (Pi's `deferred` exposure). At or below it, every tool is declared as before. The wire field is still called `warnAbove` (this replaces the
 * old warning that tool choice gets less reliable above 20).
 */
export declare const DEFERRED_TOOLS_ABOVE = 20;
export declare const TOOL_WARNING_THRESHOLD = 20;
/** A sanity bound on the tools a project registers. It is not what the model sees first: tools above DEFERRED_TOOLS_ABOVE are loaded on demand. This replaces the old limit of 40. */
export declare const TOOL_LIMIT = 200;
interface ConnectorApprovals {
    integrations?: {
        githubMcp?: {
            tools: ReadonlyArray<{
                name: string;
            }>;
        } | undefined;
        connectors?: ReadonlyArray<{
            name: string;
            tools: ReadonlyArray<{
                name: string;
            }>;
        }> | undefined;
    } | undefined;
}
export declare function approvedToolCount(definition: ConnectorApprovals): number;
/** The most tools a project can register: every in-house tool plus every approval. Above DEFERRED_TOOLS_ABOVE the model sees them only by searching, so there is no warning. */
export declare function toolBudget(approved: number): {
    maximum: number;
    warning?: string;
    refusal?: string;
};
/** Each connector's name and approved tools. The feature 007 githubMcp policy reads as a connector named github. */
export declare function connectorApprovals(definition: ConnectorApprovals): Array<{
    name: string;
    tools: ReadonlyArray<{
        name: string;
    }>;
}>;
export declare function presentedNameProblems(definition: ConnectorApprovals): string[];
export declare const ConnectorPreflightSchema: z.ZodObject<{
    name: z.ZodString;
    status: z.ZodEnum<{
        unavailable: "unavailable";
        not_connected: "not_connected";
        connected: "connected";
    }>;
    problem: z.ZodOptional<z.ZodString>;
    offered: z.ZodArray<z.ZodString>;
    skipped: z.ZodArray<z.ZodObject<{
        tool: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const RegistrationPreflightSchema: z.ZodObject<{
    connectors: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        status: z.ZodEnum<{
            unavailable: "unavailable";
            not_connected: "not_connected";
            connected: "connected";
        }>;
        problem: z.ZodOptional<z.ZodString>;
        offered: z.ZodArray<z.ZodString>;
        skipped: z.ZodArray<z.ZodObject<{
            tool: z.ZodString;
            reason: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ConnectorPreflight = z.infer<typeof ConnectorPreflightSchema>;
export type RegistrationPreflight = z.infer<typeof RegistrationPreflightSchema>;
export { ConnectorNameSchema } from "./connectors.js";
