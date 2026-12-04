import type { ModelEgressRefusal } from "./refusals.js";
import type { ModelEgressFrame } from "./frame.js";
import { type ModelEgressConnection, type ModelEgressFamily, type ModelEgressRow } from "./schemes.js";
export declare const MODEL_EGRESS_PATH_MAX = 512;
export declare const MODEL_EGRESS_QUERY_MAX = 1024;
export declare const MODEL_EGRESS_HEADER_VALUE_MAX = 1024;
/** The outbound header allow list for a family: nothing else leaves, whatever the client sent. */
export declare const modelEgressAllowedHeaders: (family: ModelEgressFamily) => readonly string[];
export type EgressRouteRefusal = {
    readonly ok: false;
    readonly refusal: ModelEgressRefusal;
    readonly notRun?: string;
};
/** The refusal for a path of a shape no client sends: `..`, encoded slashes (single or double encoded), `@`, a backslash, an absolute-form target, a second `?`, a control character, an over-long path. */
export declare function checkEgressPathSyntax(path: string): EgressRouteRefusal | undefined;
export interface EgressQueryOutcome {
    readonly ok: true;
    /** The allowed pairs, in order, spelled canonically (`$alt` stays `$alt`). The inbound `key` is already gone. */
    readonly pairs: ReadonlyArray<readonly [string, string]>;
}
/**
 * The query as the proxy will send it. The inbound `key` (any case, any percent-encoding of its name, duplicates included) is removed: it is a credential. Only `alt` and `$alt` (Gemini and Vertex) and `api-version` (an Azure row, which
 * REQUIRES it equal to the row's) are allowed; any other key is `not_allowed`; a `?`, a `#`, a control character, a percent sign in a value, or a duplicate allowed key is `bad_request`.
 */
export declare function checkEgressQuery(row: Pick<ModelEgressRow, "family" | "azure">, query: string): EgressQueryOutcome | EgressRouteRefusal;
export type EgressStreaming = "never" | "always" | "by_body";
export interface EgressRoute {
    readonly ok: true;
    /** The exact host the call goes to: the row's, or a Vertex row's host for the connected location. */
    readonly host: string;
    /** The provider path: the row's fixed prefix, then the checked client path. */
    readonly path: string;
    /** The family's operation name (`generateContent`, `chat/completions`, `messages`, ...). */
    readonly operation: string;
    /** The model the path names (Gemini, Vertex, an Azure deployment); undefined where the body names it. */
    readonly model: string | undefined;
    readonly streaming: EgressStreaming;
    /** The allowed query pairs. */
    readonly query: ReadonlyArray<readonly [string, string]>;
    readonly allowedHeaders: readonly string[];
}
/**
 * Whether a call may go to this row at all, and where. Checks, in order: the row is served (a Bedrock or `sigv4` row answers `not_allowed` with the not-run sentence), the method is `POST`, the path's shape, the query, and the
 * family's path allow list. A Vertex path must name the CONNECTED project and location: another project is `not_allowed`, even when a token could reach it. No client-supplied text reaches the host.
 */
export declare function routeEgressRequest(row: ModelEgressRow, connection: ModelEgressConnection, frame: Pick<ModelEgressFrame, "method" | "path" | "query">): EgressRoute | EgressRouteRefusal;
