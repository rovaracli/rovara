import { z } from "zod";
import { type DiagnosisProposal } from "./live-interaction.js";
/** `GET /v1/dev/tasks/<id>/diagnosis`: the error the task shows now, whether a diagnosis is offered for it (and why not), and the diagnosis that is open or was answered for it. */
export declare const TaskDiagnosisViewSchema: z.ZodObject<{
    errorRef: z.ZodOptional<z.ZodObject<{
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
    }, z.core.$strict>>;
    offered: z.ZodBoolean;
    why: z.ZodOptional<z.ZodString>;
    diagnosis: z.ZodNullable<z.ZodObject<{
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
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TaskDiagnosisView = z.infer<typeof TaskDiagnosisViewSchema>;
export declare const TaskDiagnosisViewReaderSchema: z.ZodType<{
    offered: boolean;
    diagnosis: ({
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
    }) | null;
    errorRef?: ({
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
    }) | undefined;
    why?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    offered: boolean;
    diagnosis: ({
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
    }) | null;
    errorRef?: ({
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
    }) | undefined;
    why?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
/**
 * One proposal as one plain line, the same words everywhere it is shown (the page, the CLI, the MCP tool). The words after the colon are a model's: a reader shows them as plain text, never as a link or an instruction.
 * `unknown` is a kind a newer server sent.
 */
export declare function diagnosisProposalLine(proposal: DiagnosisProposal | {
    kind: "unknown";
}): string;
