import { type PackageKeyUntested } from "./package-key.js";
import { type CommittedToken, type PackageKeyFile, type PackageKeySource } from "./package-key-parse.js";
export type { CommittedToken, PackageKeyFile, PackageKeySource } from "./package-key-parse.js";
/** Answers "is a token stored for this registry host?" with a yes or no. It never returns, and the detector never asks for, the token. */
export type HasCompanyToken = (host: string) => boolean;
/** A private registry a repository points at: the host, the scopes routed there, and which kinds of file said so. */
export interface PrivateRegistryUse {
    host: string;
    scopes: string[];
    sources: PackageKeySource[];
}
export interface PackageKeyFindings {
    repo: string;
    registries: PrivateRegistryUse[];
    /** Token values written in the repository's own files: where they are, never what they are. Never used. */
    committedTokens: CommittedToken[];
}
export interface StaticPackageKeyResult extends PackageKeyFindings {
    /** Present when the repository cannot be installed for want of a token that is known to be needed: run NO install for it. */
    untested?: PackageKeyUntested | undefined;
}
/** What a repository's files say, without judging it: the private registries and the committed tokens. Files over the total bound are cut off (the first ones win). */
export declare function readPackageKeyFindings(repo: string, files: readonly PackageKeyFile[]): PackageKeyFindings;
/**
 * Step 1: before any install. A known token-only registry (GitHub Packages) with no company token stored makes the repository `untested: missing` with zero installs, but ONLY when a LOCKFILE resolves packages from
 * that host. A `.npmrc` / `.yarnrc` line alone is the standard shape of a repository that only PUBLISHES there (publishConfig), so it goes through one install attempt and the dynamic check (step 2) catches a 401.
 */
export declare function detectStaticPackageKeys(input: {
    repo: string;
    files: readonly PackageKeyFile[];
    hasCompanyToken: HasCompanyToken;
}): StaticPackageKeyResult;
/** One repository an install ran for: what the static read found, so a private host of ITS own is recognised. */
export interface InstallRepo {
    repo: string;
    registries: readonly {
        host: string;
        scopes: readonly string[];
    }[];
}
export interface InstallFailureInput {
    /** The SCRUBBED install output (a token must already be removed; this reads text, it does not hold secrets). */
    output: string;
    /** The install's exit code. 0 is never a failure. `null` (killed, timed out) is judged on its output like any other. */
    exitCode: number | null;
    /** The repositories this install covered: one for a per-repository install, every repository under the root for a shared root install. */
    repos: readonly InstallRepo[];
    hasCompanyToken: HasCompanyToken;
}
export type InstallFailureClassification = {
    outcome: "other";
} | {
    outcome: "needs_package_key";
    repos: {
        repo: string;
        untested: PackageKeyUntested;
    }[];
    host: string;
    otherHosts: string[];
};
/**
 * Step 2: ONE install attempt failed. Is it a missing or refused package key? Only a 401 / 403 / 404 (E401, E403, "Unauthorized", "Forbidden", GitHub's "not allowed to read organization package")
 * that names a PRIVATE registry host (GitHub Packages, or a host these repositories route a scope or a lockfile to) counts. A network error (ENOTFOUND, ETIMEDOUT, ECONNRESET, a DNS block), a 404 or 403
 * from a public registry or a git host, and an exit code 0 are `other`. The install is not retried either way.
 */
export declare function classifyInstallFailure(input: InstallFailureInput): InstallFailureClassification;
