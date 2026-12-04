/** One notice is at most this many bytes of JSON. A notice is a hint, not a document. */
export declare const REALTIME_NOTICE_MAX_BYTES = 1024;
/** The most entries one `publish` takes. A caller with more sends several batches. */
export declare const REALTIME_BATCH_MAX = 200;
/** What a page hears: a type and a few ids and numbers. */
export interface RealtimeNotice {
    readonly type: string;
    readonly [field: string]: string | number | boolean;
}
/** Who hears one notice: everyone watching a session, everyone watching a project, or one person (their home and their own pages). */
export type RealtimeAudience = {
    readonly kind: "session";
    readonly sessionId: string;
} | {
    readonly kind: "project";
    readonly project: string;
} | {
    readonly kind: "person";
    readonly personId: string;
};
export interface RealtimeEntry {
    readonly audience: RealtimeAudience;
    readonly notice: RealtimeNotice;
}
export interface RealtimeBatch {
    /** Every entry is for this company: an adapter never sends one company's notice where another company listens. */
    readonly companyId: string;
    readonly entries: readonly RealtimeEntry[];
    /** An absolute time (Date.now milliseconds). `publish` returns by then, giving up on what is still in flight. Absent: the adapter's own limit. */
    readonly deadline?: number;
}
export interface RealtimePublishResult {
    /** Entries handed to the transport (sent is not heard: nobody may be listening). */
    readonly sent: number;
    /** Entries refused (not a notice, not an audience) or not sent (the transport failed, the deadline passed). */
    readonly failed: number;
}
export interface RealtimeCapabilities {
    /** Whether anything outside this process can listen. False for an in-process adapter (only the install's own pages hear). */
    readonly remoteListeners: boolean;
    /** The most entries the adapter sends in one request to its transport (it splits a batch itself; for information). */
    readonly entriesPerRequest: number;
}
export interface RealtimePublisher {
    readonly capabilities: RealtimeCapabilities;
    /** Never throws. */
    publish(batch: RealtimeBatch): Promise<RealtimePublishResult>;
    close?(): Promise<void> | void;
}
/** Whether a value is a notice this port carries: a dotted type, at most 16 fields, each an id-shaped string, a finite number or a boolean, within the byte limit. */
export declare function isRealtimeNotice(value: unknown): value is RealtimeNotice;
/** Whether a value is an audience this port carries. */
export declare function isRealtimeAudience(value: unknown): value is RealtimeAudience;
/** A stable name for an audience within its company (a map key; an adapter's own channel name is its business). */
export declare function realtimeAudienceKey(audience: RealtimeAudience): string;
