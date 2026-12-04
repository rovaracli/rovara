/** Pathspecs that select the listed paths (for `git diff`, `git ls-files`, `git rm --cached`). */
export declare const ROVARA_NEVER_COMMIT: readonly string[];
/** The same entries as exclusions, to put after `.` in `git add --all -- . <these>`. */
export declare const ROVARA_NEVER_COMMIT_EXCLUDE: readonly string[];
/**
 * The sentence a publication fails with when its commit holds one of the listed paths. The words are fixed; only the path varies, and it is cut at a length, with control and format characters shown as `?`,
 * because a path is the repository's own text.
 */
export declare function neverCommitRefusal(path: string): string;
