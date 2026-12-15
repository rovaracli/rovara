import { type SlackThread } from "./slack.js";
import { z } from "zod";
import type { DeveloperTaskShareSchema, ChannelTurnSchema, DeveloperTaskStatusSchema, DeveloperTaskFailureCategorySchema, DeveloperTaskFailureStageSchema, DeveloperTaskFailureSchema, DeveloperTaskRunViewSchema } from "./developer-tasks.js";
import { DeveloperTaskEventSchema, DeveloperTaskViewSchema } from "./developer-tasks.js";
import { type WorkflowIntent } from "./rovara-code.js";
export declare const DEVELOPER_TASK_OWNER_ISSUER = "agentx-developer-task";
export declare const DEVELOPER_INSTRUCTIONS_MAX_BYTES = 65536;
export declare const DEVELOPER_TASK_TITLE_MAX = 120;
export declare const DEVELOPER_CLIENT_NAME_MAX = 40;
export declare const DEVELOPER_EVENTS_DEFAULT = 10;
export declare const DEVELOPER_TASK_LIST_MAX = 50;
export declare const DEVELOPER_TASK_LIST_DEFAULT = 20;
export declare const DEVELOPER_WAIT_MAX_SECONDS = 600;
export declare const UNKNOWN_CLIENT_NAME = "an AI tool";
/** UX5b: the client of every task a script token starts. Fixed text: the token's own name never reaches a PR footer, a Slack message or a turn record (the audit names the token). */
export declare const SCRIPT_TOKEN_CLIENT_NAME = "Script token";
/** Spec 025 phase 25c: sharing a task to its Slack channel (FR-031 to FR-035, FR-054). */
export declare const DEVELOPER_SHARE_SUMMARY_MAX = 1500;
export declare const SHARED_THREAD_NOTICE_INTERVAL_SECONDS = 3600;
export declare const CHANNEL_TURN_WAIT_MS: number;
export declare const SHARE_DELIVERY_WINDOW_MS: number;
/** FR-031: the reasons a result gives when the project's policy changed what was asked. */
export declare const SHARED_BY_POLICY = "required by project";
export declare const VIEW_ONLY_BY_POLICY = "continue not allowed by project";
/**
 * Q10 and its fail-closed rule: the two share refusals whose next step is their own, not their
 * code's generic one (final review M6). The broker sends the message; the MCP server matches it.
 */
export declare const PRIVATE_CHANNEL_NOT_A_MEMBER = "you are not a member of that private channel; join it first, or share to one of the project's public channels";
export declare const PRIVATE_CHANNEL_NOT_A_MEMBER_STEP = "join that private channel in Slack, or send channel with one of the project's public channels";
export declare const CHANNEL_PRIVACY_NOT_SET_UP = "Rovara cannot tell whether that channel is private; ask your Rovara admin to finish the Slack setup, or share to a channel you are a member of";
export declare const CHANNEL_PRIVACY_NOT_SET_UP_STEP = "ask your Rovara admin to finish the Slack setup, or send channel with a channel you are a member of";
/** FR-035 and US3 scenario 4: the fixed notices in a shared thread (Q1, Q3). */
export declare const VIEW_ONLY_NOTICE = "You have view-only access to this task from this thread: it follows a task that a developer is driving from their AI tool, so I don't act on messages here. To ask Rovara for something, post a new message in the channel; it starts its own thread workspace.";
export declare const CLOSED_SHARED_NOTICE = "The task this thread followed is closed, so I don't act on messages here. To ask Rovara for something, post a new message in the channel; it starts its own thread workspace.";
/** Which fixed notice a claim is for: the view-only one, or a closed task's (Q3). */
export type SharedNoticeKind = "view" | "closed";
/**
 * C10, F13: the conditional Update that claims a shared thread's hourly notice. The Slack ingress
 * and the Slack service both send it, so "one notice an hour" is the same claim in both. It succeeds
 * for at most one caller per thread per interval and notice kind; a later caller gets
 * ConditionalCheckFailedException. Each kind has its own time on the one item (the live check found
 * a closed notice swallowed by a view-only one sent 18 minutes before), so a thread whose task
 * closes still hears so once. A marker from before the kinds holds `noticedAt` only, which is the
 * view-only time. A closed claim, however old, refuses every later view-only claim (closed wins).
 * The marker expires after two intervals.
 */
export declare function sharedNoticeClaim(subject: string, nowSeconds: number, kind: SharedNoticeKind): {
    Key: {
        pk: string;
        sk: "SHARED_NOTICE";
    };
    UpdateExpression: string;
    ConditionExpression: string;
    ExpressionAttributeValues: {
        ":now": number;
        ":expires": number;
        ":cutoff": number;
    };
};
export type DeveloperTaskShare = z.infer<typeof DeveloperTaskShareSchema>;
export type ChannelTurn = z.infer<typeof ChannelTurnSchema>;
export declare const ShareDeveloperTaskRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    shareMode: z.ZodOptional<z.ZodEnum<{
        view: "view";
        continue: "continue";
    }>>;
    channel: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ShareDeveloperTaskRequest = z.infer<typeof ShareDeveloperTaskRequestSchema>;
/** C25: an AgentX admin switches a shared task's mode; no channel, no first share. */
export declare const AdminShareModeRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    shareMode: z.ZodEnum<{
        view: "view";
        continue: "continue";
    }>;
}, z.core.$strict>;
export type AdminShareModeRequest = z.infer<typeof AdminShareModeRequestSchema>;
/** C2: the shared thread record, read by the Slack ingress and the broker's service identity. */
export declare function sharedTaskKey(thread: SlackThread): {
    pk: string;
    sk: "META";
};
export declare const SharedTaskRecordSchema: z.ZodObject<{
    taskId: z.ZodString;
    workspaceId: z.ZodString;
    ownerKey: z.ZodString;
    developerId: z.ZodString;
    developerName: z.ZodString;
    project: z.ZodString;
    mode: z.ZodEnum<{
        view: "view";
        continue: "continue";
    }>;
    sharedAt: z.ZodString;
    closedAt: z.ZodOptional<z.ZodString>;
    workflowThread: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strip>;
export type SharedTaskRecord = z.infer<typeof SharedTaskRecordSchema>;
export type DeveloperTaskStatus = z.infer<typeof DeveloperTaskStatusSchema>;
export declare const ENDED_TASK_STATUSES: ReadonlySet<DeveloperTaskStatus>;
export type DeveloperTaskFailureCategory = z.infer<typeof DeveloperTaskFailureCategorySchema>;
/**
 * Task 16: what a task says when its AI budget ran out and the limit is not named (an agent's, a chain's or a testing allowance, or a refusal that does not say which); the broker reads the category from it.
 * A refusal that names its limit ends with that limit's own words (`budgetExhaustedWords`); which limit stopped a run travels as a typed `stop` (budget-stop.ts), never read back out of these words.
 */
export declare const BUDGET_EXHAUSTED_FAILURE_MESSAGE = "Stopped: the AI budget for this task ran out. Raise the budget and choose Continue to resume.";
/**
 * Lead 4 TA12: which limit a stopped run reached. The first four are the gateway's refusals (Key= task, Project= project month, Team= company month, User= the person's month); `company_day` is the install's
 * own day limit. W-STOP adds `upkeep` (nightly upkeep's own monthly limit, the gateway's `Upkeep=` refusal) and `project_task` (the project's per-task limit, which lowers the task cap: the broker's own stop, worded the same
 * when a start is refused and when a run is stopped). Fixed words only, so a customer can tell which limit and what to do, never a figure of ours.
 */
export declare const BUDGET_LIMIT_KINDS: readonly ["task", "project", "org", "member", "company_day", "upkeep", "project_task", "planning", "keep_going", "rovara_allowance", "customer_source", "customer_source_held"];
export type BudgetLimitKind = typeof BUDGET_LIMIT_KINDS[number];
/** AI-ALLOWANCE 1214: what a task paused at the company's used-up Rovara AI allowance says on the task page, Today, Slack and Linear. */
export declare const ROVARA_AI_ALLOWANCE_STOP_WORDS = "Stopped: your company has used its Rovara AI allowance. The work so far is kept. Connect your own AI key in Admin, Models and spending, then choose Continue to resume.";
/** The project's per-task limit, in one sentence for the start's refusal and the run's stop alike (the words the start's refusal has always had). */
export declare const PROJECT_TASK_CAP_WORDS = "This task has reached its project's per-task spending limit. A project admin, or a company owner or admin, can raise it in the project's settings.";
/** The words a run stopped at `limit` ends with; any other scope (an agent's, a chain's, a testing allowance) or none: the generic words. */
export declare const budgetExhaustedWords: (limit: string | undefined) => string;
export type DeveloperTaskFailureStage = z.infer<typeof DeveloperTaskFailureStageSchema>;
export type DeveloperTaskFailure = z.infer<typeof DeveloperTaskFailureSchema>;
export declare const DeveloperInstructionsSchema: z.ZodString;
/** Plan 3, Task 15: the agent a start names, at a published version or as the owner's draft (a test run). Absent means Rovara Code at the org's pin. */
export declare const StartAgentSelectionSchema: z.ZodObject<{
    agentId: z.ZodUnion<readonly [z.ZodEnum<{
        "rovara-code": "rovara-code";
        "ticket-triage": "ticket-triage";
        "root-cause-analyst": "root-cause-analyst";
        "code-reviewer": "code-reviewer";
        "deploy-reviewer": "deploy-reviewer";
        "service-reviewer": "service-reviewer";
    }>, z.ZodString]>;
    version: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"draft">]>>;
}, z.core.$strict>;
export type StartAgentSelection = z.infer<typeof StartAgentSelectionSchema>;
/** The refusal for a workflow request with no Quick or Full path where Understand does not choose it (a Rovara Code version 1 task). */
export declare const WORKFLOW_PATH_REQUIRED = "workflowPath: workflow requests require an explicit Quick or Full path";
export declare const StartDeveloperTaskRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    project: z.ZodString;
    instructions: z.ZodString;
    title: z.ZodOptional<z.ZodString>;
    client: z.ZodOptional<z.ZodString>;
    shareToChannel: z.ZodOptional<z.ZodBoolean>;
    shareMode: z.ZodOptional<z.ZodEnum<{
        view: "view";
        continue: "continue";
    }>>;
    channel: z.ZodOptional<z.ZodString>;
    workflow: z.ZodOptional<z.ZodLiteral<true>>;
    workflowPath: z.ZodOptional<z.ZodEnum<{
        QUICK: "QUICK";
        FULL: "FULL";
    }>>;
    agent: z.ZodOptional<z.ZodObject<{
        agentId: z.ZodUnion<readonly [z.ZodEnum<{
            "rovara-code": "rovara-code";
            "ticket-triage": "ticket-triage";
            "root-cause-analyst": "root-cause-analyst";
            "code-reviewer": "code-reviewer";
            "deploy-reviewer": "deploy-reviewer";
            "service-reviewer": "service-reviewer";
        }>, z.ZodString]>;
        version: z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"draft">]>>;
    }, z.core.$strict>>;
    input: z.ZodOptional<z.ZodObject<{
        text: z.ZodString;
        context: z.ZodOptional<z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                text: "text";
                pull_request: "pull_request";
                report: "report";
                deploy: "deploy";
                ticket: "ticket";
                alert: "alert";
            }>;
            ref: z.ZodString;
            title: z.ZodOptional<z.ZodString>;
            body: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type StartDeveloperTaskRequest = z.infer<typeof StartDeveloperTaskRequestSchema>;
export declare const ContinueDeveloperTaskRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    instructions: z.ZodString;
    expectedRevision: z.ZodOptional<z.ZodNumber>;
    candidateDigest: z.ZodOptional<z.ZodString>;
    selectedOptionalCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    selectedProposedCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type ContinueDeveloperTaskRequest = z.infer<typeof ContinueDeveloperTaskRequestSchema>;
export declare const DeveloperTaskActionRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export type DeveloperTaskActionRequest = z.infer<typeof DeveloperTaskActionRequestSchema>;
/** `closePullRequests`: after the task closes, also close the open pull requests Rovara itself opened for it (the branch stays, so a pull request can be reopened). Absent or false: the pull requests are left as they are. */
export declare const DeveloperTaskCloseRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    discard_unpublished: z.ZodOptional<z.ZodBoolean>;
    closePullRequests: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type DeveloperTaskCloseRequest = z.infer<typeof DeveloperTaskCloseRequestSchema>;
export declare const CanvasCloseoutRetryRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    workflowRevision: z.ZodNumber;
    manifestDigest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CanvasCloseoutRetryRequest = z.infer<typeof CanvasCloseoutRetryRequestSchema>;
/** The owner asks AgentX to open the task's draft pull request again, at the workflow revision they saw. */
export declare const WorkflowPublishRetryRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
}, z.core.$strict>;
export type WorkflowPublishRetryRequest = z.infer<typeof WorkflowPublishRetryRequestSchema>;
/**
 * The owner's decision on a pending PR feedback proposal from an AI tool: the same fields the feedback page sends. APPROVE
 * names the findings to fix; REQUEST_CHANGES and DISMISS carry the owner's note and select nothing.
 */
export declare const WorkflowFeedbackFindingsDecisionRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    reviewDigest: z.ZodString;
    proposalDigest: z.ZodString;
    bundleDigests: z.ZodArray<z.ZodString>;
    decision: z.ZodEnum<{
        REQUEST_CHANGES: "REQUEST_CHANGES";
        DISMISS: "DISMISS";
        APPROVE: "APPROVE";
    }>;
    selectedFindingIds: z.ZodArray<z.ZodString>;
    ownerNote: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type WorkflowFeedbackFindingsDecisionRequest = z.infer<typeof WorkflowFeedbackFindingsDecisionRequestSchema>;
/** The owner's retry of a PR feedback review that could not finish, naming the failed review. */
export declare const WorkflowFeedbackReviewRetryRequestSchema: z.ZodObject<{
    reviewDigest: z.ZodString;
}, z.core.$strict>;
export type WorkflowFeedbackReviewRetryRequest = z.infer<typeof WorkflowFeedbackReviewRetryRequestSchema>;
export declare const DeveloperPullRequestRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    title: z.ZodString;
    body: z.ZodOptional<z.ZodString>;
    repository: z.ZodOptional<z.ZodString>;
    draft: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>;
export type DeveloperPullRequestRequest = z.infer<typeof DeveloperPullRequestRequestSchema>;
export type DeveloperTaskEvent = z.infer<typeof DeveloperTaskEventSchema>;
export type DeveloperTaskRunView = z.infer<typeof DeveloperTaskRunViewSchema>;
export type DeveloperTaskView = z.infer<typeof DeveloperTaskViewSchema>;
/** Slice 5: a row also carries the task's session and its web link when it has one, so a list (MCP, the CLI) can hand a person the page without guessing. */
export declare const DeveloperTaskListItemSchema: z.ZodObject<{
    project: z.ZodString;
    status: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        INTERRUPTED: "INTERRUPTED";
        RUNNING: "RUNNING";
        CANCELLED: "CANCELLED";
        CLOSED: "CLOSED";
        STARTING: "STARTING";
    }>;
    title: z.ZodString;
    sessionId: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodString]>>;
    taskId: z.ZodString;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    shared: z.ZodBoolean;
    sessionUrl: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type DeveloperTaskListItem = z.infer<typeof DeveloperTaskListItemSchema>;
/**
 * Core task web routes (Cloud #188 item 5): what `GET /v1/dev/tasks?detail=1` adds to each row, for a task of either engine, so a list page needs no read per task. Asked for only with `detail=1` (an older client's
 * strict list never sees it). Each part is left out when it is not known: the workflow's stage, state, revision, path and block reason (as the task read's `workflow` says them), the pull requests the workflow
 * recorded, what the task has cost in dollars, the run limit it is held to (a core task's cap; a workflow task names none), the Understand round (a core task's) and the workflow's outcome. Never a guess.
 */
/**
 * The Understand round a task waits on or has just been answered in (`GET /v1/dev/tasks?detail=1`, `round`): the round's number (the `round` the answers route takes; the `workflow.revision` beside it is its
 * `expectedRevision`) and each question as it was asked (id, text, options and the recommended one), with whether the round's answers include it. Built by `understandRoundOf`, from the task read's own
 * `workflow.intent`.
 */
export declare const DeveloperTaskListRoundSchema: z.ZodObject<{
    round: z.ZodNumber;
    questions: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        text: z.ZodString;
        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
        }, z.core.$strict>>>;
        recommended: z.ZodOptional<z.ZodString>;
        answered: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type DeveloperTaskListRound = z.infer<typeof DeveloperTaskListRoundSchema>;
/**
 * The Understand round a workflow is in, as a list row says it: only while the workflow stands at UNDERSTAND with questions as its assessment (waiting for the answers, or answered and not yet re-assessed).
 * `answered` is true for a question the CURRENT round's answers cover (an earlier round's answers never count). Anything else (no intent, a ready or answer assessment, another stage) is no round.
 */
export declare function understandRoundOf(workflow: {
    stage: string;
    intent?: WorkflowIntent | undefined;
} | undefined): DeveloperTaskListRound | undefined;
/**
 * A queued task's block on a list row: where it stands in its person's line (1 is next), why it waits (`reason`: `QUEUE_REASONS`), the one sentence to show for it (`words`, "Queued (2nd in line). ..." for the owner, who is the only
 * reader of a row's detail) and the tasks that hold the person's places (at most 20, those that wait on a person first; the same cap as the task read's `holding`). Present for a task that waits for a place, whether it waits to start
 * or is a resumed run waiting for a place, and present even when `standing=0` leaves the status out. Absent on every other row and from a Code that predates it (a reader then falls back on `statusView`).
 */
export declare const DeveloperTaskListQueueSchema: z.ZodObject<{
    position: z.ZodNumber;
    reason: z.ZodEnum<{
        waiting: "waiting";
        all_need_you: "all_need_you";
        some_running: "some_running";
        company_full: "company_full";
    }>;
    words: z.ZodString;
    holders: z.ZodArray<z.ZodObject<{
        taskId: z.ZodString;
        sessionId: z.ZodOptional<z.ZodString>;
        title: z.ZodString;
        needsPerson: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type DeveloperTaskListQueue = z.infer<typeof DeveloperTaskListQueueSchema>;
export declare const DeveloperTaskListDetailSchema: z.ZodObject<{
    startupReason: z.ZodOptional<z.ZodEnum<{
        unknown: "unknown";
        "own-machine-starting": "own-machine-starting";
    }>>;
    money: z.ZodOptional<z.ZodCustom<import("./task-money.js").TaskMoneyV1, import("./task-money.js").TaskMoneyV1>>;
    workflow: z.ZodOptional<z.ZodObject<{
        stage: z.ZodString;
        state: z.ZodString;
        revision: z.ZodNumber;
        path: z.ZodString;
        blockReason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    pullRequests: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        number: z.ZodNumber;
        url: z.ZodString;
        state: z.ZodEnum<{
            UNKNOWN: "UNKNOWN";
            MERGED: "MERGED";
            OPEN: "OPEN";
            CLOSED: "CLOSED";
        }>;
    }, z.core.$strict>>>;
    costUsd: z.ZodOptional<z.ZodNumber>;
    runLimitUsd: z.ZodOptional<z.ZodNumber>;
    round: z.ZodOptional<z.ZodObject<{
        round: z.ZodNumber;
        questions: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodString;
            options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
            }, z.core.$strict>>>;
            recommended: z.ZodOptional<z.ZodString>;
            answered: z.ZodBoolean;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    outcome: z.ZodOptional<z.ZodEnum<{
        MERGED: "MERGED";
        CLOSED: "CLOSED";
        CHANGES_REQUESTED: "CHANGES_REQUESTED";
        ANSWERED: "ANSWERED";
        PASSED: "PASSED";
        SKIPPED: "SKIPPED";
        REJECTED: "REJECTED";
    }>>;
    standing: z.ZodOptional<z.ZodObject<{
        phase: z.ZodOptional<z.ZodObject<{
            key: z.ZodString;
            words: z.ZodString;
        }, z.core.$loose>>;
        step: z.ZodOptional<z.ZodObject<{
            key: z.ZodString;
            title: z.ZodString;
            state: z.ZodString;
            phase: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
        pill: z.ZodObject<{
            key: z.ZodString;
            words: z.ZodString;
            tone: z.ZodString;
            icon: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>;
        waitingOn: z.ZodOptional<z.ZodObject<{
            role: z.ZodString;
            words: z.ZodString;
        }, z.core.$loose>>;
    }, z.core.$loose>>;
    statusView: z.ZodOptional<z.ZodObject<{
        state: z.ZodEnum<{
            failed: "failed";
            queued: "queued";
            checking: "checking";
            merged: "merged";
            planning: "planning";
            closed: "closed";
            needs_you: "needs_you";
            building: "building";
            understanding: "understanding";
            reviewing_design: "reviewing_design";
            paused_budget: "paused_budget";
            ready_to_merge: "ready_to_merge";
            finished_run: "finished_run";
        }>;
        reason: z.ZodOptional<z.ZodString>;
        next: z.ZodOptional<z.ZodString>;
        nextOthers: z.ZodOptional<z.ZodString>;
        retryable: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    view: z.ZodCatch<z.ZodOptional<z.ZodType<import("./task-view-core.js").TaskRowView, unknown, z.core.$ZodTypeInternals<import("./task-view-core.js").TaskRowView, unknown>>>>;
    queue: z.ZodOptional<z.ZodObject<{
        position: z.ZodNumber;
        reason: z.ZodEnum<{
            waiting: "waiting";
            all_need_you: "all_need_you";
            some_running: "some_running";
            company_full: "company_full";
        }>;
        words: z.ZodString;
        holders: z.ZodArray<z.ZodObject<{
            taskId: z.ZodString;
            sessionId: z.ZodOptional<z.ZodString>;
            title: z.ZodString;
            needsPerson: z.ZodBoolean;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    limitLoweredWhileQueued: z.ZodOptional<z.ZodObject<{
        at: z.ZodString;
        limitMicros: z.ZodOptional<z.ZodNumber>;
        words: z.ZodString;
        cardWords: z.ZodString;
    }, z.core.$strict>>;
    startedFrom: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>;
export type DeveloperTaskListDetail = z.infer<typeof DeveloperTaskListDetailSchema>;
/** A row of `GET /v1/dev/tasks?detail=1`: the ordinary row and its detail. */
export declare const DeveloperTaskDetailedListItemSchema: z.ZodObject<{
    project: z.ZodString;
    status: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        INTERRUPTED: "INTERRUPTED";
        RUNNING: "RUNNING";
        CANCELLED: "CANCELLED";
        CLOSED: "CLOSED";
        STARTING: "STARTING";
    }>;
    title: z.ZodString;
    sessionId: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodString]>>;
    taskId: z.ZodString;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    shared: z.ZodBoolean;
    sessionUrl: z.ZodOptional<z.ZodString>;
    startupReason: z.ZodOptional<z.ZodEnum<{
        unknown: "unknown";
        "own-machine-starting": "own-machine-starting";
    }>>;
    money: z.ZodOptional<z.ZodCustom<import("./task-money.js").TaskMoneyV1, import("./task-money.js").TaskMoneyV1>>;
    workflow: z.ZodOptional<z.ZodObject<{
        stage: z.ZodString;
        state: z.ZodString;
        revision: z.ZodNumber;
        path: z.ZodString;
        blockReason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    pullRequests: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        number: z.ZodNumber;
        url: z.ZodString;
        state: z.ZodEnum<{
            UNKNOWN: "UNKNOWN";
            MERGED: "MERGED";
            OPEN: "OPEN";
            CLOSED: "CLOSED";
        }>;
    }, z.core.$strict>>>;
    costUsd: z.ZodOptional<z.ZodNumber>;
    runLimitUsd: z.ZodOptional<z.ZodNumber>;
    round: z.ZodOptional<z.ZodObject<{
        round: z.ZodNumber;
        questions: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodString;
            options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
            }, z.core.$strict>>>;
            recommended: z.ZodOptional<z.ZodString>;
            answered: z.ZodBoolean;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    outcome: z.ZodOptional<z.ZodEnum<{
        MERGED: "MERGED";
        CLOSED: "CLOSED";
        CHANGES_REQUESTED: "CHANGES_REQUESTED";
        ANSWERED: "ANSWERED";
        PASSED: "PASSED";
        SKIPPED: "SKIPPED";
        REJECTED: "REJECTED";
    }>>;
    standing: z.ZodOptional<z.ZodObject<{
        phase: z.ZodOptional<z.ZodObject<{
            key: z.ZodString;
            words: z.ZodString;
        }, z.core.$loose>>;
        step: z.ZodOptional<z.ZodObject<{
            key: z.ZodString;
            title: z.ZodString;
            state: z.ZodString;
            phase: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
        pill: z.ZodObject<{
            key: z.ZodString;
            words: z.ZodString;
            tone: z.ZodString;
            icon: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>;
        waitingOn: z.ZodOptional<z.ZodObject<{
            role: z.ZodString;
            words: z.ZodString;
        }, z.core.$loose>>;
    }, z.core.$loose>>;
    statusView: z.ZodOptional<z.ZodObject<{
        state: z.ZodEnum<{
            failed: "failed";
            queued: "queued";
            checking: "checking";
            merged: "merged";
            planning: "planning";
            closed: "closed";
            needs_you: "needs_you";
            building: "building";
            understanding: "understanding";
            reviewing_design: "reviewing_design";
            paused_budget: "paused_budget";
            ready_to_merge: "ready_to_merge";
            finished_run: "finished_run";
        }>;
        reason: z.ZodOptional<z.ZodString>;
        next: z.ZodOptional<z.ZodString>;
        nextOthers: z.ZodOptional<z.ZodString>;
        retryable: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    view: z.ZodCatch<z.ZodOptional<z.ZodType<import("./task-view-core.js").TaskRowView, unknown, z.core.$ZodTypeInternals<import("./task-view-core.js").TaskRowView, unknown>>>>;
    queue: z.ZodOptional<z.ZodObject<{
        position: z.ZodNumber;
        reason: z.ZodEnum<{
            waiting: "waiting";
            all_need_you: "all_need_you";
            some_running: "some_running";
            company_full: "company_full";
        }>;
        words: z.ZodString;
        holders: z.ZodArray<z.ZodObject<{
            taskId: z.ZodString;
            sessionId: z.ZodOptional<z.ZodString>;
            title: z.ZodString;
            needsPerson: z.ZodBoolean;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    limitLoweredWhileQueued: z.ZodOptional<z.ZodObject<{
        at: z.ZodString;
        limitMicros: z.ZodOptional<z.ZodNumber>;
        words: z.ZodString;
        cardWords: z.ZodString;
    }, z.core.$strict>>;
    startedFrom: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, z.core.$strip>;
export type DeveloperTaskDetailedListItem = z.infer<typeof DeveloperTaskDetailedListItemSchema>;
export declare const DeveloperTaskDetailedListResponseSchema: z.ZodObject<{
    tasks: z.ZodArray<z.ZodObject<{
        project: z.ZodString;
        status: z.ZodEnum<{
            SUCCEEDED: "SUCCEEDED";
            FAILED: "FAILED";
            INTERRUPTED: "INTERRUPTED";
            RUNNING: "RUNNING";
            CANCELLED: "CANCELLED";
            CLOSED: "CLOSED";
            STARTING: "STARTING";
        }>;
        title: z.ZodString;
        sessionId: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodString]>>;
        taskId: z.ZodString;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        shared: z.ZodBoolean;
        sessionUrl: z.ZodOptional<z.ZodString>;
        startupReason: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            "own-machine-starting": "own-machine-starting";
        }>>;
        money: z.ZodOptional<z.ZodCustom<import("./task-money.js").TaskMoneyV1, import("./task-money.js").TaskMoneyV1>>;
        workflow: z.ZodOptional<z.ZodObject<{
            stage: z.ZodString;
            state: z.ZodString;
            revision: z.ZodNumber;
            path: z.ZodString;
            blockReason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        pullRequests: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            number: z.ZodNumber;
            url: z.ZodString;
            state: z.ZodEnum<{
                UNKNOWN: "UNKNOWN";
                MERGED: "MERGED";
                OPEN: "OPEN";
                CLOSED: "CLOSED";
            }>;
        }, z.core.$strict>>>;
        costUsd: z.ZodOptional<z.ZodNumber>;
        runLimitUsd: z.ZodOptional<z.ZodNumber>;
        round: z.ZodOptional<z.ZodObject<{
            round: z.ZodNumber;
            questions: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                text: z.ZodString;
                options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                }, z.core.$strict>>>;
                recommended: z.ZodOptional<z.ZodString>;
                answered: z.ZodBoolean;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        outcome: z.ZodOptional<z.ZodEnum<{
            MERGED: "MERGED";
            CLOSED: "CLOSED";
            CHANGES_REQUESTED: "CHANGES_REQUESTED";
            ANSWERED: "ANSWERED";
            PASSED: "PASSED";
            SKIPPED: "SKIPPED";
            REJECTED: "REJECTED";
        }>>;
        standing: z.ZodOptional<z.ZodObject<{
            phase: z.ZodOptional<z.ZodObject<{
                key: z.ZodString;
                words: z.ZodString;
            }, z.core.$loose>>;
            step: z.ZodOptional<z.ZodObject<{
                key: z.ZodString;
                title: z.ZodString;
                state: z.ZodString;
                phase: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>>;
            pill: z.ZodObject<{
                key: z.ZodString;
                words: z.ZodString;
                tone: z.ZodString;
                icon: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>;
            waitingOn: z.ZodOptional<z.ZodObject<{
                role: z.ZodString;
                words: z.ZodString;
            }, z.core.$loose>>;
        }, z.core.$loose>>;
        statusView: z.ZodOptional<z.ZodObject<{
            state: z.ZodEnum<{
                failed: "failed";
                queued: "queued";
                checking: "checking";
                merged: "merged";
                planning: "planning";
                closed: "closed";
                needs_you: "needs_you";
                building: "building";
                understanding: "understanding";
                reviewing_design: "reviewing_design";
                paused_budget: "paused_budget";
                ready_to_merge: "ready_to_merge";
                finished_run: "finished_run";
            }>;
            reason: z.ZodOptional<z.ZodString>;
            next: z.ZodOptional<z.ZodString>;
            nextOthers: z.ZodOptional<z.ZodString>;
            retryable: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        view: z.ZodCatch<z.ZodOptional<z.ZodType<import("./task-view-core.js").TaskRowView, unknown, z.core.$ZodTypeInternals<import("./task-view-core.js").TaskRowView, unknown>>>>;
        queue: z.ZodOptional<z.ZodObject<{
            position: z.ZodNumber;
            reason: z.ZodEnum<{
                waiting: "waiting";
                all_need_you: "all_need_you";
                some_running: "some_running";
                company_full: "company_full";
            }>;
            words: z.ZodString;
            holders: z.ZodArray<z.ZodObject<{
                taskId: z.ZodString;
                sessionId: z.ZodOptional<z.ZodString>;
                title: z.ZodString;
                needsPerson: z.ZodBoolean;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        limitLoweredWhileQueued: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            limitMicros: z.ZodOptional<z.ZodNumber>;
            words: z.ZodString;
            cardWords: z.ZodString;
        }, z.core.$strict>>;
        startedFrom: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, z.core.$strip>>;
    nextCursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** `nextCursor` is opaque: pass it back as `cursor` for the next page; it is absent on the last page. */
export declare const DeveloperTaskListResponseSchema: z.ZodObject<{
    tasks: z.ZodArray<z.ZodObject<{
        project: z.ZodString;
        status: z.ZodEnum<{
            SUCCEEDED: "SUCCEEDED";
            FAILED: "FAILED";
            INTERRUPTED: "INTERRUPTED";
            RUNNING: "RUNNING";
            CANCELLED: "CANCELLED";
            CLOSED: "CLOSED";
            STARTING: "STARTING";
        }>;
        title: z.ZodString;
        sessionId: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodString]>>;
        taskId: z.ZodString;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        shared: z.ZodBoolean;
        sessionUrl: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    nextCursor: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const DeveloperTaskResponseSchema: z.ZodObject<{
    task: z.ZodType<import("./developer-tasks.js").DeveloperTaskClientView, unknown, z.core.$ZodTypeInternals<import("./developer-tasks.js").DeveloperTaskClientView, unknown>>;
}, z.core.$strip>;
export declare const DeveloperCloseResponseSchema: z.ZodObject<{
    task: z.ZodType<import("./developer-tasks.js").DeveloperTaskClientView, unknown, z.core.$ZodTypeInternals<import("./developer-tasks.js").DeveloperTaskClientView, unknown>>;
    closed: z.ZodBoolean;
    discardedUnpublished: z.ZodOptional<z.ZodBoolean>;
    unpublished: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        reasons: z.ZodArray<z.ZodString>;
    }, z.core.$strip>>>;
    message: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type DeveloperCloseResponse = z.infer<typeof DeveloperCloseResponseSchema>;
export declare const DeveloperPullRequestResponseSchema: z.ZodObject<{
    task: z.ZodType<import("./developer-tasks.js").DeveloperTaskClientView, unknown, z.core.$ZodTypeInternals<import("./developer-tasks.js").DeveloperTaskClientView, unknown>>;
    operationId: z.ZodString;
    operationStatus: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        INTERRUPTED: "INTERRUPTED";
        RUNNING: "RUNNING";
        CANCELLED: "CANCELLED";
        ACCEPTED: "ACCEPTED";
        DISPATCHING: "DISPATCHING";
        CANCEL_REQUESTED: "CANCEL_REQUESTED";
    }>;
    pullRequest: z.ZodOptional<z.ZodObject<{
        repository: z.ZodString;
        number: z.ZodNumber;
        url: z.ZodString;
        state: z.ZodEnum<{
            open: "open";
            merged: "merged";
            closed: "closed";
        }>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type DeveloperPullRequestResponse = z.infer<typeof DeveloperPullRequestResponseSchema>;
export declare const DeveloperTaskEventsResponseSchema: z.ZodObject<{
    events: z.ZodArray<z.ZodObject<{
        at: z.ZodString;
        kind: z.ZodEnum<{
            error: "error";
            message: "message";
            tool: "tool";
            status: "status";
            progress: "progress";
        }>;
        text: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
/**
 * Where a task started, in words, for the surfaces Rovara itself runs (beta 2026-12-09: a task started from Slack read "client: an AI tool"). Each surface sends one fixed word as the task's client; the
 * words here are the only text that reaches the task's read, a pull request footer or a thread post for them. Only the WHOLE cleaned name matches, so a name that merely contains one of these
 * words is still "an AI tool". Like the AI tools' names, the word is the calling surface's own say-so: it is a label, never a permission (the audit names the real caller).
 */
export declare const SLACK_CLIENT_NAME = "Slack";
export declare const WEB_APP_CLIENT_NAME = "the web app";
export declare const CLI_CLIENT_NAME = "the CLI";
/** A task that started from a ticket says which tracker it was; a tracker Rovara has no word for is "a ticket tracker", never the tracker's own free text. */
export declare function trackerClientName(system: string | undefined): string;
/**
 * FR-033: the client's name, cleaned like a Slack display name, then mapped to one of the surfaces above ("Slack", "the web app", "the CLI", "Linear", "Jira", "GitHub"), or for an MCP client to
 * "Claude Code", "Codex" or "Cursor", and otherwise "an AI tool" (said for an MCP client Rovara has no name for, and for a caller that gave no name). Only these fixed strings, and "Script token" for a script
 * token (`SCRIPT_TOKEN_CLIENT_NAME`), ever reach a PR footer or a turn record, so a client cannot choose that text (R25).
 */
export declare function cleanClientName(value: string | undefined): string;
/**
 * Where a started task says it came from. The words come from facts the route or the intake set when they can (a script token, the ticket a task started from, the website's own client), and otherwise from the one word
 * the surface sent in the body (`cleanClientName`). A body cannot rename a task that has one of those facts.
 */
export declare function startClientName(caller: {
    scriptToken?: unknown;
    ticket?: {
        system: string;
    } | undefined;
    webApp?: true | undefined;
    client?: string | undefined;
}, bodyClient: string | undefined): string;
/**
 * The client a task's read says, from what the record kept. A task stored since the fix keeps its own words and they are said as they are. A task stored before it kept "an AI tool" for a start from Slack, the
 * web app, the CLI or a ticket alike, so for that exact stored value the record's other facts are asked, and only a fact that is certain changes the words: a ticket on the record (the tracker it names), the
 * Slack-ID name only the Slack workflow gave an owner, or an `app` origin (a person signed in on the web app, or another signed-in app). An old start from the CLI, an AI tool or Slack with no such fact
 * cannot be told apart (the CLI and the AI tools share a route, and Slack's start sent no sign of it), so it keeps the words it has: the stored value is never rewritten.
 */
export declare function clientNameOfRecord(record: {
    client: string;
    origin?: string | undefined;
    ticket?: {
        system: string;
    } | undefined;
    developerName?: string | undefined;
}): string;
/**
 * FR-030: the given title, else the first non-empty line of the instructions, at most 120 characters. A title that is longer is cut at the end of a whole word and ends in an ellipsis
 * (the ellipsis is inside the 120); a first word longer than that has no word end to cut at and is cut inside it, without one.
 */
export declare function taskTitle(instructions: string, title?: string): string;
/** The text of the last assistant message among a worker's events (pi's message_end), without thinking blocks. */
export declare function lastAssistantResponse(events: ReadonlyArray<{
    payload: unknown;
}>): string | undefined;
export interface ChangedFile {
    repository: string;
    path: string;
    added: number;
    removed: number;
}
/**
 * Changed files from the worker's workspace.diff artifact: per repository a "## <name>" section
 * with "### status" (git status --short) and "### diff" (git diff against the commit the workspace
 * was prepared at, or HEAD with a note when that commit is gone, #208). Lines are counted only
 * inside hunks, so a removed line that starts with "--" is not taken for a file header.
 * Untracked files (status "??") are listed with no line counts, since git diff omits them.
 */
export declare function diffStat(diff: string, limit?: number): ChangedFile[];
export { DEVELOPER_TASK_SUMMARY_MAX, DEVELOPER_FAILURE_MESSAGE_MAX, DEVELOPER_EVENT_TEXT_MAX, DEVELOPER_EVENTS_MAX, CHANNEL_TURNS_MAX, CHANNEL_TURN_REQUEST_MAX, DeveloperTaskShareSchema, ChannelTurnSchema, DeveloperTaskStatusSchema, DeveloperTaskFailureCategorySchema, DeveloperTaskFailureStageSchema, DeveloperTaskFailureSchema, DeveloperTaskEventSchema, PullRequestSummarySchema, DeveloperTaskRunViewSchema, DeveloperTaskViewSchema, DeveloperTaskClientViewSchema, knownTaskView, TASK_MESSAGE_MAX_CHARS, TaskMessageStateSchema, TaskMessageSourceSchema, TaskMessageViewSchema, type TaskMessageView, type DeveloperTaskClientView } from "./developer-tasks.js";
