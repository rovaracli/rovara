import { z } from "zod";
/** The views the directory offers. `all` (every agent in the company) is the default; the hosted route serves them to a company owner or administrator only. */
export declare const AgentScopeSchema: z.ZodEnum<{
    builtin: "builtin";
    all: "all";
    shared: "shared";
    mine: "mine";
}>;
export type AgentScope = z.infer<typeof AgentScopeSchema>;
export declare const AgentDeveloperRefSchema: z.ZodObject<{
    developerId: z.ZodString;
}, z.core.$strict>;
export declare const AgentViewSchema: z.ZodObject<{
    agentId: z.ZodUnion<readonly [z.ZodEnum<{
        "rovara-code": "rovara-code";
        "ticket-triage": "ticket-triage";
        "root-cause-analyst": "root-cause-analyst";
        "code-reviewer": "code-reviewer";
        "deploy-reviewer": "deploy-reviewer";
        "service-reviewer": "service-reviewer";
    }>, z.ZodString]>;
    name: z.ZodString;
    description: z.ZodString;
    builtin: z.ZodBoolean;
    access: z.ZodEnum<{
        view: "view";
        none: "none";
        use: "use";
        edit: "edit";
        manage: "manage";
    }>;
    status: z.ZodEnum<{
        active: "active";
        archived: "archived";
    }>;
    owner: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"member">;
        developerId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project">;
        project: z.ZodString;
    }, z.core.$strict>], "kind">>;
    accountable: z.ZodOptional<z.ZodObject<{
        developerId: z.ZodString;
    }, z.core.$strict>>;
    currentVersion: z.ZodOptional<z.ZodNumber>;
    pinnedVersion: z.ZodOptional<z.ZodNumber>;
    latestVersion: z.ZodNumber;
    draftRevision: z.ZodOptional<z.ZodNumber>;
    monthlyBudgetUsd: z.ZodOptional<z.ZodNumber>;
    maxPerRunUsd: z.ZodOptional<z.ZodNumber>;
    createdBy: z.ZodOptional<z.ZodString>;
    createdAt: z.ZodOptional<z.ZodString>;
    updatedAt: z.ZodOptional<z.ZodString>;
    disabled: z.ZodOptional<z.ZodBoolean>;
    needsLaterConnectors: z.ZodOptional<z.ZodString>;
    extends: z.ZodOptional<z.ZodObject<{
        agentId: z.ZodUnion<readonly [z.ZodEnum<{
            "rovara-code": "rovara-code";
            "ticket-triage": "ticket-triage";
            "root-cause-analyst": "root-cause-analyst";
            "code-reviewer": "code-reviewer";
            "deploy-reviewer": "deploy-reviewer";
            "service-reviewer": "service-reviewer";
        }>, z.ZodString]>;
        version: z.ZodNumber;
    }, z.core.$strict>>;
    updateAvailable: z.ZodOptional<z.ZodObject<{
        from: z.ZodNumber;
        to: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AgentView = z.infer<typeof AgentViewSchema>;
export declare const AgentDirectoryResponseSchema: z.ZodObject<{
    agents: z.ZodArray<z.ZodObject<{
        agentId: z.ZodUnion<readonly [z.ZodEnum<{
            "rovara-code": "rovara-code";
            "ticket-triage": "ticket-triage";
            "root-cause-analyst": "root-cause-analyst";
            "code-reviewer": "code-reviewer";
            "deploy-reviewer": "deploy-reviewer";
            "service-reviewer": "service-reviewer";
        }>, z.ZodString]>;
        name: z.ZodString;
        description: z.ZodString;
        builtin: z.ZodBoolean;
        access: z.ZodEnum<{
            view: "view";
            none: "none";
            use: "use";
            edit: "edit";
            manage: "manage";
        }>;
        status: z.ZodEnum<{
            active: "active";
            archived: "archived";
        }>;
        owner: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"member">;
            developerId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"project">;
            project: z.ZodString;
        }, z.core.$strict>], "kind">>;
        accountable: z.ZodOptional<z.ZodObject<{
            developerId: z.ZodString;
        }, z.core.$strict>>;
        currentVersion: z.ZodOptional<z.ZodNumber>;
        pinnedVersion: z.ZodOptional<z.ZodNumber>;
        latestVersion: z.ZodNumber;
        draftRevision: z.ZodOptional<z.ZodNumber>;
        monthlyBudgetUsd: z.ZodOptional<z.ZodNumber>;
        maxPerRunUsd: z.ZodOptional<z.ZodNumber>;
        createdBy: z.ZodOptional<z.ZodString>;
        createdAt: z.ZodOptional<z.ZodString>;
        updatedAt: z.ZodOptional<z.ZodString>;
        disabled: z.ZodOptional<z.ZodBoolean>;
        needsLaterConnectors: z.ZodOptional<z.ZodString>;
        extends: z.ZodOptional<z.ZodObject<{
            agentId: z.ZodUnion<readonly [z.ZodEnum<{
                "rovara-code": "rovara-code";
                "ticket-triage": "ticket-triage";
                "root-cause-analyst": "root-cause-analyst";
                "code-reviewer": "code-reviewer";
                "deploy-reviewer": "deploy-reviewer";
                "service-reviewer": "service-reviewer";
            }>, z.ZodString]>;
            version: z.ZodNumber;
        }, z.core.$strict>>;
        updateAvailable: z.ZodOptional<z.ZodObject<{
            from: z.ZodNumber;
            to: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type AgentDirectoryResponse = z.infer<typeof AgentDirectoryResponseSchema>;
