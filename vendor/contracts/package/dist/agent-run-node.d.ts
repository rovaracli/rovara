import { z } from "zod";
import type { RunContextItemSchema, AgentStepGroundingSchema } from "./agent-run.js";
import { RunInputSchema, AgentStepToolsSchema } from "./agent-run.js";
export type RunContextItem = z.infer<typeof RunContextItemSchema>;
export type RunInput = z.infer<typeof RunInputSchema>;
/** Where a run was started from. */
export declare const WORK_ORIGINS: readonly ["app", "cli", "mcp", "slack", "linear", "jira", "github_issue", "tracker", "offer", "test_run", "event", "schedule", "chain", "nightly", "automatic"];
export declare const WorkOriginSchema: z.ZodEnum<{
    slack: "slack";
    jira: "jira";
    linear: "linear";
    mcp: "mcp";
    event: "event";
    schedule: "schedule";
    chain: "chain";
    cli: "cli";
    github_issue: "github_issue";
    tracker: "tracker";
    offer: "offer";
    app: "app";
    nightly: "nightly";
    test_run: "test_run";
    automatic: "automatic";
}>;
export type WorkOrigin = z.infer<typeof WorkOriginSchema>;
/** Whose budget a run is charged to (`resolvePayer`, Plan 3 Task 29, names it from the origin). */
export declare const PayerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"member">;
    developerId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"project">;
    project: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"agent">;
    agentId: z.ZodUnion<readonly [z.ZodEnum<{
        "rovara-code": "rovara-code";
        "ticket-triage": "ticket-triage";
        "root-cause-analyst": "root-cause-analyst";
        "code-reviewer": "code-reviewer";
        "deploy-reviewer": "deploy-reviewer";
        "service-reviewer": "service-reviewer";
    }>, z.ZodString]>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"chain">;
    chainId: z.ZodString;
}, z.core.$strict>], "kind">;
export type Payer = z.infer<typeof PayerSchema>;
/** Where a run's cost is counted: the project it works on (a Slack thread's is the project its channel is bound to). */
export declare const PlaceSchema: z.ZodObject<{
    project: z.ZodString;
}, z.core.$strict>;
export type Place = z.infer<typeof PlaceSchema>;
export declare const RESULT_CONTRACT_MIN_BRANCHES = 2;
export declare const RESULT_CONTRACT_MAX_BRANCHES = 8;
export declare const RESULT_BRANCH_DESCRIPTION_MAX = 200;
/** The branches an agent-step run can choose between with `choose_branch`; each id names the step Plan 4 continues with. */
export declare const ResultContractSchema: z.ZodObject<{
    branches: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        description: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ResultContract = z.infer<typeof ResultContractSchema>;
/** Appended when a request is cut to fit. */
export declare const SHORTENED_MARKER = "\u2026 (shortened)";
/**
 * The only rendering of a run input for a model: the request, then any context as information only. An item's header
 * is `[<kind>] <title ?? ref> (<ref>)`, and a `report` item's is `Report from another agent: <title ?? ref>`.
 */
export declare function renderRunInput(input: RunInput): string;
/**
 * The request text of a coding run: `input.text` unchanged when there is no context, else the whole render, cut to
 * `limit` UTF-8 bytes (marker included, never inside a character) and ending in "… (shortened)" when it does not fit.
 */
export declare function codingRequestText(input: RunInput, limit: number): string;
/**
 * The text itself when it fits `limit` UTF-8 bytes, else cut so that, with "… (shortened)" after it, it fits (never inside a character).
 * Throws `RangeError` when `limit` is under the marker's own length.
 */
export declare function shortenToBytes(text: string, limit: number): string;
/** An agent step's report is at most this many bytes (the worker cuts it too); a longer one ends "… (shortened)". */
export type AgentStepTools = z.infer<typeof AgentStepToolsSchema>;
export type AgentStepGrounding = z.infer<typeof AgentStepGroundingSchema>;
/** A pull request of a project repository a run was asked to look at: the head commit the run's workspace checks out, read-only. */
export declare const RunCheckoutSchema: z.ZodObject<{
    repository: z.ZodString;
    pullRequest: z.ZodNumber;
    headSha: z.ZodString;
}, z.core.$strict>;
export type RunCheckout = z.infer<typeof RunCheckoutSchema>;
/**
 * An agent-step run's state at `{ pk: DEVTASK#<taskId>, sk: "AGENT_RUN" }` (Plan 3, Task 22 owns the engine that moves it). Starting a run writes
 * it with every step pending, `cursor` 0 (the index of the step the engine dispatches next) and no reports.
 */
export declare const SpendingAdmissionReferenceSchema: z.ZodObject<{
    requestId: z.ZodString;
    actorId: z.ZodString;
    intentHash: z.ZodString;
}, z.core.$strict>;
export type SpendingAdmissionReference = z.infer<typeof SpendingAdmissionReferenceSchema>;
export declare const AgentRunStateSchema: z.ZodObject<{
    orgId: z.ZodString;
    revision: z.ZodNumber;
    state: z.ZodEnum<{
        FAILED: "FAILED";
        COMPLETE: "COMPLETE";
        RUNNING: "RUNNING";
        CANCELLED: "CANCELLED";
        WAITING_FOR_APPROVAL: "WAITING_FOR_APPROVAL";
        PAUSED_BUDGET: "PAUSED_BUDGET";
    }>;
    spendingAdmission: z.ZodOptional<z.ZodObject<{
        requestId: z.ZodString;
        actorId: z.ZodString;
        intentHash: z.ZodString;
    }, z.core.$strict>>;
    cursor: z.ZodNumber;
    input: z.ZodObject<{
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
    }, z.core.$strict>;
    steps: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        status: z.ZodEnum<{
            failed: "failed";
            pending: "pending";
            waiting: "waiting";
            done: "done";
            running: "running";
        }>;
        operationIds: z.ZodArray<z.ZodString>;
        reportKey: z.ZodOptional<z.ZodString>;
        approvalIds: z.ZodArray<z.ZodString>;
        told: z.ZodOptional<z.ZodArray<z.ZodString>>;
        pendingBranch: z.ZodOptional<z.ZodString>;
        continuations: z.ZodOptional<z.ZodNumber>;
        notesFrom: z.ZodOptional<z.ZodString>;
        tools: z.ZodOptional<z.ZodObject<{
            failures: z.ZodArray<z.ZodObject<{
                tool: z.ZodString;
                message: z.ZodString;
            }, z.core.$strict>>;
            calls: z.ZodNumber;
            failed: z.ZodNumber;
        }, z.core.$strict>>;
        unverified: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    reports: z.ZodArray<z.ZodObject<{
        stepId: z.ZodString;
        name: z.ZodString;
        text: z.ZodString;
    }, z.core.$strict>>;
    finalReport: z.ZodOptional<z.ZodString>;
    resultContract: z.ZodOptional<z.ZodObject<{
        branches: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            description: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    branch: z.ZodOptional<z.ZodString>;
    checkout: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        pullRequest: z.ZodNumber;
        headSha: z.ZodString;
    }, z.core.$strict>>>;
    cancelRequestedAt: z.ZodOptional<z.ZodString>;
    endReason: z.ZodOptional<z.ZodString>;
    endedAt: z.ZodOptional<z.ZodString>;
    pause: z.ZodOptional<z.ZodObject<{
        scope: z.ZodUnknown;
        at: z.ZodString;
        notifiedAt: z.ZodOptional<z.ZodString>;
        operationId: z.ZodOptional<z.ZodString>;
        unconfirmed: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AgentRunState = z.infer<typeof AgentRunStateSchema>;
export { RUN_INPUT_TEXT_MAX_BYTES, RUN_INPUT_CONTEXT_MAX, RUN_INPUT_REF_MAX, RUN_INPUT_TITLE_MAX, RUN_INPUT_BODY_MAX_BYTES, RUN_CONTEXT_KINDS, RunContextItemSchema, RunInputSchema, AGENT_RUN_STATES, AGENT_RUN_STEP_STATUSES } from "./agent-run.js";
export { AGENT_REPORT_MAX_BYTES, UNVERIFIED_END_PREFIX, AgentStepToolsSchema, AgentStepGroundingSchema } from "./agent-run.js";
