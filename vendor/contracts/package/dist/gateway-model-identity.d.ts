import { z } from "zod";
/** Approved lossless identity for a connected gateway model. No credential material. */
export declare const GatewayModelIdentitySchema: z.ZodObject<{
    provider: z.ZodLiteral<"openrouter">;
    sourceId: z.ZodString;
    connectionRevision: z.ZodString;
    modelId: z.ZodString;
}, z.core.$strict>;
export type GatewayModelIdentity = z.infer<typeof GatewayModelIdentitySchema>;
