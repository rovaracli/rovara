import { z } from "zod";
import { type OrgId } from "./browser-ids.js";
export declare const WORK_EVENT_VERSION = 1;
/** Events are kept this many whole months after the month they happened in (owner: 13 months). */
export declare const WORK_EVENT_RETENTION_MONTHS = 13;
export declare const WORK_EVENT_KINDS: readonly ["task_started", "plan_approved", "step_started", "step_ended", "decision_asked", "decision_answered", "pr_opened", "pr_merged", "pr_closed", "review_requested", "review_approved", "task_failed", "task_closed", "waiting_changed", "cost_settled"];
export declare const WorkEventKindSchema: z.ZodEnum<{
    task_failed: "task_failed";
    step_started: "step_started";
    step_ended: "step_ended";
    task_started: "task_started";
    plan_approved: "plan_approved";
    decision_asked: "decision_asked";
    decision_answered: "decision_answered";
    pr_opened: "pr_opened";
    pr_merged: "pr_merged";
    pr_closed: "pr_closed";
    review_requested: "review_requested";
    review_approved: "review_approved";
    task_closed: "task_closed";
    waiting_changed: "waiting_changed";
    cost_settled: "cost_settled";
}>;
export type WorkEventKind = z.infer<typeof WorkEventKindSchema>;
/** A short lower-case word for a fact the core names (a step, a decision kind, a reason, a place): `plan`, `code_review`, `budget_paused`. Never text a person or a model wrote. */
export declare const WorkEventCodeSchema: z.ZodString;
/** A person's Rovara id: opaque, from a closed alphabet that holds no space, `@` or other mark of a name or an email. */
export declare const WorkEventPersonIdSchema: z.ZodString;
/** An id of a thing the core minted (a decision card, a request): opaque, same alphabet as a person id. */
export declare const WorkEventRefSchema: z.ZodString;
/** `wev_` and 32 hex characters: derived from the source change (`workEventId` in `work-event-node.ts`), so the same change is the same id. */
export declare const WorkEventIdSchema: z.ZodString;
/** A UTC instant in the exact form `Date.prototype.toISOString` writes, so that text order is time order and the month of an event is its first seven characters. */
export declare const WorkEventInstantSchema: z.ZodString;
/** Who did it: a person (by id), an agent, or Rovara itself. Never a name. */
export declare const WorkEventActorSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"person">;
    personId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"agent">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"system">;
}, z.core.$strict>], "kind">;
export type WorkEventActor = z.infer<typeof WorkEventActorSchema>;
/** Who the work waits for now. `none` is "nobody": the work is moving or finished. */
export declare const WORK_EVENT_WAITING_ON: readonly ["person", "agent", "system", "none"];
export declare const WORK_EVENT_RISKS: readonly ["low", "medium", "high"];
export declare const WORK_EVENT_DECISION_OUTCOMES: readonly ["approved", "rejected", "changes_requested", "answered", "expired"];
export declare const WORK_EVENT_STEP_OUTCOMES: readonly ["done", "failed", "stopped"];
/**
 * Why a step stopped before it finished: a closed list, chosen from the deployment's known stop reasons (never their words). A reader counts a failure rate from the FAILURE causes only; the rest are a person
 * or Rovara stopping the work on purpose, a pause for budget or setup, or a pull request closed by someone.
 */
export declare const WORK_EVENT_FAILURE_CAUSES: readonly ["checks_failed", "run_failed", "no_code_change", "plan_failed", "review_failed", "pr_update_failed", "ci_fix_gave_up", "branch_sync_failed", "other"];
export declare const WORK_EVENT_STOP_CAUSES: readonly ["cancelled", "budget_exhausted", "budget_paused", "not_started", "waiting_setup", "pr_closed", "needs_owner"];
export declare const WORK_EVENT_BLOCK_CAUSES: readonly ["checks_failed", "run_failed", "no_code_change", "plan_failed", "review_failed", "pr_update_failed", "ci_fix_gave_up", "branch_sync_failed", "other", "cancelled", "budget_exhausted", "budget_paused", "not_started", "waiting_setup", "pr_closed", "needs_owner"];
export declare const WorkEventFailureCauseSchema: z.ZodEnum<{
    other: "other";
    checks_failed: "checks_failed";
    run_failed: "run_failed";
    no_code_change: "no_code_change";
    plan_failed: "plan_failed";
    review_failed: "review_failed";
    pr_update_failed: "pr_update_failed";
    ci_fix_gave_up: "ci_fix_gave_up";
    branch_sync_failed: "branch_sync_failed";
}>;
export declare const WorkEventBlockCauseSchema: z.ZodEnum<{
    other: "other";
    cancelled: "cancelled";
    checks_failed: "checks_failed";
    not_started: "not_started";
    budget_exhausted: "budget_exhausted";
    pr_closed: "pr_closed";
    run_failed: "run_failed";
    no_code_change: "no_code_change";
    plan_failed: "plan_failed";
    review_failed: "review_failed";
    pr_update_failed: "pr_update_failed";
    ci_fix_gave_up: "ci_fix_gave_up";
    branch_sync_failed: "branch_sync_failed";
    budget_paused: "budget_paused";
    waiting_setup: "waiting_setup";
    needs_owner: "needs_owner";
}>;
export type WorkEventBlockCause = z.infer<typeof WorkEventBlockCauseSchema>;
/** Whether a cause is a failure (counted in a failure rate) rather than a stop. */
export declare const workEventCauseIsFailure: (cause: WorkEventBlockCause) => boolean;
/** How a task ended, in closed words. `closed_unmerged`: closed without its pull request merged; `plan_rejected`: the owner rejected the plan. */
export declare const WORK_EVENT_TASK_OUTCOMES: readonly ["merged", "closed_unmerged", "answered", "plan_rejected", "passed", "skipped", "changes_requested"];
export declare const WorkEventSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"task_started">;
    path: z.ZodOptional<z.ZodEnum<{
        QUICK: "QUICK";
        FULL: "FULL";
    }>>;
    origin: z.ZodOptional<z.ZodString>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"plan_approved">;
    risk: z.ZodOptional<z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"step_started">;
    step: z.ZodString;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"step_ended">;
    step: z.ZodString;
    outcome: z.ZodEnum<{
        failed: "failed";
        done: "done";
        stopped: "stopped";
    }>;
    cause: z.ZodOptional<z.ZodEnum<{
        other: "other";
        cancelled: "cancelled";
        checks_failed: "checks_failed";
        not_started: "not_started";
        budget_exhausted: "budget_exhausted";
        pr_closed: "pr_closed";
        run_failed: "run_failed";
        no_code_change: "no_code_change";
        plan_failed: "plan_failed";
        review_failed: "review_failed";
        pr_update_failed: "pr_update_failed";
        ci_fix_gave_up: "ci_fix_gave_up";
        branch_sync_failed: "branch_sync_failed";
        budget_paused: "budget_paused";
        waiting_setup: "waiting_setup";
        needs_owner: "needs_owner";
    }>>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"decision_asked">;
    decisionId: z.ZodString;
    decision: z.ZodString;
    risk: z.ZodOptional<z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"decision_answered">;
    decisionId: z.ZodString;
    decision: z.ZodString;
    outcome: z.ZodEnum<{
        expired: "expired";
        approved: "approved";
        rejected: "rejected";
        changes_requested: "changes_requested";
        answered: "answered";
    }>;
    place: z.ZodOptional<z.ZodString>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"pr_opened">;
    repository: z.ZodString;
    number: z.ZodNumber;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"pr_merged">;
    repository: z.ZodString;
    number: z.ZodNumber;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"pr_closed">;
    repository: z.ZodString;
    number: z.ZodNumber;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"review_requested">;
    repository: z.ZodString;
    number: z.ZodNumber;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"review_approved">;
    repository: z.ZodString;
    number: z.ZodNumber;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"task_failed">;
    cause: z.ZodEnum<{
        other: "other";
        checks_failed: "checks_failed";
        run_failed: "run_failed";
        no_code_change: "no_code_change";
        plan_failed: "plan_failed";
        review_failed: "review_failed";
        pr_update_failed: "pr_update_failed";
        ci_fix_gave_up: "ci_fix_gave_up";
        branch_sync_failed: "branch_sync_failed";
    }>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"task_closed">;
    outcome: z.ZodEnum<{
        skipped: "skipped";
        passed: "passed";
        merged: "merged";
        changes_requested: "changes_requested";
        answered: "answered";
        closed_unmerged: "closed_unmerged";
        plan_rejected: "plan_rejected";
    }>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"waiting_changed">;
    waitingOn: z.ZodEnum<{
        none: "none";
        system: "system";
        agent: "agent";
        person: "person";
    }>;
    personIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    reason: z.ZodOptional<z.ZodString>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"cost_settled">;
    micros: z.ZodNumber;
    currency: z.ZodString;
    source: z.ZodString;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    at: z.ZodString;
    orgId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>], "kind">;
export type WorkEvent = z.infer<typeof WorkEventSchema>;
export type WorkEventInput = z.input<typeof WorkEventSchema>;
/** How many partitions a company's events of one month are spread over, by task, so that no one partition key takes all the writes. */
export declare const WORK_EVENT_SHARDS = 8;
/** The shard of a task's events: from the task id's first hex digits, so every event of a task is in one shard and no hash library is needed. */
export declare function workEventShard(taskId: string): number;
/**
 * One partition of a company's events of one month (`ORG#<org>#WORK_EVENTS#<yyyy-mm>#<shard>`): the company's own key scope, so one company's events never share a partition with another's. A month is read with one
 * query per shard (`workEventPartitions`).
 */
export declare function workEventPartition(orgId: OrgId, month: string, shard: number): string;
/** Every partition of a company's events of one month. */
export declare function workEventPartitions(orgId: OrgId, month: string): string[];
/** The key of one event: its task's shard of its month, and `<at>#<id>` (time order, then id). */
export declare function workEventKey(event: Pick<WorkEvent, "orgId" | "at" | "id" | "taskId">): {
    pk: string;
    sk: string;
};
/** The months from `from` to `to` (both instants, inclusive) as `yyyy-mm`, oldest first: the partitions a read of that range must ask. */
export declare function workEventMonths(from: string, to: string): string[];
/**
 * When an event expires, in epoch SECONDS (a store's expiry attribute): the start of the month `WORK_EVENT_RETENTION_MONTHS + 1` after the event's own month, so an event is kept for at least the whole of
 * the 13 months after the month it happened in (an event of November 2026 is kept until 1 January 2028), and a month's events leave together.
 */
export declare function workEventExpiresAt(at: string): number;
