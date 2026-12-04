import { z } from "zod";
export declare const DESIGN_REVIEW_COMPANY_PATH = "/v1/app/org/design-review";
/** The stricter-only lock a company holds on every project's design review. Every field is optional: an absent field locks nothing. */
export declare const DesignReviewCompanyLockSchema: z.ZodObject<{
    tierAtLeast: z.ZodOptional<z.ZodEnum<{
        standard: "standard";
        light: "light";
        thorough: "thorough";
    }>>;
    allowSkip: z.ZodOptional<z.ZodLiteral<false>>;
    capCeilingUsd: z.ZodOptional<z.ZodNumber>;
    approverGroupId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type DesignReviewCompanyLock = z.infer<typeof DesignReviewCompanyLockSchema>;
export declare const DesignReviewCompanyStateSchema: z.ZodObject<{
    revision: z.ZodNumber;
    allowed: z.ZodBoolean;
    lock: z.ZodObject<{
        tierAtLeast: z.ZodOptional<z.ZodEnum<{
            standard: "standard";
            light: "light";
            thorough: "thorough";
        }>>;
        allowSkip: z.ZodOptional<z.ZodLiteral<false>>;
        capCeilingUsd: z.ZodOptional<z.ZodNumber>;
        approverGroupId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    unreadable: z.ZodBoolean;
    groups: z.ZodOptional<z.ZodBoolean>;
    pending: z.ZodOptional<z.ZodObject<{
        changeId: z.ZodString;
        kind: z.ZodEnum<{
            allowed: "allowed";
            lock: "lock";
        }>;
        proposedByYou: z.ZodBoolean;
        expiresAt: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type DesignReviewCompanyState = z.infer<typeof DesignReviewCompanyStateSchema>;
export declare const DesignReviewCompanyStateReaderSchema: z.ZodType<{
    revision: number;
    allowed: boolean;
    lock: {
        tierAtLeast?: "unknown" | "standard" | "light" | "thorough" | undefined;
        allowSkip?: false | undefined;
        capCeilingUsd?: number | undefined;
        approverGroupId?: string | undefined;
    } & {
        [other: string]: unknown;
    };
    unreadable: boolean;
    groups?: boolean | undefined;
    pending?: ({
        changeId: string;
        kind: "unknown" | "allowed" | "lock";
        proposedByYou: boolean;
        expiresAt: string;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    revision: number;
    allowed: boolean;
    lock: {
        tierAtLeast?: "unknown" | "standard" | "light" | "thorough" | undefined;
        allowSkip?: false | undefined;
        capCeilingUsd?: number | undefined;
        approverGroupId?: string | undefined;
    } & {
        [other: string]: unknown;
    };
    unreadable: boolean;
    groups?: boolean | undefined;
    pending?: ({
        changeId: string;
        kind: "unknown" | "allowed" | "lock";
        proposedByYou: boolean;
        expiresAt: string;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const DesignReviewCompanyBodySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"save">;
    expectedRevision: z.ZodNumber;
    lock: z.ZodObject<{
        tierAtLeast: z.ZodOptional<z.ZodEnum<{
            standard: "standard";
            light: "light";
            thorough: "thorough";
        }>>;
        allowSkip: z.ZodOptional<z.ZodLiteral<false>>;
        capCeilingUsd: z.ZodOptional<z.ZodNumber>;
        approverGroupId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"allow">;
    expectedRevision: z.ZodNumber;
    allowed: z.ZodBoolean;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"approve">;
    changeId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"cancel">;
    changeId: z.ZodString;
}, z.core.$strict>], "action">;
export type DesignReviewCompanyBody = z.infer<typeof DesignReviewCompanyBodySchema>;
/** 200 `applied`, or 202 `needs_approval` (allowing design review, or loosening the rules, waits for a different admin). */
export declare const DesignReviewCompanyAnswerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    revision: z.ZodNumber;
    allowed: z.ZodBoolean;
    lock: z.ZodObject<{
        tierAtLeast: z.ZodOptional<z.ZodEnum<{
            standard: "standard";
            light: "light";
            thorough: "thorough";
        }>>;
        allowSkip: z.ZodOptional<z.ZodLiteral<false>>;
        capCeilingUsd: z.ZodOptional<z.ZodNumber>;
        approverGroupId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    unreadable: z.ZodBoolean;
    groups: z.ZodOptional<z.ZodBoolean>;
    pending: z.ZodOptional<z.ZodObject<{
        changeId: z.ZodString;
        kind: z.ZodEnum<{
            allowed: "allowed";
            lock: "lock";
        }>;
        proposedByYou: z.ZodBoolean;
        expiresAt: z.ZodString;
    }, z.core.$strict>>;
    status: z.ZodLiteral<"applied">;
}, z.core.$strict>, z.ZodObject<{
    revision: z.ZodNumber;
    allowed: z.ZodBoolean;
    lock: z.ZodObject<{
        tierAtLeast: z.ZodOptional<z.ZodEnum<{
            standard: "standard";
            light: "light";
            thorough: "thorough";
        }>>;
        allowSkip: z.ZodOptional<z.ZodLiteral<false>>;
        capCeilingUsd: z.ZodOptional<z.ZodNumber>;
        approverGroupId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    unreadable: z.ZodBoolean;
    groups: z.ZodOptional<z.ZodBoolean>;
    pending: z.ZodOptional<z.ZodObject<{
        changeId: z.ZodString;
        kind: z.ZodEnum<{
            allowed: "allowed";
            lock: "lock";
        }>;
        proposedByYou: z.ZodBoolean;
        expiresAt: z.ZodString;
    }, z.core.$strict>>;
    status: z.ZodLiteral<"needs_approval">;
    changeId: z.ZodString;
}, z.core.$strict>], "status">;
export declare const DesignReviewCompanyAnswerReaderSchema: z.ZodType<({
    revision: number;
    allowed: boolean;
    lock: {
        tierAtLeast?: "unknown" | "standard" | "light" | "thorough" | undefined;
        allowSkip?: false | undefined;
        capCeilingUsd?: number | undefined;
        approverGroupId?: string | undefined;
    } & {
        [other: string]: unknown;
    };
    unreadable: boolean;
    status: "unknown" | "applied";
    groups?: boolean | undefined;
    pending?: ({
        changeId: string;
        kind: "unknown" | "allowed" | "lock";
        proposedByYou: boolean;
        expiresAt: string;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}) | ({
    revision: number;
    allowed: boolean;
    lock: {
        tierAtLeast?: "unknown" | "standard" | "light" | "thorough" | undefined;
        allowSkip?: false | undefined;
        capCeilingUsd?: number | undefined;
        approverGroupId?: string | undefined;
    } & {
        [other: string]: unknown;
    };
    unreadable: boolean;
    status: "unknown" | "needs_approval";
    changeId: string;
    groups?: boolean | undefined;
    pending?: ({
        changeId: string;
        kind: "unknown" | "allowed" | "lock";
        proposedByYou: boolean;
        expiresAt: string;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}), unknown, z.core.$ZodTypeInternals<({
    revision: number;
    allowed: boolean;
    lock: {
        tierAtLeast?: "unknown" | "standard" | "light" | "thorough" | undefined;
        allowSkip?: false | undefined;
        capCeilingUsd?: number | undefined;
        approverGroupId?: string | undefined;
    } & {
        [other: string]: unknown;
    };
    unreadable: boolean;
    status: "unknown" | "applied";
    groups?: boolean | undefined;
    pending?: ({
        changeId: string;
        kind: "unknown" | "allowed" | "lock";
        proposedByYou: boolean;
        expiresAt: string;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}) | ({
    revision: number;
    allowed: boolean;
    lock: {
        tierAtLeast?: "unknown" | "standard" | "light" | "thorough" | undefined;
        allowSkip?: false | undefined;
        capCeilingUsd?: number | undefined;
        approverGroupId?: string | undefined;
    } & {
        [other: string]: unknown;
    };
    unreadable: boolean;
    status: "unknown" | "needs_approval";
    changeId: string;
    groups?: boolean | undefined;
    pending?: ({
        changeId: string;
        kind: "unknown" | "allowed" | "lock";
        proposedByYou: boolean;
        expiresAt: string;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}), unknown>>;
