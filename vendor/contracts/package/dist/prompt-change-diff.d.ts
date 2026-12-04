/** Git/workspace unified diff reader. A hunk is NOT a whole file, including new/deleted-file hunks.
 * Separate hunks stay separate for lexical scanning: missing source must never invent adjacent arguments.
 * Quoted paths use Git's C/octal byte encoding. No broker dependency and no untrusted JSON parsing.
 */
import { type PromptChangeIncompleteReason, type PromptChangeReport } from "./prompt-change.js";
import { type PromptChangeOptions, type Work } from "./prompt-change-internal.js";
export interface PromptChangeHunk {
    before: string;
    after: string;
    beforeLine: number;
    afterLine: number;
}
export interface PromptChangedFile {
    path: string;
    oldPath?: string;
    status?: "added" | "removed" | "modified" | "renamed";
    before?: string;
    after?: string;
    binary?: boolean;
    wholeFile?: boolean;
    /** Parser-owned hunk boundaries and line offsets. detectPromptChanges ignores caller-supplied hunks; supply whole files instead. */
    hunks?: readonly PromptChangeHunk[];
}
export interface PromptChangeInput {
    files: readonly PromptChangedFile[];
}
export interface ParsedPromptChangeDiff extends PromptChangeInput {
    files: PromptChangedFile[];
    coverage: PromptChangeReport["coverage"];
    incompleteReasons: PromptChangeIncompleteReason[];
}
export declare function parsePromptDiffInternal(text: string, options: PromptChangeOptions, work: Work): ParsedPromptChangeDiff;
export declare function parseUnifiedDiff(text: string, options?: PromptChangeOptions): ParsedPromptChangeDiff;
