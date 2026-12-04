/** Iterative lexical scanner, not an AST evaluator. Rules and precision signals are in prompt-change-rules.ts.
 * Strings include Python prefixes/triples and JS templates; interpolation holes are balanced but never evaluated.
 * Nonliteral SDK prompt expressions yield nonliteral_prompt. Malformed strings, containers, YAML aliases/merges and depth >64 fail closed
 * as unreadable_diff (the fixed v1 vocabulary also covers unreadable source). Config block scalars use indentation.
 */
import type { ModelFamily } from "./model-catalog.js";
import { type ModelSettingKey, type PromptChangeItem, type PromptChangeKind } from "./prompt-change.js";
import { type Work } from "./prompt-change-internal.js";
export interface ScannedValue {
    kind: PromptChangeKind;
    basis: PromptChangeItem["basis"];
    anchor: string;
    fingerprint: string;
    line: number;
    family: ModelFamily | null;
    settingKey?: ModelSettingKey;
    echo?: number | string;
}
export declare function scanPromptSource(info: {
    mode: "code" | "config" | "other";
    ai: boolean;
}, text: string, work: Work): ScannedValue[];
