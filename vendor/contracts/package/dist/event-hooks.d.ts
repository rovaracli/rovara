import { z } from "zod";
import { type OrgId } from "./company-scope.js";
import { type OrgKey } from "./company-scope.js";
/** An event older than this (by its own signed time) is not started, and one more than `EVENT_MAX_FUTURE_MINUTES` ahead is not either. */
export declare const EVENT_MAX_AGE_HOURS = 24;
/** How far ahead of the broker's clock an event's own time may be. Without it a signed body dated far ahead could be replayed after its de-duplication item expired. */
export declare const EVENT_MAX_FUTURE_MINUTES = 5;
/** Longer than `EVENT_MAX_AGE_HOURS` plus `EVENT_MAX_FUTURE_MINUTES`, so a replayed signed body is either de-duplicated or too old. */
export declare const EVENT_DEDUPE_TTL_HOURS = 72;
export declare const HOOK_BODY_MAX_BYTES = 1048576;
export declare const HOOK_MAX_DELIVERIES_PER_MINUTE = 120;
export declare const HOOK_ROTATION_OVERLAP_HOURS = 24;
/** Both counted in memory, per broker container. */
export declare const HOOK_PRE_VERIFY_PER_IP_PER_MINUTE = 600;
export declare const HOOK_FAILED_VERIFY_PER_MINUTE = 30;
export declare const HOOK_SECRET_REREAD_MIN_AGE_SECONDS = 30;
/** The most events one delivery may start; the rest are dropped and logged (a vendor's group notification is far smaller). */
export declare const HOOK_MAX_EVENTS_PER_DELIVERY = 50;
/** The most bytes of a signing certificate an SNS certificate fetch may read (Amazon's are about 1.5 KB). */
export declare const SNS_CERT_MAX_BYTES = 16384;
/** How long a container keeps an SNS signing certificate it fetched, by its URL. */
export declare const SNS_CERT_CACHE_HOURS = 24;
/** The most certificates not yet cached one container fetches a minute, so forged messages naming varied certificate paths can't become a stream of fetches. */
export declare const SNS_CERT_FETCHES_PER_MINUTE = 10;
/** The deadline of one certificate fetch or subscription confirmation. */
export declare const SNS_FETCH_TIMEOUT_MS = 5000;
/** A secret a person supplies for a vendor-origin hook. */
export declare const HOOK_SECRET_MIN_CHARS = 16;
export declare const HOOK_SECRET_MAX_CHARS = 512;
export declare const HOOK_SOURCES: ("cloudwatch" | "sentry" | "datadog" | "grafana" | "vercel" | "pagerduty" | "jira" | "linear")[];
export declare const HookSourceSchema: z.ZodEnum<{
    cloudwatch: "cloudwatch";
    sentry: "sentry";
    datadog: "datadog";
    grafana: "grafana";
    vercel: "vercel";
    pagerduty: "pagerduty";
    jira: "jira";
    linear: "linear";
}>;
export type HookSource = z.infer<typeof HookSourceSchema>;
export declare const HookIdSchema: z.ZodString;
/**
 * The commercial AWS regions a hook's SNS topic may be in: a geography, a direction and a number (`us-west-2`, `ap-southeast-4`). A looser pattern accepts `s3`, which would make the
 * trusted SNS host `sns.s3.amazonaws.com`, an S3 address. The China (`cn-`) and US government (`us-gov-`) partitions have other SNS hosts and are not accepted.
 */
export declare const SNS_REGION_PATTERN = "(?:us|eu|ap|sa|ca|me|af|il|mx)-[a-z]+-\\d";
/** What a hook is bound to at the vendor, by source: the body of every delivery must name it, or the delivery is refused (the tenant check of each provider). */
export declare const HOOK_TENANT_SCHEMAS: {
    readonly linear: z.ZodObject<{
        organizationId: z.ZodString;
        teamId: z.ZodString;
    }, z.core.$strict>;
    readonly jira: z.ZodObject<{
        siteHost: z.ZodString;
        projectKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    readonly pagerduty: z.ZodObject<{
        subdomain: z.ZodString;
        serviceIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    readonly sentry: z.ZodObject<{
        installationUuid: z.ZodString;
    }, z.core.$strict>;
    readonly datadog: z.ZodObject<{
        datadogOrgId: z.ZodString;
    }, z.core.$strict>;
    readonly grafana: z.ZodObject<{
        host: z.ZodString;
    }, z.core.$strict>;
    readonly vercel: z.ZodObject<{
        teamId: z.ZodOptional<z.ZodString>;
        projectId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    readonly cloudwatch: z.ZodObject<{
        awsAccountId: z.ZodString;
        topicArn: z.ZodString;
    }, z.core.$strict>;
};
export type HookTenantOf<S extends HookSource> = z.infer<(typeof HOOK_TENANT_SCHEMAS)[S]>;
export type HookTenant = {
    [S in HookSource]: HookTenantOf<S>;
}[HookSource];
export declare const HOOK_AUTHS: readonly ["hmac", "token", "sns"];
export declare const HOOK_STATUSES: readonly ["active", "pending_confirmation", "unsubscribed", "disabled"];
export type HookStatus = (typeof HOOK_STATUSES)[number];
export interface HookRecord {
    orgId: OrgId;
    hookId: string;
    source: HookSource;
    project: string;
    tenant: HookTenant;
    auth: (typeof HOOK_AUTHS)[number];
    /** False for an SNS hook, which has none. */
    hasSecret: boolean;
    status: HookStatus;
    subscriptionArn?: string;
    createdBy: string;
    createdAt: string;
    lastDeliveryAt?: string;
    /** The request that last rotated the secret, so a repeat of it is told apart from a new rotation (the secret itself is shown once and kept nowhere). */
    rotationRequestId?: string;
    rotatedAt?: string;
}
/** What a stored hook secret says: the current value, and the one it replaced until `previousValidUntil` so that the vendor's setting can be changed without dropped events. */
export declare const HookSecretSchema: z.ZodObject<{
    current: z.ZodString;
    previous: z.ZodOptional<z.ZodString>;
    previousValidUntil: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type HookSecret = z.infer<typeof HookSecretSchema>;
/** The body of `POST /v1/app/projects/{p}/event-hooks`. The tenant is checked against the source's own schema by the route. */
export declare const CreateHookBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    source: z.ZodEnum<{
        cloudwatch: "cloudwatch";
        sentry: "sentry";
        datadog: "datadog";
        grafana: "grafana";
        vercel: "vercel";
        pagerduty: "pagerduty";
        jira: "jira";
        linear: "linear";
    }>;
    tenant: z.ZodUnknown;
    secret: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const RotateHookBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    secret: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** The hook's record. */
export declare function hookKey(orgId: OrgId, hookId: string): OrgKey;
/** The global lookup from a hook id to its org (`{ orgId }` only), which a delivery reads before it knows whose it is. */
export declare function hookLookupKey(hookId: string): OrgKey;
/** The org's list of hooks, for listing them and for closing the org. */
export declare function hookDirectoryKey(orgId: OrgId, hookId: string): OrgKey;
/** One event a hook received, so a replay of it is seen: the sort key is the hash of the event key, which the signed body names. It expires with `EVENT_DEDUPE_TTL_HOURS`. */
export declare function hookEventKey(orgId: OrgId, hookId: string, eventKey: string): OrgKey;
/** The count of verified deliveries a hook received in one UTC minute (`minute` is `YYYY-MM-DDTHH:MM`). */
export declare function hookRateKey(orgId: OrgId, hookId: string, minute: string): OrgKey;
