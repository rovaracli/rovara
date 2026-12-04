// Port lane W0: the policy seams. Each does nothing, or allows everything, in Code, and is where Cloud plugs in its own rule
// (budgets, a second approver, members and single sign-on, money). The audit sink is in audit-sink.ts, the model key store in
// model-keys.ts.
//
// Decision 51: nothing here names a sign-in provider, a chat tool or a code host. A person's outside accounts are
// `ExternalAccountRef`s (a provider id and an opaque account id); a provider is an adapter.
import { createHash } from "node:crypto";
const CARD_TEXT = (max) => new RegExp(`^[^\\p{Cc}\\p{Cf}]{1,${String(max)}}$`, "u");
const CARD_ID = CARD_TEXT(200);
const CARD_VERSION = CARD_TEXT(100);
/** Whether a value is a readable `ApprovalCardRef`. An adapter that binds proofs to cards treats anything else as no card named. */
export function isValidApprovalCardRef(card) {
    if (typeof card !== "object" || card === null)
        return false;
    const { cardId, contentVersion } = card;
    return typeof cardId === "string" && typeof contentVersion === "string" && CARD_ID.test(cardId) && CARD_VERSION.test(contentVersion);
}
/**
 * The key a proof is used up under: the same session or comment token cannot be used again for the same request under a fresh
 * `proofId`. The caller stores this key (not `proofId`) with `when.absent()` in the decision transaction. `parts` are deliberately left out, so every stored marker keeps its key.
 */
export function approvalProofKey(proof) {
    return createHash("sha256").update(JSON.stringify([proof.method, proof.token, proof.requestId])).digest("hex");
}
/** The marker a method with a one-time part answers to a request without `settlesClaims`. */
export const NEEDS_SETTLING_CALLER = "needs_settling_caller";
/**
 * Whether verified approvals are enough (gap G2), by the rule the decision gate applies today plus the sole-approver exception: `minApprovers` distinct people (by provider and person id, at least one), and none of
 * them the person who asked unless `selfApprovalAllowed`. A verdict marked `soleApprover` counts only when the requirement says `soleApproverAllowed: true` (an explicit `true` both times) and its approver is the
 * person who asked (`requestedBy`); then that one approval is enough. An unmarked verdict never benefits. `minApprovers` must be a whole number of at least 1 (else `invalid_requirement`), so no verdict is never enough.
 */
export function checkApproverCount(requirement, requestedBy, verdicts) {
    if (!Number.isSafeInteger(requirement.minApprovers) || requirement.minApprovers < 1)
        return { ok: false, reason: "invalid_requirement" };
    const exception = requirement.soleApproverAllowed === true;
    const isRequester = (approver) => requestedBy !== undefined && approver.provider === requestedBy.provider && approver.personId === requestedBy.personId;
    const sole = (verdict) => exception && verdict.soleApprover === true && isRequester(verdict.approver);
    // The gate's order: the count first, then the person who asked.
    if (!verdicts.some(sole)) {
        const distinct = new Set(verdicts.map((verdict) => `${verdict.approver.provider}\u0000${verdict.approver.personId}`));
        if (distinct.size < requirement.minApprovers)
            return { ok: false, reason: "needs_more_approvers" };
    }
    if (!requirement.selfApprovalAllowed && verdicts.some((verdict) => isRequester(verdict.approver) && !sole(verdict)))
        return { ok: false, reason: "self_approval_not_allowed" };
    return { ok: true };
}
