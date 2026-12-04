import { z } from "zod";
/** Lowercase letters, digits and single hyphens; starts with a letter; at most 20 characters. */
export const ENVIRONMENT_NAME_PATTERN = /^[a-z](?:[a-z0-9-]{0,18}[a-z0-9])?$/;
export const EnvironmentNameSchema = z
    .string()
    .regex(ENVIRONMENT_NAME_PATTERN, "environment name must be lowercase letters, digits and hyphens, start with a letter, and be at most 20 characters")
    .refine((name) => !name.includes("--"), "environment name must not contain a doubled hyphen")
    .refine((name) => name !== "connectors", 'environment name must not be "connectors" (reserved: its connector-secret prefix agentx/connectors/connectors/ would fall under the legacy connector secrets grant agentx/connectors/*)')
    // The placeholder itself ("qqenv-placeholderqq") must still parse, because
    // environmentNaming(ENVIRONMENT_PLACEHOLDER) has to work; every other name containing "qqenv" is
    // refused so no real environment can collide with the reserved placeholder. templates.ts is not
    // imported here (it would create a cycle); the literal is duplicated and pinned by tests instead.
    .refine((name) => name === "qqenv-placeholderqq" || !name.includes("qqenv"), 'environment name must not contain "qqenv" (reserved for published templates)');
export const DEFAULT_ENVIRONMENT = "production";
/** Cognito refuses hosted UI domain prefixes containing these words. */
const RESERVED_COGNITO_DOMAIN_WORDS = ["aws", "amazon", "cognito"];
/**
 * Throws if `env` cannot be used for a Cognito hosted UI domain prefix. Called both at synth time
 * (IdentityStack, so a bad name fails fast for a direct per-environment synth) and by
 * renderTemplate for any template containing a Cognito user pool domain (so a name that only the
 * once-synthesized placeholder template ever saw still gets checked before install, instead of
 * failing later at deploy).
 */
export function assertCognitoDomainSafe(env) {
    const reserved = RESERVED_COGNITO_DOMAIN_WORDS.find((word) => env.includes(word));
    if (reserved !== undefined) {
        throw new Error(`environment name ${env} cannot be used for the Cognito domain (it contains "${reserved}"); choose another name or bring your own OIDC`);
    }
}
/** In deploy order. */
export const STACK_PARTS = ["access", "foundation", "identity", "runtime", "control-plane", "gateway", "slack"];
function checked(env) {
    const parsed = EnvironmentNameSchema.safeParse(env);
    if (!parsed.success)
        throw new Error(`invalid environment name ${JSON.stringify(env)}: ${parsed.error.issues[0]?.message ?? "invalid"}`);
    return parsed.data;
}
export function environmentStackName(env, part) {
    return `agentx-${checked(env)}-${part}`;
}
export function environmentSettingsPrefix(env) {
    return `/agentx/${checked(env)}/`;
}
export function environmentConnectorSecretPrefix(env) {
    return `agentx/${checked(env)}/connectors/`;
}
/**
 * The environment's DEDICATED GitHub webhook secret (a Secrets Manager secret the control-plane stack creates EMPTY; the owner puts the value with put-secret-value). Only the broker's
 * role reads it. The broker derives the name (DERIVED_BROKER_VARIABLES, variable GITHUB_WEBHOOK_SECRET_ID), the stack creates the secret under it and the CLI looks for it by it,
 * so the three cannot drift apart. Never a secret value: the name only.
 */
export function githubWebhookSecretName(env) {
    return `agentx/${checked(env)}/github-webhook-secret`;
}
/** Where a channel adapter's secrets live (`agentx/<env>/`, then `channel-adapter/<name>`): the broker derives it rather than being given it (ENV-ROOM). */
export function environmentChannelAdapterSecretPrefix(env) {
    return `agentx/${checked(env)}/`;
}
/**
 * What a named environment's Lambda functions can derive from its name, so that no environment variable has to carry it (a function's
 * variables, keys and values together, are held to 4 KB, and the broker's were over it). The infrastructure and the broker both take
 * these from here, so the value a resource is created with and the one the code looks for cannot drift apart.
 */
/** The CloudWatch namespace the environment's metrics are published in. */
export function environmentMetricsNamespace(env) {
    return `AgentX/${checked(env)}`;
}
/** The prefix of the environment's alarm names (`agentx-<env>-` plus the suffix). */
export function environmentAlarmPrefix(env) {
    return `agentx-${checked(env)}-`;
}
/** The runtime catalog the environment's project setup records are admitted under. */
export function environmentProjectSetupRuntimeCatalogId(env) {
    return `agentx-${checked(env)}-project-setup-runtime-v1`;
}
/** The runtime catalog the environment's end-to-end feature rounds are admitted under. */
export function environmentE2eFeatureRuntimeCatalogId(env) {
    return `agentx-${checked(env)}-e2e-mock-runtime-v1`;
}
/** ECR pull-through cache rule prefix for `env`'s access stack. */
export function environmentPullThroughPrefix(env) {
    return `agentx-${checked(env)}`;
}
/** The role CloudFormation assumes to deploy `env`'s stacks. */
export function environmentCloudFormationRoleName(env) {
    return `agentx-${checked(env)}-cloudformation`;
}
/** The role an operator assumes to run `agentx` against `env`. */
export function environmentOperatorRoleName(env) {
    return `agentx-${checked(env)}-operator`;
}
