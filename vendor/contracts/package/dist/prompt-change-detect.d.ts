import { type PromptChangeReport } from "./prompt-change.js";
import { type PromptChangeInput } from "./prompt-change-diff.js";
import { type PromptChangeOptions, type PromptChangeStats } from "./prompt-change-internal.js";
export type { PromptChangeOptions, PromptChangeStats } from "./prompt-change-internal.js";
export type { PromptChangedFile, PromptChangeInput } from "./prompt-change-diff.js";
export interface PromptChangeResult {
    report: PromptChangeReport;
    stats?: PromptChangeStats;
}
export declare function detectPromptChanges(input: PromptChangeInput, options?: PromptChangeOptions): PromptChangeResult;
export declare function detectPromptChangesInDiff(diffText: string, options?: PromptChangeOptions): PromptChangeResult;
