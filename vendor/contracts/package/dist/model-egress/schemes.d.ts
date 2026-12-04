import { z } from "zod";
import { type CompanyGatewayRow, type ModelCatalogRow, type ModelFamily } from "../model-catalog.js";
/** How the one real credential is added to a call. `sigv4` is a type only: not built (DECISIONS 163b D8); a row that uses it answers the not-run sentence below. */
export declare const MODEL_EGRESS_SCHEMES: readonly ["bearer", "header:x-goog-api-key", "header:x-api-key", "header:api-key", "query:key", "gcp-oauth:federation", "gcp-oauth:key-file", "sigv4"];
export declare const ModelEgressSchemeSchema: z.ZodEnum<{
    bearer: "bearer";
    sigv4: "sigv4";
    "header:x-goog-api-key": "header:x-goog-api-key";
    "header:x-api-key": "header:x-api-key";
    "header:api-key": "header:api-key";
    "query:key": "query:key";
    "gcp-oauth:federation": "gcp-oauth:federation";
    "gcp-oauth:key-file": "gcp-oauth:key-file";
}>;
export type ModelEgressScheme = z.infer<typeof ModelEgressSchemeSchema>;
export declare const SIGV4_NOT_RUN_SENTENCE = "not run: Bedrock real calls need the AWS account connection (TE-F6)";
/** The protocol families are the catalog's (F0a). */
export type ModelEgressFamily = ModelFamily;
/** A scheme whose secret is a token minted per company (Google OAuth), not a stored key: the adapter mints it, the core only places it. */
export declare const isTokenScheme: (scheme: ModelEgressScheme) => boolean;
/** Micro-dollars per million tokens (so $3.00 per million tokens is 3000000): whole numbers all the way, no floating-point money. */
export declare const ModelEgressPriceRatesSchema: z.ZodObject<{
    inputMicrosPerMTok: z.ZodNumber;
    outputMicrosPerMTok: z.ZodNumber;
}, z.core.$strict>;
export type ModelEgressPriceRates = z.infer<typeof ModelEgressPriceRatesSchema>;
export declare const ModelEgressPriceSchema: z.ZodObject<{
    model: z.ZodString;
    inputMicrosPerMTok: z.ZodNumber;
    outputMicrosPerMTok: z.ZodNumber;
}, z.core.$strict>;
/** An Azure OpenAI row's deployment and API version, as data: the path and the one `api-version` a call may carry. */
export declare const ModelEgressAzureSchema: z.ZodObject<{
    deployment: z.ZodString;
    apiVersion: z.ZodString;
}, z.core.$strict>;
/** The fields a model-egress row adds to a catalog row. */
export declare const ModelEgressExtraSchema: z.ZodObject<{
    scheme: z.ZodEnum<{
        bearer: "bearer";
        sigv4: "sigv4";
        "header:x-goog-api-key": "header:x-goog-api-key";
        "header:x-api-key": "header:x-api-key";
        "header:api-key": "header:api-key";
        "query:key": "query:key";
        "gcp-oauth:federation": "gcp-oauth:federation";
        "gcp-oauth:key-file": "gcp-oauth:key-file";
    }>;
    defaultMaxOutputTokens: z.ZodNumber;
    prices: z.ZodArray<z.ZodObject<{
        model: z.ZodString;
        inputMicrosPerMTok: z.ZodNumber;
        outputMicrosPerMTok: z.ZodNumber;
    }, z.core.$strict>>;
    fallbackPrice: z.ZodOptional<z.ZodObject<{
        inputMicrosPerMTok: z.ZodNumber;
        outputMicrosPerMTok: z.ZodNumber;
    }, z.core.$strict>>;
    azure: z.ZodOptional<z.ZodObject<{
        deployment: z.ZodString;
        apiVersion: z.ZodString;
    }, z.core.$strict>>;
    externalInputReserveTokens: z.ZodOptional<z.ZodNumber>;
    maxOutputField: z.ZodOptional<z.ZodEnum<{
        max_tokens: "max_tokens";
        max_completion_tokens: "max_completion_tokens";
    }>>;
}, z.core.$strict>;
export type ModelEgressExtra = z.infer<typeof ModelEgressExtraSchema>;
/** What the routing rules read of the catalog row: its id, hosts, family and fixed path prefix. A gateway row fits as well as a built-in one. */
export type ModelEgressCatalogPart = Pick<ModelCatalogRow, "id" | "hosts" | "hostSuffixes" | "family" | "pathPrefix">;
export type ModelEgressRow = ModelEgressCatalogPart & ModelEgressExtra;
export type ModelEgressRowParse = {
    readonly ok: true;
    readonly row: ModelEgressRow;
    readonly catalog: ModelCatalogRow;
} | {
    readonly ok: false;
    readonly reason: string;
};
/** Whether the catalog row says the provider takes this scheme (`query:key` is the legacy Gemini REST form, which the catalog does not list: allowed for the Gemini and Vertex families only). */
export declare function catalogAllowsScheme(auth: ModelCatalogRow["auth"], family: ModelFamily, scheme: ModelEgressScheme): boolean;
/**
 * One model-egress row from untrusted JSON: the catalog's keys are parsed by F0a's own schema, the extra keys by `ModelEgressExtraSchema`, and an unknown key is refused. The scheme must be one the catalog row lists (a Google
 * token scheme for `gcp_oauth`), federation versus key file being the source record's choice. The reason is a short fixed phrase, never the refused text.
 */
export declare function parseModelEgressRow(input: unknown): ModelEgressRowParse;
/** A company gateway row as an egress row: its one host, its family and prefix, with the extras the source record carries. The scheme must be the gateway's own (`bearer`, or its one named header). */
export declare function gatewayEgressRow(gateway: CompanyGatewayRow, extra: Omit<ModelEgressExtra, "scheme">): ModelEgressRow | undefined;
/** What the adapter knows about the connected source that the row cannot say: a Vertex source's project and location. Comes from the adapter's own record, never from a frame. */
export declare const ModelEgressConnectionSchema: z.ZodObject<{
    host: z.ZodOptional<z.ZodString>;
    vertex: z.ZodOptional<z.ZodObject<{
        project: z.ZodString;
        location: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelEgressConnection = z.infer<typeof ModelEgressConnectionSchema>;
