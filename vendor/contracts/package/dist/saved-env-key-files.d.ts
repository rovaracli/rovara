/** The digest of an image reference pinned by digest (`...@sha256:<64 hex>`), or undefined for a tag or anything else. Both the broker (worker image setting) and the worker (its own sandbox image) read it with this. */
export declare const imageDigestOfReference: (reference: string | undefined) => string | undefined;
/** The key hash of a file from its git blob id (40 or 64 hex). */
export declare const blobKeyHash: (blobId: string) => string;
/** Whether a tree entry is a regular file whose content a key can name (not a link, not a submodule). */
export declare const isRegularBlobMode: (mode: string) => boolean;
/** A glob as the environment writes them: `**` crosses directories, `*` and `?` stay in one, `{a,b}` alternates, `[...]` is a class. Anchored to the whole path. */
export declare function globRegExp(glob: string): RegExp;
/** Files whose content decides what a saved environment contains, in every language Rovara knows and a few it does not detect yet. A glob without a slash matches that name in any directory. */
export declare const SAVED_ENV_FIXED_KEY_GLOBS: readonly string[];
/**
 * Never key files, whatever a detector lists: installed dependencies, virtual environments and VCS data (they are what the image holds, not what it was built from), CI configuration (it does not change an image),
 * and test data (it changes often and no dependency lives in it). Replaces, for this one key only: the design's "key files from the detectors' fullSuiteOn", which would otherwise hash `**\/testdata/**` and `.github/**`.
 */
export declare const SAVED_ENV_KEY_EXCLUDED_GLOBS: readonly string[];
/**
 * Directories that are build output or vendored copies ONLY when they sit beside the build file that produces them: `target` beside `pom.xml`, `Cargo.toml` or `build.sbt`; `vendor` beside `go.mod`, `composer.json` or
 * `Gemfile`. A `vendor/<package>/package.json` or a `services/target/pom.xml` with no such file beside the directory is an ordinary source file, and counts.
 */
export declare const SAVED_ENV_KEY_BUILD_OUTPUT_DIRS: Readonly<Record<string, readonly string[]>>;
/** The paths (repository-relative, POSIX) that are key files: matched by a detector's glob or the fixed list, and not excluded. Sorted. */
export declare function keyFilePaths(paths: readonly string[], detectorGlobs: readonly string[]): string[];
export interface KeyRepository {
    /** The project's id for this repository (the test environment's `repositoryId`). */
    repositoryId: string;
    /** Repository-relative POSIX paths, files only (the same list the detectors read). */
    paths: readonly string[];
    /** The file's text (a dev container file, small), or undefined when it cannot be read. Never throws. */
    readText(filePath: string): Promise<string | undefined>;
    /** sha256 hex of the file's bytes, or undefined when the file cannot be read as a regular file. Never throws. */
    hashFile(filePath: string): Promise<string | undefined>;
}
export interface EnvironmentKeyRequest {
    repositories: readonly KeyRepository[];
    /** `Detection.fullSuiteOn` values from the detectors. */
    detectorGlobs: readonly string[];
    testEnvRevision: number;
    /** The NAMES of the project's secrets; never values. */
    secretNames: readonly string[];
    baseImageDigest: string;
}
export type EnvironmentKeyResult = {
    ok: true;
    key: string;
    keyFileCount: number;
} | {
    ok: false;
    reason: "too_many_key_files" | "key_file_unreadable" | "invalid_input";
};
/** JSON with comments and trailing commas (the dev container file's format) as plain JSON text. Strings are left alone. */
export declare function stripJsonComments(text: string): string;
export declare function environmentKeyFromRepositories(request: EnvironmentKeyRequest): Promise<EnvironmentKeyResult>;
