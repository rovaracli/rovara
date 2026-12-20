import type { PlanCardApprovalField } from "./plan-one-screen.js";
/** The audit action written, in the merge's own claim transaction, when a press accepted requirements that couldn't be checked or merged with a failed one (with the count and the typed reason). */
export declare const MERGE_PROOF_ACCEPTED_AUDIT = "task.merge_proof_accepted";
/** The fewest characters of a reason for merging with a failed requirement. */
export declare const MERGE_FAILED_REASON_MIN = 10;
/** The most characters of that reason the audit keeps. */
export declare const MERGE_FAILED_REASON_MAX = 500;
/** The proof's standing at the moment of the press: how many requirements read "Couldn't check" and how many read "Failed". */
export type MergeProofStanding = {
    couldNotCheck: number;
    /** Requirements that read "Not proven" (absent: none). They need the same tick as `couldNotCheck`. */
    notProvenCount?: number | undefined;
    /** Requirements that read "Failed" PLUS the checks that failed (`mergeProofStandingOf`): a failed check needs a reason too, as the proof's own words ("Not safe to merge yet") say. */
    failed: number;
    /** How many of `failed` are checks (absent: none), so the confirm can say which they are. */
    failedChecks?: number | undefined;
    /** No-CI repo only: one line for each check that couldn't run or was already failing and that covers no requirement. They are accepted by the same tick as `couldNotCheck`, which counts them (`uncheckedCount`). */
    uncheckedChecks?: string[] | undefined;
    /** Requirements whose independent test review is still being asked ("Rovara's test is being reviewed"; absent: none). The merge is refused while any is, on every route (`MERGE_PROOF_WORDS.reviewPending`); the proof is not final until the review lands. */
    reviewPending?: number | undefined;
    /** BV9P: how many of `reviewPending` wait only on the picture check (absent: none). Merge is refused for them as for any pending review; when every pending requirement is one, the words say screenshots, not tests. */
    picturePending?: number | undefined;
    /** BV9W: how many of `reviewPending` wait only on the independent review of their browser (measure) checks (absent: none). Refused the same way; the words name the browser checks. */
    measurePending?: number | undefined;
    /** The plan names no requirement, so nothing is proven (absent: it names some). The same tick accepts it. */
    noRequirements?: true | undefined;
    /** Every requirement is proven but this many checks gave no result (absent: none; a repo with no CI lists its own as `uncheckedChecks`, which this does not count again). The same tick accepts them. */
    noResultChecks?: number | undefined;
    /** The task has no proof record (not a 1.1.0 task, or no candidate yet). The same tick accepts it: nothing is known of the change's proof. */
    noProofRecord?: true | undefined;
    /**
     * Implementation-detail requirements that are not proven and that do not decide the merge (owner 2026-12-14, `mergeDecidingCounts`): said beside "Ready to merge", never ticked. NOT part of `uncheckedCount`: the tick neither asks for
     * them nor counts them. Absent: none.
     */
    detailsNotProven?: number | undefined;
    /** The requirement ids of those details, in the record's order (at most `MERGE_DETAIL_IDS_MAX`): the merge audit names them. Present only beside `detailsNotProven`. */
    detailIds?: string[] | undefined;
};
/** How many implementation-detail ids the standing (and so the merge audit) names. */
export declare const MERGE_DETAIL_IDS_MAX = 20;
/** "merged with 2 implementation details not proven: 1.3, 2.1" (owner 2026-12-14): the merge audit's fixed words for a merge whose only unproven rows were implementation details. Ids are the plan's own, cut to 64 characters each. */
export declare function mergedWithDetailsWords(count: number, ids: readonly string[]): string;
/** The standing of a task that has no proof record: nothing to count, and the merge asks the person's tick for that. */
export declare const NO_PROOF_RECORD_STANDING: MergeProofStanding;
/** What the one tick accepts: the requirements that couldn't be checked, the requirements that are not proven, and the checks that gave no verdict. The tick's value is this number. */
export declare const uncheckedCount: (standing: MergeProofStanding) => number;
/** The gaps the tick accepts beside the counts (`MergeProofStanding.noRequirements`, `noResultChecks`, `noProofRecord`), as the words' own input. */
export type MergeAcceptGaps = {
    noRequirements?: boolean | undefined;
    noResultChecks?: number | undefined;
    noProofRecord?: boolean | undefined;
};
/** The fixed words of each gap, in one voice: "no requirements were written for this change", "a check gave no result", "Rovara has no proof record for this change". */
export declare const MERGE_GAP_WORDS: {
    readonly noRequirements: "no requirements were written for this change";
    readonly noResultChecks: (count: number) => string;
    readonly noProofRecord: "Rovara has no proof record for this change";
};
export declare const MERGE_PROOF_WORDS: {
    readonly acceptUnchecked: (count: number, checks?: number, notProven?: number, gaps?: MergeAcceptGaps) => string;
    readonly failedReason: `Why is it OK to merge with a failed requirement or check? (at least ${string} characters)`;
    readonly askToFix: "Ask Rovara to fix";
    /** The refusals, in the words a person reads. */
    readonly needsAccept: (count: number, checks?: number, notProven?: number, gaps?: MergeAcceptGaps) => string;
    /** A test review is still being asked: nothing is merged until it lands, whatever the person ticked (every route: the page, Today, a chat, a ticket, a direct call). */
    readonly reviewPending: "Rovara is still checking the tests; try again in a minute.";
    /** BV9P: the same refusal while only the picture check is still owed (it runs on the reviews pass, up to a few passes). */
    readonly picturePending: "Rovara is still checking the screenshots; try again in a few minutes.";
    readonly needsReason: `Say why it is OK to merge with a failed requirement or check (at least ${string} characters), or ask Rovara to fix it.`;
    /** The typed reason is longer than the record keeps: it is refused, never cut. */
    readonly reasonTooLong: `That reason is too long. Keep it to ${string} characters or fewer.`;
    /** The proof could not be read now: nothing is merged on a proof nobody read. */
    readonly unreadable: "Rovara could not read the proof for this task, so it did not merge. Try again in a moment.";
    /** The proof is not what the person was shown (a count moved, or they accepted a count that is not the count now). */
    readonly changed: "The proof changed after you looked. Reload the page and check it again before you merge.";
    /** Slack cannot type a reason: the person goes to the task page for a failed requirement. */
    readonly needsPage: "A failed requirement or check needs a reason, which can't be typed here. Open the task page to merge it, or ask Rovara to fix it.";
};
/** The words of every gap the standing's one tick accepts, in order (none: it accepts no gap). The audit, the confirm and the tick all say them from here. */
export declare const mergeGapWordsOf: (standing: MergeProofStanding | undefined) => string[];
/**
 * The inputs the merge needs of THIS standing: nothing for a clean proof; `accept_unchecked` (a tick whose `value` is the count, so a client never parses it from the label) while a requirement could not be checked or is not proven (or, with no CI, a check gave no verdict: its lines ride on the tick); `failed_reason` (text of at
 * least `MERGE_FAILED_REASON_MIN` characters) while one failed. Both can stand together.
 */
export declare function mergeProofInputsOf(standing: MergeProofStanding | undefined): PlanCardApprovalField[];
/** What a press carries of the person's answer to those inputs. */
export type MergeProofAnswer = {
    acceptUnchecked?: number | undefined;
    failedReason?: string | undefined;
};
/** BV9W: what a pending review can be waiting on, in the words a person reads (in this order). */
export declare const MERGE_PENDING_KINDS: readonly ["tests", "screenshots", "browser checks"];
export type MergePendingKindName = (typeof MERGE_PENDING_KINDS)[number];
/**
 * What a pending standing waits on: its counts (a proof's standing: every pending review, and how many of them wait only on the picture check or only on the review of the browser checks), or the stored mark (`pendingKinds`, the
 * stored standing's counts, written only when it is not the tests alone).
 */
export type MergePendingKind = {
    reviewPending?: number | undefined;
    picturePending?: number | undefined;
    measurePending?: number | undefined;
    pendingKinds?: readonly MergePendingKindName[] | undefined;
};
/** The kinds a pending standing waits on, in `MERGE_PENDING_KINDS` order: the tests when any pending review is neither a picture check nor a browser-check review. Never empty (a standing with no count reads the tests, as before). */
export declare function pendingKindsOf(standing: MergePendingKind): MergePendingKindName[];
/** The title words of a pending standing: "Rovara is still checking the tests" (the tests alone, as before), "... the screenshots", "... the browser checks", or each kind it waits on. */
export declare const mergePendingTitleOf: (standing: MergePendingKind) => string;
/** The bold ask of a list row while a review is pending: "Checking the tests…" (the tests alone, as before), "Checking the screenshots…", "Checking the browser checks…", or each kind it waits on ("Checking the tests and screenshots…"): the headline's own kinds. */
export declare const mergePendingAskOf: (standing: MergePendingKind) => string;
/** The words of a pending refusal: the tests' alone keep their words exactly (`MERGE_PROOF_WORDS.reviewPending`); anything else names what Rovara waits on, honestly, with a few minutes' wait (a picture check or a browser-check review runs on the reviews pass). */
export declare function mergePendingWordsOf(standing: MergePendingKind): string;
/**
 * Judges a press against the standing now: undefined when it may go on, else the refusal words and its kind (`pending`: a test review is still being asked; `needs_input`: an input is missing; `changed`: the count is not the count now). A tick that names a different count than the
 * count now is `changed`, never accepted; a reason shorter than the minimum (spaces left out at the ends) is missing.
 */
export declare function mergeProofRefusal(standing: MergeProofStanding | undefined, answer: MergeProofAnswer): {
    kind: "needs_input" | "changed" | "pending";
    words: string;
} | undefined;
