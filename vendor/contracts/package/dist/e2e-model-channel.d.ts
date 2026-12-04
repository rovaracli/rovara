import { z } from "zod";
import type { E2ELimits } from "./e2e-node.js";
import { E2E_MODEL_FAILURE_CLASSES, type E2EModelFailureClass } from "./e2e-model-failure-classes.js";
export { E2E_MODEL_FAILURE_CLASSES, type E2EModelFailureClass };
export declare const E2E_MODEL_CHANNEL_SCHEMA_VERSION: "rovara-e2e-model-channel/v1";
export declare const E2E_AGENT_ACTIONS_SCHEMA_VERSION: "rovara-agent-actions/v1";
export declare const E2E_MODEL_ROUTE_PROMPT_PROTOCOL: "e2e-0.20.0-act/v1";
export declare const E2E_MODEL_CHANNEL_MAX_REQUEST_BYTES = 262144;
export declare const E2E_MODEL_CHANNEL_MAX_RESPONSE_BYTES = 32768;
/** The closed toolset of an agent step: the six navigation verbs plus the loop's own verdict tool. No pixel, project, upload or secret tools. */
export declare const E2E_AGENT_TOOL_NAMES: readonly ["tap", "type", "press", "select", "scroll", "navigate", "complete_step"];
export type E2EAgentToolName = (typeof E2E_AGENT_TOOL_NAMES)[number];
/** The closed e2e 0.20.0 `AgentErrorCode` vocabulary, which is what a step's stop code can be. */
export declare const E2E_AGENT_STOP_CODES: readonly ["AUTH_CREDENTIAL_UNAVAILABLE", "AUTH_CREDENTIAL_INVALID", "SECRET_UNAVAILABLE", "AUTHENTICATION_FAILED", "ENVIRONMENT_UNAVAILABLE", "SEED_DATA_MISSING", "TEST_SETUP_FAILED", "MODEL_UNAVAILABLE", "MODEL_PROVIDER_FAILED", "CONTEXT_OVERFLOW", "MODEL_OUTPUT_INVALID", "APP_UNREACHABLE", "APP_ALREADY_RUNNING", "APP_NOT_OPEN", "LOCATOR_NOT_FOUND", "LOCATOR_AMBIGUOUS", "ACTION_FAILED", "AUTOMATION_UNSUPPORTED", "POLICY_DENIED", "STEP_BUDGET_EXHAUSTED", "STEP_TIMEOUT", "STEP_NO_CONCLUSION", "ASSERTION_FAILED", "ASSERTION_INCONCLUSIVE", "REPLAY_STALE", "CANCELLED"];
/** The owner-approved budgets (D2). A route may lower any of them and may never raise one. */
export declare const E2E_MODEL_ROUTE_DEFAULT_BUDGETS: Readonly<{
    maxActionsPerStep: 8;
    extraModelCallsPerStep: 4;
    callTimeoutMs: 30000;
    maxOutputTokens: 1024;
    maxInputTokens: 32000;
    maxPromptBytes: 262144;
    stepDeadlineMs: 90000;
    maxAgentStepsPerGroup: 3;
    maxModelCallsPerGroup: 40;
    maxInputTokensPerGroup: 400000;
    maxInputTokensPerProjectDay: 2000000;
    maxCallsPerProjectDay: 400;
}>;
export declare const E2EModelRouteBudgetsSchema: z.ZodObject<{
    maxActionsPerStep: z.ZodNumber;
    extraModelCallsPerStep: z.ZodNumber;
    callTimeoutMs: z.ZodNumber;
    maxOutputTokens: z.ZodNumber;
    maxInputTokens: z.ZodNumber;
    maxPromptBytes: z.ZodNumber;
    stepDeadlineMs: z.ZodNumber;
    maxAgentStepsPerGroup: z.ZodNumber;
    maxModelCallsPerGroup: z.ZodNumber;
    maxInputTokensPerGroup: z.ZodNumber;
    maxInputTokensPerProjectDay: z.ZodNumber;
    maxCallsPerProjectDay: z.ZodNumber;
}, z.core.$strict>;
export type E2EModelRouteBudgets = z.infer<typeof E2EModelRouteBudgetsSchema>;
/**
 * The installation's configured providers (`MODEL_PROVIDERS`: Bedrock through the worker role, or Anthropic, OpenAI or
 * OpenRouter through the provider key's secret), reached through model-runtime and pi-ai, plus `rovara-scripted`, the
 * scripted model double of qualification and CI, which exists only on qualification-scoped routes.
 */
export declare const E2E_MODEL_PROVIDERS: readonly ["amazon-bedrock", "openrouter", "anthropic", "openai", "rovara-scripted"];
export declare const E2E_MODEL_SCRIPTED_ROUTE_PREFIX = "rovara-scripted/";
export declare const E2EModelRouteDefinitionSchema: z.ZodObject<{
    routeId: z.ZodString;
    revision: z.ZodNumber;
    scope: z.ZodEnum<{
        standard: "standard";
        qualification: "qualification";
    }>;
    provider: z.ZodEnum<{
        anthropic: "anthropic";
        openai: "openai";
        "amazon-bedrock": "amazon-bedrock";
        openrouter: "openrouter";
        "rovara-scripted": "rovara-scripted";
    }>;
    region: z.ZodNullable<z.ZodString>;
    modelId: z.ZodString;
    inferenceProfileArn: z.ZodNullable<z.ZodString>;
    secretArn: z.ZodNullable<z.ZodString>;
    openRouter: z.ZodNullable<z.ZodObject<{
        allowFallbacks: z.ZodLiteral<false>;
        requireParameters: z.ZodLiteral<true>;
        dataCollection: z.ZodLiteral<"deny">;
        only: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    budgets: z.ZodObject<{
        maxActionsPerStep: z.ZodNumber;
        extraModelCallsPerStep: z.ZodNumber;
        callTimeoutMs: z.ZodNumber;
        maxOutputTokens: z.ZodNumber;
        maxInputTokens: z.ZodNumber;
        maxPromptBytes: z.ZodNumber;
        stepDeadlineMs: z.ZodNumber;
        maxAgentStepsPerGroup: z.ZodNumber;
        maxModelCallsPerGroup: z.ZodNumber;
        maxInputTokensPerGroup: z.ZodNumber;
        maxInputTokensPerProjectDay: z.ZodNumber;
        maxCallsPerProjectDay: z.ZodNumber;
    }, z.core.$strict>;
    promptProtocol: z.ZodLiteral<"e2e-0.20.0-act/v1">;
    sampling: z.ZodLiteral<"provider-default">;
    thinking: z.ZodLiteral<"off">;
    effort: z.ZodNullable<z.ZodLiteral<"low">>;
    payloadShape: z.ZodOptional<z.ZodLiteral<"minimal">>;
    vision: z.ZodLiteral<false>;
}, z.core.$strict>;
export type E2EModelRouteDefinition = z.infer<typeof E2EModelRouteDefinitionSchema>;
/**
 * Whether a model a provider says served a call is the pinned one: the pin itself, or the pin with a date suffix
 * (`-YYYY-MM-DD` or `-YYYYMMDD`), which providers append to a snapshot. Anything else is another model.
 */
export declare function e2eServedModelMatchesPin(pinned: string, served: string): boolean;
/** The one identifier the worker invokes: the inference profile ARN when the route has one, else the model id. */
export declare function e2eModelRouteInvokedIdentifier(definition: E2EModelRouteDefinition): string;
/** The id of the one route an installation's e2e agent steps use. Head's deploy check pins the same literal (`E2E_MODEL_ROUTE` in scripts/test-deploy-check.ts). */
export declare const E2E_DEFAULT_MODEL_ROUTE_ID: "rovara-e2e-default";
/** The worker feature string a worker lists on /ping once it can run `agent` steps (Task 4.3 enables it). */
export declare const E2E_AGENT_STEPS_FEATURE: "task.workflowE2EAgentSteps.v1";
/**
 * The worker feature string of a worker that serves a route whose model was chosen by the installation (not Rovara's recommendation) or whose request shape is `minimal` (Task 4.10).
 * The broker never dispatches such a route to a worker that does not list it.
 */
export declare const E2E_AGENT_MODEL_CHOICE_FEATURE: "task.workflowE2EAgentModelChoice.v1";
/** Why an `agent` step has no executable case: the three readiness reasons, in the order they are judged. */
export declare const E2E_AGENT_UNAVAILABLE_REASONS: Readonly<{
    readonly runtimeNotQualified: "agent-runtime-not-qualified";
    readonly routeNotApproved: "agent-route-not-approved";
    readonly webOnly: "agent-steps-web-only";
}>;
/** The refusals approval gives an `agent` step (and the group that holds it) that breaks the owner's D2 caps. A scenario's deterministic assertion after its last agent step is structural: `E2EScenarioSchema` requires one. */
export declare const E2E_AGENT_APPROVAL_REFUSALS: Readonly<{
    readonly overBudget: "agent-step-over-budget";
    readonly overGroupLimit: "agent-steps-over-group-limit";
}>;
/** The code the owner sees when the installation's AI navigation settings changed after the route was approved. */
export declare const E2E_MODEL_ROUTE_CHANGED_REAPPROVE: "model-route-changed-reapprove";
/** The code the owner sees when the installation's AI navigation route has no passed driving test for its exact definition (Task 4.10C, Q8). */
export declare const E2E_MODEL_ROUTE_NOT_TESTED: "model-route-not-tested";
/** The `test` marker of the gating row `E2E_MODEL_ROUTE_CANARY#<routeId>#<definitionDigest>`: only the on-account driving test writes it. The single-call canary of Task 4.9 does not gate. */
export declare const E2E_MODEL_DRIVING_TEST_MARKER: "driving/v1";
/**
 * The revision number inside a route revision id (`r<n>-<12 hex>`), or null for anything else. The worker uses it to derive the route of the revision an admission names.
 */
export declare function e2eModelRouteRevisionNumber(revision: string): number | null;
/** `"r" + revision + "-" + sha256(canonicalJson(parsed))[0:12]`. Computed from the parsed form, so key order and padding never matter. */
export declare function e2eModelRouteRevision(definition: unknown): string;
/** The bounded subset of the AI SDK v4 `LanguageModelV4CallOptions` that the act loop sends. */
export declare const E2EModelChannelCallSchema: z.ZodObject<{
    prompt: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        role: z.ZodLiteral<"system">;
        content: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        role: z.ZodLiteral<"user">;
        content: z.ZodArray<z.ZodObject<{
            type: z.ZodLiteral<"text">;
            text: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        role: z.ZodLiteral<"assistant">;
        content: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"text">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"tool-call">;
            toolCallId: z.ZodString;
            toolName: z.ZodEnum<{
                type: "type";
                tap: "tap";
                press: "press";
                select: "select";
                scroll: "scroll";
                navigate: "navigate";
                complete_step: "complete_step";
            }>;
            input: z.ZodCustom<unknown, unknown>;
        }, z.core.$strict>], "type">>;
    }, z.core.$strict>, z.ZodObject<{
        role: z.ZodLiteral<"tool">;
        content: z.ZodArray<z.ZodObject<{
            type: z.ZodLiteral<"tool-result">;
            toolCallId: z.ZodString;
            toolName: z.ZodEnum<{
                type: "type";
                tap: "tap";
                press: "press";
                select: "select";
                scroll: "scroll";
                navigate: "navigate";
                complete_step: "complete_step";
            }>;
            output: z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"text">;
                value: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"error-text">;
                value: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"content">;
                value: z.ZodArray<z.ZodObject<{
                    type: z.ZodLiteral<"text">;
                    text: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>], "type">;
        }, z.core.$strict>>;
    }, z.core.$strict>], "role">>;
    tools: z.ZodOptional<z.ZodArray<z.ZodObject<{
        type: z.ZodLiteral<"function">;
        name: z.ZodEnum<{
            type: "type";
            tap: "tap";
            press: "press";
            select: "select";
            scroll: "scroll";
            navigate: "navigate";
            complete_step: "complete_step";
        }>;
        description: z.ZodOptional<z.ZodString>;
        inputSchema: z.ZodCustom<Record<string, unknown>, Record<string, unknown>>;
    }, z.core.$strict>>>;
    toolChoice: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        type: z.ZodLiteral<"auto">;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"required">;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"tool">;
        toolName: z.ZodEnum<{
            type: "type";
            tap: "tap";
            press: "press";
            select: "select";
            scroll: "scroll";
            navigate: "navigate";
            complete_step: "complete_step";
        }>;
    }, z.core.$strict>], "type">>;
    maxOutputTokens: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
/**
 * `callIndex` counts calls within one step, from 0. It is advisory: the worker assigns the receipt's `callIndex`
 * from its own per-step counter and treats a request whose value differs as a protocol refusal. `runId`, `caseId` and
 * `stepIndex` are likewise checked against the run's own position, and the receipt carries the worker's values.
 */
export declare const E2EModelChannelRequestSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-channel/v1">;
    runId: z.ZodString;
    caseId: z.ZodString;
    stepIndex: z.ZodNumber;
    callIndex: z.ZodNumber;
    syncToken: z.ZodOptional<z.ZodString>;
    call: z.ZodObject<{
        prompt: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            role: z.ZodLiteral<"system">;
            content: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            role: z.ZodLiteral<"user">;
            content: z.ZodArray<z.ZodObject<{
                type: z.ZodLiteral<"text">;
                text: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            role: z.ZodLiteral<"assistant">;
            content: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"text">;
                text: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"tool-call">;
                toolCallId: z.ZodString;
                toolName: z.ZodEnum<{
                    type: "type";
                    tap: "tap";
                    press: "press";
                    select: "select";
                    scroll: "scroll";
                    navigate: "navigate";
                    complete_step: "complete_step";
                }>;
                input: z.ZodCustom<unknown, unknown>;
            }, z.core.$strict>], "type">>;
        }, z.core.$strict>, z.ZodObject<{
            role: z.ZodLiteral<"tool">;
            content: z.ZodArray<z.ZodObject<{
                type: z.ZodLiteral<"tool-result">;
                toolCallId: z.ZodString;
                toolName: z.ZodEnum<{
                    type: "type";
                    tap: "tap";
                    press: "press";
                    select: "select";
                    scroll: "scroll";
                    navigate: "navigate";
                    complete_step: "complete_step";
                }>;
                output: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    type: z.ZodLiteral<"text">;
                    value: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"error-text">;
                    value: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"content">;
                    value: z.ZodArray<z.ZodObject<{
                        type: z.ZodLiteral<"text">;
                        text: z.ZodString;
                    }, z.core.$strict>>;
                }, z.core.$strict>], "type">;
            }, z.core.$strict>>;
        }, z.core.$strict>], "role">>;
        tools: z.ZodOptional<z.ZodArray<z.ZodObject<{
            type: z.ZodLiteral<"function">;
            name: z.ZodEnum<{
                type: "type";
                tap: "tap";
                press: "press";
                select: "select";
                scroll: "scroll";
                navigate: "navigate";
                complete_step: "complete_step";
            }>;
            description: z.ZodOptional<z.ZodString>;
            inputSchema: z.ZodCustom<Record<string, unknown>, Record<string, unknown>>;
        }, z.core.$strict>>>;
        toolChoice: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"auto">;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"required">;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"tool">;
            toolName: z.ZodEnum<{
                type: "type";
                tap: "tap";
                press: "press";
                select: "select";
                scroll: "scroll";
                navigate: "navigate";
                complete_step: "complete_step";
            }>;
        }, z.core.$strict>], "type">>;
        maxOutputTokens: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type E2EModelChannelRequest = z.infer<typeof E2EModelChannelRequestSchema>;
/** `refused-*` outcomes are calls the worker received but never sent to the provider. Every received request gets a receipt, whatever its outcome. */
export declare const E2E_MODEL_CHANNEL_ERROR_CODES: readonly ["provider-error", "timeout", "budget", "refused-credential-match", "refused-protocol", "refused-busy", "invalid-output"];
export declare const E2E_MODEL_RECEIPT_OUTCOMES: readonly ["ok", "provider-error", "timeout", "budget", "refused-credential-match", "refused-protocol", "refused-busy", "invalid-output"];
/**
 * An `ok` answer finished with `stop` or `tool-calls`. A `length`, `error`, `content-filter` or `other` finish is
 * truncated, filtered or failed, so the worker returns it as an `invalid-output` or `provider-error` error instead.
 */
export declare const E2EModelChannelResponseSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-channel/v1">;
    receiptId: z.ZodString;
    result: z.ZodDiscriminatedUnion<[z.ZodObject<{
        status: z.ZodLiteral<"ok">;
        content: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"text">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"tool-call">;
            toolCallId: z.ZodString;
            toolName: z.ZodEnum<{
                type: "type";
                tap: "tap";
                press: "press";
                select: "select";
                scroll: "scroll";
                navigate: "navigate";
                complete_step: "complete_step";
            }>;
            input: z.ZodString;
        }, z.core.$strict>], "type">>;
        finishReason: z.ZodObject<{
            unified: z.ZodEnum<{
                stop: "stop";
                "tool-calls": "tool-calls";
            }>;
            raw: z.ZodNullable<z.ZodString>;
        }, z.core.$strict>;
        usage: z.ZodObject<{
            inputTokens: z.ZodNumber;
            outputTokens: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        status: z.ZodLiteral<"error">;
        code: z.ZodEnum<{
            budget: "budget";
            timeout: "timeout";
            "provider-error": "provider-error";
            "refused-credential-match": "refused-credential-match";
            "refused-protocol": "refused-protocol";
            "refused-busy": "refused-busy";
            "invalid-output": "invalid-output";
        }>;
        message: z.ZodString;
    }, z.core.$strict>], "status">;
}, z.core.$strict>;
export type E2EModelChannelResponse = z.infer<typeof E2EModelChannelResponseSchema>;
/**
 * The most a failure's `signal` can be: the error's own name or code, never its message. It is one token of the shapes the producers emit (a Bedrock error type such as
 * `ThrottlingException`: letters; a provider's error code such as `rate_limit_error`: lower case, digits and underscores; a network code such as `ECONNRESET` or `CERT_*`; or the fixed
 * words `secret-unreadable` and `not-in-catalog`), up to 64 characters, so no sentence, key or prompt text can be carried in it. It is for the operator and never reaches Slack or the task page.
 */
export declare const E2E_MODEL_FAILURE_SIGNAL_PATTERN: RegExp;
export declare const E2EModelFailureSchema: z.ZodObject<{
    class: z.ZodEnum<{
        unknown: "unknown";
        "limit-or-rate-limited": "limit-or-rate-limited";
        "key-rejected": "key-rejected";
        "model-not-found": "model-not-found";
        unreachable: "unreachable";
        "request-rejected": "request-rejected";
        "provider-outage": "provider-outage";
        "secret-unreadable": "secret-unreadable";
        "not-in-catalog": "not-in-catalog";
    }>;
    signal: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
export type E2EModelFailure = z.infer<typeof E2EModelFailureSchema>;
/**
 * One receipt per request the worker receives, written by the worker from its own state. Prompt and response are
 * digests; bodies live in operator-only evidence. `callIndex` is the worker's per-step counter.
 */
export declare const E2EModelReceiptSchema: z.ZodObject<{
    receiptId: z.ZodString;
    runId: z.ZodString;
    caseId: z.ZodString;
    stepIndex: z.ZodNumber;
    callIndex: z.ZodNumber;
    routeId: z.ZodString;
    routeRevision: z.ZodString;
    provider: z.ZodEnum<{
        anthropic: "anthropic";
        openai: "openai";
        "amazon-bedrock": "amazon-bedrock";
        openrouter: "openrouter";
        "rovara-scripted": "rovara-scripted";
    }>;
    modelId: z.ZodString;
    startedAt: z.ZodString;
    inputTokens: z.ZodNumber;
    outputTokens: z.ZodNumber;
    latencyMs: z.ZodNumber;
    servedModelId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    servedUpstream: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    promptSha256: z.ZodString;
    responseSha256: z.ZodNullable<z.ZodString>;
    outcome: z.ZodEnum<{
        ok: "ok";
        budget: "budget";
        timeout: "timeout";
        "provider-error": "provider-error";
        "refused-credential-match": "refused-credential-match";
        "refused-protocol": "refused-protocol";
        "refused-busy": "refused-busy";
        "invalid-output": "invalid-output";
    }>;
    failure: z.ZodOptional<z.ZodObject<{
        class: z.ZodEnum<{
            unknown: "unknown";
            "limit-or-rate-limited": "limit-or-rate-limited";
            "key-rejected": "key-rejected";
            "model-not-found": "model-not-found";
            unreachable: "unreachable";
            "request-rejected": "request-rejected";
            "provider-outage": "provider-outage";
            "secret-unreadable": "secret-unreadable";
            "not-in-catalog": "not-in-catalog";
        }>;
        signal: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EModelReceipt = z.infer<typeof E2EModelReceiptSchema>;
export type E2ERoundScope = "standard" | "qualification";
/** A receipt of the scripted provider is never accepted for a round that is not a qualification round. */
export declare function e2eModelReceiptAdmissibleForRound(receipt: E2EModelReceipt, roundScope: E2ERoundScope): {
    ok: true;
} | {
    ok: false;
    reason: string;
};
export type E2EStepModelAccounting = {
    ok: true;
    okCalls: number;
    totalCalls: number;
} | {
    ok: false;
    code: "receipt-malformed" | "receipt-not-admissible" | "receipt-identity-mismatch" | "receipt-served-model-mismatch" | "receipt-duplicate-id" | "receipt-index-gap" | "receipt-order" | "over-step-budget" | "budget-refused" | "report-calls-mismatch";
};
/**
 * The relation between one agent step's e2e report and the worker's receipts for it:
 *
 * - every call the report counts (`metrics.modelCalls`, which e2e records when a model turn ends) has exactly one
 *   `ok` receipt, so `okReceipts === reportModelCalls`;
 * - every other receipt (provider error, timeout, budget, refusal, invalid output: a request that was refused,
 *   failed or re-sent, which e2e does not count) must have a non-`ok` outcome;
 * - all receipts count toward the step's call budget, whatever their outcome. The limit is clamped to 8+4, whatever
 *   the caller passes. Receipts the worker refused for budget (outcome `budget`) are the worker enforcing the limit, so
 *   they do not count as an overrun: they surface as `budget-refused` (Task 4.4 maps it to the same code as the
 *   budget-exhausted outcome), while more than the limit of other receipts is `over-step-budget` (a worker bug);
 * - the worker's per-step indexes are `0..n-1` with no gap or duplicate and start times that do not go backwards, and
 *   no receipt id repeats, so a dropped or added receipt shows;
 * - every receipt belongs to this run, case, step and route revision, and was made by the route's provider and model;
 *   a scripted receipt only counts in a qualification round.
 */
export declare function checkE2EStepModelAccounting(input: {
    roundScope: E2ERoundScope;
    identity: {
        runId: string;
        caseId: string;
        stepIndex: number;
        routeId: string;
        routeRevision: string;
        provider: E2EModelReceipt["provider"];
        modelId: string;
    };
    reportModelCalls: number;
    receipts: readonly unknown[];
    maxModelCallsPerStep: number;
}): E2EStepModelAccounting;
export type E2EGroupModelBudget = {
    ok: true;
    totalCalls: number;
    inputTokens: number;
    agentSteps: number;
} | {
    ok: false;
    code: "receipt-malformed" | "over-group-budget" | "budget-refused";
};
/**
 * Every receipt of a group, whatever its outcome, counts against the group's call, token and agent-step caps. The
 * limits are clamped to the owner's caps. As for a step, receipts refused for budget surface as `budget-refused`.
 */
export declare function checkE2EGroupModelBudget(input: {
    receipts: readonly unknown[];
    budgets: Pick<E2EModelRouteBudgets, "maxModelCallsPerGroup" | "maxInputTokensPerGroup" | "maxAgentStepsPerGroup">;
}): E2EGroupModelBudget;
/** A fresh 32-byte per-run key, hex. It goes to the executor for the run and is kept by the broker; it is never stored with the ledger. */
export declare function generateE2EAgentValueKey(): string;
/**
 * HMAC-SHA256 of a typed value, key press, option label or scroll direction under the run's key. A bare hash of a
 * low-entropy value can be recovered by dictionary; a keyed one cannot be without the run key.
 */
export declare function e2eAgentValueDigest(key: string, value: string): string;
/**
 * A public name for a run's value key, recorded in the ledger: HMAC of a constant under the key. It lets the verifier
 * refuse a ledger written under another run's key without knowing any typed value, and it does not reveal the key.
 */
export declare function e2eAgentValueKeyId(key: string): string;
/**
 * How a step ended, as the executor saw it:
 * - `concluded`: `agent.act` resolved (the agent's own verdict was `passed`); no stop code.
 * - `failed`: `agent.act` threw an `AgentError`; the stop code says which.
 * - `cut-short`: the ledger was written but the step never reported an end (crash, kill, deadline): no stop code.
 * Task 4.4 treats anything but `concluded` as UNKNOWN.
 */
export declare const E2E_AGENT_STEP_VERDICTS: readonly ["concluded", "cut-short", "failed"];
/**
 * The plain structural schema. Its output is NOT a `VerifiedE2EAgentActionLedger`: the ledger comes from the
 * executor, which the broker does not trust, so readers must go through `parseVerifiedE2EAgentActionLedger`.
 * The structural caps (3 steps, 8 actions each, bounded fields) keep a ledger well under the plan's 64 KiB.
 */
export declare const E2EAgentActionLedgerSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-agent-actions/v1">;
    runId: z.ZodString;
    caseId: z.ZodString;
    valueKeyId: z.ZodString;
    steps: z.ZodArray<z.ZodObject<{
        stepIndex: z.ZodNumber;
        goalDigest: z.ZodString;
        verdict: z.ZodEnum<{
            failed: "failed";
            concluded: "concluded";
            "cut-short": "cut-short";
        }>;
        actions: z.ZodArray<z.ZodObject<{
            tool: z.ZodEnum<{
                type: "type";
                tap: "tap";
                press: "press";
                select: "select";
                scroll: "scroll";
                navigate: "navigate";
            }>;
            node: z.ZodNullable<z.ZodObject<{
                role: z.ZodString;
                name: z.ZodString;
                testId: z.ZodNullable<z.ZodString>;
            }, z.core.$strict>>;
            valueDigest: z.ZodNullable<z.ZodString>;
            valueLiteral: z.ZodNullable<z.ZodString>;
            url: z.ZodNullable<z.ZodString>;
            snapshotSha256: z.ZodString;
            outcome: z.ZodEnum<{
                ok: "ok";
                "action-failed": "action-failed";
                "policy-denied": "policy-denied";
            }>;
            uncounted: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        stopCode: z.ZodNullable<z.ZodEnum<{
            CANCELLED: "CANCELLED";
            AUTH_CREDENTIAL_UNAVAILABLE: "AUTH_CREDENTIAL_UNAVAILABLE";
            AUTH_CREDENTIAL_INVALID: "AUTH_CREDENTIAL_INVALID";
            SECRET_UNAVAILABLE: "SECRET_UNAVAILABLE";
            AUTHENTICATION_FAILED: "AUTHENTICATION_FAILED";
            ENVIRONMENT_UNAVAILABLE: "ENVIRONMENT_UNAVAILABLE";
            SEED_DATA_MISSING: "SEED_DATA_MISSING";
            TEST_SETUP_FAILED: "TEST_SETUP_FAILED";
            MODEL_UNAVAILABLE: "MODEL_UNAVAILABLE";
            MODEL_PROVIDER_FAILED: "MODEL_PROVIDER_FAILED";
            CONTEXT_OVERFLOW: "CONTEXT_OVERFLOW";
            MODEL_OUTPUT_INVALID: "MODEL_OUTPUT_INVALID";
            APP_UNREACHABLE: "APP_UNREACHABLE";
            APP_ALREADY_RUNNING: "APP_ALREADY_RUNNING";
            APP_NOT_OPEN: "APP_NOT_OPEN";
            LOCATOR_NOT_FOUND: "LOCATOR_NOT_FOUND";
            LOCATOR_AMBIGUOUS: "LOCATOR_AMBIGUOUS";
            ACTION_FAILED: "ACTION_FAILED";
            AUTOMATION_UNSUPPORTED: "AUTOMATION_UNSUPPORTED";
            POLICY_DENIED: "POLICY_DENIED";
            STEP_BUDGET_EXHAUSTED: "STEP_BUDGET_EXHAUSTED";
            STEP_TIMEOUT: "STEP_TIMEOUT";
            STEP_NO_CONCLUSION: "STEP_NO_CONCLUSION";
            ASSERTION_FAILED: "ASSERTION_FAILED";
            ASSERTION_INCONCLUSIVE: "ASSERTION_INCONCLUSIVE";
            REPLAY_STALE: "REPLAY_STALE";
        }>>;
        receiptIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EAgentActionLedger = z.infer<typeof E2EAgentActionLedgerSchema>;
declare const verifiedLedgerBrand: unique symbol;
/** A ledger that went through `parseVerifiedE2EAgentActionLedger`. A plain `E2EAgentActionLedger` is not assignable to it. */
export type VerifiedE2EAgentActionLedger = Readonly<E2EAgentActionLedger> & {
    readonly [verifiedLedgerBrand]: true;
};
/** Whether a value is a ledger returned by `parseVerifiedE2EAgentActionLedger` (and not a copy of one). */
export declare function isVerifiedE2EAgentActionLedger(value: unknown): value is VerifiedE2EAgentActionLedger;
/**
 * The one way to read a ledger from the executor. It checks the structure, then against the expected run and case, the
 * approved goals (keyed by step index) and the run's value key:
 * - the ledger's `runId`, `caseId` and `valueKeyId` are this run's, so a ledger from another run or key is refused (a
 *   typed value's digest with no literal can only be checked later, by the trace review, but it is at least bound to this key);
 * - the ledger's step indexes equal the goal map's keys exactly (a missing or extra step fails);
 * - each `goalDigest` is the SHA-256 of the approved goal text;
 * - each `valueDigest` that has a literal is the keyed digest of that literal, and the literal is text of the goal.
 * The failure reason names positions only, never a recorded value.
 */
export declare function parseVerifiedE2EAgentActionLedger(raw: unknown, context: {
    goals: ReadonlyMap<number, string>;
    valueKey: string;
    runId: string;
    caseId: string;
}): {
    ok: true;
    ledger: VerifiedE2EAgentActionLedger;
} | {
    ok: false;
    reason: string;
};
export type LedgerReceiptCheck = {
    ok: true;
} | {
    ok: false;
    code: "ledger-not-verified" | "receipt-malformed" | "ledger-receipt-unknown" | "ledger-receipt-duplicate";
};
/**
 * Every receipt id in the ledger must be a receipt the worker wrote for the ledger's run, case and the same step, and
 * no receipt id may appear twice, in the ledger or among the worker's receipts. The executor writes the ledger, so
 * this is what ties its `receiptIds` to the worker-owned record.
 */
export declare function crossCheckE2EAgentLedgerReceipts(ledger: VerifiedE2EAgentActionLedger, workerReceipts: readonly unknown[]): LedgerReceiptCheck;
/** The digest binding that goes into the PASS evidence manifest. Replay may only use a trace whose digest is in a PASS round's manifest. */
export declare const E2EAgentTraceBindingSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-agent-trace/v1">;
    runId: z.ZodString;
    caseId: z.ZodString;
    stepIndex: z.ZodNumber;
    traceSha256: z.ZodString;
    ledgerSha256: z.ZodString;
    actionCount: z.ZodNumber;
}, z.core.$strict>;
export type E2EAgentTraceBinding = z.infer<typeof E2EAgentTraceBindingSchema>;
export declare const E2E_AGENT_TRACE_MAX_BYTES = 1048576;
/**
 * The cleaned recording that a verified round keeps and uploads (Task 4.6a, CAPTURE46). The file is `{ schemaVersion, keyHash, trace }`: the trace is e2e's `ActionTrace` reduced to what
 * the ledger's rules allow (see `agent-trace-clean.ts` in the verifier), and `keyHash` is the cache key it is stored under. Its bytes are bounded by `E2E_AGENT_TRACE_FILE_MAX_BYTES`, a
 * group holds at most `E2E_AGENT_TRACES_PER_GROUP_MAX` (the group's agent step cap), and the end anchors (screen text of the candidate, operator-only private evidence, never displayed)
 * hold to the owner's bound: `E2E_AGENT_TRACE_ANCHORS_MAX` in all, each text at most `E2E_AGENT_TRACE_ANCHOR_TEXT_MAX` characters (owner decision, 2026-10-22).
 */
export declare const E2E_AGENT_TRACE_FILE_SCHEMA_VERSION: "rovara-agent-trace-file/v1";
export declare const E2E_AGENT_TRACE_FILE_MAX_BYTES = 131072;
export declare const E2E_AGENT_TRACES_PER_GROUP_MAX: 3;
export declare const E2E_AGENT_TRACE_ANCHORS_MAX = 16;
export declare const E2E_AGENT_TRACE_ANCHOR_TEXT_MAX = 300;
/** A node name as the ledger holds it. */
export declare const E2E_LEDGER_NAME_MAX = 120;
/** The only prose a kept trace carries: the recorded run's own summary is model text, so it is replaced before anything is digested. */
export declare const E2E_AGENT_TRACE_SUMMARY = "The recorded AI navigation concluded.";
/** The keys a recording may keep as they are: a closed set of named keys. Any other key is text the model chose, so it is kept as a digest like a typed value (unless it is text of the goal). */
export declare const E2E_AGENT_NAMED_KEYS: readonly ["Enter", "Tab", "Escape", "Backspace", "Delete", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown", "Space"];
export declare const E2E_AGENT_SCROLL_DIRECTIONS: readonly ["up", "down", "left", "right"];
/**
 * The recording exactly as the capture store keeps it (see `agent-trace-clean.ts`): strict, so a field the cleaner does not produce, a target with more than role, name and test id,
 * a prose summary, a path with a query or fragment, more than eight actions or sixteen anchors, or text past its bound is not a recording of this contract. The host checks its files
 * with it before uploading and the broker checks every upload with it again.
 */
export declare const E2EAgentCleanTraceSchema: z.ZodObject<{
    actions: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        name: z.ZodLiteral<"tap">;
        summary: z.ZodLiteral<`The ${string} action.`>;
        target: z.ZodObject<{
            role: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            testId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        name: z.ZodLiteral<"type">;
        summary: z.ZodLiteral<`The ${string} action.`>;
        target: z.ZodObject<{
            role: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            testId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        value: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        name: z.ZodLiteral<"select">;
        summary: z.ZodLiteral<`The ${string} action.`>;
        target: z.ZodObject<{
            role: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            testId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        value: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        name: z.ZodLiteral<"press">;
        summary: z.ZodLiteral<`The ${string} action.`>;
        target: z.ZodObject<{
            role: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            testId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        key: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        name: z.ZodLiteral<"scroll">;
        summary: z.ZodLiteral<`The ${string} action.`>;
        direction: z.ZodEnum<{
            up: "up";
            down: "down";
            left: "left";
            right: "right";
        }>;
        target: z.ZodOptional<z.ZodObject<{
            role: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            testId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        times: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        name: z.ZodLiteral<"navigate">;
        summary: z.ZodLiteral<`The ${string} action.`>;
        url: z.ZodString;
    }, z.core.$strict>], "name">>;
    summary: z.ZodLiteral<"The recorded AI navigation concluded.">;
    executor: z.ZodObject<{
        name: z.ZodString;
        version: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    recordedFor: z.ZodOptional<z.ZodObject<{
        testId: z.ZodString;
        targetId: z.ZodString;
        instructionDigest: z.ZodString;
        paramsDigest: z.ZodOptional<z.ZodString>;
        callIndex: z.ZodOptional<z.ZodNumber>;
        agent: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    startPath: z.ZodOptional<z.ZodString>;
    endPath: z.ZodOptional<z.ZodString>;
    endAnchors: z.ZodOptional<z.ZodArray<z.ZodObject<{
        role: z.ZodOptional<z.ZodString>;
        name: z.ZodOptional<z.ZodString>;
        text: z.ZodOptional<z.ZodString>;
        testId: z.ZodOptional<z.ZodString>;
        placeholder: z.ZodOptional<z.ZodString>;
        states: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            selected: "selected";
            checked: "checked";
            expanded: "expanded";
            pressed: "pressed";
        }>>>;
        value: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    goneAnchors: z.ZodOptional<z.ZodArray<z.ZodObject<{
        role: z.ZodOptional<z.ZodString>;
        name: z.ZodOptional<z.ZodString>;
        text: z.ZodOptional<z.ZodString>;
        testId: z.ZodOptional<z.ZodString>;
        placeholder: z.ZodOptional<z.ZodString>;
        states: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            selected: "selected";
            checked: "checked";
            expanded: "expanded";
            pressed: "pressed";
        }>>>;
        value: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    endWaitMs: z.ZodOptional<z.ZodNumber>;
    keyedBy: z.ZodOptional<z.ZodObject<{
        cacheSchema: z.ZodString;
        policyVersion: z.ZodString;
        project: z.ZodString;
        platform: z.ZodString;
        engineName: z.ZodString;
        engineSpiVersion: z.ZodNumber;
        appIdentity: z.ZodString;
        agentContextDigest: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const E2EAgentTraceFileSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-agent-trace-file/v1">;
    keyHash: z.ZodString;
    trace: z.ZodObject<{
        actions: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            name: z.ZodLiteral<"tap">;
            summary: z.ZodLiteral<`The ${string} action.`>;
            target: z.ZodObject<{
                role: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                testId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodLiteral<"type">;
            summary: z.ZodLiteral<`The ${string} action.`>;
            target: z.ZodObject<{
                role: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                testId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
            value: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodLiteral<"select">;
            summary: z.ZodLiteral<`The ${string} action.`>;
            target: z.ZodObject<{
                role: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                testId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
            value: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodLiteral<"press">;
            summary: z.ZodLiteral<`The ${string} action.`>;
            target: z.ZodObject<{
                role: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                testId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
            key: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodLiteral<"scroll">;
            summary: z.ZodLiteral<`The ${string} action.`>;
            direction: z.ZodEnum<{
                up: "up";
                down: "down";
                left: "left";
                right: "right";
            }>;
            target: z.ZodOptional<z.ZodObject<{
                role: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
                testId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            times: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodLiteral<"navigate">;
            summary: z.ZodLiteral<`The ${string} action.`>;
            url: z.ZodString;
        }, z.core.$strict>], "name">>;
        summary: z.ZodLiteral<"The recorded AI navigation concluded.">;
        executor: z.ZodObject<{
            name: z.ZodString;
            version: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        recordedFor: z.ZodOptional<z.ZodObject<{
            testId: z.ZodString;
            targetId: z.ZodString;
            instructionDigest: z.ZodString;
            paramsDigest: z.ZodOptional<z.ZodString>;
            callIndex: z.ZodOptional<z.ZodNumber>;
            agent: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        startPath: z.ZodOptional<z.ZodString>;
        endPath: z.ZodOptional<z.ZodString>;
        endAnchors: z.ZodOptional<z.ZodArray<z.ZodObject<{
            role: z.ZodOptional<z.ZodString>;
            name: z.ZodOptional<z.ZodString>;
            text: z.ZodOptional<z.ZodString>;
            testId: z.ZodOptional<z.ZodString>;
            placeholder: z.ZodOptional<z.ZodString>;
            states: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                selected: "selected";
                checked: "checked";
                expanded: "expanded";
                pressed: "pressed";
            }>>>;
            value: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        goneAnchors: z.ZodOptional<z.ZodArray<z.ZodObject<{
            role: z.ZodOptional<z.ZodString>;
            name: z.ZodOptional<z.ZodString>;
            text: z.ZodOptional<z.ZodString>;
            testId: z.ZodOptional<z.ZodString>;
            placeholder: z.ZodOptional<z.ZodString>;
            states: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                selected: "selected";
                checked: "checked";
                expanded: "expanded";
                pressed: "pressed";
            }>>>;
            value: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        endWaitMs: z.ZodOptional<z.ZodNumber>;
        keyedBy: z.ZodOptional<z.ZodObject<{
            cacheSchema: z.ZodString;
            policyVersion: z.ZodString;
            project: z.ZodString;
            platform: z.ZodString;
            engineName: z.ZodString;
            engineSpiVersion: z.ZodNumber;
            appIdentity: z.ZodString;
            agentContextDigest: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type E2EAgentTraceFile = z.infer<typeof E2EAgentTraceFileSchema>;
export type CapturedTraceReview = {
    keep: true;
    binding: E2EAgentTraceBinding;
} | {
    keep: false;
    reason: "ledger-not-verified" | "credential-scan-hit" | "trace-malformed" | "trace-too-large" | "trace-ledger-mismatch";
};
/**
 * Decides what to do with the `ActionTrace` that e2e's capture-only store received for one agent step. It only ever
 * keeps or discards: a discard (credential-scan hit, malformed, too large, or not matching the ledger) loses the
 * replay input and nothing else. It never throws and never fails the round.
 *
 * A kept trace must match the verified ledger one action at a time: e2e records only committed actions, so the trace
 * actions are the ledger's `ok` actions in order, with the same kind, the same target (role, name, test id) and the same
 * keyed value digest. The returned binding (trace digest, ledger digest, action count) goes into the PASS evidence.
 * `credentialScanHit` is the worker's scan of the trace bytes, which carry typed values verbatim. The run and case of the
 * binding come from the verified ledger, and the ledger must be a verified one at run time.
 */
export declare function reviewCapturedE2EAgentTrace(input: {
    stepIndex: number;
    trace: unknown;
    ledger: VerifiedE2EAgentActionLedger;
    valueKey: string;
    credentialScanHit: boolean;
}): CapturedTraceReview;
/** Where the executor container sees the worker's per-run model socket (a file bind mount of `<workspace>/model/model.sock`). Only the executor container gets it. */
export declare const E2E_MODEL_CHANNEL_SOCKET_PATH: "/run/rovara/model.sock";
/** The step marker path on the same socket as `/v1/generate`: the executor says which agent step is running, the worker attributes calls to it. */
export declare const E2E_MODEL_CHANNEL_STEP_PATH: "/v1/step";
/** The path a call is made on. */
export declare const E2E_MODEL_CHANNEL_GENERATE_PATH: "/v1/generate";
/** The cookie values one begin marker may report. */
export declare const E2E_MODEL_CHANNEL_MAX_COOKIE_VALUES = 32;
/**
 * The executor's marker that an agent step began or ended. A `begin` may carry the `Set-Cookie` values the executor learned since the last step, so the worker scans later
 * prompts for them. A marker names a step position only; the worker accepts it only for a position the admission holds (`allowedSteps`) and for this run.
 */
export declare const E2EModelChannelStepMarkerSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-channel/v1">;
    runId: z.ZodString;
    marker: z.ZodEnum<{
        end: "end";
        begin: "begin";
    }>;
    caseId: z.ZodString;
    stepIndex: z.ZodNumber;
    cookieValues: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type E2EModelChannelStepMarker = z.infer<typeof E2EModelChannelStepMarkerSchema>;
/** The client the executor holds for the socket (Task 4.3b drives it). Every failure is a plain non-retryable error, so a caller never re-sends a call on its own. */
export interface E2EModelChannelClient {
    beginStep(position: {
        caseId: string;
        stepIndex: number;
        cookieValues?: readonly string[];
    }, signal?: AbortSignal): Promise<void>;
    generate(request: {
        caseId: string;
        stepIndex: number;
        callIndex: number;
        call: E2EModelChannelRequest["call"];
    }, signal?: AbortSignal): Promise<E2EModelChannelResponse>;
    endStep(position: {
        caseId: string;
        stepIndex: number;
    }, signal?: AbortSignal): Promise<void>;
}
export declare const E2E_MODEL_BUDGET_SCHEMA_VERSION: "rovara-e2e-model-budget/v1";
/** The most input tokens one call is reserved or settled for. It is the receipt's ceiling, so a settle is bounded. */
export declare const E2E_MODEL_BUDGET_MAX_CALL_TOKENS = 64000;
/**
 * What the worker may ask the broker about the project's day budget. The project, the day and the caps are never in it: the broker takes the project from the operation and
 * derives the caps from the route itself.
 */
export declare const E2EModelDayBudgetRequestSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    stage: z.ZodLiteral<"reserve">;
    groupRunId: z.ZodString;
    inputTokens: z.ZodNumber;
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-budget/v1">;
    reservationId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    stage: z.ZodLiteral<"settle">;
    actualInputTokens: z.ZodNumber;
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-budget/v1">;
    reservationId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    stage: z.ZodLiteral<"release">;
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-budget/v1">;
    reservationId: z.ZodString;
}, z.core.$strict>], "stage">;
export type E2EModelDayBudgetRequest = z.infer<typeof E2EModelDayBudgetRequestSchema>;
export declare const E2EModelDayBudgetResponseSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"rovara-e2e-model-budget/v1">;
    reservationId: z.ZodString;
    status: z.ZodEnum<{
        settled: "settled";
        reserved: "reserved";
        exhausted: "exhausted";
        released: "released";
    }>;
}, z.core.$strict>;
export type E2EModelDayBudgetResponse = z.infer<typeof E2EModelDayBudgetResponseSchema>;
/**
 * The feature a worker lists when it compiles the groups of a route-pinned round that have no agent step under `E2E_MODEL_FREE_LIMITS` (the normal time limits; evaluation fix RUN-1,
 * Ruling DV). An older worker compiles them under the 60 s / 10 s limits and refuses such an admission after compute was spent, so the dispatcher hands one only to a worker that lists this.
 * It is in `WORKER_INVOCATION_FEATURES`, so every worker of this image advertises it and `test-deploy --check` reports it missing on a runner qualified before it.
 */
export declare const E2E_MODEL_FREE_LIMITS_FEATURE: "task.workflowE2EModelFreeLimits.v1";
/**
 * The limits of a round that runs no model call: the normal time and action limits (`E2E_DEFAULT_LIMITS` in e2e.ts: run 600 s, startup 60 s, preparation 180 s, case 90 s, 30
 * actions per case), with model budgets of the least a limit may be (1 request, 1 input token, 1 output token), because such a round makes no model call. A setup that pins no
 * route keeps these as its policy limits; a project that pinned a route has policy limits sized for agent steps (`e2eAgentRoutePolicyLimits`), and a round or a group that has
 * no agent step runs under no more than these instead. (The values are written out here because e2e.ts imports this module; a test pins them to `E2E_DEFAULT_LIMITS`.)
 *
 * Before the evaluation fix RUN-1 these were 60 s for the whole run (including the image pull, `npm ci`, the build and the app start) and 10 s per case, which no ordinary
 * app builds in: see `E2E_MODEL_FREE_LIMITS_BEFORE_RUN_1`.
 */
export declare const E2E_MODEL_FREE_LIMITS: E2ELimits;
/**
 * The model-free limits as they were before the evaluation fix RUN-1. Admissions written by that control plane carry round limits and shard timeouts derived from them, and a
 * worker's validator still accepts those (`e2eEffectiveRoundLimitsBeforeRun1`). Nothing new is written with them.
 */
export declare const E2E_MODEL_FREE_LIMITS_BEFORE_RUN_1: E2ELimits;
/** The limits a round or group runs under: the policy's when it uses the model, else no larger than the model-free limits (each limit the smaller of the two). */
export declare function e2eEffectiveRoundLimits(policy: E2ELimits, usesModel: boolean): E2ELimits;
/** `e2eEffectiveRoundLimits` as it was before RUN-1, for validating an admission an earlier control plane wrote (and for the built-in qualification probes, whose plans are pinned). */
export declare function e2eEffectiveRoundLimitsBeforeRun1(policy: E2ELimits, usesModel: boolean): E2ELimits;
/** The shortest local part of an account email that is scanned for and redacted on its own. A shorter one would match too much ordinary text. */
export declare const E2E_SCANNABLE_LOCAL_PART_MIN_LENGTH = 8;
/**
 * The part of an account email before the `@` that the model channel's credential scan (the worker) and the executor's redactor look for on its own, or null when it is not
 * worth scanning for: shorter than 8 characters, or a plain word made of letters only (`support`, `administrator`), which is ordinary page text. The host's generated accounts
 * (`rovara-<profile>-<hex>`) are returned. The full email is always scanned for; this decides only the local part, and both sides call it, so they agree.
 */
export declare function e2eScannableEmailLocalPart(email: string): string | null;
