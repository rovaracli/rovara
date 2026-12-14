import { z } from "zod";
import { type ModelSourceId } from "./agent-node.js";
import { type ModelIdentifier } from "./models-node.js";
import type { OrgId } from "./company-scope.js";
import { AgentXError } from "./errors.js";
/** The operator's install stop, enforced by the gateway before spending (DEC 254zzz327–328). */
/** AI-ALLOWANCE 1214: the gateway's words for a call refused at the company's one-time Rovara AI allowance (the gateway's own copy is rovara-ai-stop.ts ROVARA_AI_ALLOWANCE_USED_MESSAGE; a test keeps them equal). */
export declare const ROVARA_AI_ALLOWANCE_USED_MESSAGE = "Your company has used its Rovara AI allowance. Your work is kept; connect your own AI key to continue.";
export declare const ROVARA_AI_PAUSED_MESSAGE = "Rovara's AI is paused on this install. Your work is safe; try again later or use your own AI source.";
/** Match only the approved gateway refusal; never copy arbitrary gateway/provider text. */
export declare function isRovaraAiPaused(status: number, body: unknown): boolean;
/** Existing MODEL_NOT_ALLOWED remains terminal through adapters that normally sanitize faults. */
export declare function isRovaraAiPauseError(error: unknown): error is AgentXError;
export declare function rethrowRovaraAiPause(error: unknown): void;
export declare const ModelSourceKindSchema: z.ZodEnum<{
    bedrock: "bedrock";
    anthropic: "anthropic";
    openai: "openai";
    rovara: "rovara";
    "personal-chatgpt": "personal-chatgpt";
    endpoint: "endpoint";
    openrouter: "openrouter";
}>;
export type ModelSourceKind = z.infer<typeof ModelSourceKindSchema>;
/** The kinds an org can add as its own source; `rovara` and `personal-chatgpt` are always there. */
export declare const CUSTOM_SOURCE_KINDS: readonly ["anthropic", "openai", "openrouter", "bedrock", "endpoint"];
export type CustomSourceKind = (typeof CUSTOM_SOURCE_KINDS)[number];
/**
 * The custom kinds an org can use today. Empty on purpose (human decision): the target is
 * ["anthropic", "openai", "openrouter"], each added by a one-line change only after its real-key checklist
 * passes in the combined final round. `bedrock` waits for Task 37 Step 10 and `endpoint` is not at launch.
 */
export declare const SOURCE_KINDS_AT_LAUNCH: readonly CustomSourceKind[];
/** The wire formats the model proxy serves (docs/learnings/model-sources-spike.md, question 4). */
export declare const TRANSPORTS_AT_LAUNCH: readonly ["anthropic-messages", "openai-responses", "openai-completions"];
export type Transport = (typeof TRANSPORTS_AT_LAUNCH)[number];
/**
 * The only requests the model proxy's inference listener forwards (docs/learnings/model-sources-spike.md, question 2a): exact
 * paths, POST only, one per transport. A path with a wildcard would reach the pass-through and management routes.
 */
export declare const INFERENCE_PATHS: readonly [{
    readonly method: "POST";
    readonly path: "/v1/messages";
    readonly transport: "anthropic-messages";
}, {
    readonly method: "POST";
    readonly path: "/v1/responses";
    readonly transport: "openai-responses";
}, {
    readonly method: "POST";
    readonly path: "/chat/completions";
    readonly transport: "openai-completions";
}];
export declare const MAX_MODELS_PER_SOURCE = 20;
export declare const MAX_CUSTOM_SOURCES_PER_ORG = 10;
export interface SourceLaunch {
    kinds?: readonly CustomSourceKind[];
    transports?: readonly string[];
}
/**
 * The refusal for a company source that is not available yet, or undefined when it is. A kind outside the
 * launch list is refused, and so is an endpoint whose `api` is missing or outside the transports. Rovara's own
 * models and a member's ChatGPT plan are not company sources, so they are never refused here. `launch` lets a
 * test (or a build that turns a kind on early) supply its own lists.
 */
export declare function sourceKindProblem(kind: ModelSourceKind, api?: string, launch?: SourceLaunch): string | undefined;
/** The refusal for adding sources to an org that already has `existing` custom ones, when the total would pass the limit. */
export declare function customSourceLimitProblem(existing: number, adding?: number): string | undefined;
/** An IAM role in the org's own AWS account, with no wildcard: the proxy assumes it for Bedrock. */
export declare const BEDROCK_ROLE_ARN_PATTERN: RegExp;
/**
 * The ONE Bedrock external id scheme (L4-HARD, owner 2026-11-18): `rvb-` + 40 hex characters, an HMAC of (install, company) under the
 * gateway's own KMS key (the model gateway, a separate service). It cannot be made here: only the gateway holds the key. The old `rovara-<orgId>`
 * helper and its trust-policy template were deleted: that id could be guessed from a company id alone.
 */
export declare const BEDROCK_EXTERNAL_ID_PATTERN: RegExp;
/**
 * N8: where the secret behind a custom model endpoint lives. A source holds only this reference; the model access function (the one piece of code inside the
 * VPC that already reads the proxy's own secrets) resolves it when it registers or checks the source, and the value is never in a record, a response, a log or a
 * model's context. A reference is a NAME, never an ARN, of the form `rovara/model-endpoints/<orgId>/<host>/<name>`:
 *   - the prefix is the first fence (the function may read secrets under it and nothing else, so a reference cannot name the proxy's master key or another customer secret);
 *   - the org segment ties the secret to its org (an org cannot name another org's secret);
 *   - the host segment ties the secret to the host it is for, so it cannot be sent to another host by changing the address, or by moving it over two saves.
 * `endpointSecretRefProblem` checks the org and host segments against the source; the schema checks the shape.
 */
export declare const MODEL_ENDPOINT_SECRET_PREFIX = "rovara/model-endpoints/";
export declare const MODEL_ENDPOINT_SECRET_REF_MAX = 200;
/** Whether a string is a model endpoint secret reference (the shape and the length). */
export declare function isModelEndpointSecretRef(value: string): boolean;
/**
 * The refusal for a secret reference that does not belong to this org or to this address's host, or undefined when it does. The text never repeats the reference.
 * `baseUrl` is the endpoint's address; a reference or address that does not parse is refused.
 */
export declare function endpointSecretRefProblem(orgId: OrgId, baseUrl: string, keyRef: string): string | undefined;
export interface ModelSourceOptions {
    /**
     * N8: whether the `endpoint` kind (a company's own model endpoint, Enterprise only) is part of the schema at all. The broker passes the install's `customModelEndpoint`
     * edition feature, so on Public the kind (and its `keyRef`) is refused by the schema itself. Default true: the pure schema has no edition; the routes and routing gates
     * read the edition and fail closed when they have none.
     */
    customModelEndpoint?: boolean;
    /**
     * Whether Pi's catalog knows a model. Pi's catalogs live in model-runtime, which contracts cannot import, so
     * the broker supplies this (`catalogModel(model) !== undefined`). Without it only the shape is checked.
     */
    isKnownCatalog?: (model: ModelIdentifier) => boolean;
}
/**
 * What a client may send to add or change a source. Strict, so a client-sent `sourceId`, `externalId` or
 * `tested` is refused rather than ignored.
 */
export declare function modelSourceInputSchema(options?: ModelSourceOptions): z.ZodDiscriminatedUnion<readonly [z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"bedrock">;
    label: z.ZodString;
    roleArn: z.ZodString;
    region: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"endpoint">;
    label: z.ZodString;
    baseUrl: z.ZodURL;
    api: z.ZodString;
    keyRef: z.ZodOptional<z.ZodString>;
    models: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>], "kind">;
/** What the server stores: the input plus its generated `sourceId` and, for Bedrock, the server-set `externalId` and `tested`. */
export declare function modelSourceSchema(options?: ModelSourceOptions): z.ZodDiscriminatedUnion<readonly [z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    sourceId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    sourceId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    sourceId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"bedrock">;
    label: z.ZodString;
    roleArn: z.ZodString;
    region: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    sourceId: z.ZodString;
    externalId: z.ZodString;
    tested: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"endpoint">;
    label: z.ZodString;
    baseUrl: z.ZodURL;
    api: z.ZodString;
    keyRef: z.ZodOptional<z.ZodString>;
    models: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    sourceId: z.ZodString;
    qualifiedDigest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "kind">;
/** The shape-only schemas; a caller with Pi's catalog uses `modelSourceInputSchema({ isKnownCatalog })`. */
export declare const ModelSourceInputSchema: z.ZodDiscriminatedUnion<readonly [z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"bedrock">;
    label: z.ZodString;
    roleArn: z.ZodString;
    region: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"endpoint">;
    label: z.ZodString;
    baseUrl: z.ZodURL;
    api: z.ZodString;
    keyRef: z.ZodOptional<z.ZodString>;
    models: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>], "kind">;
export declare const ModelSourceSchema: z.ZodDiscriminatedUnion<readonly [z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    sourceId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    sourceId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
    label: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    sourceId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"bedrock">;
    label: z.ZodString;
    roleArn: z.ZodString;
    region: z.ZodString;
    models: z.ZodArray<z.ZodObject<{
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    sourceId: z.ZodString;
    externalId: z.ZodString;
    tested: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"endpoint">;
    label: z.ZodString;
    baseUrl: z.ZodURL;
    api: z.ZodString;
    keyRef: z.ZodOptional<z.ZodString>;
    models: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        catalog: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    sourceId: z.ZodString;
    qualifiedDigest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "kind">;
/**
 * The refusal when a stored source is not this org's: a Bedrock source's external id must be the one the gateway derived for this org
 * (`expectedBedrockExternalId`, from its KMS HMAC; the caller asks the gateway). With none given, a Bedrock source is refused: nothing
 * here can say what an org's id is, so it never guesses one.
 */
export declare function modelSourceOrgProblem(source: ModelSource, expectedBedrockExternalId: string | undefined): string | undefined;
/**
 * N8: why an endpoint source may not list a model the company forbids, or undefined. Every model is checked as the catalog model it stands for, and as the name the endpoint
 * serves it under, read under every provider's rules (`servedCanonicalNames`), so a forbidden model cannot hide behind another spelling.
 */
export declare function endpointForbiddenModelProblem(models: ReadonlyArray<{
    name: string;
    catalog: ModelIdentifier;
}>, forbidden: readonly ModelIdentifier[]): string | undefined;
export type ModelSourceInput = z.infer<typeof ModelSourceInputSchema>;
export type ModelSource = z.infer<typeof ModelSourceSchema>;
export declare const OrgModelSourcesSchema: z.ZodObject<{
    sources: z.ZodArray<z.ZodDiscriminatedUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
        label: z.ZodString;
        models: z.ZodArray<z.ZodObject<{
            catalog: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        sourceId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
        label: z.ZodString;
        models: z.ZodArray<z.ZodObject<{
            catalog: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        sourceId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"anthropic" | "openai" | "openrouter">;
        label: z.ZodString;
        models: z.ZodArray<z.ZodObject<{
            catalog: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        sourceId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"bedrock">;
        label: z.ZodString;
        roleArn: z.ZodString;
        region: z.ZodString;
        models: z.ZodArray<z.ZodObject<{
            catalog: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        sourceId: z.ZodString;
        externalId: z.ZodString;
        tested: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"endpoint">;
        label: z.ZodString;
        baseUrl: z.ZodURL;
        api: z.ZodString;
        keyRef: z.ZodOptional<z.ZodString>;
        models: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            catalog: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        sourceId: z.ZodString;
        qualifiedDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "kind">>;
    order: z.ZodArray<z.ZodUnion<readonly [z.ZodLiteral<"rovara">, z.ZodLiteral<"personal-chatgpt">, z.ZodString]>>;
    assistantModel: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    chatgptPreferredModel: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type OrgModelSources = z.infer<typeof OrgModelSourcesSchema>;
/** A new org's source order: ChatGPT first when the install-wide switch is on, so today's ChatGPT tasks do not change. */
export declare function defaultModelSourceOrder(chatgptSwitchOn: boolean): ModelSourceId[];
/** The name the proxy serves a source's model under: unique across orgs and sources, and the same for the same model on any route. */
export declare function sourceAlias(orgId: OrgId, sourceId: string, model: ModelIdentifier): string;
/** What every company AI source route answers on an install with no model proxy (single-company installs today). */
export declare const MODEL_SOURCES_NEED_PROXY = "company AI sources need Rovara's model proxy, which this install doesn't run";
/** Shown beside every Bedrock source until Task 37's live test has passed. */
export declare const BEDROCK_NOT_TESTED_NOTE = "NOT TESTED: Bedrock in your own AWS account hasn't been tested yet.";
/** An endpoint's host was approved, but the DNS firewall does not serve it yet. */
export declare const MODEL_SOURCE_STILL_APPLYING = "Rovara is still applying this address; try again in 5 minutes.";
