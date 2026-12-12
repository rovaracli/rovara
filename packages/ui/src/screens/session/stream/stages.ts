// The stages of one task page (Batch 1204Y): the row that is both the progress and the menu. A Full task shows Requirements, Design, Plan, Changes, Proof and Pull request; a Quick task shows
// the last four. Each stage has a state, worked out from what the page already reads: the workflow's stage and state, the card that waits on the person and whether each document is approved.

import type { MergeAskKind } from "./merge-ask-state.js";
import { FULL_STEP_NAMES } from "../../../text/step-names.js";

export type StageId = "requirements" | "design" | "plan" | "changes" | "checks" | "pull-request";
/** "waiting": something other than Rovara holds the stage (a teammate's approval, a draft, held proof); it never spins. Only "working" does: Rovara itself is doing something. */
export type StageState = "todo" | "working" | "need" | "waiting" | "done" | "failed";
export type DocumentStage = "requirements" | "design" | "plan";

export const FULL_STAGES: readonly StageId[] = ["requirements", "design", "plan", "changes", "checks", "pull-request"];
export const QUICK_STAGES: readonly StageId[] = ["plan", "changes", "checks", "pull-request"];
/** The words on the row: the step names every page uses (text/step-names.ts), in the row's order. "changes", "checks" and "pull-request" are only the panels' addresses (`#changes`, `#checks`, `#pull-request`). */
export const STAGE_LABEL: Readonly<Record<StageId, string>> = Object.freeze(Object.fromEntries(FULL_STAGES.map((id, index) => [id, FULL_STEP_NAMES[index]!])) as Record<StageId, string>);
/** What a stage that has not been reached says it will hold. */
export const STAGE_NOT_YET: Readonly<Record<StageId, string>> = {
 requirements: "Not written yet. Rovara writes the requirements first.",
 design: "Not written yet. Rovara writes the design after you approve the requirements.",
 plan: "Not written yet. The plan lists the steps and the check for each requirement. You approve it before any code changes.",
 changes: "No changes yet. Files and the diff show here as Rovara builds.",
 checks: "No proof yet. Each requirement gets a check; the results show here.",
 "pull-request": "No pull request yet. Rovara opens one when the checks pass.",
};
const STATE_WORDS: Readonly<Record<StageState, string>> = { todo: "not started", working: "in progress", need: "waiting for you", waiting: "waiting", done: "done", failed: "stopped" };
export const stateWords = (state: StageState): string => STATE_WORDS[state];

/**
 * The Pull request stage while the task waits for a merge (G1204-193): its mark and its badge come from the same merge read as the Now bar (`mergeAskWords`), so the row never says "In progress" and spins while the
 * pull request waits on a teammate, a draft, failing checks or held proof. Only a state in which Rovara itself is working (reading the merge state, checking a new head) spins.
 */
export const MERGE_STAGE: Readonly<Partial<Record<MergeAskKind, { state: StageState; words: string }>>> = {
 ready: { state: "need", words: "Ready" },
 // This page's own Merge press was answered: the stage is done at once, without waiting for the task's tracking.
 merged: { state: "done", words: "Merged" },
 draft: { state: "waiting", words: "Draft" },
 held: { state: "waiting", words: "Proof held" },
 approval: { state: "waiting", words: "Waiting on a teammate" },
 failing: { state: "failed", words: "Checks failing" },
 changes: { state: "waiting", words: "Changes requested" },
 conflict: { state: "failed", words: "Conflict" },
 changed: { state: "working", words: "Checking the new head" },
 not_ready: { state: "waiting", words: "Not ready" },
 checking: { state: "working", words: "Checking" },
 read_failed: { state: "waiting", words: "Couldn't read" },
};
/** The merge read's mark for the Pull request stage, only while the workflow waits for a merge. */
export const mergeStageOf = (facts: StageFacts): { state: StageState; words: string } | undefined => facts.workflow?.stage === "WAIT_FOR_MERGE" && facts.merge !== undefined ? MERGE_STAGE[facts.merge] : undefined;

export interface StageFacts {
 /** What the merge read says about the pull request (see `mergeAskWords`), when the task has one. */
 merge?: MergeAskKind | undefined;
 workflow: { stage?: string | undefined; state?: string | undefined; path?: string | undefined; artifacts?: ReadonlyArray<{ type: string }> | undefined } | undefined;
 /** The kind of the card that waits on the person for this task, and the documents its tabs still wait for (a Full task's requirements and design come as one card with two tabs). */
 card?: { kind: string; openTabs?: readonly string[] | undefined } | undefined;
 /** Whether each document is approved, as its own read says (undefined: not read, or not there). */
 approved: Readonly<Partial<Record<DocumentStage, boolean | undefined>>>;
}

/** A Full task has requirements and a design (Code names its path "FULL", and it holds those documents once written); a Quick one (and a task with no workflow) has only the plan. */
export const stagesOf = (workflow: StageFacts["workflow"]): readonly StageId[] => (workflow?.path === "FULL" || workflow?.artifacts?.some(artifact => artifact.type === "requirements" || artifact.type === "design") === true ? FULL_STAGES : QUICK_STAGES);

const PLANNING: ReadonlySet<string> = new Set(["UNDERSTAND", "PLAN", "PLAN_CRITIQUE", "PLAN_REVIEW"]);
const isDocument = (id: StageId): id is DocumentStage => id === "requirements" || id === "design" || id === "plan";
const CARD_STAGE: Readonly<Record<string, StageId>> = { approve_requirements: "requirements", approve_design: "design", approve_plan: "plan" };

/** The stage the waiting card belongs to: a document card names its document (or the first of its open tabs); any other card belongs to the stage the task is at. */
function cardStage(facts: StageFacts, stages: readonly StageId[], current: StageId | undefined): StageId | undefined {
 const card = facts.card;
 if (card === undefined) return undefined;
 const tab = card.openTabs?.map(name => CARD_STAGE["approve_" + name]).find(id => id !== undefined && stages.includes(id));
 if (tab !== undefined) return tab;
 const own = CARD_STAGE[card.kind];
 if (own !== undefined && stages.includes(own)) return own;
 return current;
}

/** The stage the workflow is at, as a stage of the row (the first document not yet approved while it plans). */
function currentStage(facts: StageFacts, stages: readonly StageId[]): StageId | undefined {
 const stage = facts.workflow?.stage;
 if (stage === undefined) return undefined;
 if (PLANNING.has(stage)) return stages.find(id => isDocument(id) && facts.approved[id] !== true);
 if (stage === "IMPLEMENT") return "changes";
 if (stage === "VERIFY" || stage === "REVIEW") return "checks";
 if (stage === "PULL_REQUEST" || stage === "WAIT_FOR_MERGE" || stage === "MERGED") return "pull-request";
 return undefined;
}

/** The state of every stage of the row. */
export function stageStates(facts: StageFacts, stages: readonly StageId[]): Record<StageId, StageState> {
 const states: Record<StageId, StageState> = { requirements: "todo", design: "todo", plan: "todo", changes: "todo", checks: "todo", "pull-request": "todo" };
 const stage = facts.workflow?.stage, state = facts.workflow?.state;
 const current = currentStage(facts, stages), waiting = cardStage(facts, stages, current);
 const order = stages.indexOf(current ?? stages[0]!);
 const merged = stage === "MERGED", closed = stage === "CLOSED";
 for (const [index, id] of stages.entries()) {
  if (merged) { states[id] = "done";continue; }
  if (isDocument(id) && facts.approved[id] === true) { states[id] = "done";continue; }
  if (waiting === id) { states[id] = "need";continue; }
  // The stages before the one the task is at are done (the documents only when approved, for a task that was closed while it planned).
  if (current !== undefined && index < order && !closed) { states[id] = "done";continue; }
  if (current === id) states[id] = state === "BLOCKED" ? "failed" : state === "RUNNING" || state === "READY" ? "working" : id === "pull-request" && state === "WAITING" ? "waiting" : "todo";
 }
 const merge = mergeStageOf(facts);
 if (merge !== undefined && !merged && current === "pull-request") states["pull-request"] = merge.state;
 return states;
}

/** The stage the page opens on: the one that needs the person, else the one being worked on, else the last one that is done, else the first. */
export function defaultStage(stages: readonly StageId[], states: Readonly<Record<StageId, StageState>>): StageId {
 const first = (wanted: readonly StageState[]) => stages.find(id => wanted.includes(states[id]));
 const done = stages.filter(id => states[id] === "done");
 return first(["need"]) ?? first(["working", "failed", "waiting"]) ?? done[done.length - 1] ?? stages[0]!;
}

/** The stage a `?view=details#…` link meant: the old page's tab names, with or without a step prefix (`#step-2-plan`). */
const DETAILS_TABS: Readonly<Record<string, StageId>> = { plan: "plan", design: "design", requirements: "requirements", tests: "checks", evidence: "checks", checks: "checks", proof: "checks", changes: "changes", "pull-request": "pull-request" };
export function stageOfDetailsHash(hash: string): StageId | undefined {
 const name = hash.replace(/^#/u, "").replace(/^step-\d+-/u, "");
 return Object.hasOwn(DETAILS_TABS, name) ? DETAILS_TABS[name] : undefined;
}
