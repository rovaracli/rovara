import { z } from "zod";
export declare const AGENT_NAME_MAX = 60;
export declare const AGENT_DESCRIPTION_MAX = 500;
export declare const BUILTIN_AGENT_IDS: readonly ["rovara-code", "ticket-triage", "root-cause-analyst", "code-reviewer", "deploy-reviewer", "service-reviewer"];
export type BuiltinAgentId = (typeof BUILTIN_AGENT_IDS)[number];
export declare const ROVARA_CODE_AGENT_ID: BuiltinAgentId;
export declare const PREFIXED_ID_BODY_LENGTH = 20;
export type IdPrefix = "agt" | "skl" | "spr" | "apr" | "src" | "con" | "chn" | "crn" | "ctr" | "ses" | "dvc" | "msg" | "stk";
export declare function prefixedIdPattern(prefix: IdPrefix): RegExp;
export declare const BuiltinAgentIdSchema: z.ZodEnum<{
    "rovara-code": "rovara-code";
    "ticket-triage": "ticket-triage";
    "root-cause-analyst": "root-cause-analyst";
    "code-reviewer": "code-reviewer";
    "deploy-reviewer": "deploy-reviewer";
    "service-reviewer": "service-reviewer";
}>;
export declare const AgentIdSchema: z.ZodUnion<readonly [z.ZodEnum<{
    "rovara-code": "rovara-code";
    "ticket-triage": "ticket-triage";
    "root-cause-analyst": "root-cause-analyst";
    "code-reviewer": "code-reviewer";
    "deploy-reviewer": "deploy-reviewer";
    "service-reviewer": "service-reviewer";
}>, z.ZodString]>;
export declare const SkillIdSchema: z.ZodString;
export declare const SpendRequestIdSchema: z.ZodString;
export declare const ApprovalIdSchema: z.ZodString;
/** `rovara` is Rovara's own models and `personal-chatgpt` a member's ChatGPT plan; every other source is a company's own. */
export declare const ModelSourceIdSchema: z.ZodUnion<readonly [z.ZodLiteral<"rovara">, z.ZodLiteral<"personal-chatgpt">, z.ZodString]>;
export type AgentId = z.infer<typeof AgentIdSchema>;
export declare function isBuiltinAgentId(agentId: string): agentId is BuiltinAgentId;
export declare const MemberOwnerSchema: z.ZodObject<{
    kind: z.ZodLiteral<"member">;
    developerId: z.ZodString;
}, z.core.$strict>;
export declare const ProjectOwnerSchema: z.ZodObject<{
    kind: z.ZodLiteral<"project">;
    project: z.ZodString;
}, z.core.$strict>;
/** Who owns an agent: one member, or a project (whose accountable maintainer answers for it). */
export declare const AgentOwnerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"member">;
    developerId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"project">;
    project: z.ZodString;
}, z.core.$strict>], "kind">;
/** Who an agent can be shared with: an owner variant, or everyone in the org. */
export declare const AgentPrincipalSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"member">;
    developerId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"project">;
    project: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"org">;
}, z.core.$strict>], "kind">;
export declare const AGENT_ACCESS_LEVELS: readonly ["none", "view", "use", "edit", "manage"];
export declare const AgentAccessLevelSchema: z.ZodEnum<{
    view: "view";
    none: "none";
    use: "use";
    edit: "edit";
    manage: "manage";
}>;
export type AgentAccessLevel = z.infer<typeof AgentAccessLevelSchema>;
/** Whether `level` grants everything `wanted` does; the levels are ordered `none` < `view` < `use` < `edit` < `manage`. */
export declare function atLeast(level: AgentAccessLevel, wanted: AgentAccessLevel): boolean;
/** How far an agent may act on its own: `suggest` proposes, `prepare` readies changes for a person, `run` carries them out. */
export declare const AutonomySchema: z.ZodEnum<{
    suggest: "suggest";
    prepare: "prepare";
    run: "run";
}>;
/** The agent an agent builds on, pinned to one published version. */
export declare const BaseRefSchema: z.ZodObject<{
    agentId: z.ZodUnion<readonly [z.ZodEnum<{
        "rovara-code": "rovara-code";
        "ticket-triage": "ticket-triage";
        "root-cause-analyst": "root-cause-analyst";
        "code-reviewer": "code-reviewer";
        "deploy-reviewer": "deploy-reviewer";
        "service-reviewer": "service-reviewer";
    }>, z.ZodString]>;
    version: z.ZodNumber;
}, z.core.$strict>;
/** The principal component used by agent and session share keys. */
export declare function principalKey(principal: z.infer<typeof AgentPrincipalSchema>): string;
/** Available picker models after company/project routing and guardrails. */
export declare const ModelListSchema: z.ZodObject<{
    models: z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
        label: z.ZodString;
        company: z.ZodEnum<{
            amazon: "amazon";
            anthropic: "anthropic";
            openai: "openai";
            google: "google";
            meta: "meta";
            mistral: "mistral";
            deepseek: "deepseek";
            qwen: "qwen";
            cohere: "cohere";
            other: "other";
        }>;
        sources: z.ZodArray<z.ZodUnion<readonly [z.ZodLiteral<"rovara">, z.ZodLiteral<"personal-chatgpt">, z.ZodString]>>;
        unusableReason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
