import type { PolicyScope, PolicyStatementJson } from "./access-policies.js";
/** What the pipeline of one environment is called. `kind` is `code` today (a Cloud pipeline would be `cloud`). */
export declare function releasePipelineNames(env: string, kind?: string): {
    readonly pipeline: string;
    readonly stack: string;
    readonly projectPrefix: string;
    readonly parameterPrefix: string;
    readonly canarySecretName: string;
    /** Matches both buckets and every object in them (and nothing of another environment). */
    readonly bucketPattern: string;
    /** The pipeline's alert topic (the one the team channel's Chatbot attaches to). The shared OperatorAlerts topic (`agentx-<env>-alerts`) is NOT the pipeline's and is never denied. */
    readonly alertsTopic: string;
    /** Matches the alert topic and any other topic the pipeline owns (`rovara-<env>-release-*`). */
    readonly topicPattern: string;
    /** The alias of the pipeline's KMS key (it encrypts the alert topic); the key's ARN is not known when the boundary is synthesized, so the boundary denies by alias. */
    readonly keyAlias: string;
    /** Matches the key alias and any other alias the pipeline owns. */
    readonly keyAliasPattern: string;
    runsBucket(account: string): string;
    artifactBucket(account: string): string;
};
/**
 * Deny statements for the environment's permissions boundary (the shared OperatorAlerts topic `agentx-<env>-alerts` is deliberately NOT in them: other alarms publish to it): every role
 * that carries it (the CloudFormation service role, the operator role and each role a merged template creates under /agentx/<env>/) is refused the pipeline's pointers, secret, buckets,
 * build projects, approval, alert topics, KMS key, and (write actions) the environment's access stack. The pipeline's own roles carry the pipeline stack's boundary instead (a role has
 * exactly one), so these never apply to them. Every resource is this environment's (the env is in each name), over any region and any kind (`code`, `cloud`). The account is a wildcard,
 * not this account: the roles cannot reach another account's resources anyway, and the 6,144-character managed policy limit pays for every character, so the five resources that share
 * the name shape `rovara-<env>-<kind>-rel...` (both buckets, the projects, the pipeline, the alert topic, the key alias) are one pattern each in their own service's ARN (IAM needs a literal service).
 */
export declare function releasePipelineDenyStatements(scope: Pick<PolicyScope, "env" | "partition">): PolicyStatementJson[];
