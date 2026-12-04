import { z } from "zod";
export declare const SERVICE_MOCK_ADDITIONS_MAX = 100;
/** Where a new answer came from: the schema (deterministic, synthetic) or a recording from pre-prod (a person-reviewed source). */
export declare const SERVICE_MOCK_ADDITION_ORIGINS: readonly ["schema", "preprod"];
export declare const ServiceMockAdditionSchema: z.ZodObject<{
    origin: z.ZodEnum<{
        schema: "schema";
        preprod: "preprod";
    }>;
    entry: z.ZodObject<{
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
}, z.core.$strict>;
export declare const ServiceMockAdditionSetSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    service: z.ZodString;
    baseFixtureDigest: z.ZodString;
    createdAt: z.ZodString;
    additions: z.ZodArray<z.ZodObject<{
        origin: z.ZodEnum<{
            schema: "schema";
            preprod: "preprod";
        }>;
        entry: z.ZodObject<{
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
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ServiceMockAdditionSet = z.infer<typeof ServiceMockAdditionSetSchema>;
export declare function serviceMockAdditionSetDigest(set: ServiceMockAdditionSet): string;
/** What the evidence lists: which service, which base set, how many new answers and where each came from. No bodies. */
export declare const ServiceMockAdditionsListingSchema: z.ZodObject<{
    service: z.ZodString;
    baseFixtureDigest: z.ZodString;
    additionsDigest: z.ZodString;
    bySchema: z.ZodNumber;
    byPreprod: z.ZodNumber;
    requestHashes: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type ServiceMockAdditionsListing = z.infer<typeof ServiceMockAdditionsListingSchema>;
export declare function serviceMockAdditionsListing(set: ServiceMockAdditionSet): ServiceMockAdditionsListing;
