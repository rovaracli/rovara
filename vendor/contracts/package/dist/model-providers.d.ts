/** Every model provider an installation can configure for a role or approve for a project. */
export declare const MODEL_PROVIDERS: readonly ["amazon-bedrock", "openrouter", "anthropic", "openai"];
export type ModelProvider = (typeof MODEL_PROVIDERS)[number];
/** A Secrets Manager secret ARN. Keyed providers' secrets are referenced only by ARN, never by value. */
export declare const SECRET_ARN_PATTERN: RegExp;
/** The longest secret ARN: a secret name is at most 512 characters, plus the partition, region,
 * account and the 7-character suffix. Bounds what each ARN adds to EC2 user data (#223). */
export declare const SECRET_ARN_MAX_LENGTH = 640;
/**
 * Providers whose API key an administrator stores in Secrets Manager (specs 032 and 054). Each row
 * names everything that carries the secret's ARN, so init, deploy, the stacks, the worker boot and
 * doctor stay in step. The secret's value is the raw key. OpenRouter's names predate the table and
 * stay as they are, because deployed stacks and saved answers use them.
 */
export declare const KEYED_MODEL_PROVIDERS: {
    readonly openrouter: {
        readonly label: "OpenRouter";
        /** Init's own secret: agentx/<env>/<secretName>. */
        readonly secretName: "openrouter";
        /** The process environment variable holding the ARN. */
        readonly secretArnVariable: "AGENTX_OPENROUTER_SECRET_ARN";
        /** The CloudFormation parameter holding the ARN, in the control-plane, runtime, Slack and eval stacks. */
        readonly stackParameter: "OpenRouterSecretArn";
        /** The CDK id prefix of the stack's condition and read policy. */
        readonly constructPrefix: "OpenRouter";
        /** The key of WORKER_SETTING_PARAMETERS holding the ARN for workers. */
        readonly workerSetting: "openRouterSecretArn";
        /** The CLI flag stem: --<flag>-key-file, --<flag>-key-env, --<flag>-secret-arn. */
        readonly flag: "openrouter";
        /** Where an administrator makes a key. */
        readonly keysUrl: "openrouter.ai/settings/keys";
    };
    readonly anthropic: {
        readonly label: "Anthropic";
        readonly secretName: "anthropic";
        readonly secretArnVariable: "AGENTX_ANTHROPIC_SECRET_ARN";
        readonly stackParameter: "AnthropicSecretArn";
        readonly constructPrefix: "Anthropic";
        readonly workerSetting: "anthropicSecretArn";
        readonly flag: "anthropic";
        readonly keysUrl: "console.anthropic.com/settings/keys";
    };
    readonly openai: {
        readonly label: "OpenAI";
        readonly secretName: "openai";
        readonly secretArnVariable: "AGENTX_OPENAI_SECRET_ARN";
        readonly stackParameter: "OpenAISecretArn";
        readonly constructPrefix: "OpenAI";
        readonly workerSetting: "openaiSecretArn";
        readonly flag: "openai";
        readonly keysUrl: "platform.openai.com/api-keys";
    };
};
export type KeyedModelProvider = keyof typeof KEYED_MODEL_PROVIDERS;
export declare const KEYED_PROVIDER_IDS: KeyedModelProvider[];
export declare function isKeyedModelProvider(provider: string | undefined): provider is KeyedModelProvider;
/** The secret init creates for a keyed provider's key: agentx/<env>/<name>. */
export declare function keyedProviderSecretName(env: string, provider: KeyedModelProvider): string;
/**
 * The model a coding role runs on when its provider's key secret is missing (Task 4.10D, MODEL3). It is a choice and never a default: `none` (or an unset setting) means no fallback, and
 * the call fails by name. Otherwise it is the id of a Bedrock model of the pinned catalog, at most 80 characters of a shell-safe alphabet, so it can travel as a boot variable.
 */
export declare const MODEL_FALLBACK_NONE = "none";
export declare const MODEL_FALLBACK_MAX_LENGTH = 80;
export declare const MODEL_FALLBACK_PATTERN: RegExp;
/** The setting's shape: `none` or an id of that alphabet. Whether the id is in the catalog is for the code that has the catalog to say. */
export declare const MODEL_FALLBACK_SETTING_PATTERN: RegExp;
