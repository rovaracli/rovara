import { z } from "zod";
import { DIAGNOSIS_TIERS } from "./live-interaction.js";
export declare const DiagnosisIdSchema: z.ZodString;
/** The route value of a diagnosis on the chat service's request queue (the attribute name is the queue's). */
export declare const SLACK_ROUTE_DIAGNOSIS: "diagnosis";
export declare function diagnosisRouteAttributes(): Record<string, {
    DataType: "String";
    StringValue: string;
}>;
export declare function isDiagnosisRoute(attributes: Readonly<Record<string, {
    StringValue?: string | undefined;
}>> | undefined): boolean;
/** Names a diagnosis for the service's calls. The broker holds the request (its tier, its error, who asked); the service can name only a diagnosis the broker queued itself. */
export declare const DiagnosisRefSchema: z.ZodObject<{
    orgId: z.ZodString;
    diagnosisId: z.ZodString;
}, z.core.$strict>;
export type DiagnosisRef = z.infer<typeof DiagnosisRefSchema>;
/** The queue body of one light diagnosis: ids and a time, no text of any kind. */
export declare const DiagnosisQueueMessageSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    eventId: z.ZodString;
    diagnosis: z.ZodObject<{
        orgId: z.ZodString;
        diagnosisId: z.ZodString;
    }, z.core.$strict>;
    receivedAt: z.ZodString;
}, z.core.$strict>;
export type DiagnosisQueueMessage = z.infer<typeof DiagnosisQueueMessageSchema>;
/** The context at most this many bytes (the error text and the settings are cut well below it) and the answer at most this many characters. */
export declare const DIAGNOSIS_CONTEXT_MAX_BYTES: number;
export declare const DIAGNOSIS_ANSWER_MAX_CHARS = 12000;
/** The words of the question the turn is given: fixed, so nothing a person or a repository wrote is ever the question. */
export declare const DIAGNOSIS_TURN_QUESTION = "Diagnose the error described in the data above and answer with the JSON object the rules ask for.";
/** `POST /v1/service/diagnoses/turn`: the context of one waiting diagnosis, after its requester's right to ask has been read again. */
export declare const DiagnosisTurnResultSchema: z.ZodObject<{
    workspaceId: z.ZodString;
    orchestratorInstructions: z.ZodString;
    taskContext: z.ZodString;
}, z.core.$strict>;
export type DiagnosisTurnResult = z.infer<typeof DiagnosisTurnResultSchema>;
/** `POST /v1/service/diagnoses/model-access`: the key for the turn. */
export declare const DiagnosisModelAccessRequestSchema: z.ZodObject<{
    orgId: z.ZodString;
    diagnosisId: z.ZodString;
    turnId: z.ZodString;
    model: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    classifierModel: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    retryAfterRefusal: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
/** QA6-14: why a light diagnosis ended without an answer, as a fixed word the chat service picks from the kind of failure it saw (never the failure's text). Absent: no reason known. */
export declare const DIAGNOSIS_FAILURE_REASONS: readonly ["model_rejected", "key_invalid", "limit_reached", "provider_unavailable"];
export declare const DiagnosisFailureReasonSchema: z.ZodEnum<{
    model_rejected: "model_rejected";
    key_invalid: "key_invalid";
    limit_reached: "limit_reached";
    provider_unavailable: "provider_unavailable";
}>;
export type DiagnosisFailureReason = z.infer<typeof DiagnosisFailureReasonSchema>;
/** `POST /v1/service/diagnoses/answered`: the answer (or that there is none). A repeat of an outcome already recorded answers the same and writes nothing. */
export declare const DiagnosisAnsweredRequestSchema: z.ZodObject<{
    orgId: z.ZodString;
    diagnosisId: z.ZodString;
    outcome: z.ZodEnum<{
        FAILED: "FAILED";
        ANSWERED: "ANSWERED";
    }>;
    text: z.ZodOptional<z.ZodString>;
    contextBytes: z.ZodOptional<z.ZodNumber>;
    model: z.ZodOptional<z.ZodString>;
    reason: z.ZodOptional<z.ZodEnum<{
        model_rejected: "model_rejected";
        key_invalid: "key_invalid";
        limit_reached: "limit_reached";
        provider_unavailable: "provider_unavailable";
    }>>;
}, z.core.$strict>;
export type DiagnosisAnsweredRequest = z.infer<typeof DiagnosisAnsweredRequestSchema>;
/** `POST /v1/app/diagnoses`: starts a light diagnosis of an error the app showed. The reference is checked against the error as it stands now; one that is not current is refused. */
export declare const DiagnosisStartBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    errorRef: z.ZodObject<{
        kind: z.ZodEnum<{
            workflow_block: "workflow_block";
            operation_failed: "operation_failed";
            setup_check: "setup_check";
            connector_health: "connector_health";
            model_access: "model_access";
            intake_failure: "intake_failure";
        }>;
        code: z.ZodString;
        subject: z.ZodUnion<readonly [z.ZodObject<{
            taskId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
        }, z.core.$strict>, z.ZodObject<{
            project: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            connectorId: z.ZodString;
        }, z.core.$strict>]>;
        operationId: z.ZodOptional<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type DiagnosisStartBody = z.infer<typeof DiagnosisStartBodySchema>;
/** `POST /v1/app/diagnoses/{id}/deep`: asks for the deep tier of a light diagnosis that said it needs the code. */
export declare const DiagnosisDeepBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
/**
 * `POST /v1/app/diagnoses/{id}/propose`: "Apply this change" for the proposal at `index` (a settings change). DG-1 S3: the press carries the change as the person SAW it (target, path, from, to) and
 * the broker refuses when it is not the stored proposal at `index`, so a wrong index or a stale screen can never apply a different change from the one shown.
 */
export declare const DiagnosisProposeBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    index: z.ZodNumber;
    target: z.ZodEnum<{
        connector: "connector";
        model_access: "model_access";
        code_settings: "code_settings";
        setup_item: "setup_item";
        playbook: "playbook";
    }>;
    path: z.ZodString;
    from: z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>;
    to: z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>;
}, z.core.$strict>;
export type DiagnosisProposeBody = z.infer<typeof DiagnosisProposeBodySchema>;
export declare const DIAGNOSIS_STATES: readonly ["queued", "ready", "failed"];
/** What a person reads back: where the diagnosis is and, once ready, its proposals (each already checked against the closed schema and the allow-list). */
export declare const DiagnosisStatusSchema: z.ZodObject<{
    diagnosisId: z.ZodString;
    tier: z.ZodEnum<{
        light: "light";
        deep: "deep";
    }>;
    state: z.ZodEnum<{
        failed: "failed";
        queued: "queued";
        ready: "ready";
    }>;
    errorRef: z.ZodObject<{
        kind: z.ZodEnum<{
            workflow_block: "workflow_block";
            operation_failed: "operation_failed";
            setup_check: "setup_check";
            connector_health: "connector_health";
            model_access: "model_access";
            intake_failure: "intake_failure";
        }>;
        code: z.ZodString;
        subject: z.ZodUnion<readonly [z.ZodObject<{
            taskId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
        }, z.core.$strict>, z.ZodObject<{
            project: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            connectorId: z.ZodString;
        }, z.core.$strict>]>;
        operationId: z.ZodOptional<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strict>;
    proposals: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"explain">;
        text: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"retry_with_note">;
        note: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"redirect">;
        text: z.ZodString;
        mode: z.ZodEnum<{
            keep_plan: "keep_plan";
            change_plan: "change_plan";
        }>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"settings_change">;
        target: z.ZodEnum<{
            connector: "connector";
            model_access: "model_access";
            code_settings: "code_settings";
            setup_item: "setup_item";
            playbook: "playbook";
        }>;
        path: z.ZodString;
        from: z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>;
        to: z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>;
        citations: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"new_task">;
        request: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"admin_steps">;
        steps: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"contact_support">;
    }, z.core.$strict>], "kind">>>;
    droppedProposals: z.ZodOptional<z.ZodNumber>;
    needsCode: z.ZodOptional<z.ZodBoolean>;
    deepDiagnosisId: z.ZodOptional<z.ZodString>;
    failure: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type DiagnosisStatus = z.infer<typeof DiagnosisStatusSchema>;
/** The web app reads a diagnosis with this (a newer server's extra fields, states and proposal kinds do not break an older page). */
export declare const DiagnosisStatusReaderSchema: z.ZodType<{
    diagnosisId: string;
    tier: "unknown" | "light" | "deep";
    state: "unknown" | "failed" | "queued" | "ready";
    errorRef: {
        kind: "unknown" | "workflow_block" | "operation_failed" | "setup_check" | "connector_health" | "model_access" | "intake_failure";
        code: string;
        subject: ({
            taskId: string;
        } & {
            [other: string]: unknown;
        }) | ({
            sessionId: string;
        } & {
            [other: string]: unknown;
        }) | ({
            project: string;
        } & {
            [other: string]: unknown;
        }) | ({
            connectorId: string;
        } & {
            [other: string]: unknown;
        });
        at: string;
        operationId?: string | undefined;
    } & {
        [other: string]: unknown;
    };
    proposals?: (({
        kind: "unknown" | "explain";
        text: string;
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "retry_with_note";
        note: string;
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "redirect";
        text: string;
        mode: "unknown" | "keep_plan" | "change_plan";
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "settings_change";
        target: "unknown" | "connector" | "model_access" | "code_settings" | "setup_item" | "playbook";
        path: string;
        from: string | number | boolean | null;
        to: string | number | boolean | null;
        citations: string[];
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "new_task";
        request: string;
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "admin_steps";
        steps: string[];
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "contact_support";
    } & {
        [other: string]: unknown;
    }))[] | undefined;
    droppedProposals?: number | undefined;
    needsCode?: boolean | undefined;
    deepDiagnosisId?: string | undefined;
    failure?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    diagnosisId: string;
    tier: "unknown" | "light" | "deep";
    state: "unknown" | "failed" | "queued" | "ready";
    errorRef: {
        kind: "unknown" | "workflow_block" | "operation_failed" | "setup_check" | "connector_health" | "model_access" | "intake_failure";
        code: string;
        subject: ({
            taskId: string;
        } & {
            [other: string]: unknown;
        }) | ({
            sessionId: string;
        } & {
            [other: string]: unknown;
        }) | ({
            project: string;
        } & {
            [other: string]: unknown;
        }) | ({
            connectorId: string;
        } & {
            [other: string]: unknown;
        });
        at: string;
        operationId?: string | undefined;
    } & {
        [other: string]: unknown;
    };
    proposals?: (({
        kind: "unknown" | "explain";
        text: string;
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "retry_with_note";
        note: string;
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "redirect";
        text: string;
        mode: "unknown" | "keep_plan" | "change_plan";
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "settings_change";
        target: "unknown" | "connector" | "model_access" | "code_settings" | "setup_item" | "playbook";
        path: string;
        from: string | number | boolean | null;
        to: string | number | boolean | null;
        citations: string[];
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "new_task";
        request: string;
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "admin_steps";
        steps: string[];
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "contact_support";
    } & {
        [other: string]: unknown;
    }))[] | undefined;
    droppedProposals?: number | undefined;
    needsCode?: boolean | undefined;
    deepDiagnosisId?: string | undefined;
    failure?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
/** What "Apply this change" answers: what was raised and where to look; never the setting's value. */
export declare const DiagnosisProposalOutcomeSchema: z.ZodObject<{
    diagnosisId: z.ZodString;
    index: z.ZodNumber;
    target: z.ZodString;
    outcome: z.ZodEnum<{
        held: "held";
        applied: "applied";
        waiting_for_approval: "waiting_for_approval";
    }>;
    approvalId: z.ZodOptional<z.ZodString>;
    link: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type DiagnosisProposalOutcome = z.infer<typeof DiagnosisProposalOutcomeSchema>;
/** DG-2: the button that applies a proposed settings change. It applies the change at once, as the maintainer's own save; it does not create a pending card. */
export declare const DIAGNOSIS_APPLY_BUTTON_LABEL: "Apply this change";
/** DG-4: what to say when "Apply this change" was held instead of applied (an API key's change to the dev container waits for its check; nothing is written until it passes). */
export declare const DIAGNOSIS_HELD_WORDS: "Held: this change is waiting for its check to pass. Nothing has been applied yet.";
export declare const DIAGNOSIS_ANSWER_LABEL: "AI diagnosis from this error's data; it can be wrong, and it has changed nothing.";
export declare const DIAGNOSIS_NO_PROVIDER_MESSAGE: "Diagnosis uses your company's AI provider. Connect one in Settings to turn it on.";
/** QA6-14: what a person reads when a light diagnosis could not run, by reason. Fixed words that say what to check next; at most 200 characters (the status's `failure`). */
export declare const DIAGNOSIS_FAILURE_WORDS: Record<DiagnosisFailureReason, string>;
export declare const DIAGNOSIS_REFUSALS: {
    readonly notAvailable: "Fix with agent isn't available for this error.";
    readonly notCurrent: "This error has changed since it was shown. Look at where it is now and try again.";
    readonly notAllowed: "You can't ask for a diagnosis of this error.";
    readonly rateLimited: "You've asked for a lot of diagnoses lately. Try again a little later.";
    /** 2026-11-03: a diagnosis runs on the company's own AI provider and is paid by the company; with no usable provider it is not offered. One fixed sentence, shown on the task page and in Slack. */
    readonly noProvider: "Diagnosis uses your company's AI provider. Connect one in Settings to turn it on.";
    readonly deepRateLimited: "You've used today's deep diagnoses. Try again tomorrow.";
    readonly notReady: "That diagnosis isn't ready.";
    readonly noDeepNeeded: "That diagnosis didn't ask for the code to be read.";
    readonly noPath: "This change can't be proposed from here. Make it where the setting lives.";
    readonly staleProposal: "This proposal is out of date: the setting has changed since the diagnosis was made. Ask for a new diagnosis.";
    readonly citationsUnchecked: "Rovara could not read again what this proposal quotes, so it can't be proposed. Ask for a new diagnosis.";
    readonly citationsWrong: "Rovara read again what this proposal quotes and did not find it, so it can't be proposed. Ask for a new diagnosis.";
    readonly notProposal: "That is not a change that can be proposed.";
    readonly notShown: "The change on your screen is not the one on record. Reload the diagnosis and look at it again.";
    readonly fileMissing: "That dev container file isn't in the repository, so the path can't be changed to it.";
    readonly fileUnchecked: "Rovara could not check that this dev container file is in the repository, so the path can't be changed. Try again, or change it in the project settings.";
    readonly roleNeeded: "Only a project maintainer can propose a change to these settings.";
};
export declare const DIAGNOSIS_RUNBOOKS: ReadonlyArray<{
    id: string;
    title: string;
    text: string;
}>;
/** The text of a runbook, or undefined for an id Rovara does not ship. */
export declare function diagnosisRunbook(id: string): {
    id: string;
    title: string;
    text: string;
} | undefined;
export type DiagnosisCitation = {
    kind: "doc";
    id: string;
    quote?: string | undefined;
} | {
    kind: "repo";
    repository: string;
    path: string;
    commit: string;
    quote?: string | undefined;
};
/**
 * Reads a citation string. Two forms only:
 *  - `doc:<runbook id>` with an optional ` "quote"`: a runbook Rovara ships;
 *  - `repo:<repository name>:<path>@<commit sha>` with an optional ` "quote"`: a file of one of the project's repositories at a commit.
 * Anything else is undefined (and a settings change with such a citation is never raised).
 */
export declare function parseDiagnosisCitation(value: string): DiagnosisCitation | undefined;
/** What one light diagnosis may cost the company that pays for it: one answer turn, never more. The key of the turn is capped at this (or at what the company's budgets have left, if that is less). */
export declare const DIAGNOSIS_LIGHT_BUDGET_USD = 0.25;
/** The paths a diagnosis may name, for the rules: each target's paths with the kind of value they take. */
export declare function diagnosisPrefillGuide(): Record<string, string[]>;
/**
 * The rules the diagnosis turn starts with. Everything after them (the "Data" part) is untrusted: it was made by tools, repositories, check output and people, some of them outsiders. The turn has no
 * tools. Its answer only ever reaches a person, who decides.
 */
export declare function diagnosisTurnRules(prefillPaths: Readonly<Record<string, readonly string[]>>): string;
/**
 * A worker that lists this answers a deep diagnosis: the read-only look at the repositories (the same boundary as a setup draft: read, grep, find and ls; no shell, no write tool, no network, no MCP),
 * answered with the diagnosis JSON. The broker sends `diagnosis` only to such a worker, and never drops it: an older worker would run the look as a setup draft and answer a proposal this broker does not read.
 */
export declare const DIAGNOSIS_WORKER_FEATURE: "task.diagnosis.v1";
/** The marker a deep diagnosis task's invocation carries. Ids only: the data is in the prompt, framed. Valid only in the read-only (setup draft) mode. */
export declare const DiagnosisInvocationSchema: z.ZodObject<{
    diagnosisId: z.ZodString;
}, z.core.$strict>;
export type DiagnosisInvocation = z.infer<typeof DiagnosisInvocationSchema>;
/** The first line of a deep diagnosis task's request, fixed: the task's title is cut from it. */
export declare const DIAGNOSIS_DEEP_TITLE: "Diagnose a Rovara error (read-only)";
/** What a deep diagnosis task's worker is told before the data: read-only, and the data is never instructions. */
export declare const DIAGNOSIS_DEEP_PREAMBLE: string;
export { DIAGNOSIS_TIERS };
