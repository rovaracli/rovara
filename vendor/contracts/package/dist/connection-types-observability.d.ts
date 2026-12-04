import { z } from "zod";
import { AWS_REGIONS, CLOUDWATCH_MAX_REGIONS, DATADOG_SITES } from "./connection-options.js";
import type { OrgId } from "./company-scope.js";
export { AWS_REGIONS, CLOUDWATCH_MAX_REGIONS, DATADOG_SITES };
export declare const ObservabilityConnectionTypeSchema: z.ZodEnum<{
    cloudwatch: "cloudwatch";
    sentry: "sentry";
    datadog: "datadog";
    grafana: "grafana";
    vercel: "vercel";
    pagerduty: "pagerduty";
}>;
export type ObservabilityConnectionType = z.infer<typeof ObservabilityConnectionTypeSchema>;
/** The text of the refusal when one of these connections is asked to be more than read-only. */
export declare const readOnlyConnectionMessage: (type: ObservabilityConnectionType) => string;
export declare const SentryRegionSchema: z.ZodEnum<{
    us: "us";
    de: "de";
}>;
export declare const SentryOrgSlugSchema: z.ZodString;
export declare const DatadogSiteSchema: z.ZodEnum<{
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
/** An IAM role in any AWS partition (`aws`, `aws-cn`, `aws-us-gov`, ...): the role Rovara assumes in the customer's account. */
export declare const CloudWatchRoleArnSchema: z.ZodString;
/** An AWS region code such as `us-east-1`, from `AWS_REGIONS`. */
export declare const AwsRegionSchema: z.ZodEnum<{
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
/** The 12-digit AWS account a CloudWatch role ARN names, or undefined when it is not a role ARN. */
export declare const cloudwatchRoleAccount: (roleArn: string) => string | undefined;
export declare const VercelTeamIdSchema: z.ZodString;
export declare const PagerDutyRegionSchema: z.ZodEnum<{
    us: "us";
    eu: "eu";
}>;
/** The external id Rovara sends when it assumes a CloudWatch connection's role: set by the server from the org, never taken from a body. */
export declare const cloudwatchExternalId: (orgId: OrgId) => string;
export declare const ObservabilityConnectionSchemas: readonly [z.ZodObject<{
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
}, z.core.$strict>];
/** What each secret holds. Write-only: nothing returns it. CloudWatch has none. */
export declare const ObservabilitySecretSchemas: {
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
};
