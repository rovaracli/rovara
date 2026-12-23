import type { TaskActionId } from "./task-actions.js";
import type { TaskView, TaskViewOutcome, TaskViewStage, TaskViewStatus } from "./task-view.js";
/** The five phases, in the order a task moves through them (DEC 462). The pipeline editor validates order with the same keys. */
export declare const PHASE_KEYS: readonly ["prepare", "spec", "build", "verify", "deliver"];
export type PhaseKey = (typeof PHASE_KEYS)[number];
export declare const PHASES: Readonly<Record<PhaseKey, string>>;
/** One step of the strip: its title, its phase and the engine stages it covers (none: the redesign's step the engine does not run yet). Team-added steps carry their own title from the pipeline config, not from here. */
export interface StepRow {
    key: string;
    title: string;
    phase: PhaseKey;
    stages: readonly string[]; /** The title on the Quick path, when it differs. */
    quickTitle?: string;
}
/** The mock's built-in steps, in strip order within each phase. Today's engine runs the rows that name stages. */
export declare const STEPS: readonly StepRow[];
export declare const stepRowOf: (key: string) => StepRow | undefined;
/** The state of a step on the strip (the mock's PSIC keys) and its screen-reader word. */
export declare const STEP_STATE_KEYS: readonly ["done", "doing", "needs", "failed", "todo", "off", "stopped"];
export type StepStateKey = (typeof STEP_STATE_KEYS)[number];
export declare const STEP_STATE_WORDS: Readonly<Record<StepStateKey, string>>;
export declare const PILL_TONES: readonly ["attention", "running", "ok", "idle"];
export type PillTone = (typeof PILL_TONES)[number];
/** The pill keys. `needs_role` is the owner's addition: "Needs the task owner" for a person who cannot act, "Needs a company admin" when an admin is the one needed. There is no `retrying` key: a retry is `working`; every wait is `waiting`. */
export declare const PILL_KEYS: readonly ["needs_you", "needs_role", "working", "fixing", "waiting", "in_review", "stopped", "merged", "closed"];
export type PillKey = (typeof PILL_KEYS)[number];
/** Who a decision waits on, when the reader is not that person. The role words are the one fixed set. */
export declare const ROLE_KEYS: readonly ["task_owner", "co_owner", "project_admin", "company_admin"];
export type RoleKey = (typeof ROLE_KEYS)[number];
export declare const ROLE_WORDS: Readonly<Record<RoleKey, string>>;
/** The words of the `needs_role` pill, by the role that is needed. */
export declare const NEEDS_ROLE_WORDS: Readonly<Partial<Record<RoleKey, string>>>;
/** The pill rows: words (the `needs_role` row's are in `NEEDS_ROLE_WORDS`), the tone a surface colours it by and the icon key it draws. A surface never maps a key to words: it draws the words Code serves. */
export declare const PILLS: Readonly<Record<PillKey, {
    words: string;
    tone: PillTone;
    icon: string;
}>>;
/** The one pill a surface draws: its key, its words and its tone. */
export interface PillView {
    key: PillKey;
    words: string;
    tone: PillTone;
    icon: string;
}
export declare function pillOf(key: PillKey, role?: RoleKey): PillView;
/** The one sentence a state's `reason` or `next` says, where the pill alone does not. Fixed words: never task content. */
export declare const REASON_WORDS: {
    readonly fullerPlan: "Rovara is asking for a fuller plan";
    readonly fixCi: "Rovara is fixing the failing checks";
    readonly fixConflict: "Rovara is resolving a conflict with the base branch";
    readonly fixFeedback: "Rovara is fixing the review comments";
    readonly fixReview: "Rovara is fixing what the review found";
    readonly fixTests: "Rovara is strengthening a test the review said does not check its requirement";
    readonly waitMachine: "No machine is free; Rovara will try again";
    readonly waitRateLimit: "The AI provider is limiting requests; Rovara will try again";
    readonly waitAllowance: "The daily allowance is used up; the work goes on when it resets";
    readonly waitStartReviews: "Starting the reviews, trying again";
    readonly waitStartStep: "Starting the next step, trying again";
    readonly waitSlack: "Rovara is waiting for Slack to answer the access check";
    readonly stoppedFinished: "the run finished and nothing is running; the work is kept";
    readonly unavailable: "Status unavailable";
    readonly spendEstimated: "Part of this task's spend is an estimate until the exact figure is in";
};
/**
 * Why a task stops at a check that failed (beta 2026-12-13, W7: "Some checks failed or couldn't be run" gave no reason, while the one failing test was the known missing-secret test). The rule is exact and fails closed (`failing-before.ts`): a failed
 * check is set aside only when Rovara can show it failed the same way on the code before the change (its own run on the unchanged code, with the failing tests named, all in the stored baseline). Where it cannot, the owner decides, and says so.
 */
export declare const checkFailedUnexplainedWords: (name: string | undefined) => string;
/** The reason and next lines of the person-free status (the old K4 sentences, moved here: one place). `nextOthers` is what anyone who is not the one needed reads. */
export declare const STATUS_LINES: {
    readonly queued: {
        readonly reason: "starts when a place frees up";
        readonly next: "Nothing to do: it starts by itself. You can cancel it any time.";
        readonly nextOthers: "Waiting for a place to free up for the task owner.";
    };
    readonly merged: {
        readonly next: "Nothing; this task is complete.";
    };
    readonly answered: {
        readonly reason: "Answered: no code change was needed";
        readonly next: "Nothing; no code change was needed.";
    };
    readonly prepareFailed: {
        readonly reason: "the repository could not be prepared for the task";
        readonly next: "Close the task and start it again.";
    };
    readonly prepareNoMachine: {
        readonly reason: "Rovara could not get a machine for the task in time";
        readonly next: "Close the task and start it again.";
    };
    readonly endedFailed: {
        readonly next: "Start a new task.";
    };
    readonly endedClosed: {
        readonly next: "Nothing; this task is closed.";
    };
    readonly spendStopped: {
        readonly reason: "it reached its spending limit";
        readonly next: "The work goes on once the limit is raised or the allowance changes.";
    };
    readonly stoppedByPerson: {
        readonly reason: "it was stopped before it finished";
        readonly next: "Retry it, or close the task.";
    };
    readonly decisionWaiting: {
        readonly reason: "a decision is waiting";
        readonly next: "Review it and decide.";
        readonly nextOthers: "Waiting for the task owner.";
    };
    readonly blocked: {
        readonly reason: "the task is blocked";
        readonly next: "Retry it, or ask for changes.";
        readonly nextOthers: "Waiting for the task owner.";
    };
    readonly pausedAtLimit: {
        readonly reason: "it reached its spending limit";
        readonly next: "Raise the limit and continue, or close the task.";
        readonly nextOthers: "Waiting for the task owner.";
    };
    readonly pausedAtLimitNoRoom: {
        readonly reason: "it reached its spending limit";
        readonly next: "The limit can't be raised from here. Close the task, or start a new one.";
        readonly nextOthers: "Waiting for the task owner.";
    };
    readonly planWaiting: {
        readonly reason: "the plan is waiting for approval";
        readonly next: "Review it and approve, or ask for changes.";
        readonly nextOthers: "Waiting for the task owner.";
    };
    readonly questionsWaiting: {
        readonly reason: "questions about the request need answers";
        readonly next: "Answer them.";
        readonly nextOthers: "Waiting for the task owner.";
    };
    readonly readyToMerge: {
        readonly next: "Ready to merge: review the pull request and merge it.";
        readonly nextOthers: "The pull request is in review.";
    };
    readonly pullRequestChecking: {
        readonly reason: "the pull request is not ready to merge yet";
        readonly next: "Rovara keeps watching; it tells you when the pull request is ready to merge.";
        readonly nextOthers: "The pull request is in review.";
    };
    readonly pullRequestSettling: {
        readonly reason: "Rovara is checking whether this repository has CI to wait for";
        readonly next: "Nothing to do: it looks for a few minutes after its push, then says what is left.";
        readonly nextOthers: "The pull request is in review.";
    };
    /** JOURNEY-CODE (J4): an open pull request whose checks fail and that nothing is fixing (no failing check is named, or someone else pushed to its branch): the owner is asked, never left looking at "working". */
    readonly checksNotFixing: {
        readonly reason: "the pull request's checks are failing and nothing is fixing them";
        readonly next: "Write what to fix in the message box and Rovara asks which changes to make, or close the task.";
        readonly nextOthers: "Waiting for the task owner.";
    };
    readonly pullRequestChecksFailing: {
        readonly reason: "the pull request's checks are failing";
        readonly next: "Rovara keeps watching; it tells you when the pull request is ready to merge.";
        readonly nextOthers: "The pull request is in review.";
    };
    readonly reviewFoundProblems: {
        readonly reason: "the review found problems with the change";
        readonly next: "Accept or fix each problem, or send it back to coding.";
        readonly nextOthers: "Waiting for the task owner.";
    };
    readonly reviewsCouldNotStart: {
        readonly reason: "Rovara could not start the reviews";
        readonly next: "Press Retry.";
        readonly nextOthers: "Waiting for the task owner.";
    };
    readonly reviewCouldNotFinish: {
        readonly reason: "the review could not finish";
        readonly next: "Retry the review.";
        readonly nextOthers: "Waiting for the task owner.";
    };
    readonly understanding: {
        readonly next: "A plan follows once the request is understood.";
    };
    readonly planning: {
        readonly next: "You review the plan when it is ready.";
    };
    readonly building: {
        readonly next: "Checks and a pull request follow.";
    };
    readonly buildingAfterPullRequest: {
        readonly next: "Checks follow.";
    };
    readonly checking: {
        readonly next: "A pull request is opened once the checks pass.";
    };
    readonly spendUnreadable: {
        readonly reason: "Rovara could not read this task's spend yet";
        readonly next: "Rovara settles the spend on its own. Try again in a little while.";
    };
    readonly runLost: {
        readonly reason: "the run was lost, through no fault of yours";
        readonly next: "Choose Retry to run it again.";
    };
};
/**
 * The ONE "no owner" sentence: what a task says when nobody who owns it still has access to its project (its starter was removed from the project, every co-owner is gone, or the People list names no owner who passes the
 * live proof), so the next step was refused and nobody can decide for it. It is the reason the workflow is blocked with (the step's own refusal) and what an admin who can still see the task reads on the session view and the
 * work list; it reads as "Needs a project admin" (`NEEDS_ROLE_WORDS.project_admin`). A surface never words it itself. Whoever is listed on the task's People may take it over; nobody is left to decide it otherwise.
 */
export declare const OWNER_LEFT_PROJECT_WORDS = "The owner of this task no longer has access to this project, so nobody can decide it for them. A project admin or company admin can stop it, or merge its pull request.";
/** The step's refusal when who owns the task could not be read just now (a People or proof read failed): a retry asks again. Never "no owner": nobody has been found to lack access. */
export declare const OWNER_UNREADABLE_WORDS = "Rovara could not check who owns this task just now, so it did not start the next step. Press Retry in a moment.";
/**
 * ARCH RULING (b), DEC 254zzz523: a task OWNER needs an INDIVIDUAL project grant (the owner is the step's requester, the one the model gateway charges). Someone who reaches the project only through its Slack
 * channel may be a commenter or a viewer, never an owner. The one refusal sentence for every place that would make such a person an owner: a role change, a take-over, a hand-over, and what People shows.
 */
export declare const OWNER_NEEDS_GRANT_WORDS = "Only someone added to this project can own a task. A project admin can add them to the project first.";
/** The task page's history line for a read's demotion of an owner who holds no grant of their own (nobody did it, so no actor is named; they keep the channel, so it is never "lost access"). */
export declare const ownerNeedsGrantHistoryWords: (name: string) => string;
/**
 * The rest of a revoke-access plan's effect when the project lets its Slack channel's members in: what that channel access still gives the person, and what it never does (it never makes them an owner).
 * True as the channel-only person's tests show it (tests/contract/channel-only-person-new-engine.test.ts): they read the plan comments and the code changes of a task SHARED into the channel, and comment; they cannot open,
 * start or own a task. The ONE place the sentence lives, so an owner's answer on shares changes it here.
 */
export declare const CHANNEL_ACCESS_AFTER_REVOKE_WORDS = " Through the project's Slack channel they can still read the plan comments and code changes of tasks shared there, and comment. They cannot open, start or own tasks.";
/** Who pays for the task's next step, as the session view says it (the name is the current owner's display name, cut and made safe by the caller). The one sentence every surface shows for it. */
export declare const chargedToWords: (name: string) => string;
/** The one-line notices that are not a status (nobody is asked): a company admin who is not the task's owner stopped the owner's task. The name is the admin's display name, cut and made safe by the caller. */
export declare const NOTICE_WORDS: {
    readonly stoppedByAdmin: (name: string) => string;
};
/** The words for a change whose diff rates above the level its plan was made at: it can merge only once the code and security reviews of the higher level ran on the version that would be merged. `level` is "standard" or "risky". */
export declare const GROWTH_WORDS: {
    /** The reviews are being run (or are about to be): the fixed sentence the person reads. */
    readonly running: (level: string) => string;
    /** The short reason a pill or status line carries while they run. */
    readonly runningReason: (level: string) => string;
    /**
     * The same two states for a change of documents only whose lines Rovara cannot clear as plain prose (a command, a link, a KEY=value, markup): it did not "grow" in size, so the words say what is in it. A README line is
     * one line; "this change grew" read as if the person had asked for more than they did.
     */
    readonly docsRunning: (level: string) => string;
    readonly docsRunningReason: (level: string) => string;
    /** They ran and found something that must be fixed. */
    readonly foundProblems: (level: string) => string;
    /** They could not run (no reviewer, an answer that could not be read, a change too large to put to them). */
    readonly couldNotRun: (level: string, why?: string) => string;
    /** A pass of the reviews could not run (it stopped with an error, or the reviewer did not answer) and is asked again by itself: the true state, with the reason, never "is running". */
    readonly retrying: (level: string, why: string) => string;
    readonly retryingReason: (level: string) => string;
    readonly nextTryingAgain: "Rovara tries again by itself and tells you when the reviews are done. Asking for changes also starts new reviews.";
    /** Why a pass of the reviews could not run, by where it stopped (one fixed phrase each; the error's own words are in the log, never on the card). */
    readonly why: Readonly<Record<string, string>>;
    /**
     * A spending limit, or a spend that could not be read, stopped them. Each cause has its own sentence, so the person knows who can lift it: the task's own limit (the default), its project's per-task limit, the company's limit
     * for the day, a spend Rovara could not read, a task with no room left, a task whose room is less than the reviews could cost.
     */
    readonly cap: (level: string, limit?: "task" | "project" | "day" | "spend_unknown" | "no_room" | "room_short") => string;
    /** The change is smaller now but grew earlier: a change never goes back down a level, so the higher reviews are owed on this version. */
    readonly earlier: (level: string) => string;
    /** This install has no reviewer to run them (no model gateway wired): sending the change back cannot help. */
    readonly noReviewer: (level: string) => string;
    /** The gateway cannot serve the checking model's reviews (its refusal is not the spending limit). */
    readonly unsupported: (level: string) => string;
    /** The reviewer was asked as many times as it will be for this version (or for this task): a count, not a spending limit, so waiting or raising the limit does not help; a new version is reviewed again. */
    readonly callLimit: (level: string) => string;
    /** The whole task was put to the reviewer as many times as Rovara will by itself: a count, not a spending limit. A person decides: Retry lets it ask again (the count starts again once, audited). */
    readonly taskCallLimit: (level: string) => string;
    /** The task's own count is used up: Retry the reviews is what lets it ask again (the count starts again once, for the press). Asking for changes is not offered here as the way on: it is a new version, and the count is the task's. */
    readonly nextTaskCallLimit: "Retry the reviews to let Rovara ask again, or close the task.";
    /**
     * The same states in one short sentence each, for the headline, the pill and the status line (the headline holds `TASK_VIEW_HEADLINE_MAX` characters, reason and next step together: the full sentences above were cut off mid-sentence
     * there, and the next step with them). The full sentence stays what the merge view and the press say.
     */
    readonly short: {
        readonly foundProblems: (level: string) => string;
        readonly couldNotRun: (level: string) => string;
        readonly taskCallLimit: () => string;
        readonly callLimit: () => string;
        readonly unsupported: (level: string) => string;
        readonly noReviewer: (level: string) => string;
        readonly cap: (level: string, limit?: "task" | "project" | "day" | "spend_unknown" | "no_room" | "room_short") => string;
    };
    readonly nextRunning: "Rovara tells you when the reviews are done.";
    /** Found problems, or could not run on this version: a new version gets new reviews. */
    readonly nextNeedsYou: "Ask for changes to get a new version reviewed, or close the task.";
    /** Could not run: a retry asks for the reviews again on this version. */
    readonly nextRetry: "Retry the reviews, ask for changes to get a new version reviewed, or close the task.";
    /** The reviews cannot run on this version and a retry would meet the same answer (it is too large, or this version used its own calls): a new version is reviewed afresh. */
    readonly nextNewVersion: "Ask for changes to get a new version reviewed, or close the task.";
    /** Why a press of Retry the reviews was refused (the move is offered only where a retry can help; each cause says what will work). */
    readonly retryRefused: {
        readonly mustFix: "The reviews found problems that must be fixed, and a retry would not change that. Ask for changes to get a new version reviewed, or close the task.";
        readonly cap: "A spending limit stopped the reviews, and a retry cannot lift it. Raise the limit (or wait for it to reset) and Rovara runs them again by itself, or close the task.";
        readonly version: "Rovara has already asked the reviewer as many times as it will for this version, so a retry would be refused again. Ask for changes to get a new version reviewed, or close the task.";
        readonly nothing: "There are no reviews to retry on this version right now.";
    };
    readonly nextUnsupported: "Choose another checking model, or close the task.";
    readonly nextRaiseLimit: "Raise the task's spending limit, or close the task.";
    /** The project's per-task limit stopped them: a project admin, or a company owner or admin, raises it in the project's settings. */
    readonly nextRaiseProjectLimit: "Ask a project admin to raise the project's per-task limit, or close the task.";
    /** Rovara could not read what the task has spent: it looks again by itself; a person can ask whoever runs the install. */
    readonly nextSpendUnknown: "Rovara looks again by itself. If this stays, ask whoever runs the install, or close the task.";
    /** The company's limit for the day stopped them: it resets by itself, or an owner raises it. */
    readonly nextDayLimit: "Wait for the limit to reset, ask an owner to raise it, or close the task.";
    readonly nextNoReviewer: "Merge it on the code host after your own review, or close the task.";
};
/** "1st", "2nd", "3rd", "11th": a place in line, in words. */
export declare function placeInLine(position: number): string;
/** Why a task waits in line: every place the person has is held by a task that waits on them, some of their tasks are running, the company's own limit is full, or the cause is not known (a place may have just freed). */
export declare const QUEUE_REASONS: readonly ["all_need_you", "some_running", "company_full", "waiting"];
export type QueueReason = (typeof QUEUE_REASONS)[number];
/** Why a task waits, with the numbers its sentence needs. `open`: the person's open tasks (all waiting on them); `running` and `needYou`: how the person's open tasks split; `companyLimit`: the company's limit, when it is known. */
export interface QueuedWhy {
    reason: QueueReason;
    open?: number;
    running?: number;
    needYou?: number;
    companyLimit?: number;
}
/** "Your 20 open tasks are all waiting on you. Approve, merge or close one and this starts." and its three siblings: the sentences after the place in line, for the person whose line it is. */
export declare function queuedDetailWords(why: QueuedWhy): string;
/** The same, for anyone who is not the task's owner: nothing of the owner's own tasks, only the cause. */
export declare function queuedOthersWords(reason: QueueReason): string;
/** What a surface says of a queued task when it was not told why (an older answer, or a place that just freed): that it waits and starts by itself. */
export declare const QUEUED_PLAIN_WORDS = "Queued. Starts as soon as a place frees up.";
/** The whole sentence a surface says for a queued task: "Queued (2nd in line). Your 20 open tasks are all waiting on you. Approve, merge or close one and this starts." `others`: the reader is not the owner. */
export declare const queuedWords: (position: number, why: QueuedWhy, others?: boolean) => string;
/** The reason line of a queued task's status, which anyone may read (it is the sentence after "Queued: "): the place in line and the cause, with no word of the owner's own tasks. */
export declare const queuedStatusReason: (position: number, reason?: QueueReason) => string;
/** The reason line of a task whose run waits in the machine line (no worker machine was free: the install's limit, or EC2 had none): its place in that line, in the queue's own words. Anyone may read it. */
export declare const machineLineWords: (position: number) => string;
/** What the owner does next for a queued task, by cause: when all their places wait on them, that they approve, merge or close one. */
export declare const queuedNext: (reason?: QueueReason) => string;
/** The queued status reason with only the place in line ("starts when a place frees up (2nd in line)" read before the cause was known). Kept for a caller that knows no cause. */
export declare const queuedReasonWords: (position: number) => string;
/** The one sentence a card refusal for the spend that could not be read says: the reason, then what happens next. Served by every surface that refuses on it (the decision card and, from F2-B, the task standing). */
export declare const spendUnreadableWords: () => string;
/** "<sentence> (round 2 of 3)". */
export declare const roundWords: (sentence: string, round: number, max: number) => string;
/**
 * The codes of a worker dispatch that was tried until it gave up (`aws/dispatcher.ts`), with the words a person reads for each. The text of the error behind it (an SDK message, a worker's HTTP body) goes to the
 * dispatcher's log only. `WORKER_REFUSED` carries the broker's own refusal words with it (a worker too old for the step) when it has them; the words here are the fallback.
 */
export declare const DISPATCH_GAVE_UP_CODES: readonly ["WORKER_REFUSED", "WORKER_ANSWERED_ERROR", "WORKER_NOT_REACHED", "WORKER_START_FAILED"];
export type DispatchGaveUpCode = (typeof DISPATCH_GAVE_UP_CODES)[number];
export declare const DISPATCH_GAVE_UP_WORDS: Readonly<Record<DispatchGaveUpCode, string>>;
/** The action ids that make the pill "Needs you" for a person who is offered one. NOT `task.merge` (a pull request that waits is "In review"), `task.stop`, `task.close`, `task.continue`, `people.*` or `pull-request.keep`. */
export declare const DECISION_MOVES: readonly string[];
/** The states, in the order a task moves through them. `needs_you` and `failed` always carry a reason sentence. */
export declare const TASK_STATUS_STATES: readonly ["understanding", "planning", "reviewing_design", "building", "checking", "needs_you", "paused_budget", "ready_to_merge", "merged", "closed", "failed", "finished_run", "queued"];
export type TaskStatusState = (typeof TASK_STATUS_STATES)[number];
/** The one human word of each legacy state. `needs_you` and `failed` are followed by ": <reason>" (`taskStatusText`). The `failed` word is legacy: the pill never says it. */
export declare const TASK_STATUS_WORDS: Record<TaskStatusState, string>;
/**
 * One label per action id. The mock's where the mock has the action ("Approve", "Send back with instructions", "Stop here and keep the work", "Close task"), the registry's where it does not. `done` is the one line a card shows once
 * the move was taken ("Done in Slack: ..." is the surface's). No Slack or web markup. `label` may depend on the step (a retry's label names the step: `stepRetryLabel`).
 */
export declare const ACTION_WORDS: Readonly<Record<TaskActionId, {
    label: string;
    done: string;
}>>;
/**
 * THE ONE table of "not allowed" refusals (ONE-PLAN 1210 UX, FABLE-E2E-REVIEW-1211 section 4): what a person who may not take a move is told, on every surface that refuses it: the web's action door, the Slack buttons, the Slack Stop button and Linear's
 * Stop and messages. The same refusal reads the same on all four. Keyed by the action's id (`task.message` is a message to Rovara while it works). Fixed words, no name, no model text.
 */
export declare const NOT_ALLOWED_WORDS: Readonly<Record<TaskActionId | "task.message", string>>;
/** What a person who may not take this move is told; any other (or no) move is the owner's plain refusal. */
export declare const notAllowedWords: (actionId?: string) => string;
/** What the asker, the co-owners and every other reader are told while a plan waits at the admin-only spending rule. Never a dollar figure: a channel's text is read by more people than the task. */
export declare const ADMIN_WAIT_WORDS = "Waiting for a company admin to approve. It's over the company's spending limit for one task.";
/** The most admin names a view or a message lists; the rest are counted ("and 3 more"). */
export declare const ADMIN_NAMES_MAX = 5;
/** The admins as one phrase: "Ana, Ben and Cy", or the first five and a count. Empty for none. The names are display names the caller has already made safe. */
export declare function adminNamesPhrase(names: readonly string[], more?: number): string;
/** The line the view, Slack and the ticket add under the words: who the admins are. Empty when none is known. */
export declare const adminWaitNamesLine: (names: readonly string[], more?: number) => string;
/** The "Remind the admins" action: once an hour per task. */
export declare const REMIND_ADMINS_EVERY_MINUTES = 60;
export declare const remindAdminsTooSoonWords: (nextAtIso: string) => string;
/** What each admin is sent: the asker's name and why it needs an admin, no dollar figure. The task's title and link ride on the line the notice carries. */
export declare const adminReminderWords: (askerName: string) => string;
/** What the task's timeline says once the admins were reminded. */
export declare const REMINDED_ADMINS_WORDS = "Reminded the admins";
/** What the task's timeline says once a person chose "Design first" on a Quick plan. */
export declare const DESIGN_FIRST_CHOSEN_WORDS = "Chose to write a design first";
/**
 * The retry's label, by the step that stopped. The checks' retry names a choice ("Choose checks and retry") only when there is one to make (`checksChoice`, default true: the project has optional checks the owner may tick);
 * with nothing to choose the press runs the checks again at once, and says so ("Run the checks again").
 */
export declare function stepRetryLabel(stage: string, checksChoice?: boolean): string;
/** LOST-RUN-ACTUAL-SPEND: the stable code of a run that was lost (its machine stopped, or it was stopped before its usage arrived), through no fault of the person. */
export declare const RUN_LOST_CODE = "run_lost";
/** The one sentence a lost run's status says: the reason, then the next step. Served by every surface that tells it (the task standing, Slack, the web). */
export declare const runLostWords: () => string;
/** The card's heading and its lead line (the board's "read the code" is wrong: Rovara read the plan). */
export declare const QUICK_SIZE_HEADING = "This looks bigger than Quick";
export declare const QUICK_SIZE_LEAD = "Rovara read the plan and found reasons to take more care:";
/** A code this release does not know (written by a newer Code). */
export declare const QUICK_SIZE_UNKNOWN_WORD = "Rovara found another reason to take more care.";
/** The most reason lines shown; the rest become "and N more reasons". */
export declare const QUICK_SIZE_LINES_MAX = 4;
/** Code to sentence. `{paths}` is up to three planned paths and "and N more"; `{count}` the code files counted; `{service}` the outside service; `{design}` the fixed phrase of Understand's reading. Never the word "risky". */
export declare const QUICK_SIZE_WORDS: Readonly<Record<string, string>>;
/** The six status words (section 5.3), one table. */
export declare const STATUS_LABEL: Readonly<Record<TaskViewStatus, string>>;
export declare const OUTCOME_LABEL: Readonly<Record<TaskViewOutcome, string>>;
/** The status word a reader sees: "Done · Merged" for a task that ended, else the plain word. The same on every surface. */
export declare function statusWordOf(view: Pick<TaskView, "status" | "outcome"> & Partial<Pick<TaskView, "pullRequestOpen">>): string;
/** Owner decision (2026-12-14, issue 9): while a task works with its pull request open (the wait that settles whether this repository has CI, and the checks after it), the status word is "Checking", not "Working". */
export declare const CHECKING_WORD = "Checking";
/** The step's words once the pull request exists: "Opening a pull request" is only true before it does. A draft is what Rovara opens first. */
export declare const PULL_REQUEST_OPEN_LABEL: Readonly<Record<NonNullable<TaskView["pullRequestOpen"]>, string>>;
/** What the first minutes after the push are for, after the step's words and a middle dot: "Draft pull request open · checking whether this repository has CI to wait for". */
export declare const CI_SETTLING_WORDS = "checking whether this repository has CI to wait for";
/** The same, once the first minutes are over and the pull request still waits for its checks or review. */
export declare const PULL_REQUEST_CHECKING_WORDS = "checking whether it is ready to merge";
/** FX3 item 6: the step's words while the pull request is a draft whose wait for CI is still on, but every result of the proof is in (no requirement still reads Checking): "Results are in · checking whether this repository has CI to wait for". */
export declare const RESULTS_ARE_IN_LABEL = "Results are in";
/** Whether every requirement result of this proof record is in: it lists requirements, none still reads Checking, and it is not an earlier version's record (a fix round is building its replacement). */
export declare const proofResultsAreIn: (proof: Pick<TaskView["proof"], "requirements" | "earlierVersion">) => boolean;
/** The present-tense name of the step a task is at, for the view as given: the stage's own word (`STAGE_ACTION_LABEL`), except at the pull request step once the pull request exists, and, for a draft whose proof is final, "Results are in". */
export declare function stageActionOf(view: Pick<TaskView, "stage"> & Partial<Pick<TaskView, "pullRequestOpen">> & {
    proof?: Pick<TaskView["proof"], "requirements" | "earlierVersion"> | undefined;
}): string;
/** The four steps a task moves through before it is done, in order, and the one name of each. */
export declare const STAGE_ORDER: readonly ["plan", "build", "proof", "pull_request"];
export declare const STAGE_LABEL: Readonly<Record<TaskViewStage, string>>;
/** What Linear's `action` activity calls the step (present tense, for the session's feed). */
export declare const STAGE_ACTION_LABEL: Readonly<Record<TaskViewStage, string>>;
/** The step a workflow stage belongs to, in the view's five words (the one mapping: the task view, a retry's activity line and every surface read it). */
export declare function stageOfWorkflowStage(stage: string | undefined, over?: boolean): TaskViewStage;
/** The name of the step a workflow stage belongs to ("Plan", "Build", "Proof", "Pull request"). */
export declare const stepNameOfStage: (stage: string) => string;
