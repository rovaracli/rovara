// ONE-PLAN 1210 (PLAN.md sections 5.2 and 5.3, Appendix A.1): the task view. Code computes it once per task and reader (`projectTaskView`, in the broker); web, Slack, Linear, the pull
// request and the lists render it. No surface works out its own status, "needs you" or action (P1). It is a display contract, read TOLERANTLY (P4): unknown fields are ignored, a
// malformed optional member is left out, over-long text is shortened, and the action never dies with its decoration (P2). Pure zod, browser-safe.
import { z } from "zod";
import { openEnum } from "./forward-reader.js";
import { EMPTY_PROOF, ProofSummarySchema, SummaryLineSchema, PROOF_SHOWN_STATES } from "./proof-record.js";
import { InputFieldSchema } from "./task-actions.js";
import { PlanCardApprovalFieldSchema, PlanCardViewSchema } from "./plan-one-screen.js";
import { PersonRefSchema, TaskViewActionIdSchema, TaskViewActionSchema } from "./task-view-action.js";
import { maybe, listOf, shortText } from "./tolerant-read.js";
import { ConnectorIdSchema } from "./source-connector.js";
import { TaskWaitSchema, TypedStopSchema } from "./typed-stop.js";
import { MergeAskSchema } from "./merge-ask.js";
import { OVERRIDE_KINDS } from "./override.js";
export const TASK_VIEW_STAGES = ["plan", "build", "proof", "pull_request", "done"];
/** The six status words. Stopped is an unplanned failure; a planned gate is Needs you (this reader can act) or Waiting on someone (they cannot). */
export const TASK_VIEW_STATUSES = ["queued", "working", "needs_you", "waiting", "done", "stopped"];
export const TASK_VIEW_OUTCOMES = ["merged", "answered", "closed"];
/** The kinds a task says it came from. A connector of the source registry (`core/sources/registry.ts`) adds its own id here when it ships (Jira did); a reader that does not know a kind reads it tolerantly (`openEnum`). */
export const TASK_SOURCE_KINDS = ["web", "slack", "linear", "jira", "github", "api"];
export const TASK_MOVE_WHO = ["you", "person", "role", "rovara", "nobody"];
export const TASK_PR_STATES = ["draft", "open", "merged", "closed"];
export const PULL_REQUEST_OPEN_KINDS = ["draft", "open"];
export const TASK_PR_CHECKS = ["pass", "fail", "pending", "none"];
// 200 (12-13 beta: the task page's own title was cut with "…" at 80 while the page is wide enough to show the whole line; a surface that needs fewer characters cuts for itself).
export const TASK_VIEW_TITLE_MAX = 200;
export const TASK_VIEW_HEADLINE_MAX = 140;
/** At most this many secondary actions (e.g. Request changes, Design first, Reject, and the Close every open task carries). Four (JOURNEY-CODE), so Close joins a plan card that offers Design first and Reject without taking either's place. */
export const TASK_VIEW_SECONDARY_MAX = 4;
/** The most characters of the answer the view carries (the workflow's own limit, `INTENT_ANSWER_TEXT_MAX`) and the most sources. */
export const TASK_VIEW_ANSWER_TEXT_MAX = 4000;
export const TASK_VIEW_ANSWER_SOURCES_MAX = 10;
/** The findings that must be fixed from the reviews of a grown change: how many the reviews counted, and the words of each that were kept (a version reviewed before the words were kept has a count and no items). */
export const GROWTH_FINDINGS_ITEMS_MAX = 10;
export const GROWTH_FINDING_TEXT_MAX = 300;
/** The most not-proven requirements the merge move carries; the rest are counted in the summary's counts. */
export const MERGE_UNPROVEN_LISTED_MAX = 20;
const AnswerSchema = z.looseObject({
    text: shortText(TASK_VIEW_ANSWER_TEXT_MAX),
    sources: listOf(z.looseObject({ repository: shortText(200), path: shortText(500), line: maybe(z.number().int().positive().max(10_000_000)) }), TASK_VIEW_ANSWER_SOURCES_MAX),
});
const usd = z.number().finite().nonnegative();
const PullRequestSchema = z.looseObject({
    repo: z.string().min(1).max(256), url: z.string().max(2048), number: z.number().int().positive(), state: z.enum(TASK_PR_STATES), checks: z.enum(TASK_PR_CHECKS).catch("none"),
});
const CostSchema = z.looseObject({
    spentUsd: usd, limitUsd: usd, estimate: maybe(z.looseObject({ lowUsd: usd, highUsd: usd })),
    bySource: listOf(z.looseObject({ source: shortText(64), usd }), 12),
});
const ApprovalSchema = z.looseObject({ by: PersonRefSchema, at: maybe(z.string().max(64)) });
const QueueSchema = z.looseObject({ place: z.number().int().positive(), words: maybe(shortText(300)) });
export const TaskViewNeedsSchema = z.looseObject({
    reason: shortText(200), actionId: maybe(TaskViewActionIdSchema), actionLabel: maybe(shortText(60)), href: maybe(z.string().max(2048)),
    options: listOf(z.looseObject({ id: z.string().min(1).max(128), label: shortText(80) }), 4).transform((choices) => (choices.length === 0 ? undefined : choices)), questionId: maybe(z.string().min(1).max(128)),
});
const MergeUnprovenSchema = z.looseObject({ id: z.string().min(1).max(128), text: shortText(500), state: z.enum(PROOF_SHOWN_STATES), reason: maybe(shortText(300)), reviewerWords: maybe(shortText(200)), checking: maybe(z.literal(true)) });
export const TaskViewMergeApprovalSchema = z.looseObject({
    couldNotCheck: z.number().int().nonnegative(), notProvenCount: maybe(z.number().int().nonnegative()), failed: z.number().int().nonnegative(), fields: listOf(PlanCardApprovalFieldSchema, 5), form: listOf(InputFieldSchema, 5).transform((rows) => (rows.length === 0 ? undefined : rows)), askToFix: maybe(TaskViewActionSchema),
    summary: maybe(SummaryLineSchema), notProven: listOf(MergeUnprovenSchema, MERGE_UNPROVEN_LISTED_MAX).transform((rows) => (rows.length === 0 ? undefined : rows)),
    acceptedFindings: maybe(z.looseObject({ count: z.number().int().min(1).max(1000), security: z.number().int().min(0).max(1000), by: listOf(shortText(80), 3) })),
});
/**
 * The tolerant reader of a task view. Required and validated: the id, version, project, source, the request, title, stage, the status word, headline, whose move and the time.
 * Everything else (the action, the stop, the wait, cost, pull requests, secondary actions) is left out or dropped item by item when malformed; a proof that does not read is
 * `EMPTY_PROOF` (nothing proven, never a false "proven").
 */
export const TaskAdminWaitSchema = z.looseObject({
    words: shortText(200), admins: listOf(shortText(80), 5), moreAdmins: maybe(z.number().int().min(0).max(100_000)), adminsLine: maybe(shortText(300)), taskLink: maybe(z.string().max(2048)), lastRemindedAt: maybe(z.string().min(1).max(64)),
});
const OverrideSchema = z.looseObject({ kind: z.enum(OVERRIDE_KINDS), by: shortText(80), at: z.string().min(1).max(64), reason: shortText(600) });
const GrowthFindingsSchema = z.looseObject({
    level: shortText(16), mustFix: z.number().int().min(0).max(10_000),
    items: listOf(z.looseObject({ review: z.enum(["code", "security"]), text: shortText(GROWTH_FINDING_TEXT_MAX) }), GROWTH_FINDINGS_ITEMS_MAX),
});
const StepSchema = z.looseObject({ job: shortText(32), label: shortText(40), model: shortText(80) });
export const TaskViewSchema = z.looseObject({
    id: z.string().min(1).max(256),
    version: z.number().int().nonnegative(),
    project: z.looseObject({ id: z.string().min(1).max(256), name: shortText(120) }),
    source: z.looseObject({ kind: openEnum(TASK_SOURCE_KINDS), connector: maybe(ConnectorIdSchema), label: maybe(shortText(40)), requestedBy: PersonRefSchema }),
    asked: z.string().max(100_000),
    title: shortText(TASK_VIEW_TITLE_MAX),
    stage: z.enum(TASK_VIEW_STAGES),
    status: z.enum(TASK_VIEW_STATUSES),
    outcome: maybe(z.enum(TASK_VIEW_OUTCOMES)),
    reached: maybe(z.enum(TASK_VIEW_STAGES)),
    answer: maybe(AnswerSchema),
    headline: shortText(TASK_VIEW_HEADLINE_MAX),
    move: z.looseObject({ who: z.enum(TASK_MOVE_WHO), person: maybe(PersonRefSchema), role: maybe(shortText(80)) }),
    action: maybe(TaskViewActionSchema),
    secondary: listOf(TaskViewActionSchema, TASK_VIEW_SECONDARY_MAX),
    stop: maybe(TypedStopSchema),
    mergeAsk: maybe(MergeAskSchema),
    wait: maybe(TaskWaitSchema),
    proof: ProofSummarySchema.catch(EMPTY_PROOF),
    cost: maybe(CostSchema),
    prs: listOf(PullRequestSchema, 20),
    proofHere: shortText(200).catch(""),
    updatedAt: z.string().min(1).max(64),
    canMessage: maybe(z.boolean()),
    firstStepStarted: maybe(z.boolean()),
    card: maybe(PlanCardViewSchema),
    cardUnavailable: maybe(shortText(300)),
    approvedBy: maybe(ApprovalSchema),
    deciders: maybe(shortText(300)),
    queue: maybe(QueueSchema),
    starting: maybe(z.boolean()),
    pullRequestOpen: maybe(z.enum(PULL_REQUEST_OPEN_KINDS)),
    mergeApproval: maybe(TaskViewMergeApprovalSchema),
    needs: maybe(TaskViewNeedsSchema),
    adminWait: maybe(TaskAdminWaitSchema),
    overrides: maybe(listOf(OverrideSchema, 20)),
    steps: maybe(listOf(StepSchema, 8)),
    canAsk: maybe(z.boolean()),
    growthFindings: maybe(GrowthFindingsSchema),
});
/** Reads a task view; `undefined` when its required core does not read. */
export function parseTaskView(input) {
    const parsed = TaskViewSchema.safeParse(input);
    return parsed.success ? parsed.data : undefined;
}
/**
 * The status word, by the precedence of section 5.3 (first match wins): Done if the task ended; Stopped if an unplanned failure is open; Needs you if this reader can act on an open
 * gate; Waiting on someone if an open gate belongs to someone else; Queued if not started; otherwise Working.
 */
export function taskStatusFor(facts) {
    if (facts.ended)
        return "done";
    if (facts.openStop)
        return "stopped";
    if (facts.openGate !== undefined)
        return facts.openGate.readerCanAct ? "needs_you" : "waiting";
    return facts.started ? "working" : "queued";
}
