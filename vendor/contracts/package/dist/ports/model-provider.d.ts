import { z } from "zod";
import type { SecretValue } from "./model-keys.js";
import type { ModelPrice } from "./policy.js";
/** The request formats a provider may speak (the worker's `InvocationModelRoute.api` values). */
export declare const MODEL_REQUEST_FORMATS: readonly ["anthropic-messages", "openai-completions", "openai-responses"];
export type ModelRequestFormat = (typeof MODEL_REQUEST_FORMATS)[number];
/** A provider id: lower-case words and digits with hyphens. Open: any plug-in may bring a new one. */
export declare const MODEL_PROVIDER_ID_PATTERN: RegExp;
/** The ways a provider can be signed in to. */
export declare const MODEL_SIGN_IN_KINDS: readonly ["bearer-key", "named-header", "aws-sigv4", "google-oauth", "microsoft-entra", "none"];
export type ModelSignInKind = (typeof MODEL_SIGN_IN_KINDS)[number];
/**
 * What the sign-in needs, by kind:
 *  - `bearer-key`: `Authorization: Bearer <key>`; the key is the provider's entry in the key store.
 *  - `named-header`: the key in a header of the provider's choice (`x-api-key`, `api-key`).
 *  - `aws-sigv4`: the call is signed with AWS Signature Version 4 for `service` in `region`. The credential is JSON `{"accessKeyId","secretAccessKey","sessionToken"?}`, from the
 *    provider's `credential()` (an AWS role resolved when the call is made) or from the key store.
 *  - `google-oauth`: a Google access token as a bearer token. The token is the provider's `credential()` (refreshed there) or the key store's value.
 *  - `microsoft-entra`: a Microsoft Entra access token (for `scope`) as a bearer token, from the same two places.
 *  - `none`: no sign-in (a model on this computer or in a trusted network).
 */
export type ModelSignIn = {
    kind: "bearer-key";
} | {
    kind: "named-header";
    header: string;
} | {
    kind: "aws-sigv4";
    region: string;
    service: string;
} | {
    kind: "google-oauth";
} | {
    kind: "microsoft-entra";
    scope: string;
} | {
    kind: "none";
};
/**
 * What a provider really does with a request of one format. Many OpenAI-compatible layers ignore a field silently instead of refusing it, so a plug-in states what
 * it honours and the proxy refuses a request that needs what is not honoured (today: a forced tool choice) rather than let it fall through.
 */
export interface ModelFormatCapabilities {
    /** A tool choice that names a tool or says "required"/"any" is honoured. */
    forcedToolChoice: boolean;
    /** More than one tool call in one answer. */
    parallelToolCalls: boolean;
    /** How reasoning is controlled: `effort` (a level), `thinking` (a budget) or `none`. */
    reasoning: "none" | "effort" | "thinking";
    /** The reasoning comes back in the answer. */
    reasoningReturned: boolean;
    /** The provider caches a repeated prompt prefix. */
    promptCaching: boolean;
    /** The streamed answer ends with token counts (what the budget reads). */
    streamUsage: boolean;
}
export interface ModelProviderFormat {
    format: ModelRequestFormat;
    /**
     * The path on the provider for this format, in place of the usual one (`/v1/messages`, `/v1/chat/completions`, `/v1/responses`). It starts with `/` and has no query, so a
     * versioned base such as `https://example.test/openai/v1` + `/chat/completions` can be written. Unused by the `vertex` variant.
     */
    pathOverride?: string;
    /**
     * `vertex`: Claude on Google Cloud. `address` is the models collection (`.../publishers/anthropic/models`); the call goes to `<address>/<model>:rawPredict` (or
     * `:streamRawPredict` when streaming), the model leaves the body and `anthropic_version` enters it. Only the messages format has it.
     */
    variant?: "vertex";
    capabilities: ModelFormatCapabilities;
}
/**
 * One model's price. A price of zero would let a task budget pass any call, so it is refused unless the plug-in says the model is free (`free: true`, and then both prices are zero).
 */
export interface ModelProviderModelPrice extends ModelPrice {
    free?: boolean;
}
/** Prices per million tokens, keyed by the provider's own model id. The proxy prices a call as `<provider id>/<model id>`. */
export interface ModelProviderPrices {
    currency: string;
    models: Readonly<Record<string, ModelProviderModelPrice>>;
}
/** The adapter a `model-provider` plug-in registers. Its `kind` is the provider id (the registry name), as for a code host. */
export interface ModelProviderAdapter {
    readonly kind: string;
    /** What people read: "Anthropic", "Company gateway". */
    readonly name: string;
    /** Where the provider is: `https://host[:port][/base]`, no query. Cloud accepts only addresses an administrator approved (docs/ports.md). */
    readonly address: string;
    readonly signIn: ModelSignIn;
    /** The formats it speaks. The first is the one a model uses unless the owner's `model` setting names another. */
    readonly formats: readonly [ModelProviderFormat, ...ModelProviderFormat[]];
    /** The model a task step uses when the owner names none (a provider without one is chosen only by the owner's `model` setting). */
    readonly defaultModel?: string;
    /** What a call costs. Absent: the provider's models are unpriced (usage is recorded as unknown and a task budget cannot be held). */
    readonly prices?: ModelProviderPrices;
    /**
     * The credential for `aws-sigv4`, `google-oauth` and `microsoft-entra`, resolved when a call is made (a role's temporary credentials, a refreshed token). The key store's entry for this
     * provider, when there is one, WINS: an explicit entry the owner made is never overridden by a session the shell happens to have. `credential()` is used when the key store has none.
     * The value is a `SecretValue` and goes nowhere but into the signed call. It may throw; the proxy answers a fixed sentence.
     */
    readonly credential?: () => Promise<SecretValue | undefined>;
    /** A fixed sentence (never a secret) saying why the last `credential()` gave nothing: "AWS credential module missing", "the AWS profile could not be used". Shown to the owner. */
    readonly credentialProblem?: () => string | undefined;
}
/** The price table of a provider, checked. (Zod reads an omitted optional number as `number | undefined`; the cast restores the exact shape the port declares.) */
export declare const ModelProviderPricesSchema: z.ZodPipe<z.ZodObject<{
    currency: z.ZodString;
    models: z.ZodRecord<z.ZodString, z.ZodObject<{
        inputMicrosPerMillionTokens: z.ZodNumber;
        outputMicrosPerMillionTokens: z.ZodNumber;
        cacheReadMicrosPerMillionTokens: z.ZodOptional<z.ZodNumber>;
        cacheWriteMicrosPerMillionTokens: z.ZodOptional<z.ZodNumber>;
        free: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodTransform<ModelProviderPrices, {
    currency: string;
    models: Record<string, {
        inputMicrosPerMillionTokens: number;
        outputMicrosPerMillionTokens: number;
        cacheReadMicrosPerMillionTokens?: number | undefined;
        cacheWriteMicrosPerMillionTokens?: number | undefined;
        free?: boolean | undefined;
    }>;
}>>;
/** The data part of a provider. `credential` is a function and is checked by its type. */
export declare const ModelProviderDataSchema: z.ZodObject<{
    kind: z.ZodString;
    name: z.ZodString;
    address: z.ZodString;
    signIn: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"bearer-key">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"named-header">;
        header: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"aws-sigv4">;
        region: z.ZodString;
        service: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"google-oauth">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"microsoft-entra">;
        scope: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
    }, z.core.$strict>], "kind">;
    formats: z.ZodArray<z.ZodObject<{
        format: z.ZodEnum<{
            "anthropic-messages": "anthropic-messages";
            "openai-responses": "openai-responses";
            "openai-completions": "openai-completions";
        }>;
        pathOverride: z.ZodOptional<z.ZodString>;
        variant: z.ZodOptional<z.ZodLiteral<"vertex">>;
        capabilities: z.ZodObject<{
            forcedToolChoice: z.ZodBoolean;
            parallelToolCalls: z.ZodBoolean;
            reasoning: z.ZodEnum<{
                none: "none";
                thinking: "thinking";
                effort: "effort";
            }>;
            reasoningReturned: z.ZodBoolean;
            promptCaching: z.ZodBoolean;
            streamUsage: z.ZodBoolean;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    defaultModel: z.ZodOptional<z.ZodString>;
    prices: z.ZodOptional<z.ZodPipe<z.ZodObject<{
        currency: z.ZodString;
        models: z.ZodRecord<z.ZodString, z.ZodObject<{
            inputMicrosPerMillionTokens: z.ZodNumber;
            outputMicrosPerMillionTokens: z.ZodNumber;
            cacheReadMicrosPerMillionTokens: z.ZodOptional<z.ZodNumber>;
            cacheWriteMicrosPerMillionTokens: z.ZodOptional<z.ZodNumber>;
            free: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodTransform<ModelProviderPrices, {
        currency: string;
        models: Record<string, {
            inputMicrosPerMillionTokens: number;
            outputMicrosPerMillionTokens: number;
            cacheReadMicrosPerMillionTokens?: number | undefined;
            cacheWriteMicrosPerMillionTokens?: number | undefined;
            free?: boolean | undefined;
        }>;
    }>>>;
}, z.core.$strict>;
/** True for the addresses of this computer, the only ones that may be plain `http`. */
export declare function isLoopbackHost(hostname: string): boolean;
/**
 * Why a provider address is refused, or undefined when it is fine: `https` with a host, no sign-in data in the address, no query or fragment. Plain `http` only for this
 * computer (a local model server). Cloud also requires an administrator to approve the address; that rule is Cloud's.
 */
export declare function modelProviderAddressProblem(address: string): string | undefined;
/**
 * Provider ids that name something else Rovara reads a secret for (the code host's token is kept in the same key file, under `github`). A model provider with one of these ids would be handed
 * that secret as a model key, so it is refused.
 */
export declare const MODEL_PROVIDER_RESERVED_IDS: readonly string[];
/** Whether an AWS host is one a SigV4 signature may be sent to: an https `*.amazonaws.com` (or `.amazonaws.com.cn`) name that has the signing region as a label. */
export declare function awsHostProblem(address: string, region: string): string | undefined;
export declare class ModelProviderError extends Error {
    readonly providerId: string;
    constructor(providerId: string, message: string);
}
/** Refuses a provider that is not well formed; returns it. The message names the provider and the rule, never a secret. */
export declare function assertModelProvider(provider: ModelProviderAdapter): ModelProviderAdapter;
/** The format entry a model uses: the one the owner named, else the provider's first. */
export declare function providerFormat(provider: ModelProviderAdapter, format?: ModelRequestFormat): ModelProviderFormat | undefined;
/** The price rows of providers, keyed `<provider id>/<model id>` as the metering port reads them. Providers with no prices add none. A second currency is refused (one budget is in one currency). */
export declare function modelPriceRows(providers: readonly ModelProviderAdapter[]): {
    currency: string | undefined;
    models: Record<string, ModelPrice>;
};
