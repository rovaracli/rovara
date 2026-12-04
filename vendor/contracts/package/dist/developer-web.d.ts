import { z } from "zod";
/** The built-in sign-in methods the hosted sign-in server knows (a closed list for that server). Shapes that only carry a method use the open `SignInMethodIdSchema` (outside-account.ts; lane P3, item I2). */
export declare const DeveloperSignInMethodSchema: z.ZodEnum<{
    slack: "slack";
    github: "github";
    oidc: "oidc";
    cloud: "cloud";
    saml: "saml";
}>;
export type DeveloperSignInMethod = z.infer<typeof DeveloperSignInMethodSchema>;
/**
 * One sign-in method linked to a developer (`GET /v1/app/me`). It names the method and what the person recognises it by, never the
 * provider's issuer or subject.
 */
export declare const LinkedIdentitySchema: z.ZodObject<{
    provider: z.ZodString;
    email: z.ZodOptional<z.ZodString>;
    login: z.ZodOptional<z.ZodString>;
    linkedAt: z.ZodString;
    lastSignInAt: z.ZodString;
}, z.core.$strip>;
export type LinkedIdentity = z.infer<typeof LinkedIdentitySchema>;
/** `GET /v1/app/me`: who the signed-in developer is, their org, and every sign-in method linked to them. */
export declare const AppMeResponseSchema: z.ZodObject<{
    csrf: z.ZodOptional<z.ZodString>;
    developer: z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        email: z.ZodOptional<z.ZodString>;
        orgRole: z.ZodString;
        nameChosen: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>;
    org: z.ZodObject<{
        orgId: z.ZodString;
        name: z.ZodString;
        plan: z.ZodString;
        nameIsDefault: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>;
    identities: z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        email: z.ZodOptional<z.ZodString>;
        login: z.ZodOptional<z.ZodString>;
        linkedAt: z.ZodString;
        lastSignInAt: z.ZodString;
    }, z.core.$strip>>;
    linkable: z.ZodOptional<z.ZodObject<{
        slack: z.ZodBoolean;
        github: z.ZodBoolean;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type AppMeResponse = z.infer<typeof AppMeResponseSchema>;
export declare const AppMeResponseReaderSchema: z.ZodType<{
    developer: {
        id: string;
        name: string;
        orgRole: string;
        email?: string | undefined;
        nameChosen?: boolean | undefined;
    } & {
        [other: string]: unknown;
    };
    org: {
        orgId: string;
        name: string;
        plan: string;
        nameIsDefault?: boolean | undefined;
    } & {
        [other: string]: unknown;
    };
    identities: ({
        provider: string;
        linkedAt: string;
        lastSignInAt: string;
        email?: string | undefined;
        login?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    csrf?: string | undefined;
    linkable?: ({
        slack: boolean;
        github: boolean;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    developer: {
        id: string;
        name: string;
        orgRole: string;
        email?: string | undefined;
        nameChosen?: boolean | undefined;
    } & {
        [other: string]: unknown;
    };
    org: {
        orgId: string;
        name: string;
        plan: string;
        nameIsDefault?: boolean | undefined;
    } & {
        [other: string]: unknown;
    };
    identities: ({
        provider: string;
        linkedAt: string;
        lastSignInAt: string;
        email?: string | undefined;
        login?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    csrf?: string | undefined;
    linkable?: ({
        slack: boolean;
        github: boolean;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
/**
 * `PUT /v1/app/me/name` (release 0.4.16): the name the signed-in person chooses for themselves. 1 to 80 characters after trimming, no control characters, no email
 * address, at least one letter or number. The person is the session's, never anything the body carries, so the body holds the name and nothing else.
 */
export declare const SetMyNameBodySchema: z.ZodObject<{
    name: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
}, z.core.$strict>;
export type SetMyNameBody = z.output<typeof SetMyNameBodySchema>;
/** `PUT /v1/app/me/name`: the name now stored, always chosen. */
export declare const SetMyNameResponseSchema: z.ZodObject<{
    name: z.ZodString;
    nameChosen: z.ZodLiteral<true>;
}, z.core.$strict>;
export type SetMyNameResponse = z.infer<typeof SetMyNameResponseSchema>;
export declare const SetMyNameResponseReaderSchema: z.ZodType<{
    name: string;
    nameChosen: true;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    name: string;
    nameChosen: true;
} & {
    [other: string]: unknown;
}, unknown>>;
/**
 * The broker's request to DeveloperIdentity, which owns the sign-in table: store the name a person chose for themselves (`PUT /v1/dev/me/name`). `developerId`
 * is the verified caller's. `name` was checked with `SetMyNameBodySchema` at the route and is checked again by the sign-in Lambda.
 */
export declare const SetDisplayNameRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"set-display-name">;
    developerId: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>;
export type SetDisplayNameRequest = z.infer<typeof SetDisplayNameRequestSchema>;
export type SetDisplayNameResponse = {
    ok: true;
    name: string;
} | {
    ok: false;
    error: "not_found" | "invalid_request" | "unavailable";
};
