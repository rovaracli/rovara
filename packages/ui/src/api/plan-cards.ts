// What a decision card says of the two cards the 2026-12-03 pricing decisions added (Rovara Code PR 1832). Code puts the facts in the card's own fixed words and actions, not in a field of the card, so they are read from those.
import { PLANNING_ALLOW_MORE_LABEL, PLANNING_CLOSE_TASK_LABEL, PLANNING_MORE_TITLE, WHO_APPROVES_ADMIN_VALUE, WHO_APPROVES_LABEL, planNeedsAdminWords } from "@agentx/contracts/web";

interface CardFacts {
 kind: string; question: string; risk: string; next: { costUsd?: number | undefined };
 actions: ReadonlyArray<{ kind: string; label: string }>; evidence: ReadonlyArray<{ label: string; value: string }>;
}

/** "Planning needs more than expected: allow up to $X more?": a spend card whose question opens with the fixed title, or whose actions are Allow more and Close task. */
export const isPlanningCard = (card: Pick<CardFacts, "kind" | "question" | "actions">): boolean =>
 card.kind === "approve_spend" && (card.question.startsWith(PLANNING_MORE_TITLE) || card.actions.some(action => action.kind === "approve" && action.label === PLANNING_ALLOW_MORE_LABEL) || card.actions.some(action => action.kind === "reject" && action.label === PLANNING_CLOSE_TASK_LABEL));

/** A plan above $25 says so with the chip "Who approves: A company owner or admin": only a company owner or admin approves it. */
export const planNeedsAdmin = (card: Pick<CardFacts, "kind" | "evidence">): boolean =>
 card.kind === "approve_plan" && card.evidence.some(chip => chip.label === WHO_APPROVES_LABEL && chip.value === WHO_APPROVES_ADMIN_VALUE);

/**
 * Whether the person the card is drawn for may not approve it: a plan that needs an owner or admin, and the card carries no Approve (Code draws it so for anyone else). A HIGH plan is decided on its card and carries no Approve for anyone,
 * so a person who may not is not told apart there: the server refuses them in words (`PLAN_NEEDS_ADMIN_WORDS`) and the card shows those words.
 */
export const viewerMayNotApprovePlan = (card: Pick<CardFacts, "kind" | "evidence" | "actions" | "risk">): boolean =>
 planNeedsAdmin(card) && card.risk !== "high" && !card.actions.some(action => action.kind === "approve");

/** The plain line for a person who may not approve it: an owner or admin must. The figure is named only on a card that shows money. */
export const planNeedsAdminLine = (card: Pick<CardFacts, "next">): string => planNeedsAdminWords(card.next.costUsd !== undefined);
