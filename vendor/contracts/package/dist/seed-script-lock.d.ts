import { z } from "zod";
import type { ProjectCommandSchema } from "./project.js";
type ProjectCommand = z.infer<typeof ProjectCommandSchema>;
export declare const SEED_LOCK_VERSION: 1;
export declare const SEED_LOCK_LIMITS: {
    readonly files: 32;
    readonly fileBytes: 262144;
    readonly totalBytes: 1048576;
};
/** The lock a broker puts on a seed command it resolved itself: the hash of what the command runs, and the files it read (shown on the card). */
export declare const SeedScriptLockSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    hash: z.ZodString;
    from: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type SeedScriptLock = z.infer<typeof SeedScriptLockSchema>;
/**
 * What the resolver reads, rooted at the command's directory. `read`: a regular file's text, undefined when there is no regular file there; it THROWS when it cannot tell (a host error, a link). `list`: every regular
 * file under a folder, recursively, as paths relative to the command's directory; an empty list when the folder is not there; undefined when the listing cannot be complete (cut short, a link, too many).
 */
export interface SeedSourceReader {
    read(path: string): Promise<string | undefined>;
    list(folder: string): Promise<readonly string[] | undefined>;
    /** Whether one of these paths (`.npmrc`, `.config/prisma.ts`) is in the command's folder or in a folder above it, up to the repository root. Throws when it cannot tell. */
    anyAbove(paths: readonly string[]): Promise<boolean>;
}
/** The settings files that change how a package manager or runtime runs a script, refused wherever they sit between the command's folder and the repository root. */
export declare const SEED_LOCK_REFUSED_SETTINGS: readonly [".npmrc", ".yarnrc", ".yarnrc.yml", "bunfig.toml"];
export declare const SEED_LOCK_REFUSALS: readonly ["not_a_repo_script", "has_env", "script_shape", "pre_post_script", "tool_config", "manager_config", "manager_command", "imports_repo_files", "runs_text_as_code", "unreadable", "too_large", "no_files"];
export type SeedLockRefusal = (typeof SEED_LOCK_REFUSALS)[number];
/** Why a seed command could not be locked, in fixed words (the reason the card gives for HIGH). */
export declare const SEED_LOCK_REFUSAL_WORDS: Record<SeedLockRefusal, string>;
export type SeedLockResolution = {
    ok: true;
    lock: SeedScriptLock;
} | {
    ok: false;
    refusal: SeedLockRefusal;
};
/** The canonical text the lock hashes: version, command, and every input in label order. */
export declare function seedLockMaterial(command: Pick<ProjectCommand, "cwd" | "executable" | "args">, entries: ReadonlyMap<string, string>): string;
/** The lock of a seed command, resolved through `reader`, or why it cannot be locked. Never throws. */
export declare function seedScriptLockOf(command: ProjectCommand, reader: SeedSourceReader): Promise<SeedLockResolution>;
/** Whether a lock still holds: the command resolves again, through `reader`, to exactly the same hash and files. Any refusal or difference is false. */
export declare function seedLockHolds(command: ProjectCommand, lock: SeedScriptLock, reader: SeedSourceReader): Promise<boolean>;
export {};
