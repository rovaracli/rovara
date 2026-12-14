import { z } from "zod";
import type { ProofSummary } from "./proof-record.js";
import type { TaskViewAction } from "./task-view-action.js";
/** How much of the pull request's requirements is proven: all of it, some of it, none of it, some could not be checked (or a check gave no result), or something failed. `checking`: a test review is still being asked, so the proof is not final and Merge is refused (owner 2026-12-13). */
export declare const MERGE_PROOF_STATES: readonly ["proven", "partly", "none", "could_not_check", "failed", "checking"];
export type MergeProofState = (typeof MERGE_PROOF_STATES)[number];
/** What the table decides for one pull request that waits to be merged. Sent on the task view and on every list row, so each surface draws it and none works it out. */
export type MergeAsk = {
    state: MergeProofState;
    /** The bold ask of a list row ("Merge the pull request", "Review before merging", "A requirement failed"). */
    ask: string;
    /** Whether a list, a chat button or a ticket may merge in one press: only a fully proven one. Everything else opens the task. */
    oneTap: boolean;
    /** The words of the button that opens the task from a list, a chat or a ticket. */
    openLabel: string;
};
export type MergeAskRow = {
    ask: string;
    /** The Merge button on the task page is the primary (blue) one only when the work is fully proven. */
    primary: boolean;
    oneTap: boolean;
    /** The label of the Merge button on the task page ("Merge", and "Merge anyway" where a requirement failed). */
    mergeLabel: string;
    openLabel: string;
};
/** THE table. One row per proof state; the headline sentence is built from the counts by `mergeHeadlineOf`. */
export declare const MERGE_ASK_TABLE: Readonly<Record<MergeProofState, MergeAskRow>>;
/** The ask of a failed pull request whose requirements did not fail but a check did. */
export declare const FAILED_CHECK_ASK = "A check failed";
/** The numbers a merge headline is made of. `undefined` counts mean the proof could not be read. */
export type MergeAskCounts = {
    total: number;
    proven: number;
    couldNotCheck: number;
    failed: number; /** Checks that failed or gave no result, beside the requirements. */
    failedChecks: number;
    noResultChecks: number; /** Requirements whose test review is still being asked (absent: none). */
    reviewPending?: number | undefined;
};
/** The one sentence a pull request that waits to be merged says, by state. Never "Ready to merge" unless every requirement is proven and no check failed. */
export declare function mergeHeadlineOf(state: MergeProofState, counts: MergeAskCounts | undefined, options?: {
    noRecord?: boolean | undefined;
}): string;
/** The state of a proof record (`undefined`: the record could not be read, which is never "proven"). `noCi`: a repo with no CI, where a check that gave no verdict also keeps the work from fully proven. */
export declare function mergeProofStateOf(proof: ProofSummary | undefined, options?: {
    noCi?: boolean | undefined;
}): {
    state: MergeProofState;
    counts: MergeAskCounts | undefined;
};
/** What the table says for a proof record: the state, the ask, the headline and the button. */
export declare function mergeAskOf(proof: ProofSummary | undefined, options?: {
    noCi?: boolean | undefined; /** The task has no proof record at all (not a 1.1.0 task, or no candidate): it says so, rather than that the proof is unread. */
    noRecord?: boolean | undefined;
}): MergeAsk & {
    headline: string;
    primary: boolean;
    mergeLabel: string;
};
/** What a core carries that the table changes. */
type MergeAskCore = {
    status: string;
    headline: string;
    action?: TaskViewAction | undefined;
    wait?: {
        code: string;
    } | undefined;
};
/**
 * A core that asks for the merge, with the table's words: the headline (only while the reader is the one who decides: someone else reads "in review" as before), the Merge button's kind and label, and `mergeAsk` for every surface that draws
 * a list or a chat. A core that does not ask for a merge is returned as it is.
 */
export declare function withMergeAsk<T extends MergeAskCore>(core: T, ask: ReturnType<typeof mergeAskOf>): T & {
    mergeAsk?: MergeAsk;
};
export declare const MergeAskSchema: z.ZodType<MergeAsk, unknown>;
export {};
