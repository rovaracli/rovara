import { type OpenAiOperation } from "./model-family-openai.js";
import { type HeaderBag, type ModelReply, type SseLineEnding } from "./model-family-common.js";
export declare const GEMINI_OPERATIONS: readonly ["generateContent", "streamGenerateContent", "countTokens", "embedContent", "batchEmbedContents"];
export type GeminiOperation = (typeof GEMINI_OPERATIONS)[number];
export declare const GEMINI_MODES: readonly ["ai_studio", "vertex_express", "vertex_project", "openai_compatible"];
export type GeminiMode = (typeof GEMINI_MODES)[number];
export declare const GEMINI_ROUTE_REFUSALS: readonly ["method_not_allowed", "bad_path", "unsupported_path", "unsupported_operation", "bad_model", "bad_query", "too_large"];
export type GeminiRouteRefusal = (typeof GEMINI_ROUTE_REFUSALS)[number];
export type GeminiStreamKind = "none" | "sse" | "json_array";
export type GeminiCredential = "x-goog-api-key" | "authorization" | "query_key" | "none";
/**
 * Whether the integer form of the enums (`enum-encoding=int`, sent by the legacy REST clients) is proven. It is NOT: the redirect check used the string form "STOP" and the legacy client parsed it. The integer form is
 * built (the proto numbering below) and tested as built, never as verified.
 */
export declare const GEMINI_INT_ENCODING_VERIFIED = false;
export interface GeminiRouteRequest {
    readonly method: string;
    /** The path without the query string. */
    readonly path: string;
    /** The raw query string, with or without a leading `?`. */
    readonly query: string;
    readonly headers: HeaderBag;
}
export interface GeminiRoute {
    readonly ok: true;
    readonly operation: GeminiOperation | OpenAiOperation;
    /** The model in the path; undefined for the OpenAI-compatible forms (the model is in the body). */
    readonly model: string | undefined;
    readonly mode: GeminiMode;
    readonly apiVersion: string;
    readonly project: string | undefined;
    readonly location: string | undefined;
    /** What a `streamGenerateContent` call wants back: SSE for `alt=sse`, otherwise the JSON array the legacy REST clients parse. "none" for every other operation. */
    readonly stream: GeminiStreamKind;
    readonly enumEncoding: "string" | "int";
    /** Which credential the client sent (never its value): the helper drops all of them. */
    readonly credential: GeminiCredential;
}
export type GeminiRouteResult = GeminiRoute | {
    readonly ok: false;
    readonly reason: GeminiRouteRefusal;
};
/**
 * The operation, model, mode, API version and stream kind of a Gemini request, from every path form of the redirect check (AI Studio, Vertex express, Vertex project and location, the OpenAI-compatible forms).
 * Any API version prefix is accepted. Refuses with a fixed reason: a method other than POST, a path with an encoded character, a `..`, an empty segment or a character outside a plain path, an unknown route or
 * operation, a bad model, a bad query. Never throws, never keeps a credential's value, looks at lengths before it looks at content.
 */
export declare function routeGeminiRequest(request: GeminiRouteRequest): GeminiRouteResult;
export interface GeminiBuildOptions {
    readonly model: string;
    /** Ids come from this seed, never a clock or a random source. */
    readonly seed: string;
    readonly enumEncoding?: "string" | "int";
    /** The size of a streamed text piece, in characters. */
    readonly chunkChars?: number;
}
export type GeminiGenerateContentResponse = Record<string, unknown>;
/** One `GenerateContentResponse`: a candidate with the reply's text and tool calls, its finish reason, usage metadata, the model version and a seeded response id. */
export declare function buildGeminiGenerateContent(reply: ModelReply, options: GeminiBuildOptions): GeminiGenerateContentResponse;
/** The chunks of a streamed answer: each a full `GenerateContentResponse` holding a piece of the text; the last holds the tool calls, the finish reason and the usage. Never more than 20,000 of them. */
export declare function buildGeminiStreamChunks(reply: ModelReply, options: GeminiBuildOptions): GeminiGenerateContentResponse[];
/** An SSE body: `data: <json>` and a blank line per chunk. No `[DONE]` for Gemini. Python needs `data: ` with the space. */
export declare function geminiSseBody(chunks: readonly GeminiGenerateContentResponse[], lineEnding: SseLineEnding): string;
/** The JSON array the legacy REST clients (google-generativeai, vertexai) parse: `[{...},\n{...}]`. */
export declare function geminiJsonArrayBody(chunks: readonly GeminiGenerateContentResponse[]): string;
export declare const GCE_METADATA_HOST_VARIABLE = "GCE_METADATA_HOST";
/** Python's google-auth needs this one too (JS needs only the host variable): UNVERIFIED for clients other than the ones the redirect check ran. */
export declare const GCE_METADATA_IP_VARIABLE = "GCE_METADATA_IP";
/** The token the emulation hands out: a fixed placeholder built at run time. The real token exists only in the egress function. */
export declare const GCE_DUMMY_TOKEN: string;
export declare const GCE_PLACEHOLDER_EMAIL = "rovara-helper@rovara-test.iam.gserviceaccount.invalid";
export declare const GCE_METADATA_ROUTES: readonly [{
    readonly route: "ping";
    readonly path: "/";
    readonly note: "Python's reachability ping";
}, {
    readonly route: "instance";
    readonly path: "/computeMetadata/v1/instance";
    readonly note: "directory listing";
}, {
    readonly route: "project_id";
    readonly path: "/computeMetadata/v1/project/project-id";
    readonly note: "the connected project id, not secret";
}, {
    readonly route: "service_account";
    readonly path: "/computeMetadata/v1/instance/service-accounts/default/";
    readonly note: "with ?recursive=true: JSON email, aliases, scopes";
}, {
    readonly route: "service_account_token";
    readonly path: "/computeMetadata/v1/instance/service-accounts/default/token";
    readonly note: "?scopes=...: JSON access_token, expires_in, token_type";
}];
export type GceMetadataRoute = (typeof GCE_METADATA_ROUTES)[number]["route"];
export type MetadataRouteResult = {
    ok: true;
    route: GceMetadataRoute;
} | {
    ok: false;
    status: 403 | 404 | 405;
};
/** Which metadata route a request is. The real server refuses a request without `Metadata-Flavor: Google` (403), a method other than GET (405) and anything it does not have (404). */
export declare function routeMetadataRequest(request: GeminiRouteRequest): MetadataRouteResult;
export interface MetadataResponse {
    readonly status: number;
    /** Lowercase names. `metadata-flavor: Google` is on every answer, refusals included. */
    readonly headers: Readonly<Record<string, string>>;
    readonly body: string;
}
/** The answer of the emulated metadata server. `projectId` is the connected project's id (plain, not secret); a malformed one is a 500, not a made-up answer. */
export declare function serveMetadataRequest(request: GeminiRouteRequest, options: {
    readonly projectId: string;
}): MetadataResponse;
