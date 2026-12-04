import { z } from "zod";
export declare const COMPANY_PACKAGE_REGISTRIES_PATH = "/v1/app/company/package-registries";
/** The audit actions: who, when, host and scopes, never the value. */
export declare const COMPANY_REGISTRY_AUDIT: {
    readonly set: "package_registry.token_set";
    readonly replace: "package_registry.token_replaced";
    readonly delete: "package_registry.token_deleted";
    readonly refused: "package_registry.token_refused";
    readonly restored: "package_registry.secret_restored";
    readonly adopted: "package_registry.secret_adopted";
};
/** How long a deleted token's secret waits before it is gone (the secrets service's recovery window, in days). */
export declare const COMPANY_REGISTRY_RECOVERY_DAYS = 7;
/** The classic token GitHub Packages' npm registry takes, and the one scope it may hold. */
export declare const GITHUB_PACKAGES_READ_SCOPE = "read:packages";
/** The only scopes a token may hold BESIDE read:packages (harmless reads: GitHub's docs say read:packages alone installs even a private repository's packages). Anything else is refused. */
export declare const GITHUB_PACKAGES_ALLOWED_EXTRA_SCOPES: readonly ["read:org", "read:user", "user:email"];
export declare const CompanyRegistryPutBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    host: z.ZodString;
    scopes: z.ZodArray<z.ZodString>;
    token: z.ZodString;
}, z.core.$strict>;
export type CompanyRegistryPutBody = z.infer<typeof CompanyRegistryPutBodySchema>;
export declare const CompanyRegistryDeleteBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    host: z.ZodString;
}, z.core.$strict>;
export type CompanyRegistryDeleteBody = z.infer<typeof CompanyRegistryDeleteBodySchema>;
/** One host's status line. `setAt` and `setBy` (a person's Rovara id) are there when a token is set or being removed. Never a token, a length or a hash of one. */
export declare const CompanyRegistryStatusSchema: z.ZodObject<{
    host: z.ZodEnum<{
        "npm.pkg.github.com": "npm.pkg.github.com";
        "registry.npmjs.org": "registry.npmjs.org";
    }>;
    state: z.ZodEnum<{
        set: "set";
        not_set: "not_set";
        being_removed: "being_removed";
    }>;
    revision: z.ZodNumber;
    scopes: z.ZodArray<z.ZodString>;
    setAt: z.ZodOptional<z.ZodString>;
    setBy: z.ZodOptional<z.ZodString>;
    removedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CompanyRegistryStatus = z.infer<typeof CompanyRegistryStatusSchema>;
export declare const CompanyRegistriesViewSchema: z.ZodObject<{
    registries: z.ZodArray<z.ZodObject<{
        host: z.ZodEnum<{
            "npm.pkg.github.com": "npm.pkg.github.com";
            "registry.npmjs.org": "registry.npmjs.org";
        }>;
        state: z.ZodEnum<{
            set: "set";
            not_set: "not_set";
            being_removed: "being_removed";
        }>;
        revision: z.ZodNumber;
        scopes: z.ZodArray<z.ZodString>;
        setAt: z.ZodOptional<z.ZodString>;
        setBy: z.ZodOptional<z.ZodString>;
        removedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type CompanyRegistriesView = z.infer<typeof CompanyRegistriesViewSchema>;
/** Fixed sentences. None echoes a value a caller sent. */
export declare const COMPANY_REGISTRY_WORDS: {
    readonly adminOnly: "Only a company owner or admin can change the company's package tokens.";
    readonly bodyInvalid: "Send the registry host, the npm scopes it serves and the token, as the form does.";
    readonly hostUnsupported: "Rovara can hold a package token for GitHub Packages (npm.pkg.github.com) or npmjs.com (registry.npmjs.org), for now.";
    readonly tokenShape: "GitHub Packages' npm registry needs a classic personal access token (it starts with ghp_).";
    readonly tokenShapeNpm: "npmjs.com needs an npm access token (it starts with npm_). Use a granular access token that can only read your private packages.";
    readonly tokenFineGrained: "GitHub Packages' npm registry needs a classic token, not a fine-grained one.";
    readonly scopesTooBroad: "That token can do more than read packages. Use a classic token with the read:packages scope (read:org, read:user and user:email are also fine and nothing else), made by a machine user that can only read packages.";
    readonly scopesMissing: "That token does not have the read:packages scope. Use a classic token with the read:packages scope (read:org, read:user and user:email are also fine and nothing else).";
    readonly tokenRejected: "GitHub did not accept this token.";
    readonly unchecked: "Rovara could not check this token with GitHub just now, so nothing was saved. Try again.";
    readonly stale: "This setting changed since you loaded it. Reload and try again.";
    readonly beingRemoved: "this connection is being removed; remove it again, then add a new one";
    readonly notSet: "No package token is set for that host.";
    readonly unavailable: "The company's package token settings could not be read or saved just now. Nothing was changed. Try again.";
    readonly auditUnavailable: "That could not be recorded, so nothing was changed. Try again.";
};
