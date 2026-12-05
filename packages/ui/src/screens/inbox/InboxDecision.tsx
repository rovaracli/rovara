import { DecisionCard } from "../../design/DecisionCard.js";
import type { ReadDecision } from "../../api/decisions.js";
import { afterDecision, useDecisionActions, type DecidedOutcome } from "../home/NeedsYou.js";

/**
 * The Inbox preview's decision (Batch 1204Y): the very card Home and the task page's Now bar draw, with its Approve and Request changes, so a person can decide without opening the task. It is its own chunk (the card and its
 * actions) so the Inbox list does not load them until a row with a decision is opened. A high-risk card keeps its one link ("Open to decide"), as everywhere outside the task page.
 */
export default function InboxDecision({ decision, onDecided }: { decision: ReadDecision; onDecided: (outcome: DecidedOutcome) => void }) {
 const actionsFor = useDecisionActions();
 return <div data-qp-decision="" data-testid="inbox-decision"><DecisionCard key={decision.card.id} decision={decision} actions={afterDecision(actionsFor(decision), onDecided)} /></div>;
}
