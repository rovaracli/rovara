import { z } from "zod";
export declare const MODEL_CATALOG_SCHEMA_VERSION = 1;
export declare const MODEL_FAMILIES: readonly ["openai_compatible", "anthropic_messages", "gemini", "vertex", "bedrock", "cohere"];
export type ModelFamily = (typeof MODEL_FAMILIES)[number];
export declare const MODEL_ROW_KINDS: readonly ["provider", "hosted_gateway"];
export declare const MODEL_STREAMING_FORMATS: readonly ["sse", "aws_event_stream", "json_array", "json_lines"];
export type ModelStreamingFormat = (typeof MODEL_STREAMING_FORMATS)[number];
export declare const MODEL_ERROR_SHAPE_KEYS: readonly ["rateLimit", "tokenLimit", "refusal", "badToolJson", "cutOffStream"];
export declare const COMPANY_GATEWAY_MAX_PER_PROJECT = 20;
/** The families a company gateway may speak: the API shape it exposes. Vertex (Google OAuth) and Bedrock (SigV4) are not a header-key gateway. */
export declare const COMPANY_GATEWAY_FAMILIES: readonly ["openai_compatible", "anthropic_messages", "gemini", "cohere"];
/** The fixed sentences the evidence uses (the words are code, never data). */
export declare const NONE_REDIRECT_SENTENCE = "not run: client cannot be redirected";
export declare const MODEL_HOST_MAX_CHARS = 253;
export declare const MODEL_HOST_REFUSAL_CODES: readonly ["empty", "too_long", "scheme", "userinfo", "wildcard", "path", "query", "bad_characters", "port", "ip_literal", "not_lowercase", "bad_label", "localhost", "not_public"];
export type ModelHostRefusalCode = (typeof MODEL_HOST_REFUSAL_CODES)[number];
/**
 * Whether the text is one exact, lowercase, public DNS host name, with a fixed refusal code when it is not. Never throws, never echoes the input, and looks at the length first so a huge input costs nothing.
 * Order of the checks decides the code: a URL is "scheme", an address in any spelling (dotted, integer, hex, bracketed or bare IPv6, a name whose last label has no letter) is "ip_literal".
 */
export declare function checkModelHost(raw: unknown): {
    ok: true;
    host: string;
} | {
    ok: false;
    code: ModelHostRefusalCode;
};
/** A host as a schema: the failure message IS the fixed refusal code (so a caller can read it back without parsing words). */
export declare const ModelHostSchema: z.ZodString;
/**
 * The environment variables a row may name, as an allow-list: the redirect (base-URL) variables of the SDKs the rows cover, the dummy-key variables and the metadata-server variables. NOT a pattern: a variable that changes
 * how a process loads or runs code (LD_PRELOAD, NODE_OPTIONS, BASH_ENV, PATH, a proxy variable) can never be written into the environment of a customer's test run by a row.
 */
export declare const MODEL_REDIRECT_ENV_NAMES: readonly ["GOOGLE_GEMINI_BASE_URL", "GOOGLE_VERTEX_BASE_URL", "GOOGLE_CLOUD_PROJECT", "GOOGLE_CLOUD_LOCATION", "GOOGLE_API_KEY", "GEMINI_API_KEY", "GCE_METADATA_HOST", "GCE_METADATA_IP", "OPENAI_BASE_URL", "OPENAI_API_KEY", "ANTHROPIC_BASE_URL", "ANTHROPIC_API_KEY", "CO_API_URL", "CO_API_KEY", "AZURE_OPENAI_ENDPOINT", "AZURE_OPENAI_API_KEY", "GROQ_BASE_URL", "GROQ_API_KEY", "TOGETHER_BASE_URL", "TOGETHER_API_KEY", "MISTRAL_API_KEY"];
/** An authentication header name: a lowercase token that is not one the transport or the proxy owns (`authorization` is the `bearer` scheme). */
export declare const AuthHeaderNameSchema: z.ZodString;
export declare const ModelAuthSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    scheme: z.ZodLiteral<"bearer">;
}, z.core.$strict>, z.ZodObject<{
    scheme: z.ZodLiteral<"header">;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    scheme: z.ZodLiteral<"sigv4">;
}, z.core.$strict>, z.ZodObject<{
    scheme: z.ZodLiteral<"gcp_oauth">;
}, z.core.$strict>], "scheme">;
export type ModelAuth = z.infer<typeof ModelAuthSchema>;
/** A company gateway authenticates with a bearer token or one named header; nothing else. */
export declare const GatewayAuthSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    scheme: z.ZodLiteral<"bearer">;
}, z.core.$strict>, z.ZodObject<{
    scheme: z.ZodLiteral<"header">;
    name: z.ZodString;
}, z.core.$strict>], "scheme">;
export declare const ModelRedirectSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    names: z.ZodArray<z.ZodEnum<{
        GOOGLE_GEMINI_BASE_URL: "GOOGLE_GEMINI_BASE_URL";
        GOOGLE_VERTEX_BASE_URL: "GOOGLE_VERTEX_BASE_URL";
        GOOGLE_CLOUD_PROJECT: "GOOGLE_CLOUD_PROJECT";
        GOOGLE_CLOUD_LOCATION: "GOOGLE_CLOUD_LOCATION";
        GOOGLE_API_KEY: "GOOGLE_API_KEY";
        GEMINI_API_KEY: "GEMINI_API_KEY";
        GCE_METADATA_HOST: "GCE_METADATA_HOST";
        GCE_METADATA_IP: "GCE_METADATA_IP";
        OPENAI_BASE_URL: "OPENAI_BASE_URL";
        OPENAI_API_KEY: "OPENAI_API_KEY";
        ANTHROPIC_BASE_URL: "ANTHROPIC_BASE_URL";
        ANTHROPIC_API_KEY: "ANTHROPIC_API_KEY";
        CO_API_URL: "CO_API_URL";
        CO_API_KEY: "CO_API_KEY";
        AZURE_OPENAI_ENDPOINT: "AZURE_OPENAI_ENDPOINT";
        AZURE_OPENAI_API_KEY: "AZURE_OPENAI_API_KEY";
        GROQ_BASE_URL: "GROQ_BASE_URL";
        GROQ_API_KEY: "GROQ_API_KEY";
        TOGETHER_BASE_URL: "TOGETHER_BASE_URL";
        TOGETHER_API_KEY: "TOGETHER_API_KEY";
        MISTRAL_API_KEY: "MISTRAL_API_KEY";
    }>>;
    companion: z.ZodArray<z.ZodEnum<{
        GOOGLE_GEMINI_BASE_URL: "GOOGLE_GEMINI_BASE_URL";
        GOOGLE_VERTEX_BASE_URL: "GOOGLE_VERTEX_BASE_URL";
        GOOGLE_CLOUD_PROJECT: "GOOGLE_CLOUD_PROJECT";
        GOOGLE_CLOUD_LOCATION: "GOOGLE_CLOUD_LOCATION";
        GOOGLE_API_KEY: "GOOGLE_API_KEY";
        GEMINI_API_KEY: "GEMINI_API_KEY";
        GCE_METADATA_HOST: "GCE_METADATA_HOST";
        GCE_METADATA_IP: "GCE_METADATA_IP";
        OPENAI_BASE_URL: "OPENAI_BASE_URL";
        OPENAI_API_KEY: "OPENAI_API_KEY";
        ANTHROPIC_BASE_URL: "ANTHROPIC_BASE_URL";
        ANTHROPIC_API_KEY: "ANTHROPIC_API_KEY";
        CO_API_URL: "CO_API_URL";
        CO_API_KEY: "CO_API_KEY";
        AZURE_OPENAI_ENDPOINT: "AZURE_OPENAI_ENDPOINT";
        AZURE_OPENAI_API_KEY: "AZURE_OPENAI_API_KEY";
        GROQ_BASE_URL: "GROQ_BASE_URL";
        GROQ_API_KEY: "GROQ_API_KEY";
        TOGETHER_BASE_URL: "TOGETHER_BASE_URL";
        TOGETHER_API_KEY: "TOGETHER_API_KEY";
        MISTRAL_API_KEY: "MISTRAL_API_KEY";
    }>>;
    client: z.ZodString;
    verified: z.ZodBoolean;
    note: z.ZodOptional<z.ZodString>;
    kind: z.ZodLiteral<"env_var">;
}, z.core.$strict>, z.ZodObject<{
    option: z.ZodString;
    needsRestTransport: z.ZodBoolean;
    client: z.ZodString;
    verified: z.ZodBoolean;
    note: z.ZodOptional<z.ZodString>;
    kind: z.ZodLiteral<"sdk_option">;
}, z.core.$strict>, z.ZodObject<{
    client: z.ZodString;
    verified: z.ZodBoolean;
    note: z.ZodOptional<z.ZodString>;
    kind: z.ZodLiteral<"dns_in_sealed_network">;
}, z.core.$strict>, z.ZodObject<{
    client: z.ZodString;
    verified: z.ZodBoolean;
    note: z.ZodOptional<z.ZodString>;
    kind: z.ZodLiteral<"none">;
}, z.core.$strict>], "kind">;
export type ModelRedirect = z.infer<typeof ModelRedirectSchema>;
/** The ids of the error envelopes TE-F2 will fill for this row; the row names them, F2 owns their bodies. */
export declare const ModelErrorShapesSchema: z.ZodObject<{
    rateLimit: z.ZodString;
    tokenLimit: z.ZodString;
    refusal: z.ZodString;
    badToolJson: z.ZodString;
    cutOffStream: z.ZodString;
}, z.core.$strict>;
export declare const ModelCatalogRowSchema: z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodEnum<{
        provider: "provider";
        hosted_gateway: "hosted_gateway";
    }>;
    hosts: z.ZodArray<z.ZodString>;
    hostSuffixes: z.ZodDefault<z.ZodArray<z.ZodString>>;
    authHosts: z.ZodArray<z.ZodString>;
    family: z.ZodEnum<{
        bedrock: "bedrock";
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
        vertex: "vertex";
    }>;
    pathPrefix: z.ZodOptional<z.ZodString>;
    auth: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        scheme: z.ZodLiteral<"bearer">;
    }, z.core.$strict>, z.ZodObject<{
        scheme: z.ZodLiteral<"header">;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        scheme: z.ZodLiteral<"sigv4">;
    }, z.core.$strict>, z.ZodObject<{
        scheme: z.ZodLiteral<"gcp_oauth">;
    }, z.core.$strict>], "scheme">>;
    redirect: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        names: z.ZodArray<z.ZodEnum<{
            GOOGLE_GEMINI_BASE_URL: "GOOGLE_GEMINI_BASE_URL";
            GOOGLE_VERTEX_BASE_URL: "GOOGLE_VERTEX_BASE_URL";
            GOOGLE_CLOUD_PROJECT: "GOOGLE_CLOUD_PROJECT";
            GOOGLE_CLOUD_LOCATION: "GOOGLE_CLOUD_LOCATION";
            GOOGLE_API_KEY: "GOOGLE_API_KEY";
            GEMINI_API_KEY: "GEMINI_API_KEY";
            GCE_METADATA_HOST: "GCE_METADATA_HOST";
            GCE_METADATA_IP: "GCE_METADATA_IP";
            OPENAI_BASE_URL: "OPENAI_BASE_URL";
            OPENAI_API_KEY: "OPENAI_API_KEY";
            ANTHROPIC_BASE_URL: "ANTHROPIC_BASE_URL";
            ANTHROPIC_API_KEY: "ANTHROPIC_API_KEY";
            CO_API_URL: "CO_API_URL";
            CO_API_KEY: "CO_API_KEY";
            AZURE_OPENAI_ENDPOINT: "AZURE_OPENAI_ENDPOINT";
            AZURE_OPENAI_API_KEY: "AZURE_OPENAI_API_KEY";
            GROQ_BASE_URL: "GROQ_BASE_URL";
            GROQ_API_KEY: "GROQ_API_KEY";
            TOGETHER_BASE_URL: "TOGETHER_BASE_URL";
            TOGETHER_API_KEY: "TOGETHER_API_KEY";
            MISTRAL_API_KEY: "MISTRAL_API_KEY";
        }>>;
        companion: z.ZodArray<z.ZodEnum<{
            GOOGLE_GEMINI_BASE_URL: "GOOGLE_GEMINI_BASE_URL";
            GOOGLE_VERTEX_BASE_URL: "GOOGLE_VERTEX_BASE_URL";
            GOOGLE_CLOUD_PROJECT: "GOOGLE_CLOUD_PROJECT";
            GOOGLE_CLOUD_LOCATION: "GOOGLE_CLOUD_LOCATION";
            GOOGLE_API_KEY: "GOOGLE_API_KEY";
            GEMINI_API_KEY: "GEMINI_API_KEY";
            GCE_METADATA_HOST: "GCE_METADATA_HOST";
            GCE_METADATA_IP: "GCE_METADATA_IP";
            OPENAI_BASE_URL: "OPENAI_BASE_URL";
            OPENAI_API_KEY: "OPENAI_API_KEY";
            ANTHROPIC_BASE_URL: "ANTHROPIC_BASE_URL";
            ANTHROPIC_API_KEY: "ANTHROPIC_API_KEY";
            CO_API_URL: "CO_API_URL";
            CO_API_KEY: "CO_API_KEY";
            AZURE_OPENAI_ENDPOINT: "AZURE_OPENAI_ENDPOINT";
            AZURE_OPENAI_API_KEY: "AZURE_OPENAI_API_KEY";
            GROQ_BASE_URL: "GROQ_BASE_URL";
            GROQ_API_KEY: "GROQ_API_KEY";
            TOGETHER_BASE_URL: "TOGETHER_BASE_URL";
            TOGETHER_API_KEY: "TOGETHER_API_KEY";
            MISTRAL_API_KEY: "MISTRAL_API_KEY";
        }>>;
        client: z.ZodString;
        verified: z.ZodBoolean;
        note: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"env_var">;
    }, z.core.$strict>, z.ZodObject<{
        option: z.ZodString;
        needsRestTransport: z.ZodBoolean;
        client: z.ZodString;
        verified: z.ZodBoolean;
        note: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"sdk_option">;
    }, z.core.$strict>, z.ZodObject<{
        client: z.ZodString;
        verified: z.ZodBoolean;
        note: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"dns_in_sealed_network">;
    }, z.core.$strict>, z.ZodObject<{
        client: z.ZodString;
        verified: z.ZodBoolean;
        note: z.ZodOptional<z.ZodString>;
        kind: z.ZodLiteral<"none">;
    }, z.core.$strict>], "kind">>;
    streaming: z.ZodArray<z.ZodEnum<{
        sse: "sse";
        aws_event_stream: "aws_event_stream";
        json_array: "json_array";
        json_lines: "json_lines";
    }>>;
    errors: z.ZodObject<{
        rateLimit: z.ZodString;
        tokenLimit: z.ZodString;
        refusal: z.ZodString;
        badToolJson: z.ZodString;
        cutOffStream: z.ZodString;
    }, z.core.$strict>;
    routesTo: z.ZodOptional<z.ZodLiteral<"local_aws_front">>;
    notes: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type ModelCatalogRow = z.infer<typeof ModelCatalogRowSchema>;
export declare const ModelCatalogSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    revision: z.ZodNumber;
    rows: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodEnum<{
            provider: "provider";
            hosted_gateway: "hosted_gateway";
        }>;
        hosts: z.ZodArray<z.ZodString>;
        hostSuffixes: z.ZodDefault<z.ZodArray<z.ZodString>>;
        authHosts: z.ZodArray<z.ZodString>;
        family: z.ZodEnum<{
            bedrock: "bedrock";
            cohere: "cohere";
            gemini: "gemini";
            openai_compatible: "openai_compatible";
            anthropic_messages: "anthropic_messages";
            vertex: "vertex";
        }>;
        pathPrefix: z.ZodOptional<z.ZodString>;
        auth: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            scheme: z.ZodLiteral<"bearer">;
        }, z.core.$strict>, z.ZodObject<{
            scheme: z.ZodLiteral<"header">;
            name: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            scheme: z.ZodLiteral<"sigv4">;
        }, z.core.$strict>, z.ZodObject<{
            scheme: z.ZodLiteral<"gcp_oauth">;
        }, z.core.$strict>], "scheme">>;
        redirect: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            names: z.ZodArray<z.ZodEnum<{
                GOOGLE_GEMINI_BASE_URL: "GOOGLE_GEMINI_BASE_URL";
                GOOGLE_VERTEX_BASE_URL: "GOOGLE_VERTEX_BASE_URL";
                GOOGLE_CLOUD_PROJECT: "GOOGLE_CLOUD_PROJECT";
                GOOGLE_CLOUD_LOCATION: "GOOGLE_CLOUD_LOCATION";
                GOOGLE_API_KEY: "GOOGLE_API_KEY";
                GEMINI_API_KEY: "GEMINI_API_KEY";
                GCE_METADATA_HOST: "GCE_METADATA_HOST";
                GCE_METADATA_IP: "GCE_METADATA_IP";
                OPENAI_BASE_URL: "OPENAI_BASE_URL";
                OPENAI_API_KEY: "OPENAI_API_KEY";
                ANTHROPIC_BASE_URL: "ANTHROPIC_BASE_URL";
                ANTHROPIC_API_KEY: "ANTHROPIC_API_KEY";
                CO_API_URL: "CO_API_URL";
                CO_API_KEY: "CO_API_KEY";
                AZURE_OPENAI_ENDPOINT: "AZURE_OPENAI_ENDPOINT";
                AZURE_OPENAI_API_KEY: "AZURE_OPENAI_API_KEY";
                GROQ_BASE_URL: "GROQ_BASE_URL";
                GROQ_API_KEY: "GROQ_API_KEY";
                TOGETHER_BASE_URL: "TOGETHER_BASE_URL";
                TOGETHER_API_KEY: "TOGETHER_API_KEY";
                MISTRAL_API_KEY: "MISTRAL_API_KEY";
            }>>;
            companion: z.ZodArray<z.ZodEnum<{
                GOOGLE_GEMINI_BASE_URL: "GOOGLE_GEMINI_BASE_URL";
                GOOGLE_VERTEX_BASE_URL: "GOOGLE_VERTEX_BASE_URL";
                GOOGLE_CLOUD_PROJECT: "GOOGLE_CLOUD_PROJECT";
                GOOGLE_CLOUD_LOCATION: "GOOGLE_CLOUD_LOCATION";
                GOOGLE_API_KEY: "GOOGLE_API_KEY";
                GEMINI_API_KEY: "GEMINI_API_KEY";
                GCE_METADATA_HOST: "GCE_METADATA_HOST";
                GCE_METADATA_IP: "GCE_METADATA_IP";
                OPENAI_BASE_URL: "OPENAI_BASE_URL";
                OPENAI_API_KEY: "OPENAI_API_KEY";
                ANTHROPIC_BASE_URL: "ANTHROPIC_BASE_URL";
                ANTHROPIC_API_KEY: "ANTHROPIC_API_KEY";
                CO_API_URL: "CO_API_URL";
                CO_API_KEY: "CO_API_KEY";
                AZURE_OPENAI_ENDPOINT: "AZURE_OPENAI_ENDPOINT";
                AZURE_OPENAI_API_KEY: "AZURE_OPENAI_API_KEY";
                GROQ_BASE_URL: "GROQ_BASE_URL";
                GROQ_API_KEY: "GROQ_API_KEY";
                TOGETHER_BASE_URL: "TOGETHER_BASE_URL";
                TOGETHER_API_KEY: "TOGETHER_API_KEY";
                MISTRAL_API_KEY: "MISTRAL_API_KEY";
            }>>;
            client: z.ZodString;
            verified: z.ZodBoolean;
            note: z.ZodOptional<z.ZodString>;
            kind: z.ZodLiteral<"env_var">;
        }, z.core.$strict>, z.ZodObject<{
            option: z.ZodString;
            needsRestTransport: z.ZodBoolean;
            client: z.ZodString;
            verified: z.ZodBoolean;
            note: z.ZodOptional<z.ZodString>;
            kind: z.ZodLiteral<"sdk_option">;
        }, z.core.$strict>, z.ZodObject<{
            client: z.ZodString;
            verified: z.ZodBoolean;
            note: z.ZodOptional<z.ZodString>;
            kind: z.ZodLiteral<"dns_in_sealed_network">;
        }, z.core.$strict>, z.ZodObject<{
            client: z.ZodString;
            verified: z.ZodBoolean;
            note: z.ZodOptional<z.ZodString>;
            kind: z.ZodLiteral<"none">;
        }, z.core.$strict>], "kind">>;
        streaming: z.ZodArray<z.ZodEnum<{
            sse: "sse";
            aws_event_stream: "aws_event_stream";
            json_array: "json_array";
            json_lines: "json_lines";
        }>>;
        errors: z.ZodObject<{
            rateLimit: z.ZodString;
            tokenLimit: z.ZodString;
            refusal: z.ZodString;
            badToolJson: z.ZodString;
            cutOffStream: z.ZodString;
        }, z.core.$strict>;
        routesTo: z.ZodOptional<z.ZodLiteral<"local_aws_front">>;
        notes: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelCatalog = z.infer<typeof ModelCatalogSchema>;
/** A company's own gateway (a LiteLLM proxy, an internal gateway): one public HTTPS host an admin adds once at setup. Authorization to add one is Cloud's later lane; this is the shape only. */
export declare const CompanyGatewayRowSchema: z.ZodObject<{
    id: z.ZodString;
    host: z.ZodString;
    family: z.ZodEnum<{
        cohere: "cohere";
        gemini: "gemini";
        openai_compatible: "openai_compatible";
        anthropic_messages: "anthropic_messages";
    }>;
    auth: z.ZodDiscriminatedUnion<[z.ZodObject<{
        scheme: z.ZodLiteral<"bearer">;
    }, z.core.$strict>, z.ZodObject<{
        scheme: z.ZodLiteral<"header">;
        name: z.ZodString;
    }, z.core.$strict>], "scheme">;
    pathPrefix: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CompanyGatewayRow = z.infer<typeof CompanyGatewayRowSchema>;
export declare const GATEWAY_REFUSAL_CODES: readonly ["empty", "too_long", "scheme", "userinfo", "wildcard", "path", "query", "bad_characters", "port", "ip_literal", "not_lowercase", "bad_label", "localhost", "not_public", "too_many", "invalid_row", "duplicate_id", "duplicate_host", "confusable_host"];
export type GatewayRefusalCode = (typeof GATEWAY_REFUSAL_CODES)[number];
/** The words for each refusal, fixed in code: they never carry the text that was refused. */
export declare const GATEWAY_REFUSAL_WORDS: Record<GatewayRefusalCode, string>;
export interface GatewayIssue {
    readonly index: number;
    readonly code: GatewayRefusalCode;
    readonly message: string;
}
export type GatewayRowsCheck = {
    ok: true;
    rows: CompanyGatewayRow[];
} | {
    ok: false;
    issues: GatewayIssue[];
};
/**
 * A project's gateway rows against the built-in rows: at most 20, each one valid, ids unique and never a built-in id, one host in one shape (a host equal to a built-in row's host, or to another gateway's, with a different
 * family is confusable and refused), no address, no `localhost`. Returns fixed codes and fixed words; the refused text is never echoed. Never throws.
 */
export declare function checkCompanyGatewayRows(input: unknown, builtinRows: readonly (Pick<ModelCatalogRow, "id" | "hosts" | "family"> & {
    readonly authHosts?: readonly string[];
    readonly hostSuffixes?: readonly string[];
})[]): GatewayRowsCheck;
