import { z } from "zod";
export declare const MAX_FORBIDDEN_MODELS = 50;
export declare const MAX_EXTRA_TRIGGER_LABELS = 50;
export declare const MAX_EXTRA_COMMAND_WORDS = 50;
export declare const MAX_REPORT_LINK_DOMAINS = 20;
export declare const AgentGuardrailsSchema: z.ZodObject<{
    forbiddenModels: z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    requireCrossCompanyReview: z.ZodBoolean;
    maxAgentMonthlyUsd: z.ZodNumber;
    maxPerRunCeilingUsd: z.ZodNumber;
    maxStepBudgetUsd: z.ZodOptional<z.ZodNumber>;
    maxAutonomy: z.ZodEnum<{
        suggest: "suggest";
        prepare: "prepare";
        run: "run";
    }>;
    disabledBuiltins: z.ZodArray<z.ZodEnum<{
        "rovara-code": "rovara-code";
        "ticket-triage": "ticket-triage";
        "root-cause-analyst": "root-cause-analyst";
        "code-reviewer": "code-reviewer";
        "deploy-reviewer": "deploy-reviewer";
        "service-reviewer": "service-reviewer";
    }>>;
    extraTriggerLabels: z.ZodArray<z.ZodString>;
    extraCommandWords: z.ZodArray<z.ZodString>;
    reportLinkDomains: z.ZodArray<z.ZodString>;
    prCommentLearning: z.ZodOptional<z.ZodEnum<{
        allowed: "allowed";
        locked_off: "locked_off";
    }>>;
}, z.core.$strict>;
export type AgentGuardrails = z.infer<typeof AgentGuardrailsSchema>;
/** The writer's schema. A forbidden model twice by canonical name (any geography) is refused here, and only here. */
export declare const AgentGuardrailsWriteSchema: z.ZodObject<{
    forbiddenModels: z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    requireCrossCompanyReview: z.ZodBoolean;
    maxAgentMonthlyUsd: z.ZodNumber;
    maxPerRunCeilingUsd: z.ZodNumber;
    maxStepBudgetUsd: z.ZodOptional<z.ZodNumber>;
    maxAutonomy: z.ZodEnum<{
        suggest: "suggest";
        prepare: "prepare";
        run: "run";
    }>;
    disabledBuiltins: z.ZodArray<z.ZodEnum<{
        "rovara-code": "rovara-code";
        "ticket-triage": "ticket-triage";
        "root-cause-analyst": "root-cause-analyst";
        "code-reviewer": "code-reviewer";
        "deploy-reviewer": "deploy-reviewer";
        "service-reviewer": "service-reviewer";
    }>>;
    extraTriggerLabels: z.ZodArray<z.ZodString>;
    extraCommandWords: z.ZodArray<z.ZodString>;
    reportLinkDomains: z.ZodArray<z.ZodString>;
    prCommentLearning: z.ZodOptional<z.ZodEnum<{
        allowed: "allowed";
        locked_off: "locked_off";
    }>>;
}, z.core.$strict>;
/** What an org has until its owners and admins change it. `maxStepBudgetUsd` is left unset. */
export declare const DEFAULT_AGENT_GUARDRAILS: AgentGuardrails;
/** What `GET /v1/app/org/agent-guardrails` answers: only the one setting a person edits, never the rest of the document. `revision` is 0 while the company has never saved (the default shows); a save names the revision it opened. */
export declare const MaxAutonomyViewSchema: z.ZodObject<{
    maxAutonomy: z.ZodEnum<{
        suggest: "suggest";
        prepare: "prepare";
        run: "run";
    }>;
    revision: z.ZodNumber;
    canChange: z.ZodBoolean;
}, z.core.$strict>;
export type MaxAutonomyView = z.infer<typeof MaxAutonomyViewSchema>;
/** `PUT /v1/app/org/agent-guardrails`: changes the maximum autonomy and nothing else of the guardrails. A request id seen before changes nothing twice. */
export declare const MaxAutonomySaveRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    maxAutonomy: z.ZodEnum<{
        suggest: "suggest";
        prepare: "prepare";
        run: "run";
    }>;
}, z.core.$strict>;
export type MaxAutonomySaveRequest = z.infer<typeof MaxAutonomySaveRequestSchema>;
/** The default a company has until it saves: Rovara may prepare. */
export declare const DEFAULT_MAX_AUTONOMY_LEVEL: "prepare";
