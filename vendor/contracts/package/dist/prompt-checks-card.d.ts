import { type PromptCheck } from "./prompt-checks.js";
import type { InputField } from "./task-actions.js";
export declare const PROMPT_CHECK_ACTION_IDS: readonly ["prompt_check.edit", "prompt_check.delete", "prompt_check.add"];
export type PromptCheckActionId = (typeof PROMPT_CHECK_ACTION_IDS)[number];
/** The group as the plan card's `alsoApproving` holds it. */
export interface PromptChecksGroup {
    kind: "prompt_checks";
    title: string;
    lines: string[];
    after?: string | undefined;
}
/** What the plan card says of where the calls run and who pays (fixed words; the source name is the project's own AI source's label, never a key). */
export interface PromptChecksCardFacts {
    runsOn?: string | undefined;
    capUsd?: number | undefined;
    estimateUsd?: number | undefined;
    judge?: string | undefined;
}
/**
 * The `prompt_checks` group of a plan: one line per case ("Proves R1: <input>. Passes when: <rules>. (drafted by Rovara)" or "Guards: ..."), and the one sentence the person approves with the plan. Absent when the plan has no case. Lines are cut
 * to the card's own line bound; an input is a customer-typed sentence of the PLAN (approved text), never model output.
 */
export declare function promptChecksGroupOf(plan: {
    promptChecks?: readonly PromptCheck[] | undefined;
}, facts?: PromptChecksCardFacts): PromptChecksGroup | undefined;
/** The `InputField` list of each action: the registry draws them, validates the press against the same list and calls `applyPromptCheckAction`. `claims` are the plan's requirement ids and texts. */
export declare function promptCheckActionFields(action: PromptCheckActionId, plan: {
    promptChecks?: readonly PromptCheck[] | undefined;
}, claims?: ReadonlyArray<{
    id: string;
    text: string;
}>): InputField[];
export type PromptCheckActionResult = {
    ok: true;
    checks: PromptCheck[] | undefined;
} | {
    ok: false;
    why: string;
};
/**
 * The plan's cases after a press, or the fixed sentence that says why not. An edited case that came from the project is the person's own now (`drafted`, no source file). Only the plan's own schema decides what a case may hold, so a press
 * can never put a case the planner could not have written. Deleting the last case leaves the plan with none (`undefined`).
 */
export declare function applyPromptCheckAction(action: PromptCheckActionId, plan: {
    promptChecks?: readonly PromptCheck[] | undefined;
}, values: Readonly<Record<string, string | undefined>>, claimIds?: readonly string[]): PromptCheckActionResult;
