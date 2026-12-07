import { type WorkflowOwnerAuthority, type WorkflowSnapshot } from "./task-workflow-node.js";
/** The reason the owner's request for changes carries in the workflow's decision history (fixed words, never the message). Later coding rounds read it as one of the owner's plan instructions, so it says what holds. */
export declare const WORKFLOW_REVISE_PLAN_DECISION_REASON = "The plan was revised to include a change the owner sent as a live message while coding ran.";
/** What the plan can take in: a workflow with no custom sequence (Rovara Code's own sequence is not custom), no pull request opened, no fix round in flight and an approved coding plan to revise. Anything else keeps the round-2 words (Retry coding, or a new task). */
export declare function workflowReviseShapeOk(workflow: Pick<WorkflowSnapshot, "path" | "reviewPhase" | "artifacts"> & {
    program?: unknown;
    pullRequests?: readonly unknown[] | undefined;
    fixSource?: unknown;
}): boolean;
/** The block reason coding stops with when the owner's live message asked for a change outside the approved plan: the one that offers Revise the plan when the plan can take the change in. */
export declare function liveSteerCodingBlockReason(workflow: Parameters<typeof workflowReviseShapeOk>[0]): string;
/** Whether Slack, the task page and the route offer Revise the plan: coding is blocked with the revise reason and the plan can still take the change in. */
export declare function workflowReviseOffered(workflow: Pick<WorkflowSnapshot, "stage" | "state" | "blockReason"> & Parameters<typeof workflowReviseShapeOk>[0]): boolean;
/**
 * The reasons a coding step is blocked with when a stop ended it (the owner's Stop & redirect, or a worker that went away): the sentence `stepEndedWords` writes, and the phrase
 * (`<step> operation ended <status>`) a task blocked before that wording changed still holds.
 */
export declare const WORKFLOW_CODING_STOPPED_REASONS: readonly string[];
/**
 * Whether Stop & redirect "this changes the plan" can take the stopped coding step to planning: coding is blocked because its run was stopped, and the plan can take the change in (the same shape rule
 * as Revise the plan). Replaces: `workflowReviseOffered` as the only gate of `revisePlanWithLiveChange` (that gate stays for a live message that asked for a change outside the plan).
 */
export declare function workflowRedirectReviseOffered(workflow: Pick<WorkflowSnapshot, "stage" | "state" | "blockReason"> & Parameters<typeof workflowReviseShapeOk>[0]): boolean;
/**
 * The owner sends coding that stopped for their live message back to planning: PLAN/READY at the next revision, with their request for changes to the approved plan recorded. Only the task owner may;
 * the request id may not have been used before (the broker answers a repeat of its own request before it gets here). What belonged to the plan being replaced is dropped (its plan check, its browser and
 * API state, its ordered-work approval): the revised plan is checked and approved afresh. The candidate, checks and reviews of the earlier code stay, as they do when a plan is sent back from review.
 */
export declare function revisePlanWithLiveChange(currentInput: unknown, input: {
    requestId: string;
    actorId: string;
    now: string; /** Stop & redirect "this changes the plan": the owner stopped the step, no live message's re-approval stop did. */
    redirect?: true;
}, authority?: WorkflowOwnerAuthority): WorkflowSnapshot;
/** The reason the owner's request for changes carries when they re-plan because people edited the spec (fixed words, never the spec's text). */
export declare const WORKFLOW_SPEC_REPLAN_DECISION_REASON = "People edited the spec pull request, so the plan is being revised to match the spec.";
/**
 * Whether a task can go back to planning because its spec changed: the code is waiting (at review, or ready to open its pull requests), no pull request is open yet (the held code pull requests
 * are what waits for the owner), no fix round is in flight, there is no custom sequence, and an approved plan to revise exists. Anything else keeps the owner's other choices (Keep, or Continue
 * without the spec).
 */
export declare function workflowSpecReplanOffered(workflow: Pick<WorkflowSnapshot, "stage" | "state"> & Parameters<typeof workflowReviseShapeOk>[0]): boolean;
/**
 * The owner sends the work back to planning because people edited the spec: PLAN/READY at the next revision, recorded as the owner's request for changes to the approved plan (the ordinary gate
 * decision). The planner writes the revised plan and the owner approves it afresh before anything is built from it; nothing here approves anything. Like `revisePlanWithLiveChange` in every other way:
 * owners only (or the People list's authority), a request id used once, and what belonged to the plan being replaced is dropped while the code's history stays.
 */
export declare function replanForChangedSpec(currentInput: unknown, input: {
    requestId: string;
    actorId: string;
    now: string;
}, authority?: WorkflowOwnerAuthority): WorkflowSnapshot;
