import { z } from "zod";
export declare const ReviewedProjectRestoreBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedOrgId: z.ZodOptional<z.ZodString>;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    acknowledgeNewWorkAllowed: z.ZodLiteral<true>;
}, z.core.$strict>;
/** Guided onboarding PR 16: what restoring does (optional: Cloud's old reader strips it). The project takes new work again, from its linked Slack channels too. */
export declare const ReviewedProjectRestoreImpactSchema: z.ZodObject<{
    allowsNewWork: z.ZodLiteral<true>;
    linkedSlackChannels: z.ZodNumber;
}, z.core.$strict>;
export declare const ReviewedProjectRestorePreviewSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    status: z.ZodEnum<{
        active: "active";
        archived: "archived";
    }>;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    expectedProjectIncarnation: z.ZodOptional<z.ZodNumber>;
    checkedAt: z.ZodString;
    prerequisites: z.ZodEnum<{
        checked: "checked";
        not_required: "not_required";
    }>;
    access: z.ZodObject<{
        actions: z.ZodArray<z.ZodLiteral<"restore">>;
    }, z.core.$strict>;
    impact: z.ZodOptional<z.ZodObject<{
        allowsNewWork: z.ZodLiteral<true>;
        linkedSlackChannels: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const ReviewedProjectRestoreOutcomeSchema: z.ZodObject<{
    receipt: z.ZodObject<{
        project: z.ZodString;
        status: z.ZodLiteral<"active">;
        revision: z.ZodNumber;
        projectRevision: z.ZodNumber;
        restoredAt: z.ZodString;
        egressReconciliation: z.ZodLiteral<"pending">;
    }, z.core.$strict>;
    replayed: z.ZodBoolean;
    current: z.ZodObject<{
        orgId: z.ZodString;
        project: z.ZodString;
        status: z.ZodEnum<{
            active: "active";
            archived: "archived";
        }>;
        expectedRevision: z.ZodNumber;
        expectedProjectRevision: z.ZodNumber;
        expectedProjectIncarnation: z.ZodOptional<z.ZodNumber>;
        checkedAt: z.ZodString;
        prerequisites: z.ZodEnum<{
            checked: "checked";
            not_required: "not_required";
        }>;
        access: z.ZodObject<{
            actions: z.ZodArray<z.ZodLiteral<"restore">>;
        }, z.core.$strict>;
        impact: z.ZodOptional<z.ZodObject<{
            allowsNewWork: z.ZodLiteral<true>;
            linkedSlackChannels: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    effects: z.ZodObject<{
        egress: z.ZodEnum<{
            pending: "pending";
            synchronized: "synchronized";
            not_attempted: "not_attempted";
        }>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type ReviewedProjectRestorePreview = z.infer<typeof ReviewedProjectRestorePreviewSchema>;
export type ReviewedProjectRestoreOutcome = z.infer<typeof ReviewedProjectRestoreOutcomeSchema>;
export declare const ReviewedProjectRestorePreviewReaderSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    status: z.ZodEnum<{
        active: "active";
        archived: "archived";
    }>;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    expectedProjectIncarnation: z.ZodOptional<z.ZodNumber>;
    checkedAt: z.ZodString;
    prerequisites: z.ZodEnum<{
        checked: "checked";
        not_required: "not_required";
    }>;
    access: z.ZodObject<{
        actions: z.ZodArray<z.ZodLiteral<"restore">>;
    }, z.core.$strict>;
    impact: z.ZodOptional<z.ZodObject<{
        allowsNewWork: z.ZodLiteral<true>;
        linkedSlackChannels: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strip>;
export declare const ReviewedProjectRestoreOutcomeReaderSchema: z.ZodObject<{
    receipt: z.ZodObject<{
        project: z.ZodString;
        status: z.ZodLiteral<"active">;
        revision: z.ZodNumber;
        projectRevision: z.ZodNumber;
        restoredAt: z.ZodString;
        egressReconciliation: z.ZodLiteral<"pending">;
    }, z.core.$strict>;
    replayed: z.ZodBoolean;
    current: z.ZodObject<{
        orgId: z.ZodString;
        project: z.ZodString;
        status: z.ZodEnum<{
            active: "active";
            archived: "archived";
        }>;
        expectedRevision: z.ZodNumber;
        expectedProjectRevision: z.ZodNumber;
        expectedProjectIncarnation: z.ZodOptional<z.ZodNumber>;
        checkedAt: z.ZodString;
        prerequisites: z.ZodEnum<{
            checked: "checked";
            not_required: "not_required";
        }>;
        access: z.ZodObject<{
            actions: z.ZodArray<z.ZodLiteral<"restore">>;
        }, z.core.$strict>;
        impact: z.ZodOptional<z.ZodObject<{
            allowsNewWork: z.ZodLiteral<true>;
            linkedSlackChannels: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    effects: z.ZodObject<{
        egress: z.ZodEnum<{
            pending: "pending";
            synchronized: "synchronized";
            not_attempted: "not_attempted";
        }>;
    }, z.core.$strict>;
}, z.core.$strip>;
