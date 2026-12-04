import { z } from "zod";
import { type Audience, type TrustClass } from "../record-trust.js";
/** A live only (no text kept), B process then drop (text reaches the distiller only), C raw text 30 days then distilled, D full history. */
export declare const RECORD_RETENTIONS: readonly ["A", "B", "C", "D"];
export declare const RecordRetentionSchema: z.ZodEnum<{
    B: "B";
    A: "A";
    C: "C";
    D: "D";
}>;
export type RecordRetention = z.infer<typeof RecordRetentionSchema>;
/** The most bytes of a row's text. */
export declare const RECORD_TEXT_MAX_BYTES = 8192;
/** The longest link (a permalink, `sourceRef.url`) kept. */
export declare const RECORD_URL_MAX = 2048;
/** The most links (permalinks) a stored row keeps; a sink keeps the first this many valid ones and drops the rest (`recordLinks`), it never refuses a draft for them. */
export declare const RECORD_LINKS_MAX = 20;
/** A row kind: the source's family and the event, dotted lower-case words (`chat.message`, `ticket.comment`, `codehost.review`). The hosted record narrows these to its own list. */
export declare const RecordKindSchema: z.ZodString;
/** The draft of one row, as a source hands it to the sink. */
export declare const RecordDraftSchema: z.ZodObject<{
    workspaceId: z.ZodString;
    project: z.ZodOptional<z.ZodString>;
    repo: z.ZodOptional<z.ZodString>;
    source: z.ZodString;
    sourceRef: z.ZodObject<{
        system: z.ZodString;
        id: z.ZodString;
        url: z.ZodOptional<z.ZodString>;
        parentId: z.ZodOptional<z.ZodString>;
        version: z.ZodString;
        versionAt: z.ZodOptional<z.ZodString>;
        nativeId: z.ZodOptional<z.ZodString>;
        order: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    kind: z.ZodString;
    occurredAt: z.ZodString;
    actor: z.ZodOptional<z.ZodObject<{
        sourceId: z.ZodString;
        developerId: z.ZodOptional<z.ZodString>;
        trust: z.ZodEnum<{
            rovara: "rovara";
            member: "member";
            system: "system";
            outsider: "outsider";
        }>;
    }, z.core.$strict>>;
    trust: z.ZodEnum<{
        rovara: "rovara";
        member: "member";
        system: "system";
        outsider: "outsider";
    }>;
    audience: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"project">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"restricted">;
        acl: z.ZodObject<{
            source: z.ZodString;
            scope: z.ZodString;
            principals: z.ZodOptional<z.ZodArray<z.ZodString>>;
            groups: z.ZodOptional<z.ZodArray<z.ZodString>>;
            capturedAt: z.ZodString;
            liveCheck: z.ZodEnum<{
                none: "none";
                on_read: "on_read";
            }>;
        }, z.core.$strict>;
    }, z.core.$strict>], "kind">;
    text: z.ZodOptional<z.ZodString>;
    structured: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>;
    links: z.ZodArray<z.ZodString>;
    retention: z.ZodEnum<{
        B: "B";
        A: "A";
        C: "C";
        D: "D";
    }>;
    origin: z.ZodOptional<z.ZodString>;
    scope: z.ZodOptional<z.ZodString>;
    pieceTrusts: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        rovara: "rovara";
        member: "member";
        system: "system";
        outsider: "outsider";
    }>>>;
    quotedTrusts: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        rovara: "rovara";
        member: "member";
        system: "system";
        outsider: "outsider";
    }>>>;
    hasAttachments: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
/** The draft as a TypeScript type (written out, so a hosted type with a closed `source` and `kind` list is assignable to it). */
export interface RecordDraft {
    workspaceId: string;
    project?: string;
    repo?: string;
    source: string;
    sourceRef: {
        system: string;
        id: string;
        url?: string;
        parentId?: string;
        version: string;
        versionAt?: string;
        nativeId?: string;
        order?: number;
    };
    kind: string;
    occurredAt: string;
    actor?: {
        sourceId: string;
        developerId?: string;
        trust: TrustClass;
    };
    trust: TrustClass;
    audience: Audience;
    text?: string;
    structured?: Record<string, string | number | boolean>;
    links: string[];
    retention: RecordRetention;
    origin?: string;
    scope?: string;
    pieceTrusts?: TrustClass[];
    quotedTrusts?: TrustClass[];
    hasAttachments?: boolean;
}
export type RecordIngestOutcome = {
    status: "stored" | "duplicate" | "queued";
} | {
    status: "refused";
    reason: string;
};
export type RecordTombstoneCause = "source_deleted" | "person_erased" | "project_archived" | "excluded";
/**
 * The host's write side. CONTRACT every sink keeps (and `record-source-conformance.ts` checks):
 *  - `put` is idempotent on (workspace, source, system, id, version): a repeat answers `duplicate` (or `queued` for a sink that queues every call);
 *  - a `put` of a NEW version of an item replaces the earlier versions' text: words a person edited away are not kept;
 *  - versions are ordered by `sourceRef.versionAt ?? occurredAt`, not by arrival: a `put` older than the stored version answers `duplicate` and changes nothing;
 *  - a draft whose `sourceRef.order` is set is a per-editor change row: it replaces nothing and is replaced by nothing;
 *  - a tombstone hides at once, and is STICKY: a later `put` for a tombstoned (workspace, system, id) is refused, so a delete that arrives before its put never
 *    brings the text back;
 *  - a scope tombstone for cause `source_deleted` or `excluded` CLOSES the place: what is in it is hidden, and every later `put` in it or in a place under it is refused
 *    (a deleted channel or repository never fills again from a late retry or a backfill). Causes `person_erased` and `project_archived` hide without closing;
 *  - a scope matches itself and every scope under it (`chat:T1` covers `chat:T1/C9`, not `chat:T10`). A draft's place is its restricted snapshot's scope, else `scope`
 *    (`recordDraftScope`);
 *  - the stored trust is never higher than the lowest of the draft's trust, its actor's and its pieces' (the sink lowers it; it never raises it);
 *  - under retention A or B no text is kept: the sink stores the row without its text, or does not store it (refused). B text reaches the distiller only
 *    through `distillTransient`;
 *  - links are trimmed to what `recordLinks` keeps, never a reason to refuse;
 *  - a draft that is not a `RecordDraftSchema` draft is refused.
 */
export interface RecordSink {
    put(draft: RecordDraft): Promise<RecordIngestOutcome>;
    /** Hides at once and deletes rows (and what was derived from them). `sourceIds` limits it to those items; `scope` takes everything in that scope. */
    tombstone(input: {
        workspaceId: string;
        system: string;
        sourceIds?: readonly string[];
        scope?: string;
        cause: RecordTombstoneCause;
    }): Promise<{
        hidden: number;
    }>;
    /** Join and leave events for a private place: only the principals change. */
    changePrincipals(input: {
        workspaceId: string;
        scope: string;
        add?: readonly string[];
        remove?: readonly string[];
        at: string;
    }): Promise<void>;
    /** A place that became private or public: every row of the scope takes the new audience. */
    replaceScopeAudience(input: {
        workspaceId: string;
        scope: string;
        audience: Audience;
        at: string;
    }): Promise<void>;
    /**
     * Retention B (process then drop): the text is handed to the host's distiller in memory, after the same checks a stored row passes (a deleted item, a closed place),
     * and no row with text is stored. Optional: a sink without it accepts no B text (a source then records the draft without its text, or nothing).
     */
    distillTransient?(draft: RecordDraft & {
        text: string;
    }): Promise<{
        accepted: boolean;
    }>;
    /** Seeds the place's access record from its full, freshly read member list (nothing when already seeded). Optional. */
    ensureAccessSeed?(input: {
        workspaceId: string;
        scope: string;
        read: () => Promise<Audience | undefined>;
    }): Promise<void>;
}
export interface TeamRecordSourceCapabilities {
    /** How the source hears of changes: a delivery the host's route verified (`push`), a read from a cursor (`poll`), or both. */
    readonly delivery: readonly ("push" | "poll")[];
    /** `exists` can say whether items are still at the source. */
    readonly existence: boolean;
    /** Where its permission snapshots come from: each item's own list (`item`), the place's member list (`place`), or none (rows take the source's configured default). */
    readonly acl: "item" | "place" | "none";
    /** The retentions this source can honour (a source that cannot drop text after processing does not list B). */
    readonly retentions: readonly RecordRetention[];
}
/** What one delivery or poll did, counted (never the text). A write the sink could not take is `failed`, never counted as written: the host redelivers or polls again. */
export interface RecordWriteCounts {
    written: number;
    duplicates: number;
    refused: number;
    failed: number;
}
export interface RecordReceiveOutcome extends RecordWriteCounts {
    /** `recorded`: the sink was called. `ignored`: nothing to record (an event this source does not record, a source switched off). */
    status: "recorded" | "ignored";
    /** A fixed word for why it was ignored. */
    reason?: string;
}
export interface RecordPollRequest {
    workspaceId: string;
    /** The place to read (the source's own scope of a configured source). */
    scope: string;
    /** Where the last poll stopped. Absent: from the start of what the source keeps (or its own backfill limit). */
    cursor?: string;
    /** The most items to read this time. */
    limit: number;
    /** An absolute time (Date.now milliseconds) the poll stops by, keeping its cursor at the last item it recorded. */
    deadline: number;
}
export interface RecordPollOutcome extends RecordWriteCounts {
    /** Where the next poll starts. Absent: no change (poll again from the same cursor). */
    cursor?: string;
    /** True when the poll reached the end of what there is now. */
    done: boolean;
}
/** `forbidden`: the source refused the credential or the item; it is never read as `missing` (many sources hide what a credential may not see). */
export type RecordExistence = "exists" | "missing" | "forbidden" | "unknown";
export type TeamRecordSourceErrorCode = "refused" | "unavailable";
export declare class TeamRecordSourceError extends Error {
    readonly code: TeamRecordSourceErrorCode;
    constructor(code: TeamRecordSourceErrorCode, message: string);
    get retryable(): boolean;
}
export interface TeamRecordSource {
    /** The id its rows and permission snapshots carry (`chat`, `codehost:<name>`): a `RecordSourceIdSchema` id. */
    readonly source: string;
    readonly capabilities: TeamRecordSourceCapabilities;
    /** One delivery the host's route already verified. Throws `TeamRecordSourceError` (`unavailable` when the sink or a lookup could not be reached: the host redelivers). */
    receive?(payload: unknown, sink: RecordSink): Promise<RecordReceiveOutcome>;
    /** Reads changes from `cursor`, writing each to the sink. Throws `TeamRecordSourceError`. */
    poll?(request: RecordPollRequest, sink: RecordSink): Promise<RecordPollOutcome>;
    /** Whether these items are still at the source, by their native ids. A missing answer for an id reads as `unknown`. */
    exists?(request: {
        workspaceId: string;
        system: string;
        nativeIds: readonly string[];
        deadline?: number;
    }): Promise<ReadonlyMap<string, RecordExistence>>;
    close?(): Promise<void> | void;
}
/** The dedupe key of a write: the source item and its version. */
export declare function recordIdempotencyKey(draft: Pick<RecordDraft, "workspaceId" | "source" | "sourceRef">): string;
/** Whether a scope is `parent` or lies under it (`chat:T1` covers `chat:T1/C9`, not `chat:T10`). */
export declare function recordScopeCovers(parent: string, scope: string): boolean;
/** A draft's place: its restricted snapshot's scope, else its `scope` (the hosted record's rule). */
export declare function recordDraftScope(draft: Pick<RecordDraft, "audience" | "scope">): string | undefined;
/** The links a stored row keeps: http(s) links of at most `RECORD_URL_MAX` characters with no credentials, the first `RECORD_LINKS_MAX` of them. */
export declare function recordLinks(links: readonly string[]): string[];
/**
 * The trust a stored row gets (the hosted record's rule): the lowest of the draft's own, its actor's, its pieces' and its quoted authors' (`quotedTrusts`), and at most
 * `system` for text from an outside source with no actor (nobody vouches for it). Rovara's own rows (`source: "rovara"`) are not capped.
 */
export declare function recordStoredTrust(draft: Pick<RecordDraft, "trust" | "actor" | "pieceTrusts" | "quotedTrusts" | "source" | "text">): TrustClass;
/** Why a SINK must refuse a draft, in a fixed sentence, or `undefined`: it is not a `RecordDraftSchema` draft, or its text is over the byte limit. Everything else a sink repairs (trust, text under A or B, links). */
export declare function recordDraftRefusal(draft: unknown): string | undefined;
/**
 * What a SOURCE must not write, in a fixed sentence, or `undefined` (the source conformance suite checks every draft with it): anything a sink refuses, text under
 * retention A, a restricted snapshot naming another source, or a row trust above its actor's or a piece's. (Text under B is allowed: it goes to `distillTransient`.)
 */
export declare function recordSourceDraftProblem(draft: unknown): string | undefined;
