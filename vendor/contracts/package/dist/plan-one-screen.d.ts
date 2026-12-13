import { z } from "zod";
import { type InputField } from "./task-actions.js";
import { NO_CHECK_KINDS } from "./plan-no-check-kinds.js";
/** The most characters the card's text holds. */
export declare const PLAN_ONE_SCREEN_MAX_CHARS = 1500;
/** The most plan-check lines (problems and notes) the card carries. */
export declare const PLAN_ONE_SCREEN_PLAN_CHECK_MAX = 8;
/** The most plan-check problems a card lists. */
export declare const PLAN_ONE_SCREEN_PROBLEMS_MAX = 3;
/** The most requirements, files and "won't touch" lines the card lists. */
export declare const PLAN_ONE_SCREEN_REQUIREMENTS_MAX = 5;
export declare const PLAN_ONE_SCREEN_FILES_MAX = 8;
export declare const PLAN_ONE_SCREEN_WONT_TOUCH_MAX = 3;
/** The most "Not in this plan" lines the card lists: the plan document holds at most this many, so none is left off. */
export declare const PLAN_ONE_SCREEN_NOT_IN_PLAN_MAX = 5;
/** Which document the card asks about. */
export declare const PLAN_CARD_KINDS: readonly ["requirements", "design", "plan"];
export type PlanCardKind = (typeof PLAN_CARD_KINDS)[number];
/** How a top-level requirement will be proved, in fixed words. `not_planned` means no check in the plan names the requirement. */
export declare const PLAN_ONE_SCREEN_PROOF_KINDS: readonly ["test", "api", "browser", "check", "not_planned"];
export type PlanOneScreenProofKind = (typeof PLAN_ONE_SCREEN_PROOF_KINDS)[number];
/** What the plan predicts the requirement's check does on the code as it is today: `fails_today` (it can only pass after the change), `keeps_passing` (it holds today and must keep holding) or `none` (no check, or no prediction). */
export declare const PLAN_BASE_EXPECTATIONS: readonly ["fails_today", "keeps_passing", "none"];
export type PlanBaseExpectation = (typeof PLAN_BASE_EXPECTATIONS)[number];
export declare const PLAN_RISK_WORDS: readonly ["Low", "Medium", "High"];
export type PlanRiskWord = (typeof PLAN_RISK_WORDS)[number];
/** The two halves of a permission requirement (the planner is asked to split it in two claims): the screen does not show it, and the server refuses the call. */
export declare const PLAN_CARD_PERMISSION_KINDS: readonly ["not_visible", "refused"];
export type PlanCardPermissionKind = (typeof PLAN_CARD_PERMISSION_KINDS)[number];
/** One requirement of the card: its words, how it will be proved (`how` is the whole proof sentence, or the fixed no-check words), and what its check does today. */
/** The most numbered lines under one requirement the card lists (1.1, 1.1.1, ...); `requirementsTotal` still counts every one. */
export declare const PLAN_ONE_SCREEN_SUBS_MAX = 8;
/** A numbered line under a requirement: its number and its words, no proof sentence of its own (the requirement's `how` covers it). */
export declare const PlanCardSubRequirementSchema: z.ZodObject<{
    id: z.ZodString;
    text: z.ZodString;
}, z.core.$strict>;
export type PlanCardSubRequirement = z.infer<typeof PlanCardSubRequirementSchema>;
export declare const PlanCardRequirementSchema: z.ZodObject<{
    id: z.ZodString;
    text: z.ZodString;
    subs: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        text: z.ZodString;
    }, z.core.$strict>>>;
    proof: z.ZodEnum<{
        check: "check";
        api: "api";
        test: "test";
        browser: "browser";
        not_planned: "not_planned";
    }>;
    how: z.ZodString;
    baseExpectation: z.ZodEnum<{
        none: "none";
        fails_today: "fails_today";
        keeps_passing: "keeps_passing";
    }>;
    countsWith: z.ZodOptional<z.ZodString>;
    noCheck: z.ZodOptional<z.ZodEnum<{
        other: "other";
        appearance: "appearance";
        hosted_auth: "hosted_auth";
    }>>;
    signedIn: z.ZodOptional<z.ZodLiteral<true>>;
    permission: z.ZodOptional<z.ZodEnum<{
        refused: "refused";
        not_visible: "not_visible";
    }>>;
}, z.core.$strict>;
export type PlanCardRequirement = z.infer<typeof PlanCardRequirementSchema>;
/** The four labelled rows, as finished sentences, so no surface words them again. `wontTouch` and `cost` are absent when the plan says nothing / the reader may not see money. */
export declare const PlanCardRowsSchema: z.ZodObject<{
    changes: z.ZodString;
    wontTouch: z.ZodOptional<z.ZodString>;
    risk: z.ZodString;
    cost: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** What a plan's approval also covers, by kind (fixed list: a lane that needs another kind adds it here, with the view contract). */
export declare const ALSO_APPROVING_KINDS: readonly ["setup_change", "sign_up_setup", "fakes", "test_services", "prompt_checks"];
export type AlsoApprovingKind = (typeof ALSO_APPROVING_KINDS)[number];
/**
 * `actions` (PROMPT-CHECKS): the group's own registry moves, each a `TaskViewAction` with its form (`fields`, the registry's `InputField` list) and the plan's binding, served only to a reader who may decide the plan (the `prompt_checks` group:
 * `prompt_check.edit`, `prompt_check.delete`, `prompt_check.add`). A surface presses them through the one door like any other action; absent for everyone else.
 */
export declare const AlsoApprovingGroupSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        fakes: "fakes";
        setup_change: "setup_change";
        sign_up_setup: "sign_up_setup";
        test_services: "test_services";
        prompt_checks: "prompt_checks";
    }>;
    title: z.ZodString;
    lines: z.ZodArray<z.ZodString>;
    after: z.ZodOptional<z.ZodString>;
    actions: z.ZodOptional<z.ZodArray<z.ZodType<import("./task-view-action.js").TaskViewAction, unknown, z.core.$ZodTypeInternals<import("./task-view-action.js").TaskViewAction, unknown>>>>;
}, z.core.$strict>;
export type AlsoApprovingGroup = z.infer<typeof AlsoApprovingGroupSchema>;
export declare const PlanOneScreenSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        plan: "plan";
        design: "design";
        requirements: "requirements";
    }>;
    label: z.ZodString;
    title: z.ZodString;
    asked: z.ZodString;
    willDo: z.ZodString;
    requirements: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        text: z.ZodString;
        subs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>>;
        proof: z.ZodEnum<{
            check: "check";
            api: "api";
            test: "test";
            browser: "browser";
            not_planned: "not_planned";
        }>;
        how: z.ZodString;
        baseExpectation: z.ZodEnum<{
            none: "none";
            fails_today: "fails_today";
            keeps_passing: "keeps_passing";
        }>;
        countsWith: z.ZodOptional<z.ZodString>;
        noCheck: z.ZodOptional<z.ZodEnum<{
            other: "other";
            appearance: "appearance";
            hosted_auth: "hosted_auth";
        }>>;
        signedIn: z.ZodOptional<z.ZodLiteral<true>>;
        permission: z.ZodOptional<z.ZodEnum<{
            refused: "refused";
            not_visible: "not_visible";
        }>>;
    }, z.core.$strict>>;
    requirementsMore: z.ZodNumber;
    requirementsTotal: z.ZodNumber;
    files: z.ZodArray<z.ZodString>;
    filesMore: z.ZodNumber;
    wontTouch: z.ZodArray<z.ZodString>;
    notInPlan: z.ZodOptional<z.ZodArray<z.ZodString>>;
    risk: z.ZodObject<{
        word: z.ZodEnum<{
            Low: "Low";
            Medium: "Medium";
            High: "High";
        }>;
        reason: z.ZodString;
    }, z.core.$strict>;
    limitUsd: z.ZodOptional<z.ZodNumber>;
    cost: z.ZodOptional<z.ZodObject<{
        lowUsd: z.ZodNumber;
        highUsd: z.ZodNumber;
    }, z.core.$strict>>;
    minutes: z.ZodOptional<z.ZodObject<{
        low: z.ZodNumber;
        high: z.ZodNumber;
    }, z.core.$strict>>;
    rows: z.ZodObject<{
        changes: z.ZodString;
        wontTouch: z.ZodOptional<z.ZodString>;
        risk: z.ZodString;
        cost: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    problems: z.ZodOptional<z.ZodArray<z.ZodString>>;
    planCheck: z.ZodOptional<z.ZodObject<{
        lines: z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            blocking: z.ZodBoolean;
        }, z.core.$strict>>;
        ranAt: z.ZodOptional<z.ZodString>;
        verdict: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    alsoApproving: z.ZodOptional<z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            fakes: "fakes";
            setup_change: "setup_change";
            sign_up_setup: "sign_up_setup";
            test_services: "test_services";
            prompt_checks: "prompt_checks";
        }>;
        title: z.ZodString;
        lines: z.ZodArray<z.ZodString>;
        after: z.ZodOptional<z.ZodString>;
        actions: z.ZodOptional<z.ZodArray<z.ZodType<import("./task-view-action.js").TaskViewAction, unknown, z.core.$ZodTypeInternals<import("./task-view-action.js").TaskViewAction, unknown>>>>;
    }, z.core.$strict>>>;
    nextStep: z.ZodString;
    characters: z.ZodNumber;
    fullCharacters: z.ZodNumber;
    tooBig: z.ZodBoolean;
}, z.core.$strict>;
export type PlanOneScreen = z.infer<typeof PlanOneScreenSchema>;
/**
 * Where the reader stands on the card. `needs_you`: they may approve it (the page's own Approve and Ask for changes buttons are the task view's `action` and `secondary`). `waiting_on`: someone else decides; `waitingOn` is the sentence
 * and there are no buttons. There is no `approved` state: a card exists only while the approval is open, so the Approved badge and the Approve button cannot show together.
 */
export declare const PLAN_CARD_APPROVAL_STATES: readonly ["needs_you", "waiting_on"];
/**
 * One input the approve door will require of THIS plan before it approves (`reason` for a high risk plan, `left_out_ack` when the plan leaves a request out, `limit_ack` when approving raises the run limit). Derived from the same function the door
 * validates with, so the card cannot ask for more or less than the door does. `text` is a line of words, `tick` is a box to tick (or an amount to accept).
 */
export declare const PLAN_CARD_APPROVAL_FIELD_IDS: readonly ["reason", "left_out_ack", "limit_ack", "checks", "trust_checks", "accept_unchecked", "failed_reason", "override_reason", "problems_seen"];
/**
 * `pick_many` (ONE-PLAN 1210 UX): a list of options to tick, sent as a list of the option values. `checks` is "Optional checks to run" (an unticked one does not run; `selected` is what the plan chose) and `trust_checks` is "Checks the plan
 * check doubted: trust any of these" (a ticked one counts as proof; `selected` is always false). Neither is required. The web can offer exactly what Slack offers, from the same list the door validates with.
 */
export declare const PlanCardApprovalOptionSchema: z.ZodObject<{
    value: z.ZodString;
    label: z.ZodString;
    selected: z.ZodBoolean;
}, z.core.$strict>;
export declare const PlanCardApprovalFieldSchema: z.ZodObject<{
    id: z.ZodEnum<{
        checks: "checks";
        reason: "reason";
        left_out_ack: "left_out_ack";
        limit_ack: "limit_ack";
        trust_checks: "trust_checks";
        accept_unchecked: "accept_unchecked";
        failed_reason: "failed_reason";
        override_reason: "override_reason";
        problems_seen: "problems_seen";
    }>;
    kind: z.ZodEnum<{
        text: "text";
        tick: "tick";
        pick_many: "pick_many";
    }>;
    label: z.ZodString;
    required: z.ZodBoolean;
    value: z.ZodOptional<z.ZodString>;
    lines: z.ZodOptional<z.ZodArray<z.ZodString>>;
    min: z.ZodOptional<z.ZodNumber>;
    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
        value: z.ZodString;
        label: z.ZodString;
        selected: z.ZodBoolean;
    }, z.core.$strict>>>;
    max: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type PlanCardApprovalField = z.infer<typeof PlanCardApprovalFieldSchema>;
export declare const PlanCardApprovalSchema: z.ZodObject<{
    state: z.ZodEnum<{
        needs_you: "needs_you";
        waiting_on: "waiting_on";
    }>;
    waitingOn: z.ZodOptional<z.ZodString>;
    fields: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodEnum<{
            checks: "checks";
            reason: "reason";
            left_out_ack: "left_out_ack";
            limit_ack: "limit_ack";
            trust_checks: "trust_checks";
            accept_unchecked: "accept_unchecked";
            failed_reason: "failed_reason";
            override_reason: "override_reason";
            problems_seen: "problems_seen";
        }>;
        kind: z.ZodEnum<{
            text: "text";
            tick: "tick";
            pick_many: "pick_many";
        }>;
        label: z.ZodString;
        required: z.ZodBoolean;
        value: z.ZodOptional<z.ZodString>;
        lines: z.ZodOptional<z.ZodArray<z.ZodString>>;
        min: z.ZodOptional<z.ZodNumber>;
        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            label: z.ZodString;
            selected: z.ZodBoolean;
        }, z.core.$strict>>>;
        max: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>>;
    form: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"text">;
        id: z.ZodString;
        label: z.ZodString;
        required: z.ZodBoolean;
        max: z.ZodNumber;
        min: z.ZodOptional<z.ZodNumber>;
        multiline: z.ZodOptional<z.ZodBoolean>;
        initial: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"choice">;
        id: z.ZodString;
        label: z.ZodString;
        options: z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            label: z.ZodString;
            selected: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        required: z.ZodBoolean;
        initial: z.ZodOptional<z.ZodString>;
        heading: z.ZodOptional<z.ZodString>;
        lines: z.ZodOptional<z.ZodArray<z.ZodString>>;
        checkbox: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"pick-many">;
        id: z.ZodString;
        label: z.ZodString;
        options: z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            label: z.ZodString;
            selected: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        min: z.ZodNumber;
        max: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"per-item">;
        id: z.ZodString;
        label: z.ZodString;
        items: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodString;
            role: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        choices: z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            label: z.ZodString;
            selected: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        noteRequiredFor: z.ZodOptional<z.ZodString>;
        noteMax: z.ZodNumber;
    }, z.core.$strict>], "kind">>>;
    canApprove: z.ZodOptional<z.ZodString>;
    approveOffered: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type PlanCardApproval = z.infer<typeof PlanCardApprovalSchema>;
/**
 * An approval or merge input in the registry's one form dialect (JOURNEY-CODE: no lane adds another form shape). A text is a text box; a tick is a one-option checkbox choice that sends its `value` (heading and lines above it); a pick_many is a pick-many.
 */
export declare function approvalFieldAsInputField(field: PlanCardApprovalField): InputField;
/** The card as the task view serves it: the card and where this reader stands. */
export declare const PlanCardViewSchema: z.ZodObject<{
    approval: z.ZodObject<{
        state: z.ZodEnum<{
            needs_you: "needs_you";
            waiting_on: "waiting_on";
        }>;
        waitingOn: z.ZodOptional<z.ZodString>;
        fields: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodEnum<{
                checks: "checks";
                reason: "reason";
                left_out_ack: "left_out_ack";
                limit_ack: "limit_ack";
                trust_checks: "trust_checks";
                accept_unchecked: "accept_unchecked";
                failed_reason: "failed_reason";
                override_reason: "override_reason";
                problems_seen: "problems_seen";
            }>;
            kind: z.ZodEnum<{
                text: "text";
                tick: "tick";
                pick_many: "pick_many";
            }>;
            label: z.ZodString;
            required: z.ZodBoolean;
            value: z.ZodOptional<z.ZodString>;
            lines: z.ZodOptional<z.ZodArray<z.ZodString>>;
            min: z.ZodOptional<z.ZodNumber>;
            options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                value: z.ZodString;
                label: z.ZodString;
                selected: z.ZodBoolean;
            }, z.core.$strict>>>;
            max: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>>;
        form: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"text">;
            id: z.ZodString;
            label: z.ZodString;
            required: z.ZodBoolean;
            max: z.ZodNumber;
            min: z.ZodOptional<z.ZodNumber>;
            multiline: z.ZodOptional<z.ZodBoolean>;
            initial: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"choice">;
            id: z.ZodString;
            label: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                value: z.ZodString;
                label: z.ZodString;
                selected: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>;
            required: z.ZodBoolean;
            initial: z.ZodOptional<z.ZodString>;
            heading: z.ZodOptional<z.ZodString>;
            lines: z.ZodOptional<z.ZodArray<z.ZodString>>;
            checkbox: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"pick-many">;
            id: z.ZodString;
            label: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                value: z.ZodString;
                label: z.ZodString;
                selected: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>;
            min: z.ZodNumber;
            max: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"per-item">;
            id: z.ZodString;
            label: z.ZodString;
            items: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                text: z.ZodString;
                role: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            choices: z.ZodArray<z.ZodObject<{
                value: z.ZodString;
                label: z.ZodString;
                selected: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>;
            noteRequiredFor: z.ZodOptional<z.ZodString>;
            noteMax: z.ZodNumber;
        }, z.core.$strict>], "kind">>>;
        canApprove: z.ZodOptional<z.ZodString>;
        approveOffered: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>;
    kind: z.ZodEnum<{
        plan: "plan";
        design: "design";
        requirements: "requirements";
    }>;
    label: z.ZodString;
    title: z.ZodString;
    asked: z.ZodString;
    willDo: z.ZodString;
    requirements: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        text: z.ZodString;
        subs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>>;
        proof: z.ZodEnum<{
            check: "check";
            api: "api";
            test: "test";
            browser: "browser";
            not_planned: "not_planned";
        }>;
        how: z.ZodString;
        baseExpectation: z.ZodEnum<{
            none: "none";
            fails_today: "fails_today";
            keeps_passing: "keeps_passing";
        }>;
        countsWith: z.ZodOptional<z.ZodString>;
        noCheck: z.ZodOptional<z.ZodEnum<{
            other: "other";
            appearance: "appearance";
            hosted_auth: "hosted_auth";
        }>>;
        signedIn: z.ZodOptional<z.ZodLiteral<true>>;
        permission: z.ZodOptional<z.ZodEnum<{
            refused: "refused";
            not_visible: "not_visible";
        }>>;
    }, z.core.$strict>>;
    requirementsMore: z.ZodNumber;
    requirementsTotal: z.ZodNumber;
    files: z.ZodArray<z.ZodString>;
    filesMore: z.ZodNumber;
    wontTouch: z.ZodArray<z.ZodString>;
    notInPlan: z.ZodOptional<z.ZodArray<z.ZodString>>;
    risk: z.ZodObject<{
        word: z.ZodEnum<{
            Low: "Low";
            Medium: "Medium";
            High: "High";
        }>;
        reason: z.ZodString;
    }, z.core.$strict>;
    limitUsd: z.ZodOptional<z.ZodNumber>;
    cost: z.ZodOptional<z.ZodObject<{
        lowUsd: z.ZodNumber;
        highUsd: z.ZodNumber;
    }, z.core.$strict>>;
    minutes: z.ZodOptional<z.ZodObject<{
        low: z.ZodNumber;
        high: z.ZodNumber;
    }, z.core.$strict>>;
    rows: z.ZodObject<{
        changes: z.ZodString;
        wontTouch: z.ZodOptional<z.ZodString>;
        risk: z.ZodString;
        cost: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    problems: z.ZodOptional<z.ZodArray<z.ZodString>>;
    planCheck: z.ZodOptional<z.ZodObject<{
        lines: z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            blocking: z.ZodBoolean;
        }, z.core.$strict>>;
        ranAt: z.ZodOptional<z.ZodString>;
        verdict: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    alsoApproving: z.ZodOptional<z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            fakes: "fakes";
            setup_change: "setup_change";
            sign_up_setup: "sign_up_setup";
            test_services: "test_services";
            prompt_checks: "prompt_checks";
        }>;
        title: z.ZodString;
        lines: z.ZodArray<z.ZodString>;
        after: z.ZodOptional<z.ZodString>;
        actions: z.ZodOptional<z.ZodArray<z.ZodType<import("./task-view-action.js").TaskViewAction, unknown, z.core.$ZodTypeInternals<import("./task-view-action.js").TaskViewAction, unknown>>>>;
    }, z.core.$strict>>>;
    nextStep: z.ZodString;
    characters: z.ZodNumber;
    fullCharacters: z.ZodNumber;
    tooBig: z.ZodBoolean;
}, z.core.$strict>;
export type PlanCardView = z.infer<typeof PlanCardViewSchema>;
export declare const PLAN_CARD_WORDS: {
    readonly label: {
        plan: string;
        design: string;
        requirements: string;
    };
    readonly ready: {
        plan: string;
        design: string;
        requirements: string;
    };
    readonly asked: "You asked";
    readonly willDo: "Rovara will";
    readonly doneColumn: "When it's done";
    readonly proveColumn: "How we'll prove it";
    readonly baseLine: {
        fails_today: string;
        keeps_passing: string;
        none: string;
    };
    readonly noCheckAppearance: "No check can prove this. You'll get before and after pictures to judge.";
    readonly noCheckOther: "No check planned. This will read Not proven.";
    /** R3-8: a signed-in browser check (rung 3). The proof label, the muted line under the list, and the sentence for an app whose sign-in is a hosted provider that Rovara could not stand in for. */
    readonly signedInLabel: "Browser check as a test admin and a test member";
    readonly signedInMuted: "Signed in with accounts Rovara made in its own sandbox. Not your live site.";
    /** A permission requirement's two halves: what the screen shows, and what the server does when a member calls the action directly. */
    readonly permission: {
        not_visible: string;
        refused: string;
    };
    readonly permissionDetail: {
        not_visible: string;
        refused: string;
    };
    readonly hostedAuth: "Not proven in a browser: this app signs in through another service, and Rovara's sandbox could not stand in for it.";
    readonly rows: {
        readonly changes: "Changes";
        readonly wontTouch: "Won't touch";
        readonly risk: "Risk";
        readonly cost: "Cost";
    };
    /** The button of a PLAN reads "Approve and build" (approving starts the code); the button of a design or of the requirements reads "Approve" (it only moves to the next document): `planCardApproveLabel`. */
    readonly approve: "Approve and build";
    readonly approveDocument: "Approve";
    readonly askForChanges: "Ask for changes";
    readonly nextStep: {
        plan: string;
        design: string;
        requirements: string;
    };
    /** The plan check found problems that would stop the build (owner decision 2026-12-11): the heading of their list, and the line under the buttons (Approve is not offered). */
    readonly problemsHeading: "The plan check found problems that would stop the build:";
    readonly blockedNextStep: "Approve is off until these are fixed. Ask for changes and Rovara will fix them.";
    readonly tooBig: "This plan is longer than one screen. Consider asking for it in smaller pieces.";
    readonly showFull: "Show the full plan";
    readonly giveWork: "Rovara shows you what it will build and how it will prove it before it writes code.";
};
/** The approve button's words for the document the card asks about: "Approve and build" only on a plan; "Approve" on a design and on the requirements (the line under it says what approving does next). */
export declare const planCardApproveLabel: (kind: PlanCardKind | undefined) => string;
/** The line a card with more requirements than it lists says: "Approving covers all 8 requirements." The card lists at most `PLAN_ONE_SCREEN_REQUIREMENTS_MAX`; the approval is for every one of them. */
export declare const planCardApprovalCovers: (total: number) => string;
/** "Counts together with 1." */
export declare const planCardCountsWith: (id: string) => string;
/** The sentence for a requirement with no check: appearance (pictures to judge) or any other reason (it will read Not proven). */
export declare function planCardNoCheckWords(kind: (typeof NO_CHECK_KINDS)[number]): string;
/** The proof verdict "Proven: signed-in browser check" in the card's words (R3-8); any other label is returned as it is. */
export declare const PROVEN_SIGNED_IN_BROWSER = "Proven: signed-in browser check";
export declare const planCardProofLabel: (label: string) => string;
/** "Waiting on Dana to approve. You can read the plan." */
export declare const planCardWaitingOn: (who: string) => string;
/** How a proof kind is said inside a one-line summary ("proved by a test"). */
export declare const PLAN_PROOF_WORDS: Record<PlanOneScreenProofKind, string>;
/** What a plan too big for one screen says to the person. */
export declare const planTooBigSentence: () => string;
/** Dollars as a person reads them on the card: always two places ("$0.40", "$5.00"). */
export declare const planCardUsd: (value: number) => string;
/** "About $0.40 to $0.90 of your $5.00 limit · 10 to 20 minutes", or what of it is known; undefined when nothing is. */
export declare function planCardCostRow(input: {
    cost?: {
        lowUsd: number;
        highUsd: number;
    } | undefined;
    limitUsd?: number | undefined;
    minutes?: {
        low: number;
        high: number;
    } | undefined;
}): string | undefined;
/** "3 files: a, b and 2 more", "No file named"; `count` is every file the plan names. */
export declare function planCardChangesRow(files: readonly string[], filesMore: number): string;
/** "<Low, Medium or High>: <the first risk reason>". */
export declare const planCardRiskRow: (risk: {
    word: PlanRiskWord;
    reason: string;
}) => string;
/** One requirement as one plain line: "1. An admin sees an "Export CSV" button · proved by a test". */
export declare function planCardRequirementLine(requirement: PlanCardRequirement, position: number): string;
/** The one-line summary under the list: "3 files · Medium risk · about $0.40 to $0.90 · 10 to 20 minutes". `cost: false` leaves the money out (a surface everyone on a ticket reads). */
export declare function planCardSummaryLine(card: Pick<PlanOneScreen, "files" | "filesMore" | "risk" | "cost" | "minutes">, options?: {
    cost?: boolean;
}): string;
/**
 * The card as plain text (section 3.5, "Slack and Linear"): the heading with the title, what Rovara will do, one line for each requirement with how it is proved, a line for what the plan leaves out when it does, the summary line
 * and, when the plan is too big, the fixed sentence. Surfaces add their own buttons or link under it. `cost: false` leaves the money out.
 */
export declare function planCardPlainLines(card: Pick<PlanOneScreen, "kind" | "title" | "willDo" | "requirements" | "requirementsMore" | "requirementsTotal" | "notInPlan" | "files" | "filesMore" | "risk" | "cost" | "minutes" | "tooBig">, options?: {
    cost?: boolean;
}): string[];
/** The card as plain text with the buttons' words, for a surface that cannot draw buttons ("Approve and build" and "Ask for changes" are on the Rovara page). */
export declare const planCardPlainText: (card: Parameters<typeof planCardPlainLines>[0], options?: {
    cost?: boolean;
}) => string;
/** The text the cap counts: every word the card draws on the page (the same lines a chat or a ticket gets, with the labelled rows). */
export declare function planOneScreenText(card: Pick<PlanOneScreen, "kind" | "title" | "asked" | "willDo" | "requirements" | "requirementsMore" | "notInPlan" | "rows" | "nextStep"> & {
    problems?: readonly string[] | undefined;
}): string;
