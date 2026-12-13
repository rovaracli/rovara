// The step names every page uses for how a task goes. They are Code's own (contracts `task-words`: `STAGE_ORDER` and `STAGE_LABEL`, Plan, Build, Proof, Pull request), the same four the task page, Slack and Linear say, so Models, Spending, How we
// work, the pipeline tab and the lists never keep a set of their own. Understanding the task is part of Plan; the code review and the security review are part of Proof; the wait for the merge is part of Pull request.
import { STAGE_LABEL, STAGE_ORDER, stageOfWorkflowStage } from "@agentx/contracts/web";

/** The id of a step: Code's stage ids, in the order a task moves through them (`plan`, `build`, `proof`, `pull_request`). */
export type StepStage = (typeof STAGE_ORDER)[number];
export const STEP_STAGES: readonly StepStage[] = STAGE_ORDER;
/** The name of a step, as Code words it. */
export type StepName = string;
export const STEP_NAMES: readonly StepName[] = Object.freeze(STAGE_ORDER.map(stage => STAGE_LABEL[stage]));
export const stepNameOf = (step: StepStage): StepName => STAGE_LABEL[step];
/** What happens in each step, in one plain line. */
export const STEP_HAPPENS: Readonly<Record<StepStage, string>> = Object.freeze({
 plan: "Reads the task and the code, writes the requirements and the plan.",
 build: "Writes the code and the tests.",
 proof: "Runs the checks, gathers the proof and takes a second look at the change, including the security review.",
 pull_request: "Opens the pull request and answers what reviewers say on it.",
});
/**
 * Code's workflow stage for each id a page may hold: the workflow's own stage names (`UNDERSTAND`, `VERIFY` ...) and the stage ids the model settings and the spend split use (`plan_check`, `code_review`, `pr` ...). The step is then Code's
 * (`stageOfWorkflowStage`), never a mapping of this page's. An id this build does not know has no step.
 */
const WORKFLOW_STAGE: Readonly<Record<string, string>> = Object.freeze({
 understand: "UNDERSTAND", plan: "PLAN", planner: "PLAN", plan_check: "PLAN_CRITIQUE", plan_critique: "PLAN_CRITIQUE", plan_review: "PLAN_REVIEW",
 build: "IMPLEMENT", implement: "IMPLEMENT", code: "IMPLEMENT",
 check: "VERIFY", verify: "VERIFY", proof: "VERIFY", review: "REVIEW", code_review: "REVIEW", security_review: "REVIEW",
 pr: "PULL_REQUEST", pull_request: "PULL_REQUEST", wait_for_merge: "WAIT_FOR_MERGE",
});
/** The step a stage id belongs to, as its id (`undefined`: an id this build does not know, or one that is no step of its own, such as a merged task). */
export function stepStageOf(stage: string): StepStage | undefined {
 const workflow = Object.hasOwn(WORKFLOW_STAGE, stage.trim().toLowerCase()) ? WORKFLOW_STAGE[stage.trim().toLowerCase()] : undefined;
 const step = workflow === undefined ? undefined : stageOfWorkflowStage(workflow);
 return step === undefined || step === "done" ? undefined : step;
}
/** The name of the step a stage id belongs to ("Plan", "Build", "Proof", "Pull request"). */
export const stepOfStage = (stage: string): StepName | undefined => { const step = stepStageOf(stage); return step === undefined ? undefined : STAGE_LABEL[step]; };
