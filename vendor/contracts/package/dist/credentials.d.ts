import { z } from "zod";
/** Every provider type. github-app is built in; per-user is reserved for a later release. */
export declare const CredentialTypeSchema: z.ZodEnum<{
    "github-app": "github-app";
    "static-secret": "static-secret";
    "oauth-client-credentials": "oauth-client-credentials";
    "oauth-refresh-token": "oauth-refresh-token";
    "per-user": "per-user";
}>;
export declare const RegistrableCredentialTypeSchema: z.ZodEnum<{
    "static-secret": "static-secret";
    "oauth-client-credentials": "oauth-client-credentials";
    "oauth-refresh-token": "oauth-refresh-token";
}>;
export declare const CONNECTOR_SECRET_PREFIX = "agentx/connectors/";
export declare const CredentialRegistrationSchema: z.ZodObject<{
    ref: z.ZodString;
    type: z.ZodEnum<{
        "static-secret": "static-secret";
        "oauth-client-credentials": "oauth-client-credentials";
        "oauth-refresh-token": "oauth-refresh-token";
    }>;
    secretName: z.ZodString;
    host: z.ZodOptional<z.ZodString>;
    tokenUrl: z.ZodOptional<z.ZodString>;
    resource: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const CredentialRecordSchema: z.ZodObject<{
    ref: z.ZodString;
    type: z.ZodEnum<{
        "static-secret": "static-secret";
        "oauth-client-credentials": "oauth-client-credentials";
        "oauth-refresh-token": "oauth-refresh-token";
    }>;
    secretName: z.ZodString;
    host: z.ZodOptional<z.ZodString>;
    tokenUrl: z.ZodOptional<z.ZodString>;
    resource: z.ZodOptional<z.ZodString>;
    registeredBy: z.ZodString;
    registeredAt: z.ZodISODateTime;
}, z.core.$strict>;
export declare const CredentialListEntrySchema: z.ZodObject<{
    ref: z.ZodString;
    type: z.ZodEnum<{
        "github-app": "github-app";
        "static-secret": "static-secret";
        "oauth-client-credentials": "oauth-client-credentials";
        "oauth-refresh-token": "oauth-refresh-token";
        "per-user": "per-user";
    }>;
    secretName: z.ZodString;
    host: z.ZodOptional<z.ZodString>;
    tokenUrl: z.ZodOptional<z.ZodString>;
    resource: z.ZodOptional<z.ZodString>;
    builtIn: z.ZodBoolean;
    tokenCached: z.ZodBoolean;
    registeredBy: z.ZodOptional<z.ZodString>;
    registeredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const StaticSecretSchema: z.ZodObject<{
    apiKey: z.ZodString;
}, z.core.$strict>;
export declare const OAuthClientCredentialsSecretSchema: z.ZodObject<{
    clientId: z.ZodString;
    clientSecret: z.ZodString;
    scopes: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
/**
 * An OAuth app's client and the refresh token a bot user's one-time sign-in produced
 * (`agentx admin credential authorize`). The broker writes a rotated refresh token back here.
 */
export declare const OAuthRefreshTokenSecretSchema: z.ZodObject<{
    clientId: z.ZodString;
    clientSecret: z.ZodOptional<z.ZodString>;
    refreshToken: z.ZodString;
}, z.core.$strict>;
/** The same secret before its first sign-in: `authorize` reads the client from it and adds the refresh token. */
export declare const OAuthAppSecretSchema: z.ZodObject<{
    clientId: z.ZodString;
    clientSecret: z.ZodOptional<z.ZodString>;
    refreshToken: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CredentialType = z.infer<typeof CredentialTypeSchema>;
export type CredentialRegistration = z.infer<typeof CredentialRegistrationSchema>;
export type CredentialRecord = z.infer<typeof CredentialRecordSchema>;
export type CredentialListEntry = z.infer<typeof CredentialListEntrySchema>;
export type StaticSecret = z.infer<typeof StaticSecretSchema>;
export type OAuthClientCredentialsSecret = z.infer<typeof OAuthClientCredentialsSecretSchema>;
export type OAuthRefreshTokenSecret = z.infer<typeof OAuthRefreshTokenSecretSchema>;
export type OAuthAppSecret = z.infer<typeof OAuthAppSecretSchema>;
