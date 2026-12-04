import { z } from "zod";
export declare const NEEDS_CONFIRMATION_CHANGES_MAX = 10;
export declare const CHANGE_TEXT_MAX = 300;
/**
 * What a take-over or a company-wide share answers (HTTP 202) when the caller isn't signed in freshly enough to decide it: a link to open
 * in a browser. It is the shape of Plan 3's own pending-change routes, so CLI and MCP clients print the link and never say the sign-in ended.
 */
/** Shared confirmation metadata; absent on ordinary two-person confirmations. */
export declare const SoleOwnerConfirmationSchema: z.ZodObject<{
    available: z.ZodBoolean;
    availableAt: z.ZodNullable<z.ZodString>;
    reasonCode: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const NeedsConfirmationSchema: z.ZodObject<{
    status: z.ZodLiteral<"NEEDS_CONFIRMATION">;
    soleOwner: z.ZodOptional<z.ZodObject<{
        available: z.ZodBoolean;
        availableAt: z.ZodNullable<z.ZodString>;
        reasonCode: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    code: z.ZodLiteral<"REAUTH_REQUIRED">;
    confirmUrl: z.ZodString;
    changes: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type NeedsConfirmation = z.infer<typeof NeedsConfirmationSchema>;
/** How a client reads a `202 NEEDS_CONFIRMATION`: the broker adds the gateway's `requestId` to it, which the strict schema above refuses (bug E). */
export declare const NeedsConfirmationReaderSchema: z.ZodType<{
    status: "unknown" | "NEEDS_CONFIRMATION";
    code: "unknown" | "REAUTH_REQUIRED";
    confirmUrl: string;
    changes: string[];
    soleOwner?: ({
        available: boolean;
        availableAt: string | null;
        reasonCode?: string | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    status: "unknown" | "NEEDS_CONFIRMATION";
    code: "unknown" | "REAUTH_REQUIRED";
    confirmUrl: string;
    changes: string[];
    soleOwner?: ({
        available: boolean;
        availableAt: string | null;
        reasonCode?: string | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
