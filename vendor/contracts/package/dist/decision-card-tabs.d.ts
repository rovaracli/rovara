import { z } from "zod";
export declare const DECISION_TAB_IDS: readonly ["requirements", "design"];
export declare const DecisionTabIdSchema: z.ZodEnum<{
    design: "design";
    requirements: "requirements";
}>;
export type DecisionTabId = z.infer<typeof DecisionTabIdSchema>;
export declare const DecisionTabSchema: z.ZodObject<{
    id: z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>;
    title: z.ZodString;
    summary: z.ZodString;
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
    approved: z.ZodBoolean;
}, z.core.$strict>;
export type DecisionTab = z.infer<typeof DecisionTabSchema>;
/** The tabs of a card, in reading order: requirements, then design. A card has both or none. */
export declare const DecisionTabsSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>;
    title: z.ZodString;
    summary: z.ZodString;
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
    approved: z.ZodBoolean;
}, z.core.$strict>>;
export declare const DecisionDigestSchema: z.ZodString;
/** A group of evidence lines a medium card shows in its panel: what the person must see that is NOT already on the front (names, not counts). `tab` names the document on a card with tabs. */
export declare const DecisionDetailGroupSchema: z.ZodObject<{
    tab: z.ZodOptional<z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>>;
    title: z.ZodString;
    lines: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type DecisionDetailGroup = z.infer<typeof DecisionDetailGroupSchema>;
export declare const DECISION_DETAIL_GROUPS_MAX = 12;
export declare const DecisionDetailGroupsSchema: z.ZodArray<z.ZodObject<{
    tab: z.ZodOptional<z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>>;
    title: z.ZodString;
    lines: z.ZodArray<z.ZodString>;
}, z.core.$strict>>;
/** The most comments one decision includes and the longest note: the workflow decision's own limits (`DECISION_COMMENTS_MAX`, `PAGE_NOTE_MAX_CHARS` in task-comments.ts, which is not browser-safe). */
export declare const DECISION_PLAN_COMMENTS_MAX = 25;
export declare const DECISION_PLAN_NOTE_MAX = 500;
export declare const DECISION_PLAN_QUESTIONS_MAX = 20;
export declare const DECISION_PLAN_CHECKS_MAX = 20;
/** OWNER DECISION 18: the most summary lines a document card shows. */
export declare const DECISION_PLAN_SUMMARY_LINES_MAX = 5;
/** OWNER DECISION 7: the card kinds that carry the document's own choices (its questions, the optional checks, the open comments, a note), as the old review page sent them with a decision. */
export declare const DECISION_PLAN_CHOICE_KINDS: readonly string[];
/** The card kinds whose Approve chooses optional checks: the coding plan only (the workflow decision's rule). */
export declare const DECISION_OPTIONAL_CHECK_KINDS: readonly string[];
/** One answer to a question of the document: the option chosen and whether the person opened the question (the old page's `opened`). */
export declare const DecisionPlanAnswerSchema: z.ZodObject<{
    decisionId: z.ZodString;
    optionId: z.ZodString;
    opened: z.ZodBoolean;
}, z.core.$strict>;
export type DecisionPlanAnswer = z.infer<typeof DecisionPlanAnswerSchema>;
/**
 * OWNER DECISION 7: what a requirements or coding plan card offers beside Approve and Request changes, read from the document the card was drawn from (its questions, each with the options and AgentX's
 * recommendation), the task's optional checks (the coding plan only) and the person comments still open on the document. The workflow decision checks every answer, check and comment again.
 */
export declare const DecisionPlanChoicesSchema: z.ZodObject<{
    questions: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        question: z.ZodString;
        recommended: z.ZodString;
        options: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
        }, z.core.$strict>>;
        suggested: z.ZodOptional<z.ZodArray<z.ZodObject<{
            optionId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    optionalChecks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        selected: z.ZodBoolean;
    }, z.core.$strict>>;
    openComments: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        excerpt: z.ZodString;
    }, z.core.$strict>>;
    summary: z.ZodOptional<z.ZodObject<{
        needed: z.ZodString;
        lines: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    openCommentCount: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type DecisionPlanChoices = z.infer<typeof DecisionPlanChoicesSchema>;
/** Why an approve body's plan fields are refused for a card of this kind, or undefined (as `approveReasonProblem`: never dropped, never smuggled onto another kind). */
export declare function planChoicesProblem(itemKind: string, body: {
    answers?: unknown;
    selectedOptionalCheckIds?: unknown;
    includedCommentIds?: unknown;
    note?: unknown;
}): string | undefined;
/**
 * `GET /v1/app/decisions`: the cards, the tabs of the cards that have them, the evidence detail of each, and a `digests` entry per card: the digest of what the server is showing NOW (the card,
 * its tabs and the content version behind it: the document version, the pull request head). A client sends it back as `shownDigest` with `evidence-opened` and `approve`, so a person can only
 * open or approve what they were shown. `dropped` counts pending items that could not become a safe card; they are decided on their own page.
 */
export declare const DecisionCardsViewSchema: z.ZodObject<{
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
    tabs: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodObject<{
        id: z.ZodEnum<{
            design: "design";
            requirements: "requirements";
        }>;
        title: z.ZodString;
        summary: z.ZodString;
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
        approved: z.ZodBoolean;
    }, z.core.$strict>>>;
    details: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodObject<{
        tab: z.ZodOptional<z.ZodEnum<{
            design: "design";
            requirements: "requirements";
        }>>;
        title: z.ZodString;
        lines: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>>;
    digests: z.ZodRecord<z.ZodString, z.ZodString>;
    dropped: z.ZodNumber;
    unconfirmed: z.ZodOptional<z.ZodArray<z.ZodString>>;
    choices: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodObject<{
        questions: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            question: z.ZodString;
            recommended: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
            }, z.core.$strict>>;
            suggested: z.ZodOptional<z.ZodArray<z.ZodObject<{
                optionId: z.ZodString;
                name: z.ZodString;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        optionalChecks: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            selected: z.ZodBoolean;
        }, z.core.$strict>>;
        openComments: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            excerpt: z.ZodString;
        }, z.core.$strict>>;
        summary: z.ZodOptional<z.ZodObject<{
            needed: z.ZodString;
            lines: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        openCommentCount: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type DecisionCardsView = z.infer<typeof DecisionCardsViewSchema>;
/**
 * What a client reads: a card a newer server changed still reads (the card reader keeps unknown fields and reads an unknown kind as "unknown"), and each card's tabs and details are checked one
 * by one by the client, so one bad entry hides one card's extras and not the list. NOTE: the reader drops the card schema's refinements, so a client must never rely on them (see `DecisionCard.tsx`).
 */
export declare const DecisionCardsViewReaderSchema: z.ZodObject<{
    cards: z.ZodArray<z.ZodType<{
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
    }, unknown>>>;
    total: z.ZodNumber;
    tabs: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    details: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    digests: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    dropped: z.ZodOptional<z.ZodNumber>;
    choices: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$loose>;
/** `POST .../evidence-opened`: the digest the person was shown. */
export declare const DecisionOpenedBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    shownDigest: z.ZodString;
}, z.core.$strict>;
export type DecisionOpenedBody = z.infer<typeof DecisionOpenedBodySchema>;
/** The longest one-line reason a person gives for approving a design that still has an open blocker (owner Q8). */
export declare const DECISION_APPROVE_REASON_MAX = 200;
/**
 * `POST /v1/app/decisions/{kind}/{subject}/approve`. `tab` is required on a card with tabs (one approval per tab) and refused on one without; `shownDigest` is what the person was shown. Not bulk: one card, one tab, one
 * request. `reason` is one plain line, accepted ONLY on an `approve_design` card (`approveReasonProblem`: the route refuses it on every other kind), and there only where a blocker is open (the design handler refuses it otherwise) and REQUIRED there (Q8). It is
 * put on the PR's Proof line, so it is bounded and has no control or hidden characters here, and is cleaned again where it is used.
 */
export declare const DECISION_REASON_ELSEWHERE_MESSAGE = "reason: this card takes no reason";
/** The card kinds that take a `reason` on approve. Every other kind refuses it (a reason is never smuggled onto a clean approval, and never silently dropped). */
export declare const DECISION_REASON_KINDS: readonly string[];
/** Why an approve body's `reason` is refused for a card of this kind, or undefined. The route calls it; the design handler decides on its own whether a blocker is open. */
export declare function approveReasonProblem(itemKind: string, reason: string | undefined): string | undefined;
export declare const DecisionApproveBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    shownDigest: z.ZodString;
    tab: z.ZodOptional<z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>>;
    reason: z.ZodOptional<z.ZodString>;
    acknowledgedRunLimitUsd: z.ZodOptional<z.ZodNumber>;
    acknowledgedNotInPlan: z.ZodOptional<z.ZodLiteral<true>>;
    answers: z.ZodOptional<z.ZodArray<z.ZodObject<{
        decisionId: z.ZodString;
        optionId: z.ZodString;
        opened: z.ZodBoolean;
    }, z.core.$strict>>>;
    selectedOptionalCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    includedCommentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type DecisionApproveBody = z.infer<typeof DecisionApproveBodySchema>;
/** The card kinds that take `acknowledgedRunLimitUsd` on approve; every other kind refuses it. */
export declare const DECISION_RUN_LIMIT_KINDS: readonly string[];
/** The card kinds that take `acknowledgedNotInPlan` on approve; every other kind refuses it. */
export declare const DECISION_NOT_IN_PLAN_KINDS: readonly string[];
/** What an approval of a plan that leaves parts out is refused with when the person did not accept it. One plain sentence, the same on every surface. */
export declare const NOT_IN_PLAN_REFUSAL_LEAD = "This plan leaves out part of the request.";
export declare const NOT_IN_PLAN_REFUSAL = "This plan leaves out part of the request. Open the task in the Rovara web app, tick \"I accept that these parts are left out\", then approve.";
/** The longest reason a Request changes carries: the workflow decision's own limit. */
export declare const DECISION_CHANGES_REASON_MAX = 500;
/**
 * `POST /v1/app/decisions/{kind}/{subject}/request-changes` (slice 2): the document goes back to the planner with the person's reason, through the same workflow decision (REQUEST_CHANGES) Slack and the task page
 * use, with the same authority. `shownDigest` is what the person was shown: a changed card is refused as stale.
 */
export declare const DecisionRequestChangesBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    shownDigest: z.ZodString;
    reason: z.ZodString;
    includedCommentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type DecisionRequestChangesBody = z.infer<typeof DecisionRequestChangesBodySchema>;
/** What an approve or a reject answers when it was decided: the card, what was recorded and, on a card with tabs, which documents are still waiting. */
export declare const DecisionAnsweredSchema: z.ZodObject<{
    cardId: z.ZodString;
    outcome: z.ZodEnum<{
        approved: "approved";
        rejected: "rejected";
    }>;
    tab: z.ZodOptional<z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>>;
    remainingTabs: z.ZodArray<z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>>;
}, z.core.$strict>;
export type DecisionAnswered = z.infer<typeof DecisionAnsweredSchema>;
/** `202`: the existing endpoint did not decide; the person decides on its confirmation page. Nothing was approved, so no surface may say "Approved". */
export declare const DECISION_MERGING_MAX = 20;
/** What a merge press is about to merge, so the app can ask "Merge #N into <branch>?" before the person goes on to the confirmation page. Present only on a merge. */
export declare const DecisionMergingSchema: z.ZodArray<z.ZodObject<{
    repositoryId: z.ZodString;
    number: z.ZodNumber;
    baseBranch: z.ZodString;
}, z.core.$strict>>;
export declare const DecisionNeedsConfirmationSchema: z.ZodObject<{
    cardId: z.ZodString;
    outcome: z.ZodLiteral<"needs_confirmation">;
    confirmUrl: z.ZodString;
    merging: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        baseBranch: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type DecisionNeedsConfirmation = z.infer<typeof DecisionNeedsConfirmationSchema>;
/** What an approve or a reject answers: decided, or waiting on a confirmation page. */
export declare const DecisionOutcomeSchema: z.ZodUnion<readonly [z.ZodObject<{
    cardId: z.ZodString;
    outcome: z.ZodEnum<{
        approved: "approved";
        rejected: "rejected";
    }>;
    tab: z.ZodOptional<z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>>;
    remainingTabs: z.ZodArray<z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>>;
}, z.core.$strict>, z.ZodObject<{
    cardId: z.ZodString;
    outcome: z.ZodLiteral<"needs_confirmation">;
    confirmUrl: z.ZodString;
    merging: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        baseBranch: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>]>;
/** What the app reads: a field a newer server adds to either answer is kept, never a reason to refuse the answer (an older bundle's strict reader once refused `merging`). */
export declare const DecisionOutcomeReaderSchema: z.ZodUnion<readonly [z.ZodObject<{
    cardId: z.ZodString;
    outcome: z.ZodEnum<{
        approved: "approved";
        rejected: "rejected";
    }>;
    tab: z.ZodOptional<z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>>;
    remainingTabs: z.ZodArray<z.ZodEnum<{
        design: "design";
        requirements: "requirements";
    }>>;
}, z.core.$loose>, z.ZodObject<{
    cardId: z.ZodString;
    outcome: z.ZodLiteral<"needs_confirmation">;
    confirmUrl: z.ZodString;
    merging: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        baseBranch: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$loose>]>;
export type DecisionOutcome = z.infer<typeof DecisionOutcomeSchema>;
/** The fixed reasons a performer refuses, and what each means to the person. */
export declare const DECISION_REFUSAL_REASONS: readonly ["forbidden", "stale", "second_person_required", "not_ready", "unsupported", "spend_unreadable", "needs_admin"];
export type DecisionRefusalReason = (typeof DECISION_REFUSAL_REASONS)[number];
/** What `evidence-opened` answers. `recorded` is false for a card that needs no such record (a low-risk one). */
export declare const DecisionEvidenceOpenedAnswerSchema: z.ZodObject<{
    cardId: z.ZodString;
    opened: z.ZodLiteral<true>;
    recorded: z.ZodBoolean;
}, z.core.$strict>;
export type DecisionEvidenceOpenedAnswer = z.infer<typeof DecisionEvidenceOpenedAnswerSchema>;
