import { capSentence } from "./model-egress/classify.js";
import { type ModelRequestView } from "./model-record-key.js";
export declare const RECORDING_NOT_RUN_INCOMPLETE = "not run: the prompt changes could not be read fully";
export declare const RECORDING_NOT_RUN_UNREADABLE = "not run: the prompt changes could not be read";
export declare const RECORDING_NOT_RUN_ENDED = "not run: this task has ended, so its recordings are gone";
export declare const RECORDING_NOT_RUN_MISS = "not run: no recording for this request";
export declare const RECORDING_NOT_RUN_SCOPE = "not run: the recording scope could not be read";
export declare const RECORDING_NOT_RUN_STORE = "not run: the recording store could not be read";
export declare const RECORDING_NOT_RECORDED_NO_CALL = "not recorded: no call matched this changed prompt";
export declare const RECORDING_NOT_RECORDED_FAILED = "not recorded: the call did not return an answer";
export declare const RECORDING_NOT_RECORDED_UNSAVED = "not recorded: the recording could not be saved";
export declare const RECORDING_NOT_RECORDED_WITHHELD = "not recorded: the answer was withheld";
export declare const RECORDING_NOT_RECORDED_INCOMPLETE = "not recorded: the answer may be incomplete";
export declare const RECORDING_NOT_RECORDED_TOO_LARGE = "not recorded: the answer was too large to record";
export declare const recordingLimitSentence: (limit: number) => string;
/** `not run: test model budget reached ($2.00 per task)`, F1-a's sentence. */
export declare const recordingBudgetSentence: typeof capSentence;
/** The kinds of change whose answer is worth recording. */
export declare const RECORDABLE_KINDS: readonly ["prompt_text", "system_prompt", "prompt_file", "model_name"];
export type RecordableKind = (typeof RECORDABLE_KINDS)[number];
export interface PlannedItem {
    /** F4's item id (a hash). */
    readonly id: string;
    readonly kind: RecordableKind;
    /** `fingerprintAfter` for the three prompt kinds. */
    readonly fingerprint?: string;
    /** `after` of a `model_name` item. */
    readonly model?: string;
}
export type RecordingPlan = {
    readonly status: "ready";
    readonly items: readonly PlannedItem[]; /** F4 listed fewer items than changed: the rest are never matched. */
    readonly itemsOmitted: boolean;
} | {
    readonly status: "not_run";
    readonly reason: "incomplete" | "unreadable";
    readonly sentence: string;
};
/** The plan for a report. Never throws. */
export declare function planRecording(report: unknown): RecordingPlan;
/** The ids of the planned items a request matches, sorted. A `system_prompt` item matches system segments only; the other prompt kinds match any segment. */
export declare function matchChangedItems(plan: RecordingPlan, view: ModelRequestView): readonly string[];
export type RecordingMode = "record" | "replay_only";
export type RecordDecision = {
    readonly action: "record";
    readonly itemIds: readonly string[];
} | {
    readonly action: "replay";
    readonly itemIds: readonly string[];
} | {
    readonly action: "scripted";
    readonly itemIds: readonly string[];
} | {
    readonly action: "miss";
    readonly itemIds: readonly string[];
};
/** What the store already holds, as hashes only. */
export interface StoredRecordings {
    readonly keys: ReadonlySet<string>;
    readonly itemIds: ReadonlySet<string>;
}
/** The decision for one request: see the file comment. Pure. */
export declare function decideRecording(args: {
    readonly matched: readonly string[];
    readonly key: string;
    readonly stored: StoredRecordings;
    readonly mode: RecordingMode;
}): RecordDecision;
