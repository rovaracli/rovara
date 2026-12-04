import type { ModelEgressFamily } from "./model-egress/schemes.js";
import type { VendorFamily } from "./vendor-family.js";
export declare const PRODUCT_ROWS: readonly ["gemini", "vertex", "bedrock", "openai", "openrouter", "anthropic", "endpoint"];
export type ProductRow = (typeof PRODUCT_ROWS)[number];
/** The rows whose project key is a plain token the gateway holds (OpenAI, OpenRouter, Anthropic, and AI-STORES V3-4 the project's own OpenAI-compatible address): no scope header, one call at a time, the model named in the body. */
export declare const PRODUCT_PLAIN_ROWS: readonly ["openai", "openrouter", "anthropic", "endpoint"];
export type ProductPlainRow = (typeof PRODUCT_PLAIN_ROWS)[number];
/** A row that serves models of every vendor names no one vendor family: its judge pin carries this word instead (the API's own, as Bedrock's). `endpoint` is the project's own address: the admin names its models, so any plain model name goes. */
export type ProductJudgeFamily = VendorFamily | "bedrock" | "openrouter" | "endpoint";
export interface ProductPlainWire {
    /** Put between `/v1/product/<segment>` and the client's path (OpenRouter's API lives under `/api`). */
    readonly gatewayPathPrefix: string;
    /** The exact paths a call may have (after the row prefix and the per-exec token), and nothing else. */
    readonly paths: readonly string[];
    /** The exact queries a call may carry ("" is none). */
    readonly queries: readonly string[];
    /** The sandbox's SDK variables: the base URL (with the path the SDK adds its operation to) and the dummy key variables. */
    readonly sandbox: {
        readonly baseUrl: string;
        readonly basePath: string;
        readonly keys: readonly string[];
    };
}
export interface ProductFamilySpec {
    readonly row: ProductRow;
    readonly label: string;
    /** The wire shape the sandbox's client speaks: error bodies, outbound header allow list, scripted replies. */
    readonly wire: ModelEgressFamily;
    readonly judgeFamily: ProductJudgeFamily;
    /** The path segment under `/v1/product/` on the gateway. */
    readonly segment: ProductRow;
    /** Every variable the fresh eval sandbox sets for the row (names only). */
    readonly boxVariables: readonly string[];
    /** The model helper's row line (`rows.json`): the helper's family and the row's own API prefix. */
    readonly helper: {
        readonly family: ModelEgressFamily;
        readonly pathPrefix?: string;
        readonly routesTo?: "local_aws_front";
    };
    readonly plain?: ProductPlainWire;
    /** The words an eval's approval sentence adds about whose key pays, when the row's own are not the plain-token default ("<label> calls are billed to this project's own <label> key and ..."). */
    readonly costWords?: string;
}
export declare const PRODUCT_FAMILIES: Readonly<Record<ProductRow, ProductFamilySpec>>;
/** The table's entry for a row id, or undefined (never reads a prototype name). */
export declare function productFamilyOf(row: unknown): ProductFamilySpec | undefined;
/** The plain-token entry for a row id, or undefined (Gemini, Vertex, Bedrock and any other id). */
export declare function productPlainOf(row: unknown): (ProductFamilySpec & {
    readonly plain: ProductPlainWire;
}) | undefined;
/**
 * The gateway path (under `/v1/product/<segment>`) and query a plain-token call may take, or undefined: the path must be exactly one of the row's and the query exactly one of its queries.
 * Pure string match: no decoding, so an encoded or dotted path is simply not on the list.
 */
export declare function productPlainTarget(row: unknown, path: string, query: string): {
    readonly path: string;
    readonly query: string;
} | undefined;
/** Every variable the fresh eval sandbox sets for some row: the dry run never reports one of these as missing. */
export declare const PRODUCT_BOX_VARIABLES: readonly string[];
