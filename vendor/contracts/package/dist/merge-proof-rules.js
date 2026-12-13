/** The audit action written, in the merge's own claim transaction, when a press accepted requirements that couldn't be checked or merged with a failed one (with the count and the typed reason). */
export const MERGE_PROOF_ACCEPTED_AUDIT = "task.merge_proof_accepted";
/** The fewest characters of a reason for merging with a failed requirement. */
export const MERGE_FAILED_REASON_MIN = 10;
/** The most characters of that reason the audit keeps. */
export const MERGE_FAILED_REASON_MAX = 500;
/** What the one tick accepts: the requirements that couldn't be checked, the requirements that are not proven, and the checks that gave no verdict. The tick's value is this number. */
export const uncheckedCount = (standing) => standing.couldNotCheck + (standing.notProvenCount ?? 0) + (standing.uncheckedChecks?.length ?? 0);
const requirements = (count) => `${String(count)} ${count === 1 ? "requirement" : "requirements"}`;
/** The requirements part of the tick, in one voice: "1 requirement couldn't be checked", "these 2 requirements are not proven", "2 requirements couldn't be checked and 1 requirement is not proven". */
function requirementsAccepted(couldNot, notProven, alone) {
    const both = couldNot > 0 && notProven > 0;
    const unchecked = `${both || !alone || couldNot === 1 ? requirements(couldNot) : `these ${String(couldNot)} requirements`} couldn't be checked`;
    const unproven = `${both || !alone || notProven === 1 ? requirements(notProven) : `these ${String(notProven)} requirements`} ${notProven === 1 ? "is" : "are"} not proven`;
    return [...(couldNot > 0 ? [unchecked] : []), ...(notProven > 0 ? [unproven] : [])].join(" and ");
}
const checksWords = (checks) => (checks === 1 ? "1 check" : `${String(checks)} checks`);
export const MERGE_PROOF_WORDS = {
    acceptUnchecked: (count, checks = 0, notProven = 0) => {
        if (checks === 0)
            return `I accept that ${requirementsAccepted(count, notProven, true)}`;
        return count + notProven === 0 ? `I accept merging without ${checks === 1 ? "it" : "them"}` : `I accept that ${requirementsAccepted(count, notProven, false)}, and merging without ${checksWords(checks)}`;
    },
    failedReason: `Why is it OK to merge with a failed requirement or check? (at least ${String(MERGE_FAILED_REASON_MIN)} characters)`,
    askToFix: "Ask Rovara to fix",
    /** The refusals, in the words a person reads. */
    needsAccept: (count, checks = 0, notProven = 0) => `Tick the box to accept ${[...(count + notProven > 0 ? [`that ${requirementsAccepted(count, notProven, false)}`] : []), ...(checks > 0 ? [`merging without ${checksWords(checks)} that gave no verdict`] : [])].join(" and ")}, then merge.`,
    needsReason: `Say why it is OK to merge with a failed requirement or check (at least ${String(MERGE_FAILED_REASON_MIN)} characters), or ask Rovara to fix it.`,
    /** The typed reason is longer than the record keeps: it is refused, never cut. */
    reasonTooLong: `That reason is too long. Keep it to ${String(MERGE_FAILED_REASON_MAX)} characters or fewer.`,
    /** The proof could not be read now: nothing is merged on a proof nobody read. */
    unreadable: "Rovara could not read the proof for this task, so it did not merge. Try again in a moment.",
    /** The proof is not what the person was shown (a count moved, or they accepted a count that is not the count now). */
    changed: "The proof changed after you looked. Reload the page and check it again before you merge.",
    /** Slack cannot type a reason: the person goes to the task page for a failed requirement. */
    needsPage: "A failed requirement or check needs a reason, which can't be typed here. Open the task page to merge it, or ask Rovara to fix it.",
};
/**
 * The inputs the merge needs of THIS standing: nothing for a clean proof; `accept_unchecked` (a tick whose `value` is the count, so a client never parses it from the label) while a requirement could not be checked or is not proven (or, with no CI, a check gave no verdict: its lines ride on the tick); `failed_reason` (text of at
 * least `MERGE_FAILED_REASON_MIN` characters) while one failed. Both can stand together.
 */
export function mergeProofInputsOf(standing) {
    if (standing === undefined)
        return [];
    const checks = standing.uncheckedChecks ?? [];
    return [
        ...(uncheckedCount(standing) > 0 ? [{ id: "accept_unchecked", kind: "tick", label: MERGE_PROOF_WORDS.acceptUnchecked(standing.couldNotCheck, checks.length, standing.notProvenCount ?? 0), required: true, value: String(uncheckedCount(standing)), ...(checks.length > 0 ? { lines: checks } : {}) }] : []),
        ...(standing.failed > 0 ? [{ id: "failed_reason", kind: "text", label: MERGE_PROOF_WORDS.failedReason, required: true, min: MERGE_FAILED_REASON_MIN }] : []),
    ];
}
/**
 * Judges a press against the standing now: undefined when it may go on, else the refusal words and its kind (`needs_input`: an input is missing; `changed`: the count is not the count now). A tick that names a different count than the
 * count now is `changed`, never accepted; a reason shorter than the minimum (spaces left out at the ends) is missing.
 */
export function mergeProofRefusal(standing, answer) {
    if (standing === undefined)
        return undefined;
    const unchecked = uncheckedCount(standing);
    if (unchecked === 0 && answer.acceptUnchecked !== undefined && answer.acceptUnchecked !== 0)
        return { kind: "changed", words: MERGE_PROOF_WORDS.changed };
    if (unchecked > 0) {
        if (answer.acceptUnchecked === undefined)
            return { kind: "needs_input", words: MERGE_PROOF_WORDS.needsAccept(standing.couldNotCheck, standing.uncheckedChecks?.length ?? 0, standing.notProvenCount ?? 0) };
        if (answer.acceptUnchecked !== unchecked)
            return { kind: "changed", words: MERGE_PROOF_WORDS.changed };
    }
    return standing.failed > 0 ? failedReasonRefusal(answer.failedReason) : undefined;
}
/** The refusal for a missing, short or over-long reason for merging with a failed requirement or check; undefined when the reason is fine. */
function failedReasonRefusal(failedReason) {
    const length = Array.from((failedReason ?? "").trim()).length;
    if (length < MERGE_FAILED_REASON_MIN)
        return { kind: "needs_input", words: MERGE_PROOF_WORDS.needsReason };
    // Never cut to fit: a reason over the limit is refused, so the line on the record is exactly what the person typed (after it is redacted whole).
    return length > MERGE_FAILED_REASON_MAX ? { kind: "needs_input", words: MERGE_PROOF_WORDS.reasonTooLong } : undefined;
}
