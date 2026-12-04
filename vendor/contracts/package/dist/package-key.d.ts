import { z } from "zod";
/** `missing`: no token is stored for that registry. `refused`: a token is stored and the registry still said 401 / 403 / hid the package (wrong, expired or too narrow). */
export declare const PACKAGE_KEY_DETAILS: readonly ["missing", "refused"];
export type PackageKeyDetail = (typeof PACKAGE_KEY_DETAILS)[number];
/** The state is bounded like the setup coverage digest bounds it: at most this many scopes, each one npm scope name. */
export declare const PACKAGE_KEY_SCOPES_MAX: 8;
export declare const PACKAGE_KEY_HOST_PATTERN: RegExp;
export declare const PACKAGE_KEY_SCOPE_PATTERN: RegExp;
/**
 * Registries Rovara knows NEED a token for every read, even of a package that is public to the org's members: GitHub Packages answers 401 without one. A repository that routes a scope to such a host
 * with no company token stored is `untested` before any install is tried (zero cost). Other private hosts are found only after one install attempt fails.
 */
export declare const PACKAGE_KEY_KNOWN_HOSTS: Readonly<Record<string, {
    name: string;
}>>;
export declare const PackageKeyUntestedSchema: z.ZodObject<{
    state: z.ZodLiteral<"untested">;
    reason: z.ZodLiteral<"needs_package_key">;
    detail: z.ZodEnum<{
        refused: "refused";
        missing: "missing";
    }>;
    registryHost: z.ZodString;
    scopes: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
/** The served state of one untested repository (setupCoverage[repo], D1.1). */
export type PackageKeyUntested = z.infer<typeof PackageKeyUntestedSchema>;
/** Scope names of any source: kept only when they are valid scope names, deduplicated, sorted, at most the bound. Sorted so the same facts always make the same digest. */
export declare function normalizePackageKeyScopes(scopes: Iterable<string>): string[];
export declare function packageKeyUntested(detail: PackageKeyDetail, registryHost: string, scopes: Iterable<string>): PackageKeyUntested;
/** The plain sentence of D6.1. One repo: "<repo> needs a package token to install and test." Several: "<a>, <b> need a package token to install and test." */
export declare function packageKeySentence(repos: readonly string[]): string;
export declare const PACKAGE_KEY_REMINDER_REPOS_MAX: 200;
export declare const PackageKeyReminderRepoSchema: z.ZodObject<{
    repo: z.ZodString;
    projectId: z.ZodOptional<z.ZodString>;
    sentence: z.ZodString;
}, z.core.$strict>;
/**
 * ONE quiet card per company and registry host. NOT a Needs-you item: no count, no badge, no notification (the three flags are the fixed value `false` so a screen cannot turn one on by reading them).
 * Cloud renders it; the words come from here.
 */
export declare const PackageKeyReminderSchema: z.ZodObject<{
    kind: z.ZodLiteral<"package_key_reminder">;
    companyId: z.ZodString;
    registryHost: z.ZodString;
    scopes: z.ZodArray<z.ZodString>;
    detail: z.ZodEnum<{
        refused: "refused";
        missing: "missing";
    }>;
    repos: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        projectId: z.ZodOptional<z.ZodString>;
        sentence: z.ZodString;
    }, z.core.$strict>>;
    sentence: z.ZodString;
    needsYou: z.ZodLiteral<false>;
    badge: z.ZodLiteral<false>;
    notification: z.ZodLiteral<false>;
}, z.core.$strict>;
export type PackageKeyReminder = z.infer<typeof PackageKeyReminderSchema>;
export interface PackageKeyReminderInput {
    companyId: string;
    projectId?: string | undefined;
    repo: string;
    state: PackageKeyUntested;
}
/** The reminder cards for a set of untested repositories: one per (company, registry host), however many projects and repositories need it. A repository listed twice for one project counts once. */
export declare function buildPackageKeyReminders(inputs: readonly PackageKeyReminderInput[]): PackageKeyReminder[];
