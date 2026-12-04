import { z } from "zod";
/** The environment variable a worker reads its build-system profiles from. A machine spec cannot set it. */
export declare const BUILD_SYSTEM_PROFILES_ENV = "ROVARA_BUILD_SYSTEMS";
export declare const BUILD_SYSTEM_MAX_PROFILES = 16;
export declare const BUILD_SYSTEM_MAX_PROGRAMS = 64;
export declare const BUILD_SYSTEM_MAX_KEY_GLOBS = 100;
/** The most characters of the serialized profiles (one environment variable). */
export declare const BUILD_SYSTEM_PROFILES_MAX_CHARS = 32768;
/**
 * Programs that run whatever text they are handed. As a "setup program" each `sh -c '<anything>'` would become a step of its own and wear down the setup governor's same-step limit, so they are refused here.
 */
export declare const BUILD_SYSTEM_SHELL_PROGRAMS: ReadonlySet<string>;
/** A program name as a command line starts with it: `bazel`, `g++`, `./build.sh`. Never another path, and never a shell. */
export declare const BuildSystemProgramSchema: z.ZodString;
/** A glob in the form the environment writes them (`**` crosses folders, `*` and `?` stay in one, `{a,b}` alternates). Repository-relative: never absolute, never `..`. */
export declare const BuildSystemGlobSchema: z.ZodString;
/**
 * Where the detector module is: a package name the worker image installs (`@acme/detect-build`, optionally with a subpath), or an absolute path inside the image to a `.js` or `.mjs` file. Never a URL,
 * never a relative path, never `..`. (The worker also refuses a path inside its workspace, where repositories are checked out.)
 */
export declare const BuildSystemModuleSchema: z.ZodString;
/**
 * Whether a profile's `keyFileGlobs` are used: TRUE. The saved-environment job builder and the broker's own key (`core/test-env/saved-env-rebuild.ts`, `saved-env-real.ts`) both read them through
 * `detectorGlobsWithBuildSystems`, from the one function `savedEnvBuildInputsOf`, so the job's `detectorGlobs` and the broker's key hash the same files.
 */
export declare const BUILD_SYSTEM_KEY_FILE_GLOBS_WIRED: boolean;
export declare const BuildSystemProfileSchema: z.ZodObject<{
    name: z.ZodString;
    detectorModule: z.ZodOptional<z.ZodString>;
    setupPrograms: z.ZodDefault<z.ZodArray<z.ZodString>>;
    keyFileGlobs: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type BuildSystemProfile = z.infer<typeof BuildSystemProfileSchema>;
export type BuildSystemProfileInput = z.input<typeof BuildSystemProfileSchema>;
/** What a `build-system` adapter is: it names itself and supplies its profile. It runs nothing and reads no repository. */
export interface BuildSystem {
    /** The adapter's name; a profile's `name` is the same. */
    readonly name: string;
    profile(): BuildSystemProfile | Promise<BuildSystemProfile>;
}
/** The value of `ROVARA_BUILD_SYSTEMS` for these profiles. Throws when a profile is not valid or the text would be too long to pass in one variable. */
export declare function serializeBuildSystemProfiles(profiles: readonly BuildSystemProfileInput[]): string;
/** The profiles in `ROVARA_BUILD_SYSTEMS`; `[]` when it is absent or empty. Throws a plain error (naming no value) for text that is not valid, so a worker can refuse to start. */
export declare function parseBuildSystemProfiles(text: string | undefined): BuildSystemProfile[];
/** The extra key-file globs of all profiles, without repeats. The broker adds them to the job's `detectorGlobs` and to its own key; the worker adds nothing. */
export declare function buildSystemKeyFileGlobs(profiles: readonly BuildSystemProfile[]): string[];
/** The extra setup programs of all profiles, without repeats. */
export declare function buildSystemSetupPrograms(profiles: readonly BuildSystemProfile[]): string[];
/** The detector modules of all profiles, in profile order, without repeats. */
export declare function buildSystemDetectorModules(profiles: readonly BuildSystemProfile[]): string[];
