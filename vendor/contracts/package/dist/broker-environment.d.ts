export { TEST_SERVICES_SETTING_VARIABLE, TEST_SERVICE_IMAGES_SETTING_VARIABLE } from "./settings/variables.js";
/** The variable the broker reads the dedicated GitHub webhook secret's name from (derived, DERIVED_BROKER_VARIABLES). */
export declare const GITHUB_WEBHOOK_SECRET_VARIABLE = "GITHUB_WEBHOOK_SECRET_ID";
/** The names the broker is given, as one variable. */
export declare const BROKER_NAMES_VARIABLE = "AGENTX_NAMES";
/** The constrained settings the broker is given, as one variable. */
export declare const BROKER_SETTINGS_VARIABLE = "AGENTX_SETTINGS";
/** The account the broker builds ARNs and queue URLs in (12 digits). The region is Lambda's own AWS_REGION. */
export declare const BROKER_ACCOUNT_VARIABLE = "AGENTX_ACCOUNT_ID";
/**
 * ENV-ROOM 2 (broker 4 KB, owner decision 2026-11-17): a named environment's AGENTX_NAMES is not in the function's environment at all. The control plane writes it to one SSM
 * String parameter (BROKER_NAMES_PARAMETER_VARIABLE names it; brokerNamesParameterName says which it must be) and gives the function the revision of what it wrote
 * (BROKER_NAMES_REVISION_VARIABLE). The parameter's value is `v1:<revision>:<the AGENTX_NAMES list>` (encodeBrokerNamesParameterPrefix, decodeBrokerNamesParameter).
 * The broker's handler (packages/broker/src/aws/broker-handler.ts) reads it before any broker module loads and refuses to start unless both revisions are the same, so a
 * function and a parameter from different deploys never run together. Only CloudFormation-generated names go there: they change only when the template replaces a resource,
 * and a name CloudFormation generates is never reused, so a stale one fails rather than pointing somewhere else. The settings (stack parameters an operator changes with
 * `agentx config set`) stay in AGENTX_SETTINGS: a change to them changes the function, so every running broker restarts with it. No secret is in the parameter.
 */
export declare const BROKER_NAMES_PARAMETER_VARIABLE = "AGENTX_NAMES_PARAMETER";
export declare const BROKER_NAMES_REVISION_VARIABLE = "AGENTX_NAMES_REVISION";
/** A revision: the sha256, in lowercase hex, of what the control plane writes (infra/lib/broker-names.ts). */
export declare const BROKER_NAMES_REVISION: RegExp;
/** The parameter a named environment's broker names are kept in. */
export declare function brokerNamesParameterName(env: string): string;
/** A Standard-tier String parameter's limit, which the parameter's worst case is held under (tests/contract/broker-names-parameter-infrastructure.test.ts). */
export declare const BROKER_NAMES_PARAMETER_MAX_BYTES = 4096;
/** What the control plane writes before the list: the format and the revision. */
export declare function encodeBrokerNamesParameterPrefix(revision: string): string;
/** The parameter's value, read: the revision it was written for and the AGENTX_NAMES list. Anything else is an error in fixed words, never a partial read. */
export declare function decodeBrokerNamesParameter(raw: string): {
    revision: string;
    list: string;
} | {
    error: string;
};
/**
 * How AGENTX_NAMES and AGENTX_SETTINGS are written: `code=value` pairs joined by commas (`ts=agentx-staging-table,ar=agentx-staging-bucket`). Lambda counts the JSON of the map, so a
 * quote inside a value costs two bytes; this form has none. The values hold no quote, comma, equals sign, brace, slash or space (the infrastructure refuses a parameter or a literal
 * that could), so nothing is escaped. Anything else is an error, never a partial read.
 */
export type BrokerListEntries = {
    entries: Array<[string, string]>;
} | {
    error: string;
};
export declare function decodeBrokerList(raw: string): BrokerListEntries;
export type BrokerNameKind = 
/** Used as it is. */
"name"
/** A queue's name; the variable gets its URL. */
 | "queueUrl"
/** A KMS key's id; the variable gets its ARN. */
 | "kmsKeyArn"
/** A state machine's name; the variable gets its ARN. */
 | "stateMachineArn"
/** A Lambda function's name; the variable gets its ARN (`arn:<partition>:lambda:<region>:<account>:function:<name>`). */
 | "lambdaFunctionArn"
/** A role's name, in the environment's role path (`/agentx/<env>/`, every role of a named environment's control plane); the variable gets its ARN. */
 | "roleArn"
/** An HTTP API's id; the variable gets the control plane's sign-in issuer (`https://<id>.execute-api.<region>.amazonaws.com/v1/auth`, or `<ROVARA_PUBLIC_API_URL>/v1/auth` where the install has a public address). */
 | "apiIssuer"
/** A dead-letter queue's name, which the health route lists under `label`; the variable gets the JSON of every such queue, `{ label: URL }`, in this table's order. */
 | "deadLetterQueue";
export interface BrokerNameSpec {
    /** The key in AGENTX_NAMES: two letters. */
    readonly code: string;
    /** The variable the broker's code reads the value as. */
    readonly variable: string;
    readonly kind: BrokerNameKind;
    /** For a dead-letter queue: how the health route names it. */
    readonly label?: string;
}
/**
 * Two-letter codes, each used once and never given a second meaning: a retired code is not reused. Retired: `pe` (PLAN_EVIDENCE_FUNCTION_NAME, never filled or read; flag audit 2026-12-10).
 */
export declare const BROKER_NAMES: {
    readonly stateTable: {
        readonly code: "ts";
        readonly variable: "STATE_TABLE_NAME";
        readonly kind: "name";
    };
    readonly artifactBucket: {
        readonly code: "ar";
        readonly variable: "ARTIFACT_BUCKET_NAME";
        readonly kind: "name";
    };
    /** PC2: the shared package cache bucket (infra/lib/package-cache.ts); absent on an install without it (the `package-cache` callback then answers "not available"). */
    readonly packageCacheBucket: {
        readonly code: "pc";
        readonly variable: "PACKAGE_CACHE_BUCKET_NAME";
        readonly kind: "name";
    };
    readonly signInTable: {
        readonly code: "st";
        readonly variable: "DEVELOPER_SIGNIN_TABLE_NAME";
        readonly kind: "name";
    };
    readonly identityFunction: {
        readonly code: "id";
        readonly variable: "DEVELOPER_IDENTITY_FUNCTION_ARN";
        readonly kind: "lambdaFunctionArn";
    };
    readonly slackThreadsTable: {
        readonly code: "sl";
        readonly variable: "SLACK_THREADS_TABLE_NAME";
        readonly kind: "name";
    };
    readonly turnRecordsTable: {
        readonly code: "tr";
        readonly variable: "TURN_RECORDS_TABLE_NAME";
        readonly kind: "name";
    };
    readonly slackRequestQueue: {
        readonly code: "sq";
        readonly variable: "SLACK_REQUEST_QUEUE_URL";
        readonly kind: "queueUrl";
    };
    readonly slackOrchestratorRole: {
        readonly code: "so";
        readonly variable: "SLACK_ORCHESTRATOR_ROLE_ARN";
        readonly kind: "roleArn";
    };
    readonly companySecretsRole: {
        readonly code: "cs";
        readonly variable: "COMPANY_SECRETS_ROLE_ARN";
        readonly kind: "roleArn";
    };
    readonly chatGptConnectionKey: {
        readonly code: "ck";
        readonly variable: "CHATGPT_CONNECTION_KEY_ARN";
        readonly kind: "kmsKeyArn";
    };
    readonly taskTokenKey: {
        readonly code: "kt";
        readonly variable: "TASK_TOKEN_KEY_ARN";
        readonly kind: "kmsKeyArn";
    };
    readonly policyHookKey: {
        readonly code: "kp";
        readonly variable: "POLICY_HOOK_KEY_ARN";
        readonly kind: "kmsKeyArn";
    };
    readonly provisionerStateMachine: {
        readonly code: "pv";
        readonly variable: "PROVISIONER_ARN";
        readonly kind: "stateMachineArn";
    };
    readonly deleterStateMachine: {
        readonly code: "dl";
        readonly variable: "DELETER_ARN";
        readonly kind: "stateMachineArn";
    };
    readonly signInApi: {
        readonly code: "ti";
        readonly variable: "DEVELOPER_TOKEN_ISSUER";
        readonly kind: "apiIssuer";
    };
    readonly dispatchDeadLetters: {
        readonly code: "dq";
        readonly variable: "HEALTH_DEAD_LETTER_QUEUES";
        readonly kind: "deadLetterQueue";
        readonly label: "dispatch";
    };
    readonly slackRequestDeadLetters: {
        readonly code: "sr";
        readonly variable: "HEALTH_DEAD_LETTER_QUEUES";
        readonly kind: "deadLetterQueue";
        readonly label: "slack-requests";
    };
    readonly developerNoticeDeadLetters: {
        readonly code: "dn";
        readonly variable: "HEALTH_DEAD_LETTER_QUEUES";
        readonly kind: "deadLetterQueue";
        readonly label: "developer-notices";
    };
    readonly developerNoticeStreamFailures: {
        readonly code: "ds";
        readonly variable: "HEALTH_DEAD_LETTER_QUEUES";
        readonly kind: "deadLetterQueue";
        readonly label: "developer-notice-stream";
    };
    readonly channelEventDeadLetters: {
        readonly code: "ce";
        readonly variable: "HEALTH_DEAD_LETTER_QUEUES";
        readonly kind: "deadLetterQueue";
        readonly label: "channel-events";
    };
};
export type BrokerNameKey = keyof typeof BROKER_NAMES;
/** What a setting's value may be: letters, digits and `. _ : / -`, at most 127 characters, or empty; the slash preserves OpenRouter IDs. */
export declare const BROKER_SETTING_VALUE: RegExp;
export interface BrokerSettingSpec {
    /** The key in AGENTX_SETTINGS: two letters. */
    readonly code: string;
    /** The variable the broker's code reads the value as. */
    readonly variable: string;
    /** The value is a host (with an optional port) and the variable gets its https origin, `https://<value>`; an empty value stays empty. Hosts stay bare; their https scheme is added here. */
    readonly httpsOrigin?: true;
    /**
     * DEC 254zg (a), 254zk (room in the broker's 4 KB): an on/off switch packed as one character, "1" or "0", which the variable gets as "enabled" or "disabled". Any other packed
     * value stops the broker (a flag read wrongly would turn a feature on or off without a word).
     */
    readonly switchFlag?: true;
}
/** A switch flag's packed value and the variable's value (BrokerSettingSpec.switchFlag). */
export declare const BROKER_SWITCH_FLAG_VALUES: Readonly<Record<string, "enabled" | "disabled">>;
/**
 * The broker's settings that are stack parameters already constrained to plain text (a Number, an AllowedValues list or an AllowedPattern without separators): the infrastructure
 * refuses any other. A free-text value (an issuer URL, JSON) does not belong here; it stays a variable of its own, or it is derived. Codes as in BROKER_NAMES: once each, never reused.
 */
export declare const BROKER_SETTINGS: import("./settings/derive.js").BrokerSettingsOf<readonly [import("./index.js").InstallRowOf<{
    readonly part: "access";
    readonly parameter: "PermissionsBoundaryArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:iam::[0-9]{12}:policy/.+$";
    };
    readonly default: "";
    readonly words: "Optional IAM boundary ARN; empty uses Rovara's default";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "access";
    readonly parameter: "OperatorPrincipalArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:iam::[0-9]{12}:(role|user)/.+$";
    };
    readonly default: "";
    readonly words: "Optional operator-role principal: one IAM role or user ARN. Empty trusts this account's own principals. A principal of another account also needs OperatorExternalId";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "access";
    readonly parameter: "OperatorExternalId";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^[\\w+=,.@:/-]{2,1224}$";
    };
    readonly default: "";
    readonly words: "The sts:ExternalId a principal of ANOTHER account must present to assume the operator role (required for one; unused for a principal of this account). Not a secret: it guards against a confused deputy";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "foundation";
    readonly parameter: "PermissionsBoundaryArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:iam::[0-9]{12}:policy/.+$";
    };
    readonly default: "";
    readonly words: "Optional IAM boundary ARN; empty uses Rovara's default";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "identity";
    readonly parameter: "SetupPageUrl";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "";
    readonly words: "The setup page's address while the install runs in the cloud; empty otherwise";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "identity";
    readonly parameter: "PermissionsBoundaryArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:iam::[0-9]{12}:policy/.+$";
    };
    readonly default: "";
    readonly words: "Optional IAM boundary ARN; empty uses Rovara's default";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "WorkerImageUri";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^.+@sha256:[a-f0-9]{64}$";
    };
    readonly default: "REQUIRED";
    readonly words: "Immutable private ECR linux/amd64 worker image URI";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "ExecutorImageUri";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^(none|.+@sha256:[a-f0-9]{64})$";
    };
    readonly default: "none";
    readonly words: "Immutable private ECR linux/amd64 browser executor image URI, or none";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "ModelProvider";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "amazon-bedrock";
    readonly words: "pi model provider identifier";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "ModelId";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "the model the coding worker uses";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
    readonly configKey: {
        readonly key: "models.worker";
        readonly order: 3;
        readonly description: "the model the coding worker uses";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "modelId";
        };
        readonly model: "worker";
        readonly docs: {
            readonly order: 3;
            readonly where: "stack parameter ModelId on agentx-<env>-runtime, and the settings";
            readonly default: "from init";
            readonly notes: "tested with one call first";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "E2eAgentModelId";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^(default|[A-Za-z0-9][A-Za-z0-9._:/-]{0,199})$";
    };
    readonly default: "default";
    readonly words: "the AI model that navigates your app in browser checks: default (Rovara's recommendation) or a model id Rovara can use with your provider";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 1;
    readonly carriedBy: readonly ["operator-kept"];
    readonly configKey: {
        readonly key: "models.e2eAgent";
        readonly order: 4;
        readonly description: "the AI model that navigates your app in browser checks: default (Rovara's recommendation) or a model id Rovara can use with your provider";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "e2eAgentModel";
        };
        readonly defaultValue: "default";
        readonly e2eAgentModel: true;
        readonly docs: {
            readonly order: 4;
            readonly where: "stack parameter E2eAgentModelId on agentx-<env>-runtime";
            readonly default: "default";
            readonly notes: "the AI model that navigates your app in browser checks: `default` is Rovara's recommendation; any other value must be a model Rovara can use with your provider and region (for Bedrock, a `us.` or `global.` inference profile id; `us.` keeps your app's pages in US data centers, `global.` may process them outside the US). No test call is made here: a model is proved by its driving test before AI navigation runs with it. Changing it asks for a new setup approval";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "ModelFallback";
    readonly also: readonly [{
        readonly part: "slack";
        readonly parameter: "ModelFallback";
    }];
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^(none|[A-Za-z0-9][A-Za-z0-9._:-]{0,79})$";
    };
    readonly default: "none";
    readonly words: "the Bedrock model the coding worker, orchestrator and classifier run on when their provider's key secret is missing: none (no fallback; the call fails by name) or a Bedrock model id";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 2;
    readonly carriedBy: readonly ["operator-kept"];
    readonly configKey: {
        readonly key: "models.fallback";
        readonly order: 5;
        readonly description: "the Bedrock model the coding worker, orchestrator and classifier run on when their provider's key secret is missing: none (no fallback; the call fails by name) or a Bedrock model id";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "fallbackModel";
        };
        readonly defaultValue: "none";
        readonly fallbackModel: true;
        readonly docs: {
            readonly order: 5;
            readonly where: "stack parameter ModelFallback on agentx-<env>-runtime and agentx-<env>-slack";
            readonly default: "none";
            readonly notes: "the Bedrock model the coding worker, the orchestrator and the classifier run on when their provider's key secret is missing: `none` (no fallback: the call fails by name) or a Bedrock model id of Rovara's model catalog, tested with one call before it is set. It sets both stacks, one after the other, after one yes. When a fallback runs, the task page (for the worker) and the Slack reply (for the orchestrator) say which model ran and why; the classifier and router only log it";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "PromptCacheRetention";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["short", "long"];
    };
    readonly default: "long";
    readonly words: "Bedrock prompt-cache retention mode used by pi";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["none"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "OpenRouterSecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw OpenRouter API key";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly kept: 3;
    readonly carriedBy: readonly ["settings-models", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "AnthropicSecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw Anthropic API key";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "OpenAISecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw OpenAI API key";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "OpenRouterProviders";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^[a-z0-9][a-z0-9_/-]{0,79}(,[a-z0-9][a-z0-9_/-]{0,79})*$";
    };
    readonly default: "";
    readonly words: "Optional comma-separated OpenRouter provider allowlist; fallbacks are disabled";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "runtime";
    readonly parameter: "PermissionsBoundaryArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:iam::[0-9]{12}:policy/.+$";
    };
    readonly default: "";
    readonly words: "Optional IAM boundary ARN; empty uses Rovara's default";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "OidcIssuer";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The OidcIssuer parameter of the control-plane stack";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "OidcAudience";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The OidcAudience parameter of the control-plane stack";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CallbackSigningKey";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "Random secret used to scope and authenticate worker callbacks";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
    readonly secret: true;
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "AdminClaim";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "cognito:groups";
    readonly words: "The AdminClaim parameter of the control-plane stack";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "AdminValues";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "[\"agentx-admin\"]";
    readonly words: "JSON string array of claim values that grant Rovara administrator access";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "GitHubAppCredentialRef";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "github-agentx-sdlc";
    readonly words: "The GitHubAppCredentialRef parameter of the control-plane stack";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "GitHubAppId";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "";
    readonly words: "GitHub App id; empty reads it from the private-key secret's appId";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers", "deployed-stack"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "GitHubAppPrivateKeySecretArn";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "Complete Secrets Manager ARN containing the GitHub App private key PEM";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "SlackTeamId";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^[TE][A-Z0-9]{2,31}$";
    };
    readonly default: "";
    readonly words: "The Slack workspace (team) ID this environment serves; Slack sign-in is refused while it is empty";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 35;
    readonly packed: {
        readonly key: "slackTeamId";
        readonly code: "tm";
        readonly variable: "SLACK_TEAM_ID";
        readonly order: 7;
    };
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperSignInSlack";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["enabled", "disabled"];
    };
    readonly default: "disabled";
    readonly words: "enabled: developers may sign in with Slack; disabled: they may not";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 36;
    readonly packed: {
        readonly key: "signInSlack";
        readonly code: "ss";
        readonly variable: "DEVELOPER_SIGNIN_SLACK";
        readonly order: 8;
    };
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperOidcIssuer";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^https://\\S+$";
    };
    readonly default: "";
    readonly words: "Company OIDC issuer URL for developer sign-in; empty turns company sign-in off";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 38;
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperOidcClientId";
    readonly type: {
        readonly kind: "text";
        readonly max: 256;
    };
    readonly default: "";
    readonly words: "Client ID of the company OIDC app for developer sign-in";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 39;
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperOidcRequiredClaim";
    readonly type: {
        readonly kind: "text";
        readonly max: 128;
    };
    readonly default: "";
    readonly words: "Claim a company sign-in must carry, for example groups; empty for none";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 40;
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperOidcRequiredValues";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^\\[.*\\]$";
    };
    readonly default: "[]";
    readonly words: "JSON string array; the required claim must contain one of these values";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 41;
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperOidcDisplayName";
    readonly type: {
        readonly kind: "text";
        readonly max: 40;
    };
    readonly default: "Company sign-in";
    readonly words: "Name on the company sign-in button, for example Okta";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 42;
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperSignInSlackSince";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^[0-9]{1,12}$";
    };
    readonly default: "0";
    readonly words: "When Slack sign-in was last turned on, in epoch seconds; Slack sessions started before it are refused";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 37;
    readonly packed: {
        readonly key: "signInSlackSince";
        readonly code: "sn";
        readonly variable: "DEVELOPER_SIGNIN_SLACK_SINCE";
        readonly order: 9;
    };
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperOidcSince";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^[0-9]{1,12}$";
    };
    readonly default: "0";
    readonly words: "When company sign-in was last turned on, in epoch seconds; company sessions started before it are refused";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 43;
    readonly packed: {
        readonly key: "oidcSince";
        readonly code: "os";
        readonly variable: "DEVELOPER_OIDC_SINCE";
        readonly order: 10;
    };
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "TaskPeopleChangesEnabled";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["true", "false"];
    };
    readonly default: "false";
    readonly words: "Whether task people role changes are enabled in this environment";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 8;
    readonly packed: {
        readonly key: "taskPeopleChanges";
        readonly code: "tc";
        readonly variable: "AGENTX_TASK_PEOPLE_CHANGES_ENABLED";
        readonly order: 3;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly rollout: {
        readonly dueBy: "S1 cut 2";
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "WorkflowDependenciesEnabled";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["true", "false"];
    };
    readonly default: "false";
    readonly words: "Whether bounded serial task work breakdowns are enabled in this environment";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 12;
    readonly packed: {
        readonly key: "workflowDependencies";
        readonly code: "wd";
        readonly variable: "AGENTX_WORKFLOW_DEPENDENCIES_ENABLED";
        readonly order: 6;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly rollout: {
        readonly dueBy: "owner decision (F1 does not decide it)";
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "McpConfirmElicitation";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["enabled", "disabled"];
    };
    readonly default: "enabled";
    readonly words: "enabled: an admin may confirm a change from an AI tool in the tool's own pop-up; disabled: only the Slack Confirm button or the CLI";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 7;
    readonly packed: {
        readonly key: "mcpConfirmElicitation";
        readonly code: "mc";
        readonly variable: "MCP_CONFIRM_ELICITATION";
        readonly order: 13;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly configKey: {
        readonly key: "mcp.confirmElicitation";
        readonly order: 25;
        readonly description: "enabled: an admin may confirm a change from an AI tool in the tool's own pop-up; disabled: only the Slack Confirm button or the CLI";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "oneOf";
            readonly values: readonly ["enabled", "disabled"];
        };
        readonly defaultValue: "enabled";
        readonly docs: {
            readonly order: 26;
            readonly where: "stack parameter McpConfirmElicitation on agentx-<env>-control-plane";
            readonly default: "enabled";
            readonly notes: "enabled or disabled; disabled leaves only the Slack Confirm button or the CLI to confirm an admin change";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperSignInGithub";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["enabled", "disabled"];
    };
    readonly default: "disabled";
    readonly words: "enabled: developers may sign in with GitHub (only with company sign-in on); disabled: they may not";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 44;
    readonly packed: {
        readonly key: "signInGithub";
        readonly code: "gh";
        readonly variable: "DEVELOPER_SIGNIN_GITHUB";
        readonly order: 11;
    };
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperGithubClientId";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^[A-Za-z0-9._-]{0,64}$";
    };
    readonly default: "";
    readonly words: "Client ID of the GitHub OAuth app for developer sign-in";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 45;
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DeveloperGithubSince";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^[0-9]{1,12}$";
    };
    readonly default: "0";
    readonly words: "When GitHub sign-in was last turned on, in epoch seconds; GitHub sessions started before it are refused";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 46;
    readonly packed: {
        readonly key: "githubSince";
        readonly code: "gs";
        readonly variable: "DEVELOPER_GITHUB_SINCE";
        readonly order: 12;
    };
    readonly carriedBy: readonly ["ssm-sign-in", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "SlackMemberWorkspaceLimit";
    readonly type: {
        readonly kind: "int";
        readonly min: 1;
    };
    readonly default: "3";
    readonly words: "the most workspaces one person may have open";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 5;
    readonly packed: {
        readonly key: "memberWorkspaceLimit";
        readonly code: "ml";
        readonly variable: "SLACK_MEMBER_WORKSPACE_LIMIT";
        readonly order: 1;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly unit: "count";
    readonly loosens: "higher";
    readonly configKey: {
        readonly key: "limits.workspacesPerMember";
        readonly order: 8;
        readonly description: "the most workspaces one person may have open";
        readonly target: {
            readonly kind: "control-plane-setting";
            readonly field: "perPerson";
        };
        readonly validator: {
            readonly kind: "wholeNumber";
            readonly min: 1;
            readonly max: 50;
        };
        readonly defaultValue: "3";
        readonly docs: {
            readonly order: 8;
            readonly where: "control-plane setting WORKSPACE_LIMITS.perPerson (install-time default SlackMemberWorkspaceLimit)";
            readonly default: "3";
            readonly notes: "1 to 50; changes through the admin change path, with the admin sign-in (`agentx --env <env> login --admin`)";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "SlackOrganizationWorkspaceLimit";
    readonly type: {
        readonly kind: "int";
        readonly min: 1;
    };
    readonly default: "20";
    readonly words: "the most workspaces the whole organization may have open";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 6;
    readonly packed: {
        readonly key: "organizationWorkspaceLimit";
        readonly code: "ol";
        readonly variable: "SLACK_ORGANIZATION_WORKSPACE_LIMIT";
        readonly order: 2;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly unit: "count";
    readonly loosens: "higher";
    readonly configKey: {
        readonly key: "limits.workspacesPerOrg";
        readonly order: 9;
        readonly description: "the most workspaces the whole organization may have open";
        readonly target: {
            readonly kind: "control-plane-setting";
            readonly field: "perOrganization";
        };
        readonly validator: {
            readonly kind: "wholeNumber";
            readonly min: 1;
            readonly max: 1000;
        };
        readonly defaultValue: "20";
        readonly docs: {
            readonly order: 9;
            readonly where: "control-plane setting WORKSPACE_LIMITS.perOrganization (install-time default SlackOrganizationWorkspaceLimit)";
            readonly default: "20";
            readonly notes: "1 to 1000; changes through the admin change path, with the admin sign-in";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "BudgetMonthlyUsd";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^(0|[1-9][0-9]{0,6})$";
    };
    readonly default: "0";
    readonly words: "the monthly AWS budget in whole US dollars; 0 for none";
    readonly class: "operator";
    readonly declaredIn: "named";
    readonly kept: 1;
    readonly carriedBy: readonly ["answers", "operator-kept"];
    readonly configKey: {
        readonly key: "budget.monthlyUsd";
        readonly order: 14;
        readonly description: "the monthly AWS budget in whole US dollars; 0 for none";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "wholeNumber";
            readonly min: 0;
            readonly max: 1000000;
        };
        readonly defaultValue: "0";
        readonly docs: {
            readonly order: 14;
            readonly where: "stack parameter BudgetMonthlyUsd on agentx-<env>-control-plane";
            readonly default: "0";
            readonly notes: "0 for none";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "BudgetScope";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["tag", "account"];
    };
    readonly default: "tag";
    readonly words: "tag: costs tagged agentx:env for this environment; account: the whole account";
    readonly class: "operator";
    readonly declaredIn: "named";
    readonly kept: 2;
    readonly carriedBy: readonly ["answers", "operator-kept"];
    readonly configKey: {
        readonly key: "budget.scope";
        readonly order: 15;
        readonly description: "tag: costs tagged agentx:env for this environment; account: the whole account";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "oneOf";
            readonly values: readonly ["tag", "account"];
        };
        readonly defaultValue: "tag";
        readonly docs: {
            readonly order: 15;
            readonly where: "stack parameter BudgetScope on agentx-<env>-control-plane";
            readonly default: "tag";
            readonly notes: "tag or account";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "SlackAppPostedMessages";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["accept", "ignore"];
    };
    readonly default: "accept";
    readonly words: "accept: answer mentions a person posts through another app; ignore: only typed mentions";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 3;
    readonly carriedBy: readonly ["answers", "operator-kept"];
    readonly configKey: {
        readonly key: "slack.appPostedMessages";
        readonly order: 11;
        readonly description: "accept: answer mentions a person posts through another app; ignore: only typed mentions";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "oneOf";
            readonly values: readonly ["accept", "ignore"];
        };
        readonly defaultValue: "accept";
        readonly docs: {
            readonly order: 11;
            readonly where: "stack parameter SlackAppPostedMessages on agentx-<env>-control-plane";
            readonly default: "accept";
            readonly notes: "accept or ignore";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "SlackThreadTurnsPerMinute";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^([1-9]|[1-5][0-9]|60)$";
    };
    readonly default: "6";
    readonly words: "the most requests one Slack thread may start in a minute";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 4;
    readonly carriedBy: readonly ["operator-kept"];
    readonly unit: "count";
    readonly loosens: "higher";
    readonly configKey: {
        readonly key: "limits.threadTurnsPerMinute";
        readonly order: 10;
        readonly description: "the most requests one Slack thread may start in a minute";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "wholeNumber";
            readonly min: 1;
            readonly max: 60;
        };
        readonly defaultValue: "6";
        readonly docs: {
            readonly order: 10;
            readonly where: "stack parameter SlackThreadTurnsPerMinute on agentx-<env>-control-plane";
            readonly default: "6";
            readonly notes: "1 to 60";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "ChannelAdapters";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["enabled", "disabled"];
    };
    readonly default: "disabled";
    readonly words: "enabled: administrators can register channel adapters (WhatsApp and others) and the channel API takes their signed requests; disabled: none";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 13;
    readonly packed: {
        readonly key: "channelAdapters";
        readonly code: "ca";
        readonly variable: "CHANNEL_ADAPTERS";
        readonly order: 27;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly rollout: {
        readonly dueBy: "owner decision (F1 does not decide it)";
    };
    readonly configKey: {
        readonly key: "channels.adapters";
        readonly order: 16;
        readonly description: "enabled: administrators can register channel adapters (WhatsApp and others) and the channel API takes their signed requests; disabled: none";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "oneOf";
            readonly values: readonly ["enabled", "disabled"];
        };
        readonly defaultValue: "disabled";
        readonly docs: {
            readonly order: 16;
            readonly where: "stack parameter ChannelAdapters on agentx-<env>-control-plane";
            readonly default: "disabled";
            readonly notes: "enabled or disabled; enabled lets administrators register channel adapters (named environments only)";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "SlackViaChannel";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["enabled", "disabled"];
    };
    readonly default: "disabled";
    readonly words: "enabled: Slack goes through the channel API as the built-in Slack adapter; disabled: Slack's own path, as before";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 14;
    readonly carriedBy: readonly ["operator-kept"];
    readonly rollout: {
        readonly dueBy: "owner decision (F1 does not decide it)";
    };
    readonly configKey: {
        readonly key: "slack.viaChannel";
        readonly order: 17;
        readonly description: "enabled: Slack goes through the channel API as the built-in Slack adapter; disabled: Slack's own path, as before";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "oneOf";
            readonly values: readonly ["enabled", "disabled"];
        };
        readonly defaultValue: "disabled";
        readonly docs: {
            readonly order: 17;
            readonly where: "stack parameter SlackViaChannel on agentx-<env>-control-plane";
            readonly default: "disabled";
            readonly notes: "enabled or disabled; enabled routes Slack through the channel API as the built-in Slack adapter (named environments only). Switch it off once the channel queues are empty";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreTaskSafetyCapUsd";
    readonly type: {
        readonly kind: "text";
        readonly max: 4;
        readonly pattern: "^([1-9][0-9]{0,2}|1000)$";
    };
    readonly default: "50";
    readonly words: "Core engine per-task safety ceiling in whole USD, from 1 to 1000 (a net only: a task's own limit comes from its estimate)";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 15;
    readonly packed: {
        readonly key: "coreTaskSafetyCap";
        readonly code: "tg";
        readonly variable: "ROVARA_CORE_TASK_SAFETY_CAP_USD";
        readonly order: 14;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly unit: "usd";
    readonly loosens: "higher";
    readonly failClosed: true;
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreCompanyEmergencyStop";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["off", "on"];
    };
    readonly default: "off";
    readonly words: "Staff-only emergency stop: on stops every company on this install from starting new work or model runs; off (the default) is normal. Not a company setting";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 16;
    readonly packed: {
        readonly key: "coreEmergencyStop";
        readonly code: "es";
        readonly variable: "ROVARA_CORE_EMERGENCY_STOP";
        readonly order: 15;
    };
    readonly carriedBy: readonly ["operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CorePolicyHook";
    readonly type: {
        readonly kind: "text";
        readonly max: 532;
        readonly pattern: "^[ -~]*$";
    };
    readonly default: "";
    readonly words: "Optional policy-hook settings JSON; empty disables the hook";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 17;
    readonly carriedBy: readonly ["operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreLessons";
    readonly type: {
        readonly kind: "text";
        readonly max: 64;
        readonly pattern: "^(off|on|on:org_[0-9a-z]{20}(:org_[0-9a-z]{20})?)$";
    };
    readonly default: "off";
    readonly words: "Core lessons switch, default off";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 18;
    readonly packed: {
        readonly key: "coreLessons";
        readonly code: "cl";
        readonly variable: "ROVARA_CORE_LESSONS";
        readonly order: 16;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly rollout: {
        readonly dueBy: "R4";
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreSystemRuns";
    readonly type: {
        readonly kind: "text";
        readonly max: 64;
        readonly pattern: "^(off|on|on:org_[0-9a-z]{20}(:org_[0-9a-z]{20})?)$";
    };
    readonly default: "off";
    readonly words: "Core system-started runs (Rovara's own setup re-check and nightly check): off (the default), on, or on:<company id>[:<company id>]. Also enables the hourly upkeep-night schedule";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 19;
    readonly packed: {
        readonly key: "coreSystemRuns";
        readonly code: "sy";
        readonly variable: "ROVARA_CORE_SYSTEM_RUNS";
        readonly order: 17;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly rollout: {
        readonly dueBy: "owner decision (F1 does not decide it)";
    };
}>, import("./index.js").InstallRowOf<{
    readonly key: "core.outboxStreamRelay";
    readonly part: "control-plane";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["on"];
    };
    readonly default: "on";
    readonly words: "The core's outbox stream relay is on for the broker and the dispatcher, so a run is stopped at its cap (a constant the template writes, not a parameter).";
    readonly class: "internal";
    readonly declaredIn: "neither";
    readonly packed: {
        readonly key: "coreOutboxStreamRelay";
        readonly code: "rl";
        readonly variable: "ROVARA_CORE_OUTBOX_STREAM_RELAY";
        readonly order: 18;
    };
    readonly carriedBy: readonly ["none"];
}>, import("./index.js").InstallRowOf<{
    readonly key: "core.designReview";
    readonly part: "control-plane";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["1"];
    };
    readonly default: "1";
    readonly words: "The design review stage exists on this install, for the broker (a constant the template writes, not a parameter); each company and project still choose whether it runs.";
    readonly class: "internal";
    readonly declaredIn: "neither";
    readonly packed: {
        readonly key: "coreDesignReview";
        readonly code: "dr";
        readonly variable: "DESIGN_REVIEW_ENABLED";
        readonly order: 35;
    };
    readonly carriedBy: readonly ["none"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreModelGatewayHost";
    readonly type: {
        readonly kind: "text";
        readonly max: 56;
        readonly pattern: "^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+(:[1-9][0-9]{0,4})?)?$";
    };
    readonly default: "";
    readonly words: "the Cloud model gateway's https origin the core engine's agents call AI through (no path or credentials); empty (the default, or none) leaves the core engine refusing work. Set coreEngine.agentModel too";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 20;
    readonly packed: {
        readonly key: "coreModelGateway";
        readonly code: "gw";
        readonly variable: "ROVARA_CORE_MODEL_GATEWAY_URL";
        readonly order: 20;
        readonly httpsOrigin: true;
    };
    readonly carriedBy: readonly ["answers", "operator-kept"];
    readonly configKey: {
        readonly key: "coreEngine.modelGatewayUrl";
        readonly order: 18;
        readonly description: "the Cloud model gateway's https origin the core engine's agents call AI through (no path or credentials); empty (the default, or none) leaves the core engine refusing work. Set coreEngine.agentModel too";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "coreModelGatewayUrl";
        };
        readonly defaultValue: "";
        readonly corePairedWith: "coreEngine.agentModel";
        readonly shown: "coreModelGatewayUrl";
        readonly docs: {
            readonly order: 18;
            readonly where: "stack parameter CoreModelGatewayHost on agentx-<env>-control-plane";
            readonly default: "empty";
            readonly notes: "empty (or none), or the Cloud model gateway's https origin, with no user name, password, path, query or fragment and a host of at most 56 characters (the stack holds the host); the core engine's agents call AI through it. Needs `coreEngine.agentModel` too: with either empty the core engine refuses work by name. Kept across upgrades (named environments only)";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreAgentModel";
    readonly type: {
        readonly kind: "text";
        readonly max: 127;
        readonly pattern: "^([a-z0-9][a-z0-9._:-]{0,63}|[a-z0-9][a-z0-9._-]{0,62}/[a-z0-9][a-z0-9._-]{0,62})?$";
    };
    readonly default: "";
    readonly words: "the model every core engine step runs on through the model gateway: an Anthropic model id, such as claude-sonnet-4-6, or any model the gateway offers (checked live), such as zai.glm-5; empty (the default, or none) leaves the core engine refusing work. Set coreEngine.modelGatewayUrl too";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 21;
    readonly packed: {
        readonly key: "coreAgentModel";
        readonly code: "am";
        readonly variable: "ROVARA_CORE_AGENT_MODEL";
        readonly order: 21;
    };
    readonly carriedBy: readonly ["answers", "operator-kept"];
    readonly configKey: {
        readonly key: "coreEngine.agentModel";
        readonly order: 19;
        readonly description: "the model every core engine step runs on through the model gateway: an Anthropic model id, such as claude-sonnet-4-6, or any model the gateway offers (checked live), such as zai.glm-5; empty (the default, or none) leaves the core engine refusing work. Set coreEngine.modelGatewayUrl too";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "coreAgentModel";
        };
        readonly defaultValue: "";
        readonly gatewayOffered: true;
        readonly corePairedWith: "coreEngine.modelGatewayUrl";
        readonly docs: {
            readonly order: 19;
            readonly where: "stack parameter CoreAgentModel on agentx-<env>-control-plane";
            readonly default: "empty";
            readonly notes: "empty (or none), an Anthropic model id this Rovara knows, such as claude-sonnet-4-6 (not a Bedrock `us.anthropic.` id), or any model the Cloud model gateway offers, by its exact id, such as zai.glm-5 (checked live against the gateway's offered models for your company before any deploy: needs the admin sign-in and `coreEngine.modelGatewayUrl` set first; fails closed); every core engine step runs on it through the gateway. Needs `coreEngine.modelGatewayUrl` too. Kept across upgrades (named environments only)";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "TestServices";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["1", "0"];
    };
    readonly default: "1";
    readonly words: "Test services: 1 on (the default), 0 off";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 22;
    readonly packed: {
        readonly key: "testServices";
        readonly code: "td";
        readonly variable: "ROVARA_TEST_SERVICES";
        readonly order: 22;
    };
    readonly carriedBy: readonly ["operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "TestServiceImages";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["none", "mirrored"];
    };
    readonly default: "none";
    readonly words: "none (the default): this install's workers do not run test services; mirrored: the five starter image copies were made and checked (scripts/test-services-mirror.ts --verify), so workers pull them at boot and run test services";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 23;
    readonly packed: {
        readonly key: "testServiceImages";
        readonly code: "ti";
        readonly variable: "ROVARA_TEST_SERVICES_HOSTED_IMAGES";
        readonly order: 24;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly rollout: {
        readonly dueBy: "owner decision (F1 does not decide it)";
    };
    readonly configKey: {
        readonly key: "testServices.images";
        readonly order: 20;
        readonly description: "none (the default): this install's workers do not run test services; mirrored: the five starter image copies were made and checked (scripts/test-services-mirror.ts --verify), so workers pull them at boot and run test services";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "oneOf";
            readonly values: readonly ["none", "mirrored"];
        };
        readonly defaultValue: "none";
        readonly docs: {
            readonly order: 20;
            readonly where: "stack parameter TestServiceImages on agentx-<env>-control-plane";
            readonly default: "none";
            readonly notes: "none or mirrored; mirrored only once the five test service starter copies are in this install's ECR repositories and checked by digest (scripts/test-services-mirror.ts). Until then hosted test services stay \"not available here\" (named environments only)";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "SavedEnvironments";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["0", "1"];
    };
    readonly default: "0";
    readonly words: "on: enable saved environment images after the control plane publishes all three image roles and the registry template; off (the default): keep saved environments disabled";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 24;
    readonly packed: {
        readonly key: "savedEnvironments";
        readonly code: "sv";
        readonly variable: "ROVARA_SAVED_ENVIRONMENTS";
        readonly order: 23;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly rollout: {
        readonly dueBy: "owner decision (F1 does not decide it)";
    };
    readonly configKey: {
        readonly key: "savedEnvironments.switch";
        readonly order: 21;
        readonly description: "on: enable saved environment images after the control plane publishes all three image roles and the registry template; off (the default): keep saved environments disabled";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "savedEnvSwitch";
        };
        readonly defaultValue: "0";
        readonly shown: "savedEnvSwitch";
        readonly docs: {
            readonly order: 21;
            readonly where: "stack parameter SavedEnvironments on agentx-<env>-control-plane";
            readonly default: "off";
            readonly notes: "off or on; on turns on saved environment images, refused unless the control plane publishes all five SavedEnv* registry outputs (deploy agentx-<env>-access, then agentx-<env>-control-plane, first)";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreAnswersModel";
    readonly type: {
        readonly kind: "text";
        readonly max: 39;
        readonly pattern: "^(claude-[a-z0-9][a-z0-9.-]{0,31})?$";
    };
    readonly default: "";
    readonly words: "the model the hosted Just answer and the start-box classifier run on through the model gateway (not coding tasks, which keep coreEngine.agentModel): an Anthropic model id, such as claude-haiku-5-5; empty (the default, or none) uses coreEngine.agentModel, as before";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 29;
    readonly packed: {
        readonly key: "coreAnswersModel";
        readonly code: "aa";
        readonly variable: "ROVARA_CORE_ANSWERS_MODEL";
        readonly order: 25;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly configKey: {
        readonly key: "coreEngine.answersModel";
        readonly order: 23;
        readonly description: "the model the hosted Just answer and the start-box classifier run on through the model gateway (not coding tasks, which keep coreEngine.agentModel): an Anthropic model id, such as claude-haiku-5-5; empty (the default, or none) uses coreEngine.agentModel, as before";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "coreAnswersModel";
        };
        readonly defaultValue: "";
        readonly docs: {
            readonly order: 23;
            readonly where: "stack parameter CoreAnswersModel on agentx-<env>-control-plane";
            readonly default: "empty";
            readonly notes: "empty (or none: the hosted Just answer and the start-box classifier run on `coreEngine.agentModel`, exactly as before), or an Anthropic model id this Rovara knows, such as claude-haiku-5-5 (not a Bedrock `us.anthropic.` id, and not a model other than Claude: the answers run on the company's own Anthropic account). Only the hosted answers and the classifier use it; coding tasks and every other core step keep `coreEngine.agentModel`. Needs the gateway set (`coreEngine.modelGatewayUrl` and `coreEngine.agentModel`); alone it does nothing, and a value the answers path cannot use leaves answers \"not set up\" rather than falling back. Kept across upgrades (named environments only)";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreLearningModel";
    readonly type: {
        readonly kind: "text";
        readonly max: 39;
        readonly pattern: "^(claude-[a-z0-9][a-z0-9.-]{0,31})?$";
    };
    readonly default: "";
    readonly words: "the model the hosted lessons learn with (the reflector and the judges) through the model gateway, on the company's own Anthropic account (not coding tasks, which keep coreEngine.agentModel): an Anthropic model id, such as claude-haiku-5-5; empty (the default, or none) uses claude-haiku-5-5; a company may choose its own in its AI settings, which wins for that company";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 30;
    readonly packed: {
        readonly key: "coreLearningModel";
        readonly code: "lm";
        readonly variable: "ROVARA_CORE_LEARNING_MODEL";
        readonly order: 26;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly configKey: {
        readonly key: "coreEngine.learningModel";
        readonly order: 24;
        readonly description: "the model the hosted lessons learn with (the reflector and the judges) through the model gateway, on the company's own Anthropic account (not coding tasks, which keep coreEngine.agentModel): an Anthropic model id, such as claude-haiku-5-5; empty (the default, or none) uses claude-haiku-5-5; a company may choose its own in its AI settings, which wins for that company";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "coreLearningModel";
        };
        readonly defaultValue: "";
        readonly docs: {
            readonly order: 24;
            readonly where: "stack parameter CoreLearningModel on agentx-<env>-control-plane";
            readonly default: "empty";
            readonly notes: "empty (or none: the hosted lessons learn with claude-haiku-5-5, Claude Haiku 5.5), or an Anthropic model id this Rovara knows, such as claude-sonnet-5-5 (not a Bedrock `us.anthropic.` id, and not a model other than Claude: lessons learn on the company's own Anthropic account, inside its caps). It is the install default: a company's owners or admins may choose their own learning model in the company's AI settings, which wins for that company. Only the lessons' learning calls use it, never `coreEngine.agentModel`, so lessons learn even while the agent model is a non-Claude model such as zai.glm-5. Needs the gateway set (`coreEngine.modelGatewayUrl` and `coreEngine.agentModel`). Kept across upgrades (named environments only)";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreAttentionEmail";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["off", "on"];
    };
    readonly default: "off";
    readonly words: "Attention email (web task channel C8). off (the default): no email is sent, no unsubscribe route is served and no sender function exists; on: people with no chat are told by email from CoreAttentionEmailSender";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 26;
    readonly packed: {
        readonly key: "coreAttentionEmail";
        readonly code: "ae";
        readonly variable: "ROVARA_ATTENTION_EMAIL";
        readonly order: 29;
    };
    readonly carriedBy: readonly ["operator-kept"];
    readonly rollout: {
        readonly dueBy: "owner decision (F1 does not decide it)";
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreAttentionEmailHost";
    readonly type: {
        readonly kind: "text";
        readonly max: 56;
        readonly pattern: "^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+(:[1-9][0-9]{0,4})?)?$";
    };
    readonly default: "";
    readonly words: "The web app's host (no scheme, path or credentials), where the attention email's links point; empty keeps the attention email off";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 27;
    readonly packed: {
        readonly key: "webAppOrigin";
        readonly code: "wo";
        readonly variable: "WEB_APP_ORIGIN";
        readonly order: 34;
        readonly httpsOrigin: true;
    };
    readonly carriedBy: readonly ["operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CoreAttentionEmailSender";
    readonly type: {
        readonly kind: "text";
        readonly max: 254;
        readonly pattern: "^$|^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,252}\\.[A-Za-z]{2,63}$";
    };
    readonly default: "";
    readonly words: "The verified Amazon SES email identity (one address, with no default configuration set) that sends attention email";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 28;
    readonly carriedBy: readonly ["operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "PrivateSubnetIds";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "Comma-separated private subnet IDs of the foundation VPC";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "SessionManagerSecurityGroupId";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The foundation's session manager security group";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "DispatcherSecurityGroupId";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The foundation's dispatcher security group";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "WorkspaceKmsKeyArn";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The foundation's workspace volume KMS key";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "Ec2WorkerInstanceRoleArn";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The EC2 workers' instance role";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "Ec2WorkerLaunchTemplateId";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The EC2 workers' launch template";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "Ec2WorkerSubnets";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The EC2 workers' availabilityZone=subnetId pairs";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "WorkerSandboxEgress";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["bridge", "gateway"];
    };
    readonly default: "bridge";
    readonly words: "bridge (the default): task sandboxes and devcontainers reach the internet through the worker host's own network, as before; gateway: the commands the agent runs (shell, setup, checks, install steps, the dev container's own processes) sit on an internal network whose only exit is the host's egress gateway (the install's DNS list applies, raw IP connections and the push-capable registries are refused, S3 is refused unless a project lifts a bucket); a worker whose gateway cannot start does not boot. The image build steps of a dev container (Dockerfile RUN, features) and the end-to-end verifier's build commands go out the same way, and Docker's default bridge is walled. The Docker daemon's own build fetches (`ADD <url>`, a `FROM` base image, a dev container's features) and the host's own image pulls go through the gateway's daemon proxy: only names the install's DNS list allows, no raw addresses, no S3 buckets (packages/worker/ec2/README.md, Sandbox egress gateway). Not covered: what the install's DNS list allows (github.com push, Slack and Atlassian web APIs, a project's additions and lifted S3 buckets) and Rovara's own services. Takes effect for workers booted after the change (named environments only)";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 25;
    readonly carriedBy: readonly ["operator-kept"];
    readonly configKey: {
        readonly key: "workerSandboxEgress";
        readonly order: 22;
        readonly description: "bridge (the default): task sandboxes and devcontainers reach the internet through the worker host's own network, as before; gateway: the commands the agent runs (shell, setup, checks, install steps, the dev container's own processes) sit on an internal network whose only exit is the host's egress gateway (the install's DNS list applies, raw IP connections and the push-capable registries are refused, S3 is refused unless a project lifts a bucket); a worker whose gateway cannot start does not boot. The image build steps of a dev container (Dockerfile RUN, features) and the end-to-end verifier's build commands go out the same way, and Docker's default bridge is walled. The Docker daemon's own build fetches (`ADD <url>`, a `FROM` base image, a dev container's features) and the host's own image pulls go through the gateway's daemon proxy: only names the install's DNS list allows, no raw addresses, no S3 buckets (packages/worker/ec2/README.md, Sandbox egress gateway). Not covered: what the install's DNS list allows (github.com push, Slack and Atlassian web APIs, a project's additions and lifted S3 buckets) and Rovara's own services. Takes effect for workers booted after the change (named environments only)";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "oneOf";
            readonly values: readonly ["bridge", "gateway"];
        };
        readonly defaultValue: "bridge";
        readonly docs: {
            readonly order: 22;
            readonly where: "stack parameter WorkerSandboxEgress on agentx-<env>-control-plane";
            readonly default: "bridge";
            readonly notes: "bridge or gateway; gateway walls task sandboxes and devcontainers behind the worker egress gateway (workers booted after the change; a worker whose gateway cannot start fails its boot)";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "NatEgressAddresses";
    readonly type: {
        readonly kind: "text";
        readonly max: 64;
        readonly pattern: "^((?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(?:\\.(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])){3}(,(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(?:\\.(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])){3}){0,3})?$";
    };
    readonly default: "";
    readonly words: "The foundation's NAT gateway Elastic IPs, comma-separated: the addresses Rovara's machines connect from. Empty on an install whose foundation does not output them yet.";
    readonly class: "internal";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "OpenRouterSecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw OpenRouter API key";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly kept: 47;
    readonly carriedBy: readonly ["settings-models", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "AnthropicSecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw Anthropic API key";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "OpenAISecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw OpenAI API key";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "PermissionsBoundaryArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:iam::[0-9]{12}:policy/.+$";
    };
    readonly default: "";
    readonly words: "Optional IAM boundary ARN; empty uses Rovara's default";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "OrchestratorImageUri";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^.+@sha256:[a-f0-9]{64}$";
    };
    readonly default: "REQUIRED";
    readonly words: "Immutable private ECR linux/amd64 Slack orchestrator image URI";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "OrchestratorImageRepositoryName";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^(?:\\{\\{output:access\\.PullThroughPrefix\\}\\}/)?[a-z0-9]+(?:[._-][a-z0-9]+)*(?:/[a-z0-9]+(?:[._-][a-z0-9]+)*)*$";
    };
    readonly default: "REQUIRED";
    readonly words: "ECR repository containing the selected Slack image";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "TaskRoleArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^arn:aws(-[^:]+)?:iam::[0-9]{12}:role/.+$";
    };
    readonly default: "REQUIRED";
    readonly words: "SlackOrchestratorTaskRoleArn output of AgentXControlPlane";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "ControlPlaneUrl";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^https://.+$";
    };
    readonly default: "REQUIRED";
    readonly words: "The ControlPlaneUrl parameter of the slack stack";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "SlackRequestQueueUrl";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^https://sqs\\..+\\.fifo$";
    };
    readonly default: "REQUIRED";
    readonly words: "The SlackRequestQueueUrl parameter of the slack stack";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "ChannelRequestQueueUrl";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^https://sqs\\..+\\.fifo$";
    };
    readonly default: "";
    readonly words: "The ChannelRequestQueueUrl parameter of the slack stack";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly kept: 35;
    readonly carriedBy: readonly ["control-plane-outputs", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "ChannelEventQueueUrl";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^https://sqs\\..+$";
    };
    readonly default: "";
    readonly words: "The ChannelEventQueueUrl parameter of the slack stack";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly kept: 36;
    readonly carriedBy: readonly ["control-plane-outputs", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "SlackAdapterCommandsUrl";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^https://.+$";
    };
    readonly default: "";
    readonly words: "The SlackAdapterCommandsUrl parameter of the slack stack";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly kept: 37;
    readonly carriedBy: readonly ["control-plane-outputs", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "SlackAdapterSecretName";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^agentx/[a-z0-9-]+/channel-adapter/slack$";
    };
    readonly default: "";
    readonly words: "The SlackAdapterSecretName parameter of the slack stack";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly kept: 38;
    readonly carriedBy: readonly ["control-plane-outputs", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "SlackThreadsTableName";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The SlackThreadsTableName parameter of the slack stack";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "SlackCompanyStateTableName";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^[A-Za-z0-9_.-]{3,255}$";
    };
    readonly default: "";
    readonly words: "SlackCompanyStateTableName output of the control plane (Slack company mode)";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["control-plane-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "SlackCompanyTeamId";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^T[A-Z0-9]{2,31}$";
    };
    readonly default: "";
    readonly words: "SlackCompanyTeamId output of the control plane (Slack company mode)";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["control-plane-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "ThreadSessionBucketName";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The ThreadSessionBucketName parameter of the slack stack";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "TurnRecordsTableName";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "TurnRecordsTableName output of AgentXControlPlane";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "SlackSecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^arn:aws(-[^:]+)?:secretsmanager:.+$";
    };
    readonly default: "REQUIRED";
    readonly words: "The SlackSecretArn parameter of the slack stack";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "VpcId";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The VpcId parameter of the slack stack";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "PrivateSubnetIds";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "Private subnets with NAT egress, such as AgentXProductionFoundation's PrivateSubnetIds";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "OpenRouterSecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw OpenRouter API key";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly kept: 34;
    readonly carriedBy: readonly ["settings-models", "operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "AnthropicSecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw Anthropic API key";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "OpenAISecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw OpenAI API key";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "OpenRouterProviders";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^[a-z0-9][a-z0-9_/-]{0,79}(,[a-z0-9][a-z0-9_/-]{0,79})*$";
    };
    readonly default: "";
    readonly words: "Optional comma-separated OpenRouter provider allowlist; fallbacks are disabled";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "GateClassifierProvider";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["amazon-bedrock", "openrouter", "anthropic", "openai"];
    };
    readonly default: "amazon-bedrock";
    readonly words: "The GateClassifierProvider parameter of the slack stack";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "ModelProvider";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "amazon-bedrock";
    readonly words: "The ModelProvider parameter of the slack stack";
    readonly class: "answer";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "ModelId";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "us.anthropic.claude-sonnet-4-6";
    readonly words: "the model the Slack orchestrator uses";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
    readonly configKey: {
        readonly key: "models.orchestrator";
        readonly order: 1;
        readonly description: "the model the Slack orchestrator uses";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "modelId";
        };
        readonly model: "orchestrator";
        readonly docs: {
            readonly order: 1;
            readonly where: "stack parameter ModelId on agentx-<env>-slack, and the settings";
            readonly default: "from init";
            readonly notes: "tested with one call first";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "GateClassifierModelId";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "us.anthropic.claude-haiku-4-5-20251001-v1:0";
    readonly words: "the model the gate classifier uses";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["settings-models"];
    readonly configKey: {
        readonly key: "models.classifier";
        readonly order: 2;
        readonly description: "the model the gate classifier uses";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "modelId";
        };
        readonly model: "classifier";
        readonly docs: {
            readonly order: 2;
            readonly where: "stack parameter GateClassifierModelId on agentx-<env>-slack, and the settings";
            readonly default: "from init";
            readonly notes: "tested with one call first";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "OperatorAlertsTopicArn";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "The environment's alert topic, the control plane's OperatorAlertsTopicArn output";
    readonly class: "internal";
    readonly declaredIn: "both";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "SlowTurnMinutes";
    readonly type: {
        readonly kind: "int";
        readonly min: 1;
        readonly max: 60;
    };
    readonly default: "5";
    readonly words: "a turn slower than this many minutes raises the SlowTurns alarm";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 1;
    readonly carriedBy: readonly ["operator-kept"];
    readonly unit: "minutes";
    readonly configKey: {
        readonly key: "alerts.slowTurnMinutes";
        readonly order: 13;
        readonly description: "a turn slower than this many minutes raises the SlowTurns alarm";
        readonly target: {
            readonly kind: "stack-parameter";
        };
        readonly validator: {
            readonly kind: "wholeNumber";
            readonly min: 1;
            readonly max: 60;
        };
        readonly defaultValue: "5";
        readonly docs: {
            readonly order: 13;
            readonly where: "stack parameter SlowTurnMinutes on agentx-<env>-slack";
            readonly default: "5";
            readonly notes: "1 to 60";
        };
    };
}>, import("./index.js").InstallRowOf<{
    readonly part: "slack";
    readonly parameter: "PermissionsBoundaryArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:iam::[0-9]{12}:policy/.+$";
    };
    readonly default: "";
    readonly words: "Optional IAM boundary ARN; empty uses Rovara's default";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "PublicApiUrl";
    readonly type: {
        readonly kind: "text";
        readonly max: 72;
        readonly pattern: "^(https://[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+)?$";
    };
    readonly default: "";
    readonly words: "The control plane API's permanent public address, an https origin such as https://api.example.com with no path (empty, the default: the API's own execute-api host). Setting or changing it on a running install changes its token issuer";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 48;
    readonly packed: {
        readonly key: "publicApiUrl";
        readonly code: "pu";
        readonly variable: "ROVARA_PUBLIC_API_URL";
        readonly order: 32;
        readonly httpsOrigin: true;
    };
    readonly carriedBy: readonly ["operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "BrokerMemoryMb";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["512", "1024", "1536", "1769", "2048"];
    };
    readonly default: "512";
    readonly words: "The broker function's memory in MB (512, 1024, 1536, 1769 or 2048; the default, 512, is today's size). Lambda gives CPU in proportion to memory, so more memory makes each request faster and costs more per second";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 49;
    readonly carriedBy: readonly ["operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "BrokerSdkTracing";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["true", "false"];
    };
    readonly default: "false";
    readonly words: "true: the broker records each of its DynamoDB and S3 calls as an X-Ray subsegment, so a trace shows where a request's time went; false (the default): nothing is recorded and nothing changes";
    readonly class: "operator";
    readonly declaredIn: "both";
    readonly kept: 50;
    readonly packed: {
        readonly key: "brokerSdkTracing";
        readonly code: "bt";
        readonly variable: "ROVARA_BROKER_SDK_TRACING";
        readonly order: 33;
    };
    readonly carriedBy: readonly ["operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "foundation";
    readonly parameter: "PublicApiUrl";
    readonly type: {
        readonly kind: "text";
        readonly max: 72;
        readonly pattern: "^(https://[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+)?$";
    };
    readonly default: "";
    readonly words: "The control plane API's permanent public address (the same value as the control plane's), allowed on the DNS firewall so workers and the Slack orchestrator can reach the control plane there; empty (the default): none";
    readonly class: "operator";
    readonly declaredIn: "named";
    readonly kept: 48;
    readonly carriedBy: readonly ["operator-kept"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CanarySessionPlacementEnvironment";
    readonly type: {
        readonly kind: "text";
        readonly pattern: string;
    };
    readonly default: "";
    readonly words: string;
    readonly class: "operator";
    readonly declaredIn: "legacy";
    readonly carriedBy: readonly ["none"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CanarySessionPerson";
    readonly type: {
        readonly kind: "text";
        readonly pattern: string;
    };
    readonly default: "";
    readonly words: string;
    readonly class: "operator";
    readonly declaredIn: "legacy";
    readonly carriedBy: readonly ["none"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CanarySessionCompany";
    readonly type: {
        readonly kind: "text";
        readonly pattern: string;
    };
    readonly default: "";
    readonly words: string;
    readonly class: "operator";
    readonly declaredIn: "legacy";
    readonly carriedBy: readonly ["none"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "control-plane";
    readonly parameter: "CanarySessionStepRoleName";
    readonly type: {
        readonly kind: "text";
        readonly pattern: string;
    };
    readonly default: "";
    readonly words: string;
    readonly class: "operator";
    readonly declaredIn: "legacy";
    readonly carriedBy: readonly ["none"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "GatewayImageUri";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^.+@sha256:[a-f0-9]{64}$";
    };
    readonly default: "REQUIRED";
    readonly words: "Immutable private ECR linux/amd64 Model Gateway image URI";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "GatewayImageRepositoryName";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^(?:\\{\\{output:access\\.PullThroughPrefix\\}\\}/)?[a-z0-9]+(?:[._-][a-z0-9]+)*(?:/[a-z0-9]+(?:[._-][a-z0-9]+)*)*$";
    };
    readonly default: "REQUIRED";
    readonly words: "ECR repository containing the selected Model Gateway image";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "VpcId";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "Foundation VPC ID where the Model Gateway runs";
    readonly class: "internal";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "PrivateSubnetIds";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "Foundation private subnets with NAT egress";
    readonly class: "internal";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "CodeUrl";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^https://[^\\s/]+(?:/[^\\s]*)?$";
    };
    readonly default: "REQUIRED";
    readonly words: "Control plane URL whose /v1/auth/.well-known/jwks.json the gateway trusts";
    readonly class: "internal";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "CodeTaskKeyIds";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^[A-Za-z0-9_-]{16}(?:,[A-Za-z0-9_-]{16})?$";
    };
    readonly default: "REQUIRED";
    readonly words: "Comma-separated task-token JWKS key IDs published by the control plane";
    readonly class: "internal";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "OperatorAlertsTopicArn";
    readonly type: {
        readonly kind: "text";
    };
    readonly default: "REQUIRED";
    readonly words: "Operator alerts SNS topic ARN output of the control plane stack";
    readonly class: "internal";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["stack-outputs"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "DefaultCompanyCapMicros";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^[1-9][0-9]{0,11}$";
    };
    readonly default: "100000000";
    readonly words: "Default monthly spend cap in micro-dollars for standalone installs (default $100)";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "StandaloneProvider";
    readonly type: {
        readonly kind: "choice";
        readonly values: readonly ["bedrock", "anthropic", "openai", "openrouter"];
    };
    readonly default: "bedrock";
    readonly words: "Primary AI provider for the self-hosted Model Gateway";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "CertificateArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:acm:[a-z0-9-]+:[0-9]{12}:certificate/[0-9a-f-]+$";
    };
    readonly default: "";
    readonly words: "Optional ACM certificate ARN for the gateway ALB HTTPS listener; empty generates a per-install internal certificate";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "GatewayHost";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$";
    };
    readonly default: "";
    readonly words: "Optional custom gateway hostname; empty uses the gateway HTTP API hostname";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "OpenRouterSecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw OpenRouter API key";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "AnthropicSecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw Anthropic API key";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "OpenAISecretArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:secretsmanager:[a-z0-9-]+:[0-9]{12}:secret:[A-Za-z0-9/_+=.@-]+$";
    };
    readonly default: "";
    readonly words: "Optional Secrets Manager ARN containing the raw OpenAI API key";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["settings-models"];
}>, import("./index.js").InstallRowOf<{
    readonly part: "gateway";
    readonly parameter: "PermissionsBoundaryArn";
    readonly type: {
        readonly kind: "text";
        readonly pattern: "^$|^arn:aws[a-z-]*:iam::[0-9]{12}:policy/.+$";
    };
    readonly default: "";
    readonly words: "Optional IAM boundary ARN; empty uses Rovara's default";
    readonly class: "answer";
    readonly declaredIn: "named";
    readonly carriedBy: readonly ["answers"];
}>, import("./index.js").InstallRowOf<{
    readonly key: "install.layout";
    readonly part: "control-plane";
    readonly type: {
        readonly kind: "text";
        readonly max: 127;
    };
    readonly default: "";
    readonly words: "Which layout the install's names follow (a literal the legacy template writes; a named environment never sets it).";
    readonly class: "internal";
    readonly declaredIn: "neither";
    readonly packed: {
        readonly key: "installLayout";
        readonly code: "ly";
        readonly variable: "AGENTX_INSTALL_LAYOUT";
        readonly order: 31;
    };
    readonly carriedBy: readonly ["none"];
}>]>;
/** DEC 254z-amend3: the values of the TestServices stack parameter. "1" is on (the default); "0" is the owner's opt-out. The broker reads anything but exactly "0" as on. */
export declare const TEST_SERVICES_PARAMETER_VALUES: readonly ["1", "0"];
export declare const TEST_SERVICES_PARAMETER_DEFAULT = "1";
/** DEC 254zm: the values of the TestServiceImages stack parameter. `none` (the default): Code's workers do not run test services. `mirrored`: the operator copied and checked the five starter images (scripts/test-services-mirror.ts). */
export declare const TEST_SERVICE_IMAGES_PARAMETER_VALUES: readonly ["none", "mirrored"];
export declare const TEST_SERVICE_IMAGES_PARAMETER_DEFAULT = "none";
/** L4-SE: hosted saved environments stay off until their registry roles are provisioned. */
export declare const SAVED_ENVIRONMENTS_PARAMETER = "SavedEnvironments";
export declare const SAVED_ENVIRONMENTS_PARAMETER_DEFAULT = "0";
export declare const SAVED_ENVIRONMENTS_PARAMETER_VALUES: readonly ["0", "1"];
export type BrokerSettingKey = keyof typeof BROKER_SETTINGS;
/**
 * A variable the broker builds from the environment's name:
 *  - `text`: a string the name decides;
 *  - `queueUrl`: the URL of a queue with a fixed name (built with the region and the account).
 */
export type DerivedBrokerVariable = {
    readonly variable: string;
    readonly kind: "text";
    readonly value: (env: string) => string;
    readonly legacy?: true;
} | {
    readonly variable: string;
    readonly kind: "queueUrl";
    readonly queueName: (env: string) => string;
    readonly legacy?: true;
};
/**
 * #1149: the legacy install (production, the un-named template) packs its broker's names and settings as a named environment does, with AGENTX_ENV=production, but its resources
 * are not named the way a named environment's are. So its broker derives only the variables marked `legacy`: those whose derivation for "production" is exactly the value the
 * legacy install has always passed (infra/lib/broker-names.ts checks it at synthesis), and (#1148) what the core engine brought there under the same fixed names: its dispatch and
 * lessons queues, the attention email's sender and the company reads. Every other derived variable is either passed whole by the legacy template or not set at all.
 */
export declare const LEGACY_INSTALL_LAYOUT = "legacy";
/** Every variable the broker derives. The infrastructure checks, at synthesis, that each `text` value is the one it would have passed (infra/lib/broker-names.ts). */
export declare const DERIVED_BROKER_VARIABLES: readonly DerivedBrokerVariable[];
