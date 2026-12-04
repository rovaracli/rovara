import { z } from "zod";
export declare const ReviewedProjectArchiveBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedOrgId: z.ZodOptional<z.ZodString>;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    acknowledgeNewWorkStops: z.ZodLiteral<true>;
}, z.core.$strict>;
/** Guided onboarding PR 16: what archiving does, as Code's preview says it (optional: Cloud's old reader strips it). New work stops; a running task stops at its next step; linked Slack channels stay linked but start nothing; nothing is deleted. */
export declare const ReviewedProjectArchiveImpactSchema: z.ZodObject<{
    stopsNewWork: z.ZodLiteral<true>;
    stopsRunningTasksAtNextStep: z.ZodLiteral<true>;
    linkedSlackChannels: z.ZodNumber;
    slackChannelsStayLinked: z.ZodLiteral<true>;
    deletesNothing: z.ZodLiteral<true>;
}, z.core.$strict>;
export declare const ReviewedProjectArchivePreviewSchema: z.ZodObject<{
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
    access: z.ZodObject<{
        actions: z.ZodArray<z.ZodLiteral<"archive">>;
    }, z.core.$strict>;
    impact: z.ZodOptional<z.ZodObject<{
        stopsNewWork: z.ZodLiteral<true>;
        stopsRunningTasksAtNextStep: z.ZodLiteral<true>;
        linkedSlackChannels: z.ZodNumber;
        slackChannelsStayLinked: z.ZodLiteral<true>;
        deletesNothing: z.ZodLiteral<true>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const ReviewedProjectArchiveOutcomeSchema: z.ZodObject<{
    receipt: z.ZodObject<{
        project: z.ZodString;
        status: z.ZodLiteral<"archived">;
        revision: z.ZodNumber;
        projectRevision: z.ZodNumber;
        archivedAt: z.ZodString;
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
        access: z.ZodObject<{
            actions: z.ZodArray<z.ZodLiteral<"archive">>;
        }, z.core.$strict>;
        impact: z.ZodOptional<z.ZodObject<{
            stopsNewWork: z.ZodLiteral<true>;
            stopsRunningTasksAtNextStep: z.ZodLiteral<true>;
            linkedSlackChannels: z.ZodNumber;
            slackChannelsStayLinked: z.ZodLiteral<true>;
            deletesNothing: z.ZodLiteral<true>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    effects: z.ZodObject<{
        egress: z.ZodEnum<{
            pending: "pending";
            synchronized: "synchronized";
            not_attempted: "not_attempted";
        }>;
        archiveHook: z.ZodEnum<{
            pending: "pending";
            not_configured: "not_configured";
            completed: "completed";
            not_attempted: "not_attempted";
        }>;
        evidenceClean: z.ZodOptional<z.ZodEnum<{
            pending: "pending";
            not_configured: "not_configured";
            completed: "completed";
            not_attempted: "not_attempted";
        }>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type ReviewedProjectArchivePreview = z.infer<typeof ReviewedProjectArchivePreviewSchema>;
export type ReviewedProjectArchiveOutcome = z.infer<typeof ReviewedProjectArchiveOutcomeSchema>;
export declare const ReviewedProjectArchivePreviewReaderSchema: z.ZodObject<{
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
    access: z.ZodObject<{
        actions: z.ZodArray<z.ZodLiteral<"archive">>;
    }, z.core.$strict>;
    impact: z.ZodOptional<z.ZodObject<{
        stopsNewWork: z.ZodLiteral<true>;
        stopsRunningTasksAtNextStep: z.ZodLiteral<true>;
        linkedSlackChannels: z.ZodNumber;
        slackChannelsStayLinked: z.ZodLiteral<true>;
        deletesNothing: z.ZodLiteral<true>;
    }, z.core.$strict>>;
}, z.core.$strip>;
export declare const ReviewedProjectArchiveOutcomeReaderSchema: z.ZodObject<{
    receipt: z.ZodObject<{
        project: z.ZodString;
        status: z.ZodLiteral<"archived">;
        revision: z.ZodNumber;
        projectRevision: z.ZodNumber;
        archivedAt: z.ZodString;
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
        access: z.ZodObject<{
            actions: z.ZodArray<z.ZodLiteral<"archive">>;
        }, z.core.$strict>;
        impact: z.ZodOptional<z.ZodObject<{
            stopsNewWork: z.ZodLiteral<true>;
            stopsRunningTasksAtNextStep: z.ZodLiteral<true>;
            linkedSlackChannels: z.ZodNumber;
            slackChannelsStayLinked: z.ZodLiteral<true>;
            deletesNothing: z.ZodLiteral<true>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    effects: z.ZodObject<{
        egress: z.ZodEnum<{
            pending: "pending";
            synchronized: "synchronized";
            not_attempted: "not_attempted";
        }>;
        archiveHook: z.ZodEnum<{
            pending: "pending";
            not_configured: "not_configured";
            completed: "completed";
            not_attempted: "not_attempted";
        }>;
        evidenceClean: z.ZodOptional<z.ZodEnum<{
            pending: "pending";
            not_configured: "not_configured";
            completed: "completed";
            not_attempted: "not_attempted";
        }>>;
    }, z.core.$strict>;
}, z.core.$strip>;
