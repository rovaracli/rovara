import { isInboundCredentialHeader, normalizeHeaderName } from "./credential-header.js";
import type { ModelEgressFrame } from "./frame.js";
import { type EgressRoute } from "./families.js";
import type { ModelEgressRefusal } from "./refusals.js";
import { type ModelEgressConnection, type ModelEgressRow } from "./schemes.js";
export { isInboundCredentialHeader, normalizeHeaderName };
/** Every inbound credential header removed; what is left is not yet checked against the allow list. */
export declare function dropInboundCredentials(headers: ReadonlyArray<readonly [string, string]>): Array<[string, string]>;
export interface OutboundRequest {
    /** The exact host (the row's, or a Vertex row's for the connected location). Always port 443 over https. */
    readonly host: string;
    readonly method: "POST";
    readonly path: string;
    /** The query string without its `?`, credential included for the `query:key` scheme. */
    readonly query: string;
    /** Lower-case names, each once. Includes exactly one credential (or, for `query:key`, none: the key is in the query). */
    readonly headers: ReadonlyArray<readonly [string, string]>;
    readonly body: Uint8Array;
}
export type BuildOutcome = {
    readonly ok: true;
    readonly request: OutboundRequest;
    readonly route: EgressRoute;
    /** The maximum output the request carries (the client's, or the row's default the proxy set), for the reservation. */
    readonly maxOutputTokens: number | undefined;
    /** The request names a file or cached content: reserve for input the body does not hold. */
    readonly externalInput: boolean;
} | {
    readonly ok: false;
    readonly refusal: ModelEgressRefusal;
    readonly notRun?: string;
};
/** The refused words for a secret the core cannot place: empty, too long, or holding a control character (it would be a header injection). Never echoes the secret. */
export declare function assertPlaceableSecret(secret: string): void;
/**
 * The outbound request for one frame, or the refusal. In order: route and check the frame (`families.ts`), drop every inbound credential, keep only the family's allow-listed headers (a value with a control character or over 1 KB, a
 * header written with a fold, or a duplicate allowed header refuses the call, `bad_request`), then add exactly one credential. A JSON body gets the row's default maximum output spliced into its own text when it names none (every other byte is the client's). `secret` is the key (or the minted token) for this call; it is placed and not kept.
 */
export declare function buildOutboundRequest(row: ModelEgressRow, connection: ModelEgressConnection, frame: ModelEgressFrame, secret: string): BuildOutcome;
/** How many credentials a request carries: credential-named headers plus a `key` query pair. A built request has exactly one. */
export declare function countCredentials(request: Pick<OutboundRequest, "headers" | "query">): number;
