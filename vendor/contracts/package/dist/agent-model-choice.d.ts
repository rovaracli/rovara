import { z } from "zod";
import type { ModelIdentifier } from "./models-node.js";
/** A gateway model name: legacy Claude/Bedrock names or an exact OpenRouter vendor/model ID. No URL, spaces or separators. */
export declare const AGENT_MODEL_NAME: RegExp;
/** The most models one company's list may hold: OpenRouter's live list is several hundred. */
export declare const OFFERED_AGENT_MODELS_MAX = 512;
/**
 * The most bytes the offered list's JSON may take, from the schema's own worst case: one entry is at most about 2.7 KiB (a 160-character model and identity id, two 512-character identity
 * strings, every optional fact, five job ratings with their scores), so 512 entries plus 64 reviewer rows and the envelope fit under this. The readers (broker, CLI) read up to it and a test builds the worst case.
 */
export declare const OFFERED_AGENT_MODELS_BODY_MAX_BYTES: number;
/**
 * The request header a reader sends to ask the gateway for the model facts (maker, strengthOrder, ratings, lifecycle, status) and the larger body they need. OPT-IN because the offered entry is
 * `.strict()`: a broker older than these fields (prod Code before slice 1, a beta broker the gateway was deployed ahead of) refuses an entry with a member it does not know, and a refused list makes no
 * model servable. A gateway sends the facts only to a reader that asks, and answers every other reader the shape and size it always took (OFFERED_AGENT_MODELS_BODY_MAX_BYTES_WITHOUT_FACTS).
 */
export declare const OFFERED_FACTS_HEADER = "x-rovara-offered-facts";
export declare const OFFERED_FACTS_HEADER_VALUE = "1";
/**
 * The request header a reader sends to ask the gateway to say, beside the flat list, which source offers which model (`sources`, below). OPT-IN for the same reason as the facts: the list is `.strict()`, so a broker older than
 * `sources` refuses an answer that carries it. A gateway sends the groups only to a reader that asks and answers every other reader exactly as before.
 */
export declare const OFFERED_GROUPS_HEADER = "x-rovara-offered-groups";
export declare const OFFERED_GROUPS_HEADER_VALUE = "1";
/** The body limit of a reader that does not ask for the facts (every reader before slice 1): the gateway keeps an answer without facts under it. */
export declare const OFFERED_AGENT_MODELS_BODY_MAX_BYTES_WITHOUT_FACTS: number;
/** The most hosted reviewer models one list may name (a review reserves its whole ceiling up front, so this stays the short curated cap). */
export declare const REVIEWER_ACCESS_MODELS_MAX = 64;
/** The most a model's list price may be, in US dollars per million tokens. */
export declare const OFFERED_PRICE_USD_MAX = 10000;
/**
 * DEC 254zzz96 (2): the gateway may say a model's list price (US dollars per million input and output tokens), for display on the company's
 * step models card only. Optional: a gateway that does not publish prices answers exactly as before. Nothing in the engine chooses or limits by it,
 * and the broker never stores it (stored-agent-model-choice.ts keeps the names only).
 */
export declare const OfferedModelPriceSchema: z.ZodObject<{
    inputUsdPerMillion: z.ZodNumber;
    outputUsdPerMillion: z.ZodNumber;
}, z.core.$strict>;
/** The model's own limits, from the live OpenRouter list: its context window and its longest answer, in tokens. Code prefers them to its built-in guesses for a model it does not know. */
export declare const OfferedModelLimitsSchema: z.ZodObject<{
    contextWindow: z.ZodNumber;
    maxOutputTokens: z.ZodNumber;
}, z.core.$strict>;
/**
 * A model's retirement, as data from its provider (a list's lifecycle dates, or one dated entry an operator made from the vendor's own page): the first day the provider no longer serves it (`YYYY-MM-DD`, UTC)
 * and the replacement the provider named, a model name. On an offered model it is a warning (the model still works until the day); in `retired` it is a model already shut down.
 */
export declare const ModelRetirementDaySchema: z.ZodString;
export declare const OfferedModelRetirementSchema: z.ZodObject<{
    on: z.ZodString;
    replacement: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const RetiredAgentModelSchema: z.ZodObject<{
    model: z.ZodString;
    on: z.ZodString;
    replacement: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type RetiredAgentModel = z.infer<typeof RetiredAgentModelSchema>;
/**
 * Optional facts about a live OpenRouter model (all additive; a gateway that sends none answers exactly as before): `priceKnown: false` in place of `price` (OpenRouter lists no price, as for a router),
 * `free` (a `:free` model: rate-limited, and the provider may keep prompts), `tested` (one of the models Rovara proved by hand), `limits`.
 */
export declare const OfferedAgentModelSchema: z.ZodObject<{
    displayName: z.ZodOptional<z.ZodString>;
    model: z.ZodString;
    price: z.ZodOptional<z.ZodObject<{
        inputUsdPerMillion: z.ZodNumber;
        outputUsdPerMillion: z.ZodNumber;
    }, z.core.$strict>>;
    identity: z.ZodOptional<z.ZodObject<{
        provider: z.ZodLiteral<"openrouter">;
        sourceId: z.ZodString;
        connectionRevision: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    priceKnown: z.ZodOptional<z.ZodLiteral<false>>;
    free: z.ZodOptional<z.ZodLiteral<true>>;
    tested: z.ZodOptional<z.ZodLiteral<true>>;
    limits: z.ZodOptional<z.ZodObject<{
        contextWindow: z.ZodNumber;
        maxOutputTokens: z.ZodNumber;
    }, z.core.$strict>>;
    maker: z.ZodOptional<z.ZodString>;
    strengthOrder: z.ZodOptional<z.ZodNumber>;
    ratings: z.ZodOptional<z.ZodObject<{
        plan_check: z.ZodOptional<z.ZodObject<{
            band: z.ZodEnum<{
                none: "none";
                light: "light";
                full: "full";
            }>;
            source: z.ZodEnum<{
                "stop-gap": "stop-gap";
                "gating-test": "gating-test";
                "real-tasks": "real-tasks";
                "operator-removed": "operator-removed";
            }>;
            at: z.ZodString;
            score: z.ZodOptional<z.ZodObject<{
                caught: z.ZodNumber;
                of: z.ZodNumber;
                wrongBlocks: z.ZodNumber;
                ofCorrect: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        code_review: z.ZodOptional<z.ZodObject<{
            band: z.ZodEnum<{
                none: "none";
                light: "light";
                full: "full";
            }>;
            source: z.ZodEnum<{
                "stop-gap": "stop-gap";
                "gating-test": "gating-test";
                "real-tasks": "real-tasks";
                "operator-removed": "operator-removed";
            }>;
            at: z.ZodString;
            score: z.ZodOptional<z.ZodObject<{
                caught: z.ZodNumber;
                of: z.ZodNumber;
                wrongBlocks: z.ZodNumber;
                ofCorrect: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        security_review: z.ZodOptional<z.ZodObject<{
            band: z.ZodEnum<{
                none: "none";
                light: "light";
                full: "full";
            }>;
            source: z.ZodEnum<{
                "stop-gap": "stop-gap";
                "gating-test": "gating-test";
                "real-tasks": "real-tasks";
                "operator-removed": "operator-removed";
            }>;
            at: z.ZodString;
            score: z.ZodOptional<z.ZodObject<{
                caught: z.ZodNumber;
                of: z.ZodNumber;
                wrongBlocks: z.ZodNumber;
                ofCorrect: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        build: z.ZodOptional<z.ZodObject<{
            band: z.ZodEnum<{
                none: "none";
                light: "light";
                full: "full";
            }>;
            source: z.ZodEnum<{
                "stop-gap": "stop-gap";
                "gating-test": "gating-test";
                "real-tasks": "real-tasks";
                "operator-removed": "operator-removed";
            }>;
            at: z.ZodString;
            score: z.ZodOptional<z.ZodObject<{
                caught: z.ZodNumber;
                of: z.ZodNumber;
                wrongBlocks: z.ZodNumber;
                ofCorrect: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        quick: z.ZodOptional<z.ZodObject<{
            band: z.ZodEnum<{
                none: "none";
                light: "light";
                full: "full";
            }>;
            source: z.ZodEnum<{
                "stop-gap": "stop-gap";
                "gating-test": "gating-test";
                "real-tasks": "real-tasks";
                "operator-removed": "operator-removed";
            }>;
            at: z.ZodString;
            score: z.ZodOptional<z.ZodObject<{
                caught: z.ZodNumber;
                of: z.ZodNumber;
                wrongBlocks: z.ZodNumber;
                ofCorrect: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    lifecycle: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"active">;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"retiring">;
        legacyAt: z.ZodOptional<z.ZodString>;
        endOfLifeAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "state">>;
    status: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"ok">;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"waiting_for_check">;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"failed_check">;
        reason: z.ZodString;
    }, z.core.$strict>], "state">>;
    retiring: z.ZodOptional<z.ZodObject<{
        on: z.ZodString;
        replacement: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type OfferedAgentModel = z.infer<typeof OfferedAgentModelSchema>;
/** The plain label of each source's group, as a word the apps look up (never prose from the gateway): "Your Bedrock", "Rovara's AI", "Your OpenAI key", "Your OpenRouter key", "Your endpoint", "Your Anthropic key". */
export declare const OFFERED_SOURCE_LABEL_KEYS: {
    readonly rovara: "rovara_ai";
    readonly anthropic_key: "own_anthropic_key";
    readonly bedrock_byo: "own_bedrock";
    readonly openai_key: "own_openai_key";
    readonly openrouter_key: "own_openrouter_key";
    readonly custom_endpoint: "own_endpoint";
};
/**
 * One source's models of the company's list, as the gateway's answer groups them (`sources`): the source that would run and pay for each model. The groups are in the company's saved source order and a model is in the FIRST
 * source that offers it (the one the agent route admits a call on); a later source that also offers it does not repeat it. Only names of the flat list.
 */
export declare const OfferedSourceGroupSchema: z.ZodObject<{
    source: z.ZodEnum<{
        rovara: "rovara";
        anthropic_key: "anthropic_key";
        bedrock_byo: "bedrock_byo";
        openai_key: "openai_key";
        openrouter_key: "openrouter_key";
        custom_endpoint: "custom_endpoint";
    }>;
    labelKey: z.ZodEnum<{
        rovara_ai: "rovara_ai";
        own_anthropic_key: "own_anthropic_key";
        own_bedrock: "own_bedrock";
        own_openai_key: "own_openai_key";
        own_openrouter_key: "own_openrouter_key";
        own_endpoint: "own_endpoint";
    }>;
    models: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type OfferedSourceGroup = z.infer<typeof OfferedSourceGroupSchema>;
/** What the gateway offers one company's agents. Never empty (a gateway that offers none answers a refusal instead), and a model is listed once. */
export declare const OfferedAgentModelsSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    models: z.ZodArray<z.ZodObject<{
        displayName: z.ZodOptional<z.ZodString>;
        model: z.ZodString;
        price: z.ZodOptional<z.ZodObject<{
            inputUsdPerMillion: z.ZodNumber;
            outputUsdPerMillion: z.ZodNumber;
        }, z.core.$strict>>;
        identity: z.ZodOptional<z.ZodObject<{
            provider: z.ZodLiteral<"openrouter">;
            sourceId: z.ZodString;
            connectionRevision: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        priceKnown: z.ZodOptional<z.ZodLiteral<false>>;
        free: z.ZodOptional<z.ZodLiteral<true>>;
        tested: z.ZodOptional<z.ZodLiteral<true>>;
        limits: z.ZodOptional<z.ZodObject<{
            contextWindow: z.ZodNumber;
            maxOutputTokens: z.ZodNumber;
        }, z.core.$strict>>;
        maker: z.ZodOptional<z.ZodString>;
        strengthOrder: z.ZodOptional<z.ZodNumber>;
        ratings: z.ZodOptional<z.ZodObject<{
            plan_check: z.ZodOptional<z.ZodObject<{
                band: z.ZodEnum<{
                    none: "none";
                    light: "light";
                    full: "full";
                }>;
                source: z.ZodEnum<{
                    "stop-gap": "stop-gap";
                    "gating-test": "gating-test";
                    "real-tasks": "real-tasks";
                    "operator-removed": "operator-removed";
                }>;
                at: z.ZodString;
                score: z.ZodOptional<z.ZodObject<{
                    caught: z.ZodNumber;
                    of: z.ZodNumber;
                    wrongBlocks: z.ZodNumber;
                    ofCorrect: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            code_review: z.ZodOptional<z.ZodObject<{
                band: z.ZodEnum<{
                    none: "none";
                    light: "light";
                    full: "full";
                }>;
                source: z.ZodEnum<{
                    "stop-gap": "stop-gap";
                    "gating-test": "gating-test";
                    "real-tasks": "real-tasks";
                    "operator-removed": "operator-removed";
                }>;
                at: z.ZodString;
                score: z.ZodOptional<z.ZodObject<{
                    caught: z.ZodNumber;
                    of: z.ZodNumber;
                    wrongBlocks: z.ZodNumber;
                    ofCorrect: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            security_review: z.ZodOptional<z.ZodObject<{
                band: z.ZodEnum<{
                    none: "none";
                    light: "light";
                    full: "full";
                }>;
                source: z.ZodEnum<{
                    "stop-gap": "stop-gap";
                    "gating-test": "gating-test";
                    "real-tasks": "real-tasks";
                    "operator-removed": "operator-removed";
                }>;
                at: z.ZodString;
                score: z.ZodOptional<z.ZodObject<{
                    caught: z.ZodNumber;
                    of: z.ZodNumber;
                    wrongBlocks: z.ZodNumber;
                    ofCorrect: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            build: z.ZodOptional<z.ZodObject<{
                band: z.ZodEnum<{
                    none: "none";
                    light: "light";
                    full: "full";
                }>;
                source: z.ZodEnum<{
                    "stop-gap": "stop-gap";
                    "gating-test": "gating-test";
                    "real-tasks": "real-tasks";
                    "operator-removed": "operator-removed";
                }>;
                at: z.ZodString;
                score: z.ZodOptional<z.ZodObject<{
                    caught: z.ZodNumber;
                    of: z.ZodNumber;
                    wrongBlocks: z.ZodNumber;
                    ofCorrect: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            quick: z.ZodOptional<z.ZodObject<{
                band: z.ZodEnum<{
                    none: "none";
                    light: "light";
                    full: "full";
                }>;
                source: z.ZodEnum<{
                    "stop-gap": "stop-gap";
                    "gating-test": "gating-test";
                    "real-tasks": "real-tasks";
                    "operator-removed": "operator-removed";
                }>;
                at: z.ZodString;
                score: z.ZodOptional<z.ZodObject<{
                    caught: z.ZodNumber;
                    of: z.ZodNumber;
                    wrongBlocks: z.ZodNumber;
                    ofCorrect: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        lifecycle: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"active">;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"retiring">;
            legacyAt: z.ZodOptional<z.ZodString>;
            endOfLifeAt: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "state">>;
        status: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            state: z.ZodLiteral<"ok">;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"waiting_for_check">;
        }, z.core.$strict>, z.ZodObject<{
            state: z.ZodLiteral<"failed_check">;
            reason: z.ZodString;
        }, z.core.$strict>], "state">>;
        retiring: z.ZodOptional<z.ZodObject<{
            on: z.ZodString;
            replacement: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    sources: z.ZodOptional<z.ZodArray<z.ZodObject<{
        source: z.ZodEnum<{
            rovara: "rovara";
            anthropic_key: "anthropic_key";
            bedrock_byo: "bedrock_byo";
            openai_key: "openai_key";
            openrouter_key: "openrouter_key";
            custom_endpoint: "custom_endpoint";
        }>;
        labelKey: z.ZodEnum<{
            rovara_ai: "rovara_ai";
            own_anthropic_key: "own_anthropic_key";
            own_bedrock: "own_bedrock";
            own_openai_key: "own_openai_key";
            own_openrouter_key: "own_openrouter_key";
            own_endpoint: "own_endpoint";
        }>;
        models: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>>;
    retired: z.ZodOptional<z.ZodArray<z.ZodObject<{
        model: z.ZodString;
        on: z.ZodString;
        replacement: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    reviewerAccess: z.ZodOptional<z.ZodObject<{
        companyId: z.ZodString;
        companyLimitUsd: z.ZodNumber;
        models: z.ZodArray<z.ZodObject<{
            model: z.ZodString;
            provider: z.ZodString;
            ownKey: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type OfferedAgentModels = z.infer<typeof OfferedAgentModelsSchema>;
/** Claude uses its engine name; slash IDs are OpenRouter; OpenAI's own names are a company's OpenAI key; the remaining legacy names are Bedrock IDs. */
export declare const isClaudeAgentModel: (name: string) => boolean;
/**
 * #1389: an OpenAI model by OpenAI's own name (`gpt-5`, `gpt-5.4-mini`, `o4-mini`), which the gateway serves only on a company's own OpenAI key
 * (its `openai_key` source, through Chat Completions). A Bedrock id is never one: Bedrock names a vendor first (`openai.gpt-oss-120b-1:0`).
 */
export declare const isOpenAiAgentModel: (name: string) => boolean;
/** The model identity Code's model catalog and per-step rule know a gateway name by. */
export declare function agentModelIdentity(name: string): ModelIdentifier;
/** The gateway name of a model identity, or undefined when the identity is not one the gateway names (another provider, or a name that is not valid). */
export declare function agentModelName(model: ModelIdentifier): string | undefined;
/** What the company's page reads: its per-step model setting, and every model the gateway offers it now (the picker's whole list). */
export declare const AgentModelPageSchema: z.ZodObject<{
    state: z.ZodObject<{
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
    offered: z.ZodObject<{
        version: z.ZodLiteral<1>;
        models: z.ZodArray<z.ZodObject<{
            displayName: z.ZodOptional<z.ZodString>;
            model: z.ZodString;
            price: z.ZodOptional<z.ZodObject<{
                inputUsdPerMillion: z.ZodNumber;
                outputUsdPerMillion: z.ZodNumber;
            }, z.core.$strict>>;
            identity: z.ZodOptional<z.ZodObject<{
                provider: z.ZodLiteral<"openrouter">;
                sourceId: z.ZodString;
                connectionRevision: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            priceKnown: z.ZodOptional<z.ZodLiteral<false>>;
            free: z.ZodOptional<z.ZodLiteral<true>>;
            tested: z.ZodOptional<z.ZodLiteral<true>>;
            limits: z.ZodOptional<z.ZodObject<{
                contextWindow: z.ZodNumber;
                maxOutputTokens: z.ZodNumber;
            }, z.core.$strict>>;
            maker: z.ZodOptional<z.ZodString>;
            strengthOrder: z.ZodOptional<z.ZodNumber>;
            ratings: z.ZodOptional<z.ZodObject<{
                plan_check: z.ZodOptional<z.ZodObject<{
                    band: z.ZodEnum<{
                        none: "none";
                        light: "light";
                        full: "full";
                    }>;
                    source: z.ZodEnum<{
                        "stop-gap": "stop-gap";
                        "gating-test": "gating-test";
                        "real-tasks": "real-tasks";
                        "operator-removed": "operator-removed";
                    }>;
                    at: z.ZodString;
                    score: z.ZodOptional<z.ZodObject<{
                        caught: z.ZodNumber;
                        of: z.ZodNumber;
                        wrongBlocks: z.ZodNumber;
                        ofCorrect: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                code_review: z.ZodOptional<z.ZodObject<{
                    band: z.ZodEnum<{
                        none: "none";
                        light: "light";
                        full: "full";
                    }>;
                    source: z.ZodEnum<{
                        "stop-gap": "stop-gap";
                        "gating-test": "gating-test";
                        "real-tasks": "real-tasks";
                        "operator-removed": "operator-removed";
                    }>;
                    at: z.ZodString;
                    score: z.ZodOptional<z.ZodObject<{
                        caught: z.ZodNumber;
                        of: z.ZodNumber;
                        wrongBlocks: z.ZodNumber;
                        ofCorrect: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                security_review: z.ZodOptional<z.ZodObject<{
                    band: z.ZodEnum<{
                        none: "none";
                        light: "light";
                        full: "full";
                    }>;
                    source: z.ZodEnum<{
                        "stop-gap": "stop-gap";
                        "gating-test": "gating-test";
                        "real-tasks": "real-tasks";
                        "operator-removed": "operator-removed";
                    }>;
                    at: z.ZodString;
                    score: z.ZodOptional<z.ZodObject<{
                        caught: z.ZodNumber;
                        of: z.ZodNumber;
                        wrongBlocks: z.ZodNumber;
                        ofCorrect: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                build: z.ZodOptional<z.ZodObject<{
                    band: z.ZodEnum<{
                        none: "none";
                        light: "light";
                        full: "full";
                    }>;
                    source: z.ZodEnum<{
                        "stop-gap": "stop-gap";
                        "gating-test": "gating-test";
                        "real-tasks": "real-tasks";
                        "operator-removed": "operator-removed";
                    }>;
                    at: z.ZodString;
                    score: z.ZodOptional<z.ZodObject<{
                        caught: z.ZodNumber;
                        of: z.ZodNumber;
                        wrongBlocks: z.ZodNumber;
                        ofCorrect: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                quick: z.ZodOptional<z.ZodObject<{
                    band: z.ZodEnum<{
                        none: "none";
                        light: "light";
                        full: "full";
                    }>;
                    source: z.ZodEnum<{
                        "stop-gap": "stop-gap";
                        "gating-test": "gating-test";
                        "real-tasks": "real-tasks";
                        "operator-removed": "operator-removed";
                    }>;
                    at: z.ZodString;
                    score: z.ZodOptional<z.ZodObject<{
                        caught: z.ZodNumber;
                        of: z.ZodNumber;
                        wrongBlocks: z.ZodNumber;
                        ofCorrect: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            lifecycle: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"active">;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"retiring">;
                legacyAt: z.ZodOptional<z.ZodString>;
                endOfLifeAt: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>], "state">>;
            status: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                state: z.ZodLiteral<"ok">;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"waiting_for_check">;
            }, z.core.$strict>, z.ZodObject<{
                state: z.ZodLiteral<"failed_check">;
                reason: z.ZodString;
            }, z.core.$strict>], "state">>;
            retiring: z.ZodOptional<z.ZodObject<{
                on: z.ZodString;
                replacement: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        sources: z.ZodOptional<z.ZodArray<z.ZodObject<{
            source: z.ZodEnum<{
                rovara: "rovara";
                anthropic_key: "anthropic_key";
                bedrock_byo: "bedrock_byo";
                openai_key: "openai_key";
                openrouter_key: "openrouter_key";
                custom_endpoint: "custom_endpoint";
            }>;
            labelKey: z.ZodEnum<{
                rovara_ai: "rovara_ai";
                own_anthropic_key: "own_anthropic_key";
                own_bedrock: "own_bedrock";
                own_openai_key: "own_openai_key";
                own_openrouter_key: "own_openrouter_key";
                own_endpoint: "own_endpoint";
            }>;
            models: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>>;
        retired: z.ZodOptional<z.ZodArray<z.ZodObject<{
            model: z.ZodString;
            on: z.ZodString;
            replacement: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        reviewerAccess: z.ZodOptional<z.ZodObject<{
            companyId: z.ZodString;
            companyLimitUsd: z.ZodNumber;
            models: z.ZodArray<z.ZodObject<{
                model: z.ZodString;
                provider: z.ZodString;
                ownKey: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type AgentModelPage = z.infer<typeof AgentModelPageSchema>;
