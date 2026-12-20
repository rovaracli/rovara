import { z } from "zod";
/** The callback action (the capability names it for a preparation and a task operation). */
export declare const PACKAGE_CACHE_ACTION: "package-cache";
/**
 * The stacks whose store entry may be shared beyond one round (dependency-store.ts `entryScope` gives them no scope): their key is the content of the lockfile, manifests, steering files and pins alone. Everything else (pnpm, uv, Poetry,
 * a pyproject project, Gradle, Bundler: the prefetch runs project code; an entry with private libraries) is never uploaded.
 */
export declare const SHAREABLE_PACKAGE_ECOSYSTEMS: readonly ["npm", "yarn1", "pip", "composer", "go", "cargo", "maven"];
export type ShareablePackageEcosystem = (typeof SHAREABLE_PACKAGE_ECOSYSTEMS)[number];
/** The largest entry the cache keeps, and the most one project keeps in all (the oldest entries go first). */
export declare const PACKAGE_CACHE_ENTRY_MAX_BYTES: number;
export declare const PACKAGE_CACHE_PROJECT_MAX_BYTES: number;
/** The most keys one `download-urls` request may name (one per repository and stack; a project rarely has more than a handful). */
export declare const PACKAGE_CACHE_DOWNLOAD_MAX_KEYS = 32;
export declare const PackageCacheRequestSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    stage: z.ZodLiteral<"upload-url">;
    ecosystem: z.ZodEnum<{
        npm: "npm";
        go: "go";
        maven: "maven";
        cargo: "cargo";
        composer: "composer";
        yarn1: "yarn1";
        pip: "pip";
    }>;
    key: z.ZodString;
    bytes: z.ZodNumber;
    sha256: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    stage: z.ZodLiteral<"finalize">;
    ecosystem: z.ZodEnum<{
        npm: "npm";
        go: "go";
        maven: "maven";
        cargo: "cargo";
        composer: "composer";
        yarn1: "yarn1";
        pip: "pip";
    }>;
    key: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    stage: z.ZodLiteral<"download-urls">;
    entries: z.ZodArray<z.ZodObject<{
        ecosystem: z.ZodEnum<{
            npm: "npm";
            go: "go";
            maven: "maven";
            cargo: "cargo";
            composer: "composer";
            yarn1: "yarn1";
            pip: "pip";
        }>;
        key: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    stage: z.ZodLiteral<"missing">;
    ecosystem: z.ZodEnum<{
        npm: "npm";
        go: "go";
        maven: "maven";
        cargo: "cargo";
        composer: "composer";
        yarn1: "yarn1";
        pip: "pip";
    }>;
    key: z.ZodString;
}, z.core.$strict>], "stage">;
export type PackageCacheRequest = z.infer<typeof PackageCacheRequestSchema>;
/** `upload-url`: `present` when the project already holds a fresh copy of this entry (nothing to send); otherwise the signed PUT and the headers it must be sent with. */
export declare const PackageCacheUploadAnswerSchema: z.ZodUnion<readonly [z.ZodObject<{
    present: z.ZodLiteral<true>;
}, z.core.$strict>, z.ZodObject<{
    present: z.ZodLiteral<false>;
    url: z.ZodString;
    headers: z.ZodRecord<z.ZodString, z.ZodString>;
    expiresAt: z.ZodString;
}, z.core.$strict>]>;
export type PackageCacheUploadAnswer = z.infer<typeof PackageCacheUploadAnswerSchema>;
export declare const PackageCacheFinalizeAnswerSchema: z.ZodObject<{
    kept: z.ZodBoolean;
}, z.core.$strict>;
export declare const PackageCacheDownloadAnswerSchema: z.ZodObject<{
    entries: z.ZodArray<z.ZodObject<{
        ecosystem: z.ZodEnum<{
            npm: "npm";
            go: "go";
            maven: "maven";
            cargo: "cargo";
            composer: "composer";
            yarn1: "yarn1";
            pip: "pip";
        }>;
        key: z.ZodString;
        url: z.ZodString;
        sha256: z.ZodString;
        bytes: z.ZodNumber;
        expiresAt: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type PackageCacheDownloadAnswer = z.infer<typeof PackageCacheDownloadAnswerSchema>;
export declare const isShareablePackageEcosystem: (value: string) => value is ShareablePackageEcosystem;
