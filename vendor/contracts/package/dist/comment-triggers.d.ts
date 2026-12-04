import { z } from "zod";
/** A GitHub repository as `owner/name`: an owner login (letters, digits, `-` and `_`) and a name that is not `.` or `..`. */
export declare const CommentTriggerRepositorySchema: z.ZodString;
export declare const COMMENT_TRIGGER_REASON_MAX = 300;
/** The most files a scan lists: 100 workflows, the bot configs, up to 50 reached files and the remote actions they use. */
export declare const COMMENT_TRIGGER_FILES_MAX = 400;
/** The most characters a path or an action reference in a scan's file list can have. */
export declare const COMMENT_TRIGGER_FILE_NAME_MAX = 512;
/** An active opt-out as the guardrails view lists it. */
export declare const CommentTriggerOptOutSchema: z.ZodObject<{
    project: z.ZodString;
    repository: z.ZodString;
    digest: z.ZodString;
    files: z.ZodArray<z.ZodString>;
    reviewedBy: z.ZodString;
    reviewedAt: z.ZodString;
    reason: z.ZodString;
}, z.core.$strict>;
export type CommentTriggerOptOut = z.infer<typeof CommentTriggerOptOutSchema>;
/** `PUT /v1/app/projects/{p}/connectors/github/comment-triggers`. */
export declare const CommentTriggerOptOutRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    repository: z.ZodString;
    expectedDigest: z.ZodString;
    reason: z.ZodString;
}, z.core.$strict>;
export type CommentTriggerOptOutRequest = z.infer<typeof CommentTriggerOptOutRequestSchema>;
/** What a stored opt-out holds beyond the listed fields. */
export declare const StoredCommentTriggerOptOutSchema: z.ZodObject<{
    project: z.ZodString;
    repository: z.ZodString;
    digest: z.ZodString;
    files: z.ZodArray<z.ZodString>;
    reviewedBy: z.ZodString;
    reviewedAt: z.ZodString;
    reason: z.ZodString;
    orgId: z.ZodString;
    fileShas: z.ZodRecord<z.ZodString, z.ZodString>;
    approvalId: z.ZodString;
}, z.core.$strict>;
export type StoredCommentTriggerOptOut = z.infer<typeof StoredCommentTriggerOptOutSchema>;
/** The refusal when the workflows changed between the admin looking and confirming (Task 14). */
export declare const COMMENT_TRIGGER_STALE_TEXT = "the workflows changed since you looked; review them again";
/** The refusal when the workflows cannot be read completely, so there is nothing a person could review. */
export declare const COMMENT_TRIGGER_UNREADABLE_TEXT = "Rovara can't read this repository's workflows completely, so they can't be reviewed. Try again shortly.";
/**
 * The notice maintainers and admins get when an opt-out lapses. `files` are the paths that changed; each is shown without control or format
 * characters and cut to a length, and at most ten are named.
 */
export declare function commentTriggerLapseNotice(repository: string, files: readonly string[]): string;
/** What the page shows beside a repository's scan: what the scan reads, and what it can't see. Fixed text; nothing from a repository goes in it. */
export declare const COMMENT_TRIGGER_COVERAGE_NOTE = "Rovara reads every workflow of the repository, the scripts and manifests they name, local actions and the shell scripts those run in turn. For npm, make and well-known Python tools it reads their configuration files, not the tests or code they run. It can't see code fetched or built at run time, a command run by bare name or found on the PATH, files a Python or JavaScript script imports, or a Docker build context; where it can't tell which file runs, it asks a person.";
/**
 * Why a scan failed closed, in a few fixed words an admin can act on. Only the scan's own reasons are here: nothing from the repository is ever put in a hint.
 * A scan that fails closed for a reason with no hint here carries none.
 */
export declare const COMMENT_TRIGGER_HINTS: {
    readonly directory: "use working-directory instead of cd";
    readonly dynamic: "name scripts by a fixed path, not by an expression or a variable";
    readonly path: "keep paths inside the repository: no .., glob or brace expansion";
    readonly folderFlag: "use working-directory instead of -C, --prefix, --cwd or --chdir";
    readonly runtimeFiles: "name each script in the run block instead of finding or piping them";
    readonly missing: "name only files that exist in the repository";
    readonly pythonModule: "run Python scripts by path instead of python -m";
    readonly shell: "use a standard shell or a plain script path for shell:";
    readonly submodule: "files in a submodule can't be read; copy them into the repository";
    readonly plainCommand: "write the command name plainly, without a backslash or empty quotes";
    readonly rootAction: "make the root action composite, or move it into a folder";
    readonly arguments: "pass the files a script runs by name in the run block that calls it";
};
export type CommentTriggerHint = (typeof COMMENT_TRIGGER_HINTS)[keyof typeof COMMENT_TRIGGER_HINTS];
