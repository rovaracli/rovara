import { type PublicEvidenceAi } from "./evidence-ai.js";
export declare const PROMPT_WITHOUT_EVAL_WORDS = "Prompt changed. No eval found, so AI quality wasn't measured. Compare the old and new answers below.";
export declare function renderPublicAi(input: PublicEvidenceAi | undefined): {
    firstLine?: string;
    lines: string[];
};
/** Detail rendering has a total character budget; shrink details, never the verdict or counts. */
export declare function renderAiEvidence(input: unknown, questionLimit?: number, budget?: number): {
    firstLine?: string;
    lines: string[];
};
