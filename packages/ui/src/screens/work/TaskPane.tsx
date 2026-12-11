import { reviewWaiting } from "../session/plan-comment.js";
import { stageLineWords } from "../session/stream/rail-words.js";
import { failedTaskWords, stoppedTaskWords } from "./work-read-cards.js";
import { taskEnding } from "../../api/task-ending.js";
import { Box, Flex } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { openQuestionsOf } from "../session/UnderstandQuestions.js";
import { useTaskAction } from "../../api/task-action.js";
import { useAppHost } from "../../host.js";
import { createTaskSessionApi } from "../../api/sessions.js";
import { isCurrentSessionRead, readSessionIdentity } from "../../api/session-safety.js";
import { createApiClient } from "../../api/client.js";
import { TaskActionNotice } from "../session/TaskActionNotice.js";
import { QueueHolders } from "../session/QueuedTask.js";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { recordedResultsWords } from "../session/CheckReason.js";
import { useQueryClient } from "@tanstack/react-query";
import type { ReadDecision } from "../../api/decisions.js";
import { ApiError } from "../../api/errors.js";
import { plainFailure } from "../../text/failure-words.js";
import { servedReadState } from "../../api/served-read.js";
import { failedSections, proofRows, stageOf, taskStepRows, useTaskComments, useTaskEvents, useTaskPlan, useTaskProof, isOwnRow, waitsInLine, type ReadTask, type Stage, type WorkRow } from "../../api/work.js";
import { Button } from "../../design/Button.js";
import { DecisionCard, DecisionReceipt, type DecisionCardActions, type DecisionPane } from "../../design/DecisionCard.js";
import type { DecisionReceipt as DecisionReceiptFacts } from "../../api/decision-settle.js";
import { useDesktopControls } from "../../design/desktop-controls.js";
import { MantineAppearance } from "../../design/MantineAppearance.js";
import { DecisionFrame } from "../../design/DecisionFrame.js";
import { TaskTimeline, type TaskTimelineItem } from "../../design/TaskTimeline.js";
import { Skeleton } from "../../design/Skeleton.js";
import { StepRail } from "../../design/StepRail.js";
import { VisibleText } from "../../design/VisibleText.js";
import { stripTerminalEscapes } from "../../text/terminal.js";
import { SteerBox } from "../session/SteerBox.js";
import { TaskMark } from "../session/task-marks.js";
import { clockTime } from "../session/task-time.js";
import { useRegisterTaskStopSlot, useTaskChip } from "../session/task-slots.js";
import { APPROVAL_WAIT_WORDS } from "../session/merge-facts.js";
import { useTaskPagePolicy } from "../session/task-page-policy.js";
import { DocumentReadyNote, documentDecisionKind } from "./DocumentReadyNote.js";
import { HeldState } from "../../design/HeldState.js";
import { PlanChangeRail, type PlanChangeFrameFacts } from "../session/PlanChangeFrame.js";
import { taskWords } from "../../text/task-words.js";
import { BuildStep } from "../session/BuildStep.js";
import { RequestStep } from "../session/RequestStep.js";
import type { Steer } from "../session/SteerBox.js";
import { ProofStep } from "../session/ProofStep.js";
import { PullRequestCard } from "../session/PullRequestCard.js";
import { SpecStep } from "../session/SpecStep.js";
import { CommentScopeProvider } from "../session/CommentScopeProvider.js";
import { activitySummary, TaskSideCards } from "../session/TaskSideCards.js";
import { LessonsUsedCard } from "../session/LessonsUsedCard.js";
import { TaskHeldStatesView } from "../session/TaskHeldStatesView.js";
import { TaskRunningProgressView } from "../session/TaskRunningProgressView.js";
import { PlanRevisionView } from "../session/PlanRevisionView.js";
import { PlanStartReceiptView } from "../session/PlanStartReceiptView.js";
import { PlanDecisionView, PLAN_NONE_WRITTEN_LINE, PLAN_NOT_YET_LINE, PLAN_WRITING_LINE } from "../session/PlanDecisionView.js";
import { useDecisionActions } from "../home/NeedsYou.js";
import { STOP_KEEPS_FILES_NOTE } from "../session/stop-note.js";
import { TaskDocumentSection, documentAnchor } from "./TaskDocumentSection.js";
import { startedFromLine } from "../../api/started-from.js";
import "./work.css";
import "../session/task-page.css";

const TASK_WORDS = { todo: "Planned", running: "Running", done: "Done", blocked: "Stopped" } as const;
const LIVE_LINES = 3;

/** A read that failed: a route Code does not serve yet says so plainly (never a spinner); anything else can be tried again. */
export function SectionError({ error, retry, label }: { error: unknown; retry: () => void; label: string }) {
 if (error instanceof ApiError && (error.status === 404 || error.status === 501)) return <p className="rv-muted" role="status" data-testid="not-connected"><VisibleText text={error.message} /></p>;
 return <div role="alert" className="rv-section-error" data-testid="section-error"><p><VisibleText text={error instanceof ApiError ? error.message : `Couldn't load ${label}. Try again.`} /></p><Button onClick={retry}>Try again</Button></div>;
}

/**
 * Code has no proof index route yet (walkthrough 2026-11-17 item 3): Cloud forwards the read and Code answers its unknown-route 404 ("route not found"), or Cloud answers 501.
 * Either means "nothing to show yet", never an error with the route's words. Any other 404 (a task the person can no longer read) stays SectionError's.
 */
const proofNotServed = (error: unknown): boolean => error instanceof ApiError && (error.status === 501 || (error.status === 404 && error.code === "NOT_FOUND" && error.message === "route not found"));

/**
 * A task still being set up has no plan document: Code answers 404 NOT_FOUND "this task has no plan document yet" (task-plan-document.ts), which Cloud passes through unchanged.
 * That is "not written yet", never a failed read. Only that exact status, code and served message count; every other error stays a failed read with its retry.
 */
export const planNotWritten = (error: unknown): boolean => error instanceof ApiError && error.status === 404 && error.code === "NOT_FOUND" && error.message === "this task has no plan document yet";

/** Code's fixed reason for a plan that could not be read (WORKFLOW_BLOCK_REASONS.planUnreadable): its answer was written, but it did not say what changes and which files. */
export const PLAN_UNREADABLE = "the plan couldn't be read";
/** Both forms of the stored reason: the older "the plan couldn't be read" (tasks already blocked) and the newer "The plan couldn't be read." (capital letter and full stop). Matched whole, never as free text. */
export const isPlanUnreadable = (reason: string | undefined): boolean => reason !== undefined && reason.trim().replace(/\.$/u, "").toLowerCase() === PLAN_UNREADABLE;
export const PLAN_UNREADABLE_WORDS = "The plan was written, but Rovara couldn't use it: a plan must say what changes and which files change.";
/**
 * PLAN-CARD-ABSENT: absent is not unreadable. While no plan document exists, a plan read that is pending or failed (a refused read excepted) says nothing about a plan: there is none to be unreadable.
 * EXACT: Code's task view lists the workflow's `artifacts`, and `readTask` turns that into `workflow.planWritten` (or Cloud's own `planWritten`). No plan artifact means not written yet, whatever the stage
 * (a task that skipped Understand, or one sent back to PLAN, tells by its artifacts); a plan artifact means a failed read is "couldn't be read" with Read again. A pending spec decision always means a plan exists.
 * FALLBACK, only when the answer carries no artifact list (a list row, an older Code): a stage guess, kept as narrow as it can be. Understand and a STARTING task with no stage are certain no plan exists; stage PLAN
 * is not (the engine sends a task back to PLAN with a plan written), so there only the exact served "no plan yet" 404 (`planNotWritten`) counts.
 */
export function planNotExpectedYet(task: ReadTask, decision: ReadDecision | undefined): boolean {
 // Only a plan decision proves a plan exists. The requirements and the design are approved before the plan is written, so a plan read there says nothing about them.
 if (decision?.card.kind === "approve_plan") return false;
 const written = task.workflow?.planWritten;
 if (written !== undefined) return !written;
 if (documentDecisionKind(decision?.card.kind) !== undefined) return true;
 if (task.pullRequests.length > 0 || task.workflow?.outcome !== undefined) return false;
 const stage = task.workflow?.stage;
 return stage === "UNDERSTAND" || (stage === undefined && task.status === "STARTING");
}
const ENDED_STATUSES: ReadonlySet<string> = new Set(["CLOSED", "CANCELLED", "FAILED", "INTERRUPTED"]);
const ENDED_OUTCOMES: ReadonlySet<string> = new Set(["ANSWERED", "REJECTED", "CLOSED", "CANCELLED"]);
/**
 * A task that has ended (cancelled, closed, answered, rejected, failed, or complete) and holds no plan document: no plan is coming, so "will show the plan here when it's ready" would promise what never happens.
 * Only where the served facts do not say a plan exists (`planWritten === true` never counts), and a plan-check failure on a task that is still going (`advisoryPlanFailure`) is not an end. Pure.
 */
export function taskEndedWithoutPlan(task: ReadTask): boolean {
 if (task.workflow?.planWritten === true) return false;
 if (task.status === "FAILED" && task.advisoryPlanFailure !== undefined) return false;
 if (task.status === "SUCCEEDED" && task.workflow === undefined) return true;
 return (task.status !== undefined && ENDED_STATUSES.has(task.status)) || task.workflow?.state === "COMPLETE" || (task.workflow?.outcome !== undefined && ENDED_OUTCOMES.has(task.workflow.outcome));
}
/**
 * The words for "no plan yet" (rule #14): an ended task with no plan says so in the past tense; "Rovara is writing the plan" only when Rovara is actually at it (the planning step is running on a machine that is up and no plan is written);
 * otherwise (a machine still starting, Understand, waiting) nothing is writing yet, so the quiet "will show the plan here when it's ready".
 */
export const planAbsentLine = (task: ReadTask): string => taskEndedWithoutPlan(task) ? PLAN_NONE_WRITTEN_LINE : task.status !== "STARTING" && task.workflow?.planWritten !== true && task.workflow?.stage === "PLAN" && task.workflow.state === "RUNNING" ? PLAN_WRITING_LINE : PLAN_NOT_YET_LINE;
const PLAN_NOT_WRITTEN_ERROR = new ApiError(404, "NOT_FOUND", "this task has no plan document yet");

/** What a stopped or failed task without a session says to do (the task page offers no actions for it): the same sentence as the page's notice. */
const ENDED_NO_ACTIONS = "Start a new task if you still need this done.";
/** The quiet card: a task that asks nothing of the person says why, in fixed words. */
export function QuietCard({ row, decisionsError, wide = false, retryOffered = false }: { row: WorkRow; decisionsError: unknown; retryOffered?: boolean; /** On the task's own page "the full page" is where the person already is. */ wide?: boolean }) {
 const { Panel } = useDesktopControls();
 const page = useTaskPagePolicy() !== undefined;
 let title: string, body: ReactNode, extra: ReactNode;
 const failedRow = row.task.status === "FAILED" && row.task.advisoryPlanFailure === undefined, failedWords = failedTaskWords(row), stoppedWords = retryOffered ? undefined : stoppedTaskWords(row);
 if (stoppedWords !== undefined) { title = stoppedWords.title; body = <>{stoppedWords.reason !== undefined && <><VisibleText text={stoppedWords.reason} /> </>}{stoppedWords.next}</>; }
 else if (failedWords !== undefined && row.group === "you") { title = failedWords.title; body = <>{failedWords.reason !== undefined && <><VisibleText text={failedWords.reason} /> </>}{failedWords.next}</>; }
 else if (row.group === "you") {
  title = row.need ?? "Needs you";
  // Understand's questions (Code #1057's round on the row) are answered under the row in the list, or on the task's page: no decision card is coming for them.
  if (row.need === "Answer questions") body = <>Rovara has questions before it plans this. Answer them under this task in the list, or on the task's page.</>;
  else body = decisionsError === undefined ? (page ? <>This step needs you. Rovara can't show its decision here yet. <HeldState /></> : <>This needs you, but its decision card isn't available yet. {row.task.workflow?.blockReason !== undefined && <VisibleText text={taskWords(row.task.workflow.blockReason, row.task.hasThread)} />}</>) : <>{decisionsError instanceof ApiError ? <VisibleText text={decisionsError.message} /> : "Decisions couldn't be loaded."}</>;
 } else if (row.group === "involved") { title = "You're involved in this task"; body = <>Someone added you to it. Its owner answers the agent's questions and decides. You can follow it here.</>; }
 else if (row.group === "others") { title = "Waiting on someone else"; body = <>{row.line}. It moves on when they act.</>; }
 else if (row.group === "done") { title = row.line; body = <>Nothing more to do here.</>; }
 else if (row.group === "stopped") { title = row.line; body = failedRow ? <>Rovara could not finish this task. {row.task.sessionId === undefined ? ENDED_NO_ACTIONS : wide ? "Close it or start a new task, from the actions above." : "Open the full page to close it, or start a new task."}</> : <>Rovara stopped before it finished and nobody has picked it up since. {row.task.sessionId === undefined ? ENDED_NO_ACTIONS : wide ? "Close it or continue it in your tool, from the actions above." : "Open the full page to close it, or continue it in your tool."}</>; }
 // A task Code says waits for a place: its own sentence (the place in line, why, what to do) and the tasks that hold the person's places, linked. An older Code sends no block, and the line below keeps its old words.
 else if (waitsInLine(row.task) && row.task.queuePosition !== undefined && row.task.queueLine !== undefined) { title = "Queued"; body = <><VisibleText text={row.task.queueLine} /> Nothing is spent while it waits.</>; extra = <QueueHolders holders={row.task.queueHolders} mine={isOwnRow(row)} />; }
 else if (row.task.status === "STARTING") { title = row.line; body = <>Nothing needed from you.</>; }
 else { title = "Nothing needed from you"; body = <>Last recorded status: working. Rovara hasn't confirmed current activity. You get a card here when a decision is needed.</>; }
 if (retryOffered && row.task.workflow?.state === "BLOCKED" && row.task.workflow.stage !== "REVIEW" && !(failedWords !== undefined && row.group === "you")) {
  const stages: Record<string, string> = { UNDERSTAND: "understanding the request", PLAN: "planning", PLAN_CRITIQUE: "checking the plan", IMPLEMENT: "coding", VERIFY: "checking the code", PULL_REQUEST: "opening the pull request", WAIT_FOR_MERGE: "updating the pull request" };
  const workflow = row.task.workflow, planWritten = workflow.stage === "PLAN" && isPlanUnreadable(workflow.blockReason);
  // Planning FINISHED when its plan could not be read (Code's fixed reason, matched exactly): say that, never "stopped while planning". Any other reason is shown as a proper sentence.
  body = <>{planWritten ? PLAN_UNREADABLE_WORDS : <>Rovara stopped while {stages[workflow.stage ?? ""] ?? "working on this step"}. <VisibleText text={plainFailure(taskWords(workflow.blockReason ?? "The reason is not available yet.", row.task.hasThread)).words} /></>}{row.group === "stopped" && <> {failedRow ? "You can retry this step from Task actions above, or close it." : "You can retry this step from Task actions above, close it, or continue it in your tool."}</>}</>;
 }
 return <Panel className="rv-decision rv-decision-pane none" aria-label="Decision" data-testid="decision-quiet"><h3>{title}</h3><p className="rv-muted">{body}</p>{extra}</Panel>;
}

/**
 * The selected task, beside the list (Hybrid 1): its step rail, the decision card pinned at the top, then the stage the task is in (spec, build or proof),
 * and the cost and history to the side. A click on a step shows that stage. The decision's actions are the app's own (digest check, high-risk guard,
 * confirmation page); after one is made `onDecided` lets the list move on.
 */
export interface TaskPaneProps {
 compact?: boolean;
 readOnly?: boolean;
 row: WorkRow; decisionsError: unknown; onDecided: (taskId: string) => void;
 /** What this person just decided on the task: kept in the decision's place while no decision waits. */
 receipt?: DecisionReceiptFacts | undefined;
 /** The task alone on its own page: two columns (the stage on the left; the decision, cost and history on the right), no title of its own (the page has the heading). */
 wide?: boolean;
 /** Give the conversation room by collapsing the task columns when its tray opens. */
 conversationOpen?: boolean;
 /** The latest task projection failed; retained steps are last-known context only. */
 pageProjection?: "current" | "stale" | undefined;
 /** Existing session controls and conversation retain their own safety state. */
 pageLocked?: boolean;
 sessionEntry?: ReactNode;
 /** The served session offers the shared Retry control; this only selects its explanatory copy. */
 retryOffered?: boolean;
 primary?: ReactNode;
 /** Where "Open the full page" goes, drawn only in the side pane. */
 fullPage?: string | undefined;
 /** The steer box under the running task, when the page can steer. */
 steer?: Steer | undefined;
 /** Comment on a passage of the spec; absent where the page cannot comment. */
 onComment?: ((anchor: string, text: string, replyTo?: string) => Promise<void>) | undefined;
 /** "Design first" on a plan card, when the task view offers it. */
 design?: DecisionCardActions["design"];
 /** One line under "About this task", and what opens inside it (the place, cost and payer, and the page-level unknowns). */
 aboutSummary?: string | undefined;
 aboutExtra?: ReactNode;
 /** A pending plan beside a delivered instruction: the decision is drawn as the plan-change frame, with its own rail. */
 planChange?: PlanChangeFrameFacts | undefined;
 /** The primary card's own word for the current step in "Where this task is" (the PR feedback card), from the same read as the card. */
 railOverride?: { state: "running" | "needs_you"; detail: string } | undefined;
 /** The task runs on a person's laptop: the hosted Stop sentence is not drawn (the Mac Stop dialog says its own true words). */
 onMac?: boolean | undefined;
}
export function TaskPane({ compact = false, readOnly = false, row, decisionsError, onDecided, receipt, wide = false, conversationOpen = false, fullPage, steer, onComment, design, pageProjection, sessionEntry, primary, pageLocked = false, aboutSummary, aboutExtra, planChange, retryOffered = false, railOverride, onMac = false }: TaskPaneProps) {
 const desktop = useMediaQuery("(min-width: 1024px)", true, { getInitialValueInEffect: false });
 const split = desktop && !conversationOpen;
 const registerStop = useRegisterTaskStopSlot(), taskChip = useTaskChip(), approvalReceipt = taskChip === "checking";
 const [shown, setShown] = useState<Stage>(), stage = shown ?? stageOf(row.step), query = useQueryClient(), host = useAppHost();
 const answerAction = useTaskAction(host, "plan-answers:" + row.id);
 const planRead = useTaskPlan(row.id);
 // Absent is not unreadable: before a plan can exist, a pending or failed read (except a refused one) is the same quiet "not written yet", steady across polls.
 const planAbsent = planRead.data === undefined && planNotExpectedYet(row.task, row.decision) && (planRead.isPending || planRead.isError && !(planRead.error instanceof ApiError && (planRead.error.status === 401 || planRead.error.status === 403)));
 const plan = (planAbsent ? { ...planRead, status: "error", isError: true, isPending: false, isSuccess: false, isLoading: false, error: PLAN_NOT_WRITTEN_ERROR, failureCount: 0, failureReason: null } : planRead) as typeof planRead;
 const proof = useTaskProof(row.id), events = useTaskEvents(row.id), comments = useTaskComments(row.id), actionsFor = useDecisionActions();
 const currentPlan = plan.isError ? undefined : plan.data, keptPlan = compact ? servedReadState(plan).data : undefined;
 const decision: ReadDecision | undefined = readOnly ? undefined : row.decision;
 // Only the plan decision waits on the plan read: the requirements and design cards are decided on their own documents, so a missing or unreadable plan never hides them.
 const decisionNeedsPlan = decision !== undefined && decision.card.kind === "approve_plan";
 const documentDecision = documentDecisionKind(decision?.card.kind);
 const documentNote = documentDecision === undefined ? null : <DocumentReadyNote kind={documentDecision} sessionId={row.task.sessionId ?? row.id} />;
 const actions: DecisionCardActions | undefined = decision === undefined ? undefined : (() => {
  const base = actionsFor(decision);
  return {
   ...base,
   ...(design === undefined ? {} : { design }),
   onApprove: async (tab, reason, extras) => { const result = await (extras === undefined ? base.onApprove(tab, reason) : base.onApprove(tab, reason, extras));if (result.kind === "decided") onDecided(row.id);return result; },
   onRequestChanges: async (reason, includedCommentIds) => { const result = await (includedCommentIds === undefined ? base.onRequestChanges(reason) : base.onRequestChanges(reason, includedCommentIds));if (result.kind === "decided") onDecided(row.id);return result; },
   onReject: async reason => { const result = await base.onReject(reason);if (result.kind === "decided") onDecided(row.id);return result; },
   onChoose: async action => { await base.onChoose(action);onDecided(row.id); },
  };
 })();
 const paneDecision: ReadDecision | undefined = decision?.card.kind !== "approve_plan" ? decision : {
  ...decision,
  card: {
   ...decision.card,
   actions: decision.card.actions.map(action => action.kind === "approve" ? { ...action, label: currentPlan?.version === undefined ? "Approve plan" : "Approve plan v" + String(currentPlan.version) } : action),
  },
 };
 async function answer(questionId: string, optionId: string) {
  if (row.task.sessionId === undefined || row.task.workflow?.round === undefined) throw new ApiError(409, "ANSWER_ON_SESSION_PAGE", "Answer this question on the task's session page.");
  const body = { requestId: crypto.randomUUID(), round: row.task.workflow.round, ...(row.task.workflow.revision === undefined ? {} : { revision: row.task.workflow.revision }), answers: [{ questionId, optionId }] };
  let checkAuthority: () => void = () => { throw new ApiError(409, "INTENT_NOT_WAITING", "Read the current task before answering."); };
  const result = await answerAction.run("answers", body, frozen => {
   checkAuthority();
   return createApiClient(host).send("POST", "/v1/app/sessions/" + encodeURIComponent(row.task.sessionId!) + "/answers", frozen, { parse: (value: unknown) => value }, { retry: "never", pendingIsUnknown: true });
  }, async () => {
   const person = await readSessionIdentity(host), latest = await createTaskSessionApi(host).read(row.task.sessionId!);
   checkAuthority = () => {
    const current = latest.body.kind === "task" ? openQuestionsOf(latest.body.task) : undefined;
    if (!isCurrentSessionRead(host, person, row.task.sessionId!, latest) || !["use", "edit"].includes(latest.you.level) || current?.round !== body.round || current.revision !== body.revision) throw new ApiError(409, "INTENT_NOT_WAITING", "These questions or your permissions changed. Read the current task before answering.");
   };
   checkAuthority();
  });
  if (result.kind !== "done") throw new ApiError(409, "PENDING", "Your answer is waiting for confirmation.");
  await Promise.all([query.invalidateQueries({ queryKey: ["decisions"] }), query.invalidateQueries({ queryKey: ["work"] })]);
  onDecided(row.id);
 }
 const question = decision?.card.kind === "answer_question" ? currentPlan?.questions.find(candidate => decision.card.id.endsWith(candidate.questionId)) ?? currentPlan?.questions[0] : undefined;
 const failedEval = decision?.card.kind === "choose_checks" ? proof.data?.items.find(item => item.kind === "eval" && item.verdict === "fail" && item.passed !== undefined && item.total !== undefined) : undefined;
 const pane: DecisionPane | undefined = decision === undefined ? undefined : {
  answers: answerAction.locked || question === undefined || question.options.length === 0 ? undefined : { options: question.options.map(option => ({ id: option.optionId, label: option.label })), onAnswer: optionId => answer(question.questionId, optionId) },
  evalResult: failedEval === undefined ? undefined : { passed: failedEval.passed!, total: failedEval.total!, bar: failedEval.bar },
  outcome: currentPlan?.headline,
  planChange: decision?.card.kind === "approve_plan" ? planChange : undefined,
  quickChange: row.path === "Quick spec" && ["approve_plan", "approve_requirements", "approve_design"].includes(decision.card.kind) && decision.card.risk === "low",
 };
 const rows = currentPlan === undefined ? [] : proofRows(currentPlan.requirements, proof.data?.items ?? [], currentPlan.tasks);
 // An unresolved answer removes every sender; the durable record keeps Check available.
 const openAnswers = answerAction.locked || readOnly || plan.isError || plan.failureCount > 0 ? undefined : (questionId: string, optionId: string) => answer(questionId, optionId);
 const run = row.task.run?.state === "RUNNING" ? row.task.run : undefined;
 const progress = run === undefined || run.steps.length === 0 ? null : <TaskRunningProgressView
  stages={run.steps.map(step => ({ id: step.id, label: step.name, state: step.status === "done" ? "done" : step.status === "running" ? "current" : step.status === "failed" ? "blocked" : "upcoming" }))}
  lastKnownStepId={run.currentStep?.id}
  activity="unknown"
  pageProjection={pageProjection}
  onCheck={() => { void query.invalidateQueries({ queryKey: ["work"] });void query.invalidateQueries({ queryKey: ["session"] }); }}
 />;
 const retryPlan = () => { void plan.refetch(); };
 const planPending = plan.isError && planNotWritten(plan.error);
 const planNote = plan.isError ? (planPending ? <p className="rv-muted" role="status" data-testid="plan-not-yet">{planAbsentLine(row.task)}</p> : <SectionError error={plan.error} label="this task's plan" retry={retryPlan} />) : null;
 const planFailedView = <PlanDecisionView taskTitle={row.title} plan={undefined} state={planPending ? "not-written" : "failed"} notWrittenLine={planAbsentLine(row.task)} ended={taskEndedWithoutPlan(row.task)} onRetry={planPending ? undefined : retryPlan} />;
 const proofBody = proof.isError ? (proofNotServed(proof.error) ? <p className="rv-muted" role="status" data-testid="proof-not-yet">Proof will appear here.</p> : <SectionError error={proof.error} label="the proof" retry={() => { void proof.refetch(); }} />) : null;
 const stageBody = (): ReactNode => {
  const pulls = row.task.pullRequests;
  // Only the spec and the task list need the plan: the proof and the activity are drawn from their own reads, so one failed read does not hide the others.
  // The short peek keeps the last readable plan as read-only context while a refresh fails (DEC 254zzz324); the answers and the plan decisions stay removed. The task page shows the failed state instead.
  const shownPlan = currentPlan ?? keptPlan;
  if (stage === "spec") return plan.isPending ? <Skeleton label="Loading the task" /> : plan.isError && shownPlan === undefined ? planFailedView : shownPlan === undefined ? planNote : <><fieldset disabled={answerAction.locked} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}><CommentScopeProvider taskId={row.id} plan={shownPlan} waiting={reviewWaiting(row.task.workflow)}><SpecStep plan={shownPlan} comments={comments.data ?? []} onAnswer={openAnswers} onComment={onComment} /></CommentScopeProvider></fieldset>{shownPlan.tasks.length > 0 && <BuildStep heading="Tasks" tasks={shownPlan.tasks} events={[]} />}
   {!wide && !compact && <details><summary>Plan history</summary>
    {/* The current readers carry no comparison or receipt identity. Never map the workflow revision or a generic decision outcome to either. */}
    <TaskHeldStatesView page="plan" onCheck={retryPlan} />
    <PlanRevisionView readState="ready" comparison={{ status: "unavailable" }} />
    <PlanStartReceiptView unavailable />
   </details>}
  </>;
  if (stage === "request") return plan.isError ? planFailedView : <RequestStep row={row} plan={currentPlan} />;
  if (stage === "build") return <>{plan.isPending ? <Skeleton label="Loading the task" /> : plan.isError ? planNote : currentPlan === undefined ? planNote : <BuildStep tasks={currentPlan.tasks} events={events.data ?? []} steer={row.group === "run" ? steer : undefined} steps={currentPlan.steps} finished={buildFinished} summary={buildSummary} />}{events.isError && <SectionError error={events.error} label="the build activity" retry={() => { void events.refetch(); }} />}
   <div className="rv-pane-gap">{proofBody ?? <ProofStep project={row.project} heading="Proof so far" rows={rows} items={proof.data?.items ?? []} failures={proof.data?.failures} failuresNotListed={proof.data?.failuresNotListed} requirements={proof.data?.requirements} plan={currentPlan?.requirements} />}</div></>;
  const proofPart = <>{plan.isError && planNote}{proofBody ?? <ProofStep project={row.project} rows={rows} items={proof.data?.items ?? []} failures={proof.data?.failures} failuresNotListed={proof.data?.failuresNotListed} requirements={proof.data?.requirements} plan={currentPlan?.requirements} />}</>;
  if (stage === "proof") return proofPart;
  return <>{proofPart}{/* The merge section on top (primary) already lists each pull request with its state: the card would show the same pull request a second time. */}
   {primary === undefined && <div className="rv-pane-gap">{pulls.length === 0 ? <p className="rv-muted" data-testid="no-pull-request">No pull request yet. Rovara opens it once the proof passes.</p> : pulls.map((pull, index) => <PullRequestCard key={index} pullRequest={pull} />)}</div>}</>;
 };
 const decisionPart = <div className="rv-pane-decision">{decision !== undefined && actions !== undefined && !(plan.isError && decisionNeedsPlan) ? <DecisionCard key={decision.card.id} decision={paneDecision!} actions={actions} pane={pane} /> : decision !== undefined && plan.isError && decisionNeedsPlan ? null : decision === undefined && receipt !== undefined && !readOnly && receipt.decision.card.kind !== "merge" ? <DecisionReceipt card={receipt.decision.card} outcome={receipt.outcome} at={receipt.at} inPane /> : <QuietCard row={row} decisionsError={decisionsError} wide={wide} retryOffered={retryOffered} />}</div>;
 const side = <aside className="rv-pane-side" aria-label="Cost, history and lessons"><TaskSideCards task={row.task} plan={currentPlan} events={events.data ?? []} /><LessonsUsedCard project={row.project} taskId={row.id} /></aside>;
 // The step tabs read the same rows as "Where this task is", so the two agree (G1204-147).
 const stepRowList = taskStepRows(row.task, failedSections(row.task, proof.data?.items), currentPlan?.version);
 const buildFinished = stepRowList.find(entry => entry.id === "build")?.state === "done";
 const buildSummary = [
  ...row.task.pullRequests.flatMap(pull => pull.number === undefined ? [] : ["Opened pull request #" + String(pull.number) + (pull.repository === undefined ? "" : " in " + pull.repository)]),
  ...(proof.data === undefined || proof.data.items.length === 0 ? [] : [String(proof.data.items.filter(item => item.verdict === "pass").length) + " of " + String(proof.data.items.length) + " recorded checks passed"]),
 ];
 const sections = <StepRail task={row.task} rows={row.step === "merged" || row.task.workflow?.state === "COMPLETE" ? stepRowList : undefined} failed={failedSections(row.task, proof.data?.items)} step={row.step} tone={row.tone} selected={stage} onSelect={step => setShown(stageOf(step))} />;
 const runningHeld = row.task.status === "RUNNING" || run !== undefined ? <TaskHeldStatesView page="running" label="Latest activity" onCheck={() => { void query.invalidateQueries({ queryKey: ["work"] });void query.invalidateQueries({ queryKey: ["session"] }); }} /> : null;
 const rail = progress === null ? <>{sections}{runningHeld}</> : <>{progress}<details><summary>Browse task sections</summary>{sections}</details></>;
 if (compact) return <><TaskActionNotice key={answerAction.pendingKey} pending={answerAction.unconfirmed} recovery={answerAction.recovery} taskHref={"/app/sessions/" + encodeURIComponent(row.task.sessionId ?? row.id)} check={() => plan.refetch()} />{decision !== undefined && decisionPart}{documentNote ?? (stage === "spec" && stageBody())}<LessonsUsedCard project={row.project} taskId={row.id} /></>;
 if (wide) {
  // A list group is not a workflow observation. Never infer progress from it.
  const hasDecision = decision !== undefined && actions !== undefined && !(plan.isError && decisionNeedsPlan);
  const planVersion = currentPlan?.version, guard = (body: ReactNode) => <fieldset className="rv-task-content-guard" disabled={pageLocked}>{body}</fieldset>;
  // The pull request waits on someone else's approval: the tracker says that, not "your merge decision" (the merge card and the header say the same, G1204-64).
  const approvalWait = (taskChip === "waiting_for_approval" || taskChip === "waiting_for_merger") && row.step === "pull_request";
  const waitWords = approvalWait ? APPROVAL_WAIT_WORDS[taskChip === "waiting_for_merger" ? "merger" : "teammate"] : row.step === "pull_request" ? "Waiting for your merge decision" : decision?.card.kind === "approve_plan" && planVersion !== undefined ? "Waiting for your decision on v" + String(planVersion) : "Waiting for your decision";
  const failed = failedSections(row.task, proof.data?.items);
  // Every step the task went through, in the project's How we work words, each as its own row: the finished ones ticked, the current one marked, the rest still ahead. Only served facts decide (api/work.ts `taskStepRows`).
  const stepRows = taskStepRows(row.task, failed, planVersion);
  const firstOpen = stepRows.findIndex(item => item.state !== "done");
  const railItems: TaskTimelineItem[] = stepRows.map((item, index): TaskTimelineItem => {
   // The primary card's own word (the PR feedback card) names the current step: the first step not yet finished, from the same read as the card.
   if (index === firstOpen && railOverride !== undefined) return { id: item.id, title: item.name, state: railOverride.state, detail: railOverride.detail };
   // Requirements and Design link to their own sections below once the task has kept them (G1204-145).
   const linked = (item.id === "requirements" || item.id === "design") && row.task.workflow?.artifactTypes?.includes(item.id) === true;
   return { id: item.id, title: item.name, ...(linked ? { href: "#" + documentAnchor(item.id as "requirements" | "design") } : {}),
    state: item.state === "current" ? "running" : item.state === "attention" ? "attention" : item.state === "blocked" || item.state === "waiting" ? (approvalWait && item.id === "pull_request" ? "waiting" : "needs_you") : item.state === "done" ? "done" : "next",
    detail: item.state === "attention" ? (item.reason === undefined ? "Needs attention" : "Needs attention: " + item.reason) : item.state === "current" ? "Current step" : item.state === "blocked" ? "Blocked" : item.state === "waiting" ? waitWords : item.state === "done" ? (item.id === "request" ? "Submitted" : item.approved === true ? "Approved" : undefined) : undefined,
   };
  });
  const headline = currentPlan?.headline;
  const context = progress ?? (hasDecision && decision?.card.kind === "approve_plan" && planChange !== undefined ? <PlanChangeRail facts={planChange} /> : <aside className="rv-task-context" aria-label="Where this task is">{primary !== undefined && headline !== undefined && <section className="rv-task-change-summary" aria-label="What this change does"><h2>What this change does</h2><p><VisibleText text={headline} /></p></section>}<h2>Where this task is</h2><TaskTimeline items={railItems} /></aside>);
  const section = (label: string, summary: ReactNode, body: ReactNode, open = false, attrs: { id?: string; "data-testid"?: string; onToggle?: (event: React.SyntheticEvent<HTMLDetailsElement>) => void } = {}) => <details className="rv-task-section" open={open || undefined} {...attrs}><summary><TaskMark kind="chevron" /><strong>{label}</strong><span className="rv-task-section-summary">{summary}</span></summary><div className="rv-task-section-body">{body}</div></details>;
  const tasks = currentPlan?.tasks ?? [], runningAt = tasks.findIndex(task => task.status === "running");
  const currentCard = primary === undefined && !hasDecision && stage === "build";
  // Where the chosen step's content is drawn: with nothing waiting on the person it fills the top of the page (the tabs sit just above it); with a decision or a primary card above, it opens under the tabs (G1204-147).
  const topShowsStage = primary === undefined && !hasDecision;
  const selectedBelow = shown !== undefined && stage !== "spec" && stage !== "request" && !currentCard && (hasDecision || primary !== undefined);
  const stamp = (at: string) => clockTime(at) ?? "";
  const log = events.data ?? [], last = log[log.length - 1], endedAs = row.task.status === "CLOSED" || row.task.status === "CANCELLED" ? "stopped" as const : taskEnding(undefined, row.task)?.kind;
  // Code's "Now at IMPLEMENT" line reads in How we work's names ("Now at Build"), and as where the task ended once it has ("Failed at Build").
  const lastText = last === undefined ? undefined : stageLineWords(stripTerminalEscapes(last.text ?? last.kind), endedAs);
  const cardTitle = runningAt >= 0 ? tasks[runningAt]!.title : row.need ?? run?.currentStep?.name ?? row.line;
  const card = <DecisionFrame as="section" title={cardTitle} actions={null} className="rv-task-primary rv-task-current">
   <p className="rv-task-subline">{"Build" + (runningAt >= 0 ? ", plan item " + String(runningAt + 1) + " of " + String(tasks.length) : "")}{runningHeld}</p>
   <div className="rv-task-session-slot">{sessionEntry}</div>
   {guard(<>
    {plan.isError ? (planPending ? null : planNote) : tasks.length > 0 ? <ol className="rv-task-checklist" aria-label="Plan items">{tasks.map((task, index) => <li key={task.id} data-task={task.id} data-state={task.status} aria-current={task.status === "running" ? "step" : undefined}><TaskMark kind={task.status === "done" ? "done" : task.status === "running" ? "running" : task.status === "blocked" ? "attention" : "next"} /><span>{index + 1} · <VisibleText text={task.title} /></span><span className="rv-visually-hidden">, {TASK_WORDS[task.status]}</span></li>)}</ol> : planVersion !== undefined ? null : <p className="rv-muted">No plan items recorded yet.</p>}
    <details className="rv-task-log"><summary><TaskMark kind="chevron" /><span className="rv-task-log-label">Live log</span>{lastText !== undefined && <code><VisibleText text={lastText} /></code>}</summary>{log.length === 0 ? <p className="rv-muted">No activity recorded yet.</p> : <div className="rv-live" role="log" aria-label="What Rovara is doing">{log.slice(-LIVE_LINES).map(line => <div key={line.seq}><b>{stamp(line.at)}</b> <VisibleText text={stageLineWords(stripTerminalEscapes(line.text ?? line.kind), line === last ? endedAs : undefined)} /></div>)}</div>}</details>
    {row.group === "run" && steer !== undefined && <details className="rv-task-steer" open={steer.kind === "unavailable" || undefined}><summary><TaskMark kind="chevron" /><span>Steer this task</span></summary><SteerBox steer={steer} label="task" /></details>}
    {events.isError && !plan.isError && <SectionError error={events.error} label="the build activity" retry={() => { void events.refetch(); }} />}
   </>)}
   <div className="rv-task-stop-row"><span className="rv-task-stop-slot" ref={registerStop} />{!onMac && <span className="rv-muted rv-task-stop-note">{STOP_KEEPS_FILES_NOTE}</span>}</div>
  </DecisionFrame>;
  const quiet = <QuietCard row={row} decisionsError={decisionsError} wide retryOffered={retryOffered} />;
  return <article className="rv-task-pane rv-task-composition wide" aria-label={"Task: " + row.title} data-task-id={row.id}>
   <h2 className="rv-visually-hidden">This task</h2>
   <TaskActionNotice key={answerAction.pendingKey} pending={answerAction.unconfirmed} recovery={answerAction.recovery} taskHref={"/app/sessions/" + encodeURIComponent(row.task.sessionId ?? row.id)} check={() => plan.refetch()} />
   <MantineAppearance><Flex className="rv-task-columns" direction={split ? "row" : "column"} align="stretch" gap="lg">
    <Box className="rv-task-reading" miw={0} flex={split ? "1 1 0" : undefined}>
    {primary !== undefined ? <>{primary}<div className="rv-task-session-slot">{sessionEntry}</div></> : !hasDecision && plan.isError && (stage === "spec" || stage === "request") ? <>{guard(<>{sections}{stageBody()}</>)}<div className="rv-task-session-slot">{sessionEntry}</div>{quiet}</> : hasDecision ? <>{guard(decisionPart)}<div className="rv-task-session-slot">{sessionEntry}</div></> : currentCard ? <>{guard(sections)}{card}{quiet}</> : <><DecisionFrame as="section" title={row.need ?? run?.currentStep?.name ?? row.line} actions={null} className="rv-task-primary">{guard(<>{sections}{stageBody()}</>)}</DecisionFrame><div className="rv-task-session-slot">{sessionEntry}</div>{quiet}</>}
    {guard(<>
    {(["requirements", "design"] as const).filter(name => row.task.workflow?.artifactTypes?.includes(name) === true).map(name => <TaskDocumentSection key={name} frame={section} taskId={row.id} name={name} canComment={onComment !== undefined} waiting={reviewWaiting(row.task.workflow)} taskHref={"/app/sessions/" + encodeURIComponent(row.task.sessionId ?? row.id)} />)}
    {section("Plan and changes", plan.isError ? (planPending ? (taskEndedWithoutPlan(row.task) ? "No plan" : "Plan not written yet") : "Plan unavailable") : currentPlan === undefined ? "Loading plan" : (planVersion === undefined ? "Plan" : "Plan v" + String(planVersion)) + (tasks.length === 0 ? "" : " · " + String(tasks.length) + (tasks.length === 1 ? " item" : " items")), <>{row.task.advisoryPlanFailure !== undefined && <p className="rv-muted rv-task-step-note"><VisibleText text={"The plan review didn't run: " + row.task.advisoryPlanFailure} /></p>}{(hasDecision || primary !== undefined && shown !== undefined) && (stage === "spec" || stage === "request") && stageBody()}{(stage !== "spec" && stage !== "request" || currentCard) && (planNote ?? (currentPlan === undefined ? null : <SpecStep plan={currentPlan} comments={comments.data ?? []} onAnswer={openAnswers} onComment={onComment} />))}{!topShowsStage && sections}{selectedBelow && <div className="rv-task-selected-section" data-testid="selected-stage">{stageBody()}</div>}</>, hasDecision && !approvalReceipt && (stage === "spec" || stage === "request") || selectedBelow)}
    {section("Checks and reviews", proof.isError ? "Proof unavailable" : proof.data === undefined ? "Loading proof" : proof.data.items.length === 0 ? "Recorded results appear here" : recordedResultsWords(proof.data.items), ((topShowsStage && !currentCard) || selectedBelow) && (stage === "build" || stage === "proof" || stage === "pull_request") ? <p className="rv-muted">Recorded proof is shown above.</p> : proofBody ?? <ProofStep project={row.project} rows={rows} items={proof.data?.items ?? []} failures={proof.data?.failures} failuresNotListed={proof.data?.failuresNotListed} requirements={proof.data?.requirements} plan={currentPlan?.requirements} />)}
    {section("Activity", events.isError ? "Activity unavailable" : events.data === undefined ? "Loading activity" : activitySummary(events.data), <>{events.isError && !currentCard && <SectionError error={events.error} label="the activity" retry={() => { void events.refetch(); }} />}<TaskSideCards task={row.task} plan={currentPlan} events={events.data ?? []} /></>)}
    {section("About this task", aboutSummary ?? [row.project, startedFromLine(row.task)].filter((part): part is string => part !== undefined).join(" · "), <>{aboutExtra}<LessonsUsedCard project={row.project} taskId={row.id} /></>)}
    </>)}
   </Box>
    <Box miw={0} w={split ? "clamp(220px, 29%, 340px)" : "100%"} flex="0 0 auto"
     display={conversationOpen ? "none" : "block"}>{guard(context)}</Box>
   </Flex></MantineAppearance>
  </article>;
 }
 return <article className="rv-task-pane" aria-label={"Task: " + row.title} data-task-id={row.id}>
  <TaskActionNotice key={answerAction.pendingKey} pending={answerAction.unconfirmed} recovery={answerAction.recovery} taskHref={"/app/sessions/" + encodeURIComponent(row.task.sessionId ?? row.id)} check={() => plan.refetch()} />
  <header className="rv-pane-head">
   <p className="rv-eyebrow"><VisibleText text={row.project} />{row.path === undefined ? "" : " · " + row.path}{fullPage !== undefined && <Link className="rv-pane-full" to={fullPage}>Open the full page <kbd>O</kbd></Link>}</p>
   <h2 data-testid="pane-title"><VisibleText text={row.title} /></h2>
   {rail}
  </header>
  <div className="rv-pane-grid">
   {decisionPart}
   <div className="rv-pane-main">{stage === "spec" && documentNote !== null ? documentNote : stageBody()}</div>
   {side}
  </div>
 </article>;
}
