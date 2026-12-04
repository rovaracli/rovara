import { z } from "zod";
export declare const MODEL_RECORDING_SCHEMA_VERSION = 1;
/** The store word of the phase A task cache. `EVIDENCE_RECORDING_STORES` (evidence.ts, A2) has no word for it yet: A2/A3 add `task_cache` there (a coordinator decision), or take this constant. */
export declare const RECORDING_STORE_TASK_CACHE = "task_cache";
/** Every store word a recording can name: the four evidence words (O35) and the phase A cache. */
export declare const RECORDING_STORE_WORDS: readonly ["task_cache", "local_file", "customer_bucket", "rovara", "repo"];
export type RecordingStoreWord = (typeof RECORDING_STORE_WORDS)[number];
/** How long a recording may live: the default is a day; no store accepts more than a week. */
export declare const RECORDING_TTL_MS_DEFAULT: number;
export declare const RECORDING_TTL_MS_MAX: number;
/** The most decoded answer bytes one recording holds, and the most recordings one task holds. */
export declare const RECORDING_ANSWER_BYTES_MAX: number;
export declare const RECORDING_TASK_ENTRIES_MAX = 100;
/** The per-task recording count a record-replay engine allows by default (defence in depth beside the cost cap). */
export declare const RECORDING_TASK_RECORDINGS_DEFAULT = 20;
export declare const RECORDING_ID_PATTERN: RegExp;
export interface RecordingScope {
    readonly companyId: string;
    readonly taskId: string;
}
/** The scope as a plain pair of safe ids, or undefined. Never throws (a scope whose getter throws is "no scope"). */
export declare function checkRecordingScope(value: unknown): RecordingScope | undefined;
/** What an answer was, as the ledger read it. Whole numbers only. */
export interface RecordedSettle {
    readonly status: number;
    readonly class: "ok";
    readonly inputTokens?: number;
    readonly outputTokens?: number;
    readonly costMicros: number;
    readonly estimated: boolean;
}
export interface RecordedAnswer {
    readonly status: number;
    /** The head's headers, as the adapter's allow list already sanitised them. */
    readonly headers: ReadonlyArray<readonly [string, string]>;
    /** The chunks as they came, so a replay keeps the recorded chunking. */
    readonly chunks: readonly Uint8Array[];
    readonly settle: RecordedSettle;
}
export interface RecordingEntry {
    readonly key: string;
    readonly family: string;
    readonly row: string;
    /** The F4 item ids this recording answers (hashes). */
    readonly itemIds: readonly string[];
    /** `YYYY-MM-DD`, UTC. */
    readonly recordedOn: string;
    readonly recordedAtMs: number;
    readonly expiresAtMs: number;
    readonly replayCount: number;
    readonly answer: RecordedAnswer;
}
/** What `list` says of an entry: hashes, dates and counts. Never an answer. */
export interface RecordingIndexRow {
    readonly key: string;
    readonly itemIds: readonly string[];
    readonly recordedOn: string;
    readonly expiresAtMs: number;
    readonly replayCount: number;
    readonly bytes: number;
}
/**
 * The seam. Every method is scoped: an implementation keys EVERYTHING by `scope.companyId` as well as the task. `get` and `list` never return an expired entry. `put` refuses (rejects) an entry with no usable expiry
 * and one that would pass the size or count limits; it never overwrites another company's entry. Errors carry no answer text.
 */
export interface RecordingStore {
    readonly word: RecordingStoreWord;
    get(scope: RecordingScope, key: string): Promise<RecordingEntry | undefined>;
    put(scope: RecordingScope, entry: RecordingEntry): Promise<void>;
    list(scope: RecordingScope): Promise<readonly RecordingIndexRow[]>;
    /** Adds one to the entry's replay count and returns it (0 when there is no such entry). */
    markReplayed(scope: RecordingScope, key: string): Promise<number>;
    /** Task end: removes every recording of this company's task. Returns how many. */
    deleteTask(scope: RecordingScope): Promise<number>;
    /** "Delete all recordings": removes every recording of the company, all tasks. Returns how many. */
    eraseCompany(companyId: string): Promise<number>;
    /** Removes what is expired and what a crash left behind. Returns how many. */
    sweep(): Promise<number>;
}
/** The entry as a file holds it: chunks are base64 text. Strict: an unknown key is refused. */
export declare const RecordingEntryFileSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    companyId: z.ZodString;
    taskId: z.ZodString;
    key: z.ZodString;
    family: z.ZodString;
    row: z.ZodString;
    itemIds: z.ZodArray<z.ZodString>;
    recordedOn: z.ZodString;
    recordedAtMs: z.ZodNumber;
    expiresAtMs: z.ZodNumber;
    replayCount: z.ZodNumber;
    answer: z.ZodObject<{
        status: z.ZodNumber;
        headers: z.ZodArray<z.ZodTuple<[z.ZodString, z.ZodString], null>>;
        chunks: z.ZodArray<z.ZodString>;
        settle: z.ZodObject<{
            status: z.ZodNumber;
            class: z.ZodLiteral<"ok">;
            inputTokens: z.ZodOptional<z.ZodNumber>;
            outputTokens: z.ZodOptional<z.ZodNumber>;
            costMicros: z.ZodNumber;
            estimated: z.ZodBoolean;
        }, z.core.$strict>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type RecordingEntryFile = z.infer<typeof RecordingEntryFileSchema>;
export declare const entryAnswerBytes: (answer: RecordedAnswer) => number;
/** Why an entry may not be stored, or undefined when it may. `now` is the store's clock. */
export declare function checkRecordingEntry(entry: RecordingEntry, now: number): "no_expiry" | "expiry_too_far" | "too_large" | "bad_key" | "bad_answer" | undefined;
export declare function entryToFile(scope: RecordingScope, entry: RecordingEntry): RecordingEntryFile;
/** The entry a file holds, with the scope it was written for; undefined for anything that is not exactly an entry. Never throws. */
export declare function entryFromFileText(text: string): {
    readonly scope: RecordingScope;
    readonly entry: RecordingEntry;
} | undefined;
export declare const indexRowOf: (entry: RecordingEntry) => RecordingIndexRow;
/** The in-memory store: the reference for the seam's rules (expiry, scoping, limits, erase). Holds copies, never the caller's arrays. */
export declare function createMemoryRecordingStore(options: {
    readonly now: () => number;
    readonly word?: RecordingStoreWord;
}): RecordingStore;
/** `YYYY-MM-DD` of a millisecond time, UTC. A pure function of its input. */
export declare function isoDateOf(ms: number): string;
/** `13 Nov` from `2026-11-13`; undefined for anything else. */
export declare function shortDayOf(day: string): string | undefined;
/** "Recorded on 13 Nov (this task)" for the phase A cache; "Recorded on 13 Nov" for a project recording. Never "Real". An unreadable date gives "Recorded" alone, never an invented day. */
export declare function recordedLabel(recordedOn: string, scope?: "task" | "project"): string;
export declare const RECORDING_UNAVAILABLE_SENTENCE = "Connect a bucket, or ask your admin";
export declare const RECORDING_UNAVAILABLE_ACTION = "send to admin";
export declare const RECORDING_ROVARA_STORAGE_WARNING = "Recordings are kept in Rovara storage: masked data only, encrypted per company, kept for the retention your admin sets, with a logged read for every access and a one-click delete of all recordings.";
export declare const RECORDING_REPO_WARNING = "Recordings in your repository stay in git history forever, so they cannot be deleted later.";
export interface RecordingSettings {
    /** A laptop (Code): a local file, never uploaded. */
    readonly laptop?: boolean;
    /** The company has a connected cloud account, so a bucket can be read through its role. */
    readonly cloudAccountConnected?: boolean;
    /** An admin turned on Rovara storage (explicit warning, never a default). */
    readonly adminAllowsRovaraStorage?: boolean;
    /** An admin turned on recording into the customer's repo (explicit warning, never a default). */
    readonly adminAllowsRepoStorage?: boolean;
}
export type RecordingPlacementChoice = {
    readonly store: "local_file" | "customer_bucket";
    readonly isDefault: true;
} | {
    readonly store: "rovara" | "repo";
    readonly isDefault: false;
    readonly adminOptIn: true;
    readonly warning: string;
} | {
    readonly store: "unavailable";
    readonly isDefault: false;
    readonly sentence: typeof RECORDING_UNAVAILABLE_SENTENCE;
    readonly action: typeof RECORDING_UNAVAILABLE_ACTION;
};
export interface RecordingPlacement {
    /** Where PROJECT recordings go (phase B; not built here). */
    readonly primary: RecordingPlacementChoice;
    /** The admin opt-ins that are on, besides the primary. */
    readonly alternatives: readonly RecordingPlacementChoice[];
    /** The phase A task cache is allowed whatever the placement is (D6): it is never kept past the task. */
    readonly phaseA: typeof RECORDING_STORE_TASK_CACHE;
}
/** The O35 table as a pure function. Laptop: a local file. Else the customer's bucket when a cloud account is connected (the default). Rovara storage and the repo only as admin opt-ins with their warnings. Else unavailable. */
export declare function recordingPlacement(settings: RecordingSettings): RecordingPlacement;
/** The v2 evidence dependency fields of a recorded answer (evidence.ts `dependency`: `trust`, `recordedOn`, `recording`). A recording is never `real` and never a proof basis; the type has no other trust word. */
export interface RecordedDependencyFields {
    readonly trust: "recorded";
    readonly recordedOn: string;
    readonly recording: {
        readonly store: RecordingStoreWord;
        readonly recordedOn: string;
    };
    /** The words to show: "Recorded on 13 Nov (this task)". */
    readonly labelText: string;
}
/**
 * The dependency fields for a summary, for A2b's writer; `undefined` when the summary has no usable `recordedOn` day (`YYYY-MM-DD`). A recording states when it was recorded or it is not described as one: no day is ever
 * invented, neither today's nor a placeholder.
 */
export declare function recordedDependencyFor(summary: {
    readonly recordedOn?: string;
    readonly store?: RecordingStoreWord;
}): RecordedDependencyFields | undefined;
