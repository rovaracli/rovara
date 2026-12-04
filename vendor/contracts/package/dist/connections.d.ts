import { z } from "zod";
import { type OrgId } from "./company-scope.js";
import { type OrgKey } from "./company-scope.js";
export declare const ConnectionTypeSchema: z.ZodEnum<{
    cloudwatch: "cloudwatch";
    sentry: "sentry";
    datadog: "datadog";
    grafana: "grafana";
    vercel: "vercel";
    pagerduty: "pagerduty";
    jira: "jira";
    linear: "linear";
    mcp: "mcp";
}>;
export type ConnectionType = z.infer<typeof ConnectionTypeSchema>;
export declare const ConnectionAccessSchema: z.ZodEnum<{
    read: "read";
    read_write: "read_write";
}>;
export type ConnectionAccess = z.infer<typeof ConnectionAccessSchema>;
export { CONNECTION_LABEL_MAX } from "./connection-fields.js";
/** `https://<site>.atlassian.net`: one DNS label under atlassian.net, no path, so the token only ever goes to Atlassian. */
export declare const JiraSiteUrlSchema: z.ZodString;
/**
 * Whose key a Linear or Jira connection holds, said by the person who makes it (the vendor does not tell a bot from a person). A `service` identity is an account only Rovara
 * uses, so every ticket it makes is Rovara's and the trigger loop guard skips it. A `personal` key is a person's own: the guard cannot tell their tickets from Rovara's, so it
 * does not skip them (the subject guard and the run caps bound a loop instead). Left out, it is read as personal.
 */
export declare const ConnectionIdentitySchema: z.ZodEnum<{
    service: "service";
    personal: "personal";
}>;
export type ConnectionIdentity = z.infer<typeof ConnectionIdentitySchema>;
export declare const OrgConnectionSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"linear">;
    identity: z.ZodOptional<z.ZodEnum<{
        service: "service";
        personal: "personal";
    }>>;
    connectionId: z.ZodString;
    label: z.ZodString;
    access: z.ZodEnum<{
        read: "read";
        read_write: "read_write";
    }>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"jira">;
    siteUrl: z.ZodString;
    identity: z.ZodOptional<z.ZodEnum<{
        service: "service";
        personal: "personal";
    }>>;
    connectionId: z.ZodString;
    label: z.ZodString;
    access: z.ZodEnum<{
        read: "read";
        read_write: "read_write";
    }>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"mcp">;
    endpoint: z.ZodString;
    vendor: z.ZodString;
    auth: z.ZodOptional<z.ZodObject<{
        header: z.ZodOptional<z.ZodString>;
        prefix: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    connectionId: z.ZodString;
    label: z.ZodString;
    access: z.ZodEnum<{
        read: "read";
        read_write: "read_write";
    }>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"sentry">;
    region: z.ZodEnum<{
        us: "us";
        de: "de";
    }>;
    orgSlug: z.ZodString;
    connectionId: z.ZodString;
    label: z.ZodString;
    access: z.ZodLiteral<"read">;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"datadog">;
    site: z.ZodEnum<{
        "datadoghq.com": "datadoghq.com";
        "us3.datadoghq.com": "us3.datadoghq.com";
        "us5.datadoghq.com": "us5.datadoghq.com";
        "datadoghq.eu": "datadoghq.eu";
        "ap1.datadoghq.com": "ap1.datadoghq.com";
        "ap2.datadoghq.com": "ap2.datadoghq.com";
        "ddog-gov.com": "ddog-gov.com";
        "us2.ddog-gov.com": "us2.ddog-gov.com";
        "uk1.datadoghq.com": "uk1.datadoghq.com";
    }>;
    connectionId: z.ZodString;
    label: z.ZodString;
    access: z.ZodLiteral<"read">;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"cloudwatch">;
    roleArn: z.ZodString;
    regions: z.ZodArray<z.ZodEnum<{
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
    }>>;
    connectionId: z.ZodString;
    label: z.ZodString;
    access: z.ZodLiteral<"read">;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"grafana">;
    baseUrl: z.ZodString;
    connectionId: z.ZodString;
    label: z.ZodString;
    access: z.ZodLiteral<"read">;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"vercel">;
    teamId: z.ZodOptional<z.ZodString>;
    connectionId: z.ZodString;
    label: z.ZodString;
    access: z.ZodLiteral<"read">;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"pagerduty">;
    region: z.ZodEnum<{
        us: "us";
        eu: "eu";
    }>;
    connectionId: z.ZodString;
    label: z.ZodString;
    access: z.ZodLiteral<"read">;
}, z.core.$strict>], "type">;
export type OrgConnection = z.infer<typeof OrgConnectionSchema>;
/** The read-only Atlassian organization admin API key: printable characters, no space, write-only like every secret. */
export declare const AtlassianOrgAdminKey: z.ZodString;
/** The id of an Atlassian organization (admin.atlassian.com), as it appears in the admin API's path. */
export declare const AtlassianOrgId: z.ZodString;
/**
 * What a secret holds, by connection type: a Linear API key, a Jira account email and API token, an MCP bearer token, and (Plan 4) a Sentry
 * auth token, a Datadog API and application key, a Grafana service account token, a Vercel token and a PagerDuty API key. Write-only: nothing
 * returns it. A CloudWatch connection has none: Rovara assumes the customer's role.
 */
export declare const ConnectionSecretSchemas: {
    readonly sentry: z.ZodObject<{
        authToken: z.ZodString;
    }, z.core.$strict>;
    readonly datadog: z.ZodObject<{
        apiKey: z.ZodString;
        appKey: z.ZodString;
    }, z.core.$strict>;
    readonly grafana: z.ZodObject<{
        serviceAccountToken: z.ZodString;
    }, z.core.$strict>;
    readonly vercel: z.ZodObject<{
        token: z.ZodString;
    }, z.core.$strict>;
    readonly pagerduty: z.ZodObject<{
        apiKey: z.ZodString;
    }, z.core.$strict>;
    readonly linear: z.ZodObject<{
        apiKey: z.ZodString;
    }, z.core.$strict>;
    readonly jira: z.ZodObject<{
        email: z.ZodString;
        apiToken: z.ZodString;
        orgAdminKey: z.ZodOptional<z.ZodString>;
        atlassianOrgId: z.ZodOptional<z.ZodString>;
        clearOrgAdmin: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>;
    readonly mcp: z.ZodObject<{
        token: z.ZodString;
    }, z.core.$strict>;
};
export declare const ConnectionSecretSchema: z.ZodUnion<readonly [z.ZodObject<{
    apiKey: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    email: z.ZodString;
    apiToken: z.ZodString;
    orgAdminKey: z.ZodOptional<z.ZodString>;
    atlassianOrgId: z.ZodOptional<z.ZodString>;
    clearOrgAdmin: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>, z.ZodObject<{
    token: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    authToken: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    apiKey: z.ZodString;
    appKey: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    serviceAccountToken: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    token: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    apiKey: z.ZodString;
}, z.core.$strict>]>;
export type ConnectionSecret = z.infer<typeof ConnectionSecretSchema>;
/** The connection types that hold a secret: every one but CloudWatch. */
export type SecretConnectionType = keyof typeof ConnectionSecretSchemas;
export declare const connectionTakesSecret: (type: ConnectionType) => type is SecretConnectionType;
/** The secret's one value the runtime sends, whatever the type calls it (a Jira connection's email is only for its check; a Datadog connection also has an application key). */
export declare function connectionSecretToken(type: SecretConnectionType, secret: ConnectionSecret): string;
/** One connection's partition: its META record. */
export declare function connectionKey(orgId: OrgId, connectionId: string): OrgKey;
/** The org's connection directory: one item per connection, for listing without reading every partition. */
export declare function connectionsKey(orgId: OrgId, connectionId: string): OrgKey;
