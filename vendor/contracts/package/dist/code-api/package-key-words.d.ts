import { z } from "zod";
/** A package token a repository needs and the company has not given (`missing`), the registry did not accept (`refused`), or a stored token that Rovara could not use here (`unused`). Fixed words: the registry's name and scope names are the only variable parts (PACKAGE-KEY-WIRING). */
export declare const SESSION_PACKAGE_KEY_DETAILS: readonly ["missing", "refused", "unused"];
export type SessionPackageKeyDetail = (typeof SESSION_PACKAGE_KEY_DETAILS)[number];
/** The words of a package-token ask are at most this long: a broker one release older refuses a longer `why`, and a refused row is a repository that reads "could not record". */
export declare const PACKAGE_KEY_WORDS_MAX = 300;
/** The registry's plain name for the words; any other host is named as it is, unless it is too long or not a host name (then it is "a private registry"). */
export declare const packageRegistryName: (host: string | undefined) => string;
/** Whether the Cloud page may offer its token form for this host (the registries Rovara stores a token for: GitHub Packages and npmjs.com). */
export declare const storesPackageToken: (host: string | undefined) => boolean;
/** The ONE words table of a package-token ask. At most `PACKAGE_KEY_WORDS_MAX` characters whatever the host and scopes are: a name that does not fit is left out ("private packages", "a private registry"). */
export declare function packageKeyWords(detail: SessionPackageKeyDetail, registry: string, scopes: readonly string[]): string;
/** A repository waiting for something only a person gives, shown beside its state (a repository read, the run's read): `package_token` is a registry token the company has not stored. `skipped`: the person chose to go on without it (persisted: a reload keeps it). `words` are Code's. */
export declare const PENDING_KINDS: readonly ["package_token"];
export declare const PendingSchema: z.ZodObject<{
    kind: z.ZodCatch<z.ZodEnum<{
        package_token: "package_token";
    }>>;
    host: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    scopes: z.ZodCatch<z.ZodDefault<z.ZodArray<z.ZodString>>>;
    detail: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        refused: "refused";
        missing: "missing";
        unused: "unused";
    }>>>;
    skipped: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
    words: z.ZodString;
}, z.core.$loose>;
export type Pending = z.infer<typeof PendingSchema>;
/** The pending line of a repository that waits for a package token: "Pending: package token (GitHub Packages)". */
export declare const pendingTokenWords: (host: string | undefined) => string;
