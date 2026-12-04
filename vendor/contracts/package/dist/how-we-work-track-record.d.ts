import { z } from "zod";
import type { EarlyRiskSignal } from "./early-risk-signal.js";
export { EarlyRiskSignalSchema, EarlyRiskSignalReadSchema, type EarlyRiskSignal } from "./early-risk-signal.js";
/** The claims a stage card shows. The PR risk claim is no part of it: it is private to the task's owner (`EarlyRiskSignalSchema`). */
export declare const HOW_WE_WORK_TRACK_CLAIMS: readonly ["plan_ready", "review_pass:CRITIC", "review_pass:SECURITY", "proves_change"];
export type HowWeWorkTrackClaim = (typeof HOW_WE_WORK_TRACK_CLAIMS)[number];
/** What one stage card says of one claim: counts only (no task names, no people). `held` and `notHeld` are the rate; the rest are the limits that go beside it. */
export declare const HowWeWorkTrackRecordSchema: z.ZodObject<{
    claim: z.ZodEnum<{
        proves_change: "proves_change";
        plan_ready: "plan_ready";
        "review_pass:CRITIC": "review_pass:CRITIC";
        "review_pass:SECURITY": "review_pass:SECURITY";
    }>;
    held: z.ZodNumber;
    notHeld: z.ZodNumber;
    closedUnmerged: z.ZodNumber;
    noOutcome: z.ZodNumber;
    unreviewedMerges: z.ZodNumber;
    windowDays: z.ZodNumber;
    capped: z.ZodBoolean;
    enough: z.ZodBoolean;
}, z.core.$strip>;
export type HowWeWorkTrackRecord = z.infer<typeof HowWeWorkTrackRecordSchema>;
/**
 * The records of a stage: one per claim (the review stage carries two, one for code review and one for security review). Each is read on its own: one that this version cannot read (a claim it does
 * not know, a field of the wrong kind) is dropped, and the rest of the view loads. A value that is not a list reads as no records.
 */
export declare const HowWeWorkTrackRecordsSchema: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
    claim: "proves_change" | "plan_ready" | "review_pass:CRITIC" | "review_pass:SECURITY";
    held: number;
    notHeld: number;
    closedUnmerged: number;
    noOutcome: number;
    unreviewedMerges: number;
    windowDays: number;
    capped: boolean;
    enough: boolean;
}[], unknown>>;
/** The claims a stage of this kind is scored on, and the stage the samples are kept under (the stage kinds a card shows). */
export declare const HOW_WE_WORK_STAGE_CLAIMS: {
    readonly plan_critic: {
        readonly stage: "plan_critic";
        readonly claims: readonly ["plan_ready"];
    };
    readonly review: {
        readonly stage: "review";
        readonly claims: readonly ["review_pass:CRITIC", "review_pass:SECURITY"];
    };
    readonly check: {
        readonly stage: "check";
        readonly claims: readonly ["proves_change"];
    };
};
export declare const hasTrackRecord: (kind: string) => kind is keyof typeof HOW_WE_WORK_STAGE_CLAIMS;
/** What every line about a review says it cannot see yet. */
export declare const REVERTS_NOT_TRACKED = "Reverts after merge aren't tracked yet";
export interface TrackRecordLines {
    /** What the record is about: "Plan check", "Code review", "Security review" or "Tests". */
    title: string;
    /** Line 1: the rate, or "Not enough history yet (N so far)". */
    rate: string;
    /** Line 2: the limits (counts that are not 0, and what Rovara can't see). Absent when there is nothing to say. */
    limits?: string;
}
/** The two lines of a record, in plain words. A claim this build does not know (a newer server's) is dropped on reading, so every record that gets here has words. */
export declare function trackRecordLines(record: HowWeWorkTrackRecord): TrackRecordLines;
/** Whether a record read from a server is one this build can word (a newer server's claim reads as "unknown" and is left out). */
export declare const isWordedRecord: (record: {
    claim: string;
}) => record is HowWeWorkTrackRecord;
/**
 * The stage a less-safe change is about, so its record can be shown beside it. Only a change about who reviews or checks at a stage, or about removing or weakening it, has one: it says "the plan check" or
 * "the review step" (a model, a vendor, fewer reviewers, findings no longer sent back, the instructions, taking the step out). A change about a tool, a time or spending limit, a connector or data sent
 * to an AI company has none, even when it quotes the step's name. The stage is found by its kind (never by its name alone): a step of the project's own that has the same name is not it.
 */
export declare function stageOfLessSafeReason(reason: string, stages: ReadonlyArray<{
    id: string;
    name: string;
    kind: string;
}>): string | undefined;
/** The same, as the step itself (its id and its kind): a step that reuses a stage's id with another kind is not that stage. */
export declare function stepOfLessSafeReason<T extends {
    id: string;
    name: string;
    kind: string;
}>(reason: string, stages: ReadonlyArray<T>): T | undefined;
/** The words of the early signal. The sample count is always there; below ten samples it says "Early signal, few samples". The limits are the card's: what was closed unmerged, merged unreviewed, and what is not tracked. */
export declare function earlyRiskSignalText(signal: EarlyRiskSignal): string;
