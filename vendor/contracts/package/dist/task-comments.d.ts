import { z } from "zod";
export declare const COMMENT_TEXT_MAX_CHARS = 2000;
export declare const AGENTX_ANSWER_MAX_CHARS = 3000;
export declare const PLANNER_ANSWER_REASON_MAX_CHARS = 200;
/** Comments, replies and AgentX replies together, per task. */
export declare const TASK_COMMENT_ITEMS_MAX = 300;
export declare const COMMENT_THREAD_REPLIES_MAX = 20;
/** The most comments one decision can include: keeps the planner's answers and the transaction small. */
export declare const DECISION_COMMENTS_MAX = 25;
/** Per person and task, in each window: new comments, suggestion changes, and edits or deletes of their own comments. */
export declare const COMMENT_RATE: {
    readonly comments: 30;
    readonly suggestions: 60;
    readonly changes: 60;
    readonly windowMs: 600000;
};
export declare const AGENTX_ASK_RATE: {
    readonly perPersonPerHour: 6;
    readonly perTaskPerHour: 20;
    readonly perThread: 5;
    readonly perPersonAllTasksPerHour: 30;
};
export declare const NUDGE_WINDOW_MS = 600000;
/** A question waiting longer than this shows as not answered. */
export declare const ANSWER_STALE_MS = 600000;
export declare const PAGE_POLL_MS = 20000;
export declare const PAGE_API_BODY_MAX_BYTES = 16384;
export declare const PAGE_NOTE_MAX_CHARS = 500;
export type CommentDocument = "requirements" | "design" | "plan";
export type CommentTarget = {
    kind: "claim";
    id: string;
} | {
    kind: "decision";
    id: string;
} | {
    kind: "check";
    id: string;
} | {
    kind: "document";
};
export declare const CommentDocumentSchema: z.ZodEnum<{
    plan: "plan";
    design: "design";
    requirements: "requirements";
}>;
export declare const CommentTargetSchema: z.ZodType<CommentTarget>;
export declare const TaskCommentSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    taskId: z.ZodString;
    commentId: z.ZodString;
    parentId: z.ZodOptional<z.ZodString>;
    document: z.ZodEnum<{
        plan: "plan";
        design: "design";
        requirements: "requirements";
    }>;
    version: z.ZodNumber;
    target: z.ZodType<CommentTarget, unknown, z.core.$ZodTypeInternals<CommentTarget, unknown>>;
    author: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        developerId: z.ZodString;
        slackUserId: z.ZodOptional<z.ZodString>;
        name: z.ZodString;
        owner: z.ZodBoolean;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agentx">;
        source: z.ZodEnum<{
            answer: "answer";
            planner: "planner";
        }>;
        outcome: z.ZodOptional<z.ZodEnum<{
            done: "done";
            not_changed: "not_changed";
        }>>;
        forVersion: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>], "kind">;
    text: z.ZodString;
    createdAt: z.ZodString;
    editedAt: z.ZodOptional<z.ZodString>;
    deletedAt: z.ZodOptional<z.ZodString>;
    rev: z.ZodNumber;
    lockedBy: z.ZodOptional<z.ZodObject<{
        requestId: z.ZodString;
        decision: z.ZodEnum<{
            REQUEST_CHANGES: "REQUEST_CHANGES";
            APPROVE: "APPROVE";
        }>;
        at: z.ZodString;
    }, z.core.$strict>>;
    ask: z.ZodOptional<z.ZodObject<{
        state: z.ZodEnum<{
            unavailable: "unavailable";
            skipped: "skipped";
            failed: "failed";
            answered: "answered";
            answering: "answering";
        }>;
        at: z.ZodString;
    }, z.core.$strict>>;
    replyCount: z.ZodOptional<z.ZodNumber>;
    kind: z.ZodOptional<z.ZodEnum<{
        review: "review";
        note: "note";
    }>>;
    resolution: z.ZodOptional<z.ZodObject<{
        by: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TaskComment = z.infer<typeof TaskCommentSchema>;
/**
 * The kind a comment is read as. A stored kind stands. A comment stored before kinds were (no `kind`) is a review only when its author may review now (`mayReview`: the task's owner or a People member who
 * may comment, not erased); anyone else's (a stored-share reader, a Slack channel-share member, a removed or erased person) is a note. A kind the schema does not know never parses, so it is never read.
 */
export declare function commentKindOf(comment: TaskComment, mayReview: (developerId: string) => boolean): "review" | "note";
/** Whether a comment is one Rovara is sent on Request changes: a person's, live, a review (`commentKindOf`), and not resolved. */
export declare function commentIsOpenForRovara(comment: TaskComment, mayReview: (developerId: string) => boolean): boolean;
/** How Rovara handled one comment in the version it wrote next: changed, not changed (with its reason), or it did not say. */
export declare const COMMENT_HANDLED_OUTCOMES: readonly ["changed", "not_changed", "not_answered"];
export type CommentHandledOutcome = (typeof COMMENT_HANDLED_OUTCOMES)[number];
/** What a version records of the comments it was written from: kept beside the version (`PLANREPLIES#<artifactId>`), never inside the document, so the digest an approval binds does not move. */
export declare const PlannerAnswersRecordSchema: z.ZodObject<{
    taskId: z.ZodString;
    artifactId: z.ZodString;
    document: z.ZodEnum<{
        plan: "plan";
        design: "design";
        requirements: "requirements";
    }>;
    version: z.ZodNumber;
    answered: z.ZodArray<z.ZodObject<{
        commentId: z.ZodString;
        outcome: z.ZodEnum<{
            changed: "changed";
            not_changed: "not_changed";
            not_answered: "not_answered";
        }>;
        reason: z.ZodString;
    }, z.core.$strict>>;
    at: z.ZodString;
}, z.core.$strict>;
export type PlannerAnswersRecord = z.infer<typeof PlannerAnswersRecordSchema>;
/** One person's suggested option on one decision of one document version. */
export declare const TaskSuggestionSchema: z.ZodObject<{
    document: z.ZodEnum<{
        plan: "plan";
        design: "design";
        requirements: "requirements";
    }>;
    decisionId: z.ZodString;
    developerId: z.ZodString;
    optionId: z.ZodString;
    name: z.ZodString;
    artifactSha256: z.ZodString;
    version: z.ZodNumber;
    at: z.ZodString;
    rev: z.ZodNumber;
}, z.core.$strict>;
export type TaskSuggestion = z.infer<typeof TaskSuggestionSchema>;
/**
 * The full record of one decision made with answers or comments, kept beside the task: every answer with whether the
 * owner opened it, and the included comments in order (the planner and coder see them as refs c1, c2 and so on).
 */
export declare const WorkflowDecisionDetailSchema: z.ZodObject<{
    taskId: z.ZodString;
    requestId: z.ZodString;
    decision: z.ZodEnum<{
        REQUEST_CHANGES: "REQUEST_CHANGES";
        APPROVE: "APPROVE";
    }>;
    artifactSha256: z.ZodString;
    answers: z.ZodArray<z.ZodObject<{
        decisionId: z.ZodString;
        optionId: z.ZodString;
        opened: z.ZodBoolean;
    }, z.core.$strict>>;
    includedCommentIds: z.ZodArray<z.ZodString>;
    note: z.ZodOptional<z.ZodString>;
    at: z.ZodString;
}, z.core.$strict>;
export type WorkflowDecisionDetail = z.infer<typeof WorkflowDecisionDetailSchema>;
/** A person's comment: derived from who wrote it and the page's request ID, so a resent request is the same comment. */
export declare function pageCommentId(developerId: string, requestId: string): string;
/** AgentX's answer to a question asked on the page: one per asked comment. */
export declare function agentxAnswerCommentId(askedCommentId: string): string;
/** The planner's answer to an included comment, for the version it wrote. */
export declare function plannerReplyCommentId(commentId: string, artifactId: string): string;
/** Where a comment sits, in words: "claim 2.1", "decision d1", "check unit-tests" or "the whole document". */
export declare function commentTargetText(target: CommentTarget): string;
/**
 * A comment as it is stored: trimmed, with control and direction-changing characters removed (a tab becomes a space,
 * line breaks stay), at most two blank lines in a row, and secrets redacted. The length limit applies to what the
 * person wrote.
 */
export declare function cleanCommentText(raw: string): {
    ok: true;
    text: string;
} | {
    ok: false;
    reason: "empty" | "too_long";
};
/** The info string of the fenced block in which the planner answers each included comment. */
export declare const COMMENT_ANSWERS_INFO_STRING = "agentx-comment-answers";
export interface CommentAnswer {
    ref: string;
    outcome: "done" | "not_changed";
    reason: string;
}
/**
 * The planner's answers to the included comments, from the last `agentx-comment-answers` block of its answer. Never
 * throws: a missing, unclosed or unreadable block is no answers; an entry for an unknown ref, a repeated ref, an
 * unknown outcome, an empty reason or a reason that says "comment cN" of another comment is left out; each reason is redacted, put on one line and cut to 200 characters.
 */
export declare function parseCommentAnswers(answer: string, refs: ReadonlySet<string>): CommentAnswer[];
/** Whether two ID lists hold the same IDs, whatever their order. */
export declare function sameIdSet(a: readonly string[], b: readonly string[]): boolean;
/**
 * AgentX-written page text with the plan's own labels made plain, wherever the text names them: "decision d1" (or
 * "decisions d1 and d2") reads as the decision's question, taken from the document the text is about, and "comment c1"
 * as "that comment". A label for a decision that document does not have is dropped ("the decision"). A bare "d3" or
 * "c1" with no such word before it is real text (a file, a flag) and is left alone.
 */
export declare function plainPageRefs(text: string, input: {
    decisions: ReadonlyMap<string, string>;
}): string;
