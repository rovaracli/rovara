/** The audit action written, in the merge's own claim transaction, when a press accepted requirements that couldn't be checked or merged with a failed one (with the count and the typed reason). */
export const MERGE_PROOF_ACCEPTED_AUDIT = "task.merge_proof_accepted";
/** The fewest characters of a reason for merging with a failed requirement. */
export const MERGE_FAILED_REASON_MIN = 10;
/** The most characters of that reason the audit keeps. */
export const MERGE_FAILED_REASON_MAX = 500;
/** How many implementation-detail ids the standing (and so the merge audit) names. */
export const MERGE_DETAIL_IDS_MAX = 20;
/** "merged with 2 implementation details not proven: 1.3, 2.1" (owner 2026-12-14): the merge audit's fixed words for a merge whose only unproven rows were implementation details. Ids are the plan's own, cut to 64 characters each. */
export function mergedWithDetailsWords(count, ids) {
    const named = ids.map((id) => id.slice(0, 64)).join(", ");
    const more = count > ids.length ? ` and ${String(count - ids.length)} more` : "";
    return `merged with ${String(count)} implementation ${count === 1 ? "detail" : "details"} not proven${named === "" ? "" : `: ${named}${more}`}`;
}
/** The standing of a task that has no proof record: nothing to count, and the merge asks the person's tick for that. */
export const NO_PROOF_RECORD_STANDING = Object.freeze({ couldNotCheck: 0, failed: 0, noProofRecord: true });
/** What the one tick accepts: the requirements that couldn't be checked, the requirements that are not proven, and the checks that gave no verdict. The tick's value is this number. */
export const uncheckedCount = (standing) => standing.couldNotCheck + (standing.notProvenCount ?? 0) + (standing.uncheckedChecks?.length ?? 0) + (standing.noRequirements === true ? 1 : 0) + (standing.noResultChecks ?? 0) + (standing.noProofRecord === true ? 1 : 0);
const gapsOf = (standing) => ({ noRequirements: standing.noRequirements === true, noResultChecks: standing.noResultChecks ?? 0, noProofRecord: standing.noProofRecord === true });
/** The fixed words of each gap, in one voice: "no requirements were written for this change", "a check gave no result", "Rovara has no proof record for this change". */
export const MERGE_GAP_WORDS = {
    noRequirements: "no requirements were written for this change",
    noResultChecks: (count) => (count === 1 ? "a check gave no result" : `${String(count)} checks gave no result`),
    noProofRecord: "Rovara has no proof record for this change",
};
const gapWordsOf = (gaps) => [
    ...(gaps.noRequirements === true ? [MERGE_GAP_WORDS.noRequirements] : []),
    ...((gaps.noResultChecks ?? 0) > 0 ? [MERGE_GAP_WORDS.noResultChecks(gaps.noResultChecks)] : []),
    ...(gaps.noProofRecord === true ? [MERGE_GAP_WORDS.noProofRecord] : []),
];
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
    acceptUnchecked: (count, checks = 0, notProven = 0, gaps = {}) => {
        const gapWords = gapWordsOf(gaps);
        const accepted = [...(count + notProven > 0 ? [requirementsAccepted(count, notProven, checks === 0 && gapWords.length === 0)] : []), ...gapWords].join(" and ");
        if (checks === 0)
            return `I accept that ${accepted}`;
        return accepted === "" ? `I accept merging without ${checks === 1 ? "it" : "them"}` : `I accept that ${accepted}, and merging without ${checksWords(checks)}`;
    },
    failedReason: `Why is it OK to merge with a failed requirement or check? (at least ${String(MERGE_FAILED_REASON_MIN)} characters)`,
    askToFix: "Ask Rovara to fix",
    /** The refusals, in the words a person reads. */
    needsAccept: (count, checks = 0, notProven = 0, gaps = {}) => `Tick the box to accept ${[...(count + notProven > 0 || gapWordsOf(gaps).length > 0 ? [`that ${[...(count + notProven > 0 ? [requirementsAccepted(count, notProven, false)] : []), ...gapWordsOf(gaps)].join(" and ")}`] : []), ...(checks > 0 ? [`merging without ${checksWords(checks)} that gave no verdict`] : [])].join(" and ")}, then merge.`,
    /** A test review is still being asked: nothing is merged until it lands, whatever the person ticked (every route: the page, Today, a chat, a ticket, a direct call). */
    reviewPending: "Rovara is still checking the tests; try again in a minute.",
    /** BV9P: the same refusal while only the picture check is still owed (it runs on the reviews pass, up to a few passes). */
    picturePending: "Rovara is still checking the screenshots; try again in a few minutes.",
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
/** The words of every gap the standing's one tick accepts, in order (none: it accepts no gap). The audit, the confirm and the tick all say them from here. */
export const mergeGapWordsOf = (standing) => (standing === undefined ? [] : gapWordsOf(gapsOf(standing)));
/**
 * The inputs the merge needs of THIS standing: nothing for a clean proof; `accept_unchecked` (a tick whose `value` is the count, so a client never parses it from the label) while a requirement could not be checked or is not proven (or, with no CI, a check gave no verdict: its lines ride on the tick); `failed_reason` (text of at
 * least `MERGE_FAILED_REASON_MIN` characters) while one failed. Both can stand together.
 */
export function mergeProofInputsOf(standing) {
    if (standing === undefined)
        return [];
    const checks = standing.uncheckedChecks ?? [];
    return [
        ...(uncheckedCount(standing) > 0 ? [{ id: "accept_unchecked", kind: "tick", label: MERGE_PROOF_WORDS.acceptUnchecked(standing.couldNotCheck, checks.length, standing.notProvenCount ?? 0, gapsOf(standing)), required: true, value: String(uncheckedCount(standing)), ...(checks.length > 0 ? { lines: checks } : {}) }] : []),
        ...(standing.failed > 0 ? [{ id: "failed_reason", kind: "text", label: MERGE_PROOF_WORDS.failedReason, required: true, min: MERGE_FAILED_REASON_MIN }] : []),
    ];
}
/** BV9W: what a pending review can be waiting on, in the words a person reads (in this order). */
export const MERGE_PENDING_KINDS = ["tests", "screenshots", "browser checks"];
/** The kinds a pending standing waits on, in `MERGE_PENDING_KINDS` order: the tests when any pending review is neither a picture check nor a browser-check review. Never empty (a standing with no count reads the tests, as before). */
export function pendingKindsOf(standing) {
    if (standing.pendingKinds !== undefined && standing.pendingKinds.length > 0)
        return MERGE_PENDING_KINDS.filter((kind) => standing.pendingKinds.includes(kind));
    const pictures = standing.picturePending ?? 0, measures = standing.measurePending ?? 0;
    const kinds = MERGE_PENDING_KINDS.filter((kind) => (kind === "tests" ? (standing.reviewPending ?? 0) - pictures - measures > 0 : kind === "screenshots" ? pictures > 0 : measures > 0));
    return kinds.length === 0 ? ["tests"] : kinds;
}
const kindsWords = (kinds) => (kinds.length === 1 ? kinds[0] : `${kinds.slice(0, -1).join(", ")} and ${kinds.at(-1)}`);
/** The title words of a pending standing: "Rovara is still checking the tests" (the tests alone, as before), "... the screenshots", "... the browser checks", or each kind it waits on. */
export const mergePendingTitleOf = (standing) => `Rovara is still checking the ${kindsWords(pendingKindsOf(standing))}`;
/** The bold ask of a list row while a review is pending: "Checking the tests…" (the tests alone, as before), "Checking the screenshots…", "Checking the browser checks…", or each kind it waits on ("Checking the tests and screenshots…"): the headline's own kinds. */
export const mergePendingAskOf = (standing) => `Checking the ${kindsWords(pendingKindsOf(standing))}…`;
/** The words of a pending refusal: the tests' alone keep their words exactly (`MERGE_PROOF_WORDS.reviewPending`); anything else names what Rovara waits on, honestly, with a few minutes' wait (a picture check or a browser-check review runs on the reviews pass). */
export function mergePendingWordsOf(standing) {
    const kinds = pendingKindsOf(standing);
    if (kinds.length === 1 && kinds[0] === "tests")
        return MERGE_PROOF_WORDS.reviewPending;
    if (kinds.length === 1 && kinds[0] === "screenshots")
        return MERGE_PROOF_WORDS.picturePending;
    return `${mergePendingTitleOf(standing)}; try again in a few minutes.`;
}
/**
 * Judges a press against the standing now: undefined when it may go on, else the refusal words and its kind (`pending`: a test review is still being asked; `needs_input`: an input is missing; `changed`: the count is not the count now). A tick that names a different count than the
 * count now is `changed`, never accepted; a reason shorter than the minimum (spaces left out at the ends) is missing.
 */
export function mergeProofRefusal(standing, answer) {
    if (standing === undefined)
        return undefined;
    // A test review still being asked comes first: the proof is not final, so no tick or reason of the person's can stand for it (they try again in a minute and read the finished proof).
    if ((standing.reviewPending ?? 0) > 0)
        return { kind: "pending", words: mergePendingWordsOf(standing) };
    const unchecked = uncheckedCount(standing);
    if (unchecked === 0 && answer.acceptUnchecked !== undefined && answer.acceptUnchecked !== 0)
        return { kind: "changed", words: MERGE_PROOF_WORDS.changed };
    if (unchecked > 0) {
        if (answer.acceptUnchecked === undefined)
            return { kind: "needs_input", words: MERGE_PROOF_WORDS.needsAccept(standing.couldNotCheck, standing.uncheckedChecks?.length ?? 0, standing.notProvenCount ?? 0, gapsOf(standing)) };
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
