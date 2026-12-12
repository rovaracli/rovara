import { z } from "zod";
import { type E2EModelFailureClass } from "./e2e-model-failure-classes.js";
import type { ModelSelectionSchema } from "./models.js";
import { ModelIdentifierSchema, ThinkingLevelSchema, type ModelCompanySchema } from "./models.js";
/**
 * The last single-call check of a project model (Task 4.10D, MODEL1), written by the CLI when a project revision is registered. `ok`: it answered. `failed`: the check found something about
 * the model itself (not found, not in the catalog, the key refused, a Bedrock quota of 0), named by `class`. `unchecked`: the check could not tell (a throttle, an outage, unreachable, the
 * caller's own access); `class` says why, and the first use checks it again. `acceptedReason` is the administrator's reason for registering a failed model anyway
 * (`--accept-unchecked-model`); who accepted it is the registration's own record. Never a message, a signal or provider text. Absent on a model nobody has checked.
 */
export declare const ModelCheckRecordSchema: z.ZodObject<{
    status: z.ZodEnum<{
        ok: "ok";
        failed: "failed";
        unchecked: "unchecked";
    }>;
    class: z.ZodOptional<z.ZodEnum<{
        unknown: "unknown";
        "limit-or-rate-limited": "limit-or-rate-limited";
        "key-rejected": "key-rejected";
        "model-not-found": "model-not-found";
        unreachable: "unreachable";
        "request-rejected": "request-rejected";
        "provider-outage": "provider-outage";
        "secret-unreadable": "secret-unreadable";
        "not-in-catalog": "not-in-catalog";
    }>>;
    checkedAt: z.ZodString;
    acceptedReason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ModelCheckRecord = z.infer<typeof ModelCheckRecordSchema>;
export declare const ModelRefSchema: z.ZodObject<{
    provider: z.ZodString;
    modelId: z.ZodString;
    thinkingLevel: z.ZodOptional<z.ZodEnum<{
        off: "off";
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
        xhigh: "xhigh";
    }>>;
    label: z.ZodOptional<z.ZodString>;
    lastCheck: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            ok: "ok";
            failed: "failed";
            unchecked: "unchecked";
        }>;
        class: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            "limit-or-rate-limited": "limit-or-rate-limited";
            "key-rejected": "key-rejected";
            "model-not-found": "model-not-found";
            unreachable: "unreachable";
            "request-rejected": "request-rejected";
            "provider-outage": "provider-outage";
            "secret-unreadable": "secret-unreadable";
            "not-in-catalog": "not-in-catalog";
        }>>;
        checkedAt: z.ZodString;
        acceptedReason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const ProjectModelsSchema: z.ZodObject<{
    default: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
        label: z.ZodOptional<z.ZodString>;
        lastCheck: z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                ok: "ok";
                failed: "failed";
                unchecked: "unchecked";
            }>;
            class: z.ZodOptional<z.ZodEnum<{
                unknown: "unknown";
                "limit-or-rate-limited": "limit-or-rate-limited";
                "key-rejected": "key-rejected";
                "model-not-found": "model-not-found";
                unreachable: "unreachable";
                "request-rejected": "request-rejected";
                "provider-outage": "provider-outage";
                "secret-unreadable": "secret-unreadable";
                "not-in-catalog": "not-in-catalog";
            }>>;
            checkedAt: z.ZodString;
            acceptedReason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    approved: z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
        label: z.ZodOptional<z.ZodString>;
        lastCheck: z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                ok: "ok";
                failed: "failed";
                unchecked: "unchecked";
            }>;
            class: z.ZodOptional<z.ZodEnum<{
                unknown: "unknown";
                "limit-or-rate-limited": "limit-or-rate-limited";
                "key-rejected": "key-rejected";
                "model-not-found": "model-not-found";
                unreachable: "unreachable";
                "request-rejected": "request-rejected";
                "provider-outage": "provider-outage";
                "secret-unreadable": "secret-unreadable";
                "not-in-catalog": "not-in-catalog";
            }>>;
            checkedAt: z.ZodString;
            acceptedReason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const ProjectModelOptionsSchema: z.ZodObject<{
    projectName: z.ZodString;
    approved: z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
        label: z.ZodOptional<z.ZodString>;
        lastCheck: z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                ok: "ok";
                failed: "failed";
                unchecked: "unchecked";
            }>;
            class: z.ZodOptional<z.ZodEnum<{
                unknown: "unknown";
                "limit-or-rate-limited": "limit-or-rate-limited";
                "key-rejected": "key-rejected";
                "model-not-found": "model-not-found";
                unreachable: "unreachable";
                "request-rejected": "request-rejected";
                "provider-outage": "provider-outage";
                "secret-unreadable": "secret-unreadable";
                "not-in-catalog": "not-in-catalog";
            }>>;
            checkedAt: z.ZodString;
            acceptedReason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    current: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
        label: z.ZodOptional<z.ZodString>;
        lastCheck: z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                ok: "ok";
                failed: "failed";
                unchecked: "unchecked";
            }>;
            class: z.ZodOptional<z.ZodEnum<{
                unknown: "unknown";
                "limit-or-rate-limited": "limit-or-rate-limited";
                "key-rejected": "key-rejected";
                "model-not-found": "model-not-found";
                unreachable: "unreachable";
                "request-rejected": "request-rejected";
                "provider-outage": "provider-outage";
                "secret-unreadable": "secret-unreadable";
                "not-in-catalog": "not-in-catalog";
            }>>;
            checkedAt: z.ZodString;
            acceptedReason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    source: z.ZodEnum<{
        default: "default";
        selection: "selection";
    }>;
}, z.core.$strict>;
export declare const ProjectModelSelectionRequestSchema: z.ZodObject<{
    provider: z.ZodString;
    modelId: z.ZodString;
}, z.core.$strict>;
export type ThinkingLevel = z.infer<typeof ThinkingLevelSchema>;
export type ModelSelection = z.infer<typeof ModelSelectionSchema>;
export type ModelIdentifier = z.infer<typeof ModelIdentifierSchema>;
export type ModelRef = z.infer<typeof ModelRefSchema>;
export type ProjectModels = z.infer<typeof ProjectModelsSchema>;
export type ProjectModelOptions = z.infer<typeof ProjectModelOptionsSchema>;
export declare function modelKey(model: ModelIdentifier): string;
export type ModelCompany = z.infer<typeof ModelCompanySchema>;
/**
 * The geographies Amazon Bedrock's cross-region inference profiles put in front of a model id (`jp.anthropic.claude-opus-5`). One closed list, checked against the pinned catalog by a contract test:
 * a prefix missing here would let a forbidden model, a "different model" rule or a price miss the same model on another geography.
 */
export declare const BEDROCK_REGION_PREFIXES: readonly ["us-gov", "us", "eu", "apac", "global", "au", "jp", "in", "ca"];
/** The model makers whose ids Bedrock lists without a geography (`anthropic.claude-opus-5`, `deepseek.v3.2`), as the pinned catalog names them. */
export declare const BEDROCK_VENDOR_PREFIXES: readonly ["ai21", "amazon", "anthropic", "cohere", "deepseek", "google", "luma", "meta", "minimax", "mistral", "moonshot", "moonshotai", "nvidia", "openai", "qwen", "stability", "twelvelabs", "writer", "xai", "zai"];
export declare const bedrockWithoutRegion: (modelId: string) => string;
/**
 * Whether `model` is a Bedrock id Rovara cannot read. A readable id is `[<listed geography>.]<known vendor>.<body>` in plain ASCII (`jp.anthropic.claude-opus-5`, `deepseek.v3.2`, `us-gov.openai.gpt-oss-120b-1:0`);
 * anything else is unrecognised: a geography Rovara has not learned (`zz.anthropic.claude-opus-5`), a second prefix (`us.jp.anthropic.*`), `..`, an ARN, an escaped or look-alike character, a stray `:0`.
 * Callers fail closed: refuse it whenever any model is forbidden, and never take it as a different model from another.
 */
export declare function isUnrecognisedBedrockModel(model: ModelIdentifier): boolean;
/** Whether a model is forbidden: it has a forbidden entry's canonical name, or it is an unrecognised Bedrock id and anything at all is forbidden. Build once per list. */
export declare function forbiddenModelMatcher(forbidden: readonly ModelIdentifier[]): (model: ModelIdentifier) => boolean;
/** Whether two models read as the same one for an independence rule: equal canonical names, or either is an unrecognised Bedrock id, which can never be shown to differ. */
export declare function sameModelOrUnrecognised(left: ModelIdentifier, right: ModelIdentifier): boolean;
/**
 * Whether calls to this model get a cache discount. Claude on the Anthropic key or Bedrock InvokeModel does (the gateway sends cache markers). OpenAI and OpenRouter cache automatically and the gateway bills their
 * `cached_tokens` (model-gateway `agent-openai.ts`, `agent-openai-responses.ts`), so their models keep the discount too (priced at the cache-read price, else the input price). Every other model (Nova, GLM, Kimi
 * and the rest on Bedrock Converse) gets none from us: `rovara-ai-call.ts` sends no cache marker. The one rule every cost mix prices by.
 */
export declare const modelHasPromptCache: (model: {
    provider: string;
    modelId: string;
}) => boolean;
/**
 * The company that trained a model, whichever route reaches it: an Anthropic id over Bedrock or OpenRouter is
 * still Anthropic's. Bedrock's own vendors (Amazon Nova, Meta, Mistral, DeepSeek, OpenAI, Qwen, Cohere) are read from the id, with or without a region prefix.
 * Anything unrecognised is `other`, so a "different company" check never treats two
 * unknown models as the same company by accident of a shared route, and never treats an unknown one as different.
 */
export declare function modelCompany(model: ModelIdentifier): ModelCompany;
/**
 * One name for the same model across routes, so a budget or a price list written once matches
 * `us.anthropic.claude-haiku-4-5-20251001-v1:0` on Bedrock and `anthropic/claude-haiku-4-5` on OpenRouter.
 */
export declare function canonicalModelName(model: ModelIdentifier): string;
/**
 * The name this file gave a model before Bedrock's geographies beyond us, eu, apac and global were read (before 0.4.29), kept exactly as it was and NEVER to be changed. It names things that outlive a
 * release: the proxy alias a company source's model is registered under (the model proxy holds the old aliases and nothing reconciles them), and the uniqueness of the models in a stored source. A
 * change here would rename every alias, or make a stored source fail to read. Routing, forbidden models and "different model" rules use `canonicalModelName`, which may and does grow.
 */
export declare function legacyAliasModelName(model: ModelIdentifier): string;
/** One fixed sentence per failure class, naming the provider and the model, for a check that is stored or listed. It never quotes the provider. */
export declare function modelCheckClassSentence(input: {
    provider: string;
    modelId: string;
    class: E2EModelFailureClass;
}): string;
export { ModelIdentifierSchema, ThinkingLevelSchema, ModelSelectionSchema } from "./models.js";
