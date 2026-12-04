import { type PromptChangeIncompleteReason } from "./prompt-change.js";
export interface PromptChangeStats {
    steps: number;
    bytes: number;
    scannedFiles: number;
    skippedFiles: number;
}
export interface PromptChangeOptions {
    maxFiles?: number;
    maxFileBytes?: number;
    maxTotalBytes?: number;
    stats?: boolean;
}
export interface Work {
    stats: PromptChangeStats;
    reasons: Set<PromptChangeIncompleteReason>;
}
export declare const newWork: () => Work;
export declare function limit(value: number | undefined, maximum: number): number;
export declare function limits(options: PromptChangeOptions): {
    files: number;
    fileBytes: number;
    totalBytes: number;
};
export declare function hash(text: string, work: Work): string;
export declare function byteLength(text: string, work: Work): number;
/** Collapse all whitespace (including line wraps), discard Unicode format/bidi characters. Linear, no backtracking. */
export declare function normalizePromptText(text: string, work: Work): string;
export declare function fingerprint(text: string, work: Work): string;
