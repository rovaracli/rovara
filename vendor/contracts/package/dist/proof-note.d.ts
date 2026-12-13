import { z } from "zod";
export declare const PROOF_NOTE_MAX = 160;
export declare const LIBRARY_NOTE_PREFIX = "libraries from the task's workspace, not verified: ";
export declare const NOT_CLEAN_NOTE_PREFIX = "not run on a clean copy of the code: ";
/** The room the package names get inside a library note: names beyond it are counted ("+2 more"), never listed. */
export declare const LIBRARY_NOTE_NAMES_MAX = 60;
/** One note: a short line with no control character. Optional on every record that carries it (an older worker or broker sends none). */
export declare const ProofNoteSchema: z.ZodString;
/** The note for a result that used private packages copied from the workspace. Names that are not plain package names are dropped (never echoed), the list is cut to `LIBRARY_NOTE_NAMES_MAX` characters and the rest counted. */
export declare function libraryNoteOf(names: readonly string[]): string;
/** The note for a result that did not run on a clean copy: the reason is one of Rovara's own fixed sentences, redacted and cut. */
export declare function notCleanNoteOf(reason: string): string;
/** Two notes of one result as one (a result can carry both kinds). Never longer than the limit; the first wins the room. */
export declare function joinProofNotes(first: string | undefined, second: string | undefined): string | undefined;
/**
 * The proof notes of a task's results as one inert line for a summary that names no single check (a chat or Linear message, the pull request's opening line), or undefined when no result that ran carries one. A summary that says "the checks
 * passed" must never read cleaner than the record: this line goes beside it.
 */
export declare function proofNotesSummaryOf(results: readonly {
    status?: string | undefined;
    proofNote?: string | undefined;
}[]): string | undefined;
