export declare const CONTRACT_LIMITS: {
    readonly files: 64;
    readonly characters: 65536;
    readonly depth: 12;
    readonly nodes: 256;
};
export type ContractSourceKind = "fixture" | "inference" | "output_schema";
export interface ContractSource {
    kind: ContractSourceKind;
    path: string;
    pointer: string;
}
export type AnswerShape = {
    source: ContractSource;
} & ({
    type: "object";
    fields: {
        name: string;
        required: boolean;
        shape: AnswerShape;
    }[];
} | {
    type: "array";
    items: AnswerShape;
} | {
    type: "number" | "integer";
    minimum?: number;
    maximum?: number;
} | {
    type: "string" | "boolean" | "null";
});
export interface ServiceContract {
    source: ContractSource;
    shape: AnswerShape;
}
export interface ContractFile {
    kind: ContractSourceKind;
    path: string;
    content: string | null;
}
export type ContractReason = "selected" | "lower_priority" | "invalid_input" | "unreadable" | "too_large" | "invalid_json" | "unsupported_inference" | "unsupported_shape";
export interface ContractInputResult {
    index: number;
    reason: ContractReason;
}
export type ContractResult = {
    status: "found";
    contract: ServiceContract;
    inputs: ContractInputResult[];
} | {
    status: "not_found";
    message: "No contract found";
    reason: "too_many_inputs" | "no_supported_input";
    inputs: ContractInputResult[];
};
/** What an adapter says about one file. "example" is a sample answer (shape inferred from its types);
 * "schema" is a JSON-Schema subset (shape taken from it). Anything the adapter cannot understand exactly is "unsupported". */
export type AdapterRead = {
    status: "ok";
    form: "example" | "schema";
    value: unknown;
    pointer: string;
} | {
    status: "unsupported";
    reason: "invalid_json" | "unsupported_inference";
};
/** One outside service's way of finding its contract. `kinds` is the priority order: the first supported file of the
 * first kind wins. `errorCases` are the labelled failure answers the mock config carries (fixed words, no echoed input).
 * A `read` that throws or returns anything unexpected counts as unsupported, never as a guess. */
export interface ContractAdapter {
    service: string;
    kinds: readonly ContractSourceKind[];
    errorCases: readonly {
        scenario: string;
        status?: number;
    }[];
    /** Keys of the independent error rates a mock config carries (each 0 to 1, summing to at most 1; all default to 0). */
    errorRateKeys: readonly string[];
    read(file: {
        kind: ContractSourceKind;
        path: string;
        content: string;
    }): AdapterRead;
}
interface Budget {
    nodes: number;
}
export declare function shapeFromValue(value: unknown, source: ContractSource, depth: number, budget: Budget): AnswerShape;
export declare function shapeFromSchema(value: unknown, source: ContractSource, depth: number, budget: Budget): AnswerShape;
/** Inputs must be classified by the caller for one service. All decisions are indexed
 * back to the input list; no raw response values or inference source are retained. */
export declare function findServiceContract(adapter: ContractAdapter, files: readonly ContractFile[]): ContractResult;
/** Validate the normalized contract at the generator/config boundary too. */
export declare function isServiceContract(value: unknown): value is ServiceContract;
export {};
