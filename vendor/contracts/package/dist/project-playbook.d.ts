import { z } from "zod";
export declare const DefaultProcessSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"builtin">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"project_process">;
    agentId: z.ZodString;
}, z.core.$strict>], "kind">;
export type DefaultProcess = z.infer<typeof DefaultProcessSchema>;
export declare const ProjectPlaybookSchema: z.ZodObject<{
    revision: z.ZodNumber;
    defaultProcess: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"builtin">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project_process">;
        agentId: z.ZodString;
    }, z.core.$strict>], "kind">;
    designReview: z.ZodOptional<z.ZodObject<{
        mode: z.ZodEnum<{
            never: "never";
            auto: "auto";
            always: "always";
        }>;
        tier: z.ZodEnum<{
            light: "light";
            standard: "standard";
            thorough: "thorough";
        }>;
        allowSkip: z.ZodBoolean;
        capUsdPerTask: z.ZodNumber;
        highRiskApprover: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"maintainers">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"people">;
            memberIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"group">;
            groupId: z.ZodString;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ProjectPlaybook = z.infer<typeof ProjectPlaybookSchema>;
/** What a project with no playbook document has. */
export declare const DEFAULT_PROJECT_PLAYBOOK: ProjectPlaybook;
/** `PUT /v1/app/projects/{p}/playbook`: the revision the caller read and the default process to set. */
export declare const ProjectPlaybookBodySchema: z.ZodObject<{
    expectedRevision: z.ZodNumber;
    defaultProcess: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"builtin">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project_process">;
        agentId: z.ZodString;
    }, z.core.$strict>], "kind">;
    designReview: z.ZodOptional<z.ZodObject<{
        mode: z.ZodEnum<{
            never: "never";
            auto: "auto";
            always: "always";
        }>;
        tier: z.ZodEnum<{
            light: "light";
            standard: "standard";
            thorough: "thorough";
        }>;
        allowSkip: z.ZodBoolean;
        capUsdPerTask: z.ZodNumber;
        highRiskApprover: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"maintainers">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"people">;
            memberIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"group">;
            groupId: z.ZodString;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ProjectPlaybookBody = z.infer<typeof ProjectPlaybookBodySchema>;
/** The design review fields a company lock holds fixed (the project cannot change them). Names only, never values. */
export declare const DESIGN_REVIEW_LOCKED_FIELDS: readonly ["designReview.tier", "designReview.allowSkip", "designReview.capUsdPerTask", "designReview.highRiskApprover"];
export declare const DesignReviewLockedFieldSchema: z.ZodEnum<{
    "designReview.tier": "designReview.tier";
    "designReview.allowSkip": "designReview.allowSkip";
    "designReview.capUsdPerTask": "designReview.capUsdPerTask";
    "designReview.highRiskApprover": "designReview.highRiskApprover";
}>;
/**
 * `GET` and an applied `PUT` of a project's playbook. When the company has a design review lock, `playbook.designReview` is the setting HELD TO that lock (what the project really runs with, never a looser stored
 * value) and `designReviewLocked` names the fields the project cannot change. A lock that cannot be read shows the strictest setting with every field locked.
 */
export declare const ProjectPlaybookResponseSchema: z.ZodObject<{
    playbook: z.ZodObject<{
        revision: z.ZodNumber;
        defaultProcess: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"builtin">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"project_process">;
            agentId: z.ZodString;
        }, z.core.$strict>], "kind">;
        designReview: z.ZodOptional<z.ZodObject<{
            mode: z.ZodEnum<{
                never: "never";
                auto: "auto";
                always: "always";
            }>;
            tier: z.ZodEnum<{
                light: "light";
                standard: "standard";
                thorough: "thorough";
            }>;
            allowSkip: z.ZodBoolean;
            capUsdPerTask: z.ZodNumber;
            highRiskApprover: z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"maintainers">;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"people">;
                memberIds: z.ZodArray<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"group">;
                groupId: z.ZodString;
            }, z.core.$strict>], "kind">;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    designReviewLocked: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        "designReview.tier": "designReview.tier";
        "designReview.allowSkip": "designReview.allowSkip";
        "designReview.capUsdPerTask": "designReview.capUsdPerTask";
        "designReview.highRiskApprover": "designReview.highRiskApprover";
    }>>>;
    designReviewGroups: z.ZodOptional<z.ZodBoolean>;
    designReviewAllowed: z.ZodOptional<z.ZodBoolean>;
    designReviewUnreadable: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type ProjectPlaybookResponse = z.infer<typeof ProjectPlaybookResponseSchema>;
/** How a client reads that answer: the gateway's `requestId` beside the fields is kept, not refused (as `CodeSettingsResponseReaderSchema`). */
export declare const ProjectPlaybookResponseReaderSchema: z.ZodType<{
    playbook: {
        revision: number;
        defaultProcess: ({
            kind: "unknown" | "builtin";
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "project_process";
            agentId: string;
        } & {
            [other: string]: unknown;
        });
        designReview?: ({
            mode: "never" | "unknown" | "auto" | "always";
            tier: "unknown" | "light" | "standard" | "thorough";
            allowSkip: boolean;
            capUsdPerTask: number;
            highRiskApprover: ({
                kind: "unknown" | "maintainers";
            } & {
                [other: string]: unknown;
            }) | ({
                kind: "unknown" | "people";
                memberIds: string[];
            } & {
                [other: string]: unknown;
            }) | ({
                kind: "unknown" | "group";
                groupId: string;
            } & {
                [other: string]: unknown;
            });
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    };
    designReviewLocked?: ("unknown" | "designReview.tier" | "designReview.allowSkip" | "designReview.capUsdPerTask" | "designReview.highRiskApprover")[] | undefined;
    designReviewGroups?: boolean | undefined;
    designReviewAllowed?: boolean | undefined;
    designReviewUnreadable?: true | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    playbook: {
        revision: number;
        defaultProcess: ({
            kind: "unknown" | "builtin";
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "project_process";
            agentId: string;
        } & {
            [other: string]: unknown;
        });
        designReview?: ({
            mode: "never" | "unknown" | "auto" | "always";
            tier: "unknown" | "light" | "standard" | "thorough";
            allowSkip: boolean;
            capUsdPerTask: number;
            highRiskApprover: ({
                kind: "unknown" | "maintainers";
            } & {
                [other: string]: unknown;
            }) | ({
                kind: "unknown" | "people";
                memberIds: string[];
            } & {
                [other: string]: unknown;
            }) | ({
                kind: "unknown" | "group";
                groupId: string;
            } & {
                [other: string]: unknown;
            });
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    };
    designReviewLocked?: ("unknown" | "designReview.tier" | "designReview.allowSkip" | "designReview.capUsdPerTask" | "designReview.highRiskApprover")[] | undefined;
    designReviewGroups?: boolean | undefined;
    designReviewAllowed?: boolean | undefined;
    designReviewUnreadable?: true | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export type ProjectPlaybookResponseRead = z.output<typeof ProjectPlaybookResponseReaderSchema>;
/** What PLAYBOOK_STALE (409) says: the playbook changed since the caller read it. */
export declare const PLAYBOOK_STALE_MESSAGE = "Someone changed how this project works. Reload and try again.";
/** What PROCESS_UNAVAILABLE (400) says, whatever the reason: the process can't be set, or can't run, in this project. The process is never named. */
export declare const PROCESS_UNAVAILABLE_MESSAGE = "This project's process isn't available. Check that it is published and not archived.";
/** What PROCESS_UNAVAILABLE (400) says when work is started: the person starting it is not necessarily a maintainer, so it says who can fix it and where. */
/** What starting work answers (400 `CONFIG_INVALID`) when the start box's "Design first" is sent while design review is not available for the company. It does not say why. The page matches it to word its own refusal. */
export declare const DESIGN_FIRST_UNAVAILABLE_MESSAGE = "Design review isn't available right now.";
export declare const PROCESS_START_REFUSED_MESSAGE = "This project's way of working can't be used right now. A maintainer can fix it in How we work.";
