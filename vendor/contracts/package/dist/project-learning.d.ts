import { z } from "zod";
/** Corrections, dismissed patterns and terminal suggestions are kept this long, then deleted (TTL in named environments, the learning sweep elsewhere). */
export declare const LEARNING_RETENTION_DAYS = 180;
/** Suggestions that are not terminal (open, accepting, awaiting approval) per project. A 21st group waits. */
export declare const LEARNING_OPEN_SUGGESTIONS_MAX = 20;
/** Corrections a project keeps at once. Past that, capture is refused. */
export declare const LEARNING_LIVE_CORRECTIONS_MAX = 2000;
/** Automatic captures (send-back and PR comment) per project per UTC day, of which PR comments at most `LEARNING_DAILY_PR_MAX`. */
export declare const LEARNING_DAILY_AUTOMATIC_MAX = 100;
export declare const LEARNING_DAILY_PR_MAX = 50;
/** "Remember this": per person per project per window. */
export declare const LEARNING_REMEMBER_MAX = 30;
export declare const LEARNING_REMEMBER_WINDOW_SECONDS = 600;
/** A daily or rate item is dead weight soon after its window; the TTL deletes it. */
export declare const LEARNING_RATE_ITEM_SECONDS: number;
export declare const LEARNING_TEXT_MAX = 1000;
export declare const LEARNING_SUGGESTION_SOURCES_MIN = 2;
export declare const LEARNING_SUGGESTION_SOURCES_MAX = 10;
/** A step of the project's process ("build", "plan"), or `*` for a rule that applies to the whole project. */
export declare const LEARNING_PROJECT_WIDE: "*";
export declare const LearningStageSchema: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
export type LearningStage = z.infer<typeof LearningStageSchema>;
export declare const LearningStandingSchema: z.ZodEnum<{
    member: "member";
    outsider: "outsider";
}>;
export type LearningStanding = z.infer<typeof LearningStandingSchema>;
export declare const LEARNING_CORRECTION_SOURCES: readonly ["comment", "send_back", "pr_comment"];
export declare const LearningCorrectionSourceSchema: z.ZodEnum<{
    comment: "comment";
    send_back: "send_back";
    pr_comment: "pr_comment";
}>;
export type LearningCorrectionSource = z.infer<typeof LearningCorrectionSourceSchema>;
export declare const LEARNING_SUGGESTION_STATUSES: readonly ["open", "accepting", "awaiting_approval", "accepted", "dismissed", "withdrawn", "expired"];
export declare const LearningSuggestionStatusSchema: z.ZodEnum<{
    expired: "expired";
    open: "open";
    accepted: "accepted";
    withdrawn: "withdrawn";
    dismissed: "dismissed";
    accepting: "accepting";
    awaiting_approval: "awaiting_approval";
}>;
export type LearningSuggestionStatus = z.infer<typeof LearningSuggestionStatusSchema>;
/** The states a suggestion never leaves (a dismissed one can be reopened by writing a new suggestion state, which is its own transition in B6). */
export declare const LEARNING_TERMINAL_STATUSES: readonly ["accepted", "dismissed", "withdrawn", "expired"];
export type LearningTerminalStatus = (typeof LEARNING_TERMINAL_STATUSES)[number];
export declare const isTerminalSuggestionStatus: (status: LearningSuggestionStatus) => status is LearningTerminalStatus;
export declare const LEARNING_DISMISS_KINDS: readonly ["wrong", "already_covered", "one_off", "other"];
export declare const LearningDismissKindSchema: z.ZodEnum<{
    other: "other";
    wrong: "wrong";
    already_covered: "already_covered";
    one_off: "one_off";
}>;
/** The serialization point for grouping. `openSuggestions` counts suggestions that are not terminal. */
export declare const LearningStateSchema: z.ZodObject<{
    revision: z.ZodNumber;
    projectCreatedAt: z.ZodString;
    openSuggestions: z.ZodNumber;
    liveCorrections: z.ZodNumber;
    pendingRules: z.ZodNumber;
    lastGroupedAt: z.ZodOptional<z.ZodString>;
    recountedAt: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export type LearningState = z.infer<typeof LearningStateSchema>;
export declare const LEARNING_PR_COMMENT_SETTINGS: readonly ["on", "off"];
export declare const LearningSettingsSchema: z.ZodObject<{
    revision: z.ZodNumber;
    prComments: z.ZodEnum<{
        off: "off";
        on: "on";
    }>;
    changedBy: z.ZodString;
    changedAt: z.ZodString;
    pendingProposalId: z.ZodOptional<z.ZodString>;
    projectCreatedAt: z.ZodString;
}, z.core.$strip>;
export type LearningSettings = z.infer<typeof LearningSettingsSchema>;
/** Where a correction came from. Each field is an id or a digest, never text. */
export declare const LearningSourceRefSchema: z.ZodObject<{
    taskId: z.ZodOptional<z.ZodString>;
    commentId: z.ZodOptional<z.ZodString>;
    decisionRequestId: z.ZodOptional<z.ZodString>;
    repositoryId: z.ZodOptional<z.ZodString>;
    feedbackCommentId: z.ZodOptional<z.ZodString>;
    bodyDigest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type LearningSourceRef = z.infer<typeof LearningSourceRefSchema>;
/** The same ref as a STORED item has it: a newer writer's extra field (v2 citations) is dropped, not refused. Request bodies keep `LearningSourceRefSchema`. */
export declare const LearningStoredSourceRefSchema: z.ZodObject<{
    taskId: z.ZodOptional<z.ZodString>;
    commentId: z.ZodOptional<z.ZodString>;
    decisionRequestId: z.ZodOptional<z.ZodString>;
    repositoryId: z.ZodOptional<z.ZodString>;
    feedbackCommentId: z.ZodOptional<z.ZodString>;
    bodyDigest: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const LearningCorrectionSchema: z.ZodObject<{
    id: z.ZodString;
    stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
    source: z.ZodEnum<{
        comment: "comment";
        send_back: "send_back";
        pr_comment: "pr_comment";
    }>;
    sourceRef: z.ZodObject<{
        taskId: z.ZodOptional<z.ZodString>;
        commentId: z.ZodOptional<z.ZodString>;
        decisionRequestId: z.ZodOptional<z.ZodString>;
        repositoryId: z.ZodOptional<z.ZodString>;
        feedbackCommentId: z.ZodOptional<z.ZodString>;
        bodyDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    taskId: z.ZodString;
    text: z.ZodOptional<z.ZodString>;
    signature: z.ZodArray<z.ZodString>;
    author: z.ZodString;
    githubUserId: z.ZodOptional<z.ZodString>;
    standing: z.ZodEnum<{
        member: "member";
        outsider: "outsider";
    }>;
    rememberedBy: z.ZodOptional<z.ZodString>;
    linkedTo: z.ZodOptional<z.ZodString>;
    groupedAt: z.ZodOptional<z.ZodString>;
    repeatOf: z.ZodOptional<z.ZodString>;
    suggestionId: z.ZodOptional<z.ZodString>;
    createdAt: z.ZodString;
    projectCreatedAt: z.ZodString;
    indexExpiresAt: z.ZodNumber;
}, z.core.$strip>;
export type LearningCorrection = z.infer<typeof LearningCorrectionSchema>;
/** The one record per source, so a repeat of the same source finds its correction. */
export declare const LearningSourceItemSchema: z.ZodObject<{
    correctionId: z.ZodString;
    bodyDigest: z.ZodOptional<z.ZodString>;
    projectCreatedAt: z.ZodString;
    indexExpiresAt: z.ZodNumber;
}, z.core.$strip>;
export declare const LearningSuggestionSchema: z.ZodObject<{
    id: z.ZodString;
    stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
    status: z.ZodEnum<{
        expired: "expired";
        open: "open";
        accepted: "accepted";
        withdrawn: "withdrawn";
        dismissed: "dismissed";
        accepting: "accepting";
        awaiting_approval: "awaiting_approval";
    }>;
    correctionIds: z.ZodArray<z.ZodString>;
    allFromOnePerson: z.ZodBoolean;
    proposedText: z.ZodOptional<z.ZodString>;
    signature: z.ZodArray<z.ZodString>;
    lessSafe: z.ZodBoolean;
    kinds: z.ZodArray<z.ZodString>;
    overlaps: z.ZodArray<z.ZodString>;
    revision: z.ZodNumber;
    ruleId: z.ZodOptional<z.ZodString>;
    decidedBy: z.ZodOptional<z.ZodString>;
    decidedAt: z.ZodOptional<z.ZodString>;
    dismissKind: z.ZodOptional<z.ZodEnum<{
        other: "other";
        wrong: "wrong";
        already_covered: "already_covered";
        one_off: "one_off";
    }>>;
    dismissNote: z.ZodOptional<z.ZodString>;
    terminalAt: z.ZodOptional<z.ZodString>;
    indexExpiresAt: z.ZodOptional<z.ZodNumber>;
    createdAt: z.ZodString;
    projectCreatedAt: z.ZodString;
}, z.core.$strip>;
export type LearningSuggestion = z.infer<typeof LearningSuggestionSchema>;
export declare const LEARNING_RULE_STATUSES: readonly ["pending", "awaiting_approval", "active", "not_applied", "removed"];
export declare const LearningRuleSchema: z.ZodObject<{
    id: z.ZodString;
    suggestionId: z.ZodString;
    stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
    text: z.ZodString;
    processAgentId: z.ZodString;
    requestId: z.ZodString;
    approvalId: z.ZodOptional<z.ZodString>;
    status: z.ZodEnum<{
        pending: "pending";
        active: "active";
        removed: "removed";
        awaiting_approval: "awaiting_approval";
        not_applied: "not_applied";
    }>;
    processVersion: z.ZodOptional<z.ZodNumber>;
    removedInVersion: z.ZodOptional<z.ZodNumber>;
    createdAt: z.ZodOptional<z.ZodString>;
    requestedBy: z.ZodOptional<z.ZodString>;
    edited: z.ZodOptional<z.ZodBoolean>;
    lessSafe: z.ZodOptional<z.ZodBoolean>;
    removalApprovalId: z.ZodOptional<z.ZodString>;
    projectCreatedAt: z.ZodString;
}, z.core.$strip>;
export type LearningRule = z.infer<typeof LearningRuleSchema>;
export declare const LearningDismissedSchema: z.ZodObject<{
    signature: z.ZodArray<z.ZodString>;
    suggestionId: z.ZodString;
    dismissedAt: z.ZodString;
    projectCreatedAt: z.ZodString;
    indexExpiresAt: z.ZodNumber;
}, z.core.$strip>;
export declare const LEARNING_WALK_KINDS: readonly ["close", "sweep"];
/** `close`, `sweep`, or `erase#<developerId>`. Holds no text. */
export declare const LearningWalkKindSchema: z.ZodUnion<readonly [z.ZodEnum<{
    close: "close";
    sweep: "sweep";
}>, z.ZodString]>;
export type LearningWalkKind = z.infer<typeof LearningWalkKindSchema>;
export declare const LearningWalkSchema: z.ZodObject<{
    status: z.ZodEnum<{
        running: "running";
        done: "done";
    }>;
    afterProject: z.ZodOptional<z.ZodString>;
    startedAt: z.ZodString;
    updatedAt: z.ZodString;
    projectsDone: z.ZodNumber;
}, z.core.$strip>;
export type LearningWalk = z.infer<typeof LearningWalkSchema>;
export declare const LEARNING_SUGGESTION_SWITCH: readonly ["on", "off"];
export declare const LearningSuggestionSwitchSchema: z.ZodEnum<{
    off: "off";
    on: "on";
}>;
export type LearningSuggestionSwitch = z.infer<typeof LearningSuggestionSwitchSchema>;
/** Where the effective value came from: the company's own record, or the install-wide default (deployment config) while the company never chose. */
export declare const LEARNING_SUGGESTION_SWITCH_SOURCES: readonly ["company", "install_default"];
/** The company's record (`ORG#<org>` / `LEARNING_SETTINGS`). Read as a plain object, so a newer writer's extra field is dropped, not refused. */
export declare const LearningCompanySettingsSchema: z.ZodObject<{
    revision: z.ZodNumber;
    suggestions: z.ZodEnum<{
        off: "off";
        on: "on";
    }>;
    changedBy: z.ZodOptional<z.ZodString>;
    changedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type LearningCompanySettings = z.infer<typeof LearningCompanySettingsSchema>;
/** `POST /review/<task>/task/api/comments/<id>/remember` and `/forget` (the task page). */
export declare const LearningTaskPageBodySchema: z.ZodObject<{}, z.core.$strict>;
/** `POST /v1/app/projects/{p}/learning/remember`. */
export declare const LearningRememberBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    taskId: z.ZodString;
    commentId: z.ZodString;
}, z.core.$strict>;
export declare const LearningForgetBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export declare const LearningAcceptBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
    text: z.ZodString;
}, z.core.$strict>;
export declare const LearningDismissBodySchema: z.ZodObject<{
    expectedRevision: z.ZodNumber;
    dismissKind: z.ZodEnum<{
        other: "other";
        wrong: "wrong";
        already_covered: "already_covered";
        one_off: "one_off";
    }>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const LearningReopenBodySchema: z.ZodObject<{}, z.core.$strict>;
export declare const LearningRuleRemoveBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export declare const LearningSettingsBodySchema: z.ZodObject<{
    expectedRevision: z.ZodNumber;
    prComments: z.ZodEnum<{
        off: "off";
        on: "on";
    }>;
}, z.core.$strict>;
/** `PUT /v1/app/org/learning-settings`: owner or admin of the company, a live browser session. `expectedRevision` is 0 while the company has no record. */
export declare const LearningCompanySettingsBodySchema: z.ZodObject<{
    expectedRevision: z.ZodNumber;
    suggestions: z.ZodEnum<{
        off: "off";
        on: "on";
    }>;
}, z.core.$strict>;
export declare const LearningProposalDecisionBodySchema: z.ZodObject<{
    decision: z.ZodEnum<{
        approve: "approve";
        decline: "decline";
    }>;
    soleOwnerAcknowledged: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
/**
 * The task page's comment listing (`GET /review/<task>/task/api/comments`), for a person with standing in the project only: whether a comment is already remembered, and its correction. Both
 * this and `canRemember` are absent for everyone else, and when the read fails or is slow. `correctionId` is present only when `remembered` is true.
 */
export declare const TaskCommentLearningSchema: z.ZodObject<{
    remembered: z.ZodBoolean;
    correctionId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type TaskCommentLearning = z.infer<typeof TaskCommentLearningSchema>;
export declare const LearningCorrectionViewSchema: z.ZodObject<{
    id: z.ZodString;
    standing: z.ZodEnum<{
        member: "member";
        outsider: "outsider";
    }>;
    stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
}, z.core.$strict>;
export declare const LearningRememberAnswerSchema: z.ZodObject<{
    correction: z.ZodObject<{
        id: z.ZodString;
        standing: z.ZodEnum<{
            member: "member";
            outsider: "outsider";
        }>;
        stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
    }, z.core.$strict>;
}, z.core.$strict>;
export declare const LearningForgetAnswerSchema: z.ZodObject<{
    forgotten: z.ZodLiteral<true>;
}, z.core.$strict>;
export declare const LearningSettingsViewSchema: z.ZodObject<{
    prComments: z.ZodEnum<{
        off: "off";
        on: "on";
    }>;
    locked: z.ZodBoolean;
    lockedBy: z.ZodOptional<z.ZodLiteral<"company">>;
    pendingProposal: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        expiresAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    revision: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const LearningSuggestionSourceViewSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        comment: "comment";
        send_back: "send_back";
        pr_comment: "pr_comment";
    }>;
    taskId: z.ZodOptional<z.ZodString>;
    label: z.ZodOptional<z.ZodString>;
    at: z.ZodOptional<z.ZodString>;
    standing: z.ZodEnum<{
        member: "member";
        outsider: "outsider";
    }>;
    href: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const LearningSuggestionViewSchema: z.ZodObject<{
    id: z.ZodString;
    stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
    status: z.ZodEnum<{
        expired: "expired";
        open: "open";
        accepted: "accepted";
        withdrawn: "withdrawn";
        dismissed: "dismissed";
        accepting: "accepting";
        awaiting_approval: "awaiting_approval";
    }>;
    proposedText: z.ZodOptional<z.ZodString>;
    allFromOnePerson: z.ZodBoolean;
    lessSafe: z.ZodBoolean;
    lessSafeWords: z.ZodArray<z.ZodString>;
    overlaps: z.ZodArray<z.ZodString>;
    sources: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            comment: "comment";
            send_back: "send_back";
            pr_comment: "pr_comment";
        }>;
        taskId: z.ZodOptional<z.ZodString>;
        label: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
        standing: z.ZodEnum<{
            member: "member";
            outsider: "outsider";
        }>;
        href: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    revision: z.ZodNumber;
    sourceCount: z.ZodOptional<z.ZodNumber>;
    canDecide: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const LearningRuleViewSchema: z.ZodObject<{
    id: z.ZodString;
    stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
    text: z.ZodString;
    status: z.ZodEnum<{
        pending: "pending";
        active: "active";
        removed: "removed";
        awaiting_approval: "awaiting_approval";
        not_applied: "not_applied";
    }>;
    processVersion: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const LearningDismissedViewSchema: z.ZodObject<{
    id: z.ZodString;
    stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
    dismissedAt: z.ZodString;
    dismissKind: z.ZodOptional<z.ZodEnum<{
        other: "other";
        wrong: "wrong";
        already_covered: "already_covered";
        one_off: "one_off";
    }>>;
}, z.core.$strict>;
/** What the screens show about the master switch: `collecting` carries the project's live corrections. An absent field (an older server) means `on`. */
export declare const LearningSuggestionsStateSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    state: z.ZodLiteral<"on">;
}, z.core.$strict>, z.ZodObject<{
    state: z.ZodLiteral<"collecting">;
    corrections: z.ZodNumber;
}, z.core.$strict>], "state">;
export type LearningSuggestionsState = z.infer<typeof LearningSuggestionsStateSchema>;
/** `GET` and `PUT /v1/app/org/learning-settings`. `revision` is 0 while `source` is `install_default`. */
export declare const LearningCompanySettingsAnswerSchema: z.ZodObject<{
    suggestions: z.ZodEnum<{
        off: "off";
        on: "on";
    }>;
    source: z.ZodEnum<{
        company: "company";
        install_default: "install_default";
    }>;
    revision: z.ZodNumber;
    canChange: z.ZodBoolean;
}, z.core.$strict>;
export type LearningCompanySettingsAnswer = z.infer<typeof LearningCompanySettingsAnswerSchema>;
/** `GET /v1/app/projects/{p}/learning`. */
export declare const LearningViewAnswerSchema: z.ZodObject<{
    settings: z.ZodObject<{
        prComments: z.ZodEnum<{
            off: "off";
            on: "on";
        }>;
        locked: z.ZodBoolean;
        lockedBy: z.ZodOptional<z.ZodLiteral<"company">>;
        pendingProposal: z.ZodOptional<z.ZodObject<{
            id: z.ZodString;
            expiresAt: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        revision: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    suggestions: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
        status: z.ZodEnum<{
            expired: "expired";
            open: "open";
            accepted: "accepted";
            withdrawn: "withdrawn";
            dismissed: "dismissed";
            accepting: "accepting";
            awaiting_approval: "awaiting_approval";
        }>;
        proposedText: z.ZodOptional<z.ZodString>;
        allFromOnePerson: z.ZodBoolean;
        lessSafe: z.ZodBoolean;
        lessSafeWords: z.ZodArray<z.ZodString>;
        overlaps: z.ZodArray<z.ZodString>;
        sources: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                comment: "comment";
                send_back: "send_back";
                pr_comment: "pr_comment";
            }>;
            taskId: z.ZodOptional<z.ZodString>;
            label: z.ZodOptional<z.ZodString>;
            at: z.ZodOptional<z.ZodString>;
            standing: z.ZodEnum<{
                member: "member";
                outsider: "outsider";
            }>;
            href: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        revision: z.ZodNumber;
        sourceCount: z.ZodOptional<z.ZodNumber>;
        canDecide: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    dismissed: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
        dismissedAt: z.ZodString;
        dismissKind: z.ZodOptional<z.ZodEnum<{
            other: "other";
            wrong: "wrong";
            already_covered: "already_covered";
            one_off: "one_off";
        }>>;
    }, z.core.$strict>>;
    rules: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
        text: z.ZodString;
        status: z.ZodEnum<{
            pending: "pending";
            active: "active";
            removed: "removed";
            awaiting_approval: "awaiting_approval";
            not_applied: "not_applied";
        }>;
        processVersion: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    skippedUnlinked: z.ZodNumber;
    canDecide: z.ZodBoolean;
    suggestionsState: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"on">;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"collecting">;
        corrections: z.ZodNumber;
    }, z.core.$strict>], "state">>;
    truncated: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        rules: "rules";
        dismissed: "dismissed";
        suggestions: "suggestions";
    }>>>;
}, z.core.$strict>;
export type LearningViewAnswer = z.infer<typeof LearningViewAnswerSchema>;
export declare const LearningAcceptAnswerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    outcome: z.ZodLiteral<"published">;
    version: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"awaiting_approval">;
    confirmUrl: z.ZodString;
    status: z.ZodOptional<z.ZodLiteral<"NEEDS_CONFIRMATION">>;
    changes: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>], "outcome">;
export declare const LearningDismissAnswerSchema: z.ZodObject<{
    suggestion: z.ZodObject<{
        id: z.ZodString;
        status: z.ZodLiteral<"dismissed">;
    }, z.core.$strict>;
}, z.core.$strict>;
export declare const LearningReopenAnswerSchema: z.ZodObject<{
    reopened: z.ZodLiteral<true>;
}, z.core.$strict>;
export declare const LearningRuleRemoveAnswerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    outcome: z.ZodLiteral<"published">;
    version: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"awaiting_approval">;
    confirmUrl: z.ZodString;
    status: z.ZodOptional<z.ZodLiteral<"NEEDS_CONFIRMATION">>;
    changes: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"needs_editor">;
    stage: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"*">]>;
}, z.core.$strict>], "outcome">;
export declare const LearningSettingsAnswerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    applied: z.ZodLiteral<true>;
    settings: z.ZodObject<{
        prComments: z.ZodEnum<{
            off: "off";
            on: "on";
        }>;
        locked: z.ZodBoolean;
        lockedBy: z.ZodOptional<z.ZodLiteral<"company">>;
        pendingProposal: z.ZodOptional<z.ZodObject<{
            id: z.ZodString;
            expiresAt: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        revision: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    applied: z.ZodLiteral<false>;
    proposalId: z.ZodString;
}, z.core.$strict>], "applied">;
export declare const LearningProposalDecisionAnswerSchema: z.ZodObject<{
    settings: z.ZodObject<{
        prComments: z.ZodEnum<{
            off: "off";
            on: "on";
        }>;
        locked: z.ZodBoolean;
        lockedBy: z.ZodOptional<z.ZodLiteral<"company">>;
        pendingProposal: z.ZodOptional<z.ZodObject<{
            id: z.ZodString;
            expiresAt: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        revision: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
}, z.core.$strict>;
export declare const LearningRememberAnswerReaderSchema: z.ZodType<{
    correction: {
        id: string;
        standing: "unknown" | "member" | "outsider";
        stage: string;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    correction: {
        id: string;
        standing: "unknown" | "member" | "outsider";
        stage: string;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LearningForgetAnswerReaderSchema: z.ZodType<{
    forgotten: true;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    forgotten: true;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LearningViewAnswerReaderSchema: z.ZodType<{
    settings: {
        prComments: "unknown" | "off" | "on";
        locked: boolean;
        lockedBy?: "unknown" | "company" | undefined;
        pendingProposal?: ({
            id: string;
            expiresAt?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        revision?: number | undefined;
    } & {
        [other: string]: unknown;
    };
    suggestions: ({
        id: string;
        stage: string;
        status: "unknown" | "expired" | "open" | "accepted" | "withdrawn" | "dismissed" | "accepting" | "awaiting_approval";
        allFromOnePerson: boolean;
        lessSafe: boolean;
        lessSafeWords: string[];
        overlaps: string[];
        sources: ({
            kind: "unknown" | "comment" | "send_back" | "pr_comment";
            standing: "unknown" | "member" | "outsider";
            taskId?: string | undefined;
            label?: string | undefined;
            at?: string | undefined;
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        revision: number;
        proposedText?: string | undefined;
        sourceCount?: number | undefined;
        canDecide?: boolean | undefined;
    } & {
        [other: string]: unknown;
    })[];
    dismissed: ({
        id: string;
        stage: string;
        dismissedAt: string;
        dismissKind?: "unknown" | "other" | "wrong" | "already_covered" | "one_off" | undefined;
    } & {
        [other: string]: unknown;
    })[];
    rules: ({
        id: string;
        stage: string;
        text: string;
        status: "unknown" | "pending" | "active" | "removed" | "awaiting_approval" | "not_applied";
        processVersion?: number | undefined;
    } & {
        [other: string]: unknown;
    })[];
    skippedUnlinked: number;
    canDecide: boolean;
    suggestionsState?: ({
        state: "unknown" | "on";
    } & {
        [other: string]: unknown;
    }) | ({
        state: "unknown" | "collecting";
        corrections: number;
    } & {
        [other: string]: unknown;
    }) | undefined;
    truncated?: ("unknown" | "rules" | "dismissed" | "suggestions")[] | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    settings: {
        prComments: "unknown" | "off" | "on";
        locked: boolean;
        lockedBy?: "unknown" | "company" | undefined;
        pendingProposal?: ({
            id: string;
            expiresAt?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        revision?: number | undefined;
    } & {
        [other: string]: unknown;
    };
    suggestions: ({
        id: string;
        stage: string;
        status: "unknown" | "expired" | "open" | "accepted" | "withdrawn" | "dismissed" | "accepting" | "awaiting_approval";
        allFromOnePerson: boolean;
        lessSafe: boolean;
        lessSafeWords: string[];
        overlaps: string[];
        sources: ({
            kind: "unknown" | "comment" | "send_back" | "pr_comment";
            standing: "unknown" | "member" | "outsider";
            taskId?: string | undefined;
            label?: string | undefined;
            at?: string | undefined;
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        revision: number;
        proposedText?: string | undefined;
        sourceCount?: number | undefined;
        canDecide?: boolean | undefined;
    } & {
        [other: string]: unknown;
    })[];
    dismissed: ({
        id: string;
        stage: string;
        dismissedAt: string;
        dismissKind?: "unknown" | "other" | "wrong" | "already_covered" | "one_off" | undefined;
    } & {
        [other: string]: unknown;
    })[];
    rules: ({
        id: string;
        stage: string;
        text: string;
        status: "unknown" | "pending" | "active" | "removed" | "awaiting_approval" | "not_applied";
        processVersion?: number | undefined;
    } & {
        [other: string]: unknown;
    })[];
    skippedUnlinked: number;
    canDecide: boolean;
    suggestionsState?: ({
        state: "unknown" | "on";
    } & {
        [other: string]: unknown;
    }) | ({
        state: "unknown" | "collecting";
        corrections: number;
    } & {
        [other: string]: unknown;
    }) | undefined;
    truncated?: ("unknown" | "rules" | "dismissed" | "suggestions")[] | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LearningAcceptAnswerReaderSchema: z.ZodType<({
    outcome: "unknown" | "published";
    version: number;
} & {
    [other: string]: unknown;
}) | ({
    outcome: "unknown" | "awaiting_approval";
    confirmUrl: string;
    status?: "unknown" | "NEEDS_CONFIRMATION" | undefined;
    changes?: string[] | undefined;
} & {
    [other: string]: unknown;
}), unknown, z.core.$ZodTypeInternals<({
    outcome: "unknown" | "published";
    version: number;
} & {
    [other: string]: unknown;
}) | ({
    outcome: "unknown" | "awaiting_approval";
    confirmUrl: string;
    status?: "unknown" | "NEEDS_CONFIRMATION" | undefined;
    changes?: string[] | undefined;
} & {
    [other: string]: unknown;
}), unknown>>;
export declare const LearningDismissAnswerReaderSchema: z.ZodType<{
    suggestion: {
        id: string;
        status: "unknown" | "dismissed";
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    suggestion: {
        id: string;
        status: "unknown" | "dismissed";
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LearningReopenAnswerReaderSchema: z.ZodType<{
    reopened: true;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    reopened: true;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LearningRuleRemoveAnswerReaderSchema: z.ZodType<({
    outcome: "unknown" | "published";
    version: number;
} & {
    [other: string]: unknown;
}) | ({
    outcome: "unknown" | "awaiting_approval";
    confirmUrl: string;
    status?: "unknown" | "NEEDS_CONFIRMATION" | undefined;
    changes?: string[] | undefined;
} & {
    [other: string]: unknown;
}) | ({
    outcome: "unknown" | "needs_editor";
    stage: string;
} & {
    [other: string]: unknown;
}), unknown, z.core.$ZodTypeInternals<({
    outcome: "unknown" | "published";
    version: number;
} & {
    [other: string]: unknown;
}) | ({
    outcome: "unknown" | "awaiting_approval";
    confirmUrl: string;
    status?: "unknown" | "NEEDS_CONFIRMATION" | undefined;
    changes?: string[] | undefined;
} & {
    [other: string]: unknown;
}) | ({
    outcome: "unknown" | "needs_editor";
    stage: string;
} & {
    [other: string]: unknown;
}), unknown>>;
export declare const LearningSettingsAnswerReaderSchema: z.ZodType<({
    applied: true;
    settings: {
        prComments: "unknown" | "off" | "on";
        locked: boolean;
        lockedBy?: "unknown" | "company" | undefined;
        pendingProposal?: ({
            id: string;
            expiresAt?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        revision?: number | undefined;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}) | ({
    applied: false;
    proposalId: string;
} & {
    [other: string]: unknown;
}), unknown, z.core.$ZodTypeInternals<({
    applied: true;
    settings: {
        prComments: "unknown" | "off" | "on";
        locked: boolean;
        lockedBy?: "unknown" | "company" | undefined;
        pendingProposal?: ({
            id: string;
            expiresAt?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        revision?: number | undefined;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}) | ({
    applied: false;
    proposalId: string;
} & {
    [other: string]: unknown;
}), unknown>>;
export declare const LearningCompanySettingsAnswerReaderSchema: z.ZodType<{
    suggestions: "unknown" | "off" | "on";
    source: "unknown" | "company" | "install_default";
    revision: number;
    canChange: boolean;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    suggestions: "unknown" | "off" | "on";
    source: "unknown" | "company" | "install_default";
    revision: number;
    canChange: boolean;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const LearningProposalDecisionAnswerReaderSchema: z.ZodType<{
    settings: {
        prComments: "unknown" | "off" | "on";
        locked: boolean;
        lockedBy?: "unknown" | "company" | undefined;
        pendingProposal?: ({
            id: string;
            expiresAt?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        revision?: number | undefined;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    settings: {
        prComments: "unknown" | "off" | "on";
        locked: boolean;
        lockedBy?: "unknown" | "company" | undefined;
        pendingProposal?: ({
            id: string;
            expiresAt?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        revision?: number | undefined;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown>>;
