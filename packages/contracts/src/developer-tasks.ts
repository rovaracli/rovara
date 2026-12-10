import { TaskMoneyV1Schema } from "./task-money-schema.js";
import { z } from "zod";
import {ModelFallbacksSchema} from "./stage-model-shared.js";
import { DeveloperShareModeSchema } from "./project.js";
import { AGENT_RUN_STATES, AGENT_RUN_STEP_STATUSES, AgentStepToolsSchema } from "./agent-run.js";
import { StepIdSchema } from "./agent-recipe.js";
import { ApprovalIdSchema, AgentIdSchema, SpendRequestIdSchema } from "./agent.js";
import { WorkflowSnapshotViewSchema, WORKFLOW_PLAN_MAX_BYTES, WorkflowSnapshotReaderShape, type WorkflowSnapshotReader } from "./task-workflow.js";
import { E2ESharedViewSchema } from "./e2e-view.js";
import { RunEstimateSchema } from "./spend.js";
import { SessionIdSchema } from "./agent-sessions.js";
import { TestingViewSchema } from "./verification-result.js";
import { EvidenceViewSchema } from "./evidence.js";
import { PlanOneScreenSchema } from "./plan-one-screen.js";
import { MergeTrackingItemSchema, MergeViewSchema, ProofTableViewSchema, VerificationReportSchema } from "./rovara-code.js";
import { readsAsUnknown } from "./forward-reader-unknown.js";
import { ErrorRefSchema } from "./live-interaction.js";
import { EarlyRiskSignalReadSchema } from "./early-risk-signal.js";
import { DesignActionsViewSchema } from "./design-review-words.js";

export const DEVELOPER_TASK_SUMMARY_MAX = 4_000;

export const DEVELOPER_FAILURE_MESSAGE_MAX = 1_000;

export const DEVELOPER_EVENT_TEXT_MAX = 300;

export const DEVELOPER_EVENTS_MAX = 50;

export const CHANNEL_TURNS_MAX = 20;

export const CHANNEL_TURN_REQUEST_MAX = 300;

export const DeveloperTaskShareSchema = z.object({
  mode: DeveloperShareModeSchema,
  channelId: z.string(),
  /** A public channel's name only (R10). */
  channelName: z.string().optional(),
  sharedReason: z.enum(["requested", "required"]),
  modeReason: z.literal("continue_not_allowed").optional(),
  /** Absent while the notifier has not posted the start message yet (C6). */
  threadUrl: z.string().url().optional(),
  /** The start message could not be posted within an hour (C9). */
  postFailed: z.boolean().optional(),
});

/** C15: one Slack turn a teammate ran on the task in its shared thread. */
export const ChannelTurnSchema = z.object({
  author: z.object({ slackUserId: z.string(), name: z.string().optional() }),
  at: z.string().datetime(),
  request: z.string().max(CHANNEL_TURN_REQUEST_MAX),
  outcome: z.string(),
});

export const DeveloperTaskStatusSchema = z.enum(["STARTING", "RUNNING", "SUCCEEDED", "FAILED", "CANCELLED", "INTERRUPTED", "CLOSED"]);

export const DeveloperTaskFailureCategorySchema = z.enum(["setup_failed", "worker_unavailable", "task_failed", "timed_out", "interrupted", "publication_failed", "budget_exhausted"]);

/** #154: where a failure happened. "setup" means the workspace was never set up, so the task
 * cannot be continued. Optional (a control plane that predates it sends none), and a stage this
 * release does not know is dropped rather than refusing the view. */
export const DeveloperTaskFailureStageSchema = z.enum(["setup"]);

export const DeveloperTaskFailureSchema = z.object({
  category: DeveloperTaskFailureCategorySchema,
  stage: DeveloperTaskFailureStageSchema.optional().catch(undefined),
  message: z.string().max(DEVELOPER_FAILURE_MESSAGE_MAX),
});

export const DeveloperTaskEventSchema = z.object({
  at: z.string(),
  kind: z.enum(["status", "progress", "tool", "message", "error"]),
  text: z.string().max(DEVELOPER_EVENT_TEXT_MAX),
});

export const PullRequestSummarySchema = z.object({
  repository: z.string(),
  number: z.number().int().positive(),
  url: z.string().url(),
  state: z.enum(["open", "closed", "merged"]),
});

/**
 * Plan 3, Task 22: where an agent-step run is. `currentStep` is the step the run is at (the one that runs or waits); a step's `report` is its
 * latest one; `pendingApprovals` are the actions and approval steps waiting for a person, each with the page where it is decided; `finalReport` is
 * the last step's report once the run is COMPLETE, `branch` the result the worker chose, `endReason` why a FAILED or CANCELLED run ended ("Unverified, needs a person: ..." when the report was not backed by the agent's tool calls; the report is then the `finalReport`).
 */
export const DeveloperTaskRunViewSchema = z.object({
  state: z.enum(AGENT_RUN_STATES),
  currentStep: z.object({ id: StepIdSchema, name: z.string() }).strict().optional(),
  // A step is read tolerantly (an unknown field is dropped, not refused): the broker may show a client more about a step than this build knows, and `tools` and `unverified` are optional.
  steps: z.array(z.object({
    id: StepIdSchema, name: z.string(), status: z.enum(AGENT_RUN_STEP_STATUSES), report: z.string().optional(),
    /** The tool calls the step made and the ones that failed (shown when one failed or the report was unverified). */
    tools: AgentStepToolsSchema.optional(),
    /** Why the step's report was not backed by what the agent did: the run ended FAILED with these words, "Unverified, needs a person". */
    unverified: z.array(z.string().max(300)).max(10).optional(),
  })),
  pendingApprovals: z.array(z.object({ approvalId: ApprovalIdSchema, kind: z.enum(["write", "step"]), text: z.string(), confirmUrl: z.string().optional() }).strict()),
  finalReport: z.string().optional(),
  branch: z.string().optional(),
  endReason: z.string().optional(),
}).strict();

/** The longest message a person may send to Rovara while it works (characters), as Code limits it. */
export const TASK_MESSAGE_MAX_CHARS = 2_000;
/** Where a message stands: `sent` (saved, not read yet), `seen` (Rovara read it at a step: `seenAt`), `answered` (Rovara also replied to it as a question). */
export const TaskMessageStateSchema = z.enum(["sent", "seen", "answered"]);
/** The channel a message came from: the website, a Slack thread or a Linear issue. */
export const TaskMessageSourceSchema = z.enum(["web", "slack", "linear"]);
/**
 * A message a person sent to Rovara while it builds, as Code's task read lists it (optional `messages`, oldest first; Rovara Code #1883). Plain text. `state` says whether Rovara has read it (`seen`, with `seenAt`) and
 * `source` where it was sent from. `detail` is set while a message that is not read yet waits for the next step (a step started without it because its prompt was full).
 */
export const TaskMessageViewSchema = z.object({
  messageId: z.string().min(1).max(64),
  source: TaskMessageSourceSchema,
  author: z.object({ developerId: z.string().min(1).max(200), name: z.string().min(1).max(80) }).strict(),
  text: z.string().max(TASK_MESSAGE_MAX_CHARS),
  at: z.string().max(40),
  state: TaskMessageStateSchema,
  seenAt: z.string().max(40).optional(),
  answeredAt: z.string().max(40).optional(),
  detail: z.string().max(200).optional(),
}).strict();
export type TaskMessageView = z.infer<typeof TaskMessageViewSchema>;

export const DeveloperTaskViewSchema = z.object({
  /** Actual audited fallback history; absent only on older servers. Current broker emits [] when none. */
  modelFallbacks:ModelFallbacksSchema.optional(),
  taskId: z.string().uuid(),
  money: TaskMoneyV1Schema.optional(),
  title: z.string(),
  project: z.string(),
  status: DeveloperTaskStatusSchema,
  /** DEC 254zzz382: mirror Code's served startup reason; no admission queue exists. */
  startupReason: z.enum(["own-machine-starting", "unknown"]).optional(),
  /** The task waits in its person's queue (every open-task place was taken; Code 1.22): its place in line (1 is next), `words` (Code's plain status sentence, shown as sent; absent on an older Code) and the titles of the tasks ahead of it. It holds no workspace and has spent nothing. Absent on every other task. */
  queue: z.object({ position: z.number().int().positive(), words: z.string().max(200).optional(), aheadOf: z.array(z.string().max(320)).max(20), holding: z.array(z.object({ taskId: z.string().min(1).max(100), title: z.string().max(320), needsPerson: z.boolean() }).strict()).max(20).optional() }).strict().optional(),
  /** Why a queued task waits, as Code names it (`all_need_you`, `some_running`, `company_full`, `waiting`; the shape only is checked, so a cause Code adds later is passed on). A field of its own so `queue` keeps the shape older Codes send. Absent from an older Code. */
  queueReason: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/u).optional(),
  /** The tasks that hold a queued task's person's places (at most 20, those that wait on a person first), each with its session id, for the person whose line it is. Absent from an older Code, whose `queue.holding` names them without the session. */
  queueHolders: z.array(z.object({ taskId: z.string().min(1).max(100), sessionId: z.string().min(1).max(100).optional(), title: z.string().max(320), needsPerson: z.boolean() }).strict()).max(20).optional(),
  /** Where the task came from, in Code's words ("Slack", "the web app", "the CLI", "Linear", "Jira", "GitHub", or an MCP tool's name): plain text, shown as "Started from ...". OPTIONAL and read tolerantly: absent from an older Code, and anything but a short string reads as absent. */
  startedFrom: z.string().max(2_000).optional().catch(undefined),
  /** The task started from the queue (the notice "Your queued task started"): when it queued. Absent on a task that never queued. */
  queuedStart: z.object({ queuedAt: z.string().max(40) }).strict().optional(),
  /** A queued task that was stopped instead of started: the reason in plain words (a limit or a setting changed while it waited). */
  queueStopped: z.string().max(400).optional(),
  /** The task started from the queue under a per-task limit that was lowered while it waited (Code): when it started, the limit it runs under (micro-dollars), and Code's own two sentences, one for the task page and one short line for its card. Absent on every other task. For a reader who may not see the task's money Code leaves the limit out and says both sentences without amounts. */
  limitLoweredWhileQueued: z.object({ at: z.string().max(40), limitMicros: z.number().int().nonnegative().optional(), words: z.string().max(400).optional(), cardWords: z.string().max(200).optional() }).strict().optional(),
  workflow: WorkflowSnapshotViewSchema.extend({
    planContent: z.string().max(WORKFLOW_PLAN_MAX_BYTES).optional(),
    workBreakdownDigest: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  }).optional(),
  /** The messages people sent to Rovara while it worked, oldest first, each with whether Rovara has read it (`state`). OPTIONAL and read tolerantly: absent when there are none and from a Code that has no messages, and a value that does not read is left out, so it can never fail the whole task answer. */
  messages: z.array(TaskMessageViewSchema).max(100).optional().catch(undefined),
  /** Whether the person reading this task may message Rovara now, by Code's own rule for its messages route (the task's owner or a People owner; Rovara Code #1883). OPTIONAL and read tolerantly: anything but a boolean reads as absent. The page shows the message box only for `true`, and no box for `false` or absent. */
  canMessage: z.boolean().optional().catch(undefined),
  e2ePresentation: z.object({ shared: E2ESharedViewSchema, slackBlocks: z.array(z.unknown()).max(16), pageHtml: z.string().max(65_536), mcp: z.object({ scope: z.string().max(2_000), view: E2ESharedViewSchema }).strict() }).strict().optional(),
  failure: DeveloperTaskFailureSchema.optional(),
  /** Live interaction F1: what the "Fix with agent" button is about, when the task shows an error (a blocked step or a failed run). Fixed codes and ids only, never text; absent when there is no error to fix. */
  errorRef: ErrorRefSchema.optional(),
  /** Ruling R60: set when the task's creator was removed from the org; the task has ended (status CANCELLED) and `outcomeReason` says why. */
  outcome: z.literal("creator_removed").optional(),
  outcomeReason: z.string().max(1000).optional(),
  startingRevision: z.number().int().positive(),
  client: z.string(),
  shared: z.boolean(),
  closing: z.boolean().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  events: z.array(DeveloperTaskEventSchema).max(DEVELOPER_EVENTS_MAX),
  summary: z.string().max(DEVELOPER_TASK_SUMMARY_MAX).optional(),
  changedFiles: z.array(z.object({ repository: z.string(), path: z.string(), added: z.number().int().nonnegative(), removed: z.number().int().nonnegative() })).optional(),
  artifacts: z.array(z.object({ name: z.string(), size: z.number().int().nonnegative().optional() })).optional(),
  pullRequests: z.array(PullRequestSummarySchema).optional(),
  /** R22: what the latest close preflight found, when it refused to close. */
  unpublished: z.array(z.object({ repository: z.string(), reasons: z.array(z.string()) })).optional(),
  /** C1: how the task is shared; absent for a private task. */
  share: DeveloperTaskShareSchema.optional(),
  /** C15: the shared thread's channel turns on this task, newest first. */
  channelTurns: z.array(ChannelTurnSchema).max(CHANNEL_TURNS_MAX).optional(),
  /** Plan 3, Task 15: the agent and version the task runs; absent on a task from before agents. */
  agent: z.object({ agentId: AgentIdSchema, name: z.string(), version: z.union([z.number().int().min(1), z.literal("draft")]), builtin: z.boolean() }).strict().optional(),
  /** Plan 3, Task 22: an agent-step run's progress; absent on every other task. */
  run: DeveloperTaskRunViewSchema.optional(),
  /** Plan 3, Task 32: the task is waiting for money: the limit it reached (`PauseScope`) and, when one was made, the request that asks for more. */
  paused: z.object({ reason: z.literal("budget"), spendRequestId: SpendRequestIdSchema.optional(), scope: z.record(z.string(), z.string()), message: z.string().max(300).optional() }).strict().optional(),
  /** Plan 3, Task 32: what a planning run found before it reached its limit (its last answer), at most 4,096 characters. */
  planningSoFar: z.string().max(4096).optional(),
  /** Plan 3, Task 32: a test run that reached its cap may go on as a normal task (`POST /v1/app/tasks/{id}/continue-as-task`). */
  testOffer: z.object({ capUsd: z.number().nonnegative() }).strict().optional(),
  /** Plan 3, Task 34: what the coding plan under review is expected to cost and the run limit approving it accepts. */
  runEstimate: RunEstimateSchema.optional(),
  /** The estimate is the plan's own price for the work still to do (build, test and review), kept beside `runEstimate`, never inside it (Code PR 1832). Absent: a whole-task start figure, or a Code that does not serve it. */
  runEstimateFromPlan: z.literal(true).optional(),
  /** Plan 5, Task 2: the task's session and its link (`<origin>/s/<sessionId>`); absent on a task with no session (before sessions, a chain step, an install without agents). */
  sessionId: SessionIdSchema.optional(),
  sessionUrl: z.string().url().optional(),
  /**
   * Setup and test health (SH28, switch `nh`): present on a task start and a task read ONLY while the project's setup needs repair. The task still starts and runs (DEC 254zzz447: a broken setup never pauses or refuses work); this says results may be less reliable until setup is fixed.
   * Fixed words from the broker. Absent with the switch off, and for every project that is not in that state.
   */
  testingNotice: z.object({ state: z.literal("needs_repair"), text: z.string().min(1).max(200) }).strict().optional(),
  /**
   * Plan 3, Task 35b: a plan blocked on its run limit: the limit it waits for, the request that asks for it while one is open, and whether its owner may ask
   * again (`POST /v1/app/tasks/{id}/run-limit-request`, once the last request was denied or ran out, not while its start is pending, and at most once per ten
   * minutes: `askAgainAfter` is when). Absent unless the plan is blocked on its run limit.
   */
  runLimit: z.object({ limitUsd: z.number().nonnegative(), spendRequestId: SpendRequestIdSchema.optional(), canAskAgain: z.boolean(), askAgainAfter: z.string().max(40).optional() }).strict().optional(),
  /**
   * Plan 6, Task 12 (Rovara Code version 2 only; the broker leaves it out of a version 1 task's view, and out of a client that does not send `x-agentx-task-view: 2`):
   * what passed, what failed, what could not be checked and which tests the change added, for the code the checks ran on. Worker output, redacted and bounded; plain
   * text that every reader escapes for its own markup.
   */
  verificationReport: VerificationReportSchema.optional(),
  /** Playbook P3 (version 2 only, full reads only, like `verificationReport`): the proof table of the approved plan's requirements, as the pull request's Proof section has it. Absent when there is no approved plan with claims. */
  proofTable: ProofTableViewSchema.optional(),
  /** Proof and evidence P1 (version 2 only, full reads only, like `proofTable`): the evidence of the code now on the task, with every artifact as a link behind sign-in. Absent until the broker has built one for the current candidate. */
  evidence: EvidenceViewSchema.optional(),
  /** Setup and test health SH19 (version 2 only, full reads only, only while the four-results switch is on): one of Verified, Code failed, Partially verified or Blocked by environment for the code now on the task, with one row per check. Absent while the switch is off or the result is not decided yet. */
  testing: TestingViewSchema.optional(),
  /** Design review (DR11, version 2 only): the Design first and Skip buttons for the person reading, decided by the broker. Absent when design review is not offered for the task. */
  designActions: DesignActionsViewSchema.optional().catch(undefined),
  /** Decisions D5 (version 2 only): the coding plan under review on one screen (about 1,500 characters), derived from the plan document with no model call. Absent when there is no readable plan. */
  planOneScreen: PlanOneScreenSchema.optional(),
  /**
   * Playbook P2 (version 2 only, like `verificationReport`): which model reviewed the code now on the task, and, when it was the build's own, the note that says so. These are the lines the pull request's Reviews section has
   * (Trust fix A2's `reviewModelLines`), passed on word for word; absent before any review of the current code. Plain text that every reader escapes for its own markup.
   */
  reviewModelLines: z.array(z.string().min(1).max(300)).min(1).max(4).optional(),
  /**
   * SH34 (version 2 only, only while the install switch `cr` is on): the second review by another AI company, for the code now on the task. `lines` are plain text (an answer's findings, or "Second review did not run: <reason>");
   * `needsAcknowledgement` is true for an `on` review that did not run until the task owner acknowledges it, and `acknowledged` says they have. Absent when there is nothing to show (shadow that did not run is silent).
   */
  secondReview: z.object({ lines: z.array(z.string().min(1).max(320)).min(1).max(7), needsAcknowledgement: z.boolean(), acknowledged: z.boolean(), /** True for the task's owner while an acknowledgement is asked for: the page offers "I've seen it". */ canAcknowledge: z.boolean().optional() }).strict().optional(),
  /** L4-U5: the one evidence line when Rovara re-checked the project's setup for this task (fixed words; Code's `setupRecheck`). Absent when there was no drift. */
  setupRecheck: z.string().min(1).max(600).optional(),
  /**
   * The step that stopped the task's own setup (Code's `setupFailure`), so nobody needs special access to see why: its number (from 1), its command, how it ended and the scrubbed end of its output (redacted by Code, at most 20
   * lines and 2 KB). Present only when the project's setup did not finish. Read tolerantly: a value this release cannot read is absent.
   */
  setupFailure: z.object({
    stage: z.enum(["setup", "readiness"]), step: z.number().int().min(1).max(10_001), reason: z.enum(["exited", "timed_out", "killed", "could_not_run"]),
    exitCode: z.number().int().min(-1).max(255).optional(), command: z.string().min(1).max(120).optional(), outputTail: z.string().min(1).max(2_048).optional(),
  }).optional().catch(undefined),
  /**
   * Code API 1.34: why a task is Blocked ("Needs a person"), as the task read says it: one plain sentence, the next action in words and as ids (`step.retry`, `plan.change`, `task.close`; a newer Code may name more), the failed check's
   * name with the last lines of its output (secrets removed). A missing project secret never blocks a task (its check reads "Couldn't run"). Read tolerantly: a value this release cannot read is absent.
   */
  blocked: z.object({
    reason: z.string().min(1).max(400).optional(), next: z.string().min(1).max(300).optional(), actions: z.array(z.string().max(40)).max(8).optional(),
    failedCheck: z.object({ name: z.string().max(200).optional(), output: z.string().max(2_000).optional() }).optional().catch(undefined),
    /**
     * Code API 1.39 (a task held back by a review): the blocking findings (at most 5; a short `title`, the review it came from `code` or `security`, `risk: true` for a risk, and `file` and `line` when the reviewer said where),
     * how many more there are, and who can accept them as a sentence. `actions` then also names `findings.accept` and `task.send_back`. All optional and read tolerantly: a value this release cannot read is absent.
     */
    findings: z.array(z.object({
      title: z.string().max(200).optional(), role: z.string().max(20).optional(), risk: z.boolean().optional(), file: z.string().max(300).optional(), line: z.number().int().positive().optional(),
    }).passthrough()).max(5).optional().catch(undefined),
    moreFindings: z.number().int().min(1).max(100).optional().catch(undefined),
    acceptBy: z.string().max(300).optional().catch(undefined),
    /**
     * Code API 1.40 (one stop record for every kind of stop; all optional, read tolerantly, absent from an older Code): `kind` (`plan_format`, `checks_failed`, `paused_at_limit`, ... a string, so a kind a newer Code adds still reads),
     * `primary` (the id in `actions` to show as the main button), `detail` (the failed checks, each with the last lines of its output) and, for a task paused at its limit, `keepGoing` (who answers, and the card that carries the question: no dollar figure).
     */
    kind: z.string().max(40).optional().catch(undefined),
    primary: z.string().max(40).optional().catch(undefined),
    detail: z.array(z.object({ label: z.string().max(200).optional(), output: z.string().max(2_000).optional() }).passthrough()).max(8).optional().catch(undefined),
    keepGoing: z.object({ answerer: z.string().max(40).optional(), cardId: z.string().max(200).optional() }).passthrough().optional().catch(undefined),
  }).optional().catch(undefined),
  /** Plan 6, Task 12 (version 2 only, like `verificationReport`): the review round whose problems are being fixed, with the sentence the thread says. */
  reviewRound: z.object({ round: z.number().int().min(1).max(100), max: z.number().int().min(1).max(5), message: z.string().min(1).max(200) }).strict().optional(),
  /**
   * Plan 6, Task 14 (version 2 only, full reads only, and only for a client that sends `x-agentx-task-view: 2`): what GitHub says about each pull request of the task,
   * as merge tracking last read it. The merge claim is the broker's own and is never part of the view.
   */
  mergeTracking: z.array(MergeTrackingItemSchema.omit({ mergeClaim: true })).max(32).optional(),
  /**
   * Plan 6, Task 19 (version 2 only, full reads only, and only for a client that sends `x-agentx-task-view: 2`): whether the viewer pressing Merge now would be allowed to, from what merge
   * tracking last read. Advisory: the press re-reads GitHub.
   */
  merge: MergeViewSchema.optional(),
  /**
   * v1.2 track record (version 2 only, full reads only, like `mergeTracking`): how the pull requests this project rated low risk went in the last 30 days, for the task's own owner and only when this task's
   * pull request was published with risk low. Private: it is left out for every other viewer, and it is never on the shared card, in a Slack thread or on the pull request.
   */
  earlyRiskSignal: EarlyRiskSignalReadSchema.optional(),
});

/**
 * The task as a client that sends `x-agentx-task-view: 2` reads it: the same view, with the workflow read tolerantly (`WorkflowSnapshotReaderShape`), so a stage or
 * outcome a newer control plane added reads as "unknown" instead of failing the whole answer. The type says what the reader does: `stage` and `outcome` may be
 * "unknown", so a caller has to decide what to do with a stage it does not know.
 */
export type DeveloperTaskClientView = Omit<z.infer<typeof DeveloperTaskViewSchema>, "workflow"> & {
  workflow?: (WorkflowSnapshotReader & { planContent?: string | undefined; workBreakdownDigest?: string | undefined }) | undefined;
};
export const DeveloperTaskClientViewSchema = DeveloperTaskViewSchema.extend({
  workflow: z.looseObject({
    ...WorkflowSnapshotReaderShape,
    planContent: z.string().max(WORKFLOW_PLAN_MAX_BYTES).optional(),
    workBreakdownDigest: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  }).optional(),
}) as unknown as z.ZodType<DeveloperTaskClientView>;
/**
 * The task as the strict view, or undefined when the control plane named a stage, outcome or other value this build does not know (a newer server), which the
 * reader gave as "unknown". The reader differs from the strict view only by those markers and by keeping fields it does not know, so a task with no marker
 * is the strict view. Code that decides what to do from a stage reads the task through this, and tells the person when it is undefined. Only the places the
 * reader can write the marker count (`readsAsUnknown` walks the strict schema), so free text that is the word "unknown" does not.
 */
export function knownTaskView(view: DeveloperTaskClientView): z.infer<typeof DeveloperTaskViewSchema> | undefined {
  return readsAsUnknown(DeveloperTaskViewSchema.shape.workflow, view.workflow) ? undefined : (view as z.infer<typeof DeveloperTaskViewSchema>);
}

// The one rule for "this task is paused at its own limit", read by the server (status, Live tile, Retry, Home, the review and spend routes) and by the web pages (the stop card, the notice at the top, the review-findings panel), so the two cannot drift. It is Code's `pausedAtLimit` (keep-going.ts).
/**
 * The limits Code's `pausedAtLimit` (keep-going.ts) holds a BLOCKED workflow at: the keep-going stop, the planning stop and the task's own limit stops `task` and `project_task` (a task blocked by them before the one ceiling is
 * still answered by the same card). Read from the typed word, never from the stop's sentence.
 */
export const PAUSED_AT_LIMIT_STOPS: ReadonlySet<string> = new Set(["keep_going", "planning", "task", "project_task"]);

/** What the rule reads of a task (typed loosely: a field a newer Code adds is read only when it is the shape expected). */
export interface PausedAtLimitFacts {
  status?: string | undefined;
  closedAt?: unknown;
  workflow?: { state?: string | undefined; stop?: { limit?: string | undefined } | undefined } | undefined;
  blocked?: unknown;
}

/**
 * Whether a task is paused at its own limit: an open BLOCKED workflow whose typed `workflow.stop.limit` is one of PAUSED_AT_LIMIT_STOPS, or whose stop record (`blocked.kind`, Code API 1.40) says `paused_at_limit`.
 * Not failed, not stopped for good: the workflow waits for the task's owner or a co-owner to choose Keep going, or to close it.
 */
export const isPausedAtLimit = (task: PausedAtLimitFacts): boolean => {
  if (task.workflow?.state !== "BLOCKED" || task.status === "CLOSED" || task.status === "CANCELLED" || task.closedAt !== undefined) return false;
  const limit = task.workflow.stop?.limit, blocked = task.blocked as { kind?: unknown } | null | undefined;
  return (typeof limit === "string" && PAUSED_AT_LIMIT_STOPS.has(limit)) || (typeof blocked === "object" && blocked !== null && blocked.kind === "paused_at_limit");
};
