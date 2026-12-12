import { lazy, Suspense, useMemo, type ReactNode } from "react";
import { Paper, VisuallyHidden } from "@mantine/core";
import { Link } from "react-router";
import { statusWords, type ReadSession } from "../SessionHeader.js";
import { DecisionCard, DecisionReceipt } from "../../../design/DecisionCard.js";
import type { DecisionReceipt as DecisionReceiptFacts } from "../../../api/decision-settle.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { afterDecision, useDecisionActions } from "../../home/NeedsYou.js";
import type { ReadDecision } from "../../../api/decisions.js";
import { hasPrFeedback } from "../../../api/pr-feedback.js";
import { UnderstandQuestions, openQuestionsOf } from "../UnderstandQuestions.js";
import { hasMergeSection } from "../MergeSection.js";
import type { ReadTask } from "../workspace-types.js";
import { taskEnding } from "../TaskEndedNotice.js";
import { answeredOf, isAnswered } from "../AnsweredSection.js";
import { plainAnswerText } from "@agentx/contracts/web";
import { madeChangesProofOrPullRequest } from "./made-anything.js";
import { ApprovalContext } from "./ApprovalContext.js";
import { MergeAsk, MergeWaitBar } from "./MergeAsk.js";
import { useRegisterTaskStopSlot } from "../task-slots.js";
import { stopRecordOf } from "../stop-record.js";
import { BlockedCard } from "./BlockedCard.js";
import { MachineStartNote } from "../../task-view/MachineStartNote.js";
import { GETTING_READY_WORDS } from "../../../text/machine-start.js";

const PrFeedbackCard = lazy(async () => ({ default: (await import("../PrFeedbackCard.js")).PrFeedbackCard }));
/** The statuses in which the agent itself is at work (the others that are still open wait on a person or are paused). */
export const WORKING = new Set(["starting", "running"]);
export const ENDED_WORDS: Record<string, string> = { succeeded: "This task finished.", failed: "This task failed.", cancelled: "This task was stopped.", stopped: "This task was stopped." };
/** What the bar says while the cards (what waits on a person) are still being read: the slot is reserved, so nothing moves when they arrive. */
export const NOW_READING_WORDS = "Checking what needs you…";
/** What the bar says when nothing is asked of the person and no other line fits. */
export const NOW_NOTHING_WORDS = "Nothing needs you right now.";
/** A task Rovara answered without changing code: what the bar says, and where the answer is when its text was not served. */
export const NOW_ANSWERED_WORDS = "Answered. No code changed.";
export const NOW_ANSWER_IN_ACTIVITY_WORDS = "The answer is in Activity.";

/**
 * Whether the bar draws Retry for this blocked task (the card below says "Retry planning", "Retry coding", ...): the bar's blocked card is what shows, and Code names the step's retry among the task's moves. The notice at the top of
 * the page then says why and leaves the button to the bar, so the person sees one Retry for one action (never "Retry this step" above and "Retry coding" below). Mirrors the order PromptDock tries the bar's cards in.
 */
export function barOffersRetry(session: ReadSession | undefined, task: ReadTask | undefined, card: ReadDecision | undefined): boolean {
 if (session === undefined || task === undefined || card !== undefined || openQuestionsOf(task) !== undefined || hasPrFeedback(session)) return false;
 if (hasMergeSection(task) && ["WAIT_FOR_MERGE", "MERGED"].includes(task.workflow?.stage ?? "")) return false;
 const stop = stopRecordOf(task, session.you.owner || session.you.coOwner === true);
 return stop !== undefined && !stop.paused && !["succeeded", "cancelled", "stopped"].includes(session.status) && stop.actions.includes("step.retry") && session.you.actions.includes("retry");
}

/**
 * The Now bar (Batch 1204Y): the one current decision, with its buttons, or what Rovara is doing now. It is the first thing under the header, in a slot with a reserved height that is always there, so it never moves and
 * never hides, and nothing that grows (the story, a document) sits above it. A decision that waits comes from the cards alone (a slow read of the task cannot hide it).
 */
export function NowBar({ session, task, card, receipt, taskHref, onDecided, readFailed, onCheck, reading }: { /** What this person just decided on the task, kept in the card's place while no card waits (the list no longer carries it). */ receipt?: DecisionReceiptFacts | undefined; session: ReadSession | undefined; task: ReadTask | undefined; card: ReadDecision | undefined; taskHref: string; onDecided: () => void; readFailed: boolean; onCheck: () => void; /** The cards have not been read yet. */ reading: boolean }) {
 const fallback = <div data-now-quiet="" data-testid="now-quiet" role="status"><p>{reading ? NOW_READING_WORDS : NOW_NOTHING_WORDS}</p></div>;
 return <section data-now="" data-testid="session-dock" aria-label="What needs you now">
  <VisuallyHidden component="h2">What needs you</VisuallyHidden>
  {session === undefined ? fallback : <PromptDock session={session} task={task} card={card} receipt={receipt} taskHref={taskHref} onDecided={onDecided} readFailed={readFailed} onCheck={onCheck} fallback={fallback} />}
 </section>;
}

/**
 * What the session needs from the person: the agent's questions (as tabs), a decision waiting for them (a plan to approve, review findings, a merge), the pull request's feedback or its merge; otherwise one line on where the task is.
 */
function PromptDock({ session, task, card, receipt, taskHref, onDecided, readFailed, onCheck, fallback }: { receipt: DecisionReceiptFacts | undefined; session: ReadSession; task: ReadTask | undefined; card: ReadDecision | undefined; taskHref: string; onDecided: () => void; readFailed: boolean; onCheck: () => void; fallback: ReactNode }) {
 const actionsFor = useDecisionActions();
 const actions = useMemo(() => (card === undefined ? undefined : afterDecision(actionsFor(card), onDecided)), [card, actionsFor, onDecided]);
 if (task !== undefined && openQuestionsOf(task) !== undefined) return <Paper withBorder data-prompt="questions"><UnderstandQuestions session={session} task={task} tabs /></Paper>;
 if (card !== undefined && card.card.kind === "merge") return <Paper withBorder data-prompt="decision"><MergeAsk bar decision={card} task={task} taskHref={taskHref} sessionId={session.sessionId} /></Paper>;
 if (card !== undefined && actions !== undefined) return <Paper withBorder data-prompt="decision"><DecisionCard key={card.card.id} decision={card} actions={actions} compact context={<ApprovalContext session={session} task={task} decision={card} taskHref={taskHref} />} /></Paper>;
 if (card === undefined && receipt !== undefined && receipt.decision.card.kind !== "merge") return <Paper withBorder data-prompt="decision"><DecisionReceipt card={receipt.decision.card} outcome={receipt.outcome} at={receipt.at} /></Paper>;
 if (hasPrFeedback(session)) return <Paper withBorder data-prompt="feedback"><Suspense fallback={null}><PrFeedbackCard sessionId={session.sessionId} session={session} readFailed={readFailed} onCheck={onCheck} /></Suspense></Paper>;
 if (task !== undefined && hasMergeSection(task) && ["WAIT_FOR_MERGE", "MERGED"].includes(task.workflow?.stage ?? "")) return <Paper withBorder data-prompt="merge"><MergeWaitBar sessionId={session.sessionId} task={task} taskHref={taskHref} /></Paper>;
 // A task Rovara answered without changing code says so, with the answer: nothing was built, so nothing says "finished".
 if (session.status === "succeeded" && isAnswered(task)) {
  const answer = answeredOf(task);
  return <div data-prompt="status" data-testid="now-answered" role="status"><p data-now-title="">{NOW_ANSWERED_WORDS}</p>{answer === undefined ? <p>{NOW_ANSWER_IN_ACTIVITY_WORDS}</p> : <p data-testid="now-answered-text" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}><VisibleText text={plainAnswerText(answer.answer)} /></p>}</div>;
 }
 // A blocked task with no card to answer says why it stopped and what to do, from the stop record: never only the status word.
 const stop = stopRecordOf(task, session.you.owner || session.you.coOwner === true);
 // The notice at the top of the page says why a paused task is paused (the stop's sentence) once: the bar keeps its title, who can answer and its buttons.
 if (stop !== undefined && !["succeeded", "cancelled", "stopped"].includes(session.status)) return <BlockedCard stop={stop} stage={task?.workflow?.stage} you={session.you.actions} onCheck={onCheck} sentenceAbove={taskEnding(session.status, task)?.blocked !== undefined} />;
 // A stopped task already says so in the notice at the top of the page: the bar does not say it a second time (it keeps the link to what the task made, when it made anything).
 const noticeSaysSo = (session.status === "stopped" || session.status === "cancelled") && taskEnding(session.status, task) !== undefined;
 const ended = noticeSaysSo ? "" : session.status === "failed" && taskEnding(session.status, task)?.kind === "stopped" ? ENDED_WORDS["stopped"] : ENDED_WORDS[session.status], made = madeChangesProofOrPullRequest(task);
 if (ended === "" && !made) return <>{fallback}</>;
 return <div data-prompt="status" role="status">
  {task?.queueStopped !== undefined ? <p>Nothing was made, so there are no changes, proof or pull request.</p>
   : ended !== undefined ? <p>{ended !== "" && <VisibleText text={ended} />}{made && <>{ended !== "" && " "}<Link to={taskHref + "#changes"}>See the changes, proof and pull request</Link></>}</p>
   : session.status === "waiting" && task?.queue !== undefined ? <p>Nothing needs you. It starts by itself.</p>
   // A task whose machine is still starting (no step yet) says so in one calm line, not "Rovara is working" over nothing (text/machine-start.ts).
   : session.status === "starting" && session.step === undefined ? <><p data-now-title="">{GETTING_READY_WORDS}</p><MachineStartNote startedAt={session.createdAt} />{session.you.actions.includes("stop") && <NowStop />}</>
   : WORKING.has(session.status) ? <><p data-now-title="">Rovara is working</p><p>{session.status === "starting" ? "Setting up the workspace. " : session.step === undefined ? "" : <><VisibleText text={session.step} />. </>}Nothing needs you right now.</p>{session.you.actions.includes("stop") && <NowStop />}</>
   : <p><VisibleText text={statusWords(session.status)} />.</p>}
 </div>;
}

/**
 * Where Stop is drawn while Rovara works (Batch 1204AE): in the Now bar, apart from the message box. The control itself is the page's own Stop (SessionControls: its audited cancel, its confirmation "Stop this task?", its
 * request and lock); this only says where its button sits. It is offered only to a person whose session read lists `stop` in `you.actions` (Code's own answer for them); the page guesses nothing from a role.
 */
function NowStop() {
 const register = useRegisterTaskStopSlot();
 return <div data-now-stop="" data-testid="now-stop"><span style={{ display: "contents" }} ref={register} /></div>;
}
