import type { ModelEgressFamily } from "./model-egress/schemes.js";
import type { ModelEgress, ModelEgressEvent, ModelEgressScope } from "./ports/model-egress.js";
import { type RecordingMode, type RecordingPlan } from "./model-record-policy.js";
import { type RecordingScope, type RecordingStore, type RecordingStoreWord } from "./model-recording-store.js";
export interface RecordReplayOptions {
    /** F1-a's port. Every forwarded call goes through it. */
    readonly egress: ModelEgress;
    /** The opaque scope the adapter reads (company, source): the caller's capability, never built here. */
    readonly egressScope: ModelEgressScope;
    /** The company the adapter's scope names (the caller reads it from its own capability). It must equal the company of `scope()` on every call, or the call is "not run": a recording is never made, or served, across companies. */
    readonly egressCompanyOf: (scope: ModelEgressScope) => string | undefined;
    /** Task-level state from an earlier round, so a new engine keeps the stop after an overrun and the count of real calls. Read the current state from `taskState` and hand it to the next engine. */
    readonly taskState?: {
        readonly overrun?: boolean;
        readonly forwards?: number;
    };
    readonly store: RecordingStore;
    /** The company and task the recordings belong to. Read on EVERY call: a throw or an unusable answer is "not run", no call, nothing stored (fail closed). */
    readonly scope: () => RecordingScope | undefined;
    /** From `planRecording(report)`. */
    readonly plan: RecordingPlan;
    /** `record`: the first call per changed prompt is forwarded and stored. `replay_only`: nothing is ever forwarded. */
    readonly mode: RecordingMode;
    readonly clock: () => number;
    /** The task cap, for the budget sentence only (the adapter enforces it). */
    readonly capMicros?: number;
    readonly ttlMs?: number;
    /** The most real calls this task makes in `record` mode. Default 20. */
    readonly maxRecordings?: number;
    /** The catalog row's family, when the caller has it; otherwise inferred from the path. */
    readonly familyOf?: (row: string) => ModelEgressFamily | undefined;
}
export type RecordReplayNotRun = "no_recording" | "budget" | "limit" | "plan" | "scope" | "store" | "ended";
export type RecordReplayServe = {
    readonly kind: "stream";
    readonly via: "forwarded" | "replayed";
    readonly key: string;
    readonly itemIds: readonly string[];
    readonly events: AsyncIterable<ModelEgressEvent>;
    /** Only for a stream you will NOT read: gives back the one record slot a forwarded stream holds. Reading the stream to its end, or stopping it, gives it back by itself. */
    readonly abandon: () => void;
} | {
    readonly kind: "scripted";
} | {
    readonly kind: "not_run";
    readonly reason: RecordReplayNotRun;
    readonly sentence: string;
};
export declare const RECORDING_ITEM_OUTCOMES: readonly ["recorded", "replayed", "not_recorded", "not_run"];
export type RecordingItemOutcome = (typeof RECORDING_ITEM_OUTCOMES)[number];
export interface RecordingSummaryItem {
    readonly id: string;
    readonly outcome: RecordingItemOutcome;
    /** `recorded`, `replayed`, or the fixed "not recorded: ..." / "not run: ..." sentence. */
    readonly sentence: string;
    readonly recordedOn?: string;
    readonly replays: number;
    /** The record key hashes that answer this item. */
    readonly keys: readonly string[];
}
/** Counts and hashes only: no prompt, no answer, no header. */
export interface RecordingSummary {
    readonly schemaVersion: 1;
    readonly store: RecordingStoreWord;
    readonly items: readonly RecordingSummaryItem[];
    readonly recordedOn?: string;
    /** "Recorded on 13 Nov (this task)"; absent when nothing is recorded. */
    readonly label?: string;
    readonly counts: {
        readonly recorded: number;
        readonly replayed: number;
        readonly notRecorded: number;
        readonly notRun: number;
        readonly forwards: number;
        readonly replaysServed: number;
    };
    /** "Model answers for 2 changed prompts: Recorded on 13 Nov (this task), replayed 3 times". */
    readonly headline: string;
    readonly itemsOmitted: boolean;
}
export interface RecordReplay {
    serve(frame: unknown, options?: {
        readonly signal?: AbortSignal;
    }): Promise<RecordReplayServe>;
    summary(): Promise<RecordingSummary>;
    /** Task end: deletes every recording of this task. Returns how many. */
    endTask(): Promise<number>;
    /** A call settled above its reservation: no further real call this task. */
    readonly overrun: boolean;
    /** Real calls started this task (by this engine and the earlier rounds it was given). */
    readonly forwards: number;
    /** The task-level state to hand to the next round's engine as `taskState`. */
    readonly taskState: {
        readonly overrun: boolean;
        readonly forwards: number;
    };
}
/** The only response headers a recording keeps: how to read the body, and how long it may be cached. Every other header (request ids, rate limits, account headers, anything a provider can put a key in) is left out. */
export declare const RECORDED_HEADER_NAMES: readonly ["content-type", "cache-control"];
/** The headers a recording keeps, lower-cased, each once, from a head's headers or from an older entry. */
export declare function recordedHeaders(headers: ReadonlyArray<readonly [string, string]>): Array<[string, string]>;
/**
 * Whether a recorded answer is the WHOLE answer. A body that is not a stream must be one JSON document. A stream must show its family's own end: OpenAI-compatible `[DONE]` or a `finish_reason` (or a Responses
 * `response.completed`), Anthropic `message_stop`, Gemini and Vertex a candidate `finishReason`, Cohere `message-end`. Usage sent early proves nothing: a stream that closes cleanly before its end is not complete.
 */
export declare function answerIsComplete(family: string, isStream: boolean, bytes: Uint8Array): boolean;
export declare function createRecordReplay(options: RecordReplayOptions): RecordReplay;
