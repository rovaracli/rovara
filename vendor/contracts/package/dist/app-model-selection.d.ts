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
        displayName: z.ZodOptional<z.ZodString>;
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
        pick: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            job: z.ZodEnum<{
                plan: "plan";
                build: "build";
                plan_check: "plan_check";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            source: z.ZodString;
            rule: z.ZodEnum<{
                PINNED: "PINNED";
                KEPT_FROM_BEFORE: "KEPT_FROM_BEFORE";
                CHANGED_FOR_TASK: "CHANGED_FOR_TASK";
                SETUP: "SETUP";
                STEP_UP_FAILED_CHECKS: "STEP_UP_FAILED_CHECKS";
                STEP_UP_FORMAT: "STEP_UP_FORMAT";
                STEP_UP_HIGH_RISK: "STEP_UP_HIGH_RISK";
                REPLACED_RETIRED: "REPLACED_RETIRED";
            }>;
            by: z.ZodEnum<{
                setup: "setup";
                pin: "pin";
                task_override: "task_override";
                step_up: "step_up";
            }>;
            who: z.ZodOptional<z.ZodObject<{
                by: z.ZodString;
                at: z.ZodString;
            }, z.core.$strict>>;
            setup: z.ZodOptional<z.ZodObject<{
                pattern: z.ZodEnum<{
                    balanced: "balanced";
                    lowest_cost: "lowest_cost";
                    highest_assurance: "highest_assurance";
                    customize: "customize";
                }>;
                slot: z.ZodEnum<{
                    strong: "strong";
                    fast: "fast";
                }>;
                highRisk: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>>;
            ruleVersion: z.ZodNumber;
        }, z.core.$strict>>>;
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
    displayName: z.ZodOptional<z.ZodString>;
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
            displayName: z.ZodOptional<z.ZodString>;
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
            pick: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                job: z.ZodEnum<{
                    plan: "plan";
                    build: "build";
                    plan_check: "plan_check";
                    code_review: "code_review";
                    security_review: "security_review";
                }>;
                model: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
                source: z.ZodString;
                rule: z.ZodEnum<{
                    PINNED: "PINNED";
                    KEPT_FROM_BEFORE: "KEPT_FROM_BEFORE";
                    CHANGED_FOR_TASK: "CHANGED_FOR_TASK";
                    SETUP: "SETUP";
                    STEP_UP_FAILED_CHECKS: "STEP_UP_FAILED_CHECKS";
                    STEP_UP_FORMAT: "STEP_UP_FORMAT";
                    STEP_UP_HIGH_RISK: "STEP_UP_HIGH_RISK";
                    REPLACED_RETIRED: "REPLACED_RETIRED";
                }>;
                by: z.ZodEnum<{
                    setup: "setup";
                    pin: "pin";
                    task_override: "task_override";
                    step_up: "step_up";
                }>;
                who: z.ZodOptional<z.ZodObject<{
                    by: z.ZodString;
                    at: z.ZodString;
                }, z.core.$strict>>;
                setup: z.ZodOptional<z.ZodObject<{
                    pattern: z.ZodEnum<{
                        balanced: "balanced";
                        lowest_cost: "lowest_cost";
                        highest_assurance: "highest_assurance";
                        customize: "customize";
                    }>;
                    slot: z.ZodEnum<{
                        strong: "strong";
                        fast: "fast";
                    }>;
                    highRisk: z.ZodOptional<z.ZodLiteral<true>>;
                }, z.core.$strict>>;
                ruleVersion: z.ZodNumber;
            }, z.core.$strict>>>;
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
    setup: z.ZodOptional<z.ZodObject<{
        pattern: z.ZodNullable<z.ZodEnum<{
            balanced: "balanced";
            lowest_cost: "lowest_cost";
            highest_assurance: "highest_assurance";
            customize: "customize";
        }>>;
        slots: z.ZodOptional<z.ZodObject<{
            strong: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            fast: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        stepUp: z.ZodBoolean;
        replaced: z.ZodOptional<z.ZodObject<{
            strong: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            fast: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        implied: z.ZodOptional<z.ZodLiteral<true>>;
        proposal: z.ZodOptional<z.ZodObject<{
            pattern: z.ZodLiteral<"balanced">;
            slots: z.ZodObject<{
                strong: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
                fast: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>;
            oneModel: z.ZodBoolean;
            differentMakers: z.ZodOptional<z.ZodBoolean>;
            sameMaker: z.ZodOptional<z.ZodObject<{
                strong: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
                fast: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>>;
            stepUp: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            cheaper: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            onlyKind: z.ZodOptional<z.ZodBoolean>;
            newHere: z.ZodOptional<z.ZodArray<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>>;
            was: z.ZodOptional<z.ZodObject<{
                strong: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>>;
                fast: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        health: z.ZodOptional<z.ZodObject<{
            proposals: z.ZodArray<z.ZodObject<{
                slot: z.ZodEnum<{
                    strong: "strong";
                    fast: "fast";
                }>;
                instead: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
                state: z.ZodEnum<{
                    retired: "retired";
                    not_offered: "not_offered";
                    retiring: "retiring";
                    source_off: "source_off";
                }>;
                retiresOn: z.ZodOptional<z.ZodString>;
                replacement: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            banner: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        patterns: z.ZodOptional<z.ZodArray<z.ZodObject<{
            pattern: z.ZodEnum<{
                balanced: "balanced";
                lowest_cost: "lowest_cost";
                highest_assurance: "highest_assurance";
            }>;
            name: z.ZodString;
            forWords: z.ZodString;
            steps: z.ZodRecord<z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>, z.ZodEnum<{
                strong: "strong";
                fast: "fast";
            }>>;
            separateSession: z.ZodArray<z.ZodEnum<{
                plan: "plan";
                build: "build";
                pull_request: "pull_request";
                plan_check: "plan_check";
                understand: "understand";
                code_review: "code_review";
                security_review: "security_review";
            }>>;
            price: z.ZodOptional<z.ZodObject<{
                small: z.ZodObject<{
                    typicalMicros: z.ZodNumber;
                    upToMicros: z.ZodNumber;
                }, z.core.$strict>;
                standard: z.ZodObject<{
                    typicalMicros: z.ZodNumber;
                    upToMicros: z.ZodNumber;
                }, z.core.$strict>;
                priced: z.ZodBoolean;
                basis: z.ZodEnum<{
                    default: "default";
                    history: "history";
                }>;
                basisWords: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    models: z.ZodArray<z.ZodObject<{
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        displayName: z.ZodOptional<z.ZodString>;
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
            displayName?: string | undefined;
            fallback?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                used: string;
                wanted: string | null;
                reasonCode: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | "DEFAULT_MODEL_UNAVAILABLE" | "CHATGPT_PLAN_UNAVAILABLE" | "MODEL_CALL_REFUSED" | "CONFIGURED_FALLBACK";
            } & {
                [other: string]: unknown;
            }) | undefined;
            pick?: ({
                job: "unknown" | "plan" | "build" | "plan_check" | "code_review" | "security_review";
                model: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
                source: string;
                rule: "unknown" | "PINNED" | "KEPT_FROM_BEFORE" | "CHANGED_FOR_TASK" | "SETUP" | "STEP_UP_FAILED_CHECKS" | "STEP_UP_FORMAT" | "STEP_UP_HIGH_RISK" | "REPLACED_RETIRED";
                by: "unknown" | "setup" | "pin" | "task_override" | "step_up";
                ruleVersion: number;
                who?: ({
                    by: string;
                    at: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                setup?: ({
                    pattern: "unknown" | "balanced" | "lowest_cost" | "highest_assurance" | "customize";
                    slot: "unknown" | "strong" | "fast";
                    highRisk?: true | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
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
        displayName?: string | undefined;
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
    setup?: ({
        pattern: "unknown" | "balanced" | "lowest_cost" | "highest_assurance" | "customize" | null;
        stepUp: boolean;
        slots?: ({
            strong: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            fast: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
        } & {
            [other: string]: unknown;
        }) | undefined;
        replaced?: ({
            strong?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            fast?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        implied?: true | undefined;
        proposal?: ({
            pattern: "unknown" | "balanced";
            slots: {
                strong: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
                fast: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            };
            oneModel: boolean;
            differentMakers?: boolean | undefined;
            sameMaker?: ({
                strong: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
                fast: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            }) | undefined;
            stepUp?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            cheaper?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            onlyKind?: boolean | undefined;
            newHere?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            was?: ({
                strong?: ({
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                fast?: ({
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        health?: ({
            proposals: ({
                slot: "unknown" | "strong" | "fast";
                instead: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
                state: "unknown" | "retired" | "not_offered" | "retiring" | "source_off";
                retiresOn?: string | undefined;
                replacement?: ({
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            })[];
            banner?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        patterns?: ({
            pattern: "unknown" | "balanced" | "lowest_cost" | "highest_assurance";
            name: string;
            forWords: string;
            steps: {
                plan: "unknown" | "strong" | "fast";
                build: "unknown" | "strong" | "fast";
                pull_request: "unknown" | "strong" | "fast";
                plan_check: "unknown" | "strong" | "fast";
                understand: "unknown" | "strong" | "fast";
                code_review: "unknown" | "strong" | "fast";
                security_review: "unknown" | "strong" | "fast";
            } & {
                [other: string]: unknown;
            };
            separateSession: ("unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review")[];
            price?: ({
                small: {
                    typicalMicros: number;
                    upToMicros: number;
                } & {
                    [other: string]: unknown;
                };
                standard: {
                    typicalMicros: number;
                    upToMicros: number;
                } & {
                    [other: string]: unknown;
                };
                priced: boolean;
                basis: "unknown" | "default" | "history";
                basisWords?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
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
            displayName?: string | undefined;
            fallback?: ({
                stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
                used: string;
                wanted: string | null;
                reasonCode: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | "DEFAULT_MODEL_UNAVAILABLE" | "CHATGPT_PLAN_UNAVAILABLE" | "MODEL_CALL_REFUSED" | "CONFIGURED_FALLBACK";
            } & {
                [other: string]: unknown;
            }) | undefined;
            pick?: ({
                job: "unknown" | "plan" | "build" | "plan_check" | "code_review" | "security_review";
                model: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
                source: string;
                rule: "unknown" | "PINNED" | "KEPT_FROM_BEFORE" | "CHANGED_FOR_TASK" | "SETUP" | "STEP_UP_FAILED_CHECKS" | "STEP_UP_FORMAT" | "STEP_UP_HIGH_RISK" | "REPLACED_RETIRED";
                by: "unknown" | "setup" | "pin" | "task_override" | "step_up";
                ruleVersion: number;
                who?: ({
                    by: string;
                    at: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                setup?: ({
                    pattern: "unknown" | "balanced" | "lowest_cost" | "highest_assurance" | "customize";
                    slot: "unknown" | "strong" | "fast";
                    highRisk?: true | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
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
        displayName?: string | undefined;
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
    setup?: ({
        pattern: "unknown" | "balanced" | "lowest_cost" | "highest_assurance" | "customize" | null;
        stepUp: boolean;
        slots?: ({
            strong: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            fast: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
        } & {
            [other: string]: unknown;
        }) | undefined;
        replaced?: ({
            strong?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            fast?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        implied?: true | undefined;
        proposal?: ({
            pattern: "unknown" | "balanced";
            slots: {
                strong: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
                fast: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            };
            oneModel: boolean;
            differentMakers?: boolean | undefined;
            sameMaker?: ({
                strong: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
                fast: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            }) | undefined;
            stepUp?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            cheaper?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            onlyKind?: boolean | undefined;
            newHere?: ({
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            was?: ({
                strong?: ({
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                fast?: ({
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        health?: ({
            proposals: ({
                slot: "unknown" | "strong" | "fast";
                instead: {
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                };
                state: "unknown" | "retired" | "not_offered" | "retiring" | "source_off";
                retiresOn?: string | undefined;
                replacement?: ({
                    provider: string;
                    modelId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            })[];
            banner?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        patterns?: ({
            pattern: "unknown" | "balanced" | "lowest_cost" | "highest_assurance";
            name: string;
            forWords: string;
            steps: {
                plan: "unknown" | "strong" | "fast";
                build: "unknown" | "strong" | "fast";
                pull_request: "unknown" | "strong" | "fast";
                plan_check: "unknown" | "strong" | "fast";
                understand: "unknown" | "strong" | "fast";
                code_review: "unknown" | "strong" | "fast";
                security_review: "unknown" | "strong" | "fast";
            } & {
                [other: string]: unknown;
            };
            separateSession: ("unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review")[];
            price?: ({
                small: {
                    typicalMicros: number;
                    upToMicros: number;
                } & {
                    [other: string]: unknown;
                };
                standard: {
                    typicalMicros: number;
                    upToMicros: number;
                } & {
                    [other: string]: unknown;
                };
                priced: boolean;
                basis: "unknown" | "default" | "history";
                basisWords?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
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
}, z.core.$strict>], "action">;
export type ModelSelectionBody = z.infer<typeof ModelSelectionBodySchema>;
/** How strong the checks of a change are: a small change may get a lower-cost builder, a risky one always gets the strongest checks. */
export declare const MODEL_TIERS: readonly ["small", "standard", "risky"];
export declare const ModelTierSchema: z.ZodEnum<{
    small: "small";
    standard: "standard";
    risky: "risky";
}>;
/** The rules a company holds. `sources`/`makersAllowed` are "all" (nothing narrowed) or the names allowed; `rovaraAi: "never"` is "only our own keys". */
export declare const ModelRulesSchema: z.ZodObject<{
    sources: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
    rovaraAi: z.ZodEnum<{
        never: "never";
        fallback: "fallback";
    }>;
    makersAllowed: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
    minimumTier: z.ZodEnum<{
        small: "small";
        standard: "standard";
        risky: "risky";
    }>;
}, z.core.$strict>;
export type ModelRules = z.infer<typeof ModelRulesSchema>;
/** What a company that has never saved reads as: every source and maker allowed, no minimum above small, Rovara's AI as a fallback. (An own-key company starts on "never": the migration says so.) */
export declare const DEFAULT_MODEL_RULES: ModelRules;
/** The version of the words an owner accepts when a model below the bar is allowed to block. A new wording is a new version, so an old accept is never read as a yes to new words. */
export declare const ACCEPT_WORDS_VERSION = 1;
export declare const ModelAcceptSchema: z.ZodObject<{
    by: z.ZodString;
    at: z.ZodString;
    wordsVersion: z.ZodNumber;
}, z.core.$strict>;
/**
 * One job's pin: the model and where it runs, who pinned it and when. `keptFromBefore` is written by the migration, not by a person. `accept` is an owner's yes to a model below the bar blocking.
 * The settings an old step setting carried (thinking level, backup, "different from") travel on the pin so nothing a company set is lost.
 */
export declare const ModelPinSchema: z.ZodObject<{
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
    source: z.ZodString;
    by: z.ZodString;
    at: z.ZodString;
    keptFromBefore: z.ZodOptional<z.ZodLiteral<true>>;
    accept: z.ZodOptional<z.ZodObject<{
        by: z.ZodString;
        at: z.ZodString;
        wordsVersion: z.ZodNumber;
    }, z.core.$strict>>;
    locked: z.ZodOptional<z.ZodBoolean>;
    via: z.ZodOptional<z.ZodLiteral<"engine-model">>;
}, z.core.$strict>;
export type ModelPin = z.infer<typeof ModelPinSchema>;
export declare const ModelPinsSchema: z.ZodRecord<z.ZodEnum<{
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
    source: z.ZodString;
    by: z.ZodString;
    at: z.ZodString;
    keptFromBefore: z.ZodOptional<z.ZodLiteral<true>>;
    accept: z.ZodOptional<z.ZodObject<{
        by: z.ZodString;
        at: z.ZodString;
        wordsVersion: z.ZodNumber;
    }, z.core.$strict>>;
    locked: z.ZodOptional<z.ZodBoolean>;
    via: z.ZodOptional<z.ZodLiteral<"engine-model">>;
}, z.core.$strict>>;
export type ModelPins = z.infer<typeof ModelPinsSchema>;
/** The company record as the broker keeps it (`ORG#<company>#SETTINGS` / `MODEL_SELECTION_POLICY`, version 2). */
export declare const ModelPolicyRecordSchema: z.ZodObject<{
    version: z.ZodLiteral<2>;
    revision: z.ZodNumber;
    rules: z.ZodObject<{
        sources: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
        rovaraAi: z.ZodEnum<{
            never: "never";
            fallback: "fallback";
        }>;
        makersAllowed: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
        minimumTier: z.ZodEnum<{
            small: "small";
            standard: "standard";
            risky: "risky";
        }>;
    }, z.core.$strict>;
    pins: z.ZodRecord<z.ZodEnum<{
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
        source: z.ZodString;
        by: z.ZodString;
        at: z.ZodString;
        keptFromBefore: z.ZodOptional<z.ZodLiteral<true>>;
        accept: z.ZodOptional<z.ZodObject<{
            by: z.ZodString;
            at: z.ZodString;
            wordsVersion: z.ZodNumber;
        }, z.core.$strict>>;
        locked: z.ZodOptional<z.ZodBoolean>;
        via: z.ZodOptional<z.ZodLiteral<"engine-model">>;
    }, z.core.$strict>>;
    setup: z.ZodOptional<z.ZodObject<{
        pattern: z.ZodEnum<{
            balanced: "balanced";
            lowest_cost: "lowest_cost";
            highest_assurance: "highest_assurance";
            customize: "customize";
        }>;
        slots: z.ZodOptional<z.ZodObject<{
            strong: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            fast: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        stepUp: z.ZodBoolean;
        replaced: z.ZodOptional<z.ZodObject<{
            strong: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            fast: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        by: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelPolicyRecord = z.infer<typeof ModelPolicyRecordSchema>;
/**
 * What the Save bar sends, against the revision it was drawn from. A MERGE onto the current record: `rules` absent keeps the rules as they are; a job absent from `pins` keeps its pin as it is (a pin kept from before
 * stays kept); a job set to `null` is the explicit "Let Rovara pick" (its pin is removed). A pin that names the same choice as the current one keeps who made it; `accept: true` is an owner's accept.
 */
export declare const ModelPinInputSchema: z.ZodObject<{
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
    accept: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type ModelPinInput = z.infer<typeof ModelPinInputSchema>;
export declare const ModelPolicyDraftSchema: z.ZodObject<{
    expectedRevision: z.ZodNumber;
    rules: z.ZodOptional<z.ZodObject<{
        sources: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
        rovaraAi: z.ZodEnum<{
            never: "never";
            fallback: "fallback";
        }>;
        makersAllowed: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
        minimumTier: z.ZodEnum<{
            small: "small";
            standard: "standard";
            risky: "risky";
        }>;
    }, z.core.$strict>>;
    pins: z.ZodRecord<z.ZodEnum<{
        plan: "plan";
        build: "build";
        pull_request: "pull_request";
        plan_check: "plan_check";
        understand: "understand";
        code_review: "code_review";
        security_review: "security_review";
    }> & z.core.$partial, z.ZodNullable<z.ZodObject<{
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
        accept: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>>;
    setup: z.ZodOptional<z.ZodObject<{
        pattern: z.ZodEnum<{
            balanced: "balanced";
            lowest_cost: "lowest_cost";
            highest_assurance: "highest_assurance";
            customize: "customize";
        }>;
        slots: z.ZodOptional<z.ZodObject<{
            strong: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            fast: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        stepUp: z.ZodOptional<z.ZodBoolean>;
        replaced: z.ZodOptional<z.ZodObject<{
            strong: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            fast: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelPolicyDraft = z.infer<typeof ModelPolicyDraftSchema>;
/** What a record reads as to a person: the rules and, per job, the pinned model. */
export declare const ModelPolicyViewSchema: z.ZodObject<{
    revision: z.ZodNumber;
    rules: z.ZodObject<{
        sources: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
        rovaraAi: z.ZodEnum<{
            never: "never";
            fallback: "fallback";
        }>;
        makersAllowed: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
        minimumTier: z.ZodEnum<{
            small: "small";
            standard: "standard";
            risky: "risky";
        }>;
    }, z.core.$strict>;
    pins: z.ZodRecord<z.ZodEnum<{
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
        source: z.ZodString;
        by: z.ZodString;
        at: z.ZodString;
        keptFromBefore: z.ZodOptional<z.ZodLiteral<true>>;
        accept: z.ZodOptional<z.ZodObject<{
            by: z.ZodString;
            at: z.ZodString;
            wordsVersion: z.ZodNumber;
        }, z.core.$strict>>;
        locked: z.ZodOptional<z.ZodBoolean>;
        via: z.ZodOptional<z.ZodLiteral<"engine-model">>;
    }, z.core.$strict>>;
    setup: z.ZodOptional<z.ZodObject<{
        pattern: z.ZodEnum<{
            balanced: "balanced";
            lowest_cost: "lowest_cost";
            highest_assurance: "highest_assurance";
            customize: "customize";
        }>;
        slots: z.ZodOptional<z.ZodObject<{
            strong: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            fast: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        stepUp: z.ZodBoolean;
        replaced: z.ZodOptional<z.ZodObject<{
            strong: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            fast: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        by: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelPolicyView = z.infer<typeof ModelPolicyViewSchema>;
/** `GET /v1/dev/company/model-policy`: the record as it reads now (what the page draws and drafts against). `migratesOnSave`: the stored row is not version 2 yet, so the pins kept from before and the rules shown are
 * what the first Save will write (the migration of design 2.4); nothing is written by the read. */
export declare const ModelPolicyCurrentSchema: z.ZodObject<{
    revision: z.ZodNumber;
    rules: z.ZodObject<{
        sources: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
        rovaraAi: z.ZodEnum<{
            never: "never";
            fallback: "fallback";
        }>;
        makersAllowed: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
        minimumTier: z.ZodEnum<{
            small: "small";
            standard: "standard";
            risky: "risky";
        }>;
    }, z.core.$strict>;
    pins: z.ZodRecord<z.ZodEnum<{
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
        source: z.ZodString;
        by: z.ZodString;
        at: z.ZodString;
        keptFromBefore: z.ZodOptional<z.ZodLiteral<true>>;
        accept: z.ZodOptional<z.ZodObject<{
            by: z.ZodString;
            at: z.ZodString;
            wordsVersion: z.ZodNumber;
        }, z.core.$strict>>;
        locked: z.ZodOptional<z.ZodBoolean>;
        via: z.ZodOptional<z.ZodLiteral<"engine-model">>;
    }, z.core.$strict>>;
    setup: z.ZodOptional<z.ZodObject<{
        pattern: z.ZodEnum<{
            balanced: "balanced";
            lowest_cost: "lowest_cost";
            highest_assurance: "highest_assurance";
            customize: "customize";
        }>;
        slots: z.ZodOptional<z.ZodObject<{
            strong: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            fast: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        stepUp: z.ZodBoolean;
        replaced: z.ZodOptional<z.ZodObject<{
            strong: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            fast: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        by: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
    migratesOnSave: z.ZodBoolean;
}, z.core.$strict>;
export type ModelPolicyCurrent = z.infer<typeof ModelPolicyCurrentSchema>;
/** One thing a Save changes, in fixed words: what it is, what it was, what it becomes, and what that does. The same words are shown by Preview and kept by Save. */
export declare const ModelPolicyChangeSchema: z.ZodObject<{
    what: z.ZodString;
    before: z.ZodString;
    after: z.ZodString;
    effects: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type ModelPolicyChange = z.infer<typeof ModelPolicyChangeSchema>;
export declare const ModelPolicyPreviewSchema: z.ZodObject<{
    revision: z.ZodNumber;
    before: z.ZodObject<{
        revision: z.ZodNumber;
        rules: z.ZodObject<{
            sources: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
            rovaraAi: z.ZodEnum<{
                never: "never";
                fallback: "fallback";
            }>;
            makersAllowed: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
            minimumTier: z.ZodEnum<{
                small: "small";
                standard: "standard";
                risky: "risky";
            }>;
        }, z.core.$strict>;
        pins: z.ZodRecord<z.ZodEnum<{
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
            source: z.ZodString;
            by: z.ZodString;
            at: z.ZodString;
            keptFromBefore: z.ZodOptional<z.ZodLiteral<true>>;
            accept: z.ZodOptional<z.ZodObject<{
                by: z.ZodString;
                at: z.ZodString;
                wordsVersion: z.ZodNumber;
            }, z.core.$strict>>;
            locked: z.ZodOptional<z.ZodBoolean>;
            via: z.ZodOptional<z.ZodLiteral<"engine-model">>;
        }, z.core.$strict>>;
        setup: z.ZodOptional<z.ZodObject<{
            pattern: z.ZodEnum<{
                balanced: "balanced";
                lowest_cost: "lowest_cost";
                highest_assurance: "highest_assurance";
                customize: "customize";
            }>;
            slots: z.ZodOptional<z.ZodObject<{
                strong: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
                fast: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>>;
            stepUp: z.ZodBoolean;
            replaced: z.ZodOptional<z.ZodObject<{
                strong: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>>;
                fast: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            by: z.ZodString;
            at: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    after: z.ZodObject<{
        revision: z.ZodNumber;
        rules: z.ZodObject<{
            sources: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
            rovaraAi: z.ZodEnum<{
                never: "never";
                fallback: "fallback";
            }>;
            makersAllowed: z.ZodUnion<readonly [z.ZodLiteral<"all">, z.ZodArray<z.ZodString>]>;
            minimumTier: z.ZodEnum<{
                small: "small";
                standard: "standard";
                risky: "risky";
            }>;
        }, z.core.$strict>;
        pins: z.ZodRecord<z.ZodEnum<{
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
            source: z.ZodString;
            by: z.ZodString;
            at: z.ZodString;
            keptFromBefore: z.ZodOptional<z.ZodLiteral<true>>;
            accept: z.ZodOptional<z.ZodObject<{
                by: z.ZodString;
                at: z.ZodString;
                wordsVersion: z.ZodNumber;
            }, z.core.$strict>>;
            locked: z.ZodOptional<z.ZodBoolean>;
            via: z.ZodOptional<z.ZodLiteral<"engine-model">>;
        }, z.core.$strict>>;
        setup: z.ZodOptional<z.ZodObject<{
            pattern: z.ZodEnum<{
                balanced: "balanced";
                lowest_cost: "lowest_cost";
                highest_assurance: "highest_assurance";
                customize: "customize";
            }>;
            slots: z.ZodOptional<z.ZodObject<{
                strong: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
                fast: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>>;
            stepUp: z.ZodBoolean;
            replaced: z.ZodOptional<z.ZodObject<{
                strong: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>>;
                fast: z.ZodOptional<z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            by: z.ZodString;
            at: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    changes: z.ZodArray<z.ZodObject<{
        what: z.ZodString;
        before: z.ZodString;
        after: z.ZodString;
        effects: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ModelPolicyPreview = z.infer<typeof ModelPolicyPreviewSchema>;
