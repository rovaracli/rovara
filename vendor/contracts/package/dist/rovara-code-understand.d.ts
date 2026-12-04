import { type IntentAssessment } from "./rovara-code.js";
/** The info string of the fenced block that holds an `IntentAssessment`. */
export declare const INTENT_BLOCK_INFO_STRING = "rovara-intent";
/** The artifact the worker saves the checked assessment as. */
export declare const UNDERSTAND_ARTIFACT_NAME = "intent.json";
/** The most bytes of an assessment read from the model or from the saved artifact. */
export declare const UNDERSTAND_ARTIFACT_MAX_BYTES = 32768;
export type IntentRead = {
    ok: true;
    assessment: IntentAssessment;
} | {
    ok: false;
    errors: string[];
};
/**
 * An `IntentAssessment` from a parsed value (the saved artifact's JSON, or the block's), or the problems found, in plain words. Checked twice: as given, and again after it
 * was cleaned (a redaction can only make a string shorter, but nothing here relies on that).
 */
export declare function checkIntentAssessment(value: unknown): IntentRead;
/** The saved artifact's text as an assessment: bounded, parsed, checked. */
export declare function readIntentArtifact(text: string): IntentRead;
/** The model's answer as an assessment: its last `rovara-intent` block, bounded, parsed, checked. The errors are for the model's one more try. */
export declare function readIntentBlock(answer: string): IntentRead;
