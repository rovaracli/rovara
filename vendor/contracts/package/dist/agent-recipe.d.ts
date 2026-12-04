import { z } from "zod";
export declare const INSTRUCTIONS_MAX_BYTES = 8192;
export declare const STEP_NAME_MAX = 40;
export declare const APPROVAL_PROMPT_MAX = 300;
export declare const MAX_RECIPE_STEPS = 12;
export declare const MAX_RECIPE_TOOL_GRANTS = 16;
export declare const MAX_ALWAYS_ASK_RULES = 32;
export declare const MAX_RECIPE_TRIGGERS = 8;
export declare const MAX_RESOLVED_SKILLS = 20;
export declare const utf8: import("util").TextEncoder;
export declare const InstructionTextSchema: z.ZodString;
export declare const Sha256HexSchema: z.ZodString;
export declare const StepIdSchema: z.ZodString;
/**
 * `plan_critic` (Rovara Code version 2) is an ordinary step that checks the plan with a second model; it comes only directly after `plan`, at most once.
 * Nothing about it asks for a different AI company: the company chooses its model through an overlay like any step's (question 10).
 */
export declare const CODING_STEP_KINDS: readonly ["plan", "plan_critic", "build", "check", "review", "pull_request"];
export declare const AGENT_STEP_KINDS: readonly ["agent", "approval"];
export declare const PI_TOOL_NAMES: readonly ["read", "bash", "edit", "write", "grep", "find", "ls"];
export declare const PiToolNameSchema: z.ZodEnum<{
    find: "find";
    edit: "edit";
    read: "read";
    write: "write";
    bash: "bash";
    grep: "grep";
    ls: "ls";
}>;
export type PiToolName = z.infer<typeof PiToolNameSchema>;
export declare const READ_ONLY_TOOLS: readonly ["read", "grep", "find", "ls"];
/**
 * The most tools a step of that kind can be given. An `agent` step gets them only with `workspace: "read"`; with
 * `workspace: "none"` it has none. `check` and `pull_request` run fixed commands and take no tools.
 */
export declare const STEP_TOOLS: {
    readonly build: readonly ["read", "bash", "edit", "write", "grep", "find", "ls"];
    readonly plan: readonly ["read", "grep", "find", "ls"];
    readonly plan_critic: readonly ["read", "grep", "find", "ls"];
    readonly review: readonly ["read", "grep", "find", "ls"];
    readonly agent: readonly ["read", "grep", "find", "ls"];
};
export declare const StepThinkingLevelSchema: z.ZodEnum<{
    off: "off";
    minimal: "minimal";
    low: "low";
    medium: "medium";
    high: "high";
}>;
/** `null` clears a setting an agent inherits; absent leaves it as it is. */
export declare const StepSettingsSchema: z.ZodObject<{
    model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
    }, z.core.$strict>>>;
    fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
    }, z.core.$strict>>>;
    thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        off: "off";
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
    }>>>;
    instructions: z.ZodOptional<z.ZodString>;
    tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
    stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export declare const CheckStepSettingsSchema: z.ZodObject<{
    timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
}, z.core.$strict>;
/** One layer of instructions, written by the agent named. Layers resolve in chain order, base first. */
export declare const InstructionLayerSchema: z.ZodObject<{
    agentName: z.ZodString;
    text: z.ZodString;
}, z.core.$strict>;
export declare const ResolvedStepSettingsSchema: z.ZodObject<{
    thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        off: "off";
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
    }>>>;
    tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
    model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
    }, z.core.$strict>>>;
    fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
        thinkingLevel: z.ZodOptional<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
    }, z.core.$strict>>>;
    stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    instructions: z.ZodArray<z.ZodObject<{
        agentName: z.ZodString;
        text: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const ResolvedCheckStepSettingsSchema: z.ZodObject<{
    timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    instructions: z.ZodArray<z.ZodObject<{
        agentName: z.ZodString;
        text: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const StepNameSchema: z.ZodString;
export declare const ReviewerSchema: z.ZodEnum<{
    code: "code";
    security: "security";
}>;
export declare const OnFindingsSchema: z.ZodObject<{
    backTo: z.ZodString;
    maxRounds: z.ZodNumber;
}, z.core.$strict>;
export declare function stepVariants<Settings extends z.ZodType, CheckSettings extends z.ZodType>(settings: Settings, checkSettings: CheckSettings): z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"plan">;
    settings: Settings;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"plan_critic">;
    settings: Settings;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"build">;
    settings: Settings;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"check">;
    settings: CheckSettings;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"review">;
    reviewers: z.ZodArray<z.ZodEnum<{
        code: "code";
        security: "security";
    }>>;
    onFindings: z.ZodOptional<z.ZodObject<{
        backTo: z.ZodString;
        maxRounds: z.ZodNumber;
    }, z.core.$strict>>;
    settings: Settings;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"pull_request">;
    settings: Settings;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"agent">;
    workspace: z.ZodEnum<{
        none: "none";
        read: "read";
    }>;
    report: z.ZodOptional<z.ZodObject<{
        slack: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    settings: Settings;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"approval">;
    prompt: z.ZodString;
    settings: Settings;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>], "kind">;
export declare const StepSpecSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"plan">;
    settings: z.ZodOptional<z.ZodObject<{
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        instructions: z.ZodOptional<z.ZodString>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"plan_critic">;
    settings: z.ZodOptional<z.ZodObject<{
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        instructions: z.ZodOptional<z.ZodString>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"build">;
    settings: z.ZodOptional<z.ZodObject<{
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        instructions: z.ZodOptional<z.ZodString>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"check">;
    settings: z.ZodOptional<z.ZodObject<{
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"review">;
    reviewers: z.ZodArray<z.ZodEnum<{
        code: "code";
        security: "security";
    }>>;
    onFindings: z.ZodOptional<z.ZodObject<{
        backTo: z.ZodString;
        maxRounds: z.ZodNumber;
    }, z.core.$strict>>;
    settings: z.ZodOptional<z.ZodObject<{
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        instructions: z.ZodOptional<z.ZodString>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"pull_request">;
    settings: z.ZodOptional<z.ZodObject<{
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        instructions: z.ZodOptional<z.ZodString>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"agent">;
    workspace: z.ZodEnum<{
        none: "none";
        read: "read";
    }>;
    report: z.ZodOptional<z.ZodObject<{
        slack: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    settings: z.ZodOptional<z.ZodObject<{
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        instructions: z.ZodOptional<z.ZodString>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"approval">;
    prompt: z.ZodString;
    settings: z.ZodOptional<z.ZodObject<{
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        instructions: z.ZodOptional<z.ZodString>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>], "kind">;
export declare const ResolvedStepSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"plan">;
    settings: z.ZodObject<{
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        instructions: z.ZodArray<z.ZodObject<{
            agentName: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"plan_critic">;
    settings: z.ZodObject<{
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        instructions: z.ZodArray<z.ZodObject<{
            agentName: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"build">;
    settings: z.ZodObject<{
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        instructions: z.ZodArray<z.ZodObject<{
            agentName: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"check">;
    settings: z.ZodObject<{
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        instructions: z.ZodArray<z.ZodObject<{
            agentName: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"review">;
    reviewers: z.ZodArray<z.ZodEnum<{
        code: "code";
        security: "security";
    }>>;
    onFindings: z.ZodOptional<z.ZodObject<{
        backTo: z.ZodString;
        maxRounds: z.ZodNumber;
    }, z.core.$strict>>;
    settings: z.ZodObject<{
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        instructions: z.ZodArray<z.ZodObject<{
            agentName: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"pull_request">;
    settings: z.ZodObject<{
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        instructions: z.ZodArray<z.ZodObject<{
            agentName: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"agent">;
    workspace: z.ZodEnum<{
        none: "none";
        read: "read";
    }>;
    report: z.ZodOptional<z.ZodObject<{
        slack: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    settings: z.ZodObject<{
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        instructions: z.ZodArray<z.ZodObject<{
            agentName: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"approval">;
    prompt: z.ZodString;
    settings: z.ZodObject<{
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        instructions: z.ZodArray<z.ZodObject<{
            agentName: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    id: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>], "kind">;
/** Connector types an agent can be granted tools on: the five of Plan 3 and the seven read-only ones of Plan 4 (Task 12). */
export declare const AgentConnectorTypeSchema: z.ZodEnum<{
    cloudwatch: "cloudwatch";
    sentry: "sentry";
    datadog: "datadog";
    grafana: "grafana";
    vercel: "vercel";
    pagerduty: "pagerduty";
    github: "github";
    jira: "jira";
    linear: "linear";
    asana: "asana";
    mcp: "mcp";
    "github-actions": "github-actions";
}>;
/** A connector by its type (every connection of that type on the project) or by the project's name for it. */
export declare const ConnectorSelectorSchema: z.ZodUnion<readonly [z.ZodObject<{
    type: z.ZodEnum<{
        cloudwatch: "cloudwatch";
        sentry: "sentry";
        datadog: "datadog";
        grafana: "grafana";
        vercel: "vercel";
        pagerduty: "pagerduty";
        github: "github";
        jira: "jira";
        linear: "linear";
        asana: "asana";
        mcp: "mcp";
        "github-actions": "github-actions";
    }>;
}, z.core.$strict>, z.ZodObject<{
    name: z.ZodString;
}, z.core.$strict>]>;
export declare const ToolGrantSchema: z.ZodObject<{
    connector: z.ZodUnion<readonly [z.ZodObject<{
        type: z.ZodEnum<{
            cloudwatch: "cloudwatch";
            sentry: "sentry";
            datadog: "datadog";
            grafana: "grafana";
            vercel: "vercel";
            pagerduty: "pagerduty";
            github: "github";
            jira: "jira";
            linear: "linear";
            asana: "asana";
            mcp: "mcp";
            "github-actions": "github-actions";
        }>;
    }, z.core.$strict>, z.ZodObject<{
        name: z.ZodString;
    }, z.core.$strict>]>;
    access: z.ZodEnum<{
        read: "read";
        read_write: "read_write";
    }>;
    tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export declare const AlwaysAskSchema: z.ZodArray<z.ZodString>;
export declare const ApprovalRulesSchema: z.ZodObject<{
    alwaysAsk: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export declare const TriggerSpecSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"person">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"event">;
    source: z.ZodEnum<{
        cloudwatch: "cloudwatch";
        sentry: "sentry";
        datadog: "datadog";
        grafana: "grafana";
        vercel: "vercel";
        pagerduty: "pagerduty";
        github: "github";
        jira: "jira";
        linear: "linear";
    }>;
    type: z.ZodString;
    filter: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"schedule">;
    schedule: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"interval">;
        minutes: z.ZodNumber & z.ZodType<30 | 15 | 60 | 120 | 240 | 360 | 720 | 1440, number, z.core.$ZodTypeInternals<30 | 15 | 60 | 120 | 240 | 360 | 720 | 1440, number>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"daily">;
        at: z.ZodString;
        days: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            MON: "MON";
            TUE: "TUE";
            WED: "WED";
            THU: "THU";
            FRI: "FRI";
            SAT: "SAT";
            SUN: "SUN";
        }>>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"weekly">;
        at: z.ZodString;
        day: z.ZodEnum<{
            MON: "MON";
            TUE: "TUE";
            WED: "WED";
            THU: "THU";
            FRI: "FRI";
            SAT: "SAT";
            SUN: "SUN";
        }>;
    }, z.core.$strict>], "kind">;
    timezone: z.ZodString;
    missed: z.ZodDefault<z.ZodEnum<{
        skip: "skip";
        run_once: "run_once";
    }>>;
}, z.core.$strict>], "kind">;
export declare const SkillRefSchema: z.ZodObject<{
    skillId: z.ZodString;
    digest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** What an agent version stores: its changes to the agent it builds on (or to the empty recipe). */
export declare const RecipeOverlaySchema: z.ZodObject<{
    instructions: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    sequence: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"plan">;
        settings: z.ZodOptional<z.ZodObject<{
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            instructions: z.ZodOptional<z.ZodString>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"plan_critic">;
        settings: z.ZodOptional<z.ZodObject<{
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            instructions: z.ZodOptional<z.ZodString>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"build">;
        settings: z.ZodOptional<z.ZodObject<{
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            instructions: z.ZodOptional<z.ZodString>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"check">;
        settings: z.ZodOptional<z.ZodObject<{
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        }, z.core.$strict>>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"review">;
        reviewers: z.ZodArray<z.ZodEnum<{
            code: "code";
            security: "security";
        }>>;
        onFindings: z.ZodOptional<z.ZodObject<{
            backTo: z.ZodString;
            maxRounds: z.ZodNumber;
        }, z.core.$strict>>;
        settings: z.ZodOptional<z.ZodObject<{
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            instructions: z.ZodOptional<z.ZodString>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"pull_request">;
        settings: z.ZodOptional<z.ZodObject<{
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            instructions: z.ZodOptional<z.ZodString>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
        workspace: z.ZodEnum<{
            none: "none";
            read: "read";
        }>;
        report: z.ZodOptional<z.ZodObject<{
            slack: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        settings: z.ZodOptional<z.ZodObject<{
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            instructions: z.ZodOptional<z.ZodString>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"approval">;
        prompt: z.ZodString;
        settings: z.ZodOptional<z.ZodObject<{
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            instructions: z.ZodOptional<z.ZodString>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>], "kind">>>;
    steps: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodObject<{
        model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
            thinkingLevel: z.ZodOptional<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
        }, z.core.$strict>>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        instructions: z.ZodOptional<z.ZodString>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
        stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>>>;
    tools: z.ZodOptional<z.ZodArray<z.ZodObject<{
        connector: z.ZodUnion<readonly [z.ZodObject<{
            type: z.ZodEnum<{
                cloudwatch: "cloudwatch";
                sentry: "sentry";
                datadog: "datadog";
                grafana: "grafana";
                vercel: "vercel";
                pagerduty: "pagerduty";
                github: "github";
                jira: "jira";
                linear: "linear";
                asana: "asana";
                mcp: "mcp";
                "github-actions": "github-actions";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
        }, z.core.$strict>]>;
        access: z.ZodEnum<{
            read: "read";
            read_write: "read_write";
        }>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>>;
    approvals: z.ZodOptional<z.ZodObject<{
        alwaysAsk: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    triggers: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"event">;
        source: z.ZodEnum<{
            cloudwatch: "cloudwatch";
            sentry: "sentry";
            datadog: "datadog";
            grafana: "grafana";
            vercel: "vercel";
            pagerduty: "pagerduty";
            github: "github";
            jira: "jira";
            linear: "linear";
        }>;
        type: z.ZodString;
        filter: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"schedule">;
        schedule: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"interval">;
            minutes: z.ZodNumber & z.ZodType<30 | 15 | 60 | 120 | 240 | 360 | 720 | 1440, number, z.core.$ZodTypeInternals<30 | 15 | 60 | 120 | 240 | 360 | 720 | 1440, number>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"daily">;
            at: z.ZodString;
            days: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                MON: "MON";
                TUE: "TUE";
                WED: "WED";
                THU: "THU";
                FRI: "FRI";
                SAT: "SAT";
                SUN: "SUN";
            }>>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"weekly">;
            at: z.ZodString;
            day: z.ZodEnum<{
                MON: "MON";
                TUE: "TUE";
                WED: "WED";
                THU: "THU";
                FRI: "FRI";
                SAT: "SAT";
                SUN: "SUN";
            }>;
        }, z.core.$strict>], "kind">;
        timezone: z.ZodString;
        missed: z.ZodDefault<z.ZodEnum<{
            skip: "skip";
            run_once: "run_once";
        }>>;
    }, z.core.$strict>], "kind">>>;
    skills: z.ZodOptional<z.ZodObject<{
        add: z.ZodOptional<z.ZodArray<z.ZodObject<{
            skillId: z.ZodString;
            digest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        remove: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    autonomy: z.ZodOptional<z.ZodEnum<{
        suggest: "suggest";
        prepare: "prepare";
        run: "run";
    }>>;
    allowMentions: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const RESOLVED_RECIPE_SCHEMA_VERSION = 1;
/** The whole recipe a run follows, after every layer of the chain is applied. It is frozen on the task. */
export declare const ResolvedRecipeSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    chain: z.ZodArray<z.ZodObject<{
        agentId: z.ZodUnion<readonly [z.ZodEnum<{
            "rovara-code": "rovara-code";
            "ticket-triage": "ticket-triage";
            "root-cause-analyst": "root-cause-analyst";
            "code-reviewer": "code-reviewer";
            "deploy-reviewer": "deploy-reviewer";
            "service-reviewer": "service-reviewer";
        }>, z.ZodString]>;
        name: z.ZodString;
        version: z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"draft">]>;
        builtin: z.ZodBoolean;
        process: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    instructions: z.ZodArray<z.ZodObject<{
        agentName: z.ZodString;
        text: z.ZodString;
    }, z.core.$strict>>;
    steps: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"plan">;
        settings: z.ZodObject<{
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            instructions: z.ZodArray<z.ZodObject<{
                agentName: z.ZodString;
                text: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"plan_critic">;
        settings: z.ZodObject<{
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            instructions: z.ZodArray<z.ZodObject<{
                agentName: z.ZodString;
                text: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"build">;
        settings: z.ZodObject<{
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            instructions: z.ZodArray<z.ZodObject<{
                agentName: z.ZodString;
                text: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"check">;
        settings: z.ZodObject<{
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            instructions: z.ZodArray<z.ZodObject<{
                agentName: z.ZodString;
                text: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"review">;
        reviewers: z.ZodArray<z.ZodEnum<{
            code: "code";
            security: "security";
        }>>;
        onFindings: z.ZodOptional<z.ZodObject<{
            backTo: z.ZodString;
            maxRounds: z.ZodNumber;
        }, z.core.$strict>>;
        settings: z.ZodObject<{
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            instructions: z.ZodArray<z.ZodObject<{
                agentName: z.ZodString;
                text: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"pull_request">;
        settings: z.ZodObject<{
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            instructions: z.ZodArray<z.ZodObject<{
                agentName: z.ZodString;
                text: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
        workspace: z.ZodEnum<{
            none: "none";
            read: "read";
        }>;
        report: z.ZodOptional<z.ZodObject<{
            slack: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        settings: z.ZodObject<{
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            instructions: z.ZodArray<z.ZodObject<{
                agentName: z.ZodString;
                text: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"approval">;
        prompt: z.ZodString;
        settings: z.ZodObject<{
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
            model: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            fallbackModel: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                thinkingLevel: z.ZodOptional<z.ZodEnum<{
                    off: "off";
                    minimal: "minimal";
                    low: "low";
                    medium: "medium";
                    high: "high";
                    xhigh: "xhigh";
                }>>;
            }, z.core.$strict>>>;
            stepBudgetUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            timeoutMinutes: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            differentCompanyFrom: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            instructions: z.ZodArray<z.ZodObject<{
                agentName: z.ZodString;
                text: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>], "kind">>;
    tools: z.ZodArray<z.ZodObject<{
        connector: z.ZodUnion<readonly [z.ZodObject<{
            type: z.ZodEnum<{
                cloudwatch: "cloudwatch";
                sentry: "sentry";
                datadog: "datadog";
                grafana: "grafana";
                vercel: "vercel";
                pagerduty: "pagerduty";
                github: "github";
                jira: "jira";
                linear: "linear";
                asana: "asana";
                mcp: "mcp";
                "github-actions": "github-actions";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            name: z.ZodString;
        }, z.core.$strict>]>;
        access: z.ZodEnum<{
            read: "read";
            read_write: "read_write";
        }>;
        tools: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    approvals: z.ZodObject<{
        alwaysAsk: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    triggers: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"event">;
        source: z.ZodEnum<{
            cloudwatch: "cloudwatch";
            sentry: "sentry";
            datadog: "datadog";
            grafana: "grafana";
            vercel: "vercel";
            pagerduty: "pagerduty";
            github: "github";
            jira: "jira";
            linear: "linear";
        }>;
        type: z.ZodString;
        filter: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"schedule">;
        schedule: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"interval">;
            minutes: z.ZodNumber & z.ZodType<30 | 15 | 60 | 120 | 240 | 360 | 720 | 1440, number, z.core.$ZodTypeInternals<30 | 15 | 60 | 120 | 240 | 360 | 720 | 1440, number>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"daily">;
            at: z.ZodString;
            days: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                MON: "MON";
                TUE: "TUE";
                WED: "WED";
                THU: "THU";
                FRI: "FRI";
                SAT: "SAT";
                SUN: "SUN";
            }>>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"weekly">;
            at: z.ZodString;
            day: z.ZodEnum<{
                MON: "MON";
                TUE: "TUE";
                WED: "WED";
                THU: "THU";
                FRI: "FRI";
                SAT: "SAT";
                SUN: "SUN";
            }>;
        }, z.core.$strict>], "kind">;
        timezone: z.ZodString;
        missed: z.ZodDefault<z.ZodEnum<{
            skip: "skip";
            run_once: "run_once";
        }>>;
    }, z.core.$strict>], "kind">>;
    skills: z.ZodArray<z.ZodObject<{
        skillId: z.ZodString;
        name: z.ZodString;
        description: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>>;
    autonomy: z.ZodEnum<{
        suggest: "suggest";
        prepare: "prepare";
        run: "run";
    }>;
    allowMentions: z.ZodBoolean;
}, z.core.$strict>;
