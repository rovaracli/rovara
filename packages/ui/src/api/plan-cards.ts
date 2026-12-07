// What a decision card says of the two cards the 2026-12-03 pricing decisions added (Rovara Code PR 1832), and of "Keep going?" that replaced the planning card (owner decision 2026-12-06, Code PR 1923). Code puts the facts in the card's own fixed words and actions (an older Code) or in its optional `needsAdmin` field (Code #1833), so both are read.
import { KEEP_GOING_ADMIN_MAY_WORDS, KEEP_GOING_LABEL, KEEP_GOING_LIMIT_LABEL, KEEP_GOING_NEEDS_ADMIN_WORDS, KEEP_GOING_TITLE, KEEP_GOING_WHO_ANSWERS_LABEL, PLANNING_ALLOW_MORE_LABEL, PLANNING_CLOSE_TASK_LABEL, PLANNING_MORE_TITLE, WHO_APPROVES_ADMIN_VALUE, WHO_APPROVES_LABEL, planNeedsAdminWords } from "@agentx/contracts/web";

interface CardFacts {
 kind: string; question: string; risk: string; next: { costUsd?: number | undefined };
 actions: ReadonlyArray<{ kind: string; label: string }>; evidence: ReadonlyArray<{ label: string; value: string }>;
}

/**
 * "Keep going?": the spend card of a task that reached its limit (Code PR 1923). Code sends it as an ordinary `approve_spend` card with fixed words: the question opens "Keep going?", the buttons are Keep going and Close task, and
 * the chips say "Task limit: Reached; $5.00 more asked" and, past twice the limit, "Who answers". A card from an older Code (before that PR) is the same decision under the planning title ("Planning needs more than expected",
 * Allow more); it is read the same way so a Cloud released before Code still draws it.
 */
export const isKeepGoingCard = (card: Pick<CardFacts, "kind" | "question" | "actions"> & Partial<Pick<CardFacts, "evidence">>): boolean =>
 card.kind === "approve_spend" && (keepGoingOf(card) !== undefined || card.question.startsWith(KEEP_GOING_TITLE) || card.question.startsWith(PLANNING_MORE_TITLE)
  || card.actions.some(action => action.kind === "approve" && (action.label === KEEP_GOING_LABEL || action.label === PLANNING_ALLOW_MORE_LABEL)) || card.actions.some(action => action.kind === "reject" && action.label === PLANNING_CLOSE_TASK_LABEL));

/**
 * What the Keep going card says beyond its words. `moreUsd` is the amount asked (Code sends it only to a person who may see money). `needsAdmin` is present when the amount would take the task past twice its limit, and then
 * `viewerMay` says whether the person the card is drawn for may answer: a company owner, a company admin or the project's admin (who need not own the task). Code says it with the "Who answers" chip and by leaving Keep going
 * off the card of anyone who may not; a `keepGoing` member on the card (a Code that sends one) is read first. Everything is optional: a card that carries none of it is the plain card.
 */
export interface KeepGoingFacts { moreUsd?: number; needsAdmin?: { viewerMay: boolean } }
const chipOf = (card: object, label: string): { value: string } | undefined => {
 const chips: unknown = (card as { evidence?: unknown }).evidence;
 if (!Array.isArray(chips)) return undefined;
 const found = (chips as unknown[]).find((chip) => typeof chip === "object" && chip !== null && (chip as { label?: unknown }).label === label && typeof (chip as { value?: unknown }).value === "string");
 return found === undefined ? undefined : { value: (found as { value: string }).value };
};
const hasApprove = (card: object): boolean => { const actions = (card as { actions?: unknown }).actions; return Array.isArray(actions) && actions.some((action: unknown) => typeof action === "object" && action !== null && (action as { kind?: unknown }).kind === "approve"); };
export function keepGoingOf(card: object): KeepGoingFacts | undefined {
 const flag = (card as { keepGoing?: unknown }).keepGoing;
 if (typeof flag === "object" && flag !== null) {
  const { moreUsd, needsAdmin } = flag as { moreUsd?: unknown; needsAdmin?: unknown };
  if (typeof moreUsd !== "number" || !Number.isFinite(moreUsd) || moreUsd < 0) return undefined;
  const viewer = typeof needsAdmin === "object" && needsAdmin !== null ? (needsAdmin as { viewerMay?: unknown }).viewerMay : undefined;
  return { moreUsd, ...(typeof viewer === "boolean" ? { needsAdmin: { viewerMay: viewer } } : {}) };
 }
 // Code's own card: the limit chip says "Reached" (the ordinary spend card's says "Blocked"), and "Who answers" marks the amount that needs an admin.
 const limit = chipOf(card, KEEP_GOING_LIMIT_LABEL), reached = limit !== undefined && limit.value.startsWith("Reached"), who = chipOf(card, KEEP_GOING_WHO_ANSWERS_LABEL);
 if (!reached && who === undefined) return undefined;
 const amount = limit === undefined ? null : /\$([\d,]+(?:\.\d{1,2})?) more/u.exec(limit.value);
 const moreUsd = amount === null ? undefined : Number(amount[1]!.replace(/,/gu, ""));
 return { ...(moreUsd !== undefined && Number.isFinite(moreUsd) ? { moreUsd } : {}), ...(who === undefined ? {} : { needsAdmin: { viewerMay: hasApprove(card) } }) };
}
/** The task's amount would pass twice its limit, and the person the card is drawn for may not answer: they may ask an admin, or close the task if it is theirs; they may not keep going. */
export const viewerMayNotKeepGoing = (card: object): boolean => keepGoingOf(card)?.needsAdmin?.viewerMay === false;
/** The amount would pass twice the limit and the person the card is drawn for may answer it: a company owner, a company admin or the project's admin, whoever owns the task. */
export const viewerMayKeepGoingBeyond = (card: object): boolean => keepGoingOf(card)?.needsAdmin?.viewerMay === true;
/** The plain line for the person who may not. */
export const keepGoingNeedsAdminLine = (): string => KEEP_GOING_NEEDS_ADMIN_WORDS;
/** The plain line for the admin who may. */
export const keepGoingAdminMayLine = (): string => KEEP_GOING_ADMIN_MAY_WORDS;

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
