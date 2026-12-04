import type { ModelCatalogRow } from "./model-catalog.js";
import { type HeaderBag, type ModelReply } from "./model-family-common.js";
import { type GeminiCredential, type GeminiMode } from "./model-family-gemini.js";
/** What a row must have to be served: a catalog row and a company gateway row both fit. */
export interface ServableRow {
    readonly id: string;
    readonly family: ModelCatalogRow["family"];
    readonly pathPrefix?: string | undefined;
    readonly routesTo?: ModelCatalogRow["routesTo"];
}
export interface ModelHelperRequest {
    readonly method: string;
    readonly path: string;
    readonly query: string;
    readonly headers: HeaderBag;
    readonly body?: string | Uint8Array | undefined;
}
export interface ServeOptions {
    /** The scripted reply to render (TE-F2 picks it). Undefined: the answer is "no script". */
    readonly reply: ModelReply | undefined;
    /** Ids in the answer come from this seed. */
    readonly seed: string;
    readonly lineEnding?: "lf" | "crlf";
    /** The `created` time written into an OpenAI-compatible answer; this code has no clock. */
    readonly created?: number;
}
export interface ServedInfo {
    readonly rowId: string;
    readonly family: ModelCatalogRow["family"];
    readonly operation: string;
    readonly mode: GeminiMode | "openai_compatible";
    readonly credential: GeminiCredential;
}
export interface ModelHelperResponse {
    readonly status: number;
    /** Lowercase names. */
    readonly headers: Readonly<Record<string, string>>;
    readonly body: string;
    /** What was served, for the evidence ledger; undefined when the request did not reach an operation. */
    readonly served: ServedInfo | undefined;
}
export declare const SERVE_ERROR_WORDS: {
    readonly unknown_row: "no model row for this address";
    readonly bad_request: "this request is not one the model helper serves";
    readonly body_too_large: "the request body is too large";
    readonly no_script: "no scripted reply was set for this call";
    readonly family_not_built: "this API shape is not served by the model helper yet";
    readonly operation_not_built: "this operation is not served by the model helper yet";
    readonly routes_to_local_aws_front: "this row is served by the local AWS front, not by the model helper";
    readonly route_not_for_row: "this path does not belong to this row";
    readonly internal_error: "the model helper could not build this answer";
};
export type ServeErrorCode = keyof typeof SERVE_ERROR_WORDS;
/**
 * One request, one answer. Finds the row by the `/p/<rowId>` prefix, then routes by the row's family: Gemini and Vertex by `routeGeminiRequest`, the OpenAI-compatible family by `routeOpenAiCompatibleRequest`;
 * Anthropic and Cohere are TE-F2's, Bedrock is the local AWS front's. The body is checked for size first (1 MiB). Never throws: a fixed error answer (404, 405, 413, 421, 501, or 500 `internal_error`) comes back instead.
 */
export declare function serveModelRequest(rows: readonly ServableRow[], request: ModelHelperRequest, options: ServeOptions): ModelHelperResponse;
