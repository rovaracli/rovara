import { z } from "zod";
/** What decided the model a step uses (the hosted product's reasons, plus the install's own default). */
export declare const MODEL_STEP_REASONS: readonly ["COMPANY_LOCK", "PROJECT_CHOICE", "COMPANY_DEFAULT", "PROJECT_SELECTION", "PROJECT_DEFAULT", "BUILTIN_DEFAULT", "PERSONAL_PLAN_DEFAULT", "RECIPE_DEFAULT", "APPROVED_SAME_MODEL", "DEFAULT_DIFFERENT_COMPANY", "INSTALL_MODEL"];
export declare const ModelStepViewSchema: z.ZodObject<{
    stage: z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    setting: z.ZodNullable<z.ZodObject<{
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
    effective: z.ZodOptional<z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        thinkingLevel: z.ZodNullable<z.ZodEnum<{
            off: "off";
            minimal: "minimal";
            low: "low";
            medium: "medium";
            high: "high";
            xhigh: "xhigh";
        }>>;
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
            INSTALL_MODEL: "INSTALL_MODEL";
        }>;
        sameModelAsChecked: z.ZodBoolean;
        fallback: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            used: z.ZodString;
            wanted: z.ZodNullable<z.ZodString>;
            reasonCode: z.ZodEnum<{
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
                DEFAULT_MODEL_UNAVAILABLE: "DEFAULT_MODEL_UNAVAILABLE";
                CHATGPT_PLAN_UNAVAILABLE: "CHATGPT_PLAN_UNAVAILABLE";
                MODEL_CALL_REFUSED: "MODEL_CALL_REFUSED";
                CONFIGURED_FALLBACK: "CONFIGURED_FALLBACK";
            }>;
        }, z.core.$strict>>;
        priceUsdPerMillion: z.ZodOptional<z.ZodObject<{
            input: z.ZodNumber;
            output: z.ZodNumber;
            source: z.ZodEnum<{
                provider: "provider";
                catalog: "catalog";
                "built-in": "built-in";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    refusal: z.ZodOptional<z.ZodObject<{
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
            NO_MODEL: "NO_MODEL";
        }>;
        words: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelStepView = z.infer<typeof ModelStepViewSchema>;
export declare const ModelChoiceViewSchema: z.ZodObject<{
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    company: z.ZodString;
    label: z.ZodString;
    priced: z.ZodBoolean;
    priceUsdPerMillion: z.ZodOptional<z.ZodObject<{
        input: z.ZodNumber;
        output: z.ZodNumber;
        source: z.ZodEnum<{
            provider: "provider";
            catalog: "catalog";
            "built-in": "built-in";
        }>;
    }, z.core.$strict>>;
    usable: z.ZodBoolean;
}, z.core.$strict>;
export type ModelChoiceView = z.infer<typeof ModelChoiceViewSchema>;
export declare const ModelSelectionStateSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    revision: z.ZodNumber;
    reviewDefault: z.ZodEnum<{
        "install-model": "install-model";
        "different-company": "different-company";
    }>;
    runLimit: z.ZodObject<{
        enforced: z.ZodBoolean;
    }, z.core.$strict>;
    install: z.ZodNullable<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    steps: z.ZodArray<z.ZodObject<{
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            pull_request: "pull_request";
            plan_check: "plan_check";
            understand: "understand";
            code_review: "code_review";
            security_review: "security_review";
        }>;
        setting: z.ZodNullable<z.ZodObject<{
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
        effective: z.ZodOptional<z.ZodObject<{
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            thinkingLevel: z.ZodNullable<z.ZodEnum<{
                off: "off";
                minimal: "minimal";
                low: "low";
                medium: "medium";
                high: "high";
                xhigh: "xhigh";
            }>>;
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
                INSTALL_MODEL: "INSTALL_MODEL";
            }>;
            sameModelAsChecked: z.ZodBoolean;
            fallback: z.ZodOptional<z.ZodObject<{
                stage: z.ZodEnum<{
                    plan: "plan";
                    build: "build";
                    pull_request: "pull_request";
                    plan_check: "plan_check";
                    understand: "understand";
                    code_review: "code_review";
                    security_review: "security_review";
                }>;
                used: z.ZodString;
                wanted: z.ZodNullable<z.ZodString>;
                reasonCode: z.ZodEnum<{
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
                    DEFAULT_MODEL_UNAVAILABLE: "DEFAULT_MODEL_UNAVAILABLE";
                    CHATGPT_PLAN_UNAVAILABLE: "CHATGPT_PLAN_UNAVAILABLE";
                    MODEL_CALL_REFUSED: "MODEL_CALL_REFUSED";
                    CONFIGURED_FALLBACK: "CONFIGURED_FALLBACK";
                }>;
            }, z.core.$strict>>;
            priceUsdPerMillion: z.ZodOptional<z.ZodObject<{
                input: z.ZodNumber;
                output: z.ZodNumber;
                source: z.ZodEnum<{
                    provider: "provider";
                    catalog: "catalog";
                    "built-in": "built-in";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        refusal: z.ZodOptional<z.ZodObject<{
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
                NO_MODEL: "NO_MODEL";
            }>;
            words: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    models: z.ZodArray<z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        company: z.ZodString;
        label: z.ZodString;
        priced: z.ZodBoolean;
        priceUsdPerMillion: z.ZodOptional<z.ZodObject<{
            input: z.ZodNumber;
            output: z.ZodNumber;
            source: z.ZodEnum<{
                provider: "provider";
                catalog: "catalog";
                "built-in": "built-in";
            }>;
        }, z.core.$strict>>;
        usable: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelSelectionState = z.infer<typeof ModelSelectionStateSchema>;
export declare const ModelSelectionStateReaderSchema: z.ZodType<{
    version: 1;
    revision: number;
    reviewDefault: "unknown" | "install-model" | "different-company";
    runLimit: {
        enforced: boolean;
    } & {
        [other: string]: unknown;
    };
    install: ({
        provider: string;
        modelId: string;
    } & {
        [other: string]: unknown;
    }) | null;
    steps: ({
        stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
        setting: ({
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
        effective?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            thinkingLevel: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | "xhigh" | null;
            reason: "unknown" | "COMPANY_LOCK" | "PROJECT_CHOICE" | "COMPANY_DEFAULT" | "BUILTIN_DEFAULT" | "PROJECT_SELECTION" | "PROJECT_DEFAULT" | "PERSONAL_PLAN_DEFAULT" | "RECIPE_DEFAULT" | "APPROVED_SAME_MODEL" | "DEFAULT_DIFFERENT_COMPANY" | "INSTALL_MODEL";
            sameModelAsChecked: boolean;
            fallback?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                used: string;
                wanted: string | null;
                reasonCode: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | "DEFAULT_MODEL_UNAVAILABLE" | "CHATGPT_PLAN_UNAVAILABLE" | "MODEL_CALL_REFUSED" | "CONFIGURED_FALLBACK";
            } & {
                [other: string]: unknown;
            }) | undefined;
            priceUsdPerMillion?: ({
                input: number;
                output: number;
                source: "unknown" | "provider" | "catalog" | "built-in";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        refusal?: ({
            code: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | "NO_MODEL";
            words: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    })[];
    models: ({
        model: {
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        };
        company: string;
        label: string;
        priced: boolean;
        usable: boolean;
        priceUsdPerMillion?: ({
            input: number;
            output: number;
            source: "unknown" | "provider" | "catalog" | "built-in";
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    })[];
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    version: 1;
    revision: number;
    reviewDefault: "unknown" | "install-model" | "different-company";
    runLimit: {
        enforced: boolean;
    } & {
        [other: string]: unknown;
    };
    install: ({
        provider: string;
        modelId: string;
    } & {
        [other: string]: unknown;
    }) | null;
    steps: ({
        stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
        setting: ({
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
        effective?: ({
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            thinkingLevel: "unknown" | "off" | "minimal" | "low" | "medium" | "high" | "xhigh" | null;
            reason: "unknown" | "COMPANY_LOCK" | "PROJECT_CHOICE" | "COMPANY_DEFAULT" | "BUILTIN_DEFAULT" | "PROJECT_SELECTION" | "PROJECT_DEFAULT" | "PERSONAL_PLAN_DEFAULT" | "RECIPE_DEFAULT" | "APPROVED_SAME_MODEL" | "DEFAULT_DIFFERENT_COMPANY" | "INSTALL_MODEL";
            sameModelAsChecked: boolean;
            fallback?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                used: string;
                wanted: string | null;
                reasonCode: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | "DEFAULT_MODEL_UNAVAILABLE" | "CHATGPT_PLAN_UNAVAILABLE" | "MODEL_CALL_REFUSED" | "CONFIGURED_FALLBACK";
            } & {
                [other: string]: unknown;
            }) | undefined;
            priceUsdPerMillion?: ({
                input: number;
                output: number;
                source: "unknown" | "provider" | "catalog" | "built-in";
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        refusal?: ({
            code: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | "NO_MODEL";
            words: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    })[];
    models: ({
        model: {
            provider: string;
            modelId: string;
        } & {
            [other: string]: unknown;
        };
        company: string;
        label: string;
        priced: boolean;
        usable: boolean;
        priceUsdPerMillion?: ({
            input: number;
            output: number;
            source: "unknown" | "provider" | "catalog" | "built-in";
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    })[];
} & {
    [other: string]: unknown;
}, unknown>>;
/** What the local page sends. The server decides whether it may apply; a refusal comes back in its own words. */
export declare const ModelSelectionBodySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"set">;
    stage: z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    choice: z.ZodObject<{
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
    expectedRevision: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"clear">;
    stage: z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    expectedRevision: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"review-default">;
    value: z.ZodEnum<{
        "install-model": "install-model";
        "different-company": "different-company";
    }>;
    expectedRevision: z.ZodNumber;
}, z.core.$strict>], "action">;
export type ModelSelectionBody = z.infer<typeof ModelSelectionBodySchema>;
