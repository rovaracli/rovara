import { z } from "zod";
export declare const API_SAMPLE_SCHEMA_VERSION: "rovara-api-sample/v1";
/** An API sample is at most this many bytes (the evidence artifact cap for `api_sample_json`). */
export declare const API_SAMPLE_MAX_BYTES = 16384;
export declare const API_SAMPLE_MAX_DEPTH = 8;
export declare const API_SAMPLE_MAX_NODES = 300;
export declare const API_SAMPLE_MAX_KEYS = 40;
export declare const API_SAMPLE_MAX_SAFE_PATHS = 50;
export declare const API_SAMPLE_CHANGED_PATHS_MAX = 50;
/** The headers a sample keeps. Everything else, `x-*` included, is dropped. */
export declare const API_SAMPLE_HEADER_ALLOW: readonly ["content-type", "content-length", "cache-control", "x-request-id", "x-amzn-requestid"];
/** A JSON path on the "safe to show" list: dot-separated keys, `[]` for any array element (`items[].status`). */
export declare const SafeJsonPathSchema: z.ZodString;
export declare const SafeJsonPathsSchema: z.ZodArray<z.ZodString>;
/** The structure of a JSON value with its leaves replaced. A string is `<string n>`, so a reader sees a value was there and how long, never what. */
export type SampleNode = null | boolean | number | string | SampleNode[] | {
    [key: string]: SampleNode;
};
export declare const ApiSampleSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-api-sample/v1">;
    method: z.ZodEnum<{
        GET: "GET";
        POST: "POST";
        PUT: "PUT";
        PATCH: "PATCH";
        DELETE: "DELETE";
    }>;
    path: z.ZodString;
    status: z.ZodNumber;
    request: z.ZodObject<{
        headers: z.ZodRecord<z.ZodEnum<{
            "content-type": "content-type";
            "content-length": "content-length";
            "cache-control": "cache-control";
            "x-amzn-requestid": "x-amzn-requestid";
            "x-request-id": "x-request-id";
        }> & z.core.$partial, z.ZodString>;
        body: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"json">;
            value: z.ZodType<SampleNode, unknown, z.core.$ZodTypeInternals<SampleNode, unknown>>;
            truncated: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"non_json">;
            bytes: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"empty">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>;
    response: z.ZodObject<{
        headers: z.ZodRecord<z.ZodEnum<{
            "content-type": "content-type";
            "content-length": "content-length";
            "cache-control": "cache-control";
            "x-amzn-requestid": "x-amzn-requestid";
            "x-request-id": "x-request-id";
        }> & z.core.$partial, z.ZodString>;
        body: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"json">;
            value: z.ZodType<SampleNode, unknown, z.core.$ZodTypeInternals<SampleNode, unknown>>;
            truncated: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"non_json">;
            bytes: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"empty">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>;
}, z.core.$strict>;
export type ApiSample = z.infer<typeof ApiSampleSchema>;
export interface ApiSampleInput {
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    /** The approved fixed path (no query). */
    path: string;
    status: number;
    requestHeaders?: Readonly<Record<string, string>> | undefined;
    requestBody?: Uint8Array | undefined;
    responseHeaders?: Readonly<Record<string, string>> | undefined;
    responseBody?: Uint8Array | undefined;
    /** The scenario's approved "safe to show" JSON paths. Absent or empty: every value is a placeholder. */
    safePaths?: readonly string[] | undefined;
}
export interface ApiSampleBuilt {
    /** The sample as JSON bytes, at most `API_SAMPLE_MAX_BYTES`. Absent when it cannot be made to fit or is not valid. */
    bytes: Uint8Array | undefined;
    withheld?: "too_large" | "invalid";
}
/**
 * Builds the sample. A body that does not fit is cut to its first level before the sample is given up on; one that is still too big (or whose result is not a valid sample) is `withheld`, never half
 * written. The caller (the capture recorder) scans the bytes for the run's credentials in every spelling and drops the sample on a match.
 */
export declare function buildApiSample(input: ApiSampleInput): ApiSampleBuilt;
/** A stored sample read back: strictly the schema, or undefined. Never throws. */
export declare function parseApiSample(bytes: Uint8Array): ApiSample | undefined;
export interface ApiSampleDiff {
    diff: "none" | "changed" | "no_baseline";
    /** JSON paths whose shape (or allowed value) differs between the baseline and the candidate, sorted, at most `API_SAMPLE_CHANGED_PATHS_MAX`. Never a value. */
    changedPaths: string[];
}
/** Compares the candidate's sample to the baseline's. No baseline sample: `no_baseline`. */
export declare function diffApiSamples(baseline: ApiSample | undefined, candidate: ApiSample): ApiSampleDiff;
