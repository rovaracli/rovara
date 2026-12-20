import { SCENARIO_PROOF_WORDS, scenarioProofOf } from "./scenario-proof.js";
import { RUN_RECORD_WORDS, runRecordProofOf } from "./run-record-proof.js";
import { placementProofOf, placementProofWords } from "./placement-proof.js";
import { testRequirementProofOf, testRequirementSentence } from "./test-requirement-proof.js";
import { proofNote } from "./proof-notes.js";
import { signedInProofWords } from "./signed-in-plan.js";
import { PAGE_CHECK_PROOF_WORDS } from "./page-checks.js";
import { PROMPT_PROOF_WORDS } from "./prompt-checks.js";
import { PAGE_MEASURE_PROOF_WORDS } from "./page-measure-proof.js";
import { VISION_HELD_REASON, VISION_HELD_WORDS } from "./vision-review.js";
import { isSignedInMeasureRequirementReason, signedInMeasureProofWords } from "./signed-in-measure.js";
/** The fixed note for a check that could not run (the one label function, `proofNote`): its own sentence without the leading "Couldn't check:". */
export const couldNotRunNoteOf = (kind, words) => kind === "page" || kind === "signed_in" ? proofNote("could_not_run", `${kind}: ${words}`)
    : kind === "prompt" ? `the AI behaviour check couldn't run: ${words.replace(/^(?:Couldn't check|Browser check|AI behaviour check)\s*[:-]\s*/iu, "").replace(/\.$/u, "")}`
        : proofNote(kind);
/** Higher is weaker: the weakest result of a claim's evidence is the claim's. A measurement against the claim (checked, not proven) outranks "could not check", which says nothing about the claim. */
const WEAKNESS = { failed: 3, checked_not_proven: 2, could_not_check: 1, proven: 0 };
/** The fixed sentence of a verdict. */
export function requirementProofWords(verdict) {
    if (verdict.reason === VISION_HELD_REASON)
        return VISION_HELD_WORDS;
    if (verdict.kind === "change")
        return placementProofWords(verdict.reason, verdict.paths ?? []);
    // BVW2: a signed-in MEASURE verdict comes as the same kind; a reason only it has (the canary, the review, its own couldn't-checks) has only its words, and one it shares with rung 3 has rung 3's.
    if (verdict.kind === "signed_in")
        return isSignedInMeasureRequirementReason(verdict.reason) ? signedInMeasureProofWords(verdict.reason) : signedInProofWords(verdict.reason);
    if (verdict.kind === "run")
        return RUN_RECORD_WORDS[verdict.reason];
    if (verdict.kind === "prompt")
        return PROMPT_PROOF_WORDS[verdict.reason];
    // A reason rung 2 and the measure checks share has the same words in both (`PAGE_MEASURE_PROOF_WORDS`); the measure checks' own reasons (the canary, the review) have only theirs.
    if (verdict.kind === "page")
        return PAGE_CHECK_PROOF_WORDS[verdict.reason] ?? PAGE_MEASURE_PROOF_WORDS[verdict.reason];
    return verdict.kind === "test" ? testRequirementSentence({ reason: verdict.reason, review: verdict.review }) : SCENARIO_PROOF_WORDS[verdict.reason];
}
/** The verdicts of every kind, per claim, in the order the claims first appear (tests first, then scenarios, then page checks, then signed-in checks, then AI behaviour checks). */
export function requirementProofOf(input) {
    const candidates = [
        ...(input.tests === undefined ? [] : testRequirementProofOf(input.tests).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "test", review: verdict.review, signIn: undefined, byReviewer: verdict.matchedByReviewer === true }))),
        ...(input.scenarios === undefined ? [] : scenarioProofOf(input.scenarios).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "scenario", review: undefined, signIn: undefined }))),
        ...(input.pages ?? []).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "page", review: undefined, signIn: undefined })),
        ...(input.signedIn ?? []).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "signed_in", review: undefined, signIn: verdict.signIn })),
        ...(input.prompts ?? []).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "prompt", review: undefined, signIn: undefined })),
        ...(input.runs === undefined ? [] : runRecordProofOf(input.runs).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "run", review: undefined, signIn: undefined }))),
        ...(input.placements === undefined ? [] : placementProofOf(input.placements).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "change", review: undefined, signIn: undefined, paths: verdict.paths }))),
    ];
    const couldNotRun = (candidate) => candidate.result === "could_not_check" && (candidate.kind === "page" || candidate.kind === "signed_in" || candidate.kind === "prompt");
    const order = [...new Set(candidates.map((candidate) => candidate.claimId))];
    return order.map((claimId) => {
        const all = candidates.filter((candidate) => candidate.claimId === claimId);
        // A page or signed-in check that could not run is set aside only when everything else linked to the claim PROVES it (a verdict a real test proved is never lowered by a check that did not run); otherwise it counts as it always
        // did, and alone it is the claim's "Couldn't check".
        const counted = all.filter((candidate) => !couldNotRun(candidate));
        const keepsProven = counted.length > 0 && counted.every((candidate) => candidate.result === "proven");
        const own = keepsProven ? counted : all;
        const setAside = keepsProven ? all.filter(couldNotRun).map((candidate) => ({ kind: candidate.kind, note: couldNotRunNoteOf(candidate.kind, requirementProofWords({ kind: candidate.kind, reason: candidate.reason, review: undefined })) })) : [];
        // The weakest reading is the claim's: a failure, then a measurement against it, then "could not check". Ties keep the first (tests, then scenarios, then page checks, then signed-in checks), so the words are stable.
        const weakest = own.reduce((top, next) => (WEAKNESS[next.result] > WEAKNESS[top.result] ? next : top));
        const standIn = weakest.result === "proven" ? own.find((candidate) => candidate.kind === "signed_in" && candidate.signIn?.by === "standin")?.signIn : undefined;
        const paths = "paths" in weakest ? weakest.paths : undefined;
        return { claimId: weakest.claimId, result: weakest.result, reason: weakest.reason, kind: weakest.kind, review: weakest.review, ...(paths === undefined ? {} : { paths }), ...(standIn === undefined ? {} : { signIn: standIn }), ...(setAside.length === 0 ? {} : { couldNotRun: setAside }), ...(weakest.result === "proven" && own.some((candidate) => candidate.kind === "test" && "byReviewer" in candidate && candidate.byReviewer === true) ? { matchedByReviewer: true } : {}), provenBy: weakest.result === "proven" ? own.map((candidate) => candidate.kind) : [] };
    });
}
