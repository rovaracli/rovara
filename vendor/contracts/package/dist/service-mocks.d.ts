import { z } from "zod";
import { TEST_ENV_SERVICE_KINDS } from "./test-environment.js";
export declare const SERVICE_MOCK_ENTRIES_MAX = 500;
export declare const SERVICE_MOCK_BODY_MAX_BYTES = 65536;
export declare const SERVICE_MOCK_FAULTS_MAX = 20;
export declare const SERVICE_MOCK_SCHEMA_MAX_DEPTH = 32;
export declare const SERVICE_MOCK_SCHEMA_MAX_NODES = 2048;
export declare const SERVICE_MOCK_LATENCY_MAX_MS = 30000;
/** What an unmatched request is answered with when the mode is `fail`: a 500 and these words, so the case fails as "mock had no recording". */
export declare const SERVICE_MOCK_UNMATCHED_STATUS = 500;
export declare const SERVICE_MOCK_NO_RECORDING_MESSAGE = "mock had no recording";
/** A JSON schema as the recorder infers it: the small subset the OpenAPI fixtures already use (`E2EFixtureSchema`), bounded in depth and size. */
export interface ServiceMockJsonSchema {
    type: "object" | "array" | "string" | "number" | "integer" | "boolean" | "null";
    properties?: Record<string, ServiceMockJsonSchema> | undefined;
    required?: string[] | undefined;
    items?: ServiceMockJsonSchema | undefined;
    enum?: Array<string | number | boolean> | undefined;
    format?: "date" | "date-time" | "email" | "uuid" | undefined;
    minimum?: number | undefined;
    maximum?: number | undefined;
    minLength?: number | undefined;
    maxLength?: number | undefined;
    minItems?: number | undefined;
    maxItems?: number | undefined;
    additionalProperties?: false | undefined;
}
export declare const ServiceMockJsonSchemaSchema: z.ZodType<ServiceMockJsonSchema>;
/** A fault a scenario may ask for by name: a timeout, a 5xx or a throttle. Without one, a claim like "a timeout falls back" is shown as not tested. */
export declare const SERVICE_MOCK_FAULT_KINDS: readonly ["timeout", "http_5xx", "throttle"];
export declare const ServiceMockFaultSchema: z.ZodObject<{
    name: z.ZodString;
    kind: z.ZodEnum<{
        timeout: "timeout";
        http_5xx: "http_5xx";
        throttle: "throttle";
    }>;
    status: z.ZodOptional<z.ZodNumber>;
    delayMs: z.ZodNumber;
}, z.core.$strict>;
export type ServiceMockFault = z.infer<typeof ServiceMockFaultSchema>;
export declare const ServiceMockEntrySchema: z.ZodObject<{
    requestHash: z.ZodString;
    request: z.ZodObject<{
        contentType: z.ZodString;
        body: z.ZodString;
    }, z.core.$strict>;
    response: z.ZodObject<{
        status: z.ZodNumber;
        contentType: z.ZodString;
        body: z.ZodString;
        latencyMs: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type ServiceMockEntry = z.infer<typeof ServiceMockEntrySchema>;
/** One recorded fixture set: what a maintainer approves (by digest) and the mock serves. */
export declare const ServiceMockFixtureSetSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    service: z.ZodObject<{
        name: z.ZodString;
        kind: z.ZodEnum<{
            sagemaker_runtime: "sagemaker_runtime";
            http: "http";
            aws_api: "aws_api";
        }>;
        target: z.ZodString;
    }, z.core.$strict>;
    revision: z.ZodNumber;
    recordedAt: z.ZodString;
    syntheticOnly: z.ZodLiteral<true>;
    requestSchema: z.ZodNullable<z.ZodType<ServiceMockJsonSchema, unknown, z.core.$ZodTypeInternals<ServiceMockJsonSchema, unknown>>>;
    responseSchema: z.ZodNullable<z.ZodType<ServiceMockJsonSchema, unknown, z.core.$ZodTypeInternals<ServiceMockJsonSchema, unknown>>>;
    entries: z.ZodArray<z.ZodObject<{
        requestHash: z.ZodString;
        request: z.ZodObject<{
            contentType: z.ZodString;
            body: z.ZodString;
        }, z.core.$strict>;
        response: z.ZodObject<{
            status: z.ZodNumber;
            contentType: z.ZodString;
            body: z.ZodString;
            latencyMs: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    faults: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        kind: z.ZodEnum<{
            timeout: "timeout";
            http_5xx: "http_5xx";
            throttle: "throttle";
        }>;
        status: z.ZodOptional<z.ZodNumber>;
        delayMs: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ServiceMockFixtureSet = z.infer<typeof ServiceMockFixtureSetSchema>;
/** The digest a fixture set is pinned by in the approved environment (`mock.fixtureSetRef`). */
export declare function serviceMockFixtureSetDigest(set: ServiceMockFixtureSet): string;
export declare const ServiceMockUnmatchedSchema: z.ZodEnum<{
    fail: "fail";
    schema_synth: "schema_synth";
}>;
/**
 * What a mock server reports for a round, per service. The broker puts it in the evidence ("mock answered 3 unrecorded requests") and a service with unrecorded answers is never shown as
 * plainly "mocked": a `fail` mock that was asked something unrecorded has failed the case that asked.
 */
export declare const ServiceMockUsageSchema: z.ZodObject<{
    service: z.ZodString;
    matched: z.ZodNumber;
    unmatchedFailed: z.ZodNumber;
    synthesized: z.ZodNumber;
    faultsInjected: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        count: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ServiceMockUsage = z.infer<typeof ServiceMockUsageSchema>;
/**
 * The key a request is looked up by. A JSON body is canonicalised first (keys in a fixed order, so `{"a":1,"b":2}` and `{"b":2,"a":1}` are one request); any other body is hashed as written. The service, target,
 * method and content type are part of the key, so the same bytes sent to another endpoint find nothing.
 */
export declare function serviceMockRequestHash(input: {
    service: (typeof TEST_ENV_SERVICE_KINDS)[number];
    target: string;
    method: string;
    contentType: string;
    body: string;
}): string;
/**
 * The environment variable an AWS SDK reads to send one service's calls to another address (`AWS_ENDPOINT_URL_<SERVICE>`): the service's id uppercased, spaces as underscores. The SageMaker Runtime
 * mock is reached through `AWS_ENDPOINT_URL_SAGEMAKER_RUNTIME`, so the customer's code needs no change (unless it passes `endpoint_url` itself, which takes precedence).
 */
export declare function awsEndpointUrlVariable(serviceId: string): string;
export declare const FIXTURE_SET_SCHEMA_VERSION = 2;
export declare const FIXTURE_SET_ENTRIES_MAX = 2000;
export declare const FIXTURE_SET_MAX_BYTES: number;
export declare const FIXTURE_IGNORE_PATHS_MAX = 20;
export declare const FIXTURE_MATCH_QUERY_MAX = 8;
export declare const FIXTURE_RESPONSE_HEADERS_MAX = 8;
export declare const FIXTURE_PROTOCOLS: readonly ["http_json", "http_any", "aws_json", "aws_query", "model_invoke"];
export declare const FIXTURE_ORIGINS: readonly ["recorded", "written", "imported"];
export declare const FIXTURE_METHODS: readonly ["GET", "POST", "PUT", "PATCH", "DELETE"];
/** The only response headers a fixture keeps. No redirect, cookie or credential header is on it, so a recorded answer cannot send the app somewhere else or plant state. */
export declare const FIXTURE_RESPONSE_HEADER_NAMES: readonly ["cache-control", "content-language", "etag", "expires", "last-modified", "retry-after", "x-amz-request-id", "x-amzn-errortype", "x-amzn-requestid", "x-request-id"];
/** An RFC 6901 JSON pointer into a request body. The empty pointer (the whole body) is not one, and neither is any pointer with an empty part (`/`, `//`, `/a/`): ignoring everything, or a member with no name, would make requests the same that are not. */
export declare const JsonPointerSchema: z.ZodString;
/**
 * Where an imported set's answers were read from: the public API documentation page (or OpenAPI file) of the service, as a plain https address, and the sha-256 of the exact bytes Rovara read. It is part of the set, so it is part of the
 * digest a person approves: a different page, or the same page changed, is a different set that needs its own approval.
 */
export declare const FixtureSourceSchema: z.ZodObject<{
    url: z.ZodString;
    sha256: z.ZodString;
    retrievedAt: z.ZodString;
}, z.core.$strict>;
export type FixtureSource = z.infer<typeof FixtureSourceSchema>;
export declare const FixtureEntrySchema: z.ZodObject<{
    requestHash: z.ZodString;
    request: z.ZodObject<{
        method: z.ZodEnum<{
            GET: "GET";
            POST: "POST";
            PUT: "PUT";
            PATCH: "PATCH";
            DELETE: "DELETE";
        }>;
        path: z.ZodString;
        query: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            value: z.ZodString;
        }, z.core.$strict>>>;
        contentType: z.ZodString;
        body: z.ZodString;
    }, z.core.$strict>;
    response: z.ZodObject<{
        status: z.ZodNumber;
        headers: z.ZodArray<z.ZodObject<{
            name: z.ZodEnum<{
                expires: "expires";
                "cache-control": "cache-control";
                "content-language": "content-language";
                etag: "etag";
                "last-modified": "last-modified";
                "retry-after": "retry-after";
                "x-amz-request-id": "x-amz-request-id";
                "x-amzn-errortype": "x-amzn-errortype";
                "x-amzn-requestid": "x-amzn-requestid";
                "x-request-id": "x-request-id";
            }>;
            value: z.ZodString;
        }, z.core.$strict>>;
        contentType: z.ZodString;
        body: z.ZodString;
        latencyMs: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type FixtureEntry = z.infer<typeof FixtureEntrySchema>;
export declare const FixtureSetSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<2>;
    dependency: z.ZodObject<{
        id: z.ZodString;
        family: z.ZodString;
        protocol: z.ZodEnum<{
            http_json: "http_json";
            http_any: "http_any";
            aws_json: "aws_json";
            aws_query: "aws_query";
            model_invoke: "model_invoke";
        }>;
        target: z.ZodString;
    }, z.core.$strict>;
    origin: z.ZodEnum<{
        recorded: "recorded";
        imported: "imported";
        written: "written";
    }>;
    revision: z.ZodNumber;
    recordedAt: z.ZodOptional<z.ZodString>;
    writtenBy: z.ZodOptional<z.ZodString>;
    source: z.ZodOptional<z.ZodObject<{
        url: z.ZodString;
        sha256: z.ZodString;
        retrievedAt: z.ZodString;
    }, z.core.$strict>>;
    syntheticOnly: z.ZodLiteral<true>;
    requestSchema: z.ZodOptional<z.ZodType<ServiceMockJsonSchema, unknown, z.core.$ZodTypeInternals<ServiceMockJsonSchema, unknown>>>;
    responseSchema: z.ZodOptional<z.ZodType<ServiceMockJsonSchema, unknown, z.core.$ZodTypeInternals<ServiceMockJsonSchema, unknown>>>;
    match: z.ZodObject<{
        ignorePaths: z.ZodArray<z.ZodString>;
        query: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    entries: z.ZodArray<z.ZodObject<{
        requestHash: z.ZodString;
        request: z.ZodObject<{
            method: z.ZodEnum<{
                GET: "GET";
                POST: "POST";
                PUT: "PUT";
                PATCH: "PATCH";
                DELETE: "DELETE";
            }>;
            path: z.ZodString;
            query: z.ZodOptional<z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>>;
            contentType: z.ZodString;
            body: z.ZodString;
        }, z.core.$strict>;
        response: z.ZodObject<{
            status: z.ZodNumber;
            headers: z.ZodArray<z.ZodObject<{
                name: z.ZodEnum<{
                    expires: "expires";
                    "cache-control": "cache-control";
                    "content-language": "content-language";
                    etag: "etag";
                    "last-modified": "last-modified";
                    "retry-after": "retry-after";
                    "x-amz-request-id": "x-amz-request-id";
                    "x-amzn-errortype": "x-amzn-errortype";
                    "x-amzn-requestid": "x-amzn-requestid";
                    "x-request-id": "x-request-id";
                }>;
                value: z.ZodString;
            }, z.core.$strict>>;
            contentType: z.ZodString;
            body: z.ZodString;
            latencyMs: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    faults: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        kind: z.ZodEnum<{
            timeout: "timeout";
            http_5xx: "http_5xx";
            throttle: "throttle";
        }>;
        status: z.ZodOptional<z.ZodNumber>;
        delayMs: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type FixtureSet = z.infer<typeof FixtureSetSchema>;
/** The digest a v2 fixture set is pinned by (`fixtureSetRef`): the canonical JSON of the parsed set. */
export declare function fixtureSetDigest(set: FixtureSet): string;
export interface FixtureRequestParts {
    method: string;
    path: string;
    /** Every query pair of the request; only those the set matches on count. */
    query?: ReadonlyArray<{
        name: string;
        value: string;
    }> | undefined;
    contentType: string;
    body: string;
}
/**
 * The key a request is looked up by in a v2 set. Canonical JSON bodies as in v1 (a re-ordered body is the same request), plus the dependency's family and target, the method, the path and the
 * identifying query values, minus the body members `match.ignorePaths` names. A body that is not JSON is hashed as written, and ignorePaths never apply to it. The version is part of the key, so a v1
 * hash and a v2 hash never meet.
 */
export declare function fixtureRequestHash(set: Pick<FixtureSet, "dependency" | "match">, request: FixtureRequestParts): string;
/** The positions of the entries whose `requestHash` is not the hash of their own request. A set read from storage is trusted only when this is empty; the schema does not hash 2,000 bodies on every parse. */
export declare function fixtureSetHashProblems(set: FixtureSet): number[];
/** A request the set does not already hold, completed with its hash: the entry a recorder or a writer adds. */
export declare function fixtureEntry(set: Pick<FixtureSet, "dependency" | "match">, request: FixtureEntry["request"], response: FixtureEntry["response"]): FixtureEntry;
export type FixtureConversion = {
    ok: true;
    set: FixtureSet;
} | {
    ok: false;
    reason: "invalid" | "request_line_unknown" | "unreadable_host" | "protocol_unknown";
};
/**
 * A v1 set as a v2 one (an AWS service whose wire protocol is not known is `protocol_unknown`, not guessed). A SageMaker Runtime set is `POST /endpoints/<target>/invocations`, so every entry is rebuilt exactly and rehashed. Any other v1 entry kept only a hash, never its method or path, so
 * the caller must say what each request was (`resolveRequest`); an entry it cannot place stops the conversion (`request_line_unknown`). Nothing is guessed. The result is a recorded set with the v1 date and revision.
 */
export declare function fixtureSetFromV1(v1: ServiceMockFixtureSet, options?: {
    resolveRequest?: (entry: ServiceMockEntry) => {
        method: (typeof FIXTURE_METHODS)[number];
        path: string;
        query?: Array<{
            name: string;
            value: string;
        }>;
    } | undefined;
}): FixtureConversion;
