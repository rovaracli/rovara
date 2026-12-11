import { SCENARIO_PROOF_WORDS, scenarioProofOf } from "./scenario-proof.js";
import { testRequirementProofOf, testRequirementSentence } from "./test-requirement-proof.js";
import { signedInProofWords } from "./signed-in-plan.js";
import { PAGE_CHECK_PROOF_WORDS } from "./page-checks.js";
/** Higher is weaker: the weakest result of a claim's evidence is the claim's. A measurement against the claim (checked, not proven) outranks "could not check", which says nothing about the claim. */
const WEAKNESS = { failed: 3, checked_not_proven: 2, could_not_check: 1, proven: 0 };
/** The fixed sentence of a verdict. */
export function requirementProofWords(verdict) {
    if (verdict.kind === "signed_in")
        return signedInProofWords(verdict.reason);
    if (verdict.kind === "page")
        return PAGE_CHECK_PROOF_WORDS[verdict.reason];
    return verdict.kind === "test" ? testRequirementSentence({ reason: verdict.reason, review: verdict.review }) : SCENARIO_PROOF_WORDS[verdict.reason];
}
/** The verdicts of every kind, per claim, in the order the claims first appear (tests first, then scenarios, then page checks, then signed-in checks). */
export function requirementProofOf(input) {
    const candidates = [
        ...(input.tests === undefined ? [] : testRequirementProofOf(input.tests).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "test", review: verdict.review, signIn: undefined }))),
        ...(input.scenarios === undefined ? [] : scenarioProofOf(input.scenarios).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "scenario", review: undefined, signIn: undefined }))),
        ...(input.pages ?? []).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "page", review: undefined, signIn: undefined })),
        ...(input.signedIn ?? []).map((verdict) => ({ claimId: verdict.claimId, result: verdict.result, reason: verdict.reason, kind: "signed_in", review: undefined, signIn: verdict.signIn })),
    ];
    const order = [...new Set(candidates.map((candidate) => candidate.claimId))];
    return order.map((claimId) => {
        const own = candidates.filter((candidate) => candidate.claimId === claimId);
        // The weakest reading is the claim's: a failure, then a measurement against it, then "could not check". Ties keep the first (tests, then scenarios, then page checks, then signed-in checks), so the words are stable.
        const weakest = own.reduce((top, next) => (WEAKNESS[next.result] > WEAKNESS[top.result] ? next : top));
        const standIn = weakest.result === "proven" ? own.find((candidate) => candidate.kind === "signed_in" && candidate.signIn?.by === "standin")?.signIn : undefined;
        return { claimId: weakest.claimId, result: weakest.result, reason: weakest.reason, kind: weakest.kind, review: weakest.review, ...(standIn === undefined ? {} : { signIn: standIn }), provenBy: weakest.result === "proven" ? own.map((candidate) => candidate.kind) : [] };
    });
}
