export type E2EFixtureSchema = {
    type: "object" | "array" | "string" | "number" | "integer" | "boolean";
    properties?: Record<string, E2EFixtureSchema>;
    required?: string[];
    items?: E2EFixtureSchema;
    enum?: Array<string | number | boolean>;
    format?: "date" | "date-time" | "email" | "uuid";
    minimum?: number;
    maximum?: number;
    minLength?: number;
    maxLength?: number;
    minItems?: number;
    maxItems?: number;
    additionalProperties?: false;
};
export type E2EOpenApiFixtureParameter = {
    name: string;
    in: "path" | "query" | "header" | "cookie";
    required: boolean;
    schema: E2EFixtureSchema;
    fixtureValue: string | number | boolean | null | unknown[] | Record<string, unknown>;
};
export type E2EOpenApiFixtureDescriptor = {
    version: "openapi-json-fixture-v1";
    semantics: "schema-witness-v2";
    operations: Array<{
        operationId: string;
        method: string;
        path: string;
        parameters: E2EOpenApiFixtureParameter[];
        requestSchema: E2EFixtureSchema | null;
        requestFixture: unknown;
        responses: Array<{
            status: number;
            schema: E2EFixtureSchema;
            fixture: string | number | boolean | null | unknown[] | Record<string, unknown>;
        }>;
    }>;
};
/**
 * Parse a strict, bounded OpenAPI JSON subset and produce a deterministic witness for every
 * consumed schema. The witness is fixture data, never an expected application result.
 */
export declare function createE2EOpenApiFixtureDescriptor(bytes: Uint8Array): E2EOpenApiFixtureDescriptor | undefined;
/** Validate a bounded declared mock response against a source-derived OpenAPI response schema. */
export declare function validateE2EOpenApiFixtureResponse(input: Readonly<{
    descriptor: E2EOpenApiFixtureDescriptor;
    method: string;
    path: string;
    status: number;
    body: unknown;
}>): boolean;
