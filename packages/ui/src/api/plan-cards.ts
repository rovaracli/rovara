// What a decision card says of the two cards the 2026-12-03 pricing decisions added (Rovara Code PR 1832), and of "Keep going?" that replaced the planning card (owner decision 2026-12-06, Code PR 1923). Code puts the facts in the card's own fixed words and actions (an older Code) or in its optional `needsAdmin` field (Code #1833), so both are read.
import { KEEP_GOING_LABEL, KEEP_GOING_NEEDS_ADMIN_WORDS, KEEP_GOING_TITLE, PLANNING_ALLOW_MORE_LABEL, PLANNING_CLOSE_TASK_LABEL, PLANNING_MORE_TITLE, WHO_APPROVES_ADMIN_VALUE, WHO_APPROVES_LABEL, planNeedsAdminWords } from "@agentx/contracts/web";

interface CardFacts {
 kind: string; question: string; risk: string; next: { costUsd?: number | undefined };
 actions: ReadonlyArray<{ kind: string; label: string }>; evidence: ReadonlyArray<{ label: string; value: string }>;
}

/**
 * "Keep going?": a spend card that Code made for a task that reached its limit (Code PR 1923). It carries `keepGoing: { moreUsd, needsAdmin?: { viewerMay } }`, and its question opens with the fixed title, its buttons are Keep going and Close task.
 * A card from an older Code (before that PR) is the same decision under the planning title ("Planning needs more than expected", Allow more); it is read the same way so a Cloud released before Code still draws it.
 */
export const isKeepGoingCard = (card: Pick<CardFacts, "kind" | "question" | "actions">): boolean =>
 card.kind === "approve_spend" && (keepGoingOf(card) !== undefined || card.question.startsWith(KEEP_GOING_TITLE) || card.question.startsWith(PLANNING_MORE_TITLE)
  || card.actions.some(action => action.kind === "approve" && (action.label === KEEP_GOING_LABEL || action.label === PLANNING_ALLOW_MORE_LABEL)) || card.actions.some(action => action.kind === "reject" && action.label === PLANNING_CLOSE_TASK_LABEL));

/** What the Keep going card asks: the step amount (Code sends it only with the card, and the card shows it only to a person who may see money) and, when that amount takes the task past twice its limit, whether the viewer may answer. Malformed reads as absent. */
export interface KeepGoingFacts { moreUsd: number; needsAdmin?: { viewerMay: boolean } }
export function keepGoingOf(card: object): KeepGoingFacts | undefined {
 const flag = (card as { keepGoing?: unknown }).keepGoing;
 if (typeof flag !== "object" || flag === null) return undefined;
 const { moreUsd, needsAdmin } = flag as { moreUsd?: unknown; needsAdmin?: unknown };
 if (typeof moreUsd !== "number" || !Number.isFinite(moreUsd) || moreUsd < 0) return undefined;
 const viewer = typeof needsAdmin === "object" && needsAdmin !== null ? (needsAdmin as { viewerMay?: unknown }).viewerMay : undefined;
 return { moreUsd, ...(typeof viewer === "boolean" ? { needsAdmin: { viewerMay: viewer } } : {}) };
}
/** The task's amount would pass twice its limit, and the person the card is drawn for is not a company owner or admin: they may close the task or ask one; they may not keep going. */
export const viewerMayNotKeepGoing = (card: object): boolean => keepGoingOf(card)?.needsAdmin?.viewerMay === false;
/** The plain line for that person. */
export const keepGoingNeedsAdminLine = (): string => KEEP_GOING_NEEDS_ADMIN_WORDS;

/** The card's own flag (Code #1833): present on a plan only an owner or admin approves, with whether the person it is drawn for may. Anything but `{ viewerMay: boolean }` reads as absent. */
const needsAdminOf = (card: object): { viewerMay: boolean } | undefined => {
 const flag = (card as { needsAdmin?: unknown }).needsAdmin;
 return typeof flag === "object" && flag !== null && typeof (flag as { viewerMay?: unknown }).viewerMay === "boolean" ? { viewerMay: (flag as { viewerMay: boolean }).viewerMay } : undefined;
};

/** A plan above $25 only a company owner or admin approves: the card's `needsAdmin` flag when Code serves it, else (an older Code) the chip "Who approves: A company owner or admin". */
export const planNeedsAdmin = (card: Pick<CardFacts, "kind" | "evidence">): boolean =>
 card.kind === "approve_plan" && (needsAdminOf(card) !== undefined || card.evidence.some(chip => chip.label === WHO_APPROVES_LABEL && chip.value === WHO_APPROVES_ADMIN_VALUE));

/**
 * Whether the person the card is drawn for may not approve it. With `needsAdmin` Code says so directly (`viewerMay: false`), on a HIGH plan too. Without it (an older Code) it is read from the chip and the missing Approve:
 * a plan that needs an owner or admin and carries no Approve; a HIGH plan carries no Approve for anyone, so there a person who may not is not told apart, and the server refuses them in words (`PLAN_NEEDS_ADMIN_WORDS`).
 */
export const viewerMayNotApprovePlan = (card: Pick<CardFacts, "kind" | "evidence" | "actions" | "risk">): boolean => {
 if (card.kind !== "approve_plan") return false;
 const flag = needsAdminOf(card);
 if (flag !== undefined) return !flag.viewerMay;
 return planNeedsAdmin(card) && card.risk !== "high" && !card.actions.some(action => action.kind === "approve");
};

/** The plain line for a person who may not approve it: an owner or admin must. The figure is named only on a card that shows money. */
export const planNeedsAdminLine = (card: Pick<CardFacts, "next">): string => planNeedsAdminWords(card.next.costUsd !== undefined);
