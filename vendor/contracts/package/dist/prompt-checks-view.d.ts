import { z } from "zod";
import { type TaskViewAction } from "./task-view-action.js";
import { PROMPT_CASE_OUTCOMES, PROMPT_NOT_COMPARED, type PromptCheck, type PromptChecksArtifact } from "./prompt-checks.js";
export interface PromptAnswerView {
    text: string;
    printed?: string | undefined;
    passed: boolean;
    reasons?: string[] | undefined;
}
export interface PromptSideView {
    runs: number;
    passes: number;
    answers?: PromptAnswerView[] | undefined;
}
export declare const PromptSideViewSchema: z.ZodType<PromptSideView, unknown>;
export interface PromptCaseView {
    id: string;
    number: number;
    role: "proves" | "guards";
    proves: string[];
    source: "drafted" | "project_eval" | "golden_file";
    result: string;
    outcome?: (typeof PROMPT_CASE_OUTCOMES)[number] | undefined;
    notCompared?: (typeof PROMPT_NOT_COMPARED)[number] | undefined;
    old?: PromptSideView | undefined;
    new?: PromptSideView | undefined;
    input?: string | undefined;
    rules?: string[] | undefined;
}
export declare const PromptCaseViewSchema: z.ZodType<PromptCaseView, unknown>;
export interface PromptChecksView {
    state: "done" | "not_run" | "unplanned";
    why?: string | undefined;
    actionIds: string[];
    /** Link-style moves beside `why`, for the ids that are a page and not a registry press: `add_ai_key` opens the project's AI screen (`href`). Absent: draw the ids as before. Never carries a registry press. */
    actions?: TaskViewAction[] | undefined;
    judgeLine?: string | undefined;
    sameFamily?: boolean | undefined;
    runsOn?: string | undefined;
    cases: PromptCaseView[];
    counts?: {
        inputs: number;
        changed: number;
        held: number;
        fixed: number;
        broke: number;
        failed: number;
        unsteady: number;
        notCompared: number;
    } | undefined;
    changed: string[];
    sample: string;
    goldenFile?: "committed" | "missing" | "different" | undefined;
    withAnswers: boolean;
    /** Review 1213: fixed lines on how the judge's spend was held (by calls when its price was not stated; its cap reached). */
    notes?: string[] | undefined;
}
export declare const PromptChecksViewSchema: z.ZodType<PromptChecksView, unknown>;
/** Where a person adds the project's AI key: the web app's own page (the stop links' pattern, `typed-stop-words.ts`: Code names the address, a surface opens it). */
export declare const promptKeyPath: (project: string) => string;
export declare const ADD_AI_KEY_LABEL = "Add an AI key";
/**
 * The view from the saved artifact and the approved plan's cases (for the input and the rules in words, only with `withAnswers`). A case's `result` is fixed words. Never throws; undefined when there is no artifact (the Proof tab draws nothing).
 */
export declare function promptChecksViewOf(artifact: PromptChecksArtifact | undefined, plan?: {
    promptChecks?: readonly PromptCheck[] | undefined;
}, options?: {
    withAnswers: boolean;
    project?: string | undefined;
}): PromptChecksView | undefined;
