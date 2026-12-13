import { z } from "zod";
import { type RegistryFormat } from "./project-registries.js";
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
/** The user name a registry takes beside the token (plain characters only: it is written into a config file). */
export declare const REGISTRY_USERNAME: RegExp;
export declare const CompanyRegistryPutBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    host: z.ZodString;
    scopes: z.ZodArray<z.ZodString>;
    token: z.ZodString;
    format: z.ZodOptional<z.ZodEnum<{
        npm: "npm";
        maven: "maven";
        pypi: "pypi";
    }>>;
    url: z.ZodOptional<z.ZodString>;
    username: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CompanyRegistryPutBody = z.infer<typeof CompanyRegistryPutBodySchema>;
export declare const CompanyRegistryDeleteBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    host: z.ZodString;
    format: z.ZodOptional<z.ZodEnum<{
        npm: "npm";
        maven: "maven";
        pypi: "pypi";
    }>>;
}, z.core.$strict>;
/** Whether every scope fits the registry's format (npm scopes, Maven groupId prefixes, normalized Python names). */
export declare const scopesFit: (format: RegistryFormat, scopes: readonly string[]) => boolean;
export type CompanyRegistryDeleteBody = z.infer<typeof CompanyRegistryDeleteBodySchema>;
/**
 * One registry's status line. `setAt` and `setBy` (a person's Rovara id) are there when a token is set or being removed. Never a token, a length or a hash of one, and never the user name.
 * `format` is always there; `url` is there for a Maven or Python registry; `needsAllow` is true for a registry run by the company whose host is not on Rovara's built-in list of reachable sites (an install's admin must allow it, or installs from it fail).
 */
export declare const CompanyRegistryStatusSchema: z.ZodObject<{
    host: z.ZodString;
    format: z.ZodEnum<{
        npm: "npm";
        maven: "maven";
        pypi: "pypi";
    }>;
    state: z.ZodEnum<{
        set: "set";
        not_set: "not_set";
        being_removed: "being_removed";
    }>;
    revision: z.ZodNumber;
    scopes: z.ZodArray<z.ZodString>;
    url: z.ZodOptional<z.ZodString>;
    needsAllow: z.ZodOptional<z.ZodBoolean>;
    setAt: z.ZodOptional<z.ZodString>;
    setBy: z.ZodOptional<z.ZodString>;
    removedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CompanyRegistryStatus = z.infer<typeof CompanyRegistryStatusSchema>;
export declare const CompanyRegistriesViewSchema: z.ZodObject<{
    registries: z.ZodArray<z.ZodObject<{
        host: z.ZodString;
        format: z.ZodEnum<{
            npm: "npm";
            maven: "maven";
            pypi: "pypi";
        }>;
        state: z.ZodEnum<{
            set: "set";
            not_set: "not_set";
            being_removed: "being_removed";
        }>;
        revision: z.ZodNumber;
        scopes: z.ZodArray<z.ZodString>;
        url: z.ZodOptional<z.ZodString>;
        needsAllow: z.ZodOptional<z.ZodBoolean>;
        setAt: z.ZodOptional<z.ZodString>;
        setBy: z.ZodOptional<z.ZodString>;
        removedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type CompanyRegistriesView = z.infer<typeof CompanyRegistriesViewSchema>;
/** Fixed sentences. None echoes a value a caller sent. */
export declare const COMPANY_REGISTRY_WORDS: {
    readonly adminOnly: "Only a company owner or admin can change the company's package tokens.";
    readonly bodyInvalid: "Send the registry host, the scopes it serves and the token, as the form does.";
    readonly hostUnsupported: "Rovara can hold a package token for GitHub Packages (npm.pkg.github.com or maven.pkg.github.com), npmjs.com (registry.npmjs.org) or your own Maven or Python registry (give its https address).";
    readonly scopesNpm: "npm scopes start with @ and are lower case, for example @your-org.";
    readonly scopesMaven: "Maven scopes are groupId prefixes, for example com.acme (it serves com.acme and everything under com.acme.).";
    readonly scopesPypi: "Python scopes are package names, for example acme-core. Rovara reads _, - and . as the same character.";
    readonly urlRequired: "Give the registry's address, such as https://nexus.example.com/repository/maven-releases.";
    readonly urlInvalid: "The registry's address must be a public https address of one exact host, such as https://nexus.example.com/repository/maven-releases, with no port, query, user name or IP number.";
    readonly urlPublic: "That is a public registry (Maven Central or pypi.org). It needs no token, and Rovara does not keep a token for it.";
    readonly urlInternal: "That address is a private network name. Rovara's task machines reach public https addresses only.";
    readonly urlGithubMaven: "GitHub Packages' Maven address is https://maven.pkg.github.com/<owner>/<repository>.";
    readonly formatMismatch: "That registry does not take this kind of package.";
    readonly tooManyCustom: "Rovara can hold tokens for up to 4 Maven or Python registries that you run yourself. Remove one first.";
    readonly usernameRequired: "GitHub Packages' Maven registry needs your GitHub user name beside the token.";
    readonly tokenCharacters: "Rovara can use a token made of letters, numbers and . _ ~ + / = - only. Make a new one without other characters.";
    readonly tokenShape: "GitHub Packages needs a classic personal access token (it starts with ghp_).";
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
