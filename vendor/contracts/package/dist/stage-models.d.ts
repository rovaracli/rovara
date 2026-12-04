import { z } from "zod";
export * from "./stage-model-shared.js";
/** Only existing same-origin app paths, with no bearer query, fragment or encoded redirect. */
export declare const StageModelFixHrefSchema: z.ZodString;
export declare const StageModelRefusalSchema: z.ZodObject<{
    code: z.ZodEnum<{
        POLICY_STALE: "POLICY_STALE";
        DRAFT_STALE: "DRAFT_STALE";
        MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
        MODEL_STALE: "MODEL_STALE";
        MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
        MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
        STAGE_LOCKED: "STAGE_LOCKED";
        DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
        LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
        NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
        NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
    }>;
    fixHref: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type StageModelRefusal = z.infer<typeof StageModelRefusalSchema>;
export declare const StageDifferentFromSchema: z.ZodObject<{
    stage: z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    level: z.ZodEnum<{
        vendor: "vendor";
        model: "model";
    }>;
}, z.core.$strict>;
export declare const StageModelChoiceSchema: z.ZodObject<{
    model: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        off: "off";
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
    }>>>;
    fallbackModel: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    differentFrom: z.ZodOptional<z.ZodObject<{
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            pull_request: "pull_request";
            plan_check: "plan_check";
            understand: "understand";
            code_review: "code_review";
            security_review: "security_review";
        }>;
        level: z.ZodEnum<{
            vendor: "vendor";
            model: "model";
        }>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type StageModelChoice = z.infer<typeof StageModelChoiceSchema>;
export declare const CompanyStageModelOverrideSchema: z.ZodObject<{
    model: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        off: "off";
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
    }>>>;
    fallbackModel: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    differentFrom: z.ZodOptional<z.ZodObject<{
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            pull_request: "pull_request";
            plan_check: "plan_check";
            understand: "understand";
            code_review: "code_review";
            security_review: "security_review";
        }>;
        level: z.ZodEnum<{
            vendor: "vendor";
            model: "model";
        }>;
    }, z.core.$strict>>;
    locked: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>;
export declare const STAGE_REFERENCE: {
    readonly plan_check: "plan";
    readonly code_review: "build";
    readonly security_review: "build";
};
/** Validate structural references here; actual callability, independence and permission are server decisions. */
export declare const StageModelOverridesSchema: z.ZodRecord<z.ZodEnum<{
    plan: "plan";
    build: "build";
    pull_request: "pull_request";
    plan_check: "plan_check";
    understand: "understand";
    code_review: "code_review";
    security_review: "security_review";
}> & z.core.$partial, z.ZodObject<{
    model: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        off: "off";
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
    }>>>;
    fallbackModel: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    differentFrom: z.ZodOptional<z.ZodObject<{
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            pull_request: "pull_request";
            plan_check: "plan_check";
            understand: "understand";
            code_review: "code_review";
            security_review: "security_review";
        }>;
        level: z.ZodEnum<{
            vendor: "vendor";
            model: "model";
        }>;
    }, z.core.$strict>>;
    locked: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>>;
export declare const StageModelCandidateSchema: z.ZodObject<{
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    label: z.ZodString;
    provider: z.ZodString;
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
    status: z.ZodEnum<{
        verified: "verified";
        unverified: "unverified";
        stale: "stale";
        denied: "denied";
    }>;
    checkedAt: z.ZodOptional<z.ZodString>;
    blockedReason: z.ZodOptional<z.ZodEnum<{
        POLICY_STALE: "POLICY_STALE";
        DRAFT_STALE: "DRAFT_STALE";
        MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
        MODEL_STALE: "MODEL_STALE";
        MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
        MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
        STAGE_LOCKED: "STAGE_LOCKED";
        DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
        LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
        NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
        NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
    }>>;
    unusableReason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const EffectiveStageModelSchema: z.ZodObject<{
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    sourceId: z.ZodUnion<readonly [z.ZodLiteral<"rovara">, z.ZodLiteral<"personal-chatgpt">, z.ZodString]>;
    thinkingLevel: z.ZodNullable<z.ZodEnum<{
        off: "off";
        minimal: "minimal";
        low: "low";
        medium: "medium";
        high: "high";
    }>>;
    decidedBy: z.ZodEnum<{
        rovara: "rovara";
        project: "project";
        company: "company";
        person: "person";
    }>;
    locked: z.ZodBoolean;
    reason: z.ZodEnum<{
        COMPANY_LOCK: "COMPANY_LOCK";
        PROJECT_CHOICE: "PROJECT_CHOICE";
        COMPANY_DEFAULT: "COMPANY_DEFAULT";
        BUILTIN_DEFAULT: "BUILTIN_DEFAULT";
        PROJECT_SELECTION: "PROJECT_SELECTION";
        PROJECT_DEFAULT: "PROJECT_DEFAULT";
        PERSONAL_PLAN_DEFAULT: "PERSONAL_PLAN_DEFAULT";
        RECIPE_DEFAULT: "RECIPE_DEFAULT";
        APPROVED_SAME_MODEL: "APPROVED_SAME_MODEL";
        DEFAULT_DIFFERENT_COMPANY: "DEFAULT_DIFFERENT_COMPANY";
    }>;
    noOtherCompany: z.ZodOptional<z.ZodLiteral<true>>;
    otherCompanyFailed: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export declare const StageModelRowSchema: z.ZodUnion<readonly [z.ZodObject<{
    stage: z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    projectChoice: z.ZodNullable<z.ZodObject<{
        model: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        fallbackModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        differentFrom: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            level: z.ZodEnum<{
                vendor: "vendor";
                model: "model";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    companyDefault: z.ZodNullable<z.ZodObject<{
        model: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        fallbackModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        differentFrom: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            level: z.ZodEnum<{
                vendor: "vendor";
                model: "model";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    locked: z.ZodBoolean;
    editable: z.ZodBoolean;
    candidates: z.ZodArray<z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        label: z.ZodString;
        provider: z.ZodString;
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
        status: z.ZodEnum<{
            verified: "verified";
            unverified: "unverified";
            stale: "stale";
            denied: "denied";
        }>;
        checkedAt: z.ZodOptional<z.ZodString>;
        blockedReason: z.ZodOptional<z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>>;
        unusableReason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    candidatesState: z.ZodEnum<{
        unavailable: "unavailable";
        complete: "complete";
    }>;
    candidatesReason: z.ZodOptional<z.ZodEnum<{
        POLICY_STALE: "POLICY_STALE";
        DRAFT_STALE: "DRAFT_STALE";
        MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
        MODEL_STALE: "MODEL_STALE";
        MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
        MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
        STAGE_LOCKED: "STAGE_LOCKED";
        DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
        LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
        NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
        NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
    }>>;
    notice: z.ZodOptional<z.ZodObject<{
        code: z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>;
        fixHref: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    effective: z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        sourceId: z.ZodUnion<readonly [z.ZodLiteral<"rovara">, z.ZodLiteral<"personal-chatgpt">, z.ZodString]>;
        thinkingLevel: z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        decidedBy: z.ZodEnum<{
            rovara: "rovara";
            project: "project";
            company: "company";
            person: "person";
        }>;
        locked: z.ZodBoolean;
        reason: z.ZodEnum<{
            COMPANY_LOCK: "COMPANY_LOCK";
            PROJECT_CHOICE: "PROJECT_CHOICE";
            COMPANY_DEFAULT: "COMPANY_DEFAULT";
            BUILTIN_DEFAULT: "BUILTIN_DEFAULT";
            PROJECT_SELECTION: "PROJECT_SELECTION";
            PROJECT_DEFAULT: "PROJECT_DEFAULT";
            PERSONAL_PLAN_DEFAULT: "PERSONAL_PLAN_DEFAULT";
            RECIPE_DEFAULT: "RECIPE_DEFAULT";
            APPROVED_SAME_MODEL: "APPROVED_SAME_MODEL";
            DEFAULT_DIFFERENT_COMPANY: "DEFAULT_DIFFERENT_COMPANY";
        }>;
        noOtherCompany: z.ZodOptional<z.ZodLiteral<true>>;
        otherCompanyFailed: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    stage: z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    projectChoice: z.ZodNullable<z.ZodObject<{
        model: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        fallbackModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        differentFrom: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            level: z.ZodEnum<{
                vendor: "vendor";
                model: "model";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    companyDefault: z.ZodNullable<z.ZodObject<{
        model: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        fallbackModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        differentFrom: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            level: z.ZodEnum<{
                vendor: "vendor";
                model: "model";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    locked: z.ZodBoolean;
    editable: z.ZodBoolean;
    candidates: z.ZodArray<z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        label: z.ZodString;
        provider: z.ZodString;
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
        status: z.ZodEnum<{
            verified: "verified";
            unverified: "unverified";
            stale: "stale";
            denied: "denied";
        }>;
        checkedAt: z.ZodOptional<z.ZodString>;
        blockedReason: z.ZodOptional<z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>>;
        unusableReason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    candidatesState: z.ZodEnum<{
        unavailable: "unavailable";
        complete: "complete";
    }>;
    candidatesReason: z.ZodOptional<z.ZodEnum<{
        POLICY_STALE: "POLICY_STALE";
        DRAFT_STALE: "DRAFT_STALE";
        MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
        MODEL_STALE: "MODEL_STALE";
        MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
        MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
        STAGE_LOCKED: "STAGE_LOCKED";
        DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
        LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
        NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
        NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
    }>>;
    notice: z.ZodOptional<z.ZodObject<{
        code: z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>;
        fixHref: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    refusal: z.ZodObject<{
        code: z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>;
        fixHref: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    stage: z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    projectChoice: z.ZodNullable<z.ZodObject<{
        model: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        fallbackModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        differentFrom: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            level: z.ZodEnum<{
                vendor: "vendor";
                model: "model";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    companyDefault: z.ZodNullable<z.ZodObject<{
        model: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        fallbackModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        differentFrom: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            level: z.ZodEnum<{
                vendor: "vendor";
                model: "model";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    locked: z.ZodBoolean;
    editable: z.ZodBoolean;
    candidates: z.ZodArray<z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        label: z.ZodString;
        provider: z.ZodString;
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
        status: z.ZodEnum<{
            verified: "verified";
            unverified: "unverified";
            stale: "stale";
            denied: "denied";
        }>;
        checkedAt: z.ZodOptional<z.ZodString>;
        blockedReason: z.ZodOptional<z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>>;
        unusableReason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    candidatesState: z.ZodEnum<{
        unavailable: "unavailable";
        complete: "complete";
    }>;
    candidatesReason: z.ZodOptional<z.ZodEnum<{
        POLICY_STALE: "POLICY_STALE";
        DRAFT_STALE: "DRAFT_STALE";
        MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
        MODEL_STALE: "MODEL_STALE";
        MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
        MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
        STAGE_LOCKED: "STAGE_LOCKED";
        DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
        LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
        NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
        NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
    }>>;
    notice: z.ZodOptional<z.ZodObject<{
        code: z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>;
        fixHref: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    notApplicable: z.ZodLiteral<true>;
}, z.core.$strict>]>;
export type StageModelRow = z.infer<typeof StageModelRowSchema>;
export declare const StageModelsResponseSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    checkedAt: z.ZodString;
    companyRevision: z.ZodNumber;
    projectRevision: z.ZodNumber;
    process: z.ZodObject<{
        agentId: z.ZodString;
        version: z.ZodOptional<z.ZodNumber>;
        draftRevision: z.ZodOptional<z.ZodNumber>;
        digest: z.ZodString;
    }, z.core.$strict>;
    rankingVersion: z.ZodLiteral<"g3-v1">;
    stages: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            pull_request: "pull_request";
            plan_check: "plan_check";
            understand: "understand";
            code_review: "code_review";
            security_review: "security_review";
        }>;
        projectChoice: z.ZodNullable<z.ZodObject<{
            model: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            fallbackModel: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            differentFrom: z.ZodOptional<z.ZodObject<{
                stage: z.ZodEnum<{
                    plan: "plan";
                    build: "build";
                    pull_request: "pull_request";
                    plan_check: "plan_check";
                    understand: "understand";
                    code_review: "code_review";
                    security_review: "security_review";
                }>;
                level: z.ZodEnum<{
                    vendor: "vendor";
                    model: "model";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        companyDefault: z.ZodNullable<z.ZodObject<{
            model: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            fallbackModel: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            differentFrom: z.ZodOptional<z.ZodObject<{
                stage: z.ZodEnum<{
                    plan: "plan";
                    build: "build";
                    pull_request: "pull_request";
                    plan_check: "plan_check";
                    understand: "understand";
                    code_review: "code_review";
                    security_review: "security_review";
                }>;
                level: z.ZodEnum<{
                    vendor: "vendor";
                    model: "model";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        locked: z.ZodBoolean;
        editable: z.ZodBoolean;
        candidates: z.ZodArray<z.ZodObject<{
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            label: z.ZodString;
            provider: z.ZodString;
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
            status: z.ZodEnum<{
                verified: "verified";
                unverified: "unverified";
                stale: "stale";
                denied: "denied";
            }>;
            checkedAt: z.ZodOptional<z.ZodString>;
            blockedReason: z.ZodOptional<z.ZodEnum<{
                POLICY_STALE: "POLICY_STALE";
                DRAFT_STALE: "DRAFT_STALE";
                MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
                MODEL_STALE: "MODEL_STALE";
                MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
                MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
                STAGE_LOCKED: "STAGE_LOCKED";
                DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
                LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
                NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
                NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
            }>>;
            unusableReason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        candidatesState: z.ZodEnum<{
            unavailable: "unavailable";
            complete: "complete";
        }>;
        candidatesReason: z.ZodOptional<z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>>;
        notice: z.ZodOptional<z.ZodObject<{
            code: z.ZodEnum<{
                POLICY_STALE: "POLICY_STALE";
                DRAFT_STALE: "DRAFT_STALE";
                MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
                MODEL_STALE: "MODEL_STALE";
                MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
                MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
                STAGE_LOCKED: "STAGE_LOCKED";
                DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
                LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
                NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
                NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
            }>;
            fixHref: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        effective: z.ZodObject<{
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            sourceId: z.ZodUnion<readonly [z.ZodLiteral<"rovara">, z.ZodLiteral<"personal-chatgpt">, z.ZodString]>;
            thinkingLevel: z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>;
            decidedBy: z.ZodEnum<{
                rovara: "rovara";
                project: "project";
                company: "company";
                person: "person";
            }>;
            locked: z.ZodBoolean;
            reason: z.ZodEnum<{
                COMPANY_LOCK: "COMPANY_LOCK";
                PROJECT_CHOICE: "PROJECT_CHOICE";
                COMPANY_DEFAULT: "COMPANY_DEFAULT";
                BUILTIN_DEFAULT: "BUILTIN_DEFAULT";
                PROJECT_SELECTION: "PROJECT_SELECTION";
                PROJECT_DEFAULT: "PROJECT_DEFAULT";
                PERSONAL_PLAN_DEFAULT: "PERSONAL_PLAN_DEFAULT";
                RECIPE_DEFAULT: "RECIPE_DEFAULT";
                APPROVED_SAME_MODEL: "APPROVED_SAME_MODEL";
                DEFAULT_DIFFERENT_COMPANY: "DEFAULT_DIFFERENT_COMPANY";
            }>;
            noOtherCompany: z.ZodOptional<z.ZodLiteral<true>>;
            otherCompanyFailed: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            pull_request: "pull_request";
            plan_check: "plan_check";
            understand: "understand";
            code_review: "code_review";
            security_review: "security_review";
        }>;
        projectChoice: z.ZodNullable<z.ZodObject<{
            model: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            fallbackModel: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            differentFrom: z.ZodOptional<z.ZodObject<{
                stage: z.ZodEnum<{
                    plan: "plan";
                    build: "build";
                    pull_request: "pull_request";
                    plan_check: "plan_check";
                    understand: "understand";
                    code_review: "code_review";
                    security_review: "security_review";
                }>;
                level: z.ZodEnum<{
                    vendor: "vendor";
                    model: "model";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        companyDefault: z.ZodNullable<z.ZodObject<{
            model: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            fallbackModel: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            differentFrom: z.ZodOptional<z.ZodObject<{
                stage: z.ZodEnum<{
                    plan: "plan";
                    build: "build";
                    pull_request: "pull_request";
                    plan_check: "plan_check";
                    understand: "understand";
                    code_review: "code_review";
                    security_review: "security_review";
                }>;
                level: z.ZodEnum<{
                    vendor: "vendor";
                    model: "model";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        locked: z.ZodBoolean;
        editable: z.ZodBoolean;
        candidates: z.ZodArray<z.ZodObject<{
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            label: z.ZodString;
            provider: z.ZodString;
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
            status: z.ZodEnum<{
                verified: "verified";
                unverified: "unverified";
                stale: "stale";
                denied: "denied";
            }>;
            checkedAt: z.ZodOptional<z.ZodString>;
            blockedReason: z.ZodOptional<z.ZodEnum<{
                POLICY_STALE: "POLICY_STALE";
                DRAFT_STALE: "DRAFT_STALE";
                MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
                MODEL_STALE: "MODEL_STALE";
                MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
                MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
                STAGE_LOCKED: "STAGE_LOCKED";
                DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
                LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
                NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
                NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
            }>>;
            unusableReason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        candidatesState: z.ZodEnum<{
            unavailable: "unavailable";
            complete: "complete";
        }>;
        candidatesReason: z.ZodOptional<z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>>;
        notice: z.ZodOptional<z.ZodObject<{
            code: z.ZodEnum<{
                POLICY_STALE: "POLICY_STALE";
                DRAFT_STALE: "DRAFT_STALE";
                MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
                MODEL_STALE: "MODEL_STALE";
                MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
                MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
                STAGE_LOCKED: "STAGE_LOCKED";
                DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
                LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
                NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
                NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
            }>;
            fixHref: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        refusal: z.ZodObject<{
            code: z.ZodEnum<{
                POLICY_STALE: "POLICY_STALE";
                DRAFT_STALE: "DRAFT_STALE";
                MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
                MODEL_STALE: "MODEL_STALE";
                MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
                MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
                STAGE_LOCKED: "STAGE_LOCKED";
                DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
                LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
                NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
                NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
            }>;
            fixHref: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            pull_request: "pull_request";
            plan_check: "plan_check";
            understand: "understand";
            code_review: "code_review";
            security_review: "security_review";
        }>;
        projectChoice: z.ZodNullable<z.ZodObject<{
            model: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            fallbackModel: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            differentFrom: z.ZodOptional<z.ZodObject<{
                stage: z.ZodEnum<{
                    plan: "plan";
                    build: "build";
                    pull_request: "pull_request";
                    plan_check: "plan_check";
                    understand: "understand";
                    code_review: "code_review";
                    security_review: "security_review";
                }>;
                level: z.ZodEnum<{
                    vendor: "vendor";
                    model: "model";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        companyDefault: z.ZodNullable<z.ZodObject<{
            model: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
            }>>>;
            fallbackModel: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            differentFrom: z.ZodOptional<z.ZodObject<{
                stage: z.ZodEnum<{
                    plan: "plan";
                    build: "build";
                    pull_request: "pull_request";
                    plan_check: "plan_check";
                    understand: "understand";
                    code_review: "code_review";
                    security_review: "security_review";
                }>;
                level: z.ZodEnum<{
                    vendor: "vendor";
                    model: "model";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        locked: z.ZodBoolean;
        editable: z.ZodBoolean;
        candidates: z.ZodArray<z.ZodObject<{
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            label: z.ZodString;
            provider: z.ZodString;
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
            status: z.ZodEnum<{
                verified: "verified";
                unverified: "unverified";
                stale: "stale";
                denied: "denied";
            }>;
            checkedAt: z.ZodOptional<z.ZodString>;
            blockedReason: z.ZodOptional<z.ZodEnum<{
                POLICY_STALE: "POLICY_STALE";
                DRAFT_STALE: "DRAFT_STALE";
                MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
                MODEL_STALE: "MODEL_STALE";
                MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
                MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
                STAGE_LOCKED: "STAGE_LOCKED";
                DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
                LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
                NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
                NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
            }>>;
            unusableReason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        candidatesState: z.ZodEnum<{
            unavailable: "unavailable";
            complete: "complete";
        }>;
        candidatesReason: z.ZodOptional<z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>>;
        notice: z.ZodOptional<z.ZodObject<{
            code: z.ZodEnum<{
                POLICY_STALE: "POLICY_STALE";
                DRAFT_STALE: "DRAFT_STALE";
                MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
                MODEL_STALE: "MODEL_STALE";
                MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
                MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
                STAGE_LOCKED: "STAGE_LOCKED";
                DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
                LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
                NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
                NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
            }>;
            fixHref: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        notApplicable: z.ZodLiteral<true>;
    }, z.core.$strict>]>>;
}, z.core.$strict>;
export type StageModelsResponse = z.infer<typeof StageModelsResponseSchema>;
export declare const StageModelsResponseReaderSchema: z.ZodType<{
    version: 1;
    checkedAt: string;
    companyRevision: number;
    projectRevision: number;
    process: {
        agentId: string;
        digest: string;
        version?: number | undefined;
        draftRevision?: number | undefined;
    } & {
        [other: string]: unknown;
    };
    rankingVersion: "unknown" | "g3-v1";
    stages: (({
        stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
        projectChoice: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        companyDefault: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        locked: boolean;
        editable: boolean;
        candidates: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        candidatesState: "unknown" | "unavailable" | "complete";
        effective: {
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            sourceId: string;
            thinkingLevel: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null;
            decidedBy: "unknown" | "rovara" | "project" | "company" | "person";
            locked: boolean;
            reason: "unknown" | "COMPANY_LOCK" | "PROJECT_CHOICE" | "COMPANY_DEFAULT" | "BUILTIN_DEFAULT" | "PROJECT_SELECTION" | "PROJECT_DEFAULT" | "PERSONAL_PLAN_DEFAULT" | "RECIPE_DEFAULT" | "APPROVED_SAME_MODEL" | "DEFAULT_DIFFERENT_COMPANY";
            noOtherCompany?: true | undefined;
            otherCompanyFailed?: true | undefined;
        } & {
            [other: string]: unknown;
        };
        candidatesReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
        notice?: ({
            code: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION";
            fixHref?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    }) | ({
        stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
        projectChoice: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        companyDefault: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        locked: boolean;
        editable: boolean;
        candidates: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        candidatesState: "unknown" | "unavailable" | "complete";
        refusal: {
            code: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION";
            fixHref?: string | undefined;
        } & {
            [other: string]: unknown;
        };
        candidatesReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
        notice?: ({
            code: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION";
            fixHref?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    }) | ({
        stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
        projectChoice: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        companyDefault: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        locked: boolean;
        editable: boolean;
        candidates: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        candidatesState: "unknown" | "unavailable" | "complete";
        notApplicable: true;
        candidatesReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
        notice?: ({
            code: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION";
            fixHref?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    }))[];
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    version: 1;
    checkedAt: string;
    companyRevision: number;
    projectRevision: number;
    process: {
        agentId: string;
        digest: string;
        version?: number | undefined;
        draftRevision?: number | undefined;
    } & {
        [other: string]: unknown;
    };
    rankingVersion: "unknown" | "g3-v1";
    stages: (({
        stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
        projectChoice: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        companyDefault: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        locked: boolean;
        editable: boolean;
        candidates: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        candidatesState: "unknown" | "unavailable" | "complete";
        effective: {
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            sourceId: string;
            thinkingLevel: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null;
            decidedBy: "unknown" | "rovara" | "project" | "company" | "person";
            locked: boolean;
            reason: "unknown" | "COMPANY_LOCK" | "PROJECT_CHOICE" | "COMPANY_DEFAULT" | "BUILTIN_DEFAULT" | "PROJECT_SELECTION" | "PROJECT_DEFAULT" | "PERSONAL_PLAN_DEFAULT" | "RECIPE_DEFAULT" | "APPROVED_SAME_MODEL" | "DEFAULT_DIFFERENT_COMPANY";
            noOtherCompany?: true | undefined;
            otherCompanyFailed?: true | undefined;
        } & {
            [other: string]: unknown;
        };
        candidatesReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
        notice?: ({
            code: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION";
            fixHref?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    }) | ({
        stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
        projectChoice: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        companyDefault: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        locked: boolean;
        editable: boolean;
        candidates: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        candidatesState: "unknown" | "unavailable" | "complete";
        refusal: {
            code: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION";
            fixHref?: string | undefined;
        } & {
            [other: string]: unknown;
        };
        candidatesReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
        notice?: ({
            code: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION";
            fixHref?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    }) | ({
        stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
        projectChoice: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        companyDefault: ({
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | null;
        locked: boolean;
        editable: boolean;
        candidates: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        candidatesState: "unknown" | "unavailable" | "complete";
        notApplicable: true;
        candidatesReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
        notice?: ({
            code: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION";
            fixHref?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    }))[];
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const StageModelsQuerySchema: z.ZodObject<{
    draft: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const ModelSelectionPolicyResponseSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    revision: z.ZodNumber;
    rankingVersion: z.ZodLiteral<"g3-v1">;
    stepOverrides: z.ZodRecord<z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }> & z.core.$partial, z.ZodObject<{
        model: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        fallbackModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        differentFrom: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            level: z.ZodEnum<{
                vendor: "vendor";
                model: "model";
            }>;
        }, z.core.$strict>>;
        locked: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>>;
    candidates: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }> & z.core.$partial, z.ZodArray<z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        label: z.ZodString;
        provider: z.ZodString;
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
        status: z.ZodEnum<{
            verified: "verified";
            unverified: "unverified";
            stale: "stale";
            denied: "denied";
        }>;
        checkedAt: z.ZodOptional<z.ZodString>;
        blockedReason: z.ZodOptional<z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>>;
        unusableReason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>>;
    reviewDefaults: z.ZodOptional<z.ZodRecord<z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }> & z.core.$partial, z.ZodLiteral<"different_company">>>;
}, z.core.$strict>;
export declare const ModelSelectionPolicyPutSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    requestId: z.ZodUUID;
    expectedRevision: z.ZodNumber;
    stepOverrides: z.ZodRecord<z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }> & z.core.$partial, z.ZodObject<{
        model: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        fallbackModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        differentFrom: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            level: z.ZodEnum<{
                vendor: "vendor";
                model: "model";
            }>;
        }, z.core.$strict>>;
        locked: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelSelectionPolicyResponse = z.infer<typeof ModelSelectionPolicyResponseSchema>;
export type ModelSelectionPolicyPut = z.infer<typeof ModelSelectionPolicyPutSchema>;
export declare const ModelSelectionPolicyResponseReaderSchema: z.ZodType<{
    version: 1;
    revision: number;
    rankingVersion: "unknown" | "g3-v1";
    stepOverrides: {
        plan?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        build?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        pull_request?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        plan_check?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        understand?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        code_review?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        security_review?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
    } & {
        [other: string]: unknown;
    };
    candidates?: ({
        plan?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        build?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        pull_request?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        plan_check?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        understand?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        code_review?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        security_review?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
    } & {
        [other: string]: unknown;
    }) | undefined;
    reviewDefaults?: ({
        plan?: "unknown" | "different_company";
        build?: "unknown" | "different_company";
        pull_request?: "unknown" | "different_company";
        plan_check?: "unknown" | "different_company";
        understand?: "unknown" | "different_company";
        code_review?: "unknown" | "different_company";
        security_review?: "unknown" | "different_company";
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    version: 1;
    revision: number;
    rankingVersion: "unknown" | "g3-v1";
    stepOverrides: {
        plan?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        build?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        pull_request?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        plan_check?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        understand?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        code_review?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
        security_review?: {
            locked: boolean;
            model?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            thinkingLevel?: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | null | undefined;
            fallbackModel?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            differentFrom?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                level: "unknown" | "vendor" | "model";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        };
    } & {
        [other: string]: unknown;
    };
    candidates?: ({
        plan?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        build?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        pull_request?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        plan_check?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        understand?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        code_review?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        security_review?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            label: string;
            provider: string;
            company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
            status: "unknown" | "verified" | "unverified" | "stale" | "denied";
            checkedAt?: string | undefined;
            blockedReason?: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | undefined;
            unusableReason?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
    } & {
        [other: string]: unknown;
    }) | undefined;
    reviewDefaults?: ({
        plan?: "unknown" | "different_company";
        build?: "unknown" | "different_company";
        pull_request?: "unknown" | "different_company";
        plan_check?: "unknown" | "different_company";
        understand?: "unknown" | "different_company";
        code_review?: "unknown" | "different_company";
        security_review?: "unknown" | "different_company";
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const ModelPolicyPreviewRequestSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    expectedRevision: z.ZodNumber;
    stepOverrides: z.ZodRecord<z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }> & z.core.$partial, z.ZodObject<{
        model: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        thinkingLevel: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
        }>>>;
        fallbackModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        differentFrom: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            level: z.ZodEnum<{
                vendor: "vendor";
                model: "model";
            }>;
        }, z.core.$strict>>;
        locked: z.ZodDefault<z.ZodBoolean>;
    }, z.core.$strict>>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const ModelPolicyPreviewResponseSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    checkedAt: z.ZodString;
    policyRevision: z.ZodNumber;
    mayBeIncomplete: z.ZodLiteral<true>;
    projects: z.ZodArray<z.ZodObject<{
        project: z.ZodString;
        impact: z.ZodEnum<{
            unavailable: "unavailable";
            changed: "changed";
            blocked: "blocked";
            unchanged: "unchanged";
        }>;
        reasonCodes: z.ZodArray<z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
        }>>;
    }, z.core.$strict>>;
    nextCursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ModelPolicyPreviewRequest = z.infer<typeof ModelPolicyPreviewRequestSchema>;
export type ModelPolicyPreviewResponse = z.infer<typeof ModelPolicyPreviewResponseSchema>;
export declare const ModelPolicyPreviewResponseReaderSchema: z.ZodType<{
    version: 1;
    checkedAt: string;
    policyRevision: number;
    mayBeIncomplete: true;
    projects: ({
        project: string;
        impact: "unknown" | "unavailable" | "changed" | "blocked" | "unchanged";
        reasonCodes: ("unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION")[];
    } & {
        [other: string]: unknown;
    })[];
    nextCursor?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    version: 1;
    checkedAt: string;
    policyRevision: number;
    mayBeIncomplete: true;
    projects: ({
        project: string;
        impact: "unknown" | "unavailable" | "changed" | "blocked" | "unchanged";
        reasonCodes: ("unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION")[];
    } & {
        [other: string]: unknown;
    })[];
    nextCursor?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
/** Stage editing uses the existing recipe scale; xhigh is NOT a v1.1 stage setting. */
export declare const STAGE_MODEL_THINKING_LEVELS: ("off" | "minimal" | "low" | "medium" | "high")[];
export declare const ModelSelectionPolicyAppliedSchema: z.ZodObject<{
    status: z.ZodLiteral<"APPLIED">;
    revision: z.ZodNumber;
    requestId: z.ZodUUID;
}, z.core.$strict>;
export declare const ModelSelectionPolicyPendingSchema: z.ZodObject<{
    status: z.ZodLiteral<"NEEDS_CONFIRMATION">;
    soleOwner: z.ZodOptional<z.ZodObject<{
        available: z.ZodBoolean;
        availableAt: z.ZodNullable<z.ZodString>;
        reasonCode: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    code: z.ZodLiteral<"REAUTH_REQUIRED">;
    confirmUrl: z.ZodString;
    changes: z.ZodArray<z.ZodString>;
    requestId: z.ZodOptional<z.ZodUUID>;
    confirmationId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ModelSelectionPolicyApplied = z.infer<typeof ModelSelectionPolicyAppliedSchema>;
export type ModelSelectionPolicyPending = z.infer<typeof ModelSelectionPolicyPendingSchema>;
export declare const ModelSelectionPolicyAppliedReaderSchema: z.ZodType<{
    status: "unknown" | "APPLIED";
    revision: number;
    requestId: string;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    status: "unknown" | "APPLIED";
    revision: number;
    requestId: string;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const ModelSelectionPolicyPendingReaderSchema: z.ZodType<{
    status: "unknown" | "NEEDS_CONFIRMATION";
    code: "unknown" | "REAUTH_REQUIRED";
    confirmUrl: string;
    changes: string[];
    soleOwner?: ({
        available: boolean;
        availableAt: string | null;
        reasonCode?: string | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
    requestId?: string | undefined;
    confirmationId?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    status: "unknown" | "NEEDS_CONFIRMATION";
    code: "unknown" | "REAUTH_REQUIRED";
    confirmUrl: string;
    changes: string[];
    soleOwner?: ({
        available: boolean;
        availableAt: string | null;
        reasonCode?: string | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
    requestId?: string | undefined;
    confirmationId?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const STAGE_OPERATION_MAPPING: {
    readonly UNDERSTAND: {
        readonly stages: readonly ["understand"];
        readonly stepKind: "plan";
    };
    readonly SETUP_DRAFT: {
        readonly stages: readonly ["plan"];
        readonly stepKind: "plan";
    };
    readonly SETUP_AGENT: {
        readonly stages: readonly ["plan"];
        readonly stepKind: "plan";
    };
    readonly WIKI_BUILD: {
        readonly stages: readonly ["plan"];
        readonly stepKind: "plan";
    };
    readonly SPEC_WRITE: {
        readonly stages: readonly ["plan"];
        readonly stepKind: "plan";
    };
    readonly PLAN: {
        readonly stages: readonly ["plan"];
        readonly stepKind: "plan";
    };
    readonly PLAN_CRITIQUE: {
        readonly stages: readonly ["plan_check"];
        readonly stepKind: "plan_critic";
    };
    readonly IMPLEMENT: {
        readonly stages: readonly ["build"];
        readonly stepKind: "build";
    };
    readonly REVIEW: {
        readonly stages: readonly ["code_review", "security_review"];
        readonly stepKind: "review";
    };
    readonly CHECKS: {
        readonly stages: readonly [];
        readonly stepKind: "check";
    };
    readonly FEEDBACK_REVIEW: {
        readonly stages: readonly ["pull_request"];
        readonly stepKind: "pull_request";
    };
};
export declare const STAGE_EDIT_GROUPS: readonly [readonly ["understand", "plan"], readonly ["plan_check"], readonly ["build"], readonly ["code_review", "security_review"], readonly ["pull_request"]];
/** Metadata only: eligibility, lock state, validation and model decisions remain server-owned. */
export declare const STAGE_EDIT_RULES: {
    readonly understand: {
        readonly stepKind: "plan";
        readonly editGroup: "plan";
        readonly reviewerSlot: null;
    };
    readonly plan: {
        readonly stepKind: "plan";
        readonly editGroup: "plan";
        readonly reviewerSlot: null;
    };
    readonly plan_check: {
        readonly stepKind: "plan_critic";
        readonly editGroup: "plan_check";
        readonly reviewerSlot: null;
    };
    readonly build: {
        readonly stepKind: "build";
        readonly editGroup: "build";
        readonly reviewerSlot: null;
    };
    readonly code_review: {
        readonly stepKind: "review";
        readonly editGroup: "review";
        readonly reviewerSlot: "code";
    };
    readonly security_review: {
        readonly stepKind: "review";
        readonly editGroup: "review";
        readonly reviewerSlot: "security";
    };
    readonly pull_request: {
        readonly stepKind: "pull_request";
        readonly editGroup: "pull_request";
        readonly reviewerSlot: null;
    };
};
/** Owner decision 2026-11-02: the one-time notice on How we work that reviews now use a model from a different company. `GET` and `POST /v1/app/org/review-default-notice`; the dismissal is the company's, made by an owner or admin and audited. */
export declare const ReviewDefaultNoticeAnswerSchema: z.ZodObject<{
    dismissed: z.ZodBoolean;
    canDismiss: z.ZodBoolean;
}, z.core.$strict>;
export declare const ReviewDefaultNoticeBodySchema: z.ZodObject<{
    action: z.ZodLiteral<"dismiss">;
}, z.core.$strict>;
export type ReviewDefaultNoticeAnswer = z.infer<typeof ReviewDefaultNoticeAnswerSchema>;
export declare const ReviewDefaultNoticeAnswerReaderSchema: z.ZodType<{
    dismissed: boolean;
    canDismiss: boolean;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    dismissed: boolean;
    canDismiss: boolean;
} & {
    [other: string]: unknown;
}, unknown>>;
