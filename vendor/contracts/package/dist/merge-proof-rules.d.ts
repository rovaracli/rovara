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
};
/** What the one tick accepts: the requirements that couldn't be checked, the requirements that are not proven, and the checks that gave no verdict. The tick's value is this number. */
export declare const uncheckedCount: (standing: MergeProofStanding) => number;
export declare const MERGE_PROOF_WORDS: {
    readonly acceptUnchecked: (count: number, checks?: number, notProven?: number) => string;
    readonly failedReason: `Why is it OK to merge with a failed requirement or check? (at least ${string} characters)`;
    readonly askToFix: "Ask Rovara to fix";
    /** The refusals, in the words a person reads. */
    readonly needsAccept: (count: number, checks?: number, notProven?: number) => string;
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
/**
 * Judges a press against the standing now: undefined when it may go on, else the refusal words and its kind (`needs_input`: an input is missing; `changed`: the count is not the count now). A tick that names a different count than the
 * count now is `changed`, never accepted; a reason shorter than the minimum (spaces left out at the ends) is missing.
 */
export declare function mergeProofRefusal(standing: MergeProofStanding | undefined, answer: MergeProofAnswer): {
    kind: "needs_input" | "changed";
    words: string;
} | undefined;
