import { z } from "zod";
import { type UNKNOWN } from "./forward-reader.js";
import { type ProofShownState, type ProofSummary, type ProofSummaryLine } from "./proof-record.js";
import { type InputField } from "./task-actions.js";
import { type PlanCardApprovalField, type PlanCardView } from "./plan-one-screen.js";
import { type PersonRef, type TaskViewAction } from "./task-view-action.js";
import { type TaskWait, type TypedStop } from "./typed-stop.js";
import { type MergeAsk } from "./merge-ask.js";
export declare const TASK_VIEW_STAGES: readonly ["plan", "build", "proof", "pull_request", "done"];
export type TaskViewStage = (typeof TASK_VIEW_STAGES)[number];
/** The six status words. Stopped is an unplanned failure; a planned gate is Needs you (this reader can act) or Waiting on someone (they cannot). */
export declare const TASK_VIEW_STATUSES: readonly ["queued", "working", "needs_you", "waiting", "done", "stopped"];
export type TaskViewStatus = (typeof TASK_VIEW_STATUSES)[number];
export declare const TASK_VIEW_OUTCOMES: readonly ["merged", "answered", "closed"];
export type TaskViewOutcome = (typeof TASK_VIEW_OUTCOMES)[number];
/** The kinds a task says it came from. A connector of the source registry (`core/sources/registry.ts`) adds its own id here when it ships (Jira did); a reader that does not know a kind reads it tolerantly (`openEnum`). */
export declare const TASK_SOURCE_KINDS: readonly ["web", "slack", "linear", "jira", "github", "api"];
export type TaskSourceKind = (typeof TASK_SOURCE_KINDS)[number];
/** The view's `source` for a task, minus who asked: the closed `kind`, and the source connector (`source-connector.ts`) and its one display name when the registry names it. */
export interface TaskSourceRef {
    kind: TaskSourceKind;
    connector?: string | undefined;
    label?: string | undefined;
}
export declare const TASK_MOVE_WHO: readonly ["you", "person", "role", "rovara", "nobody"];
export type TaskMoveWho = (typeof TASK_MOVE_WHO)[number];
export declare const TASK_PR_STATES: readonly ["draft", "open", "merged", "closed"];
export declare const PULL_REQUEST_OPEN_KINDS: readonly ["draft", "open"];
export declare const TASK_PR_CHECKS: readonly ["pass", "fail", "pending", "none"];
export declare const TASK_VIEW_TITLE_MAX = 200;
export declare const TASK_VIEW_HEADLINE_MAX = 140;
/** At most this many secondary actions (e.g. Request changes, Design first, Reject, and the Close every open task carries). Four (JOURNEY-CODE), so Close joins a plan card that offers Design first and Reject without taking either's place. */
export declare const TASK_VIEW_SECONDARY_MAX = 4;
export type TaskViewPullRequest = {
    repo: string;
    url: string;
    number: number;
    state: (typeof TASK_PR_STATES)[number];
    checks: (typeof TASK_PR_CHECKS)[number];
};
/** What a task spent through ONE AI source, in dollars: the source's id (`rovara`, `anthropic_key`, `bedrock_byo`, ...) and the amount. A source that was not used has no row. */
export type TaskViewSpendSource = {
    source: string;
    usd: number;
};
export type TaskViewCost = {
    spentUsd: number;
    limitUsd: number;
    /** What the run is expected to cost, kept with the plan; absent when no estimate was kept. */
    estimate?: {
        lowUsd: number;
        highUsd: number;
    } | undefined;
    /** The spend split by the AI source that served it (Rovara's, the company's own key, ...), biggest first; absent when the ledger does not say, never a guess. The parts add up to `spentUsd` or fewer (a part with no price is left out). */
    bySource?: TaskViewSpendSource[] | undefined;
};
/** Who decided a gate, for "Approved by <name>": the person and when. */
export type TaskViewApproval = {
    by: PersonRef;
    at?: string | undefined;
};
/** Where a queued task stands: its place in line (1 is next) and the sentence the page shows. */
export type TaskViewQueue = {
    place: number;
    words?: string | undefined;
};
/**
 * What a "needs you" item on Home carries beside the task's own row: WHY it needs this reader (one fixed sentence) and the main move. `actionId` is set only when the move is low risk and this reader may press it from Home (a low-risk plan approve
 * or a low-risk merge): Home then sends that id through the one task action door. Otherwise `href` opens the task, where the full card or proof is. Exactly one of the two is present.
 */
export type TaskViewNeeds = {
    reason: string;
    actionId?: string | undefined;
    actionLabel?: string | undefined;
    href?: string | undefined;
    /** A question row only, and only when the gate asks exactly one question that has fixed choices (two to four): the choices to answer with, and the question they answer (`questionId`). Absent for a free-text question or for several questions. */
    options?: Array<{
        id: string;
        label: string;
    }> | undefined;
    questionId?: string | undefined;
};
/**
 * A plan that waits on a company admin because it is over the spending limit for one task (ADMIN_WAIT_WORDS): for the asker, a co-owner and every reader who is not an admin. `admins` are display names only, at most `ADMIN_NAMES_MAX`, and
 * `moreAdmins` counts the rest ("and N more"); `taskLink` is the task's own page for "Copy task link"; `lastRemindedAt` is when the admins were last reminded (the action "task.remind-admins" is in the reader's offers while they may remind them).
 */
export type TaskAdminWait = {
    words: string;
    admins: string[];
    moreAdmins?: number | undefined;
    adminsLine?: string | undefined;
    taskLink?: string | undefined;
    lastRemindedAt?: string | undefined;
};
/** One override on the record, for the task page's line "Approved anyway by <name>: <reason>" / "Hold released by <name>: <reason>": what was gone past, who, when, and the redacted reason (owner decision 2026-12-11). */
export type TaskViewOverride = {
    kind: "plan_check" | "login_bypass" | "finding_accept" | "security_finding_accept";
    by: string;
    at: string;
    reason: string;
};
/** One step of the task and the model it ran on, as the pull request words it ("Build", "Claude Sonnet 5.5"): from the newest recorded model choice of each job. */
export type TaskViewStep = {
    job: string;
    label: string;
    model: string;
};
/**
 * Beta 12-13 (E-5): the answer of a question-only task (outcome `answered`), the words Rovara gave and the files they came from. Without it "Answered. No code change was needed." had no answer to show: the text was only in the raw details.
 * Every surface draws THIS (the task page, the Slack reply, the Linear response, a ticket's comment): plain text, never markup. Only with the outcome `answered`.
 */
export type TaskViewAnswer = {
    text: string;
    sources: Array<{
        repository: string;
        path: string;
        line?: number | undefined;
    }>;
};
/** The most characters of the answer the view carries (the workflow's own limit, `INTENT_ANSWER_TEXT_MAX`) and the most sources. */
export declare const TASK_VIEW_ANSWER_TEXT_MAX = 4000;
export declare const TASK_VIEW_ANSWER_SOURCES_MAX = 10;
export type TaskView = {
    id: string;
    /** Rises on every change; the ETag is this number. */
    version: number;
    project: {
        id: string;
        name: string;
    };
    /** A kind a newer Code adds reads as "unknown". */
    /** `kind` is one of the five closed words; `connector` and `label` name the source connector (`source-connector.ts`) and its one display name, so a source added later is shown by its own name and never as "api". */
    source: {
        kind: TaskSourceKind | typeof UNKNOWN;
        connector?: string | undefined;
        label?: string | undefined;
        requestedBy: PersonRef;
    };
    /** The request as given, never rewritten. */
    asked: string;
    /** The short title Rovara wrote, at most `TASK_VIEW_TITLE_MAX` characters. */
    title: string;
    stage: TaskViewStage;
    status: TaskViewStatus;
    /** Only with `done`. */
    outcome?: TaskViewOutcome | undefined;
    /** Beta 12-13 (E-5): only with the outcome `answered`: what Rovara answered, and where from. Cloud draws it on the task page; the chat and ticket notices carry it. */
    answer?: TaskViewAnswer | undefined;
    /** JOURNEY-CODE: only with `done`: the last stage the task really reached (a task closed at its plan reached `plan`; a merged one `pull_request`). A surface ticks only the stages up to it, never all four for a task that built nothing. */
    reached?: TaskViewStage | undefined;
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
    /** Only while a pull request waits to be merged and this reader decides it: what the one merge-ask table (`merge-ask.ts`) says for how much of it is proven. Lists, Slack and Linear read the ask and whether one press may merge from here. */
    mergeAsk?: MergeAsk | undefined;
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
    /**
     * The plan card (FABLE-ZERO-SETUP-AND-PLAN-UI-1210 Part 3): only while the task waits on the approval of its requirements, design or plan. What was asked, what Rovara will do, each requirement with the sentence that says how it will be proved,
     * what changes and what stays, the risk with its reason, the cost against the limit, the time and what happens next, for this reader. Every surface draws this and keeps no plan wording of its own. Absent in every other state, so an open approval
     * and an "Approved" badge never show together.
     */
    card?: PlanCardView | undefined;
    /** Why there is no plan card while the task waits on the approval of a document: one plain sentence (the plan could not be read, or one of its lines did not fit the card). The page says it and offers the full plan, never a silent fallback. Absent when there is a card, or nothing waits. */
    cardUnavailable?: string | undefined;
    /** "Approved by <name>": who approved the plan, once it is approved. Absent before approval and where the record does not say who. */
    approvedBy?: TaskViewApproval | undefined;
    /** Who may decide the gate the task waits on, as one sentence naming roles ("Dana (who asked), a project maintainer or a company admin"). Present while a decision is open. */
    deciders?: string | undefined;
    /** The place in line while the task is queued; absent otherwise. A queued task counts under Queued, never Running. */
    queue?: TaskViewQueue | undefined;
    /** True while the task is Working but no step has started yet ("Starting"): it counts under Running, and the page says it is starting. Absent: not starting, or this Code does not say. */
    starting?: boolean | undefined;
    /**
     * While the task is Working at its pull request step and the pull request already exists: `draft` during the first minutes after the push, while Rovara looks for CI that has not reported (Rovara opens it as a draft), `open` after. Every surface reads
     * it through `statusWordOf` ("Checking") and `stageActionOf` ("Draft pull request open"), so the words are one table. Absent: no pull request yet, another status, or this Code does not say.
     */
    pullRequestOpen?: (typeof PULL_REQUEST_OPEN_KINDS)[number] | undefined;
    /** What the merge asks of this reader before it goes: the inputs (a tick for requirements that couldn't be checked, a reason for a failed one) and the counts they answer. Present only while Merge is the move. */
    mergeApproval?: TaskViewMergeApproval | undefined;
    /** Why this task needs this reader and the main move, for Home's "needs you" list. Present only on the full view, only while the status is Needs you. */
    needs?: TaskViewNeeds | undefined;
    /** Only while a plan waits at the admin-only spending rule and this reader is not an admin: who the admins are, the task's link and when they were last reminded. Absent in every other state. */
    adminWait?: TaskAdminWait | undefined;
    /** The overrides on this task (a plan approved past its blocking problems, a login-bypass hold released), oldest first, each with who, when and the redacted reason. Absent when none. Served to the same readers as the rest of the view. */
    overrides?: TaskViewOverride[] | undefined;
    /** The model each step ran on (one per job, in the order the page shows them). Absent when the task recorded no model choice. */
    steps?: TaskViewStep[] | undefined;
    /** Whether Ask about this task is on for THIS reader now: the install answers an Ask (an Ask answerer is set up and the route is served) and the reader may ask. False when it does not, so the page never offers a button that cannot answer. Absent: this Code does not say. */
    canAsk?: boolean | undefined;
    /** BETA 12-14 (C-3): only while a grown change's higher-level reviews found problems (the stop that says "The standard reviews found problems to fix"): what they found, so the page lists it. Read-only for every reader: the reviews of a grown change have no accept move, a new version is reviewed afresh. Absent at every other stop. */
    growthFindings?: TaskViewGrowthFindings | undefined;
};
/** The findings that must be fixed from the reviews of a grown change: how many the reviews counted, and the words of each that were kept (a version reviewed before the words were kept has a count and no items). */
export declare const GROWTH_FINDINGS_ITEMS_MAX = 10;
export declare const GROWTH_FINDING_TEXT_MAX = 300;
export type TaskViewGrowthFindings = {
    level: string;
    mustFix: number;
    items: Array<{
        review: "code" | "security";
        text: string;
    }>;
};
/** The merge inputs of a task now: the same list the action door and Slack offer (`mergeProofInputsOf`), with the counts they answer. */
/** One requirement the merge card lists as not proven: its id, its words, its state (never `proven`) and the record's reason. */
export type TaskViewMergeUnproven = {
    id: string;
    text: string;
    state: ProofShownState;
    reason?: string | undefined; /** The AI reviewer's own words behind a failed test review (one line, redacted): drawn behind a fold, never as the reason. */
    reviewerWords?: string | undefined; /** CW 1220: `true` when the row is still being checked (its state stays `could_not_check` for a reader that knows four states, and Merge counts it so). A reader that knows the flag draws "Checking", never "Couldn't check". Absent: the row is final. */
    checking?: true | undefined;
};
/** The most not-proven requirements the merge move carries; the rest are counted in the summary's counts. */
export declare const MERGE_UNPROVEN_LISTED_MAX = 20;
export type TaskViewMergeApproval = {
    couldNotCheck: number; /** How many requirements read "Not proven" (absent: none): the same tick as `couldNotCheck` covers them. */
    notProvenCount?: number | undefined;
    failed: number;
    fields: PlanCardApprovalField[]; /** JOURNEY-CODE: the same inputs in the registry's one form dialect (`InputField`); `fields` stays for older readers. */
    form?: InputField[] | undefined; /** "Ask Rovara to fix" is offered beside Merge while a requirement failed. */
    askToFix?: TaskViewAction | undefined;
    /**
     * Beta 1211: the proof summary ON the merge move, so the merge card draws it beside "Ready to merge" (the four counts, what changed, and why it is or is not safe: `proofSummaryLineOf`), never "Everything required is in" alone beside
     * requirements that are not proven. From the same record the Check tab reads. It informs and gates nothing: only "Couldn't check", "Not proven" (one tick for both) and "Failed" ask for input (`fields`).
     */
    summary?: ProofSummaryLine | undefined;
    /** The requirements that are not proven (Not proven, Couldn't check, Failed), each with the record's reason, at most `MERGE_UNPROVEN_LISTED_MAX`. Absent when every requirement is proven. */
    notProven?: TaskViewMergeUnproven[] | undefined;
    /** K4: review findings the owner accepted for THIS code, so the person merging sees them even if they did not accept them: how many (and how many of those are security findings) and who accepted them (at most three names). Absent when none. */
    acceptedFindings?: TaskViewAcceptedFindings | undefined;
};
export type TaskViewAcceptedFindings = {
    count: number;
    security: number;
    by: string[];
};
export declare const TaskViewNeedsSchema: z.ZodType<TaskViewNeeds, unknown>;
export declare const TaskViewMergeApprovalSchema: z.ZodType<TaskViewMergeApproval, unknown>;
/**
 * The tolerant reader of a task view. Required and validated: the id, version, project, source, the request, title, stage, the status word, headline, whose move and the time.
 * Everything else (the action, the stop, the wait, cost, pull requests, secondary actions) is left out or dropped item by item when malformed; a proof that does not read is
 * `EMPTY_PROOF` (nothing proven, never a false "proven").
 */
export declare const TaskAdminWaitSchema: z.ZodType<TaskAdminWait, unknown>;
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
