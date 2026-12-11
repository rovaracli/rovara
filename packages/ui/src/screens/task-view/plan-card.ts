// ONE-PLAN 1210 (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 sections 3.5 to 3.8): the plan card Code serves, and the one place the page reads it. CLOUD NEVER COMPUTES THE CARD: Code builds it from the plan document with no model call
// (`PlanCardViewSchema` in its `packages/contracts/src/plan-one-screen.ts`) and Cloud draws what it was sent: the requirement sentences, the four finished rows, the plan-check problems, the next-step line, the sentence for someone
// else's approval. The shape and the fixed words are Code's, imported from the vendored contracts (they were mirrored here until the contracts were re-vendored at Code's op-integ-1211). The card is the task view's `card`, present only
// while the task waits on the approval of its requirements, design or plan; when it should be there and is not, the view's `cardUnavailable` says why and the page says it (never a silent fallback).
import { PLAN_CARD_WORDS, type OneTaskView, type PlanCardApprovalField, type PlanCardRequirement, type PlanCardView } from "@agentx/contracts/web";

export type PlanCard = PlanCardView;
export type ApprovalField = PlanCardApprovalField;
export type { PlanCardRequirement };
/** The most inputs the approve door may ask of one plan (Code's schema holds five). */
export const APPROVAL_FIELDS_MAX = 5;

/** The ONE adapter that says where the card is in the view: `card`, which Code serves only while the wait is an approval of a document. Nothing about the stage, status or action is second-guessed here. */
export const planCardOf = (view: OneTaskView): PlanCard | undefined => view.card;

/** Why there is no card while a document waits for approval: Code's one sentence, or nothing (an older Code sends none and the page keeps its action box). */
export const cardUnavailableOf = (view: OneTaskView): string | undefined => (view.card === undefined && typeof view.cardUnavailable === "string" && view.cardUnavailable.trim() !== "" ? view.cardUnavailable.trim() : undefined);

/** The inputs the approve door asks for, required ones first (a stable order inside each group), at most five. A field this page cannot draw (an unknown id or kind of a newer Code) is left out, never drawn as a box that sends nothing. */
export function approvalFieldsOf(card: PlanCard): ApprovalField[] {
 const drawable = card.approval.fields?.filter(field => (field.kind === "pick_many" ? (field.options?.length ?? 0) > 0 : field.kind === "text" || field.kind === "tick")) ?? [];
 return [...drawable.filter(field => field.required), ...drawable.filter(field => !field.required)].slice(0, APPROVAL_FIELDS_MAX);
}

/** The words the page says itself (the rest of the card's words are Code's, drawn as sent). */
export const CARD_WORDS = {
 ...PLAN_CARD_WORDS,
 requirementsHeading: "What will be true when it's done",
 goBack: "Go back",
} as const;
