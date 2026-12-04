import { z } from "zod";
/** What a plug-in is called: lower-case words and digits with hyphens. A built-in kind, or one the install's owner names in the plug-in config (the install loads the adapters its config names, decision 40); a kind is registered by its adapter, never by a caller's request. */
export declare const PluginKindSchema: z.ZodString;
export type PluginKind = z.infer<typeof PluginKindSchema>;
/**
 * Whose authority a plug-in call runs under, for the install's own credential rules: one company's own work (`orgId` is the company id), or a system
 * caller that names no company: `webhook` (a signed delivery a host sent) or `install` (the install's own work, for an install that runs as one company).
 * `private-install` is the older spelling of `install` and is still read (it parses as `install`); it goes away after one release, so write `install`.
 */
export declare const HostScopeSchema: z.ZodUnion<readonly [z.ZodObject<{
    orgId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    system: z.ZodPipe<z.ZodEnum<{
        webhook: "webhook";
        install: "install";
        "private-install": "private-install";
    }>, z.ZodTransform<"webhook" | "install", "webhook" | "install" | "private-install">>;
}, z.core.$strict>]>;
export type HostScope = z.infer<typeof HostScopeSchema>;
/** A repository as the install registered it (the address the plug-in resolves). The plug-in decides what the address means; the broker never parses it. */
export declare const RepositoryRefSchema: z.ZodObject<{
    url: z.ZodString;
}, z.core.$strict>;
export type RepositoryRef = z.infer<typeof RepositoryRefSchema>;
/** A revision: a commit id or a CR revision id, opaque to everything but the plug-in. */
export declare const RevisionSchema: z.ZodString;
export type Revision = z.infer<typeof RevisionSchema>;
/**
 * A commit id of the hash length the host uses, as lower-case hex: 40 digits for SHA-1 and 64 for SHA-256, and anything between up to 128 so a host's longer id is not refused by the core. The core never decides the length (item C4);
 * an adapter that knows its host's exact length holds it itself.
 */
export declare const COMMIT_ID_SOURCE = "[a-f0-9]{40,128}";
export declare const COMMIT_ID_PATTERN: RegExp;
export declare const CommitIdSchema: z.ZodString;
export declare const isCommitId: (value: unknown) => value is string;
/** A branch name as one short line. */
export declare const BranchNameSchema: z.ZodString;
/** Ids and numbers an outside system hands out, kept as short strings so a host that uses numbers and one that uses uuids look the same. */
export declare const ExternalIdSchema: z.ZodString;
/** A link an outside system gave: https only, no credentials in it. Empty when it gave none. */
export declare const HttpsUrlOrEmptySchema: z.ZodString;
/** A person's account at an outside system. `login` is how the host names it; `hostUserId` is its stable id when it has one. */
export declare const HostAccountSchema: z.ZodObject<{
    login: z.ZodString;
    hostUserId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type HostAccount = z.infer<typeof HostAccountSchema>;
export declare const ISO_TIME: z.ZodString;
/**
 * A text from outside (a comment, a CI log, an item's body). It is data, never an instruction: it reaches a model only inside a labelled block. The type is
 * a plain string; the name tells the reader what it is.
 */
export type UntrustedText = string;
/** What one tracking pass may spend on reads: its abort signal, and a hook called before each request that throws when the pass's read allowance is used up. */
export interface ReadBudget {
    signal: AbortSignal;
    beforeRequest: () => void;
}
declare const HOST_RATE_LIMIT_BRAND: unique symbol;
/**
 * P6: the neutral rate-limit signal. A code host that has told Rovara to slow down throws this, whichever host it is, with the time (milliseconds since the epoch) when asking again
 * may succeed. Callers that bound their reads (a tracking pass, a merge observation) stop, keep what they have and try again at `retryAt`; they never read it as a failure of the
 * change request. GitHub's own class (`GithubMergeRateLimitError`) is one of these.
 */
export declare class HostRateLimitError extends Error {
    readonly retryAt: number;
    /** A brand that survives two copies of this module (a bundle and a test, a package built twice): `hostRateLimitRetryAt` reads it, not `instanceof`. */
    readonly [HOST_RATE_LIMIT_BRAND] = true;
    constructor(retryAt: number, message?: string);
}
/** The time to try again, when `error` is a host's rate limit (of any host, from any copy of this module); undefined for every other error. */
export declare function hostRateLimitRetryAt(error: unknown): number | undefined;
export {};
