import { Group, Text } from "@mantine/core";
import { useTaskPagePolicy } from "../screens/session/task-page-policy.js";
import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { Link, useLocation } from "react-router";
import { DECISION_CHANGES_REASON_MAX, DECISION_FOCUS_PARAM, DECISION_LABELS, DECISION_REJECT_REASONS, KEEP_GOING_TITLE, PLANNING_CLOSE_TASK_LABEL, PLANNING_MORE_TITLE, PLAN_NEEDS_ADMIN_WORDS, type DecisionRejectReason, type DecisionTabId } from "@agentx/contracts/web";
import { useAppHost } from "../host.js";
import { ApiError } from "../api/errors.js";
import { APPROVAL_NOT_RECEIVED_WORDS, DECISION_NOT_RECEIVED_WORDS, decidedOnItsCard, decisionOpenTarget, mayApproveHere, mayApproveOnTaskPage, mayRequestChangesHere, mayRequestChangesOnTaskPage, type DecisionResult, type ReadDecision } from "../api/decisions.js";
import { isKeepGoingCard, keepGoingOf, planNeedsAdmin, planNeedsAdminLine, viewerMayNotApprovePlan } from "../api/plan-cards.js";
import { approveExtras, approveWaitsForLeftOut, approveWaitsForLimit, cleanChangesReason, initialPick, requestChangesCommentIds, runLimitOf, type ApproveExtras, type PlanPick } from "../api/plan-pick.js";
import { PlanChoices } from "./PlanChoices.js";
import { APPROVE_REASON_HINT, cleanApproveReason, openBlockersOnCard } from "./design-review-card.js";
import { Button } from "./Button.js";
import { DecisionFrame } from "./DecisionFrame.js";
import { DecisionDetailsButton } from "./DecisionDetails.js";
import { Tabs } from "./Tabs.js";
import { EvalResult, type EvalResultProps } from "./EvalResult.js";
import { VisibleText } from "./VisibleText.js";
import { PlanFeatureLine } from "./PlanFeatureLine.js";
import { nextWords } from "../text/task-words.js";
import { DecisionProblems, RISK_REASONS_TITLE, isRealReason } from "./DecisionProblems.js";
import { planCheckPointsOf } from "./plan-check-points.js";
import { TaskMark } from "../screens/session/task-marks.js";
import { useRegisterTaskPlanNoteSlot, useRegisterTaskChip } from "../screens/session/task-slots.js";
import { TalkLadder } from "../screens/session/TalkParts.js";
import { clockTime } from "../screens/session/task-time.js";
import { PlanChangeTable, type PlanChangeFrameFacts } from "../screens/session/PlanChangeFrame.js";
import { useBelowTheFold } from "../screens/session/below-the-fold.js";

type Confirming = { url: string; merging: ReadonlyArray<{ repositoryId: string; number: number; baseBranch: string }> };
/** "Merge #7 into main?"; with several pull requests each is named by its repository: "Merge payments #7 into main and billing #8 into develop?". */
export function mergeQuestion(merging: Confirming["merging"]): string {
 const parts = merging.map(pull => (merging.length > 1 ? pull.repositoryId + " " : "") + "#" + String(pull.number) + " into " + pull.baseBranch);
 return "Merge " + (parts.length > 1 ? parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1]! : parts[0]!) + "? This can't be undone from Rovara.";
}
/** The recommended action in words a person says: the card's "open" action reads "Look before you approve" (G1204-159); any other action reads as it is. */
/** The reason Request changes sends when the person wrote none and sends back their ticked comments alone (Code needs one plain line). */
export const COMMENTS_ONLY_REASON = "See the comments on the plan.";
export const recommendedWords = (action: string): string => action === "open" ? "Look before you approve" : action;
/** What the card says when the server could not record that the evidence was opened: the person opens it again; no approval was sent. */
export const EVIDENCE_NOT_RECORDED_WORDS = "Rovara couldn't record that you opened the evidence. Close it and open it again to approve.";
const RISK_WORDS: Record<string, string> = { low: "Low risk", medium: "Medium risk", high: "High risk" };
const STATE_WORDS: Record<string, string> = { good: "", warning: " (check this)", bad: " (problem)", unknown: "" };
const REASON_WORDS: Record<DecisionRejectReason, string> = { wrong_problem: "Wrong problem", wrong_approach: "Wrong approach", too_big: "Too big", missing_test: "Missing test", not_now: "Not now", other: "Other" };
/** A swipe right this far (and mostly sideways) approves a LOW card on a phone. The buttons always work; the swipe is a shortcut and never exists above low. */
export const SWIPE_APPROVE_PX = 120;

/** The instant a decision was sent, read when the person acts (an event), never while the card renders. */
const decidedAt = (): number => Date.now();
type SettledOutcome = "approved" | "rejected" | "changes_requested";
/** What the card says once the person has decided it: who, when, and what Rovara does next. The card has no buttons left to press. */
export function settledWords(kind: ReadDecision["card"]["kind"], outcome: SettledOutcome, at: number): { title: string; next: string } {
 const time = clockTime(at), when = time === undefined ? "" : " at " + time;
 if (outcome === "approved") return { title: "Approved by you" + when, next: kind === "approve_plan" ? "Rovara is starting the build." : "Rovara goes on from here." };
 if (outcome === "rejected") return { title: "Declined by you" + when, next: "Rovara goes on from here." };
 return { title: "Changes requested by you" + when, next: "Sent back for changes. Rovara goes on from here." };
}

/** The card once decided: who, when and what Rovara does next. Also what a page keeps in the card's place after the list stops carrying it, so the receipt does not vanish with the card. */
export function DecisionReceipt({ card, outcome, at, inPane = false, frameProps }: { card: ReadDecision["card"]; outcome: SettledOutcome; at: number; inPane?: boolean; frameProps?: Record<string, unknown> }) {
 const words = settledWords(card.kind, outcome, at);
 return <DecisionFrame as="section" headingLevel={inPane ? 3 : 2} title={words.title} aria-label="Your decision" aria-labelledby={undefined} actions={null} data-risk={card.risk} data-kind={card.kind} data-testid="decision-settled" {...frameProps}>
  <p role="status">{words.next}</p>
 </DecisionFrame>;
}

export interface DecisionCardActions {
 /** Records on the server that the evidence of what was SHOWN (the decision's digest) was opened; resolves when it is recorded. */
 onOpenEvidence(tab?: DecisionTabId): Promise<void>;
 /** `reason` is the one plain line an approve_design card with an open blocker asks for (owner Q8); it is sent only there. */
 onApprove(tab?: DecisionTabId, reason?: string, extras?: ApproveExtras): Promise<DecisionResult>;
 /** Checks a previously unknown approval with a later read and never sends another write. */
 onCheckApproval?(): Promise<"resolved" | "not_received" | "not_received_other" | "in_flight" | "unknown">;
 onHasUnknownApproval?(): Promise<boolean>;
 /** The current identity read was refused; write controls stay hidden across card remounts. */
 onAuthorityRefused?(): boolean;
 onApprovalStorageChange?(key: string): Promise<boolean | undefined>;
 /** Request changes on a plan, requirements or design card: the reason and the open comments sent back (absent where the page cannot send it). */
 onRequestChanges?(reason: string, includedCommentIds?: readonly string[]): Promise<DecisionResult>;
 onReject(reason: DecisionRejectReason): Promise<DecisionResult>;
 /** The server said what was shown is out of date: load the cards again. */
 onStale(): void;
 /** A choice on a design review's cost card (raise the limit, run a lower tier, run it unpriced, skip): the card's own action. */
 onChoose?(action: ReadDecision["card"]["actions"][number]): Promise<void>;
 /** On an approve_plan card: the Design first action and whether the task's plan may need design (a hint, never automatic: owner Q4). */
 design?: { hint: boolean; onDesignFirst(): Promise<void> };
}

/**
 * What the Work page's task pane adds to a card (Hybrid 1): with it the card is drawn as "Your decision" (a summary, the facts as label and value lines, the card's own
 * action words), never as a Home card. `answers` are the options of the question the card asks (answered by `onAnswer`); `evalResult` is the failed eval of a
 * check that failed twice; `quickChange` shows the "Merge by itself" box, which waits for a route on Code and so is shown off.
 */
export interface DecisionPane {
 answers?: { options: ReadonlyArray<{ id: string; label: string }>; onAnswer(optionId: string): Promise<void> } | undefined;
 evalResult?: EvalResultProps | undefined;
 quickChange?: boolean | undefined;
 /** The plan's own one-line outcome (the task page draws it as the plan decision's lead). */
 outcome?: string | undefined;
 /** A plan card beside a delivered instruction: the page draws the plan-change frame (what changed is held; only served facts are shown). */
 planChange?: PlanChangeFrameFacts | undefined;
}
const PANE_HEADINGS: Record<string, string> = { answer_question: "Question for you", choose_checks: "A check failed twice", approve_spend: "Spend request" };

/**
 * A design card whose design names no files reads "Files named: 0 files", which looks like an empty design. The count comes from Rovara Code's card (Cloud only shows it): where it is zero the line says so in neutral words.
 * Everything else is shown as it was served.
 */
export function chipWords(chip: ReadDecision["card"]["evidence"][number]): { label: string; value: string } {
 // Code counts "claims"; a person reads requirements (G1204-132).
 const claims = /^requirements$/iu.test(chip.label.trim()) ? /^(\d+) claims?$/iu.exec(chip.value.trim()) : null;
 if (claims !== null) return { label: chip.label, value: claims[1] + (claims[1] === "1" ? " requirement" : " requirements") };
 return /^files named$/iu.test(chip.label.trim()) && /^0 files?$/iu.test(chip.value.trim()) ? { label: "Files", value: "No files named yet" } : { label: chip.label, value: chip.value };
}
/** One evidence chip as one short phrase: "Proof 4/4", "CI passing", "4 requirements", "1 file". The label is not said twice ("Requirements: 4 requirements"). */
export function factWords(chip: ReadDecision["card"]["evidence"][number]): string {
 const { label, value } = chipWords(chip), tail = STATE_WORDS[chip.state] ?? "";
 const proof = /^(\d+) proven(?: or passed)?, (\d+) failed, (\d+) not tested/iu.exec(value.trim());
 if (/^proof$/iu.test(label.trim()) && proof !== null) { const [, proven, failed, untested] = proof, total = Number(proven) + Number(failed) + Number(untested); return "Proof " + String(proven) + "/" + String(total) + (Number(failed) > 0 ? " (" + String(failed) + " failed)" : "") + tail; }
 const named = label.trim().replace(/ named$/iu, ""), singular = named.toLowerCase().replace(/s$/u, "");
 return (singular !== "" && value.toLowerCase().includes(singular) ? value : named + " " + value) + tail;
}
/** The card's key facts on one line, the risk last ("Proof 4/4 · CI passing · Low risk"). */
export function InlineFacts({ chips, risk }: { chips: ReadDecision["card"]["evidence"]; risk: string }) {
 const facts = [...chips.filter(chip => !/^risk$/iu.test(chip.label.trim())).map(factWords), RISK_WORDS[risk] ?? "Risk unknown"];
 return <p data-decision-facts="">{facts.join(" \u00b7 ")}</p>;
}
function Chips({ chips }: { chips: ReadDecision["card"]["evidence"] }) {
 if (chips.length === 0) return null;
 return <dl className="rv-decision-evidence">{chips.map((chip, index) => { const words = chipWords(chip);return <div key={index} data-state={chip.state}><dt><VisibleText text={words.label} /></dt><dd><VisibleText text={words.value + (STATE_WORDS[chip.state] ?? "")} /></dd></div>; })}</dl>;
}

/**
 * One decision, with its evidence on the front. Friction follows the card's own flags, which the SERVER also enforces:
 * low: Approve is one tap (or a swipe on a phone); medium: Approve stays disabled until the evidence panel (the detail the front does not carry) was opened and the server recorded it for THIS digest;
 * high: no Approve on a list (only "Open to decide", which opens the task); on the task page a high plan, requirements or design card is decided on its card like a medium one (Code's `highOnCard`): Approve waits for the evidence to be
 * opened and recorded, never swipes and is never pinned. Any other high card is only opened.
 * What was opened is remembered by digest, so a changed card must be opened again; a stale answer from the server clears it and loads the cards again.
 * Nothing here approves several cards: a card has one approve button (one per tab on a Full pair, each a separate approval).
 */
export function DecisionCard({ decision, actions, pane, context, compact = false, openLink = true }: { decision: ReadDecision; actions: DecisionCardActions; pane?: DecisionPane | undefined; /** What the page adds inside the card, under its question and above its buttons (the design, the claims, the cost). */ context?: ReactNode; /** The task page's Now bar: a bar, not a card. The question, one line of reason, the key facts on one line and the buttons; the rest is behind "Open the details". */ compact?: boolean; /** False where the page beside the card already has its own "Open task" button (the Inbox preview): the card then has one way to the task, not two. */ openLink?: boolean }) {
 const page = useTaskPagePolicy();
 const { card, tabs, details, digest } = decision, host = useAppHost(), actionsRef = useRef(actions);
 useEffect(() => { actionsRef.current = actions; }, [actions]);
 const registerPlanNote = useRegisterTaskPlanNoteSlot();
 const [actionRow, setActionRow] = useState<HTMLElement | null>(null);
 const rowBelowFold = useBelowTheFold(actionRow);
 const registerChip = useRegisterTaskChip();
 const [busy, setBusy] = useState(false), [pending, setPending] = useState<string>(), [error, setError] = useState<string>(), [unconfirmed, setApprovalUnknown] = useState(false), [authorityRefused, setAuthorityRefused] = useState(() => actions.onAuthorityRefused?.() === true), [opened, setOpened] = useState<Record<string, string>>({}), [tab, setTab] = useState<DecisionTabId>("requirements");
 // The press itself saves its request (the lock) while it is sent, and that save reads as "an earlier approval is unconfirmed". While THIS card is sending, that is the press in flight, not an unknown one:
 // the card keeps its buttons and Approve says "Approving…" (G1204-105). The raw state still follows every save, so once the press ends the card is exactly what it was.
 const approvalUnknown = unconfirmed && !(busy && pending === "approve");
 const [closeAsking, setCloseAsking] = useState(false), [recordingEvidence, setRecordingEvidence] = useState(false);
 const [note, setNote] = useState<ReactNode>(null), [confirming, setConfirming] = useState<Confirming>(), [reason, setReason] = useState(""), [changes, setChanges] = useState(""), [changesOpen, setChangesOpen] = useState(false);
 // What this person decided on this version of the card, kept here so the card settles at once, before Code's next read stops listing it, and cannot be decided twice. A changed card (new digest) is a new decision.
 const [settled, setSettled] = useState<{ digest: string; outcome: SettledOutcome; at: number }>();
 useEffect(() => {
  let active = true;
  void actionsRef.current.onHasUnknownApproval?.().then(value => { if (active) { setApprovalUnknown(value);setError(value ? "Rovara didn't confirm this yet. Check this decision before trying again." : undefined); } }).catch(() => undefined);
  const onStorage = (event: StorageEvent) => {
   if (event.key === null || !event.key.startsWith("rv:decision-approval:")) return;
   void actionsRef.current.onApprovalStorageChange?.(event.key).then(value => {
    if (!active || value === undefined) return;
    setApprovalUnknown(value);
    setError(value ? "Rovara didn't confirm this yet. Check this decision before trying again." : undefined);
   }).catch(() => undefined);
  };
  const onTaskAction = () => { void actionsRef.current.onHasUnknownApproval?.().then(value => { if (active) setApprovalUnknown(value); }).catch(() => undefined); };
  window.addEventListener("rovara-task-action", onTaskAction);
  const onAuthorityRefused = () => { if (actionsRef.current.onAuthorityRefused?.() === true) setAuthorityRefused(true); };
  window.addEventListener("storage", onStorage);
  window.addEventListener("rovara:decision-authority-refused", onAuthorityRefused);
  return () => { active = false;window.removeEventListener("rovara-task-action", onTaskAction);window.removeEventListener("storage", onStorage);window.removeEventListener("rovara:decision-authority-refused", onAuthorityRefused); };
 }, [card.id]);
 // What the person picked on a plan card belongs to the digest it was picked on: a changed card starts again from Rovara's recommendations.
 const [picked, setPicked] = useState<{ digest: string; pick: PlanPick }>(() => ({ digest, pick: initialPick(decision.choices) }));
 const pick = picked.digest === digest ? picked.pick : initialPick(decision.choices);
 const setPick = (next: PlanPick) => setPicked({ digest, pick: next });
 const sentUnconfirmed = approvalUnknown && card.kind === "approve_plan" && page !== undefined;
 // A plan approval that was sent but not confirmed is not "Needs you" any more: the page header says Checking while the card is the receipt.
 useEffect(() => { if (!sentUnconfirmed || registerChip === undefined) return;registerChip("checking");return () => { registerChip(undefined); }; }, [sentUnconfirmed, registerChip]);
 const touch = useRef<{ x: number; y: number } | undefined>(undefined);
 const target = decisionOpenTarget(card, host.origin);
 // A high coding plan, requirements or design document is decided on its card on the task page (see `decidedOnItsCard`); everywhere else a high card only opens the task.
 const onCard = page !== undefined && decidedOnItsCard(card), highOnList = card.risk === "high" && !onCard;
 const canApprove = onCard ? mayApproveOnTaskPage(card) : mayApproveHere(card);
 // The Keep going card (Keep going / Close task, Code PR 1923) and a plan only a company owner or admin approves (Code PR 1832): both are read from the card's own fixed words and fields.
 const planning = isKeepGoingCard(card), adminOnly = planNeedsAdmin(card), unreadableLimit = planning && keepGoingOf(card)?.unreadable === true;
 const adminLine = viewerMayNotApprovePlan(card) ? <Text size="sm" c="dimmed" role="status" data-testid="plan-needs-admin"><VisibleText text={planNeedsAdminLine(card)} /></Text> : null;
 // A limit Rovara could not read (Code PR 1935): the card has no Keep going, only Close task; Check again reads the cards (and so the limit) again.
 const checkAgain = unreadableLimit && !authorityRefused && <Button variant="primary" onClick={() => { actions.onStale(); }}>Check again</Button>;
 // `?decision=<card id>` on the task page names this card: it is scrolled into view and marked.
 const focused = new URLSearchParams(useLocation().search).get(DECISION_FOCUS_PARAM) === card.id, frameId = "decision-" + card.id.replace(/[^A-Za-z0-9_-]/gu, "_");
 useEffect(() => { const frame = focused ? document.getElementById(frameId) : null; if (frame !== null && typeof frame.scrollIntoView === "function") frame.scrollIntoView({ block: "center" }); }, [focused, frameId]);
 const focusProps = { id: frameId, ...(focused ? { "data-focused": "true", style: { outline: "2px solid currentColor", outlineOffset: 2 } } : {}) };
 // The plan check's problems in plain words, when Code names them on the plan card (`planPoints`; nothing until it does).
 const pointsOnCard = card.kind === "approve_plan" ? planCheckPointsOf(card) : [];
 const planExtras = decision.choices !== undefined || runLimitOf(card) !== undefined;
 const canRequestChanges = (onCard ? mayRequestChangesOnTaskPage(card) : mayRequestChangesHere(card)) && actions.onRequestChanges !== undefined;
 const canReject = card.actions.some(action => action.kind === "reject") && card.risk !== "high" && (page === undefined || card.kind === "fix_setup");
 const faceDrawsReasons = pane !== undefined && page !== undefined && card.kind === "approve_plan" && tabs === undefined;
 const needsEvidence = card.friction.expandEvidenceFirst && (card.risk === "medium" || onCard) && !decision.detailsUnreadable;
 const evidenceError = decision.detailsUnreadable && <p role="alert">The exact test evidence could not be read. Refresh before marking tests as already failing.</p>;
 const activeTab = tabs === undefined ? undefined : tab;
 // The requirements are approved before the design: the design tab's Approve waits for them.
 const designBlocked = (which: DecisionTabId | undefined) => which === "design" && tabs?.some(item => item.id === "requirements" && !item.approved) === true;
 const isOpened = (which: DecisionTabId | undefined) => opened[which ?? "card"] === digest;
 async function run(work: () => Promise<void>, evidence = false, key?: string) {
  // Recording that the evidence was opened is not an action on the decision: it never turns every button busy, so an Approve pressed just after it is not swallowed by a spinner it did not cause.
  if (evidence ? recordingEvidence : busy) return;
  if (evidence) setRecordingEvidence(true); else { setBusy(true);setPending(key); }
  setError(undefined);setNote(null);setConfirming(undefined);
  try { await work(); } catch (failure) {
  // Opening the evidence is not an approval: a failure to record it is its own plain error, and never turns Approve into Check.
  if (evidence && failure instanceof ApiError && failure.code === "APPROVAL_UNKNOWN") setError(EVIDENCE_NOT_RECORDED_WORDS);
  else if (failure instanceof ApiError && failure.code === "APPROVAL_UNKNOWN") { setApprovalUnknown(true);setError(failure.message); }
  else if (failure instanceof ApiError && failure.code === "IDENTITY_UNREAD") { setAuthorityRefused(true);setError(failure.message); }
   else if (failure instanceof ApiError && failure.code === "CHANGE_STALE") { setOpened({});actions.onStale();setError(failure.message); }
   else if (adminOnly && failure instanceof ApiError && (failure.code === "FORBIDDEN" || failure.status === 403)) setError(PLAN_NEEDS_ADMIN_WORDS);
   else setError(failure instanceof Error && failure.message !== "" ? failure.message : "Couldn't complete this. Try again.");
  } finally { if (evidence) setRecordingEvidence(false); else { setBusy(false);setPending(undefined); } }
 }
 const settle = (result: DecisionResult) => {
  // A card with tabs is several approvals (requirements, then design): it stays for the next one; the page that holds it reads the cards again.
  if (result.kind === "decided") { if (tabs === undefined) setSettled({ digest, outcome: result.outcome, at: decidedAt() });return; }
  // A merge always asks once more, naming what it merges and where (WEB-1); only Confirm goes on to the confirmation page.
  if (result.confirmUrl !== undefined && result.merging !== undefined && result.merging.length > 0) { setConfirming({ url: result.confirmUrl, merging: result.merging });return; }
  if (result.confirmUrl !== undefined) { const url = result.confirmUrl;setNote(<p role="status">Nothing is decided yet. <Button variant="quiet" onClick={() => host.openExternal(url)}>Confirm on the next page</Button></p>); }
  else setNote(<p role="status">Nothing is decided yet. Open the decision to confirm it.</p>);
 };
 const open = (which: DecisionTabId | undefined) => run(async () => { await actions.onOpenEvidence(which);setOpened(current => ({ ...current, [which ?? "card"]: digest })); }, true);
 /** An approve_design card with an open blocker asks for one plain line before it approves (owner Q8). On a card with tabs the line belongs to the design tab. */
 const blockers = (which: DecisionTabId | undefined) => card.kind === "approve_design" || which === "design" ? openBlockersOnCard(which === undefined ? card.evidence : tabs?.find(item => item.id === which)?.evidence ?? card.evidence) : 0;
 const reasonOf = (which: DecisionTabId | undefined) => blockers(which) > 0 ? cleanApproveReason(reason) : undefined;
 const approve = (which: DecisionTabId | undefined) => run(async () => {
  // The plan fields go only when there are some (so a plain card's approve is exactly what it was).
  const extras = planExtras ? approveExtras(card, decision.choices, pick) : {};
  settle(Object.keys(extras).length === 0 ? await actions.onApprove(which, reasonOf(which)) : await actions.onApprove(which, reasonOf(which), extras));
 }, false, "approve");
 const checkApproval = () => run(async () => {
  if (actions.onCheckApproval === undefined) throw new ApiError(409, "APPROVAL_UNKNOWN", "The earlier approval remains locked. Try Check again.");
  const result = await actions.onCheckApproval();
  if (result === "in_flight") throw new ApiError(409, "APPROVAL_UNKNOWN", "Rovara may still be receiving this. Check again in a minute.");
  if (result === "unknown") throw new ApiError(409, "APPROVAL_UNKNOWN", "Rovara couldn't confirm the earlier approval. It remains locked.");
  if (result !== "resolved") { setApprovalUnknown(false);setError(undefined);setNote(<p role="status">{result === "not_received" ? APPROVAL_NOT_RECEIVED_WORDS : DECISION_NOT_RECEIVED_WORDS}</p>);return; }
  setApprovalUnknown(false);setNote(<p role="status">Rovara's latest read shows this decision is no longer pending.</p>);
 }, false, "check");
 const sendBack = () => run(async () => {
  const ids = requestChangesCommentIds(decision.choices, pick, card), reasonText = cleanChangesReason(changes) ?? (ids === undefined ? undefined : COMMENTS_ONLY_REASON);
  if (reasonText === undefined || actions.onRequestChanges === undefined) return;
  const result = await (ids === undefined ? actions.onRequestChanges(reasonText) : actions.onRequestChanges(reasonText, ids));
  if (result.kind === "decided") { setChanges("");if (tabs === undefined) setSettled({ digest, outcome: "changes_requested", at: decidedAt() });else setNote(<p role="status">Sent back for changes. Rovara goes on from here.</p>); } else settle(result);
 }, false, "send-back");
 // Close task ends the task, so it asks once (and is offered on the task page too: the card is decided where it is shown). Its reason is the fixed one Code accepts for a reject.
 const closeReason = DECISION_REJECT_REASONS.find(reason => reason === "other" && card.rejectReasons.includes(reason)) ?? DECISION_REJECT_REASONS.find(reason => card.rejectReasons.includes(reason));
 const closeTaskControl = planning && card.risk !== "high" && card.actions.some(action => action.kind === "reject") && closeReason !== undefined && !authorityRefused && (closeAsking
  ? <div role="group" aria-label="Close this task" data-testid="close-task-ask"><Text size="sm">Close this task? It stops where it is and nothing more is built.</Text><Group gap="sm">
   <Button variant="primary" busy={busy} pending={pending === "close"} pendingLabel="Closing…" disabled={approvalUnknown} onClick={() => { void run(async () => { settle(await actions.onReject(closeReason)); }, false, "close"); }}>{PLANNING_CLOSE_TASK_LABEL}</Button>
   <Button variant="secondary" onClick={() => { setCloseAsking(false); }}>Keep it</Button></Group></div>
  : <Button variant="secondary" disabled={approvalUnknown} onClick={() => { setCloseAsking(true); }}>{PLANNING_CLOSE_TASK_LABEL}</Button>);
 const rejectControl = planning ? closeTaskControl : canReject && !authorityRefused && <details className="rv-decision-reject"><summary>Not now</summary><ul>{DECISION_REJECT_REASONS.filter(reason => card.rejectReasons.includes(reason)).map(reason => <li key={reason}><Button variant="quiet" busy={busy} pending={pending === "reject:" + reason} pendingLabel="Saving…" disabled={approvalUnknown} onClick={() => { void run(async () => { settle(await actions.onReject(reason)); }, false, "reject:" + reason); }}>{REASON_WORDS[reason]}</Button></li>)}</ul></details>;
 // A plan whose open comments are ticked can be sent back with those comments alone: the reason box is then optional (G1207-289).
 const commentsAlone = requestChangesCommentIds(decision.choices, pick, card) !== undefined;
 // Request changes is a button like its neighbours (not a bare disclosure triangle); pressing it opens the box for the reason.
 const changesBox = !authorityRefused && canRequestChanges && <div className="rv-decision-changes" data-open={changesOpen || undefined}>
  <Button variant="secondary" aria-expanded={changesOpen} aria-controls={"changes-box-" + card.id} onClick={() => { setChangesOpen(open => !open); }}>{DECISION_LABELS.requestChanges}</Button>
  {changesOpen && <div id={"changes-box-" + card.id}>
   <label htmlFor={"changes-" + card.id}>{commentsAlone ? "What should change? (optional: your comments go with it)" : "What should change?"}</label><textarea id={"changes-" + card.id} rows={3} maxLength={DECISION_CHANGES_REASON_MAX} value={changes} onChange={event => setChanges(event.target.value)} />
   <Button busy={busy} pending={pending === "send-back"} pendingLabel="Sending back…" disabled={approvalUnknown || (cleanChangesReason(changes) === undefined && !commentsAlone)} onClick={() => { void sendBack(); }}>Send back for changes</Button></div>}
 </div>;
 // On the task page the card's own link names this very page (it only reloaded the card, G1204-91), so a card that is decided here opens its details beside it instead.
 const openClass = "rv-decision-open";
 const link: ReactNode = target === undefined || onCard || !openLink ? null : target.kind === "internal" ? (page !== undefined && card.risk !== "high" ? <DecisionDetailsButton decision={decision} label="Open the details" className={openClass} /> : <Link className={openClass} to={target.to}>{card.risk === "high" ? "Open to decide" : "Open the details"}</Link>) : <Button variant="quiet" onClick={() => host.openExternal(target.href)}>{card.risk === "high" ? "Open to decide" : "Open the details"}</Button>;
 const swipe = card.risk === "low" && canApprove && tabs === undefined && !planExtras && !decision.choicesUnreadable ? {
  onTouchStart: (event: TouchEvent) => { const point = event.touches[0];touch.current = point === undefined || event.touches.length !== 1 ? undefined : { x: point.clientX, y: point.clientY }; },
  onTouchEnd: (event: TouchEvent) => {
   const start = touch.current, end = event.changedTouches[0];touch.current = undefined;
   if (start !== undefined && end !== undefined && end.clientX - start.x >= SWIPE_APPROVE_PX && Math.abs(end.clientY - start.y) < (end.clientX - start.x) / 2) void approve(undefined);
  },
 } : {};
 const evidencePanel = (which: DecisionTabId | undefined) => {
  // The plan card's face already lists the risk reasons and the plan check's problems: the panel does not draw them a second time under the same heading.
  const groups = details.filter(group => group.tab === which && !(faceDrawsReasons && group.title === RISK_REASONS_TITLE));
  return <details className="rv-decision-panel" onToggle={event => { if ((event.currentTarget).open && needsEvidence && !isOpened(which)) void open(which); }}>
   <summary>{needsEvidence ? (onCard ? "Open the evidence" : "Open the evidence to approve") : "More evidence"}</summary>
   {groups.map((group, index) => <section key={index} aria-label={group.title}><h3>{group.title}</h3><ul>{group.lines.map((line, at) => <li key={at}><VisibleText text={line} /></li>)}</ul></section>)}
   {link}
  </details>;
 };
 const reasonField = (which: DecisionTabId | undefined) => canApprove && blockers(which) > 0 && <div className="rv-decision-reason"><label htmlFor={"reason-" + card.id}>Why approve with an open blocker?</label><input id={"reason-" + card.id} type="text" maxLength={200} value={reason} onChange={event => setReason(event.target.value)} aria-describedby={"reason-hint-" + card.id} /><p id={"reason-hint-" + card.id} className="rv-muted">{APPROVE_REASON_HINT}</p></div>;
 const approvalLockReason = (which: DecisionTabId | undefined) => needsEvidence && !isOpened(which) ? (recordingEvidence ? "Recording that you opened the evidence..." : "Open the evidence for this version before approving.")
  : designBlocked(which) ? "Approve the requirements before approving the design."
  : approveWaitsForLeftOut(card, pick) ? "Accept that the parts left out of this plan are left out before approving."
  : approveWaitsForLimit(card, pick) ? "Agree to the shown run limit before approving."
  : blockers(which) > 0 && reasonOf(which) === undefined ? "Give a reason before approving with an open blocker." : undefined;
 // The Approve control exists in two places on the task page: in the action row (after the choices) and in a bar pinned to the bottom of the page on a desktop, while the row is out of view.
 // Both are drawn by approveControl from ONE guard and ONE handler, so what they say, whether they are locked and what they do can never differ.
 const approveGuard = (which: DecisionTabId | undefined): { disabled: boolean; lockedReason?: string } => {
  const lockedReason = approvalLockReason(which);
  return { disabled: (needsEvidence && !isOpened(which)) || designBlocked(which) || approveWaitsForLimit(card, pick) || approveWaitsForLeftOut(card, pick) || (blockers(which) > 0 && reasonOf(which) === undefined), ...(lockedReason === undefined ? {} : { lockedReason }) };
 };
 const approveWords = (which: DecisionTabId | undefined) => which === undefined ? (blockers(which) > 0 ? "Approve with a reason" : pane !== undefined || planning ? card.actions.find(action => action.kind === "approve")?.label ?? "Approve" : "Approve") : "Approve " + (which === "requirements" ? "requirements" : "design");
 const approveControl = (which: DecisionTabId | undefined, pinned: boolean) => {
  const guard = approveGuard(which);
  return <Button variant="primary" busy={busy} pending={pending === "approve"} pendingLabel="Approving…" {...(pinned ? { "data-approve-pinned": "true" } : {})} {...(guard.lockedReason === undefined ? {} : { lockedReason: guard.lockedReason })} aria-describedby={approveWaitsForLeftOut(card, pick) ? "left-out-hint-" + card.id.replace(/[^A-Za-z0-9_-]/gu, "_") : approveWaitsForLimit(card, pick) ? "limit-hint-" + card.id.replace(/[^A-Za-z0-9_-]/gu, "_") : undefined} disabled={guard.disabled} onClick={() => { void approve(which); }}>{approveWords(which)}</Button>;
 };
 const approveButton = (which: DecisionTabId | undefined) => canApprove && !approvalUnknown && !authorityRefused && <>{reasonField(which)}{approveControl(which, false)}</>;
 const pinnedApprove = page !== undefined && pane !== undefined && card.kind === "approve_plan" && card.risk !== "high" && canApprove && !approvalUnknown && !authorityRefused && rowBelowFold ? <div className="rv-approve-pinned" role="group" aria-label="Approve, pinned to the bottom of the page" data-testid="approve-pinned">{approveControl(activeTab, true)}</div> : null;
 // Design-spend choices have no Cloud route; never offer a sender, even when a card advertises one.
 const design = card.kind === "approve_plan" ? actions.design : undefined;
 const designBox = page === undefined && !authorityRefused && design !== undefined && <div className="rv-decision-design">{design.hint && <p className="rv-design-hint" role="status">This may need design review.</p>}<Button busy={busy} pending={pending === "design"} pendingLabel="Asking…" disabled={approvalUnknown} onClick={() => { void run(async () => { await design.onDesignFirst();setNote(<p role="status">Asked for design review first. Rovara reviews the design before it builds.</p>); }, false, "design"); }}>Design first</Button></div>;
 if (settled !== undefined && settled.digest === digest && tabs === undefined) {
  return <DecisionReceipt card={card} outcome={settled.outcome} at={settled.at} inPane={pane !== undefined} frameProps={focusProps} />;
 }
 if (pane !== undefined) {
  const heading = card.kind === "approve_plan" ? (card.actions.find(action => action.kind === "approve")?.label ?? "Approve plan") + "?" : planning ? (card.question.startsWith(PLANNING_MORE_TITLE) ? PLANNING_MORE_TITLE : KEEP_GOING_TITLE) : PANE_HEADINGS[card.kind] ?? "Your decision", facts = [...card.evidence.map(chip => [chipWords(chip).label, chipWords(chip).value + (STATE_WORDS[chip.state] ?? "")] as const), ["Risk", (RISK_WORDS[card.risk] ?? "Risk unknown") + (card.riskReasons.length > 0 ? " · " + card.riskReasons.join(", ") : "")] as const, ["Next", nextWords(card.next.text)] as const];
  const taskPlan = page !== undefined && card.kind === "approve_plan";
  const answers = pane.answers, bad = card.kind === "choose_checks" || card.kind === "approve_spend" ? "bad" : undefined;
  const answerButtons = answers !== undefined && answers.options.map(option => <Button key={option.id} busy={busy} pending={pending === "answer:" + option.id} pendingLabel="Saving…" disabled={approvalUnknown} onClick={() => { void run(async () => { await answers.onAnswer(option.id);setNote(<p role="status">Answer saved. Rovara goes on from here.</p>); }, false, "answer:" + option.id); }}>{option.label}</Button>);
  if (taskPlan && approvalUnknown && tabs === undefined && !authorityRefused) {
   const named = heading.replace(/^Approve /u, "").replace(/\?$/u, "");
   return <DecisionFrame as="section" headingLevel={3} title={named.charAt(0).toUpperCase() + named.slice(1) + " approval sent"} aria-label="Your decision" aria-labelledby={undefined} actions={null} className="rv-decision rv-decision-pane rv-decision-scene-plan rv-ds-plan-frame rv-approval-receipt" data-risk={card.risk} data-kind={card.kind} {...focusProps}>
    <div className="rv-plan-note-slot" ref={registerPlanNote} />
    {error !== undefined && <p role="alert" data-testid="decision-error" className="rv-approval-receipt-lead"><VisibleText text={error} /></p>}
    <TalkLadder steps={[{ state: "ok", label: "Approval sent", detail: "from this browser" }, { state: "pending", label: "Recorded by Rovara", unknown: true }, { state: "pending", label: "Build starting", unknown: true }]} />
    <div className="rv-decision-actions-above"><div className="rv-decision-actions"><Button variant="primary" busy={busy} pending={pending === "check"} pendingLabel="Checking…" onClick={() => { void checkApproval(); }}>Check</Button></div></div>
    {note}
   </DecisionFrame>;
  }
  if (taskPlan && pane.planChange !== undefined && tabs === undefined && !approvalUnknown) {
   const change = pane.planChange;
   return <DecisionFrame as="section" headingLevel={3} title="Plan change needs approval" aria-label="Your decision" aria-labelledby={undefined} actions={null} className="rv-decision rv-decision-pane rv-decision-scene-plan rv-plan-change" data-risk={card.risk} data-kind={card.kind} {...swipe} {...focusProps}>
    <div className="rv-plan-note-slot" ref={registerPlanNote} />
    {change.instruction !== undefined && <p className="rv-plan-change-source"><VisibleText text={change.instruction.name + "'s instruction" + (clockTime(change.instruction.at) === undefined ? "" : " at " + clockTime(change.instruction.at)!) + ": \u201c" + change.instruction.text + "\u201d was delivered."} /></p>}
    <div className="rv-plan-change-callout"><TaskMark kind="pause" /><p><strong>Rovara is waiting for your decision.</strong> Nothing in the proposed plan starts until it is approved.</p></div>
    <PlanChangeTable facts={change} />
    {highOnList ? <div className="rv-decision-actions">{link}{designBox}</div> : <>{onCard && needsEvidence && evidencePanel(undefined)}<div className="rv-decision-actions">
     {approveButton(activeTab)}{adminLine}{checkAgain}
     {!authorityRefused && <><Button disabled title="Not available yet">Keep the earlier plan</Button></>}
     {changesBox}{needsEvidence ? null : link}{designBox}
    </div></>}
    {!highOnList && <PlanChoices decision={decision} pick={pick} onPick={setPick} disabled={busy} />}
    <p className="rv-plan-change-foot">Only people who can approve plans on this task can decide. Replying "yes" in Talk or in Slack does not approve a plan.</p>
    {confirming && <div role="group" aria-label="Confirm merge" className="rv-decision-confirm"><p><VisibleText text={mergeQuestion(confirming.merging)} /></p>
     <div className="rv-actions"><Button variant="primary" onClick={() => { const url = confirming.url;setConfirming(undefined);setNote(<p role="status">Nothing is merged until you confirm on the next page.</p>);host.openExternal(url); }}>Confirm</Button><Button onClick={() => { setConfirming(undefined);setNote(<p role="status">Nothing was merged.</p>); }}>Cancel</Button></div></div>}
    {evidenceError}
    {note}
    {error && <p role="alert" data-testid="decision-error"><VisibleText text={error} /></p>}
   </DecisionFrame>;
  }
  return <DecisionFrame as="section" headingLevel={3} title={heading} aria-label={PANE_HEADINGS[card.kind] ?? "Your decision"} aria-labelledby={undefined} actions={null} className={"rv-decision rv-decision-pane" + (taskPlan ? " rv-decision-scene-plan rv-ds-plan-frame" : "")} data-risk={card.risk} data-kind={card.kind} data-tone={bad} {...swipe} {...focusProps}>
   {taskPlan ? <>
    <div className="rv-plan-note-slot" ref={registerPlanNote} />
    {pane.outcome !== undefined && <p className="rv-ds-lead rv-decision-outcome"><strong>Outcome:</strong> <VisibleText text={pane.outcome} /></p>}
   </> : <p className="rv-decision-summary"><VisibleText text={card.question} /></p>}
   {taskPlan && card.riskReasons.some(isRealReason) && <><h4>Risks to know before you decide</h4><ul className="rv-ds-risks">{card.riskReasons.filter(isRealReason).map((reason, index) => <li key={index}><TaskMark kind="attention" /><span><VisibleText text={reason} /></span></li>)}</ul></>}
   {card.kind === "approve_plan" && card.planFeature !== undefined && <PlanFeatureLine card={card} />}
   {pane.evalResult !== undefined && <EvalResult {...pane.evalResult} failed />}
   {/* One grey line for the risk; the numbered "1 Review the plan / 2 Approve plan" steps only repeated the title and the button. */}
   {taskPlan && tabs === undefined && <p className="rv-ds-meta rv-plan-risk">{RISK_WORDS[card.risk] ?? "Risk unknown"}</p>}
   {tabs === undefined ? taskPlan ? <ul className="rv-ds-evidence rv-decision-facts">{facts.filter(([label]) => label !== "Risk").map(([label, value], index) => <li key={index}><span>{label}</span><span className="rv-ds-meta"><VisibleText text={value} /></span></li>)}</ul> : <dl className="rv-kv-list">{facts.map(([label, value], index) => <div key={index} className="rv-kv"><dt><VisibleText text={label} /></dt><dd><VisibleText text={value} /></dd></div>)}</dl>
    : <Tabs label={"Documents to approve for " + card.title} value={tab} onValueChange={value => { if (value === "requirements" || value === "design") setTab(value); }} items={tabs.map(item => ({ value: item.id, label: item.title + (item.approved ? " (approved)" : ""), content: <><Chips chips={item.evidence} />{needsEvidence && evidencePanel(item.id)}</> }))} />}
   {tabs === undefined && <DecisionProblems details={details} tab={undefined} skipReasons points={pointsOnCard} />}
   {tabs === undefined && needsEvidence && evidencePanel(undefined)}
   {/* The line keeps its place when the lock lifts (it says the evidence was read), so the Approve button below it does not move up while the person is reaching for it. */}
   {taskPlan && tabs === undefined && (approvalLockReason(undefined) !== undefined || (needsEvidence && isOpened(undefined))) && <p className="rv-ds-meta rv-ds-plan-lock" data-testid="approve-lock"><TaskMark kind={approvalLockReason(undefined) !== undefined ? "lock" : "done"} />{approvalLockReason(undefined) ?? "Evidence opened for this version."}</p>}
   {!highOnList && <PlanChoices decision={decision} pick={pick} onPick={setPick} disabled={busy} />}
   {taskPlan && <div className="rv-decision-actions-above" ref={setActionRow}>
   <div className="rv-decision-actions">
    {highOnList ? <>{link}{designBox}</> : <>{approvalUnknown && <Button variant="primary" busy={busy} pending={pending === "check"} pendingLabel="Checking…" onClick={() => { void checkApproval(); }}>Check</Button>}{!authorityRefused && answerButtons}{approveButton(activeTab)}{adminLine}{checkAgain}{needsEvidence ? null : link}{changesBox}{designBox}{rejectControl}</>}
   </div>
   </div>}
   {pane.quickChange === true && canApprove && <label className="rv-merge-when-ready"><input type="checkbox" disabled aria-describedby={"merge-self-" + card.id} /><span id={"merge-self-" + card.id}>Merge by itself once the proof passes and a reviewer approves (not connected yet)</span></label>}
   {highOnList && <p className="rv-decision-high">This decision is made on its own page.</p>}
   {approvalUnknown && !taskPlan && <Button variant="secondary" busy={busy} pending={pending === "check"} pendingLabel="Checking…" onClick={() => { void checkApproval(); }}>Check</Button>}
   {!taskPlan && (<>
   <div className="rv-decision-actions">
    {highOnList ? <>{link}{designBox}</> : <>{!authorityRefused && answerButtons}{approveButton(activeTab)}{adminLine}{checkAgain}{needsEvidence ? null : link}{changesBox}{designBox}{rejectControl}</>}
   </div>
   </>)}
   {confirming && <div role="group" aria-label="Confirm merge" className="rv-decision-confirm"><p><VisibleText text={mergeQuestion(confirming.merging)} /></p>
    <div className="rv-actions"><Button variant="primary" onClick={() => { const url = confirming.url;setConfirming(undefined);setNote(<p role="status">Nothing is merged until you confirm on the next page.</p>);host.openExternal(url); }}>Confirm</Button><Button onClick={() => { setConfirming(undefined);setNote(<p role="status">Nothing was merged.</p>); }}>Cancel</Button></div></div>}
   {evidenceError}
   {note}
   {error && <p role="alert" data-testid="decision-error"><VisibleText text={error} /></p>}
   {taskPlan && pinnedApprove}
  </DecisionFrame>;
 }
 return <DecisionFrame title={card.title} {...(compact ? {} : { meta: RISK_WORDS[card.risk] ?? "Risk unknown" })} actions={null} className="rv-decision" data-risk={card.risk} {...(compact ? { "data-compact": "" } : {})} {...swipe} {...focusProps}>
  <p className="rv-decision-question"><VisibleText text={card.question} /></p>
  {compact ? <p data-decision-reason=""><VisibleText text={card.recommended.action === "approve" ? card.recommended.why : "Recommended: " + recommendedWords(card.recommended.action) + ". " + card.recommended.why} /></p>
   : <p className="rv-decision-recommended">Recommended: <VisibleText text={recommendedWords(card.recommended.action) + ". " + card.recommended.why} /></p>}
  {compact && tabs === undefined && <InlineFacts chips={context === undefined ? card.evidence : card.evidence.filter(chip => !/^files named$/iu.test(chip.label.trim()))} risk={card.risk} />}
  {compact ? <p data-decision-next="">Next: <VisibleText text={nextWords(card.next.text)} /></p> : <p className="rv-decision-next">Next: <VisibleText text={nextWords(card.next.text)} /></p>}
  {context}
  {card.kind === "approve_plan" && card.planFeature !== undefined && <PlanFeatureLine card={card} />}
  {tabs === undefined ? <>{!compact && <Chips chips={context === undefined ? card.evidence : card.evidence.filter(chip => !/^files named$/iu.test(chip.label.trim()))} />}<DecisionProblems details={details} tab={undefined} points={pointsOnCard} /></> : <Tabs label={"Documents to approve for " + card.title} value={tab} onValueChange={value => { if (value === "requirements" || value === "design") setTab(value); }} items={tabs.map(item => ({ value: item.id, label: item.title + (item.approved ? " (approved)" : ""), content: <>{compact ? <InlineFacts chips={item.evidence} risk={card.risk} /> : <Chips chips={item.evidence} />}<DecisionProblems details={details} tab={item.id} />{needsEvidence && evidencePanel(item.id)}</> }))} />}
  {tabs === undefined && needsEvidence && evidencePanel(undefined)}
  {!highOnList && <PlanChoices decision={decision} pick={pick} onPick={setPick} disabled={busy} />}
  {highOnList && <p className="rv-decision-high">This decision is made on its own page.</p>}
  {approvalUnknown && <Button variant="secondary" busy={busy} pending={pending === "check"} pendingLabel="Checking…" onClick={() => { void checkApproval(); }}>Check</Button>}
  <div className="rv-decision-actions">
   {highOnList ? <>{link}{designBox}</> : <>{approveButton(activeTab)}{adminLine}{checkAgain}{changesBox}{designBox}{rejectControl}{needsEvidence ? null : link}</>}
  </div>
  {confirming && <div role="group" aria-label="Confirm merge" className="rv-decision-confirm"><p><VisibleText text={mergeQuestion(confirming.merging)} /></p>
   <div className="rv-actions"><Button variant="primary" onClick={() => { const url = confirming.url;setConfirming(undefined);setNote(<p role="status">Nothing is merged until you confirm on the next page.</p>);host.openExternal(url); }}>Confirm</Button><Button onClick={() => { setConfirming(undefined);setNote(<p role="status">Nothing was merged.</p>); }}>Cancel</Button></div></div>}
  {evidenceError}
  {note}
  {error && <p role="alert"><VisibleText text={error} /></p>}
 </DecisionFrame>;
}
