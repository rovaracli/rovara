import { z } from "zod";
import { type TestEnvProdDeny } from "./test-environment-prod-deny.js";
export declare const TEST_ACCOUNT_KINDS: readonly ["api_key", "oauth_client", "basic", "aws_role", "preprod_endpoint"];
export declare const TEST_ACCOUNT_STATUSES: readonly ["pending", "active", "suspended", "expired", "deleting"];
export declare const TEST_ACCOUNT_APPROVAL_KINDS: readonly ["approver", "sole_owner_exception"];
export declare const TEST_ACCOUNT_LIMITS: {
    readonly hosts: 8;
    readonly envNames: 4;
    readonly projects: 50;
    readonly actions: 20;
    readonly resources: 20;
    readonly approvals: 10;
};
/** Connections (tunnels the proxy opened) per run, per day and rounds at once (11.2): the defaults and the Rovara maximums. The per-day figure is set by the company, so its maximum is only a sanity bound. */
export declare const TEST_ACCOUNT_LIMIT_DEFAULTS: {
    readonly maxConnectionsPerRun: 2000;
    readonly maxConnectionsPerDay: 20000;
    readonly maxConcurrentRounds: 2;
};
export declare const TEST_ACCOUNT_LIMIT_MAXIMUMS: {
    readonly maxConnectionsPerRun: 20000;
    readonly maxConnectionsPerDay: 1000000;
    readonly maxConcurrentRounds: 10;
};
/** An account expires at most 90 days after its last qualifying approval (owner decision Q7); a company setting may only make that shorter, never longer. A reminder goes out 14 days before. */
export declare const TEST_ACCOUNT_EXPIRY_DAYS: {
    readonly default: 90;
    readonly max: 90;
    readonly reminder: 14;
};
/** The tags every test-account secret carries; the role that reads them is allowed only its own org's path (`rovara:org`). */
export declare const TEST_ACCOUNT_SECRET_TAG_KEYS: {
    readonly org: "rovara:org";
    readonly use: "rovara:use";
};
export declare const TEST_ACCOUNT_SECRET_USE = "test-account";
/** The only version of a test account's secret a worker reads: the one the broker promoted. The reader names it in the request (an omitted stage is not assumed to match the resolve session policy's condition). */
export declare const TEST_ACCOUNT_SECRET_VERSION_STAGE = "AWSCURRENT";
/** The version a new value waits under until the row that records it is committed (rotation); it never serves a read. */
export declare const TEST_ACCOUNT_SECRET_PENDING_STAGE = "AWSPENDING";
/** The path segment between the install's environment and the org: test-account secrets live apart from connector and hook secrets, so the connector role cannot reach them. */
export declare const TEST_ACCOUNT_SECRET_SEGMENT = "org-test-accounts";
/** `agentx/<env>/org-test-accounts/<orgId>/<accountId>`: where one account's secret lives. Throws on any part that is not a plain segment, so a name can never climb out of its org's path. */
export declare function testAccountSecretName(env: string, orgId: string, accountId: string): string;
/** The path an org-tagged role's policy covers: all of one org's test-account secrets and nothing else (ends with a slash). */
export declare function testAccountSecretPrefix(env: string, orgId: string): string;
/** The tags a test-account secret is created with. */
export declare function testAccountSecretTags(orgId: string): Record<string, string>;
/** `{{resolve:secretsmanager:<name>:SecretString:<key>}}`: the reference an account holds in place of a value. `key` is the JSON key inside the secret. */
export declare function testAccountSecretRef(env: string, orgId: string, accountId: string, key: string): string;
export interface TestAccountSecretRefParts {
    env: string;
    orgId: string;
    accountId: string;
    key: string;
}
/** The parts of a reference, or undefined when the text is not exactly one test-account reference (another path, another service, extra segments and traversal are all not). */
export declare function parseTestAccountSecretRef(ref: string): TestAccountSecretRefParts | undefined;
export type KeyShapeCode = "empty" | "too_long" | "not_one_line" | "private_key_block" | "long_lived_aws_key" | "live_shaped" | "not_test_shaped";
export type KeyShapeVerdict = {
    ok: true;
} | {
    ok: false;
    code: KeyShapeCode;
};
interface VendorKeyRule {
    /** The families (their host) this rule applies to. */
    hosts: readonly RegExp[];
    /** A value matching any of these is the vendor's live shape. */
    live: readonly RegExp[];
    /** Where the vendor has a test shape, the value must match one of these. */
    test: readonly RegExp[];
}
/** Per-vendor rules. Small on purpose: it grows with use, each row with its own test. Live is checked before test, so a value cannot match both. */
export declare const TEST_ACCOUNT_VENDOR_KEY_RULES: readonly VendorKeyRule[];
/**
 * Whether a value that is about to be saved as a test account's secret looks acceptable: the verdict is a fixed code, never the value. Checked at save, per vendor family, failing closed:
 * private keys, long-lived AWS keys and anything live-shaped are refused, and where the vendor has a test shape only that shape passes. A family with no row is checked by the generic rules only.
 */
export declare function checkTestAccountKeyShape(family: string, value: string): KeyShapeVerdict;
interface SandboxHostRule {
    /** Every host of the vendor. */
    domain: RegExp;
    /** The vendor's sandbox hosts: any other host of the vendor is production. */
    sandbox: readonly RegExp[];
}
/** Vendors that keep production and sandbox on different hosts: only the sandbox ones may be a test account's. */
export declare const TEST_ACCOUNT_SANDBOX_HOST_RULES: readonly SandboxHostRule[];
export type TestAccountHostCode = "vendor_production_host" | "prod_shaped_host";
/** The hosts (by position) that look like production: a vendor's production host where the vendor has a sandbox, or a name with a prod/live label. Codes and positions only. */
export declare function testAccountHostProblems(hosts: readonly string[]): Array<{
    index: number;
    code: TestAccountHostCode;
}>;
/**
 * The only actions a test account's session policy may hold, by service: data-plane calls on the services Rovara local AWS stands in for. Everything not listed is refused (fail closed), and
 * with it everything that grants or changes access (`*Policy`, `*Permission`, `Grant`, `Acl`), secrets, parameters and keys (secretsmanager, ssm, kms), code changes (lambda `Update*`,
 * `AddPermission`) and instance access (ec2-instance-connect). A service gets in by being added here, in a reviewed change.
 */
export declare const TEST_ACCOUNT_AWS_ACTIONS: {
    readonly s3: readonly ["GetObject", "PutObject", "DeleteObject", "ListBucket"];
    readonly dynamodb: readonly ["GetItem", "PutItem", "UpdateItem", "DeleteItem", "Query", "Scan", "BatchGetItem", "BatchWriteItem"];
    readonly sqs: readonly ["SendMessage", "ReceiveMessage", "DeleteMessage", "GetQueueAttributes", "GetQueueUrl"];
    readonly sns: readonly ["Publish"];
    readonly kinesis: readonly ["PutRecord", "PutRecords", "GetRecords", "GetShardIterator"];
    readonly events: readonly ["PutEvents"];
    readonly sagemaker: readonly ["InvokeEndpoint"];
};
export type AwsResourceProblem = "fields" | "partition" | "service" | "region" | "account" | "wildcard" | "bucket";
/**
 * Why a resource ARN is not acceptable for this role and region, or undefined when it is. The partition, region and account must be the role's own, and the service one of the approved actions' services.
 * A resource names what it covers: `*` and `?` are allowed nowhere except a single trailing `/*` after a named resource (`bucket/*`, `table/orders/index/*`), never after only a type (`table/*`). An S3 ARN has
 * no region or account and names a bucket that is not a wildcard.
 */
export declare function awsResourceProblem(resource: string, role: {
    partition: string;
    account: string;
    region: string;
}, services: ReadonlySet<string>): AwsResourceProblem | undefined;
/** The regional endpoints a role account may reach: one for each approved action's service, in the account's region, with no extra label. */
export declare function testAccountAwsEndpointHosts(aws: Pick<TestAccountAws, "actions" | "region">): string[];
/**
 * The external id of an AWS role account: `rovara-<orgId>-<accountId>`. Rovara builds it from the org the request is for and the account's own id; a customer never chooses it, so one company's account
 * can never cause an AssumeRole that carries another company's id (cloudwatchExternalId's pattern, with the account). `org_...` makes it match the `rovara-org_*` condition the broker's grant carries.
 */
export declare const testAccountExternalId: (orgId: string, accountId: string) => string;
export declare const TestAccountAwsSchema: z.ZodObject<{
    roleArn: z.ZodString;
    externalId: z.ZodString;
    region: z.ZodString;
    actions: z.ZodArray<z.ZodString>;
    resources: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type TestAccountAws = z.infer<typeof TestAccountAwsSchema>;
/**
 * One person's approval of one exact record: `approvedDigest` is `testAccountApprovalDigest` of what they were shown (the account's id and org, kind, family, hosts, AWS block, variables, projects, limits, secret reference). An approval
 * whose digest is not the record's current one approved something else and counts for nothing, so widening a record needs fresh approvals.
 */
export declare const TestAccountApprovalSchema: z.ZodObject<{
    by: z.ZodString;
    at: z.ZodString;
    freshSignIn: z.ZodLiteral<true>;
    kind: z.ZodEnum<{
        sole_owner_exception: "sole_owner_exception";
        approver: "approver";
    }>;
    approvedDigest: z.ZodString;
}, z.core.$strict>;
export type TestAccountApproval = z.infer<typeof TestAccountApprovalSchema>;
/** The fields an approval covers. */
export interface TestAccountApprovable {
    /** The account's own id and its org: an approval of these fields under another id or org approves another account, even for a role-only AWS account that has no secret reference to tell them apart. */
    id: string;
    orgId: string;
    kind: string;
    family: string;
    hosts: readonly string[];
    aws?: {
        roleArn: string;
        externalId: string;
        region: string;
        actions: readonly string[];
        resources: readonly string[];
    } | undefined;
    envNames: readonly string[];
    projectIds: "all" | readonly string[];
    limits: {
        maxConnectionsPerRun: number;
        maxConnectionsPerDay: number;
        maxConcurrentRounds: number;
    };
    secretRef?: string | undefined;
}
/** The digest an approval is bound to: canonical JSON of what the approvers were shown, with lists in a fixed order so a re-ordered list is the same record. */
export declare function testAccountApprovalDigest(record: TestAccountApprovable): string;
/** How long a grant's session lasts: Secrets Manager's own minimum for an assumed session (15 minutes), enough for the start of one test command. */
export declare const TEST_ACCOUNT_GRANT_SECONDS = 900;
/**
 * What the broker sends the worker so the worker can read ONE test-account secret at run time: a session the broker minted for that one secret and the read of it (15 minutes), the secret's name and the
 * JSON key inside it, and the variables the test reads it from. It holds session credentials, so it is never logged, journaled or put in a plan; it travels only in the invocation of a sealed round.
 * The secret's value is not in it, and the broker never has the value.
 */
export declare const TestAccountSecretGrantSchema: z.ZodObject<{
    orgId: z.ZodString;
    accountId: z.ZodString;
    family: z.ZodString;
    secretName: z.ZodString;
    key: z.ZodString;
    region: z.ZodString;
    envNames: z.ZodArray<z.ZodString>;
    credentials: z.ZodObject<{
        accessKeyId: z.ZodString;
        secretAccessKey: z.ZodString;
        sessionToken: z.ZodString;
    }, z.core.$strict>;
    expiresAt: z.ZodString;
}, z.core.$strict>;
export type TestAccountSecretGrant = z.infer<typeof TestAccountSecretGrantSchema>;
/** The grant, or undefined. Never throws and never returns the reasons, so a credential in a malformed grant cannot reach a log through its parse error. */
export declare function parseTestAccountSecretGrant(input: unknown): TestAccountSecretGrant | undefined;
/**
 * Whether going from `previous` to `next` is a widening. Only a change this function can PROVE is smaller is not one, and it must be smaller in every field at once: the same account, kind, family, secret
 * reference and AWS role, no host, variable, action or resource that was not there, no project the account was not already open to, and no higher limit. Everything else (including a different credential
 * and any change it cannot compare) is a widening. A pure narrowing applies at once and re-stamps the approvals with the new digest (`restampApprovals`); a widening needs fresh approvals. The label, status,
 * approvals and dates are not part of an approval, so they are not compared.
 */
export declare function testAccountWidened(previous: TestAccountApprovable, next: TestAccountApprovable): boolean;
/** Re-stamps the approvals that approved `previous` so they approve `next`, for a change `testAccountWidened` says is not a widening. Approvals of anything else are dropped. Throws on a widening. */
export declare function restampApprovals(previous: TestAccountApprovable & {
    approvals: readonly TestAccountApproval[];
}, next: TestAccountApprovable): TestAccountApproval[];
/**
 * The approvals that approved exactly this record. With `now`, an approval dated after it does not count (a future date is no approval yet, and a date that is not a date never counts), so nothing
 * that is computed from approvals (the people, the expiry window) can lean on one that has not happened.
 */
export declare function testAccountQualifyingApprovals(record: TestAccountApprovable & {
    approvals: readonly TestAccountApproval[];
}, now?: number): TestAccountApproval[];
/** Whether the approvals are enough for an account to be active: two different people, each with a fresh sign-in, or the sole-owner exception (company switch and eligibility are the approver's, checked where it is recorded). Only qualifying approvals are passed in. */
export declare function testAccountApprovalsSatisfied(qualifying: readonly TestAccountApproval[]): boolean;
declare const TestAccountObjectSchema: z.ZodObject<{
    id: z.ZodString;
    orgId: z.ZodString;
    projectIds: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
    family: z.ZodString;
    label: z.ZodString;
    kind: z.ZodEnum<{
        basic: "basic";
        api_key: "api_key";
        oauth_client: "oauth_client";
        aws_role: "aws_role";
        preprod_endpoint: "preprod_endpoint";
    }>;
    secretRef: z.ZodOptional<z.ZodString>;
    aws: z.ZodOptional<z.ZodObject<{
        roleArn: z.ZodString;
        externalId: z.ZodString;
        region: z.ZodString;
        actions: z.ZodArray<z.ZodString>;
        resources: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    hosts: z.ZodArray<z.ZodString>;
    envNames: z.ZodArray<z.ZodString>;
    limits: z.ZodObject<{
        maxConnectionsPerRun: z.ZodNumber;
        maxConnectionsPerDay: z.ZodNumber;
        maxConcurrentRounds: z.ZodNumber;
    }, z.core.$strict>;
    approvals: z.ZodArray<z.ZodObject<{
        by: z.ZodString;
        at: z.ZodString;
        freshSignIn: z.ZodLiteral<true>;
        kind: z.ZodEnum<{
            sole_owner_exception: "sole_owner_exception";
            approver: "approver";
        }>;
        approvedDigest: z.ZodString;
    }, z.core.$strict>>;
    status: z.ZodEnum<{
        expired: "expired";
        active: "active";
        pending: "pending";
        suspended: "suspended";
        deleting: "deleting";
    }>;
    expiresAt: z.ZodOptional<z.ZodString>;
    rotatedAt: z.ZodOptional<z.ZodString>;
    lastUsedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type TestAccount = z.infer<typeof TestAccountObjectSchema>;
export interface TestAccountSchemaOptions {
    /** The install's environment name: a secret reference must point into it. Without it any environment segment passes (the shape is still checked). */
    env?: string;
    /** A company's shorter expiry, in whole days from 1 to 90. A longer one is refused when the schema is made, never silently capped. */
    maxExpiryDays?: number;
    /** A company's own model gateway hosts (the catalog's company rows): an account for one is refused like any model host. */
    gatewayHosts?: readonly string[];
}
/** The test-account schema for an install (its environment) and a company (its expiry setting). `TestAccountSchema` is the one with neither. */
export declare function testAccountSchemaFor(options?: TestAccountSchemaOptions): z.ZodObject<{
    id: z.ZodString;
    orgId: z.ZodString;
    projectIds: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
    family: z.ZodString;
    label: z.ZodString;
    kind: z.ZodEnum<{
        basic: "basic";
        api_key: "api_key";
        oauth_client: "oauth_client";
        aws_role: "aws_role";
        preprod_endpoint: "preprod_endpoint";
    }>;
    secretRef: z.ZodOptional<z.ZodString>;
    aws: z.ZodOptional<z.ZodObject<{
        roleArn: z.ZodString;
        externalId: z.ZodString;
        region: z.ZodString;
        actions: z.ZodArray<z.ZodString>;
        resources: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    hosts: z.ZodArray<z.ZodString>;
    envNames: z.ZodArray<z.ZodString>;
    limits: z.ZodObject<{
        maxConnectionsPerRun: z.ZodNumber;
        maxConnectionsPerDay: z.ZodNumber;
        maxConcurrentRounds: z.ZodNumber;
    }, z.core.$strict>;
    approvals: z.ZodArray<z.ZodObject<{
        by: z.ZodString;
        at: z.ZodString;
        freshSignIn: z.ZodLiteral<true>;
        kind: z.ZodEnum<{
            sole_owner_exception: "sole_owner_exception";
            approver: "approver";
        }>;
        approvedDigest: z.ZodString;
    }, z.core.$strict>>;
    status: z.ZodEnum<{
        expired: "expired";
        active: "active";
        pending: "pending";
        suspended: "suspended";
        deleting: "deleting";
    }>;
    expiresAt: z.ZodOptional<z.ZodString>;
    rotatedAt: z.ZodOptional<z.ZodString>;
    lastUsedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const TestAccountSchema: z.ZodObject<{
    id: z.ZodString;
    orgId: z.ZodString;
    projectIds: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
    family: z.ZodString;
    label: z.ZodString;
    kind: z.ZodEnum<{
        basic: "basic";
        api_key: "api_key";
        oauth_client: "oauth_client";
        aws_role: "aws_role";
        preprod_endpoint: "preprod_endpoint";
    }>;
    secretRef: z.ZodOptional<z.ZodString>;
    aws: z.ZodOptional<z.ZodObject<{
        roleArn: z.ZodString;
        externalId: z.ZodString;
        region: z.ZodString;
        actions: z.ZodArray<z.ZodString>;
        resources: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    hosts: z.ZodArray<z.ZodString>;
    envNames: z.ZodArray<z.ZodString>;
    limits: z.ZodObject<{
        maxConnectionsPerRun: z.ZodNumber;
        maxConnectionsPerDay: z.ZodNumber;
        maxConcurrentRounds: z.ZodNumber;
    }, z.core.$strict>;
    approvals: z.ZodArray<z.ZodObject<{
        by: z.ZodString;
        at: z.ZodString;
        freshSignIn: z.ZodLiteral<true>;
        kind: z.ZodEnum<{
            sole_owner_exception: "sole_owner_exception";
            approver: "approver";
        }>;
        approvedDigest: z.ZodString;
    }, z.core.$strict>>;
    status: z.ZodEnum<{
        expired: "expired";
        active: "active";
        pending: "pending";
        suspended: "suspended";
        deleting: "deleting";
    }>;
    expiresAt: z.ZodOptional<z.ZodString>;
    rotatedAt: z.ZodOptional<z.ZodString>;
    lastUsedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * Whether a record may be used at `now`: it is active, its approvals still cover exactly this record, and it has not expired (`now` must be before `expiresAt`). Anything unreadable (a date that is not a date) is not usable.
 * For a record that did not come through the schema, this repeats the checks that matter at run time.
 */
export declare function isTestAccountUsableAt(record: TestAccount, now: Date | number | string, options?: TestAccountSchemaOptions): boolean;
export type TestAccountProdProblem = {
    kind: "prod_host" | "prod_arn" | "prod_account" | "prod_deny_missing" | "prod_shaped_host" | "vendor_production_host" | "rovara_account" | "model_host";
    field: string;
};
/**
 * Everything in the account that names production, as fixed codes with the field they were found in: a host on the deny list or one that looks like production, a role or resource on it, an account
 * that is Rovara's own, or `prod_deny_missing` when the company has listed nothing at all (an account reaches a real remote, so the list must exist first). Empty: nothing found. `alsoDeny` is the list
 * the approved environment had, so removing an entry in the same change that points at it hides nothing.
 */
export declare function testAccountProdProblems(account: TestAccount, deny: TestEnvProdDeny, options?: {
    alsoDeny?: TestEnvProdDeny;
    rovaraAccountIds?: readonly string[];
    modelGatewayHosts?: readonly string[];
}): TestAccountProdProblem[];
export {};
