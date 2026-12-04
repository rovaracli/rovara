import { z } from "zod";
export declare const OrgServiceStatusSchema: z.ZodObject<{
    orgId: z.ZodString;
    source: z.ZodLiteral<"stored_runtime_qualification">;
    checkedAt: z.ZodString;
    configured: z.ZodBoolean;
    checks: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            api: "api";
            web: "web";
        }>;
        state: z.ZodEnum<{
            unknown: "unknown";
            unavailable: "unavailable";
            ready: "ready";
            parked: "parked";
        }>;
        observation: z.ZodEnum<{
            unknown: "unknown";
            expired: "expired";
            warning: "warning";
            qualified: "qualified";
        }>;
        reason: z.ZodEnum<{
            expired: "expired";
            unavailable: "unavailable";
            not_configured: "not_configured";
            not_ready: "not_ready";
            invalid_evidence: "invalid_evidence";
            qualified: "qualified";
            expiring: "expiring";
            not_observed: "not_observed";
        }>;
        expiresAt: z.ZodOptional<z.ZodString>;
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
    }, z.core.$strict>>;
    teamRecord: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            unknown: "unknown";
            ok: "ok";
            warn: "warn";
        }>;
        detail: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const OrgServiceStatusReaderSchema: z.ZodObject<{
    orgId: z.ZodString;
    source: z.ZodLiteral<"stored_runtime_qualification">;
    checkedAt: z.ZodString;
    configured: z.ZodBoolean;
    checks: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            api: "api";
            web: "web";
        }>;
        state: z.ZodEnum<{
            unknown: "unknown";
            unavailable: "unavailable";
            ready: "ready";
            parked: "parked";
        }>;
        observation: z.ZodEnum<{
            unknown: "unknown";
            expired: "expired";
            warning: "warning";
            qualified: "qualified";
        }>;
        reason: z.ZodEnum<{
            expired: "expired";
            unavailable: "unavailable";
            not_configured: "not_configured";
            not_ready: "not_ready";
            invalid_evidence: "invalid_evidence";
            qualified: "qualified";
            expiring: "expiring";
            not_observed: "not_observed";
        }>;
        expiresAt: z.ZodOptional<z.ZodString>;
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
    }, z.core.$strict>>;
    teamRecord: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            unknown: "unknown";
            ok: "ok";
            warn: "warn";
        }>;
        detail: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strip>;
export type OrgServiceStatus = z.infer<typeof OrgServiceStatusSchema>;
