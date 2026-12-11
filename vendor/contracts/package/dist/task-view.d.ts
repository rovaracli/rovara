import { z } from "zod";
import { type UNKNOWN } from "./forward-reader.js";
import { type ProofSummary } from "./proof-record.js";
import { type PersonRef, type TaskViewAction } from "./task-view-action.js";
import { type TaskWait, type TypedStop } from "./typed-stop.js";
export declare const TASK_VIEW_STAGES: readonly ["plan", "build", "proof", "pull_request", "done"];
export type TaskViewStage = (typeof TASK_VIEW_STAGES)[number];
/** The six status words. Stopped is an unplanned failure; a planned gate is Needs you (this reader can act) or Waiting on someone (they cannot). */
export declare const TASK_VIEW_STATUSES: readonly ["queued", "working", "needs_you", "waiting", "done", "stopped"];
export type TaskViewStatus = (typeof TASK_VIEW_STATUSES)[number];
export declare const TASK_VIEW_OUTCOMES: readonly ["merged", "answered", "closed"];
export type TaskViewOutcome = (typeof TASK_VIEW_OUTCOMES)[number];
export declare const TASK_SOURCE_KINDS: readonly ["web", "slack", "linear", "github", "api"];
export type TaskSourceKind = (typeof TASK_SOURCE_KINDS)[number];
export declare const TASK_MOVE_WHO: readonly ["you", "person", "role", "rovara", "nobody"];
export type TaskMoveWho = (typeof TASK_MOVE_WHO)[number];
export declare const TASK_PR_STATES: readonly ["draft", "open", "merged", "closed"];
export declare const TASK_PR_CHECKS: readonly ["pass", "fail", "pending", "none"];
export declare const TASK_VIEW_TITLE_MAX = 80;
export declare const TASK_VIEW_HEADLINE_MAX = 140;
/** At most this many secondary actions (e.g. Request changes, Stop). */
export declare const TASK_VIEW_SECONDARY_MAX = 2;
export type TaskViewPullRequest = {
    repo: string;
    url: string;
    number: number;
    state: (typeof TASK_PR_STATES)[number];
    checks: (typeof TASK_PR_CHECKS)[number];
};
export type TaskViewCost = {
    spentUsd: number;
    limitUsd: number;
    estimate?: {
        lowUsd: number;
        highUsd: number;
    } | undefined;
};
export type TaskView = {
    id: string;
    /** Rises on every change; the ETag is this number. */
    version: number;
    project: {
        id: string;
        name: string;
    };
    /** A kind a newer Code adds reads as "unknown". */
    source: {
        kind: TaskSourceKind | typeof UNKNOWN;
        link?: string | undefined;
        requestedBy: PersonRef;
    };
    /** The request as given, never rewritten. */
    asked: string;
    /** The short title Rovara wrote, at most 80 characters. */
    title: string;
    stage: TaskViewStage;
    status: TaskViewStatus;
    /** Only with `done`. */
    outcome?: TaskViewOutcome | undefined;
    /** One sentence from the words table, at most 140 characters. */
    headline: string;
    move: {
        who: TaskMoveWho;
        person?: PersonRef | undefined;
        role?: string | undefined;
    };
    /** The ONE primary action for this reader, if any. */
    action?: TaskViewAction | undefined;
    /** At most two. */
    secondary: TaskViewAction[];
    /** Only when `status` is `stopped`. */
    stop?: TypedStop | undefined;
    /** A planned gate: only with `needs_you` or `waiting` (and `queued` for capacity). */
    wait?: TaskWait | undefined;
    proof: ProofSummary;
    /** Optional in the read: a malformed cost is left out rather than taking the action with it. */
    cost?: TaskViewCost | undefined;
    /** One per changed repo. */
    prs: TaskViewPullRequest[];
    /** The capability sentence for the units this task affects ("Proof here: tests and pictures. Not CI."). */
    proofHere: string;
    updatedAt: string;
    /** Whether THIS reader may send Rovara a message about the task now (the page offers the box only when true). Absent: this Code does not say. */
    canMessage?: boolean | undefined;
    /** False while no step has started yet (a task accepted, a first step due, or waiting for a machine): the page shows "machine starting" rather than progress. Absent: this Code does not say. */
    firstStepStarted?: boolean | undefined;
};
/**
 * The tolerant reader of a task view. Required and validated: the id, version, project, source, the request, title, stage, the status word, headline, whose move and the time.
 * Everything else (the action, the stop, the wait, cost, pull requests, secondary actions) is left out or dropped item by item when malformed; a proof that does not read is
 * `EMPTY_PROOF` (nothing proven, never a false "proven").
 */
export declare const TaskViewSchema: z.ZodType<TaskView, unknown>;
/** Reads a task view; `undefined` when its required core does not read. */
export declare function parseTaskView(input: unknown): TaskView | undefined;
/** The facts the status word is chosen from, for ONE reader. */
export type TaskStatusFacts = {
    /** The task ended: merged, answered, or closed by a person. */
    ended: boolean;
    /** An unplanned failure is open (a typed stop). */
    openStop: boolean;
    /** A planned gate is open; `readerCanAct` says whether THIS reader can act on it. */
    openGate?: {
        readerCanAct: boolean;
    } | undefined;
    /** Work has started (not just accepted). */
    started: boolean;
};
/**
 * The status word, by the precedence of section 5.3 (first match wins): Done if the task ended; Stopped if an unplanned failure is open; Needs you if this reader can act on an open
 * gate; Waiting on someone if an open gate belongs to someone else; Queued if not started; otherwise Working.
 */
export declare function taskStatusFor(facts: TaskStatusFacts): TaskViewStatus;
