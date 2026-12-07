import { z } from "zod";
export declare const ReviewedSlackUnbindBodySchema: z.ZodObject<{
    expectedOrgId: z.ZodString;
    requestId: z.ZodString;
    teamId: z.ZodString;
    channelId: z.ZodString;
    expectedContextDigest: z.ZodString;
}, z.core.$strict>;
export declare const ProjectSlackInventorySchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    workspaces: z.ZodArray<z.ZodString>;
    bindings: z.ZodArray<z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strict>>;
    continuation: z.ZodNullable<z.ZodString>;
    limitReached: z.ZodBoolean;
    partial: z.ZodBoolean;
    inspected: z.ZodNumber;
    botMembership: z.ZodLiteral<"not_verified">;
}, z.core.$strict>;
export declare const ProjectSlackInventoryReaderSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    workspaces: z.ZodArray<z.ZodString>;
    bindings: z.ZodArray<z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strict>>;
    continuation: z.ZodNullable<z.ZodString>;
    limitReached: z.ZodBoolean;
    partial: z.ZodBoolean;
    inspected: z.ZodNumber;
    botMembership: z.ZodLiteral<"not_verified">;
}, z.core.$strip>;
export declare const ProjectSlackTargetSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    teamId: z.ZodString;
    channelId: z.ZodString;
    projectStatus: z.ZodEnum<{
        active: "active";
        archived: "archived";
    }>;
    state: z.ZodEnum<{
        unlinked: "unlinked";
        linked: "linked";
    }>;
    updatedAt: z.ZodOptional<z.ZodString>;
    contextDigest: z.ZodString;
    botMembership: z.ZodLiteral<"not_verified">;
}, z.core.$strict>;
export declare const ProjectSlackTargetReaderSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    teamId: z.ZodString;
    channelId: z.ZodString;
    projectStatus: z.ZodEnum<{
        active: "active";
        archived: "archived";
    }>;
    state: z.ZodEnum<{
        unlinked: "unlinked";
        linked: "linked";
    }>;
    updatedAt: z.ZodOptional<z.ZodString>;
    contextDigest: z.ZodString;
    botMembership: z.ZodLiteral<"not_verified">;
}, z.core.$strip>;
export declare const ProjectSlackReceiptSchema: z.ZodObject<{
    kind: z.ZodLiteral<"receipt">;
    orgId: z.ZodString;
    project: z.ZodString;
    receipt: z.ZodDiscriminatedUnion<[z.ZodObject<{
        requestId: z.ZodString;
        operation: z.ZodLiteral<"unbind">;
        outcome: z.ZodObject<{
            teamId: z.ZodString;
            channelId: z.ZodString;
            removed: z.ZodBoolean;
        }, z.core.$strict>;
        receiptExpiresAt: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        requestId: z.ZodString;
        operation: z.ZodLiteral<"bind">;
        outcome: z.ZodObject<{
            binding: z.ZodObject<{
                teamId: z.ZodString;
                channelId: z.ZodString;
                updatedAt: z.ZodString;
                projectName: z.ZodString;
            }, z.core.$strict>;
            changed: z.ZodBoolean;
        }, z.core.$strict>;
        receiptExpiresAt: z.ZodString;
    }, z.core.$strict>], "operation">;
}, z.core.$strict>;
export declare const ProjectSlackReceiptReaderSchema: z.ZodObject<{
    kind: z.ZodLiteral<"receipt">;
    orgId: z.ZodString;
    project: z.ZodString;
    receipt: z.ZodDiscriminatedUnion<[z.ZodObject<{
        requestId: z.ZodString;
        operation: z.ZodLiteral<"unbind">;
        outcome: z.ZodObject<{
            teamId: z.ZodString;
            channelId: z.ZodString;
            removed: z.ZodBoolean;
        }, z.core.$strict>;
        receiptExpiresAt: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        requestId: z.ZodString;
        operation: z.ZodLiteral<"bind">;
        outcome: z.ZodObject<{
            binding: z.ZodObject<{
                teamId: z.ZodString;
                channelId: z.ZodString;
                updatedAt: z.ZodString;
                projectName: z.ZodString;
            }, z.core.$strict>;
            changed: z.ZodBoolean;
        }, z.core.$strict>;
        receiptExpiresAt: z.ZodString;
    }, z.core.$strict>], "operation">;
}, z.core.$strip>;
export type ReviewedSlackUnbindBody = z.infer<typeof ReviewedSlackUnbindBodySchema>;
export type ProjectSlackTarget = z.infer<typeof ProjectSlackTargetSchema>;
export declare const ReviewedSlackProposeBodySchema: z.ZodObject<{
    expectedOrgId: z.ZodString;
    requestId: z.ZodString;
    teamId: z.ZodString;
    channelId: z.ZodString;
    expectedContextDigest: z.ZodString;
}, z.core.$strict>;
export declare const ReviewedSlackApproveBodySchema: z.ZodObject<{
    expectedOrgId: z.ZodString;
    requestId: z.ZodString;
}, z.core.$strict>;
export declare const ProjectSlackProposalViewSchema: z.ZodObject<{
    proposalId: z.ZodString;
    by: z.ZodString;
    teamId: z.ZodString;
    channelId: z.ZodString;
    state: z.ZodEnum<{
        pending: "pending";
        rejected: "rejected";
        applied: "applied";
        cancelled: "cancelled";
    }>;
    createdAt: z.ZodString;
    expiresAt: z.ZodString;
    mode: z.ZodOptional<z.ZodEnum<{
        second_person: "second_person";
        sole_owner_exception: "sole_owner_exception";
    }>>;
    decidedBy: z.ZodOptional<z.ZodString>;
    decidedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const ProjectSlackProposalSchema: z.ZodObject<{
    kind: z.ZodLiteral<"proposal">;
    orgId: z.ZodString;
    project: z.ZodString;
    proposal: z.ZodNullable<z.ZodObject<{
        proposalId: z.ZodString;
        by: z.ZodString;
        teamId: z.ZodString;
        channelId: z.ZodString;
        state: z.ZodEnum<{
            pending: "pending";
            rejected: "rejected";
            applied: "applied";
            cancelled: "cancelled";
        }>;
        createdAt: z.ZodString;
        expiresAt: z.ZodString;
        mode: z.ZodOptional<z.ZodEnum<{
            second_person: "second_person";
            sole_owner_exception: "sole_owner_exception";
        }>>;
        decidedBy: z.ZodOptional<z.ZodString>;
        decidedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const ProjectSlackProposalReaderSchema: z.ZodObject<{
    kind: z.ZodLiteral<"proposal">;
    orgId: z.ZodString;
    project: z.ZodString;
    proposal: z.ZodNullable<z.ZodObject<{
        proposalId: z.ZodString;
        by: z.ZodString;
        teamId: z.ZodString;
        channelId: z.ZodString;
        state: z.ZodEnum<{
            pending: "pending";
            rejected: "rejected";
            applied: "applied";
            cancelled: "cancelled";
        }>;
        createdAt: z.ZodString;
        expiresAt: z.ZodString;
        mode: z.ZodOptional<z.ZodEnum<{
            second_person: "second_person";
            sole_owner_exception: "sole_owner_exception";
        }>>;
        decidedBy: z.ZodOptional<z.ZodString>;
        decidedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strip>;
export declare const ReviewedSlackDecisionBodySchema: z.ZodObject<{
    expectedOrgId: z.ZodString;
    requestId: z.ZodString;
}, z.core.$strict>;
export declare const ProjectSlackDecisionSchema: z.ZodObject<{
    kind: z.ZodLiteral<"decision">;
    orgId: z.ZodString;
    project: z.ZodString;
    decision: z.ZodObject<{
        requestId: z.ZodString;
        proposalId: z.ZodString;
        state: z.ZodEnum<{
            rejected: "rejected";
            cancelled: "cancelled";
        }>;
        createdAt: z.ZodString;
        expiresAt: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export declare const ProjectSlackDecisionReaderSchema: z.ZodObject<{
    kind: z.ZodLiteral<"decision">;
    orgId: z.ZodString;
    project: z.ZodString;
    decision: z.ZodObject<{
        requestId: z.ZodString;
        proposalId: z.ZodString;
        state: z.ZodEnum<{
            rejected: "rejected";
            cancelled: "cancelled";
        }>;
        createdAt: z.ZodString;
        expiresAt: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strip>;
