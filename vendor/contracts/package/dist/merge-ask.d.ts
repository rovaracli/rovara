import { z } from "zod";
import { type MergePendingKindName } from "./merge-proof-rules.js";
import type { ProofSummary } from "./proof-record.js";
import type { TaskViewAction } from "./task-view-action.js";
/**
 * How much of the pull request's requirements is proven: all of it, some of it, none of it, some could not be checked (or a check gave no result), or something failed. `checking`: a test review is still being asked, so the proof is not final and Merge is refused (owner 2026-12-13).
 * `host_blocked` (owner 2026-12-14, retest defect 6): the code host's OWN merge rules hold the pull request (a required approving review, required checks not passed, another branch rule, or a merge state the host has not said): Rovara says so, offers no Merge, and never works around the rule.
 */
export declare const MERGE_PROOF_STATES: readonly ["proven", "partly", "none", "could_not_check", "failed", "checking", "host_blocked"];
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
/** What the code host's own rules hold (the tracking item's `hostHold` without `clear`). */
export declare const MERGE_HOST_HOLD_KINDS: readonly ["needs_review", "checks_pending", "blocked", "unknown"];
export type MergeHostHold = (typeof MERGE_HOST_HOLD_KINDS)[number];
/** The bold ask of a list row, per hold (never longer than the ask's limit). */
export declare const MERGE_HOST_ASKS: Readonly<Record<MergeHostHold, string>>;
/**
 * The reason a hold gives, in Rovara's words, for the card's headline (the headline holds 140 characters: `TASK_VIEW_HEADLINE_MAX`, a longer one is cut). A required review is the merge core's own words (`MERGE_NOT_READY_MESSAGES.hostNeedsReview`, which the
 * press's refusal says too); the others are the same meaning, shorter. Never a way around the host's rule: a person gets it approved, waits for the checks, or opens the pull request.
 */
export declare const MERGE_HOST_HEADLINES: Readonly<Record<MergeHostHold, string>>;
/**
 * What a held Merge says (the headline) and why it cannot be pressed (the reason beside the button, with the pull request's address when the whole of it fits). The same words on the task page, a list, Slack and Linear;
 * a chat and a ticket also name the address on its own line.
 */
export declare function mergeHostWordsOf(hold: MergeHostHold, pullRequestUrl?: string): {
    headline: string;
    whyNot: string;
};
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
    reviewPending?: number | undefined; /** BV9P: how many of them wait only on the picture check (absent: none). */
    picturePending?: number | undefined; /** BV9W: how many wait only on the review of their browser checks (absent: none). */
    measurePending?: number | undefined; /** BV9W: the stored standing's mark of what a pending review waits on, when it is not the tests alone (`rovaraProofOf`). */
    pendingKinds?: readonly MergePendingKindName[] | undefined;
    /** Implementation-detail requirements not proven that do not decide the merge (owner 2026-12-14; absent: none). `total` and `proven` leave them out. */ detailsNotProven?: number | undefined;
};
/**
 * "Ready to merge · 5 of 5 behaviours proven (1 implementation detail not proven)" (owner 2026-12-14): the ready headline of a pull request whose only unproven rows are implementation details. Fixed words and numbers; the rows themselves
 * still say "Not proven" with the note.
 */
export declare function readyWithDetailsHeadline(proven: number, total: number, details: number): string;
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
    noCi?: boolean | undefined;
    /** The task has no proof record at all (not a 1.1.0 task, or no candidate): it says so, rather than that the proof is unread. */
    noRecord?: boolean | undefined;
    /** What the code host's own merge rules hold (the tracking's `hostHold`, never `clear`). Absent: the host holds nothing, or was not read (a row written before). */
    hostHold?: MergeHostHold | undefined;
    /** The pull request's address, named in the host's reason. */
    pullRequestUrl?: string | undefined;
}): MergeAsk & {
    headline: string;
    primary: boolean;
    mergeLabel: string; /** Set while the host holds it: why Merge is not offered (the reason without the address). */
    whyNot?: string;
};
/**
 * Batch A L1: the same answer as `mergeAskOf`, READ from a stored merge standing (the one the sweep computed and the "Rovara" Check shows) instead of worked out from a proof record. `ready` is the standing's own: a proven
 * standing that is not ready (a failed rerun of Rovara's own tests, a full suite not run, CI not readable) keeps its words but never offers the one-press Merge nor the primary look, so the card is Ready exactly where the Check is green.
 */
export declare function mergeAskOfStanding(standing: {
    state: MergeProofState;
    counts?: Omit<MergeAskCounts, "reviewPending"> | undefined;
    noRecord?: true | undefined;
}, options: {
    ready: boolean;
    hostHold?: MergeHostHold | undefined;
    pullRequestUrl?: string | undefined;
}): MergeAsk & {
    headline: string;
    primary: boolean;
    mergeLabel: string;
    whyNot?: string;
};
/** The card's words for a proven head the standing does not call ready (what holds it is on GitHub's "Rovara" Check and on the task page). */
export declare const MERGE_PROVEN_NOT_READY_HEADLINE = "Review needed: the requirements are proven, but something else holds this pull request. Open the task to see it.";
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
export declare function withMergeAsk<T extends MergeAskCore>(core: T, ask: ReturnType<typeof mergeAskOf> & {
    keepMerge?: true | undefined;
}): T & {
    mergeAsk?: MergeAsk;
};
export declare const MergeAskSchema: z.ZodType<MergeAsk, unknown>;
export {};
