import { useTaskPagePolicy } from "./task-page-policy.js";
import { Suspense, lazy } from "react";
import { errorRefKey, noChangeHasThread, type ErrorRef } from "@agentx/contracts/web";
import { Button } from "../../design/Button.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import type { ReadSession } from "./SessionHeader.js";
import { ChainSections } from "./ChainSections.js";
import { UnderstandQuestions } from "./UnderstandQuestions.js";
import { NoChangeSection } from "./NoChangeSection.js";
import { taskWords } from "../../text/task-words.js";
import { STEP_NAMES, type StepName } from "../../text/step-names.js";
import { AnsweredSection } from "./AnsweredSection.js";
import { ModelFallbackNotes } from "./ModelFallbackNotes.js";
import { LoadedKnowledgePanel } from "./LoadedKnowledgePanel.js";
import { ReviewChoices } from "./ReviewChoices.js";
import { ReviewResults, SecurityTierLine } from "./ReviewResults.js";
import { useTaskProof } from "../../api/work.js";
import { visibleAnchor, workflowStateWords, type ReadTask, type CommentOnPart } from "./workspace-types.js";
// Fix with agent is its own chunk: it is fetched only where the session view offers it.
const FixWithAgentPanel = lazy(async () => ({ default: (await import("./FixWithAgentPanel.js")).FixWithAgentPanel }));
// The four step names every page uses (text/step-names.ts). Code's stage names fold into them: understanding and the plan check are part of Plan; the pull request and the wait for the merge come after the review, so they show under Review.
const STAGES: readonly StepName[] = STEP_NAMES;
const WORKFLOW_STEP: Record<string, StepName> = { UNDERSTAND: "Plan", PLAN: "Plan", PLAN_REVIEW: "Plan", IMPLEMENT: "Build", VERIFY: "Check", REVIEW: "Review", PULL_REQUEST: "Review", WAIT_FOR_MERGE: "Review", MERGED: "Review" };
/** What a starting session is doing before its first stage: Code is preparing the workspace (the repository and its dev container). */
export const SETTING_UP = "Setting up the workspace: getting the repository and its dev container ready. This usually takes 4 to 6 minutes.";
const stepWords: Record<string, string> = { pending: "Not started", running: "Working", waiting: "Waiting", done: "Finished", failed: "Failed" };
export function PipelineTab({ session, task, onComment, receiptInPage = false, reviewInPage = false }: { receiptInPage?: boolean; /** The task page draws the review decision at its top. */ reviewInPage?: boolean; session: ReadSession; task?: ReadTask | undefined; onComment?: CommentOnPart | undefined }) {
 const page = useTaskPagePolicy();
 // Which reviews cannot block comes from Code's checks read (through the proof index); asked only for a task whose reviews carry Code's gate marker.
 const gateMarked = (task?.workflow?.reviews ?? []).some(review => (review as { reviewGate?: unknown }).reviewGate !== undefined);
 const gates = useTaskProof(gateMarked ? task?.taskId : undefined).data?.reviewGates;
 if (session.body.kind === "chain") return <ChainSections session={session} />;
 // While the session is starting, Code is still setting up its workspace: no stage has begun, so none is marked and the page says what is happening.
 const settingUp = session.status === "starting";
 const blockReason = task?.workflow?.state === "BLOCKED" && typeof task.workflow.blockReason === "string" && task.workflow.blockReason !== "" ? task.workflow.blockReason : undefined;
 return <section aria-label="Work progress">{task?.workflow && <><ol className="rv-pipeline" aria-label="Task stages">{STAGES.map(stage => <li key={stage} {...(!settingUp && WORKFLOW_STEP[task.workflow!.stage] === stage ? { "aria-current": "step" as const } : {})}>{stage}</li>)}</ol><p className="rv-muted" role="status">{settingUp ? SETTING_UP : blockReason === undefined ? workflowStateWords(task.workflow.state) : <VisibleText text={"Stopped: " + taskWords(blockReason, noChangeHasThread(task?.share))} />}</p></>}
 {task && <SecurityTierLine task={task} />}
 {task && <ReviewResults task={task} gates={gates} />}
 {task && !reviewInPage && <ReviewChoices session={session} task={task} />}
 {task && <ModelFallbackNotes task={task} />}
 {task && <NoChangeSection task={task} />}
 {task?.workflow && <LoadedKnowledgePanel project={session.project} taskId={task.taskId} />}
 {task && !receiptInPage && <AnsweredSection session={session} task={task} />}
 {task?.run && <ol className="rv-run-steps">{task.run.steps.map(step => { const anchor = visibleAnchor(session, "step", step.id);return <li key={step.id}><details open={task.run?.currentStep?.id === step.id}><summary><VisibleText text={step.name} /> <span className="rv-muted">{stepWords[step.status] ?? "Status unavailable"}</span></summary>{step.report !== undefined && <p className="rv-evidence-text"><VisibleText text={step.report} /></p>}{anchor && onComment && <Button variant="quiet" aria-label={"Comment on " + visibleText(step.name)} onClick={event => onComment(anchor, event.currentTarget)}>Comment on this step</Button>}</details></li>; })}</ol>}
 {page === undefined && session.you.live?.fix === true && session.errorRef !== undefined && <Suspense fallback={null}><FixWithAgentPanel key={errorRefKey(session.errorRef as ErrorRef)} sessionId={session.sessionId} errorRef={session.errorRef} /></Suspense>}
 {!task?.workflow && !task?.run && <p className="rv-evidence-text"><VisibleText text={session.peek ?? session.step ?? "No work details are available yet."} /></p>}
 <UnderstandQuestions session={session} task={task} />
 {/* PLAN6: critic reports, timing and merge controls stay with their owning implementation. */}
 </section>;
}
