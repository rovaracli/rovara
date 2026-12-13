/** Every customer role's name starts with this; the broker may assume nothing else (infra/lib/model-gateway.ts). */
export declare const BEDROCK_BYO_ROLE_PREFIX = "RovaraBedrockInvoke-";
/**
 * The customer's role: commercial partition only (the broker lives there), no path (the template makes none), the fixed prefix.
 * IAM role names are at most 64 characters.
 */
export declare const BEDROCK_BYO_ROLE_ARN: RegExp;
/** A commercial Region the customer's Bedrock runs in (GovCloud and China are other partitions: not offered). */
export declare const BEDROCK_BYO_REGION: RegExp;
/**
 * At most this many agent models per connection (each becomes up to three IAM resource ARNs in the template's 4,096-byte parameter, which stays the real bound: `bedrockSetupCommand` refuses a list that does not fit).
 * It was 8 while only Claude was offered; the agents may now use any maker's model on the company's own Bedrock (Converse), so a company's list is longer. A connection saved before has at most 8 and reads unchanged.
 */
export declare const BEDROCK_BYO_MODELS_MAX = 24;
/**
 * Slice 2 (the product route): the Bedrock models a company's tests may call besides its agents' Claude picks (any family through
 * Converse, Claude through either, Titan text embeddings through InvokeModel). At most this many, and at most BEDROCK_BYO_ALL_MODELS_MAX
 * different ids in all, so the template's 4,096-byte ARN parameter always holds.
 */
export declare const BEDROCK_PRODUCT_MODELS_MAX = 8;
export declare const BEDROCK_BYO_ALL_MODELS_MAX = 24;
/** Amazon Titan Text Embeddings (V1, V2): the embedding models the product route serves (their answer carries the token count). */
export declare const BEDROCK_EMBEDDING_ID: RegExp;
/** A region's inference-profile geographies (AWS system profile prefixes). `global.` is never one: global routing is off. */
export declare function geographiesOf(region: string): readonly string[];
/** `rvb-` + 40 hex characters (160 bits of the HMAC). AWS allows 2 to 1,224 characters of [\w+=,.@:/-]. */
export declare const BEDROCK_EXTERNAL_ID: RegExp;
export declare const BEDROCK_EXTERNAL_ID_PURPOSE = "rovara-bedrock-external-id/v1";
export interface BedrockConnection {
    scheme: "assume_role";
    roleArn: string;
    region: string;
    /** The agent's (Anthropic) model name to the Bedrock Claude id or system inference profile called for it: the allow-list. */
    models: Readonly<Record<string, string>>;
    /** Global cross-Region routing (`global.` profiles): data may leave the geography. Off unless the admin turns it on (DEC 238 Q3). */
    allowGlobal: boolean;
    /**
     * Slice 2: further Bedrock model ids (or system inference profiles of the Region's geography) the PRODUCT route may call: Claude
     * (also through Converse), any other family through Converse, and Titan text embeddings. They are in the role's IAM policy too.
     * Absent (every connection saved before slice 2): the product route may call only the agents' Claude picks (`models`).
     */
    productModels?: readonly string[];
}
/** The connection test's answer per model (bedrock-byo-sessions.ts). */
/**
 * `no_quota`: Bedrock throttled the check itself, which an account whose tokens-per-minute quota for the model is 0 does for every call. A busy account can be
 * throttled too, so it is shown as "no room right now", never as a fact about the account's quota. It never stops a connection (a later test can clear it).
 * `no_answer`: AWS did not answer the check (a 5xx or a failed call twice, or an answer that is not the expected one). It says nothing about the model; the
 * test can be run again. Added after the other words: a reader that does not know a word must show it in generic words (the Settings page does), and a
 * stored document that holds a word this release does not know is still read: the word reads as `no_answer` (knownBedrockChecks). Releases before
 * `no_answer` reject the whole document, which is why rollback-floors.json holds a floor for it.
 */
export declare const BEDROCK_MODEL_CHECKS: readonly ["ready", "not_enabled", "refused", "not_found", "no_quota", "unavailable", "no_answer"];
export type BedrockModelCheck = typeof BEDROCK_MODEL_CHECKS[number];
/** What Settings may show (nothing here is secret; the sealed connection is the same plus the scheme). */
export interface BedrockSummary {
    roleArn: string;
    region: string;
    models: Readonly<Record<string, string>>;
    allowGlobal: boolean;
    productModels?: readonly string[];
    /** Each model's state at the last connection test, and when that test ran. */
    checks: Readonly<Record<string, BedrockModelCheck>>;
    checkedAt: number;
}
/** Whether `id` may be called from `region`: in-Region, a profile of the Region's geography, or `global.` only when allowed. */
export declare function allowedBedrockModel(id: string, region: string, allowGlobal: boolean): boolean;
/**
 * Whether the product route may be given `id` (slice 2): a Claude id as for agents, a Titan text embedding model, or any other
 * family's model or system profile (never `global.` for those: only Claude's global profiles are offered, and only when allowed).
 */
export declare function allowedProductModel(id: string, region: string, allowGlobal: boolean): boolean;
/**
 * Whether a non-Claude id may be named as an AGENT model on the company's own Bedrock: a Converse id in the Region or a profile of the Region's geography, or a `global.` profile only when the admin allowed global routing.
 * The agent's name for it is the id itself (as Rovara's AI names its Converse models).
 */
export declare function allowedAgentConverseModel(id: string, region: string, allowGlobal: boolean): boolean;
/** Every Bedrock id the connection names: the agents' picks and the product models (one list for the IAM policy and the test). */
export declare function bedrockConnectionIds(c: Pick<BedrockConnection, "models" | "productModels">): string[];
/** The connection a company admin sends (connect or rotate), or undefined. */
export declare function parseBedrockConnect(text: string): BedrockConnection | undefined;
/** The canonical text sealed in the key store (the same connection always seals the same text; no productModels key when there are none). */
export declare function serializeBedrockConnection(c: BedrockConnection): string;
export declare function bedrockSummary(c: BedrockConnection, checks: Readonly<Record<string, BedrockModelCheck>>, checkedAt: number): BedrockSummary;
/** A summary with every state word this release does not know read as `no_answer` ("AWS did not answer, check again"): never a guess that a model works or fails. */
export declare function knownBedrockChecks(summary: BedrockSummary): BedrockSummary;
export declare function validBedrockSummary(v: unknown): v is BedrockSummary;
/**
 * The claim on a customer role, unique across every Rovara company of this install (DEC 238 Q5: a role already connected by
 * another company is refused). IAM role names are unique per account ignoring case and path, so the claim is the account and the
 * lower-cased name: `RovaraBedrockInvoke-X` and `rovarabedrockinvoke-x` are the same role.
 */
export declare function bedrockRoleClaim(roleArn: string): string;
/** What the external id's HMAC covers: sha256 of [purpose, install, company] (32 bytes, far under KMS's message limit). */
export declare function bedrockExternalIdMessage(iss: string, cid: string): Uint8Array;
export interface MacGenerator {
    generateMac(input: {
        KeyId: string;
        Message: Uint8Array;
    }): Promise<{
        Mac?: Uint8Array;
    }>;
}
/**
 * The company's external id, from the gateway's own KMS HMAC key (only the gateway's serving role may GenerateMac with it). The
 * key must never be deleted or replaced: every customer role's trust policy names the ids it makes. Cached per install and
 * company (the id never changes); a failure is never cached.
 */
export declare class BedrockExternalIds {
    #private;
    private readonly kms;
    private readonly keyId;
    constructor(kms: MacGenerator, keyId: string);
    of(iss: string, cid: string): Promise<string>;
}
/**
 * The IAM resources the customer's role may invoke for these models (least privilege, AWS's inference-profile prerequisites):
 *   in-Region model    arn:aws:bedrock:<region>::foundation-model/<id>
 *   `<geo>.` profile   the profile in <region> (any account: a system profile exists in the caller's own account only), plus the
 *                      foundation model in every Region of that geography
 *   `global.` profile  the profile, plus the foundation model in every Region and the Region-less ARN global routing uses
 */
export declare function bedrockResourceArns(c: Pick<BedrockConnection, "region" | "models" | "productModels">): string[];
/**
 * The CloudFormation template the company's AWS admin runs (docs/bedrock/rovara-bedrock-role.json is this, byte for byte; a test
 * holds them equal). It is served from the docs site (DEC 238 Q10), never from a public S3 bucket.
 */
export declare function bedrockRoleTemplate(): Record<string, unknown>;
/** The template file's exact text (2-space JSON and a final newline). */
export declare const bedrockRoleTemplateText: () => string;
/** Its SHA-256 (hex): the set-up command checks the downloaded file against it. */
export declare const bedrockRoleTemplateSha256: () => string;
/** A docs-site template URL: https, a plain path to a .json file, and never an S3 host (DEC 238 Q10). */
export declare function validTemplateUrl(url: unknown): url is string;
export interface BedrockSetupInput {
    templateUrl: string;
    brokerRoleArn: string;
    externalId: string;
    cid: string;
    region: string;
    models: Readonly<Record<string, string>>;
    allowGlobal: boolean;
    productModels?: readonly string[];
    /** A project's OWN role (slice 2): its own stack, never the company's (a command must not update the company's stack). */ project?: string;
}
/**
 * The set-up, run by the customer's AWS admin in AWS CloudShell (opened in their Region). CloudFormation's one-click quick-create
 * link only takes a template stored in Amazon S3 (checked in AWS's docs 2026-11-15), and DEC 238 Q10 rules out a public bucket,
 * so the one step is a single command: fetch the template from the docs site and deploy it with every parameter filled in.
 * Every value is checked first, so the command holds nothing a shell could read as more than one word.
 */
export declare function bedrockSetupCommand(input: BedrockSetupInput): {
    cloudShellUrl: string;
    command: string;
    stackName: string;
};
/**
 * Presets for the model picker: every Claude model Rovara's AI offers (agent-ai.ts ROVARA_AI_US_MODELS), on the system profile of
 * the chosen Region's geography (the first one, e.g. `eu.` from eu-west-1). Empty for a Region with no geography.
 */
export declare function bedrockModelPresets(region: string, rovaraModels: string): Record<string, string>;
