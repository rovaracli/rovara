export declare const OPENAPI_FAKE_LIMITS: {
    readonly operations: 256;
    /** `$ref` hops and schema nodes expanded across the WHOLE document, so a ref chain cannot make building slow. */
    readonly documentNodes: 20000;
    /** Nodes one operation's answer may expand to (the finder refuses past 256 anyway). */
    readonly operationNodes: 256;
    readonly depth: 12;
    readonly pathCharacters: 2048;
};
export type OpenApiFakeAnswer = {
    status: number;
    body: unknown;
};
interface Operation {
    method: string;
    template: string;
    pattern: RegExp;
    literalSegments: number;
    segments: number;
    answer: OpenApiFakeAnswer | "unsupported";
}
export type OpenApiFake = {
    status: "built";
    basePath: string;
    operations: readonly Operation[];
} | {
    status: "not_built";
    reason: "spec_unreadable";
};
export type OpenApiFakeResult = {
    kind: "served";
    status: number;
    body: unknown;
} | {
    kind: "cannot_answer";
    reason: "operation_unknown" | "operation_unsupported";
};
/** Builds the fake for one parsed OpenAPI 3.x document. `path` is where it came from (kept only as the contract's provenance, never shown). */
export declare function buildOpenApiFake(document: unknown, path: string): OpenApiFake;
/** The fake's answer to one call. The query and fragment are ignored; the server's base path is tried stripped first. */
export declare function answerOpenApiFake(fake: OpenApiFake, method: string, requestPath: string): OpenApiFakeResult;
export interface SerializedOpenApiOperation {
    method: string;
    template: string;
    answer: {
        status: number;
        body?: unknown;
    } | "unsupported";
}
export interface SerializedOpenApiFake {
    status: "built";
    basePath: string;
    operations: SerializedOpenApiOperation[];
}
/** The storable form of a built fake. Undefined for a fake that is not built. */
export declare function serializeOpenApiFake(fake: OpenApiFake): SerializedOpenApiFake | undefined;
/**
 * The fake of a serialized form, or undefined for anything that is not one: the value is checked here again (it came from a file), so an unknown method, a template this adapter would not have built, a method on a
 * template it cannot match, a status outside 2xx or a count past the limits is refused as a WHOLE, never partly served.
 */
export declare function reviveOpenApiFake(value: unknown): OpenApiFake | undefined;
export {};
