import { z } from "zod";
export declare const SAVED_ENV_KEY_VERSION = 1;
/** The most key files one key covers; a project with more is refused, never silently cut (a cut key would miss the files past the cut). */
export declare const SAVED_ENV_MAX_KEY_FILES = 500;
export declare const SAVED_ENV_MAX_SECRET_NAMES = 200;
export declare const SAVED_ENV_MAX_COMMITS = 16;
/** A saved image is rebuilt when it is older than this, whatever the key says. */
export declare const SAVED_ENV_MAX_AGE_DAYS = 7;
/** A repository idle this many days is saved as a clone only (`savedEnv.lightAfterIdleDays`). */
export declare const SAVED_ENV_LIGHT_AFTER_IDLE_DAYS_DEFAULT = 7;
/** Images kept per project: the current one and the previous one. A constant, not a company setting. */
export declare const SAVED_ENV_KEEP = 2;
/** A project is "in use" when a task started on it within this many days; only projects in use are rebuilt on change. */
export declare const SAVED_ENV_IN_USE_DAYS = 14;
/** The wait after the 1st, 2nd and 3rd failure in a row for the same fingerprint (30 minutes, 2 hours, 8 hours). */
export declare const SAVED_ENV_REBUILD_BACKOFF_MS: readonly [number, number, number];
/** The failure in a row, for one fingerprint, that stops automatic builds for it (the 4th). */
export declare const SAVED_ENV_REBUILD_STOP_AFTER: number;
/** Rebuilds at once: per company, and over the whole install. */
export declare const SAVED_ENV_COMPANY_SLOTS = 2;
export declare const SAVED_ENV_INSTALL_SLOTS = 4;
/** One non-urgent rebuild start per project in this time. */
export declare const SAVED_ENV_REBUILD_SPACING_MS: number;
/** One urgent rebuild start per project in this time (urgent: no usable image). */
export declare const SAVED_ENV_URGENT_SPACING_MS: number;
/** Rebuild starts per project per calendar month, inside the company's automatic-run cap. */
export declare const SAVED_ENV_MONTHLY_CEILING = 40;
/** A rebuild job's lease; the watch on its preparation ends first, so the flow (not the pass) ends a hung prepare. */
export declare const SAVED_ENV_JOB_LEASE_MS: number;
export declare const SAVED_ENV_BUILD_WATCH_MS: number;
/** An image is named by its digest, never by a tag: a tag can be moved. */
export declare const ImageDigestSchema: z.ZodString;
/** A secret NAME as a project's secrets list it (an environment variable name); never a value. */
export declare const SavedEnvSecretNameSchema: z.ZodString;
export declare const EnvKeyFileSchema: z.ZodObject<{
    repositoryId: z.ZodString;
    path: z.ZodString;
    sha256: z.ZodString;
}, z.core.$strict>;
export type EnvKeyFile = z.infer<typeof EnvKeyFileSchema>;
export declare const EnvironmentKeyInputSchema: z.ZodObject<{
    keyFiles: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        path: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>;
    testEnvRevision: z.ZodNumber;
    secretNames: z.ZodArray<z.ZodString>;
    baseImageDigest: z.ZodString;
}, z.core.$strict>;
export type EnvironmentKeyInput = z.infer<typeof EnvironmentKeyInputSchema>;
/**
 * The environment key: sha256 of the canonical form of the inputs, with the files in (repository, path) order and the secret names as a sorted set, so the order the caller listed them in never matters.
 * Throws on a malformed input, and on two entries for one file: a key that quietly picked one would hide a change in the other.
 */
export declare function computeEnvironmentKey(input: EnvironmentKeyInput): string;
/** What the image was built from (design 5.1). No secrets, no running programs. */
export declare const SavedEnvManifestSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    environmentKey: z.ZodString;
    testEnvRevision: z.ZodNumber;
    commits: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        sha: z.ZodString;
    }, z.core.$strict>>;
    proveReportDigest: z.ZodString;
    imageDigest: z.ZodString;
    builtAt: z.ZodString;
}, z.core.$strict>;
export type SavedEnvManifest = z.infer<typeof SavedEnvManifestSchema>;
