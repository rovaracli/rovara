/**
 * The files a requirement names when it is about the text of a file (a comment, a docstring, a constant, a documentation line) and not about behaviour. Reading the file IS the proof of such a requirement, whatever kind
 * of file it is (G1206, owner 2026-12-06: "A comment 'x' is at the top of app/calc.py"). Empty when the requirement does not say comment, docstring, constant or documentation line, or names no file: a requirement about
 * behaviour ("users can add a comment") still needs a run.
 */
export declare function textRequirementFiles(text: string, ancestors?: readonly string[]): string[];
/**
 * Whether a requirement is about the TEXT of a document or file and not about what code does or what a person can do: the only kind of requirement that reading a file's contents may prove ("Proven: file contents read", the weakest
 * way a requirement is proven). The words outside quoted text decide, with the same behaviour words `textRequirementFiles` uses: "users can sign in" and "the page loads in two seconds" are behaviour and are not proven by reading a file.
 */
export declare function requirementIsAboutFileText(text: string): boolean;
/**
 * The files a requirement names when it is about the text of a file that is not code: a document or a config file "ends with the line ...", "contains ...", "does not contain ...", a line "appended to the end of README.md". The
 * built-in file check (`file-ends-with`, `file-contains`, `file-not-contains`) is the proof of such a requirement, so the plan check sends back a plan that proves one with a script (owner, 2026-12-08). Empty for a requirement about
 * behaviour (a user, a return value, a "when"), for one that names no file, and for one that names only code files (what code does is proved by running it; a comment or a constant has `textRequirementFiles`).
 */
export declare function fileTextRequirementFiles(text: string): string[];
/** Whether two paths name the same file (one may be written with more leading folders than the other). */
export declare const samePathEnd: (left: string, right: string) => boolean;
/**
 * The code files a check reads, as paths it names: the built-in file check's file, the files after the pattern of a `grep`, `sed` or `awk`, the files `cat`, `head` and `tail` are given, and the words of a shell script that
 * name a code file. A pattern or a program is never a file: `grep -q app.js README.md` reads README.md. `builtin` is the built-in file check's file when the command is one.
 */
export declare function codeFilesReadBy(command: {
    executable: string;
    args: readonly string[];
}, builtinPath?: string): string[];
/** Whether a one-line script (`node -e`, `python3 -c`) only reads a file's text: it names a read and does not run the project's code. */
export declare function inlineScriptReadsFile(command: {
    executable: string;
    args: readonly string[];
}): boolean;
/** One claim a check is listed under. */
export interface ProvedClaim {
    id: string;
    text: string; /** The texts of the claims above this one in the plan, nearest first. */
    ancestors?: readonly string[];
}
/**
 * The claims a check that only reads code files may NOT prove: those that are not about a comment, a docstring or a constant in a file it reads. Empty when the check reads no code file, when it is not a reader, or when it
 * proves only text (and Not changing entries `ncN`, which are lines that stay). Pure: the caller says whether the command only reads (`reads`) and which claims it is listed under.
 */
export declare function claimsProvedByReadingCode(input: {
    reads: boolean;
    codeFiles: readonly string[];
    claims: readonly ProvedClaim[];
}): ProvedClaim[];
