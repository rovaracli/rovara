import { z } from "zod";
import { ChainRunIdSchema, type ChainRunId } from "./browser-ids.js";
export declare const ChainIdSchema: z.ZodString;
export { ChainRunIdSchema, type ChainRunId };
/** A trigger's id. Triggers themselves are Plan 4 Task 18; a run records the trigger that started it. */
export declare const TriggerIdSchema: z.ZodString;
/** Plan 3's step id (`ResultContract` branch ids use it too): a lower-case letter, then at most 23 of `a-z0-9_`. `"$end"` is not one. */
export declare const ChainStepIdSchema: z.ZodString;
export declare const BranchIdSchema: z.ZodString;
export type ChainId = z.infer<typeof ChainIdSchema>;
export type TriggerId = z.infer<typeof TriggerIdSchema>;
export type ChainStepId = z.infer<typeof ChainStepIdSchema>;
export type BranchId = z.infer<typeof BranchIdSchema>;
export declare const CHAIN_MAX_STEPS = 20;
export declare const CHAIN_MAX_BRANCHES = 6;
export declare const CHAIN_MAX_TRAVERSALS = 5;
export declare const CHAIN_MAX_STEP_RUNS = 30;
export declare const STEP_INSTRUCTIONS_MAX_BYTES = 4096;
export declare const CHAIN_START_INPUT_MAX = 8000;
/** A hand-off is Plan 3's `RunInput.context`: at most 10 items of at most 16,384 bytes each. */
export declare const HANDOFF_MAX_ITEMS = 10;
export declare const HANDOFF_ITEM_MAX_BYTES = 16384;
export declare const HANDOFF_MAX_BYTES = 65536;
/** A step's report is Plan 3's report size. */
export declare const REPORT_MAX_BYTES = 32768;
export declare const STEP_LINKS_MAX = 20;
export declare const GATE_DEFAULT_TIMEOUT_HOURS = 72;
export declare const GATE_MAX_TIMEOUT_HOURS = 336;
export declare const STEP_RETRIES_MAX = 2;
export declare const STEP_DEFAULT_TIMEOUT_MINUTES = 120;
export declare const STEP_MIN_TIMEOUT_MINUTES = 5;
export declare const STEP_MAX_TIMEOUT_MINUTES = 1440;
export declare const CHAIN_RUN_MAX_HOURS = 168;
export declare const CHAIN_MAX_CONCURRENT_RUNS = 5;
export declare const DEFAULT_PERSON_CHAIN_RUN_LIMIT_USD = 20;
export declare const MIN_CHAIN_RUN_LIMIT_USD = 0.5;
/** Plan 3's `RunInput` context title limit. */
export declare const CONTEXT_TITLE_MAX = 200;
export declare const BRANCH_DESCRIPTION_MAX = 200;
export declare const STEP_LINK_LABEL_MAX = 80;
export declare const STEP_LINK_URL_MAX = 2048;
export declare const GATE_MAX_APPROVER_RULES = 3;
export declare const GATE_MAX_MEMBER_APPROVERS = 10;
export declare const RUN_START_TITLE_MAX = 300;
export declare const RUN_EVENT_KEY_MAX = 200;
/** The default of an agent step with no `handoff`: only the step before it. */
export declare const DEFAULT_HANDOFF = "previous";
/** Where a step sends the run next: a step of the design, or `"$end"`. */
export declare const StepTargetSchema: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
export type StepTarget = z.infer<typeof StepTargetSchema>;
export declare const EdgeSchema: z.ZodObject<{
    to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
    maxTraversals: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type Edge = z.infer<typeof EdgeSchema>;
export declare const NextSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
    maxTraversals: z.ZodOptional<z.ZodNumber>;
    kind: z.ZodLiteral<"go">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"branch">;
    choices: z.ZodArray<z.ZodObject<{
        to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
        maxTraversals: z.ZodOptional<z.ZodNumber>;
        id: z.ZodString;
        description: z.ZodString;
    }, z.core.$strict>>;
    default: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"end">;
}, z.core.$strict>], "kind">;
export type Next = z.infer<typeof NextSchema>;
/** Who may decide a gate. Who they are is read when someone decides, not when the chain is saved. */
export declare const ApproverRuleSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"starter">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"project_maintainers">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"chain_owner">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"members">;
    developerIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>], "kind">;
export type ApproverRule = z.infer<typeof ApproverRuleSchema>;
export declare const HANDOFF_MODES: readonly ["previous", "all"];
export declare const HandoffModeSchema: z.ZodEnum<{
    all: "all";
    previous: "previous";
}>;
export type HandoffMode = z.infer<typeof HandoffModeSchema>;
export declare const AgentStepSchema: z.ZodObject<{
    kind: z.ZodLiteral<"agent">;
    id: z.ZodString;
    name: z.ZodString;
    agent: z.ZodObject<{
        agentId: z.ZodUnion<readonly [z.ZodEnum<{
            "rovara-code": "rovara-code";
            "ticket-triage": "ticket-triage";
            "root-cause-analyst": "root-cause-analyst";
            "code-reviewer": "code-reviewer";
            "deploy-reviewer": "deploy-reviewer";
            "service-reviewer": "service-reviewer";
        }>, z.ZodString]>;
        version: z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"current">]>;
    }, z.core.$strict>;
    instructions: z.ZodOptional<z.ZodString>;
    handoff: z.ZodOptional<z.ZodEnum<{
        all: "all";
        previous: "previous";
    }>>;
    timeoutMinutes: z.ZodOptional<z.ZodNumber>;
    retries: z.ZodOptional<z.ZodNumber>;
    next: z.ZodDiscriminatedUnion<[z.ZodObject<{
        to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
        maxTraversals: z.ZodOptional<z.ZodNumber>;
        kind: z.ZodLiteral<"go">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"branch">;
        choices: z.ZodArray<z.ZodObject<{
            to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
            maxTraversals: z.ZodOptional<z.ZodNumber>;
            id: z.ZodString;
            description: z.ZodString;
        }, z.core.$strict>>;
        default: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"end">;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>;
export type AgentStep = z.infer<typeof AgentStepSchema>;
export declare const GateStepSchema: z.ZodObject<{
    kind: z.ZodLiteral<"gate">;
    id: z.ZodString;
    name: z.ZodString;
    prompt: z.ZodString;
    approvers: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"starter">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project_maintainers">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"chain_owner">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"members">;
        developerIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>], "kind">>;
    timeoutHours: z.ZodOptional<z.ZodNumber>;
    onApprove: z.ZodObject<{
        to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
        maxTraversals: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    onReject: z.ZodDefault<z.ZodObject<{
        to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
        maxTraversals: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type GateStep = z.infer<typeof GateStepSchema>;
export type ChainStep = AgentStep | GateStep;
/**
 * A chain as a person writes it: agent versions are numbers or `"current"`. Checks the shape and the limits of each field and that step ids are
 * unique; whether the edges lead to steps, loops are bounded and the agents can run is `validateChain` (Task 2).
 */
export declare const ChainDefinitionSchema: z.ZodObject<{
    start: z.ZodString;
    steps: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
        id: z.ZodString;
        name: z.ZodString;
        agent: z.ZodObject<{
            agentId: z.ZodUnion<readonly [z.ZodEnum<{
                "rovara-code": "rovara-code";
                "ticket-triage": "ticket-triage";
                "root-cause-analyst": "root-cause-analyst";
                "code-reviewer": "code-reviewer";
                "deploy-reviewer": "deploy-reviewer";
                "service-reviewer": "service-reviewer";
            }>, z.ZodString]>;
            version: z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"current">]>;
        }, z.core.$strict>;
        instructions: z.ZodOptional<z.ZodString>;
        handoff: z.ZodOptional<z.ZodEnum<{
            all: "all";
            previous: "previous";
        }>>;
        timeoutMinutes: z.ZodOptional<z.ZodNumber>;
        retries: z.ZodOptional<z.ZodNumber>;
        next: z.ZodDiscriminatedUnion<[z.ZodObject<{
            to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
            maxTraversals: z.ZodOptional<z.ZodNumber>;
            kind: z.ZodLiteral<"go">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"branch">;
            choices: z.ZodArray<z.ZodObject<{
                to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
                maxTraversals: z.ZodOptional<z.ZodNumber>;
                id: z.ZodString;
                description: z.ZodString;
            }, z.core.$strict>>;
            default: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"end">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"gate">;
        id: z.ZodString;
        name: z.ZodString;
        prompt: z.ZodString;
        approvers: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"starter">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"project_maintainers">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"chain_owner">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"members">;
            developerIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>], "kind">>;
        timeoutHours: z.ZodOptional<z.ZodNumber>;
        onApprove: z.ZodObject<{
            to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
            maxTraversals: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>;
        onReject: z.ZodDefault<z.ZodObject<{
            to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
            maxTraversals: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>], "kind">>;
    limits: z.ZodOptional<z.ZodObject<{
        maxRunUsd: z.ZodOptional<z.ZodNumber>;
        maxRunHours: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** A published chain: every agent version is a number, so a version of the chain always runs the same agents. */
export declare const PinnedChainDefinitionSchema: z.ZodObject<{
    start: z.ZodString;
    steps: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
        id: z.ZodString;
        name: z.ZodString;
        agent: z.ZodObject<{
            agentId: z.ZodUnion<readonly [z.ZodEnum<{
                "rovara-code": "rovara-code";
                "ticket-triage": "ticket-triage";
                "root-cause-analyst": "root-cause-analyst";
                "code-reviewer": "code-reviewer";
                "deploy-reviewer": "deploy-reviewer";
                "service-reviewer": "service-reviewer";
            }>, z.ZodString]>;
            version: z.ZodNumber;
        }, z.core.$strict>;
        instructions: z.ZodOptional<z.ZodString>;
        handoff: z.ZodOptional<z.ZodEnum<{
            all: "all";
            previous: "previous";
        }>>;
        timeoutMinutes: z.ZodOptional<z.ZodNumber>;
        retries: z.ZodOptional<z.ZodNumber>;
        next: z.ZodDiscriminatedUnion<[z.ZodObject<{
            to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
            maxTraversals: z.ZodOptional<z.ZodNumber>;
            kind: z.ZodLiteral<"go">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"branch">;
            choices: z.ZodArray<z.ZodObject<{
                to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
                maxTraversals: z.ZodOptional<z.ZodNumber>;
                id: z.ZodString;
                description: z.ZodString;
            }, z.core.$strict>>;
            default: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"end">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"gate">;
        id: z.ZodString;
        name: z.ZodString;
        prompt: z.ZodString;
        approvers: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"starter">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"project_maintainers">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"chain_owner">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"members">;
            developerIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>], "kind">>;
        timeoutHours: z.ZodOptional<z.ZodNumber>;
        onApprove: z.ZodObject<{
            to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
            maxTraversals: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>;
        onReject: z.ZodDefault<z.ZodObject<{
            to: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"$end">]>;
            maxTraversals: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>], "kind">>;
    limits: z.ZodOptional<z.ZodObject<{
        maxRunUsd: z.ZodOptional<z.ZodNumber>;
        maxRunHours: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ChainDefinition = z.infer<typeof ChainDefinitionSchema>;
/** What a person may write: `onReject` can be left out of a gate. */
export type ChainDefinitionInput = z.input<typeof ChainDefinitionSchema>;
export type PinnedChainDefinition = z.infer<typeof PinnedChainDefinitionSchema>;
export declare const StepLinkSchema: z.ZodObject<{
    label: z.ZodString;
    url: z.ZodString;
}, z.core.$strict>;
/**
 * What a step leaves for the steps after it: its report, the branch it chose and the links in the report. The runner builds it from Plan 3's
 * task state (Task 6); it is never parsed from model text, so it has no field a model could use to approve or start something.
 */
export declare const StepResultSchema: z.ZodObject<{
    report: z.ZodString;
    branch: z.ZodOptional<z.ZodString>;
    links: z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type StepResult = z.infer<typeof StepResultSchema>;
export declare const CHAIN_RUN_STATUSES: readonly ["running", "waiting", "paused", "succeeded", "failed", "cancelled", "timed_out"];
export declare const ChainRunStatusSchema: z.ZodEnum<{
    failed: "failed";
    running: "running";
    cancelled: "cancelled";
    waiting: "waiting";
    paused: "paused";
    timed_out: "timed_out";
    succeeded: "succeeded";
}>;
export type ChainRunStatus = z.infer<typeof ChainRunStatusSchema>;
/** A step attempt has the run statuses, plus `starting`: written before its task is started (Task 6). */
export declare const STEP_ATTEMPT_STATUSES: readonly ["running", "waiting", "paused", "succeeded", "failed", "cancelled", "timed_out", "starting"];
export declare const StepAttemptStatusSchema: z.ZodEnum<{
    failed: "failed";
    running: "running";
    cancelled: "cancelled";
    waiting: "waiting";
    paused: "paused";
    timed_out: "timed_out";
    starting: "starting";
    succeeded: "succeeded";
}>;
export type StepAttemptStatus = z.infer<typeof StepAttemptStatusSchema>;
/** Who started a run: a member, an event through a trigger, or a schedule through a trigger. */
export declare const ChainRunStartedBySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"member">;
    developerId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"event">;
    triggerId: z.ZodString;
    eventKey: z.ZodString;
    source: z.ZodString;
    type: z.ZodString;
    title: z.ZodString;
    url: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"schedule">;
    triggerId: z.ZodString;
    scheduledAt: z.ZodString;
}, z.core.$strict>], "kind">;
export type ChainRunStartedBy = z.infer<typeof ChainRunStartedBySchema>;
