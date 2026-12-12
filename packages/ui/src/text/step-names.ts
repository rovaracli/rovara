// The four step names every page uses for how a task goes: Plan, Build, Check, Review (owner decision 2026-12-11, mocks-1211 frame 10).
// Understanding the task is part of Plan; the security review is part of Review, so neither is a row of its own. One list, so Models, Spending,
// How we work and the lists say the same words. ("Check" stays "Check" until the owner says "Proof".)
export const STEP_NAMES = Object.freeze(["Plan", "Build", "Check", "Review"] as const);
export type StepName = (typeof STEP_NAMES)[number];
/** A Full task writes two documents before the plan, so its task page names two more steps first: Requirements and Design (then the same four). */
export const FULL_STEP_NAMES = Object.freeze(["Requirements", "Design", ...STEP_NAMES] as const);
/** What happens in each step, in one plain line. */
export const STEP_HAPPENS: Readonly<Record<StepName, string>> = Object.freeze({
 Plan: "Reads the task and the code, writes the requirements and the plan.",
 Build: "Writes the code and the tests.",
 Check: "Runs the checks and gathers the proof.",
 Review: "A second look at the change, including the security review.",
});
/** The step a Code stage id belongs to (Code's stage ids and its workflow stages; an id this build does not know has no step). The pull request and the wait for the merge come after the review, so they are Review. */
const STAGE_STEP: Readonly<Record<string, StepName>> = Object.freeze({
 understand: "Plan", plan: "Plan", plan_check: "Plan", plan_critique: "Plan", plan_review: "Plan", planner: "Plan",
 build: "Build", implement: "Build", code: "Build",
 check: "Check", verify: "Check", proof: "Check",
 review: "Review", code_review: "Review", security_review: "Review", pull_request: "Review", wait_for_merge: "Review", merged: "Review",
});
export const stepOfStage = (stage: string): StepName | undefined => STAGE_STEP[stage.trim().toLowerCase()];
