import { z } from "zod";
export declare const SETUP_RECIPE_SCHEMA_VERSION = 1;
export declare const SETUP_FINGERPRINT_VERSION = 1;
export declare const SETUP_RECIPE_MAX_COMMANDS = 20;
export declare const SETUP_RECIPE_MAX_CHECKS = 32;
export declare const SETUP_RECIPE_MAX_HOSTS = 50;
export declare const SETUP_RECIPE_MAX_TOOLCHAINS = 16;
export declare const SETUP_RECIPE_MAX_BUILD_SYSTEMS = 8;
/** The most hosts a fingerprint covers. */
export declare const SETUP_FINGERPRINT_MAX_HOSTS = 32;
/** A recipe's id: `rcp_` and 20 hex characters. */
export declare const SetupRecipeIdSchema: z.ZodString;
export type SetupRecipeId = z.infer<typeof SetupRecipeIdSchema>;
/** The value source a recipe-made value carries: `recipe:<id>@<revision>`. */
export type SetupRecipeSource = `recipe:${string}@${string}`;
export declare const setupRecipeSource: (id: string, revision: number) => SetupRecipeSource;
export declare function parseSetupRecipeSource(source: string): {
    id: string;
    revision: number;
} | undefined;
/**
 * The marker files a repository is recognised by: the files the detectors key on. A closed list, on purpose: a fingerprint input is never an arbitrary file name, so it cannot carry a repository's name.
 * Extend it with a detector (Go's `go.mod` and `go.work` are here already).
 */
export declare const SETUP_MARKER_FILES: readonly string[];
/** The known marker files among a repository's paths, by file name (the directory is dropped), as a sorted set. */
export declare function markerFilesOf(paths: readonly string[]): string[];
/** An exact host (no wildcard, no IP literal, no public suffix), lower case. A wildcard would approve every site under a name, so a recipe never carries one. */
export declare const RecipeHostSchema: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
/** What a recipe matches on. */
export declare const SetupRecipeMatchSchema: z.ZodObject<{
    markerFiles: z.ZodArray<z.ZodEnum<{
        [x: string]: string;
    }>>;
    registryHosts: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
}, z.core.$strict>;
export type SetupRecipeMatch = z.infer<typeof SetupRecipeMatchSchema>;
/** `{repo}` is the repository's own directory; the rest is a path inside it. */
export declare const REPO_PLACEHOLDER = "{repo}";
/** A path inside the repository, written `{repo}/<path>`. A report, coverage or SARIF path is relative to the repository like a command's directory, so the workspace layout never shows. */
export declare const RecipePathSchema: z.ZodString;
/** The text `selectArgs` must hold exactly once: the same marker the test environment uses. */
export declare const RECIPE_SELECT_PLACEHOLDER = "{tests}";
/** A command template. It has no `env` field: variables stay with the project, and a recipe never carries one that could hold a secret. */
export declare const RecipeCommandSchema: z.ZodObject<{
    cwd: z.ZodString;
    executable: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    timeoutSeconds: z.ZodNumber;
}, z.core.$strict>;
export type RecipeCommand = z.infer<typeof RecipeCommandSchema>;
export declare const RecipeCheckSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    command: z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
    }, z.core.$strict>;
    kind: z.ZodEnum<{
        other: "other";
        build: "build";
        security: "security";
        test: "test";
        lint: "lint";
        typecheck: "typecheck";
        migration: "migration";
        smoke: "smoke";
    }>;
    reportPath: z.ZodOptional<z.ZodString>;
    coveragePath: z.ZodOptional<z.ZodString>;
    sarifPath: z.ZodOptional<z.ZodString>;
    selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type RecipeCheck = z.infer<typeof RecipeCheckSchema>;
export declare const SetupRecipeBodySchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    label: z.ZodString;
    buildSystems: z.ZodArray<z.ZodString>;
    toolchains: z.ZodArray<z.ZodObject<{
        tool: z.ZodString;
        version: z.ZodString;
    }, z.core.$strict>>;
    setupCommands: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
    }, z.core.$strict>>;
    updateCommands: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
    }, z.core.$strict>>;
    checks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
        }, z.core.$strict>;
        kind: z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>;
        reportPath: z.ZodOptional<z.ZodString>;
        coveragePath: z.ZodOptional<z.ZodString>;
        sarifPath: z.ZodOptional<z.ZodString>;
        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    approvedHosts: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    devcontainerBaseImage: z.ZodOptional<z.ZodString>;
    match: z.ZodObject<{
        markerFiles: z.ZodArray<z.ZodEnum<{
            [x: string]: string;
        }>>;
        registryHosts: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type SetupRecipeBody = z.infer<typeof SetupRecipeBodySchema>;
export interface SetupFingerprintInput {
    markerFiles: readonly string[];
    registryHosts: readonly string[];
}
/**
 * The fingerprint of a repository, or of a recipe's `match`: sha256 of the marker files and registry hosts as sorted sets. Two projects fit the same recipe when their fingerprints are equal (same marker files, same
 * registry hosts). A marker file outside the closed list throws (a caller passes `markerFilesOf(paths)`); a host is lower-cased and must be an exact host; a repeated entry counts once.
 */
export declare function setupFingerprint(input: SetupFingerprintInput): string;
/** Whether a recipe fits a repository: equal fingerprints. A repository with no known marker file, or a host that does not parse, fits nothing (false, never a throw). */
export declare function recipeFits(recipe: Pick<SetupRecipeBody, "match">, repository: SetupFingerprintInput): boolean;
/**
 * Whether any of the given repository names (full names like `owner/name`, short names, directory names) appears in the recipe, as a whole word, in any case: the recipe is generic, so a hit means a person must remove it.
 * `owner/name` counts as the name and the owner both. Empty and one-character names are ignored (they would match every word).
 */
export declare function recipeNamesRepository(body: SetupRecipeBody, repositoryNames: readonly string[]): boolean;
/** sha256 of the recipe body: what a revision approves. Two recipes with the same content in a different key order have the same digest. */
export declare function setupRecipeDigest(body: SetupRecipeBody): string;
/** The most recipes one setup run is offered, and the most bytes of their bodies: the broker offers one recipe per fingerprint, newest first, and stops at either bound. */
/** A worker that lists this runs a setup draft that is offered company recipes (`testEnvRecipes`, switch `sp`); the broker sends the field only to such a worker, never dropped. */
export declare const SETUP_RECIPES_FEATURE: "task.setupRecipes.v1";
export declare const SETUP_RECIPE_OFFERS_MAX = 30;
export declare const SETUP_RECIPE_OFFERS_MAX_BYTES = 262144;
/**
 * One approved recipe the broker offers a project's setup run (the run reads the repository's default branch, finds which offer FITS by fingerprint, and proposes from that one). The id and revision are the value
 * source `recipe:<id>@<revision>` of everything the recipe adds. It carries the body only: no company id, no approver, no scope.
 */
export declare const SetupRecipeOfferSchema: z.ZodObject<{
    recipeId: z.ZodString;
    revision: z.ZodNumber;
    body: z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        label: z.ZodString;
        buildSystems: z.ZodArray<z.ZodString>;
        toolchains: z.ZodArray<z.ZodObject<{
            tool: z.ZodString;
            version: z.ZodString;
        }, z.core.$strict>>;
        setupCommands: z.ZodArray<z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
        }, z.core.$strict>>;
        updateCommands: z.ZodArray<z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
        }, z.core.$strict>>;
        checks: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
            }, z.core.$strict>;
            kind: z.ZodEnum<{
                other: "other";
                build: "build";
                security: "security";
                test: "test";
                lint: "lint";
                typecheck: "typecheck";
                migration: "migration";
                smoke: "smoke";
            }>;
            reportPath: z.ZodOptional<z.ZodString>;
            coveragePath: z.ZodOptional<z.ZodString>;
            sarifPath: z.ZodOptional<z.ZodString>;
            selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        approvedHosts: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
        devcontainerBaseImage: z.ZodOptional<z.ZodString>;
        match: z.ZodObject<{
            markerFiles: z.ZodArray<z.ZodEnum<{
                [x: string]: string;
            }>>;
            registryHosts: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
        }, z.core.$strict>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type SetupRecipeOffer = z.infer<typeof SetupRecipeOfferSchema>;
