import { z } from "zod";
import { type ContractAdapter, type ServiceContract } from "./service-contract.js";
/** The versioned document for the later stand-in, deliberately not a record or runtime backing.
 * The empty response is an intentional invalid-response exercise when the contract
 * is non-null. Generated values never carry proof authority; the separate provenance
 * lane must enforce exclusion before wiring these functions into a running system. */
export declare function serviceMockConfigSchema(adapter: ContractAdapter): z.ZodObject<{
    latencyMs: z.ZodNumber;
    errorRates: z.ZodObject<{
        [x: string]: z.ZodNumber;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    service: z.ZodLiteral<string>;
    trust: z.ZodLiteral<"made_by_rovara">;
    label: z.ZodLiteral<string>;
    contract: z.ZodCustom<ServiceContract, ServiceContract>;
    outputs: z.ZodTuple<[z.ZodObject<{
        scenario: z.ZodLiteral<"typical">;
        conformsToContract: z.ZodLiteral<true>;
        body: z.ZodUnknown;
    }, z.core.$strict>, z.ZodObject<{
        scenario: z.ZodLiteral<"edge">;
        conformsToContract: z.ZodLiteral<true>;
        body: z.ZodUnknown;
    }, z.core.$strict>, z.ZodObject<{
        scenario: z.ZodLiteral<"low_score">;
        conformsToContract: z.ZodLiteral<true>;
        body: z.ZodUnknown;
    }, z.core.$strict>, z.ZodObject<{
        scenario: z.ZodLiteral<"high_score">;
        conformsToContract: z.ZodLiteral<true>;
        body: z.ZodUnknown;
    }, z.core.$strict>, z.ZodObject<{
        scenario: z.ZodLiteral<"empty">;
        conformsToContract: z.ZodBoolean;
        body: z.ZodNull;
    }, z.core.$strict>], null>;
    errors: z.ZodArray<z.ZodObject<{
        scenario: z.ZodString;
        status: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ServiceMockConfig = z.infer<ReturnType<typeof serviceMockConfigSchema>>;
export interface ServiceMockOptions {
    latencyMs?: number;
    errorRates?: Record<string, number>;
}
export declare function generateServiceMock(adapter: ContractAdapter, contract: ServiceContract, options?: ServiceMockOptions): ServiceMockConfig;
