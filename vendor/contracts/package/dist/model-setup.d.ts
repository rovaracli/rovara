import { z } from "zod";
import { type ModelIdentifier } from "./models-node.js";
import { type StageId } from "./stage-model-shared.js";
/** The slots of a setup. */
export declare const SETUP_SLOTS: readonly ["strong", "fast"];
export declare const SetupSlotSchema: z.ZodEnum<{
    strong: "strong";
    fast: "fast";
}>;
export type SetupSlot = z.infer<typeof SetupSlotSchema>;
export declare const SLOT_WORDS: Readonly<Record<SetupSlot, string>>;
/** The patterns that map every step to a slot. */
export declare const SETUP_PATTERNS: readonly ["balanced", "lowest_cost", "highest_assurance"];
export declare const SetupPatternSchema: z.ZodEnum<{
    balanced: "balanced";
    lowest_cost: "lowest_cost";
    highest_assurance: "highest_assurance";
}>;
export type SetupPattern = z.infer<typeof SetupPatternSchema>;
/** What a company can choose: a pattern, or Customize (the per-step table of pins). */
export declare const SETUP_KINDS: readonly ["balanced", "lowest_cost", "highest_assurance", "customize"];
export declare const SetupKindSchema: z.ZodEnum<{
    balanced: "balanced";
    lowest_cost: "lowest_cost";
    highest_assurance: "highest_assurance";
    customize: "customize";
}>;
export type SetupKind = z.infer<typeof SetupKindSchema>;
export declare const SETUP_KIND_WORDS: Readonly<Record<SetupKind, string>>;
export declare const SETUP_KIND_FOR: Readonly<Record<SetupKind, string>>;
/** The two models of a setup. */
export declare const SetupSlotsSchema: z.ZodObject<{
    strong: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    fast: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type SetupSlots = z.infer<typeof SetupSlotsSchema>;
/** A slot that stands in for a model that retired, said when a person accepted the proposed replacement: the model it replaced. */
export declare const SetupReplacedSchema: z.ZodObject<{
    strong: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    fast: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SetupReplaced = z.infer<typeof SetupReplacedSchema>;
/**
 * What a company's record holds of its setup. `slots` are required for a pattern and optional for Customize (a Customize setup with slots can still step up; without them it never does).
 * `stepUp`: false turns Rovara's own step-up off for this company.
 */
export declare const ModelSetupSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type ModelSetup = z.infer<typeof ModelSetupSchema>;
/** What a Save sends: the same, without who and when (the server writes them). `stepUp` absent: on. */
export declare const ModelSetupInputSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type ModelSetupInput = z.infer<typeof ModelSetupInputSchema>;
/** Each pattern's map of steps to slots. The pull request is written by the builder, so it follows the build. Security review in Lowest cost is Strong only on a High risk change (`patternSlot`). */
export declare const PATTERN_STEPS: Readonly<Record<SetupPattern, Readonly<Record<StageId, SetupSlot>>>>;
/** The slot a pattern gives a step. Lowest cost gives the security review the Strong slot when the change is High risk. */
export declare function patternSlot(pattern: SetupPattern, stage: StageId, change?: {
    highRisk?: boolean | undefined;
}): SetupSlot;
/** The model of every step under a pattern and two slots (the steps' models a price is worked out from). */
export declare function patternStageModels(pattern: SetupPattern, slots: SetupSlots, change?: {
    highRisk?: boolean | undefined;
}): Record<StageId, ModelIdentifier>;
/** The reviews are checked in a separate session under Highest assurance (the words beside the pattern; reviews always open their own session). */
export declare const SEPARATE_SESSION_STEPS: Readonly<Record<SetupPattern, readonly StageId[]>>;
/**
 * What the offered list says of one model, as far as a proposal reads it. Only the price is needed; every other fact is optional and read only when it is there (the per-company discovery fills them in). A fact that is
 * absent never drops a model; a fact that says "no" does.
 */
export interface SlotCandidate {
    model: ModelIdentifier;
    /** The list price in US dollars per million tokens (cached input and cache write: when a model has none, its input price stands for them). */
    priceUsdPerMillion?: {
        input: number;
        output: number;
        cacheRead?: number | undefined;
        cacheWrite?: number | undefined;
    } | undefined;
    /** The provider will stop serving it on this day (YYYY-MM-DD), and the replacement it named. Absent: no date is known. */
    retiring?: {
        on: string;
        replacement?: string | undefined;
    } | undefined;
    /** Already shut down. */
    retired?: true | undefined;
    /** The longest prompt the model takes, in tokens. */
    contextTokens?: number | undefined;
    /** Rovara's own tool-call probe against this company's source: "ok" or "failed". Absent: not probed. */
    probe?: "ok" | "failed" | undefined;
    /** What Rovara measured of the model's structured output: a strict schema, a tool call, or none. */
    structured?: "strict" | "tool" | "none" | undefined;
    /** The maker, when the list says it; else the model's own maker (or its provider). */
    maker?: string | undefined;
    /** An open-weight or custom-endpoint model, which has no ladder of its own and is placed by the probe alone. */
    open?: true | undefined;
    /** The day the model launched (YYYY-MM-DD), and how many of this install's tasks have run on it. */
    launchedOn?: string | undefined;
    tasksRun?: number | undefined;
    /** Measured extra rounds per call on this install (plan rewrites, format failures, fix rounds), over its last 20 tasks. Absent: 0 (the figure stays the list price). */
    extraRounds?: number | undefined;
    /** The order the company connected its sources in (0 first), for choosing between makers. */
    connectedRank?: number | undefined;
}
/** One Rovara call's tokens (the mix the estimate prices at): fresh input, output, cached input and cache write. */
export declare const PROPOSAL_CALL_MIX: {
    readonly input: 4000;
    readonly output: 1200;
    readonly cacheRead: 40000;
    readonly cacheWrite: 4000;
};
/** A model that shuts down within this many days is not proposed. */
export declare const PROPOSAL_RETIRE_DAYS = 60;
/** Shortest prompt a proposed model takes. */
export declare const PROPOSAL_MIN_CONTEXT = 200000;
/**
 * The three lines of the rule, in whole percents (prices are compared as whole micro-dollars, so a model at exactly half of Strong is at the line, never a rounding error over it): Strong is the dearest model at or
 * under 60% of the maker's top price; Fast is the dearest at or under 50% of Strong; Cheaper (the one-click swap) is the cheapest at or under 10% of Strong.
 */
export declare const STRONG_PERCENT = 60;
export declare const FAST_PERCENT = 50;
export declare const CHEAPER_PERCENT = 10;
/** "New here": launched under this many days ago, or run on fewer than this many tasks. */
export declare const NEW_HERE_DAYS = 30;
export declare const NEW_HERE_TASKS = 20;
/** A model's price for one Rovara call, in US dollars (a model with no cached-input or cache-write price pays its input price on those tokens; so does one with no prompt cache, when `model` is named). */
export declare function callPriceOf(price: NonNullable<SlotCandidate["priceUsdPerMillion"]>, model?: ModelIdentifier): number;
/**
 * The same price in whole micro-dollars: tokens times dollars per million tokens IS micro-dollars, so the sum needs no division. The rule compares these integers, never floats (60% and 50% of a price are then exact).
 */
export declare function callMicrosOf(price: NonNullable<SlotCandidate["priceUsdPerMillion"]>, model?: ModelIdentifier): number;
/**
 * Whether a model is open-weight or from an own endpoint, which has no maker ladder and is placed by the probe alone (section 2.6): any model that is not a closed maker's own. Read from the maker (the model's id names it, over Anthropic's
 * and OpenAI's own keys, Bedrock or OpenRouter; else the list's `maker` word), never from a list of open model names. A model whose maker Rovara cannot tell is open: it stays out of a proposal until the probe has cleared it.
 */
export declare function isOpenWeightModel(model: ModelIdentifier, maker?: string): boolean;
/** Facts only: priced, not shut down, not shutting down within 60 days, a long enough prompt, and no failed probe or "none" for structured output. A fact that is not known never drops a model. */
export declare function isProposable(candidate: SlotCandidate, nowMs: number): boolean;
/** The model launched under 30 days ago, or run on fewer than 20 of this install's tasks: it is offered as an option and not made the default. An unknown task count is none. */
export declare function isNewHere(candidate: SlotCandidate, nowMs: number): boolean;
export interface SlotProposalResult {
    slots: SetupSlots;
    /** Both slots are one model. */
    oneModel: boolean;
    /** Strong comes from a different maker than Fast (shown as a recommendation that one click undoes with `sameMaker`). */
    differentMakers: boolean;
    /** The same-maker pair, when `differentMakers` is true. */
    sameMaker?: SetupSlots | undefined;
    /** The one-click swaps: the maker's top model as Strong, and its cheapest (at or under 10% of Strong) as Fast. Never the default. */
    stepUp?: ModelIdentifier | undefined;
    cheaper?: ModelIdentifier | undefined;
    /** Strong is an open-weight or own-endpoint model because no closed-maker model is reachable. */
    onlyKind: boolean;
    /** Open models that passed the probe but are "New here": offered as options, not the default. */
    newHere: ModelIdentifier[];
}
/**
 * The two models Rovara proposes from the list it is handed, on facts alone (owner decision, 2026-12-07; MODEL-COMBOS-1207 section 2). Each model gets one price for Rovara's own call mix; inside one maker, Strong is the dearest model at or
 * under 60% of the maker's top price and Fast the dearest at or under 50% of Strong; with several makers Fast is the cheapest Fast and Strong a different maker's Strong; an open-weight or own-endpoint model is Fast only after a clean
 * probe (and not while it is New here) and Strong only when no closed-maker model is reachable. No ratings. No price, no proposal: undefined. A model the company did not choose is never in the list, so never proposed.
 *
 * `reference` (owner decision, 2026-12-07): every model each maker sells, priced, whether or not this company can reach it. The 60% and 50% lines are measured on the maker's FULL list (the reachable models and the
 * reference ones together), and Strong and Fast are picked from it; a model picked that the company cannot reach is replaced by the nearest reachable model of that maker at or below it in price. So a company that
 * cannot reach Fable still gets Opus + Sonnet, the same as every company on Anthropic. A reference model is never proposed itself, and a maker with no reachable model is never proposed at all.
 */
export declare function proposeSlots(candidates: readonly SlotCandidate[], options?: {
    nowMs?: number;
    reference?: readonly SlotCandidate[];
}): SlotProposalResult | undefined;
/** The notice window: a dated banner shows this many days before a model retires (two weeks). */
export declare const RETIREMENT_BANNER_DAYS = 14;
/** `source_off`: the company's "Use AI from" choice turns the model off (its source or its AI company is not one the choice allows); the model itself is fine. */
export declare const SLOT_PROBLEM_STATES: readonly ["retired", "retiring", "not_offered", "source_off"];
export type SlotProblemState = (typeof SLOT_PROBLEM_STATES)[number];
export declare const SlotProposalSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type SlotProposal = z.infer<typeof SlotProposalSchema>;
export declare const SetupHealthSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type SetupHealth = z.infer<typeof SetupHealthSchema>;
/**
 * What is wrong with the models a setup stands on, and what Rovara proposes: a slot whose model is already shut down, retires within the notice window, or is no longer offered. Pure and read only: it never changes a setup
 * (a retired model is never swapped silently; the company changes the slot, or accepts the replacement). `nameOf` words a model for people.
 */
export declare function setupHealth(input: {
    slots: SetupSlots | undefined;
    offered: readonly SlotCandidate[];
    nowMs: number;
    nameOf: (model: ModelIdentifier) => string; /** The models the company's "Use AI from" choice turns off (its source or AI company is not allowed). Absent: none. */
    isOff?: ((model: ModelIdentifier) => boolean) | undefined; /** The list a replacement is proposed from, when it is not the whole offered list (the models the choice leaves on). */
    proposeFrom?: readonly SlotCandidate[] | undefined; /** Every model each maker sells, priced, reachable or not (the proposal's lines are measured on it). */
    reference?: readonly SlotCandidate[];
}): SetupHealth;
/** The three objective triggers. Nothing else moves a step: a low budget, a rating or a guess never does. */
export declare const STEP_UP_TRIGGERS: readonly ["FAILED_CHECKS", "FORMAT", "HIGH_RISK"];
export type StepUpTrigger = (typeof STEP_UP_TRIGGERS)[number];
/** What the broker knows of a task, from its own records, when it chooses a step's model. */
export interface StepUpFacts {
    /** How many times Rovara sent the work back to coding by itself since the plan was approved, counting the round now starting. */
    autoSendBacks: number;
    /** The step could not write its answer in the required format on the first try (the plan could not be read). */
    formatFailed: boolean;
    /** The change is High risk by the broker's own floor (paths and access checks), never by a model's word. */
    highRisk: boolean;
}
export declare const NO_STEP_UP_FACTS: StepUpFacts;
/** The fix round after which a build moves to Strong: the first fix did not pass the checks, so the next round runs on Strong. */
export declare const STEP_UP_AFTER_FIX_ROUNDS = 2;
/** The one trigger that applies to a step now, or undefined. Exactly one step is ever moved: the one named by `stage`. */
export declare function stepUpFor(stage: StageId, facts: StepUpFacts): StepUpTrigger | undefined;
export declare const STEP_UP_WORDS: Readonly<Record<StepUpTrigger, string>>;
/** One pattern as the setup screen draws it: its name, who it is for, which slot each step uses, and (when the rates are known) what it costs for a small and a standard change. */
export declare const SetupPatternCardSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type SetupPatternCard = z.infer<typeof SetupPatternCardSchema>;
/**
 * The setup a company's record holds, as the state shows it. `implied`: nothing was saved as a setup, but the company has pins, which read as a Customize setup with those same models.
 * The three optional parts after it are worked out where the offered list is known (the route that answers the company's page), never stored: Rovara's proposal for the two models, what is wrong with the models the setup
 * stands on (a dated banner), and the pattern cards.
 */
export declare const ModelSetupViewSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type ModelSetupView = z.infer<typeof ModelSetupViewSchema>;
/** The setup as the record holds it: the saved one, else a Customize setup standing for the company's own pins, else none. */
export declare function setupViewOf(saved: ModelSetup | undefined, hasPersonPins: boolean): ModelSetupView;
