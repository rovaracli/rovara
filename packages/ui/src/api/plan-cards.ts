// What a decision card says of the two cards the 2026-12-03 pricing decisions added (Rovara Code PR 1832), and of "Keep going?" that replaced the planning card (owner decision 2026-12-06, Code PR 1923). Code puts the facts in the card's own fixed words and actions (an older Code) or in its optional `needsAdmin` field (Code #1833), so both are read.
import { KEEP_GOING_LABEL, KEEP_GOING_LIMIT_LABEL, KEEP_GOING_TITLE, PLANNING_ALLOW_MORE_LABEL, PLANNING_CLOSE_TASK_LABEL, PLANNING_MORE_TITLE, WHO_APPROVES_ADMIN_VALUE, WHO_APPROVES_LABEL, planNeedsAdminWords } from "@agentx/contracts/web";

interface CardFacts {
 kind: string; question: string; risk: string; next: { costUsd?: number | undefined };
 actions: ReadonlyArray<{ kind: string; label: string }>; evidence: ReadonlyArray<{ label: string; value: string }>;
}

/**
 * "Keep going?": the spend card of a task that reached its limit (Code PR 1923). Code sends it as an ordinary `approve_spend` card with fixed words: the question opens "Keep going?", the buttons are Keep going and Close task, and
 * the chips say "Task limit: Reached; $5.00 more asked" and, when Rovara could not read the limit, "Task limit: Not readable just now". A card from an older Code (before that PR) is the same decision under the planning title ("Planning needs more than expected",
 * Allow more); it is read the same way so a Cloud released before Code still draws it.
 */
export const isKeepGoingCard = (card: Pick<CardFacts, "kind" | "question" | "actions"> & Partial<Pick<CardFacts, "evidence">>): boolean =>
 card.kind === "approve_spend" && (keepGoingOf(card) !== undefined || card.question.startsWith(KEEP_GOING_TITLE) || card.question.startsWith(PLANNING_MORE_TITLE)
  || card.actions.some(action => action.kind === "approve" && (action.label === KEEP_GOING_LABEL || action.label === PLANNING_ALLOW_MORE_LABEL)) || card.actions.some(action => action.kind === "reject" && action.label === PLANNING_CLOSE_TASK_LABEL));

/**
 * What the Keep going card says beyond its words (Code PR 1935). `moreUsd` is the amount asked (Code sends it only to a person who may see money; 0 when nothing can be added). `noRoom` is set when the company's limit for one
 * task leaves nothing to add: the card has Close task and no Keep going. `unreadable` is set when Rovara could not read the task's limit just now: the card has Close task and no Keep going, and the person can check again.
 * Only the task's owner and its People co-owners answer the card (Code decides); an admin who is not on the task has no card. Everything is optional: a card that carries none of it is the plain card.
 */
export interface KeepGoingFacts { moreUsd?: number; noRoom?: boolean; unreadable?: boolean }
const chipOf = (card: object, label: string): { value: string } | undefined => {
 const chips: unknown = (card as { evidence?: unknown }).evidence;
 if (!Array.isArray(chips)) return undefined;
 const found = (chips as unknown[]).find((chip) => typeof chip === "object" && chip !== null && (chip as { label?: unknown }).label === label && typeof (chip as { value?: unknown }).value === "string");
 return found === undefined ? undefined : { value: (found as { value: string }).value };
};
/** What the task-limit chip says when Rovara could not read the limit (Code PR 1935): the card then offers no Keep going. */
export const KEEP_GOING_UNREADABLE_CHIP = "Not readable just now";
export function keepGoingOf(card: object): KeepGoingFacts | undefined {
 const flag = (card as { keepGoing?: unknown }).keepGoing;
 if (typeof flag === "object" && flag !== null) {
  const { moreUsd, noRoom, unreadable } = flag as { moreUsd?: unknown; noRoom?: unknown; unreadable?: unknown };
  if (typeof moreUsd !== "number" || !Number.isFinite(moreUsd) || moreUsd < 0) return undefined;
  return { moreUsd, ...(noRoom === true ? { noRoom: true } : {}), ...(unreadable === true ? { unreadable: true } : {}) };
 }
 // Code's own card: the limit chip says "Reached" (the ordinary spend card's says "Blocked"), or "Not readable just now" when the limit could not be read.
 const limit = chipOf(card, KEEP_GOING_LIMIT_LABEL), reached = limit !== undefined && limit.value.startsWith("Reached"), unreadable = limit?.value === KEEP_GOING_UNREADABLE_CHIP;
 if (!reached && !unreadable) return undefined;
 const amount = limit === undefined ? null : /\$([\d,]+(?:\.\d{1,2})?) more/u.exec(limit.value);
 const moreUsd = amount === null ? undefined : Number(amount[1]!.replace(/,/gu, ""));
 return { ...(moreUsd !== undefined && Number.isFinite(moreUsd) ? { moreUsd } : {}), ...(unreadable ? { unreadable: true } : {}) };
}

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
