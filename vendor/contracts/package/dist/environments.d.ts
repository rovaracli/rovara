import { z } from "zod";
/** Lowercase letters, digits and single hyphens; starts with a letter; at most 20 characters. */
export declare const ENVIRONMENT_NAME_PATTERN: RegExp;
export declare const EnvironmentNameSchema: z.ZodString;
export declare const DEFAULT_ENVIRONMENT = "production";
/**
 * Throws if `env` cannot be used for a Cognito hosted UI domain prefix. Called both at synth time
 * (IdentityStack, so a bad name fails fast for a direct per-environment synth) and by
 * renderTemplate for any template containing a Cognito user pool domain (so a name that only the
 * once-synthesized placeholder template ever saw still gets checked before install, instead of
 * failing later at deploy).
 */
export declare function assertCognitoDomainSafe(env: string): void;
export type StackPart = "access" | "foundation" | "identity" | "control-plane" | "gateway" | "runtime" | "slack";
/** In deploy order. */
export declare const STACK_PARTS: readonly StackPart[];
export declare function environmentStackName(env: string, part: StackPart): string;
export declare function environmentSettingsPrefix(env: string): string;
export declare function environmentConnectorSecretPrefix(env: string): string;
/**
 * The environment's DEDICATED GitHub webhook secret (a Secrets Manager secret the control-plane stack creates EMPTY; the owner puts the value with put-secret-value). Only the broker's
 * role reads it. The broker derives the name (DERIVED_BROKER_VARIABLES, variable GITHUB_WEBHOOK_SECRET_ID), the stack creates the secret under it and the CLI looks for it by it,
 * so the three cannot drift apart. Never a secret value: the name only.
 */
export declare function githubWebhookSecretName(env: string): string;
/** Where a channel adapter's secrets live (`agentx/<env>/`, then `channel-adapter/<name>`): the broker derives it rather than being given it (ENV-ROOM). */
export declare function environmentChannelAdapterSecretPrefix(env: string): string;
/**
 * What a named environment's Lambda functions can derive from its name, so that no environment variable has to carry it (a function's
 * variables, keys and values together, are held to 4 KB, and the broker's were over it). The infrastructure and the broker both take
 * these from here, so the value a resource is created with and the one the code looks for cannot drift apart.
 */
/** The CloudWatch namespace the environment's metrics are published in. */
export declare function environmentMetricsNamespace(env: string): string;
/** The prefix of the environment's alarm names (`agentx-<env>-` plus the suffix). */
export declare function environmentAlarmPrefix(env: string): string;
/** The runtime catalog the environment's project setup records are admitted under. */
export declare function environmentProjectSetupRuntimeCatalogId(env: string): string;
/** The runtime catalog the environment's end-to-end feature rounds are admitted under. */
export declare function environmentE2eFeatureRuntimeCatalogId(env: string): string;
/** ECR pull-through cache rule prefix for `env`'s access stack. */
export declare function environmentPullThroughPrefix(env: string): string;
/** The role CloudFormation assumes to deploy `env`'s stacks. */
export declare function environmentCloudFormationRoleName(env: string): string;
/** The role an operator assumes to run `agentx` against `env`. */
export declare function environmentOperatorRoleName(env: string): string;
