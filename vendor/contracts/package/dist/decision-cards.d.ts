import { z } from "zod";
/** The decisions a card can hold (the touchpoint table, 3.7). One kind per decision; a Full-path requirements and design pair is still two cards (or one card with two tabs that records two approvals). */
export declare const DECISION_KINDS: readonly ["approve_plan", "approve_requirements", "approve_design", "merge", "answer_question", "choose_checks", "approve_dependency", "approve_e2e_plan", "review_feedback", "autofix_ask", "approve_setting", "approve_spend", "approve_test_env", "confirm_env_change", "spec_choice", "fix_setup", "setup_host", "second_review_notice", "approve_fixture_set", "approve_request", "setup_ask"];
export declare const DecisionKindSchema: z.ZodEnum<{
    merge: "merge";
    approve_plan: "approve_plan";
    approve_requirements: "approve_requirements";
    approve_design: "approve_design";
    answer_question: "answer_question";
    choose_checks: "choose_checks";
    approve_dependency: "approve_dependency";
    approve_e2e_plan: "approve_e2e_plan";
    review_feedback: "review_feedback";
    autofix_ask: "autofix_ask";
    approve_setting: "approve_setting";
    approve_spend: "approve_spend";
    approve_test_env: "approve_test_env";
    confirm_env_change: "confirm_env_change";
    spec_choice: "spec_choice";
    fix_setup: "fix_setup";
    setup_host: "setup_host";
    second_review_notice: "second_review_notice";
    approve_fixture_set: "approve_fixture_set";
    approve_request: "approve_request";
    setup_ask: "setup_ask";
}>;
export type DecisionKind = z.infer<typeof DecisionKindSchema>;
/**
 * Kinds added after clients first copied this contract. A client's reader keeps what a newer server adds, but one card it cannot place makes the whole list unreadable, so Code lists a kind named here only for a client
 * that says it reads it (`GET /v1/app/decisions?also=<kind>,<kind>`; the same rule as `?merging=1`). A client sends exactly the kinds of this list that its own copy knows. A new kind is added here when it is added above.
 */
export declare const DECISION_KINDS_LATER: readonly ["setup_ask"];
/** The query value a client sends for the kinds of `DECISION_KINDS_LATER` it reads. */
export declare const DECISION_ALSO_PARAM = "also";
export declare const DECISION_RISKS: readonly ["low", "medium", "high"];
export declare const DecisionRiskSchema: z.ZodEnum<{
    low: "low";
    medium: "medium";
    high: "high";
}>;
export type DecisionRisk = z.infer<typeof DecisionRiskSchema>;
/** The higher of two tiers. A company lock or a later finding can only raise a card's tier: this is the only way two tiers are combined. */
export declare function raiseRisk(...tiers: readonly DecisionRisk[]): DecisionRisk;
/** The tier a kind starts at, before the projector reads the item (paths, size, money, IaC, security findings, environment changes), which can only raise it. */
export declare const DECISION_KIND_FLOOR_RISK: Record<DecisionKind, DecisionRisk>;
export declare const DecisionFrictionSchema: z.ZodObject<{
    expandEvidenceFirst: z.ZodBoolean;
    secondPerson: z.ZodBoolean;
}, z.core.$strict>;
export type DecisionFriction = z.infer<typeof DecisionFrictionSchema>;
/** The friction a tier carries (no sign-in flag: the product claims no sign-in step it does not enforce, owner DEC 254zzz540). `secondPerson` is an extra a high card may add (a less-safe setting, a spend over the admin threshold); it is never set below high. */
export declare function decisionFriction(risk: DecisionRisk, secondPerson?: boolean): DecisionFriction;
/**
 * What an action does. `approve` is the only one that decides in favour; there is none on a high card. `request_changes` (decision journey slice 2) sends the document back with the person's reason, through
 * the same workflow decision Slack and the task page use; it never approves.
 */
export declare const DECISION_ACTION_KINDS: readonly ["approve", "reject", "open", "answer", "choose", "request_changes"];
export declare const DecisionActionKindSchema: z.ZodEnum<{
    open: "open";
    answer: "answer";
    approve: "approve";
    reject: "reject";
    choose: "choose";
    request_changes: "request_changes";
}>;
export type DecisionActionKind = z.infer<typeof DecisionActionKindSchema>;
export declare const CardActionSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        open: "open";
        answer: "answer";
        approve: "approve";
        reject: "reject";
        choose: "choose";
        request_changes: "request_changes";
    }>;
    label: z.ZodString;
    href: z.ZodString;
    method: z.ZodEnum<{
        GET: "GET";
        POST: "POST";
    }>;
}, z.core.$strict>;
export type CardAction = z.infer<typeof CardActionSchema>;
/** Why a person rejects, in one tap. */
export declare const DECISION_REJECT_REASONS: readonly ["wrong_problem", "wrong_approach", "too_big", "missing_test", "not_now", "other"];
export declare const DecisionRejectReasonSchema: z.ZodEnum<{
    too_big: "too_big";
    other: "other";
    wrong_problem: "wrong_problem";
    wrong_approach: "wrong_approach";
    missing_test: "missing_test";
    not_now: "not_now";
}>;
export type DecisionRejectReason = z.infer<typeof DecisionRejectReasonSchema>;
export declare const DECISION_EVIDENCE_CHIP_KINDS: readonly ["test_proof", "review", "risk", "track_record", "thumbnail", "checks", "cost", "environment", "other"];
export declare const EvidenceChipSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        checks: "checks";
        other: "other";
        environment: "environment";
        review: "review";
        cost: "cost";
        risk: "risk";
        test_proof: "test_proof";
        track_record: "track_record";
        thumbnail: "thumbnail";
    }>;
    label: z.ZodString;
    value: z.ZodString;
    state: z.ZodEnum<{
        unknown: "unknown";
        warning: "warning";
        good: "good";
        bad: "bad";
    }>;
    href: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type EvidenceChip = z.infer<typeof EvidenceChipSchema>;
/** The sources a task's feature can have (Code's `FEATURE_SOURCES`, lead 4 cost report): a person moved it, chose it, confirmed the tracker's suggestion at plan review, or the tracker or an earlier task gave it. */
export declare const PLAN_FEATURE_SOURCES: readonly ["moved", "chosen", "confirmed_at_plan", "tracker", "inherited"];
export declare const PLAN_FEATURE_ID_PATTERN: RegExp;
/**
 * A coding plan's card (lead 4, PCF): the task's feature in ONE line Code words ("Feature: Checkout v2 (from the Linear parent)"), the feature now (null: "No feature"), and whether this person may change it
 * (`canChange`) or make a new feature to put the task under (`canCreate`). Code decides both on every read and again on every press; a card without `canChange` shows the line and no control.
 */
export declare const PlanFeatureSchema: z.ZodObject<{
    line: z.ZodString;
    feature: z.ZodNullable<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        source: z.ZodEnum<{
            tracker: "tracker";
            moved: "moved";
            chosen: "chosen";
            confirmed_at_plan: "confirmed_at_plan";
            inherited: "inherited";
        }>;
    }, z.core.$strict>>;
    canChange: z.ZodBoolean;
    canCreate: z.ZodBoolean;
}, z.core.$strict>;
export type PlanFeature = z.infer<typeof PlanFeatureSchema>;
/** The most plan-check points one plan card lists. */
export declare const PLAN_CARD_POINTS_MAX = 6;
/**
 * One point the plan check left open on a coding plan's card, in plain words: what is wrong (`text`), whether it blocks (`severity`) and the claim it is about (`claimId`, and `claim` the claim's own words) when the check named one.
 * Code reads them from the latest plan check on every read, never from a stored card; a client that does not know the member simply does not show it (the same points are also lines under "Why this needs a look").
 */
export declare const PlanCheckPointSchema: z.ZodObject<{
    text: z.ZodString;
    details: z.ZodOptional<z.ZodString>;
    severity: z.ZodEnum<{
        blocking: "blocking";
        note: "note";
    }>;
    claimId: z.ZodOptional<z.ZodString>;
    claim: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type PlanCheckPoint = z.infer<typeof PlanCheckPointSchema>;
export declare const DECISION_CARD_STATUSES: readonly ["pending", "approved", "rejected", "answered_by_rule", "expired", "cancelled"];
export declare const DECISION_CARD_ID_PATTERN: RegExp;
export declare const DecisionCardIdSchema: z.ZodString;
export declare const DecisionCardSchema: z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodEnum<{
        merge: "merge";
        approve_plan: "approve_plan";
        approve_requirements: "approve_requirements";
        approve_design: "approve_design";
        answer_question: "answer_question";
        choose_checks: "choose_checks";
        approve_dependency: "approve_dependency";
        approve_e2e_plan: "approve_e2e_plan";
        review_feedback: "review_feedback";
        autofix_ask: "autofix_ask";
        approve_setting: "approve_setting";
        approve_spend: "approve_spend";
        approve_test_env: "approve_test_env";
        confirm_env_change: "confirm_env_change";
        spec_choice: "spec_choice";
        fix_setup: "fix_setup";
        setup_host: "setup_host";
        second_review_notice: "second_review_notice";
        approve_fixture_set: "approve_fixture_set";
        approve_request: "approve_request";
        setup_ask: "setup_ask";
    }>;
    taskId: z.ZodOptional<z.ZodString>;
    project: z.ZodString;
    title: z.ZodString;
    question: z.ZodString;
    recommended: z.ZodObject<{
        action: z.ZodEnum<{
            open: "open";
            answer: "answer";
            approve: "approve";
            reject: "reject";
            choose: "choose";
            request_changes: "request_changes";
        }>;
        why: z.ZodString;
    }, z.core.$strict>;
    next: z.ZodObject<{
        text: z.ZodString;
        costUsd: z.ZodOptional<z.ZodNumber>;
        minutes: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    evidence: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            checks: "checks";
            other: "other";
            environment: "environment";
            review: "review";
            cost: "cost";
            risk: "risk";
            test_proof: "test_proof";
            track_record: "track_record";
            thumbnail: "thumbnail";
        }>;
        label: z.ZodString;
        value: z.ZodString;
        state: z.ZodEnum<{
            unknown: "unknown";
            warning: "warning";
            good: "good";
            bad: "bad";
        }>;
        href: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    risk: z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>;
    riskReasons: z.ZodArray<z.ZodString>;
    friction: z.ZodObject<{
        expandEvidenceFirst: z.ZodBoolean;
        secondPerson: z.ZodBoolean;
    }, z.core.$strict>;
    actions: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            open: "open";
            answer: "answer";
            approve: "approve";
            reject: "reject";
            choose: "choose";
            request_changes: "request_changes";
        }>;
        label: z.ZodString;
        href: z.ZodString;
        method: z.ZodEnum<{
            GET: "GET";
            POST: "POST";
        }>;
    }, z.core.$strict>>;
    runLimit: z.ZodOptional<z.ZodObject<{
        currentUsd: z.ZodOptional<z.ZodNumber>;
        proposedUsd: z.ZodNumber;
    }, z.core.$strict>>;
    notInPlan: z.ZodOptional<z.ZodArray<z.ZodString>>;
    planFeature: z.ZodOptional<z.ZodObject<{
        line: z.ZodString;
        feature: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            source: z.ZodEnum<{
                tracker: "tracker";
                moved: "moved";
                chosen: "chosen";
                confirmed_at_plan: "confirmed_at_plan";
                inherited: "inherited";
            }>;
        }, z.core.$strict>>;
        canChange: z.ZodBoolean;
        canCreate: z.ZodBoolean;
    }, z.core.$strict>>;
    needsAdmin: z.ZodOptional<z.ZodObject<{
        viewerMay: z.ZodBoolean;
    }, z.core.$strict>>;
    keepGoing: z.ZodOptional<z.ZodObject<{
        limitUsd: z.ZodOptional<z.ZodNumber>;
        moreUsd: z.ZodNumber;
        answerer: z.ZodLiteral<"task_owner">;
        companyMaxUsd: z.ZodOptional<z.ZodNumber>;
        noRoom: z.ZodOptional<z.ZodLiteral<true>>;
        unreadable: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    planPoints: z.ZodOptional<z.ZodArray<z.ZodObject<{
        text: z.ZodString;
        details: z.ZodOptional<z.ZodString>;
        severity: z.ZodEnum<{
            blocking: "blocking";
            note: "note";
        }>;
        claimId: z.ZodOptional<z.ZodString>;
        claim: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    rejectReasons: z.ZodArray<z.ZodEnum<{
        too_big: "too_big";
        other: "other";
        wrong_problem: "wrong_problem";
        wrong_approach: "wrong_approach";
        missing_test: "missing_test";
        not_now: "not_now";
    }>>;
    answeredByRule: z.ZodOptional<z.ZodObject<{
        ruleId: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
    status: z.ZodEnum<{
        expired: "expired";
        approved: "approved";
        pending: "pending";
        rejected: "rejected";
        answered_by_rule: "answered_by_rule";
        cancelled: "cancelled";
    }>;
    createdAt: z.ZodString;
    expiresAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type DecisionCard = z.infer<typeof DecisionCardSchema>;
export declare const DecisionCardReaderSchema: z.ZodType<{
    id: string;
    kind: "unknown" | "merge" | "approve_plan" | "approve_requirements" | "approve_design" | "answer_question" | "choose_checks" | "approve_dependency" | "approve_e2e_plan" | "review_feedback" | "autofix_ask" | "approve_setting" | "approve_spend" | "approve_test_env" | "confirm_env_change" | "spec_choice" | "fix_setup" | "setup_host" | "second_review_notice" | "approve_fixture_set" | "approve_request" | "setup_ask";
    project: string;
    title: string;
    question: string;
    recommended: {
        action: "unknown" | "open" | "answer" | "approve" | "reject" | "choose" | "request_changes";
        why: string;
    } & {
        [other: string]: unknown;
    };
    next: {
        text: string;
        costUsd?: number | undefined;
        minutes?: number | undefined;
    } & {
        [other: string]: unknown;
    };
    evidence: ({
        kind: "checks" | "unknown" | "other" | "environment" | "review" | "cost" | "risk" | "test_proof" | "track_record" | "thumbnail";
        label: string;
        value: string;
        state: "unknown" | "warning" | "good" | "bad";
        href?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    risk: "unknown" | "low" | "medium" | "high";
    riskReasons: string[];
    friction: {
        expandEvidenceFirst: boolean;
        secondPerson: boolean;
    } & {
        [other: string]: unknown;
    };
    actions: ({
        kind: "unknown" | "open" | "answer" | "approve" | "reject" | "choose" | "request_changes";
        label: string;
        href: string;
        method: "unknown" | "GET" | "POST";
    } & {
        [other: string]: unknown;
    })[];
    rejectReasons: ("unknown" | "too_big" | "other" | "wrong_problem" | "wrong_approach" | "missing_test" | "not_now")[];
    status: "unknown" | "expired" | "approved" | "pending" | "rejected" | "answered_by_rule" | "cancelled";
    createdAt: string;
    taskId?: string | undefined;
    runLimit?: ({
        proposedUsd: number;
        currentUsd?: number | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
    notInPlan?: string[] | undefined;
    planFeature?: ({
        line: string;
        feature: ({
            id: string;
            name: string;
            source: "unknown" | "tracker" | "moved" | "chosen" | "confirmed_at_plan" | "inherited";
        } & {
            [other: string]: unknown;
        }) | null;
        canChange: boolean;
        canCreate: boolean;
    } & {
        [other: string]: unknown;
    }) | undefined;
    needsAdmin?: ({
        viewerMay: boolean;
    } & {
        [other: string]: unknown;
    }) | undefined;
    keepGoing?: ({
        moreUsd: number;
        answerer: "unknown" | "task_owner";
        limitUsd?: number | undefined;
        companyMaxUsd?: number | undefined;
        noRoom?: true | undefined;
        unreadable?: true | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
    planPoints?: ({
        text: string;
        severity: "unknown" | "blocking" | "note";
        details?: string | undefined;
        claimId?: string | undefined;
        claim?: string | undefined;
    } & {
        [other: string]: unknown;
    })[] | undefined;
    answeredByRule?: ({
        ruleId: string;
        at: string;
    } & {
        [other: string]: unknown;
    }) | undefined;
    expiresAt?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    id: string;
    kind: "unknown" | "merge" | "approve_plan" | "approve_requirements" | "approve_design" | "answer_question" | "choose_checks" | "approve_dependency" | "approve_e2e_plan" | "review_feedback" | "autofix_ask" | "approve_setting" | "approve_spend" | "approve_test_env" | "confirm_env_change" | "spec_choice" | "fix_setup" | "setup_host" | "second_review_notice" | "approve_fixture_set" | "approve_request" | "setup_ask";
    project: string;
    title: string;
    question: string;
    recommended: {
        action: "unknown" | "open" | "answer" | "approve" | "reject" | "choose" | "request_changes";
        why: string;
    } & {
        [other: string]: unknown;
    };
    next: {
        text: string;
        costUsd?: number | undefined;
        minutes?: number | undefined;
    } & {
        [other: string]: unknown;
    };
    evidence: ({
        kind: "checks" | "unknown" | "other" | "environment" | "review" | "cost" | "risk" | "test_proof" | "track_record" | "thumbnail";
        label: string;
        value: string;
        state: "unknown" | "warning" | "good" | "bad";
        href?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    risk: "unknown" | "low" | "medium" | "high";
    riskReasons: string[];
    friction: {
        expandEvidenceFirst: boolean;
        secondPerson: boolean;
    } & {
        [other: string]: unknown;
    };
    actions: ({
        kind: "unknown" | "open" | "answer" | "approve" | "reject" | "choose" | "request_changes";
        label: string;
        href: string;
        method: "unknown" | "GET" | "POST";
    } & {
        [other: string]: unknown;
    })[];
    rejectReasons: ("unknown" | "too_big" | "other" | "wrong_problem" | "wrong_approach" | "missing_test" | "not_now")[];
    status: "unknown" | "expired" | "approved" | "pending" | "rejected" | "answered_by_rule" | "cancelled";
    createdAt: string;
    taskId?: string | undefined;
    runLimit?: ({
        proposedUsd: number;
        currentUsd?: number | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
    notInPlan?: string[] | undefined;
    planFeature?: ({
        line: string;
        feature: ({
            id: string;
            name: string;
            source: "unknown" | "tracker" | "moved" | "chosen" | "confirmed_at_plan" | "inherited";
        } & {
            [other: string]: unknown;
        }) | null;
        canChange: boolean;
        canCreate: boolean;
    } & {
        [other: string]: unknown;
    }) | undefined;
    needsAdmin?: ({
        viewerMay: boolean;
    } & {
        [other: string]: unknown;
    }) | undefined;
    keepGoing?: ({
        moreUsd: number;
        answerer: "unknown" | "task_owner";
        limitUsd?: number | undefined;
        companyMaxUsd?: number | undefined;
        noRoom?: true | undefined;
        unreadable?: true | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
    planPoints?: ({
        text: string;
        severity: "unknown" | "blocking" | "note";
        details?: string | undefined;
        claimId?: string | undefined;
        claim?: string | undefined;
    } & {
        [other: string]: unknown;
    })[] | undefined;
    answeredByRule?: ({
        ruleId: string;
        at: string;
    } & {
        [other: string]: unknown;
    }) | undefined;
    expiresAt?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
/** The most cards one read returns; `total` is how many the person has now. */
export declare const DECISION_CARDS_MAX = 50;
export declare const DecisionCardsResponseSchema: z.ZodObject<{
    cards: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodEnum<{
            merge: "merge";
            approve_plan: "approve_plan";
            approve_requirements: "approve_requirements";
            approve_design: "approve_design";
            answer_question: "answer_question";
            choose_checks: "choose_checks";
            approve_dependency: "approve_dependency";
            approve_e2e_plan: "approve_e2e_plan";
            review_feedback: "review_feedback";
            autofix_ask: "autofix_ask";
            approve_setting: "approve_setting";
            approve_spend: "approve_spend";
            approve_test_env: "approve_test_env";
            confirm_env_change: "confirm_env_change";
            spec_choice: "spec_choice";
            fix_setup: "fix_setup";
            setup_host: "setup_host";
            second_review_notice: "second_review_notice";
            approve_fixture_set: "approve_fixture_set";
            approve_request: "approve_request";
            setup_ask: "setup_ask";
        }>;
        taskId: z.ZodOptional<z.ZodString>;
        project: z.ZodString;
        title: z.ZodString;
        question: z.ZodString;
        recommended: z.ZodObject<{
            action: z.ZodEnum<{
                open: "open";
                answer: "answer";
                approve: "approve";
                reject: "reject";
                choose: "choose";
                request_changes: "request_changes";
            }>;
            why: z.ZodString;
        }, z.core.$strict>;
        next: z.ZodObject<{
            text: z.ZodString;
            costUsd: z.ZodOptional<z.ZodNumber>;
            minutes: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>;
        evidence: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                checks: "checks";
                other: "other";
                environment: "environment";
                review: "review";
                cost: "cost";
                risk: "risk";
                test_proof: "test_proof";
                track_record: "track_record";
                thumbnail: "thumbnail";
            }>;
            label: z.ZodString;
            value: z.ZodString;
            state: z.ZodEnum<{
                unknown: "unknown";
                warning: "warning";
                good: "good";
                bad: "bad";
            }>;
            href: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        risk: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        riskReasons: z.ZodArray<z.ZodString>;
        friction: z.ZodObject<{
            expandEvidenceFirst: z.ZodBoolean;
            secondPerson: z.ZodBoolean;
        }, z.core.$strict>;
        actions: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                open: "open";
                answer: "answer";
                approve: "approve";
                reject: "reject";
                choose: "choose";
                request_changes: "request_changes";
            }>;
            label: z.ZodString;
            href: z.ZodString;
            method: z.ZodEnum<{
                GET: "GET";
                POST: "POST";
            }>;
        }, z.core.$strict>>;
        runLimit: z.ZodOptional<z.ZodObject<{
            currentUsd: z.ZodOptional<z.ZodNumber>;
            proposedUsd: z.ZodNumber;
        }, z.core.$strict>>;
        notInPlan: z.ZodOptional<z.ZodArray<z.ZodString>>;
        planFeature: z.ZodOptional<z.ZodObject<{
            line: z.ZodString;
            feature: z.ZodNullable<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                source: z.ZodEnum<{
                    tracker: "tracker";
                    moved: "moved";
                    chosen: "chosen";
                    confirmed_at_plan: "confirmed_at_plan";
                    inherited: "inherited";
                }>;
            }, z.core.$strict>>;
            canChange: z.ZodBoolean;
            canCreate: z.ZodBoolean;
        }, z.core.$strict>>;
        needsAdmin: z.ZodOptional<z.ZodObject<{
            viewerMay: z.ZodBoolean;
        }, z.core.$strict>>;
        keepGoing: z.ZodOptional<z.ZodObject<{
            limitUsd: z.ZodOptional<z.ZodNumber>;
            moreUsd: z.ZodNumber;
            answerer: z.ZodLiteral<"task_owner">;
            companyMaxUsd: z.ZodOptional<z.ZodNumber>;
            noRoom: z.ZodOptional<z.ZodLiteral<true>>;
            unreadable: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        planPoints: z.ZodOptional<z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            details: z.ZodOptional<z.ZodString>;
            severity: z.ZodEnum<{
                blocking: "blocking";
                note: "note";
            }>;
            claimId: z.ZodOptional<z.ZodString>;
            claim: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        rejectReasons: z.ZodArray<z.ZodEnum<{
            too_big: "too_big";
            other: "other";
            wrong_problem: "wrong_problem";
            wrong_approach: "wrong_approach";
            missing_test: "missing_test";
            not_now: "not_now";
        }>>;
        answeredByRule: z.ZodOptional<z.ZodObject<{
            ruleId: z.ZodString;
            at: z.ZodString;
        }, z.core.$strict>>;
        status: z.ZodEnum<{
            expired: "expired";
            approved: "approved";
            pending: "pending";
            rejected: "rejected";
            answered_by_rule: "answered_by_rule";
            cancelled: "cancelled";
        }>;
        createdAt: z.ZodString;
        expiresAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    total: z.ZodNumber;
}, z.core.$strict>;
export type DecisionCardsResponse = z.infer<typeof DecisionCardsResponseSchema>;
export declare const DecisionCardsResponseReaderSchema: z.ZodType<{
    cards: ({
        id: string;
        kind: "unknown" | "merge" | "approve_plan" | "approve_requirements" | "approve_design" | "answer_question" | "choose_checks" | "approve_dependency" | "approve_e2e_plan" | "review_feedback" | "autofix_ask" | "approve_setting" | "approve_spend" | "approve_test_env" | "confirm_env_change" | "spec_choice" | "fix_setup" | "setup_host" | "second_review_notice" | "approve_fixture_set" | "approve_request" | "setup_ask";
        project: string;
        title: string;
        question: string;
        recommended: {
            action: "unknown" | "open" | "answer" | "approve" | "reject" | "choose" | "request_changes";
            why: string;
        } & {
            [other: string]: unknown;
        };
        next: {
            text: string;
            costUsd?: number | undefined;
            minutes?: number | undefined;
        } & {
            [other: string]: unknown;
        };
        evidence: ({
            kind: "checks" | "unknown" | "other" | "environment" | "review" | "cost" | "risk" | "test_proof" | "track_record" | "thumbnail";
            label: string;
            value: string;
            state: "unknown" | "warning" | "good" | "bad";
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        risk: "unknown" | "low" | "medium" | "high";
        riskReasons: string[];
        friction: {
            expandEvidenceFirst: boolean;
            secondPerson: boolean;
        } & {
            [other: string]: unknown;
        };
        actions: ({
            kind: "unknown" | "open" | "answer" | "approve" | "reject" | "choose" | "request_changes";
            label: string;
            href: string;
            method: "unknown" | "GET" | "POST";
        } & {
            [other: string]: unknown;
        })[];
        rejectReasons: ("unknown" | "too_big" | "other" | "wrong_problem" | "wrong_approach" | "missing_test" | "not_now")[];
        status: "unknown" | "expired" | "approved" | "pending" | "rejected" | "answered_by_rule" | "cancelled";
        createdAt: string;
        taskId?: string | undefined;
        runLimit?: ({
            proposedUsd: number;
            currentUsd?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        notInPlan?: string[] | undefined;
        planFeature?: ({
            line: string;
            feature: ({
                id: string;
                name: string;
                source: "unknown" | "tracker" | "moved" | "chosen" | "confirmed_at_plan" | "inherited";
            } & {
                [other: string]: unknown;
            }) | null;
            canChange: boolean;
            canCreate: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        needsAdmin?: ({
            viewerMay: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        keepGoing?: ({
            moreUsd: number;
            answerer: "unknown" | "task_owner";
            limitUsd?: number | undefined;
            companyMaxUsd?: number | undefined;
            noRoom?: true | undefined;
            unreadable?: true | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        planPoints?: ({
            text: string;
            severity: "unknown" | "blocking" | "note";
            details?: string | undefined;
            claimId?: string | undefined;
            claim?: string | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        answeredByRule?: ({
            ruleId: string;
            at: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        expiresAt?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    total: number;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    cards: ({
        id: string;
        kind: "unknown" | "merge" | "approve_plan" | "approve_requirements" | "approve_design" | "answer_question" | "choose_checks" | "approve_dependency" | "approve_e2e_plan" | "review_feedback" | "autofix_ask" | "approve_setting" | "approve_spend" | "approve_test_env" | "confirm_env_change" | "spec_choice" | "fix_setup" | "setup_host" | "second_review_notice" | "approve_fixture_set" | "approve_request" | "setup_ask";
        project: string;
        title: string;
        question: string;
        recommended: {
            action: "unknown" | "open" | "answer" | "approve" | "reject" | "choose" | "request_changes";
            why: string;
        } & {
            [other: string]: unknown;
        };
        next: {
            text: string;
            costUsd?: number | undefined;
            minutes?: number | undefined;
        } & {
            [other: string]: unknown;
        };
        evidence: ({
            kind: "checks" | "unknown" | "other" | "environment" | "review" | "cost" | "risk" | "test_proof" | "track_record" | "thumbnail";
            label: string;
            value: string;
            state: "unknown" | "warning" | "good" | "bad";
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        risk: "unknown" | "low" | "medium" | "high";
        riskReasons: string[];
        friction: {
            expandEvidenceFirst: boolean;
            secondPerson: boolean;
        } & {
            [other: string]: unknown;
        };
        actions: ({
            kind: "unknown" | "open" | "answer" | "approve" | "reject" | "choose" | "request_changes";
            label: string;
            href: string;
            method: "unknown" | "GET" | "POST";
        } & {
            [other: string]: unknown;
        })[];
        rejectReasons: ("unknown" | "too_big" | "other" | "wrong_problem" | "wrong_approach" | "missing_test" | "not_now")[];
        status: "unknown" | "expired" | "approved" | "pending" | "rejected" | "answered_by_rule" | "cancelled";
        createdAt: string;
        taskId?: string | undefined;
        runLimit?: ({
            proposedUsd: number;
            currentUsd?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        notInPlan?: string[] | undefined;
        planFeature?: ({
            line: string;
            feature: ({
                id: string;
                name: string;
                source: "unknown" | "tracker" | "moved" | "chosen" | "confirmed_at_plan" | "inherited";
            } & {
                [other: string]: unknown;
            }) | null;
            canChange: boolean;
            canCreate: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        needsAdmin?: ({
            viewerMay: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        keepGoing?: ({
            moreUsd: number;
            answerer: "unknown" | "task_owner";
            limitUsd?: number | undefined;
            companyMaxUsd?: number | undefined;
            noRoom?: true | undefined;
            unreadable?: true | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        planPoints?: ({
            text: string;
            severity: "unknown" | "blocking" | "note";
            details?: string | undefined;
            claimId?: string | undefined;
            claim?: string | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        answeredByRule?: ({
            ruleId: string;
            at: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        expiresAt?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    total: number;
} & {
    [other: string]: unknown;
}, unknown>>;
/**
 * Bodies of the card routes (the broker's `decisions/routes.ts` mounts them). Server-side friction: an approve of a medium card without a recorded evidence-opened event is refused (409),
 * and a high-risk card has no approve route. There is no bulk body.
 */
export declare const DecisionEvidenceOpenedBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export type DecisionEvidenceOpenedBody = z.infer<typeof DecisionEvidenceOpenedBodySchema>;
export declare const DecisionRejectBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    reason: z.ZodEnum<{
        too_big: "too_big";
        other: "other";
        wrong_problem: "wrong_problem";
        wrong_approach: "wrong_approach";
        missing_test: "missing_test";
        not_now: "not_now";
    }>;
}, z.core.$strict>;
export type DecisionRejectBody = z.infer<typeof DecisionRejectBodySchema>;
