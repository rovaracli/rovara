import { z } from "zod";
/** The statuses a lesson has in the store (kept equal to the broker's list by a test). */
export declare const LESSON_VIEW_STATUSES: readonly ["candidate", "pending", "active", "stale", "retired", "rejected", "expired", "withdrawn"];
export declare const LessonViewStatusSchema: z.ZodEnum<{
    expired: "expired";
    stale: "stale";
    active: "active";
    pending: "pending";
    rejected: "rejected";
    candidate: "candidate";
    retired: "retired";
    withdrawn: "withdrawn";
}>;
/** The reasons for a tier, as the classifier writes them. A reason this build does not know is shown with no words (never the raw code). */
export declare const LESSON_TIER_REASONS: readonly ["reviewer_stage", "review_check", "escalation_words", "command_or_url", "encoded_content", "risky_path", "judge_escalate", "not_a_fact", "citations_not_verified", "not_plain_declarative", "source_not_trusted", "scope_not_one_repo", "stage_not_allowed", "contradiction", "restricted_source", "supersedes_higher_tier", "cited_fact", "capability_request", "possible_duplicate", "matches_rejected"];
/**
 * Why learning cannot run for a project or its company right now (lessons in production, "never silent"). A fixed code and a time, nothing else: no model name, no amount, no provider text.
 * One current reason at most per project and per company; it is cleared when a learning call succeeds.
 */
export declare const LESSONS_PAUSE_CODES: readonly ["no_provider", "all_models_forbidden", "no_suitable_model", "monthly_limit", "no_budget", "cost_too_high", "model_failed", "lessons_off", "allowance_used"];
export declare const LessonsPauseCodeSchema: z.ZodEnum<{
    no_budget: "no_budget";
    monthly_limit: "monthly_limit";
    cost_too_high: "cost_too_high";
    allowance_used: "allowance_used";
    no_provider: "no_provider";
    all_models_forbidden: "all_models_forbidden";
    no_suitable_model: "no_suitable_model";
    model_failed: "model_failed";
    lessons_off: "lessons_off";
}>;
export type LessonsPauseCode = z.infer<typeof LessonsPauseCodeSchema>;
/** The one line that says it, on the Lessons tab and on Home. */
export declare const LESSONS_PAUSE_TEXT: Record<LessonsPauseCode, string>;
export declare const lessonsPauseText: (code: string) => string;
/** The one line for a reason, with who it applies to: a company-wide reason (the monthly learning limit) says it is for every project of the company. */
export declare const lessonsPauseLine: (paused: {
    code: string;
    scope?: string | undefined;
}) => string;
export declare const LessonsPausedSchema: z.ZodObject<{
    code: z.ZodEnum<{
        no_budget: "no_budget";
        monthly_limit: "monthly_limit";
        cost_too_high: "cost_too_high";
        allowance_used: "allowance_used";
        no_provider: "no_provider";
        all_models_forbidden: "all_models_forbidden";
        no_suitable_model: "no_suitable_model";
        model_failed: "model_failed";
        lessons_off: "lessons_off";
    }>;
    at: z.ZodNumber;
    scope: z.ZodOptional<z.ZodEnum<{
        project: "project";
        company: "company";
    }>>;
}, z.core.$strict>;
export declare const LESSON_LEARNING_MODES: readonly ["Off", "Collect", "Suggest", "On"];
export declare const LessonLearningModeSchema: z.ZodEnum<{
    Off: "Off";
    Collect: "Collect";
    Suggest: "Suggest";
    On: "On";
}>;
/** A person as the screens may name them: a display name, or "a former member" for someone who was erased or cannot be read. `you` marks the signed-in person. */
export declare const LessonPersonSchema: z.ZodObject<{
    name: z.ZodString;
    you: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type LessonPerson = z.infer<typeof LessonPersonSchema>;
export declare const LessonCitationViewSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"code">;
    repo: z.ZodString;
    path: z.ZodString;
    startLine: z.ZodNumber;
    endLine: z.ZodNumber;
    check: z.ZodEnum<{
        unchecked: "unchecked";
        stale: "stale";
        moved: "moved";
        valid: "valid";
    }>;
    checkedAt: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"pr">;
    url: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"task">;
    taskId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"record">;
}, z.core.$strict>], "kind">;
/** What a lesson waiting for people still needs. */
export declare const LessonNeedsSchema: z.ZodObject<{
    required: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    have: z.ZodNumber;
    first: z.ZodOptional<z.ZodObject<{
        name: z.ZodString;
        you: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    firstAt: z.ZodOptional<z.ZodNumber>;
    groups: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export declare const LessonViewSchema: z.ZodObject<{
    id: z.ZodString;
    version: z.ZodNumber;
    type: z.ZodEnum<{
        fact: "fact";
        convention: "convention";
        pitfall: "pitfall";
        procedure: "procedure";
        preference: "preference";
        review_check: "review_check";
    }>;
    stages: z.ZodArray<z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
    }>>;
    title: z.ZodString;
    description: z.ZodString;
    body: z.ZodString;
    scope: z.ZodObject<{
        repos: z.ZodArray<z.ZodString>;
        paths: z.ZodArray<z.ZodString>;
        languages: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    tierReasons: z.ZodArray<z.ZodString>;
    status: z.ZodEnum<{
        expired: "expired";
        stale: "stale";
        active: "active";
        pending: "pending";
        rejected: "rejected";
        candidate: "candidate";
        retired: "retired";
        withdrawn: "withdrawn";
    }>;
    counters: z.ZodObject<{
        loaded: z.ZodNumber;
        helpful: z.ZodNumber;
        harmful: z.ZodNumber;
    }, z.core.$strict>;
    createdAt: z.ZodNumber;
    updatedAt: z.ZodNumber;
    expiresAt: z.ZodNumber;
    lastUsedAt: z.ZodOptional<z.ZodNumber>;
    citations: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"code">;
        repo: z.ZodString;
        path: z.ZodString;
        startLine: z.ZodNumber;
        endLine: z.ZodNumber;
        check: z.ZodEnum<{
            unchecked: "unchecked";
            stale: "stale";
            moved: "moved";
            valid: "valid";
        }>;
        checkedAt: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"pr">;
        url: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"task">;
        taskId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"record">;
    }, z.core.$strict>], "kind">>;
    from: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        you: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    measured: z.ZodBoolean;
    supportTasks: z.ZodNumber;
    seenTimes: z.ZodOptional<z.ZodNumber>;
    needs: z.ZodOptional<z.ZodObject<{
        required: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        have: z.ZodNumber;
        first: z.ZodOptional<z.ZodObject<{
            name: z.ZodString;
            you: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        firstAt: z.ZodOptional<z.ZodNumber>;
        groups: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    approvals: z.ZodArray<z.ZodObject<{
        by: z.ZodObject<{
            name: z.ZodString;
            you: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>;
        at: z.ZodNumber;
        mode: z.ZodEnum<{
            auto: "auto";
            one: "one";
            second_person: "second_person";
            sole_owner_exception: "sole_owner_exception";
            trial: "trial";
        }>;
    }, z.core.$strict>>;
    trial: z.ZodOptional<z.ZodEnum<{
        trial: "trial";
        stable: "stable";
    }>>;
    reviewRequired: z.ZodOptional<z.ZodLiteral<true>>;
    contradicts: z.ZodOptional<z.ZodString>;
    retireProposed: z.ZodOptional<z.ZodLiteral<true>>;
    supersedes: z.ZodOptional<z.ZodString>;
    possibleDuplicate: z.ZodOptional<z.ZodString>;
    rejectedReason: z.ZodOptional<z.ZodString>;
    became: z.ZodOptional<z.ZodObject<{
        kind: z.ZodEnum<{
            check: "check";
            rule: "rule";
            skill: "skill";
        }>;
        ref: z.ZodString;
        at: z.ZodNumber;
    }, z.core.$strict>>;
    proposedBy: z.ZodOptional<z.ZodEnum<{
        tool: "tool";
        agent: "agent";
    }>>;
    canApprove: z.ZodBoolean;
    canReject: z.ZodBoolean;
    canRetire: z.ZodBoolean;
    usedInTasks: z.ZodOptional<z.ZodNumber>;
    usedInTasksMore: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type LessonView = z.infer<typeof LessonViewSchema>;
/**
 * A proposal to go back to Standard that waits for a person (lessons leftovers sweep, LT-2). Only people who decide see it: the Lessons tab (`presetProposal`) and the company read below. `mine`: the viewer asked for
 * it. `soleOwner`: the person who asked was the only one who could approve, so only they can (after the short wait the server enforces). The server decides again when someone taps Approve or Cancel.
 */
export declare const LessonPresetProposalSchema: z.ZodObject<{
    changeId: z.ZodString;
    to: z.ZodEnum<{
        standard: "standard";
        regulated: "regulated";
    }>;
    mine: z.ZodBoolean;
    soleOwner: z.ZodBoolean;
    expiresAt: z.ZodNumber;
}, z.core.$strict>;
export type LessonPresetProposal = z.infer<typeof LessonPresetProposalSchema>;
/** A lesson-set version a maintainer can roll back to. */
export declare const LessonSnapshotSchema: z.ZodObject<{
    setVersion: z.ZodNumber;
    at: z.ZodNumber;
    lessons: z.ZodNumber;
}, z.core.$strict>;
export declare const LessonsViewSchema: z.ZodObject<{
    project: z.ZodString;
    mode: z.ZodEnum<{
        Off: "Off";
        Collect: "Collect";
        Suggest: "Suggest";
        On: "On";
    }>;
    lockedByCompany: z.ZodBoolean;
    lessonsSwitchedOff: z.ZodOptional<z.ZodLiteral<true>>;
    approval: z.ZodObject<{
        tier0: z.ZodEnum<{
            auto: "auto";
            one: "one";
            two: "two";
        }>;
        tier1: z.ZodEnum<{
            one: "one";
            two: "two";
        }>;
        requiredGroups: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    expiryDays: z.ZodOptional<z.ZodNumber>;
    preset: z.ZodEnum<{
        standard: "standard";
        regulated: "regulated";
    }>;
    presetLockedByCompany: z.ZodBoolean;
    presetProposal: z.ZodOptional<z.ZodObject<{
        changeId: z.ZodString;
        to: z.ZodEnum<{
            standard: "standard";
            regulated: "regulated";
        }>;
        mine: z.ZodBoolean;
        soleOwner: z.ZodBoolean;
        expiresAt: z.ZodNumber;
    }, z.core.$strict>>;
    canDecide: z.ZodBoolean;
    waiting: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        version: z.ZodNumber;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        stages: z.ZodArray<z.ZodEnum<{
            IMPLEMENT: "IMPLEMENT";
            REVIEW: "REVIEW";
            UNDERSTAND: "UNDERSTAND";
            PLAN: "PLAN";
            PLAN_CRITIQUE: "PLAN_CRITIQUE";
        }>>;
        title: z.ZodString;
        description: z.ZodString;
        body: z.ZodString;
        scope: z.ZodObject<{
            repos: z.ZodArray<z.ZodString>;
            paths: z.ZodArray<z.ZodString>;
            languages: z.ZodArray<z.ZodString>;
        }, z.core.$strict>;
        tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        tierReasons: z.ZodArray<z.ZodString>;
        status: z.ZodEnum<{
            expired: "expired";
            stale: "stale";
            active: "active";
            pending: "pending";
            rejected: "rejected";
            candidate: "candidate";
            retired: "retired";
            withdrawn: "withdrawn";
        }>;
        counters: z.ZodObject<{
            loaded: z.ZodNumber;
            helpful: z.ZodNumber;
            harmful: z.ZodNumber;
        }, z.core.$strict>;
        createdAt: z.ZodNumber;
        updatedAt: z.ZodNumber;
        expiresAt: z.ZodNumber;
        lastUsedAt: z.ZodOptional<z.ZodNumber>;
        citations: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"code">;
            repo: z.ZodString;
            path: z.ZodString;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
            check: z.ZodEnum<{
                unchecked: "unchecked";
                stale: "stale";
                moved: "moved";
                valid: "valid";
            }>;
            checkedAt: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"pr">;
            url: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"task">;
            taskId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"record">;
        }, z.core.$strict>], "kind">>;
        from: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            you: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        measured: z.ZodBoolean;
        supportTasks: z.ZodNumber;
        seenTimes: z.ZodOptional<z.ZodNumber>;
        needs: z.ZodOptional<z.ZodObject<{
            required: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
            have: z.ZodNumber;
            first: z.ZodOptional<z.ZodObject<{
                name: z.ZodString;
                you: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>>;
            firstAt: z.ZodOptional<z.ZodNumber>;
            groups: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        approvals: z.ZodArray<z.ZodObject<{
            by: z.ZodObject<{
                name: z.ZodString;
                you: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>;
            at: z.ZodNumber;
            mode: z.ZodEnum<{
                auto: "auto";
                one: "one";
                second_person: "second_person";
                sole_owner_exception: "sole_owner_exception";
                trial: "trial";
            }>;
        }, z.core.$strict>>;
        trial: z.ZodOptional<z.ZodEnum<{
            trial: "trial";
            stable: "stable";
        }>>;
        reviewRequired: z.ZodOptional<z.ZodLiteral<true>>;
        contradicts: z.ZodOptional<z.ZodString>;
        retireProposed: z.ZodOptional<z.ZodLiteral<true>>;
        supersedes: z.ZodOptional<z.ZodString>;
        possibleDuplicate: z.ZodOptional<z.ZodString>;
        rejectedReason: z.ZodOptional<z.ZodString>;
        became: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                check: "check";
                rule: "rule";
                skill: "skill";
            }>;
            ref: z.ZodString;
            at: z.ZodNumber;
        }, z.core.$strict>>;
        proposedBy: z.ZodOptional<z.ZodEnum<{
            tool: "tool";
            agent: "agent";
        }>>;
        canApprove: z.ZodBoolean;
        canReject: z.ZodBoolean;
        canRetire: z.ZodBoolean;
        usedInTasks: z.ZodOptional<z.ZodNumber>;
        usedInTasksMore: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    active: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        version: z.ZodNumber;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        stages: z.ZodArray<z.ZodEnum<{
            IMPLEMENT: "IMPLEMENT";
            REVIEW: "REVIEW";
            UNDERSTAND: "UNDERSTAND";
            PLAN: "PLAN";
            PLAN_CRITIQUE: "PLAN_CRITIQUE";
        }>>;
        title: z.ZodString;
        description: z.ZodString;
        body: z.ZodString;
        scope: z.ZodObject<{
            repos: z.ZodArray<z.ZodString>;
            paths: z.ZodArray<z.ZodString>;
            languages: z.ZodArray<z.ZodString>;
        }, z.core.$strict>;
        tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        tierReasons: z.ZodArray<z.ZodString>;
        status: z.ZodEnum<{
            expired: "expired";
            stale: "stale";
            active: "active";
            pending: "pending";
            rejected: "rejected";
            candidate: "candidate";
            retired: "retired";
            withdrawn: "withdrawn";
        }>;
        counters: z.ZodObject<{
            loaded: z.ZodNumber;
            helpful: z.ZodNumber;
            harmful: z.ZodNumber;
        }, z.core.$strict>;
        createdAt: z.ZodNumber;
        updatedAt: z.ZodNumber;
        expiresAt: z.ZodNumber;
        lastUsedAt: z.ZodOptional<z.ZodNumber>;
        citations: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"code">;
            repo: z.ZodString;
            path: z.ZodString;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
            check: z.ZodEnum<{
                unchecked: "unchecked";
                stale: "stale";
                moved: "moved";
                valid: "valid";
            }>;
            checkedAt: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"pr">;
            url: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"task">;
            taskId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"record">;
        }, z.core.$strict>], "kind">>;
        from: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            you: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        measured: z.ZodBoolean;
        supportTasks: z.ZodNumber;
        seenTimes: z.ZodOptional<z.ZodNumber>;
        needs: z.ZodOptional<z.ZodObject<{
            required: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
            have: z.ZodNumber;
            first: z.ZodOptional<z.ZodObject<{
                name: z.ZodString;
                you: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>>;
            firstAt: z.ZodOptional<z.ZodNumber>;
            groups: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        approvals: z.ZodArray<z.ZodObject<{
            by: z.ZodObject<{
                name: z.ZodString;
                you: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>;
            at: z.ZodNumber;
            mode: z.ZodEnum<{
                auto: "auto";
                one: "one";
                second_person: "second_person";
                sole_owner_exception: "sole_owner_exception";
                trial: "trial";
            }>;
        }, z.core.$strict>>;
        trial: z.ZodOptional<z.ZodEnum<{
            trial: "trial";
            stable: "stable";
        }>>;
        reviewRequired: z.ZodOptional<z.ZodLiteral<true>>;
        contradicts: z.ZodOptional<z.ZodString>;
        retireProposed: z.ZodOptional<z.ZodLiteral<true>>;
        supersedes: z.ZodOptional<z.ZodString>;
        possibleDuplicate: z.ZodOptional<z.ZodString>;
        rejectedReason: z.ZodOptional<z.ZodString>;
        became: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                check: "check";
                rule: "rule";
                skill: "skill";
            }>;
            ref: z.ZodString;
            at: z.ZodNumber;
        }, z.core.$strict>>;
        proposedBy: z.ZodOptional<z.ZodEnum<{
            tool: "tool";
            agent: "agent";
        }>>;
        canApprove: z.ZodBoolean;
        canReject: z.ZodBoolean;
        canRetire: z.ZodBoolean;
        usedInTasks: z.ZodOptional<z.ZodNumber>;
        usedInTasksMore: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    removed: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        version: z.ZodNumber;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        stages: z.ZodArray<z.ZodEnum<{
            IMPLEMENT: "IMPLEMENT";
            REVIEW: "REVIEW";
            UNDERSTAND: "UNDERSTAND";
            PLAN: "PLAN";
            PLAN_CRITIQUE: "PLAN_CRITIQUE";
        }>>;
        title: z.ZodString;
        description: z.ZodString;
        body: z.ZodString;
        scope: z.ZodObject<{
            repos: z.ZodArray<z.ZodString>;
            paths: z.ZodArray<z.ZodString>;
            languages: z.ZodArray<z.ZodString>;
        }, z.core.$strict>;
        tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        tierReasons: z.ZodArray<z.ZodString>;
        status: z.ZodEnum<{
            expired: "expired";
            stale: "stale";
            active: "active";
            pending: "pending";
            rejected: "rejected";
            candidate: "candidate";
            retired: "retired";
            withdrawn: "withdrawn";
        }>;
        counters: z.ZodObject<{
            loaded: z.ZodNumber;
            helpful: z.ZodNumber;
            harmful: z.ZodNumber;
        }, z.core.$strict>;
        createdAt: z.ZodNumber;
        updatedAt: z.ZodNumber;
        expiresAt: z.ZodNumber;
        lastUsedAt: z.ZodOptional<z.ZodNumber>;
        citations: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"code">;
            repo: z.ZodString;
            path: z.ZodString;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
            check: z.ZodEnum<{
                unchecked: "unchecked";
                stale: "stale";
                moved: "moved";
                valid: "valid";
            }>;
            checkedAt: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"pr">;
            url: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"task">;
            taskId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"record">;
        }, z.core.$strict>], "kind">>;
        from: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            you: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        measured: z.ZodBoolean;
        supportTasks: z.ZodNumber;
        seenTimes: z.ZodOptional<z.ZodNumber>;
        needs: z.ZodOptional<z.ZodObject<{
            required: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
            have: z.ZodNumber;
            first: z.ZodOptional<z.ZodObject<{
                name: z.ZodString;
                you: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>>;
            firstAt: z.ZodOptional<z.ZodNumber>;
            groups: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        approvals: z.ZodArray<z.ZodObject<{
            by: z.ZodObject<{
                name: z.ZodString;
                you: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>;
            at: z.ZodNumber;
            mode: z.ZodEnum<{
                auto: "auto";
                one: "one";
                second_person: "second_person";
                sole_owner_exception: "sole_owner_exception";
                trial: "trial";
            }>;
        }, z.core.$strict>>;
        trial: z.ZodOptional<z.ZodEnum<{
            trial: "trial";
            stable: "stable";
        }>>;
        reviewRequired: z.ZodOptional<z.ZodLiteral<true>>;
        contradicts: z.ZodOptional<z.ZodString>;
        retireProposed: z.ZodOptional<z.ZodLiteral<true>>;
        supersedes: z.ZodOptional<z.ZodString>;
        possibleDuplicate: z.ZodOptional<z.ZodString>;
        rejectedReason: z.ZodOptional<z.ZodString>;
        became: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                check: "check";
                rule: "rule";
                skill: "skill";
            }>;
            ref: z.ZodString;
            at: z.ZodNumber;
        }, z.core.$strict>>;
        proposedBy: z.ZodOptional<z.ZodEnum<{
            tool: "tool";
            agent: "agent";
        }>>;
        canApprove: z.ZodBoolean;
        canReject: z.ZodBoolean;
        canRetire: z.ZodBoolean;
        usedInTasks: z.ZodOptional<z.ZodNumber>;
        usedInTasksMore: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    skillOffers: z.ZodOptional<z.ZodArray<z.ZodObject<{
        lessonId: z.ZodString;
        title: z.ZodString;
        tasks: z.ZodNumber;
        days: z.ZodNumber;
    }, z.core.$strict>>>;
    queued: z.ZodNumber;
    hidden: z.ZodNumber;
    legacyHeld: z.ZodOptional<z.ZodNumber>;
    truncated: z.ZodArray<z.ZodEnum<{
        active: "active";
        removed: "removed";
        waiting: "waiting";
    }>>;
    setVersion: z.ZodNumber;
    snapshots: z.ZodArray<z.ZodObject<{
        setVersion: z.ZodNumber;
        at: z.ZodNumber;
        lessons: z.ZodNumber;
    }, z.core.$strict>>;
    paused: z.ZodOptional<z.ZodObject<{
        code: z.ZodEnum<{
            no_budget: "no_budget";
            monthly_limit: "monthly_limit";
            cost_too_high: "cost_too_high";
            allowance_used: "allowance_used";
            no_provider: "no_provider";
            all_models_forbidden: "all_models_forbidden";
            no_suitable_model: "no_suitable_model";
            model_failed: "model_failed";
            lessons_off: "lessons_off";
        }>;
        at: z.ZodNumber;
        scope: z.ZodOptional<z.ZodEnum<{
            project: "project";
            company: "company";
        }>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type LessonsViewAnswer = z.infer<typeof LessonsViewSchema>;
export declare const LessonsViewReaderSchema: z.ZodType<{
    project: string;
    mode: "unknown" | "Off" | "Collect" | "Suggest" | "On";
    lockedByCompany: boolean;
    approval: {
        tier0: "unknown" | "auto" | "one" | "two";
        tier1: "unknown" | "one" | "two";
        requiredGroups: string[];
    } & {
        [other: string]: unknown;
    };
    preset: "unknown" | "standard" | "regulated";
    presetLockedByCompany: boolean;
    canDecide: boolean;
    waiting: ({
        id: string;
        version: number;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        stages: ("unknown" | "IMPLEMENT" | "REVIEW" | "UNDERSTAND" | "PLAN" | "PLAN_CRITIQUE")[];
        title: string;
        description: string;
        body: string;
        scope: {
            repos: string[];
            paths: string[];
            languages: string[];
        } & {
            [other: string]: unknown;
        };
        tier: 0 | 1 | 2;
        tierReasons: string[];
        status: "unknown" | "expired" | "stale" | "active" | "pending" | "rejected" | "candidate" | "retired" | "withdrawn";
        counters: {
            loaded: number;
            helpful: number;
            harmful: number;
        } & {
            [other: string]: unknown;
        };
        createdAt: number;
        updatedAt: number;
        expiresAt: number;
        citations: (({
            kind: "code" | "unknown";
            repo: string;
            path: string;
            startLine: number;
            endLine: number;
            check: "unknown" | "unchecked" | "stale" | "moved" | "valid";
            checkedAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "pr";
            url: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "task";
            taskId: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "record";
        } & {
            [other: string]: unknown;
        }))[];
        from: ({
            name: string;
            you?: true | undefined;
        } & {
            [other: string]: unknown;
        })[];
        measured: boolean;
        supportTasks: number;
        approvals: ({
            by: {
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            };
            at: number;
            mode: "unknown" | "auto" | "one" | "second_person" | "sole_owner_exception" | "trial";
        } & {
            [other: string]: unknown;
        })[];
        canApprove: boolean;
        canReject: boolean;
        canRetire: boolean;
        lastUsedAt?: number | undefined;
        seenTimes?: number | undefined;
        needs?: ({
            required: 1 | 2;
            have: number;
            groups: string[];
            first?: ({
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            firstAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        trial?: "unknown" | "trial" | "stable" | undefined;
        reviewRequired?: true | undefined;
        contradicts?: string | undefined;
        retireProposed?: true | undefined;
        supersedes?: string | undefined;
        possibleDuplicate?: string | undefined;
        rejectedReason?: string | undefined;
        became?: ({
            kind: "check" | "unknown" | "rule" | "skill";
            ref: string;
            at: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        proposedBy?: "unknown" | "tool" | "agent" | undefined;
        usedInTasks?: number | undefined;
        usedInTasksMore?: true | undefined;
    } & {
        [other: string]: unknown;
    })[];
    active: ({
        id: string;
        version: number;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        stages: ("unknown" | "IMPLEMENT" | "REVIEW" | "UNDERSTAND" | "PLAN" | "PLAN_CRITIQUE")[];
        title: string;
        description: string;
        body: string;
        scope: {
            repos: string[];
            paths: string[];
            languages: string[];
        } & {
            [other: string]: unknown;
        };
        tier: 0 | 1 | 2;
        tierReasons: string[];
        status: "unknown" | "expired" | "stale" | "active" | "pending" | "rejected" | "candidate" | "retired" | "withdrawn";
        counters: {
            loaded: number;
            helpful: number;
            harmful: number;
        } & {
            [other: string]: unknown;
        };
        createdAt: number;
        updatedAt: number;
        expiresAt: number;
        citations: (({
            kind: "code" | "unknown";
            repo: string;
            path: string;
            startLine: number;
            endLine: number;
            check: "unknown" | "unchecked" | "stale" | "moved" | "valid";
            checkedAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "pr";
            url: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "task";
            taskId: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "record";
        } & {
            [other: string]: unknown;
        }))[];
        from: ({
            name: string;
            you?: true | undefined;
        } & {
            [other: string]: unknown;
        })[];
        measured: boolean;
        supportTasks: number;
        approvals: ({
            by: {
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            };
            at: number;
            mode: "unknown" | "auto" | "one" | "second_person" | "sole_owner_exception" | "trial";
        } & {
            [other: string]: unknown;
        })[];
        canApprove: boolean;
        canReject: boolean;
        canRetire: boolean;
        lastUsedAt?: number | undefined;
        seenTimes?: number | undefined;
        needs?: ({
            required: 1 | 2;
            have: number;
            groups: string[];
            first?: ({
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            firstAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        trial?: "unknown" | "trial" | "stable" | undefined;
        reviewRequired?: true | undefined;
        contradicts?: string | undefined;
        retireProposed?: true | undefined;
        supersedes?: string | undefined;
        possibleDuplicate?: string | undefined;
        rejectedReason?: string | undefined;
        became?: ({
            kind: "check" | "unknown" | "rule" | "skill";
            ref: string;
            at: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        proposedBy?: "unknown" | "tool" | "agent" | undefined;
        usedInTasks?: number | undefined;
        usedInTasksMore?: true | undefined;
    } & {
        [other: string]: unknown;
    })[];
    removed: ({
        id: string;
        version: number;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        stages: ("unknown" | "IMPLEMENT" | "REVIEW" | "UNDERSTAND" | "PLAN" | "PLAN_CRITIQUE")[];
        title: string;
        description: string;
        body: string;
        scope: {
            repos: string[];
            paths: string[];
            languages: string[];
        } & {
            [other: string]: unknown;
        };
        tier: 0 | 1 | 2;
        tierReasons: string[];
        status: "unknown" | "expired" | "stale" | "active" | "pending" | "rejected" | "candidate" | "retired" | "withdrawn";
        counters: {
            loaded: number;
            helpful: number;
            harmful: number;
        } & {
            [other: string]: unknown;
        };
        createdAt: number;
        updatedAt: number;
        expiresAt: number;
        citations: (({
            kind: "code" | "unknown";
            repo: string;
            path: string;
            startLine: number;
            endLine: number;
            check: "unknown" | "unchecked" | "stale" | "moved" | "valid";
            checkedAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "pr";
            url: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "task";
            taskId: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "record";
        } & {
            [other: string]: unknown;
        }))[];
        from: ({
            name: string;
            you?: true | undefined;
        } & {
            [other: string]: unknown;
        })[];
        measured: boolean;
        supportTasks: number;
        approvals: ({
            by: {
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            };
            at: number;
            mode: "unknown" | "auto" | "one" | "second_person" | "sole_owner_exception" | "trial";
        } & {
            [other: string]: unknown;
        })[];
        canApprove: boolean;
        canReject: boolean;
        canRetire: boolean;
        lastUsedAt?: number | undefined;
        seenTimes?: number | undefined;
        needs?: ({
            required: 1 | 2;
            have: number;
            groups: string[];
            first?: ({
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            firstAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        trial?: "unknown" | "trial" | "stable" | undefined;
        reviewRequired?: true | undefined;
        contradicts?: string | undefined;
        retireProposed?: true | undefined;
        supersedes?: string | undefined;
        possibleDuplicate?: string | undefined;
        rejectedReason?: string | undefined;
        became?: ({
            kind: "check" | "unknown" | "rule" | "skill";
            ref: string;
            at: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        proposedBy?: "unknown" | "tool" | "agent" | undefined;
        usedInTasks?: number | undefined;
        usedInTasksMore?: true | undefined;
    } & {
        [other: string]: unknown;
    })[];
    queued: number;
    hidden: number;
    truncated: ("unknown" | "active" | "removed" | "waiting")[];
    setVersion: number;
    snapshots: ({
        setVersion: number;
        at: number;
        lessons: number;
    } & {
        [other: string]: unknown;
    })[];
    lessonsSwitchedOff?: true | undefined;
    expiryDays?: number | undefined;
    presetProposal?: ({
        changeId: string;
        to: "unknown" | "standard" | "regulated";
        mine: boolean;
        soleOwner: boolean;
        expiresAt: number;
    } & {
        [other: string]: unknown;
    }) | undefined;
    skillOffers?: ({
        lessonId: string;
        title: string;
        tasks: number;
        days: number;
    } & {
        [other: string]: unknown;
    })[] | undefined;
    legacyHeld?: number | undefined;
    paused?: ({
        code: "unknown" | "no_budget" | "monthly_limit" | "cost_too_high" | "allowance_used" | "no_provider" | "all_models_forbidden" | "no_suitable_model" | "model_failed" | "lessons_off";
        at: number;
        scope?: "unknown" | "project" | "company" | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    project: string;
    mode: "unknown" | "Off" | "Collect" | "Suggest" | "On";
    lockedByCompany: boolean;
    approval: {
        tier0: "unknown" | "auto" | "one" | "two";
        tier1: "unknown" | "one" | "two";
        requiredGroups: string[];
    } & {
        [other: string]: unknown;
    };
    preset: "unknown" | "standard" | "regulated";
    presetLockedByCompany: boolean;
    canDecide: boolean;
    waiting: ({
        id: string;
        version: number;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        stages: ("unknown" | "IMPLEMENT" | "REVIEW" | "UNDERSTAND" | "PLAN" | "PLAN_CRITIQUE")[];
        title: string;
        description: string;
        body: string;
        scope: {
            repos: string[];
            paths: string[];
            languages: string[];
        } & {
            [other: string]: unknown;
        };
        tier: 0 | 1 | 2;
        tierReasons: string[];
        status: "unknown" | "expired" | "stale" | "active" | "pending" | "rejected" | "candidate" | "retired" | "withdrawn";
        counters: {
            loaded: number;
            helpful: number;
            harmful: number;
        } & {
            [other: string]: unknown;
        };
        createdAt: number;
        updatedAt: number;
        expiresAt: number;
        citations: (({
            kind: "code" | "unknown";
            repo: string;
            path: string;
            startLine: number;
            endLine: number;
            check: "unknown" | "unchecked" | "stale" | "moved" | "valid";
            checkedAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "pr";
            url: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "task";
            taskId: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "record";
        } & {
            [other: string]: unknown;
        }))[];
        from: ({
            name: string;
            you?: true | undefined;
        } & {
            [other: string]: unknown;
        })[];
        measured: boolean;
        supportTasks: number;
        approvals: ({
            by: {
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            };
            at: number;
            mode: "unknown" | "auto" | "one" | "second_person" | "sole_owner_exception" | "trial";
        } & {
            [other: string]: unknown;
        })[];
        canApprove: boolean;
        canReject: boolean;
        canRetire: boolean;
        lastUsedAt?: number | undefined;
        seenTimes?: number | undefined;
        needs?: ({
            required: 1 | 2;
            have: number;
            groups: string[];
            first?: ({
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            firstAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        trial?: "unknown" | "trial" | "stable" | undefined;
        reviewRequired?: true | undefined;
        contradicts?: string | undefined;
        retireProposed?: true | undefined;
        supersedes?: string | undefined;
        possibleDuplicate?: string | undefined;
        rejectedReason?: string | undefined;
        became?: ({
            kind: "check" | "unknown" | "rule" | "skill";
            ref: string;
            at: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        proposedBy?: "unknown" | "tool" | "agent" | undefined;
        usedInTasks?: number | undefined;
        usedInTasksMore?: true | undefined;
    } & {
        [other: string]: unknown;
    })[];
    active: ({
        id: string;
        version: number;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        stages: ("unknown" | "IMPLEMENT" | "REVIEW" | "UNDERSTAND" | "PLAN" | "PLAN_CRITIQUE")[];
        title: string;
        description: string;
        body: string;
        scope: {
            repos: string[];
            paths: string[];
            languages: string[];
        } & {
            [other: string]: unknown;
        };
        tier: 0 | 1 | 2;
        tierReasons: string[];
        status: "unknown" | "expired" | "stale" | "active" | "pending" | "rejected" | "candidate" | "retired" | "withdrawn";
        counters: {
            loaded: number;
            helpful: number;
            harmful: number;
        } & {
            [other: string]: unknown;
        };
        createdAt: number;
        updatedAt: number;
        expiresAt: number;
        citations: (({
            kind: "code" | "unknown";
            repo: string;
            path: string;
            startLine: number;
            endLine: number;
            check: "unknown" | "unchecked" | "stale" | "moved" | "valid";
            checkedAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "pr";
            url: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "task";
            taskId: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "record";
        } & {
            [other: string]: unknown;
        }))[];
        from: ({
            name: string;
            you?: true | undefined;
        } & {
            [other: string]: unknown;
        })[];
        measured: boolean;
        supportTasks: number;
        approvals: ({
            by: {
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            };
            at: number;
            mode: "unknown" | "auto" | "one" | "second_person" | "sole_owner_exception" | "trial";
        } & {
            [other: string]: unknown;
        })[];
        canApprove: boolean;
        canReject: boolean;
        canRetire: boolean;
        lastUsedAt?: number | undefined;
        seenTimes?: number | undefined;
        needs?: ({
            required: 1 | 2;
            have: number;
            groups: string[];
            first?: ({
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            firstAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        trial?: "unknown" | "trial" | "stable" | undefined;
        reviewRequired?: true | undefined;
        contradicts?: string | undefined;
        retireProposed?: true | undefined;
        supersedes?: string | undefined;
        possibleDuplicate?: string | undefined;
        rejectedReason?: string | undefined;
        became?: ({
            kind: "check" | "unknown" | "rule" | "skill";
            ref: string;
            at: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        proposedBy?: "unknown" | "tool" | "agent" | undefined;
        usedInTasks?: number | undefined;
        usedInTasksMore?: true | undefined;
    } & {
        [other: string]: unknown;
    })[];
    removed: ({
        id: string;
        version: number;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        stages: ("unknown" | "IMPLEMENT" | "REVIEW" | "UNDERSTAND" | "PLAN" | "PLAN_CRITIQUE")[];
        title: string;
        description: string;
        body: string;
        scope: {
            repos: string[];
            paths: string[];
            languages: string[];
        } & {
            [other: string]: unknown;
        };
        tier: 0 | 1 | 2;
        tierReasons: string[];
        status: "unknown" | "expired" | "stale" | "active" | "pending" | "rejected" | "candidate" | "retired" | "withdrawn";
        counters: {
            loaded: number;
            helpful: number;
            harmful: number;
        } & {
            [other: string]: unknown;
        };
        createdAt: number;
        updatedAt: number;
        expiresAt: number;
        citations: (({
            kind: "code" | "unknown";
            repo: string;
            path: string;
            startLine: number;
            endLine: number;
            check: "unknown" | "unchecked" | "stale" | "moved" | "valid";
            checkedAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "pr";
            url: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "task";
            taskId: string;
        } & {
            [other: string]: unknown;
        }) | ({
            kind: "unknown" | "record";
        } & {
            [other: string]: unknown;
        }))[];
        from: ({
            name: string;
            you?: true | undefined;
        } & {
            [other: string]: unknown;
        })[];
        measured: boolean;
        supportTasks: number;
        approvals: ({
            by: {
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            };
            at: number;
            mode: "unknown" | "auto" | "one" | "second_person" | "sole_owner_exception" | "trial";
        } & {
            [other: string]: unknown;
        })[];
        canApprove: boolean;
        canReject: boolean;
        canRetire: boolean;
        lastUsedAt?: number | undefined;
        seenTimes?: number | undefined;
        needs?: ({
            required: 1 | 2;
            have: number;
            groups: string[];
            first?: ({
                name: string;
                you?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            firstAt?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        trial?: "unknown" | "trial" | "stable" | undefined;
        reviewRequired?: true | undefined;
        contradicts?: string | undefined;
        retireProposed?: true | undefined;
        supersedes?: string | undefined;
        possibleDuplicate?: string | undefined;
        rejectedReason?: string | undefined;
        became?: ({
            kind: "check" | "unknown" | "rule" | "skill";
            ref: string;
            at: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        proposedBy?: "unknown" | "tool" | "agent" | undefined;
        usedInTasks?: number | undefined;
        usedInTasksMore?: true | undefined;
    } & {
        [other: string]: unknown;
    })[];
    queued: number;
    hidden: number;
    truncated: ("unknown" | "active" | "removed" | "waiting")[];
    setVersion: number;
    snapshots: ({
        setVersion: number;
        at: number;
        lessons: number;
    } & {
        [other: string]: unknown;
    })[];
    lessonsSwitchedOff?: true | undefined;
    expiryDays?: number | undefined;
    presetProposal?: ({
        changeId: string;
        to: "unknown" | "standard" | "regulated";
        mine: boolean;
        soleOwner: boolean;
        expiresAt: number;
    } & {
        [other: string]: unknown;
    }) | undefined;
    skillOffers?: ({
        lessonId: string;
        title: string;
        tasks: number;
        days: number;
    } & {
        [other: string]: unknown;
    })[] | undefined;
    legacyHeld?: number | undefined;
    paused?: ({
        code: "unknown" | "no_budget" | "monthly_limit" | "cost_too_high" | "allowance_used" | "no_provider" | "all_models_forbidden" | "no_suitable_model" | "model_failed" | "lessons_off";
        at: number;
        scope?: "unknown" | "project" | "company" | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LessonHistorySchema: z.ZodObject<{
    versions: z.ZodArray<z.ZodObject<{
        version: z.ZodNumber;
        at: z.ZodNumber;
        status: z.ZodEnum<{
            expired: "expired";
            stale: "stale";
            active: "active";
            pending: "pending";
            rejected: "rejected";
            candidate: "candidate";
            retired: "retired";
            withdrawn: "withdrawn";
        }>;
        title: z.ZodString;
        body: z.ZodString;
        approvedBy: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            you: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const LessonHistoryReaderSchema: z.ZodType<{
    versions: ({
        version: number;
        at: number;
        status: "unknown" | "expired" | "stale" | "active" | "pending" | "rejected" | "candidate" | "retired" | "withdrawn";
        title: string;
        body: string;
        approvedBy: ({
            name: string;
            you?: true | undefined;
        } & {
            [other: string]: unknown;
        })[];
    } & {
        [other: string]: unknown;
    })[];
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    versions: ({
        version: number;
        at: number;
        status: "unknown" | "expired" | "stale" | "active" | "pending" | "rejected" | "candidate" | "retired" | "withdrawn";
        title: string;
        body: string;
        approvedBy: ({
            name: string;
            you?: true | undefined;
        } & {
            [other: string]: unknown;
        })[];
    } & {
        [other: string]: unknown;
    })[];
} & {
    [other: string]: unknown;
}, unknown>>;
/** One row of the weekly list (lessons phase 1): why it is there in plain words, never a score; a suggestion carries its band, a need-a-look card its cause. */
export declare const WeeklyRowSchema: z.ZodObject<{
    id: z.ZodString;
    title: z.ZodString;
    type: z.ZodEnum<{
        fact: "fact";
        convention: "convention";
        pitfall: "pitfall";
        procedure: "procedure";
        preference: "preference";
        review_check: "review_check";
    }>;
    band: z.ZodOptional<z.ZodEnum<{
        measured: "measured";
        direct_correction: "direct_correction";
        weak_twice: "weak_twice";
    }>>;
    cause: z.ZodOptional<z.ZodEnum<{
        conflict: "conflict";
        retire_proposed: "retire_proposed";
        revert_overlap: "revert_overlap";
        area_gone: "area_gone";
        area_rewritten: "area_rewritten";
        asked_to_keep: "asked_to_keep";
        sent_back: "sent_back";
    }>>;
    area: z.ZodString;
    reason: z.ZodString;
    repeat: z.ZodOptional<z.ZodObject<{
        matched: z.ZodNumber;
        back: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** The small weekly route answer shown to people who decide lessons. */
export declare const LessonWeeklySchema: z.ZodObject<{
    project: z.ZodString;
    weekly: z.ZodObject<{
        needLook: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            type: z.ZodEnum<{
                fact: "fact";
                convention: "convention";
                pitfall: "pitfall";
                procedure: "procedure";
                preference: "preference";
                review_check: "review_check";
            }>;
            band: z.ZodOptional<z.ZodEnum<{
                measured: "measured";
                direct_correction: "direct_correction";
                weak_twice: "weak_twice";
            }>>;
            cause: z.ZodOptional<z.ZodEnum<{
                conflict: "conflict";
                retire_proposed: "retire_proposed";
                revert_overlap: "revert_overlap";
                area_gone: "area_gone";
                area_rewritten: "area_rewritten";
                asked_to_keep: "asked_to_keep";
                sent_back: "sent_back";
            }>>;
            area: z.ZodString;
            reason: z.ZodString;
            repeat: z.ZodOptional<z.ZodObject<{
                matched: z.ZodNumber;
                back: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        picks: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            type: z.ZodEnum<{
                fact: "fact";
                convention: "convention";
                pitfall: "pitfall";
                procedure: "procedure";
                preference: "preference";
                review_check: "review_check";
            }>;
            band: z.ZodOptional<z.ZodEnum<{
                measured: "measured";
                direct_correction: "direct_correction";
                weak_twice: "weak_twice";
            }>>;
            cause: z.ZodOptional<z.ZodEnum<{
                conflict: "conflict";
                retire_proposed: "retire_proposed";
                revert_overlap: "revert_overlap";
                area_gone: "area_gone";
                area_rewritten: "area_rewritten";
                asked_to_keep: "asked_to_keep";
                sent_back: "sent_back";
            }>>;
            area: z.ZodString;
            reason: z.ZodString;
            repeat: z.ZodOptional<z.ZodObject<{
                matched: z.ZodNumber;
                back: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type LessonWeekly = z.infer<typeof LessonWeeklySchema>;
export declare const LessonsDigestSchema: z.ZodObject<{
    since: z.ZodNumber;
    top: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        links: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    needsReview: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        links: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    autoApplied: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        links: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    waiting: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        links: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    retired: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        links: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    staleOrRetireProposed: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        links: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    queued: z.ZodNumber;
    pausedSources: z.ZodArray<z.ZodString>;
    pausedSourcesHidden: z.ZodNumber;
    hidden: z.ZodNumber;
    weekly: z.ZodOptional<z.ZodObject<{
        needLook: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            type: z.ZodEnum<{
                fact: "fact";
                convention: "convention";
                pitfall: "pitfall";
                procedure: "procedure";
                preference: "preference";
                review_check: "review_check";
            }>;
            band: z.ZodOptional<z.ZodEnum<{
                measured: "measured";
                direct_correction: "direct_correction";
                weak_twice: "weak_twice";
            }>>;
            cause: z.ZodOptional<z.ZodEnum<{
                conflict: "conflict";
                retire_proposed: "retire_proposed";
                revert_overlap: "revert_overlap";
                area_gone: "area_gone";
                area_rewritten: "area_rewritten";
                asked_to_keep: "asked_to_keep";
                sent_back: "sent_back";
            }>>;
            area: z.ZodString;
            reason: z.ZodString;
            repeat: z.ZodOptional<z.ZodObject<{
                matched: z.ZodNumber;
                back: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        picks: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            type: z.ZodEnum<{
                fact: "fact";
                convention: "convention";
                pitfall: "pitfall";
                procedure: "procedure";
                preference: "preference";
                review_check: "review_check";
            }>;
            band: z.ZodOptional<z.ZodEnum<{
                measured: "measured";
                direct_correction: "direct_correction";
                weak_twice: "weak_twice";
            }>>;
            cause: z.ZodOptional<z.ZodEnum<{
                conflict: "conflict";
                retire_proposed: "retire_proposed";
                revert_overlap: "revert_overlap";
                area_gone: "area_gone";
                area_rewritten: "area_rewritten";
                asked_to_keep: "asked_to_keep";
                sent_back: "sent_back";
            }>>;
            area: z.ZodString;
            reason: z.ZodString;
            repeat: z.ZodOptional<z.ZodObject<{
                matched: z.ZodNumber;
                back: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const LessonsDigestReaderSchema: z.ZodType<{
    since: number;
    top: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    needsReview: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    autoApplied: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    waiting: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    retired: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    staleOrRetireProposed: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    queued: number;
    pausedSources: string[];
    pausedSourcesHidden: number;
    hidden: number;
    weekly?: ({
        needLook: ({
            id: string;
            title: string;
            type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
            area: string;
            reason: string;
            band?: "unknown" | "measured" | "direct_correction" | "weak_twice" | undefined;
            cause?: "unknown" | "conflict" | "retire_proposed" | "revert_overlap" | "area_gone" | "area_rewritten" | "asked_to_keep" | "sent_back" | undefined;
            repeat?: ({
                matched: number;
                back: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        })[];
        picks: ({
            id: string;
            title: string;
            type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
            area: string;
            reason: string;
            band?: "unknown" | "measured" | "direct_correction" | "weak_twice" | undefined;
            cause?: "unknown" | "conflict" | "retire_proposed" | "revert_overlap" | "area_gone" | "area_rewritten" | "asked_to_keep" | "sent_back" | undefined;
            repeat?: ({
                matched: number;
                back: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        })[];
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    since: number;
    top: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    needsReview: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    autoApplied: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    waiting: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    retired: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    staleOrRetireProposed: ({
        id: string;
        title: string;
        type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
        tier: 0 | 1 | 2;
        links: string[];
    } & {
        [other: string]: unknown;
    })[];
    queued: number;
    pausedSources: string[];
    pausedSourcesHidden: number;
    hidden: number;
    weekly?: ({
        needLook: ({
            id: string;
            title: string;
            type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
            area: string;
            reason: string;
            band?: "unknown" | "measured" | "direct_correction" | "weak_twice" | undefined;
            cause?: "unknown" | "conflict" | "retire_proposed" | "revert_overlap" | "area_gone" | "area_rewritten" | "asked_to_keep" | "sent_back" | undefined;
            repeat?: ({
                matched: number;
                back: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        })[];
        picks: ({
            id: string;
            title: string;
            type: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check";
            area: string;
            reason: string;
            band?: "unknown" | "measured" | "direct_correction" | "weak_twice" | undefined;
            cause?: "unknown" | "conflict" | "retire_proposed" | "revert_overlap" | "area_gone" | "area_rewritten" | "asked_to_keep" | "sent_back" | undefined;
            repeat?: ({
                matched: number;
                back: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        })[];
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LessonSourceRowSchema: z.ZodObject<{
    kind: z.ZodString;
    scope: z.ZodOptional<z.ZodString>;
    enabled: z.ZodBoolean;
    retention: z.ZodString;
    notesOptIn: z.ZodOptional<z.ZodLiteral<true>>;
    health: z.ZodEnum<{
        unknown: "unknown";
        ok: "ok";
        failing: "failing";
    }>;
    audience: z.ZodEnum<{
        project: "project";
        maintainers: "maintainers";
    }>;
    excluded: z.ZodOptional<z.ZodNumber>;
    updatedAt: z.ZodString;
    paused: z.ZodBoolean;
}, z.core.$strict>;
export declare const LessonSourcesSchema: z.ZodObject<{
    sources: z.ZodArray<z.ZodObject<{
        kind: z.ZodString;
        scope: z.ZodOptional<z.ZodString>;
        enabled: z.ZodBoolean;
        retention: z.ZodString;
        notesOptIn: z.ZodOptional<z.ZodLiteral<true>>;
        health: z.ZodEnum<{
            unknown: "unknown";
            ok: "ok";
            failing: "failing";
        }>;
        audience: z.ZodEnum<{
            project: "project";
            maintainers: "maintainers";
        }>;
        excluded: z.ZodOptional<z.ZodNumber>;
        updatedAt: z.ZodString;
        paused: z.ZodBoolean;
    }, z.core.$strict>>;
    otherPaused: z.ZodNumber;
}, z.core.$strict>;
export declare const LessonSourcesReaderSchema: z.ZodType<{
    sources: ({
        kind: string;
        enabled: boolean;
        retention: string;
        health: "unknown" | "ok" | "failing";
        audience: "unknown" | "project" | "maintainers";
        updatedAt: string;
        paused: boolean;
        scope?: string | undefined;
        notesOptIn?: true | undefined;
        excluded?: number | undefined;
    } & {
        [other: string]: unknown;
    })[];
    otherPaused: number;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    sources: ({
        kind: string;
        enabled: boolean;
        retention: string;
        health: "unknown" | "ok" | "failing";
        audience: "unknown" | "project" | "maintainers";
        updatedAt: string;
        paused: boolean;
        scope?: string | undefined;
        notesOptIn?: true | undefined;
        excluded?: number | undefined;
    } & {
        [other: string]: unknown;
    })[];
    otherPaused: number;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LoadedLessonRowSchema: z.ZodObject<{
    stage: z.ZodString;
    round: z.ZodNumber;
    lessonId: z.ZodString;
    version: z.ZodNumber;
    why: z.ZodEnum<{
        path: "path";
        scope: "scope";
        similar: "similar";
    }>;
    citation: z.ZodEnum<{
        none: "none";
        unchecked: "unchecked";
        moved: "moved";
        valid: "valid";
        stale_dropped: "stale_dropped";
        unchecked_dropped: "unchecked_dropped";
    }>;
    visible: z.ZodBoolean;
    title: z.ZodOptional<z.ZodString>;
    type: z.ZodOptional<z.ZodEnum<{
        fact: "fact";
        convention: "convention";
        pitfall: "pitfall";
        procedure: "procedure";
        preference: "preference";
        review_check: "review_check";
    }>>;
    helpful: z.ZodOptional<z.ZodNumber>;
    harmful: z.ZodOptional<z.ZodNumber>;
    canMark: z.ZodBoolean;
    trial: z.ZodOptional<z.ZodEnum<{
        trial: "trial";
        stable: "stable";
    }>>;
}, z.core.$strict>;
/** `canThumbsDown`: the caller has a role in the project and may write, so the task page offers the one-tap thumbs-down only to someone it will work for. Absent (an older broker): offered, and the broker decides. */
export declare const LoadedWikiUseSchema: z.ZodObject<{
    given: z.ZodArray<z.ZodString>;
    read: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export declare const LoadedLessonsSchema: z.ZodObject<{
    lessons: z.ZodArray<z.ZodObject<{
        stage: z.ZodString;
        round: z.ZodNumber;
        lessonId: z.ZodString;
        version: z.ZodNumber;
        why: z.ZodEnum<{
            path: "path";
            scope: "scope";
            similar: "similar";
        }>;
        citation: z.ZodEnum<{
            none: "none";
            unchecked: "unchecked";
            moved: "moved";
            valid: "valid";
            stale_dropped: "stale_dropped";
            unchecked_dropped: "unchecked_dropped";
        }>;
        visible: z.ZodBoolean;
        title: z.ZodOptional<z.ZodString>;
        type: z.ZodOptional<z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>>;
        helpful: z.ZodOptional<z.ZodNumber>;
        harmful: z.ZodOptional<z.ZodNumber>;
        canMark: z.ZodBoolean;
        trial: z.ZodOptional<z.ZodEnum<{
            trial: "trial";
            stable: "stable";
        }>>;
    }, z.core.$strict>>;
    canThumbsDown: z.ZodOptional<z.ZodBoolean>;
    wikiUse: z.ZodOptional<z.ZodObject<{
        given: z.ZodArray<z.ZodString>;
        read: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const LoadedLessonsReaderSchema: z.ZodType<{
    lessons: ({
        stage: string;
        round: number;
        lessonId: string;
        version: number;
        why: "path" | "unknown" | "scope" | "similar";
        citation: "unknown" | "none" | "unchecked" | "moved" | "valid" | "stale_dropped" | "unchecked_dropped";
        visible: boolean;
        canMark: boolean;
        title?: string | undefined;
        type?: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check" | undefined;
        helpful?: number | undefined;
        harmful?: number | undefined;
        trial?: "unknown" | "trial" | "stable" | undefined;
    } & {
        [other: string]: unknown;
    })[];
    canThumbsDown?: boolean | undefined;
    wikiUse?: ({
        given: string[];
        read: string[];
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    lessons: ({
        stage: string;
        round: number;
        lessonId: string;
        version: number;
        why: "path" | "unknown" | "scope" | "similar";
        citation: "unknown" | "none" | "unchecked" | "moved" | "valid" | "stale_dropped" | "unchecked_dropped";
        visible: boolean;
        canMark: boolean;
        title?: string | undefined;
        type?: "unknown" | "fact" | "convention" | "pitfall" | "procedure" | "preference" | "review_check" | undefined;
        helpful?: number | undefined;
        harmful?: number | undefined;
        trial?: "unknown" | "trial" | "stable" | undefined;
    } & {
        [other: string]: unknown;
    })[];
    canThumbsDown?: boolean | undefined;
    wikiUse?: ({
        given: string[];
        read: string[];
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
/** `expectedVersion` is the version the person read: an approval of text that changed since is refused. */
export declare const LessonApproveBodySchema: z.ZodObject<{
    expectedVersion: z.ZodNumber;
    edit: z.ZodOptional<z.ZodObject<{
        title: z.ZodString;
        description: z.ZodString;
        body: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const LessonRejectBodySchema: z.ZodObject<{
    expectedVersion: z.ZodNumber;
    reason: z.ZodString;
}, z.core.$strict>;
/** A person merges a lesson kept apart as a possible duplicate into the lesson it may duplicate: `expectedVersion` is the duplicate's version they read. */
export declare const LessonMergeBodySchema: z.ZodObject<{
    expectedVersion: z.ZodNumber;
}, z.core.$strict>;
export declare const LessonRetireBodySchema: z.ZodObject<{
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const LessonRollbackBodySchema: z.ZodObject<{
    targetSetVersion: z.ZodNumber;
    expectedSetVersion: z.ZodNumber;
}, z.core.$strict>;
/** UX-4b: a maintainer resumes a source the learning loop paused (the source row's kind and place, as the Sources tab lists it). The lessons held while it was paused are settled again; none goes live from here. */
export declare const LessonResumeSourceBodySchema: z.ZodObject<{
    source: z.ZodString;
    scope: z.ZodString;
}, z.core.$strict>;
export declare const LessonResumeAnswerSchema: z.ZodObject<{
    resumed: z.ZodBoolean;
    settled: z.ZodNumber;
}, z.core.$strict>;
export declare const LessonResumeAnswerReaderSchema: z.ZodType<{
    resumed: boolean;
    settled: number;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    resumed: boolean;
    settled: number;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LessonFeedbackBodySchema: z.ZodObject<{
    kind: z.ZodEnum<{
        helpful: "helpful";
        wrong_here: "wrong_here";
        thumbs_down: "thumbs_down";
    }>;
}, z.core.$strict>;
/**
 * Sets the preset of a project (a maintainer or admin) or of the company (an admin). Regulated applies at once. Standard is a loosening: it opens a proposal that a different maintainer or admin approves
 * (or the only eligible person, through the sole-owner exception), like the tier-0 approval setting.
 */
export declare const LessonPresetBodySchema: z.ZodObject<{
    preset: z.ZodEnum<{
        standard: "standard";
        regulated: "regulated";
    }>;
}, z.core.$strict>;
export declare const LessonPresetChangeBodySchema: z.ZodObject<{
    changeId: z.ZodString;
}, z.core.$strict>;
/** `needsApproval` with a `changeId`: the change is a proposal waiting for a second person; `preset` is then the value still in force. */
export declare const LessonPresetAnswerSchema: z.ZodObject<{
    preset: z.ZodEnum<{
        standard: "standard";
        regulated: "regulated";
    }>;
    changed: z.ZodBoolean;
    needsApproval: z.ZodOptional<z.ZodBoolean>;
    changeId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const LessonPresetAnswerReaderSchema: z.ZodType<{
    preset: "unknown" | "standard" | "regulated";
    changed: boolean;
    needsApproval?: boolean | undefined;
    changeId?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    preset: "unknown" | "standard" | "regulated";
    changed: boolean;
    needsApproval?: boolean | undefined;
    changeId?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
/** The company's preset and the proposal waiting on it (an owner or admin reads it). */
export declare const LessonCompanyPresetSchema: z.ZodObject<{
    preset: z.ZodEnum<{
        standard: "standard";
        regulated: "regulated";
    }>;
    proposal: z.ZodOptional<z.ZodObject<{
        changeId: z.ZodString;
        to: z.ZodEnum<{
            standard: "standard";
            regulated: "regulated";
        }>;
        mine: z.ZodBoolean;
        soleOwner: z.ZodBoolean;
        expiresAt: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const LessonCompanyPresetReaderSchema: z.ZodType<{
    preset: "unknown" | "standard" | "regulated";
    proposal?: ({
        changeId: string;
        to: "unknown" | "standard" | "regulated";
        mine: boolean;
        soleOwner: boolean;
        expiresAt: number;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    preset: "unknown" | "standard" | "regulated";
    proposal?: ({
        changeId: string;
        to: "unknown" | "standard" | "regulated";
        mine: boolean;
        soleOwner: boolean;
        expiresAt: number;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LessonApproveAnswerSchema: z.ZodObject<{
    status: z.ZodEnum<{
        active: "active";
        pending: "pending";
    }>;
    needs: z.ZodEnum<{
        second_person: "second_person";
        nothing: "nothing";
        group_member: "group_member";
    }>;
}, z.core.$strict>;
export declare const LessonApproveAnswerReaderSchema: z.ZodType<{
    status: "unknown" | "active" | "pending";
    needs: "unknown" | "second_person" | "nothing" | "group_member";
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    status: "unknown" | "active" | "pending";
    needs: "unknown" | "second_person" | "nothing" | "group_member";
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LessonDoneAnswerSchema: z.ZodObject<{
    done: z.ZodLiteral<true>;
}, z.core.$strict>;
export declare const LessonDoneAnswerReaderSchema: z.ZodType<{
    done: true;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    done: true;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LessonRollbackAnswerSchema: z.ZodObject<{
    setVersion: z.ZodNumber;
    restored: z.ZodNumber;
}, z.core.$strict>;
export declare const LessonRollbackAnswerReaderSchema: z.ZodType<{
    setVersion: number;
    restored: number;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    setVersion: number;
    restored: number;
} & {
    [other: string]: unknown;
}, unknown>>;
