import { z } from "zod";
/** The kinds of file the snapshot watches. A closed list: a new detector is added here, in the matcher and in the words, and a test per class proves each. */
export declare const SETUP_WATCH_CLASSES: readonly ["marker", "lockfile", "compose", "dockerfile", "devcontainer", "env_example", "version", "test_config", "ci"];
export type SetupWatchClass = (typeof SETUP_WATCH_CLASSES)[number];
/** What changed, as a person reads it: a watch class, or the outside websites the setup allows. */
export type SetupDriftClass = SetupWatchClass | "websites";
export declare const SETUP_WATCH_WORDS: Readonly<Record<SetupDriftClass, string>>;
/** The longest path the snapshot keeps. A longer one is not skipped silently: the listing is reported incomplete, so the answer is `unknown`. */
export declare const SETUP_WATCH_PATH_MAX = 240;
/** The most watched files one repository, and all repositories together, may hold. More is `incomplete`, so `unknown`. */
export declare const SETUP_WATCH_MAX_PER_REPOSITORY = 300;
export declare const SETUP_WATCH_MAX_TOTAL = 600;
export declare const SETUP_SNAPSHOT_MAX_REPOSITORIES = 8;
export declare const SETUP_SNAPSHOT_MAX_HOSTS = 100;
/** The watch class of a path (`/` between names, no leading slash), or undefined when the file is not one the setup depends on. Anything installed or vendored is not. */
export declare function setupWatchClassOf(path: string): SetupWatchClass | undefined;
/** Whether the code host's tree listing should keep this path (the adapter's filter). Never a path that would not classify. */
export declare const isSetupWatchedPath: (path: string) => boolean;
export declare const SetupSnapshotFileSchema: z.ZodObject<{
    path: z.ZodString;
    id: z.ZodString;
}, z.core.$strict>;
export type SetupSnapshotFile = z.infer<typeof SetupSnapshotFileSchema>;
export declare const SetupSnapshotRepositorySchema: z.ZodObject<{
    name: z.ZodString;
    commit: z.ZodString;
    files: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        id: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SetupSnapshotRepository = z.infer<typeof SetupSnapshotRepositorySchema>;
export declare const SetupSnapshotSchema: z.ZodObject<{
    setupRevision: z.ZodNumber;
    takenAt: z.ZodString;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        commit: z.ZodString;
        files: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            id: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    hosts: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type SetupSnapshot = z.infer<typeof SetupSnapshotSchema>;
/** What the broker read now, per repository: its commit and watched files, or that it could not be read whole. */
export type CurrentSetupRepository = {
    name: string;
    commit: string;
    files: ReadonlyArray<{
        path: string;
        id: string;
    }>;
} | {
    name: string;
    unreadable: true; /** The commit that was listed, when it is known (a re-check is pinned to it even when its listing was cut). */
    commit?: string;
};
/** The allowed websites as the snapshot keeps them: lower case, de-duplicated, sorted. */
export declare const normalisedHosts: (hosts: readonly string[] | undefined) => string[];
export type SetupDrift = 
/** Nothing the setup was approved against has moved. */
{
    drift: "none";
}
/** Something has. `classes` are the kinds of file (and "websites"), in the fixed list's order, once each. */
 | {
    drift: "changed";
    classes: SetupDriftClass[];
}
/** It cannot be told. The caller re-checks; this is never read as `none`. */
 | {
    drift: "unknown";
    reason: "no_snapshot" | "snapshot_unreadable" | "unreadable_repository" | "repositories_differ";
};
/**
 * Compares the approved snapshot with what is there now. A file whose id differs, a watched file that is new, and one that is gone each count as a change of its class; so does a different set of allowed websites.
 * Any input that does not fit its schema is `unknown`, and a repository the broker could not read is `unknown`, even if another repository changed (the change is reported only when everything was readable: an
 * `unknown` answer already re-checks).
 */
export declare function compareSetupSnapshot(snapshotInput: unknown, current: ReadonlyArray<CurrentSetupRepository>, hostsNow: readonly string[]): SetupDrift;
/** "dependency files and a Dockerfile" from the classes, in the fixed order. Fixed words only. */
export declare function setupDriftWords(classes: readonly SetupDriftClass[]): string;
