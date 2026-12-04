import { z } from "zod";
export declare const RelativeWorkspacePathSchema: z.ZodString;
/**
 * Folder names Rovara keeps for its own caches inside a workspace (`.agentx-cache` for download caches, `.agentx-pkgcache` for private package tarballs). The token scan skips these roots, so a repository
 * checked out in one would go unscanned. A repository's checkout path may not have one as ANY whole segment, in any letter case (a case-insensitive disk reaches the same folder). A look-alike such as
 * `.agentx-cache-docs` is a different folder and is allowed.
 */
export declare const RESERVED_CHECKOUT_FOLDER_NAMES: readonly string[];
/** A repository's checkout path: a relative workspace path that is not inside, or named after, a folder Rovara reserves for its caches. */
export declare const RepositoryCheckoutPathSchema: z.ZodString;
export declare const PROJECT_COMMAND_ENV_MAX_ENTRIES = 64;
export declare const PROJECT_COMMAND_ENV_VALUE_MAX = 4096;
export declare const PROJECT_COMMAND_ENV_TOTAL_MAX_BYTES = 32768;
export declare const ENV_NAME_PATTERN: RegExp;
/**
 * Environment variables for one project command (#54): the structure only, which stored revisions
 * and worker payloads are held to as well. Values are plain configuration, not secrets: a revision
 * is stored and shown in full, so a secret belongs in a credential reference. Messages here name a
 * variable, never its value.
 */
export declare const ProjectCommandEnvSchema: z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>;
export declare const ProjectCommandSchema: z.ZodObject<{
    cwd: z.ZodString;
    executable: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    timeoutSeconds: z.ZodNumber;
    env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
    secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export declare const DeveloperShareModeSchema: z.ZodEnum<{
    view: "view";
    continue: "continue";
}>;
