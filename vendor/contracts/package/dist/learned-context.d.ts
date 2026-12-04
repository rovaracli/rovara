import { z } from "zod";
export declare const LEARNED_CONTEXT_FEATURE: "task.learnedContext.v1";
export declare const LEARNED_CONTEXT_MAX_LESSONS = 12;
export declare const LEARNED_CONTEXT_MAX_BYTES: number;
export declare const LESSON_STAGES: readonly ["UNDERSTAND", "PLAN", "IMPLEMENT", "PLAN_CRITIQUE", "REVIEW"];
export declare const LessonStageSchema: z.ZodEnum<{
    IMPLEMENT: "IMPLEMENT";
    REVIEW: "REVIEW";
    UNDERSTAND: "UNDERSTAND";
    PLAN: "PLAN";
    PLAN_CRITIQUE: "PLAN_CRITIQUE";
}>;
export type LessonStage = z.infer<typeof LessonStageSchema>;
export declare const LESSON_TYPES: readonly ["fact", "convention", "pitfall", "procedure", "preference", "review_check"];
export declare const LessonTypeSchema: z.ZodEnum<{
    fact: "fact";
    convention: "convention";
    pitfall: "pitfall";
    procedure: "procedure";
    preference: "preference";
    review_check: "review_check";
}>;
export type LessonType = z.infer<typeof LessonTypeSchema>;
export declare const CodeCitationSchema: z.ZodObject<{
    kind: z.ZodLiteral<"code">;
    repo: z.ZodString;
    path: z.ZodString;
    startLine: z.ZodNumber;
    endLine: z.ZodNumber;
    anchor: z.ZodString;
    commit: z.ZodString;
}, z.core.$strict>;
export type CodeCitation = z.infer<typeof CodeCitationSchema>;
export declare const LearnedLessonSchema: z.ZodObject<{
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
    title: z.ZodString;
    description: z.ZodString;
    body: z.ZodString;
    scopeLabel: z.ZodString;
    citations: z.ZodArray<z.ZodObject<{
        kind: z.ZodLiteral<"code">;
        repo: z.ZodString;
        path: z.ZodString;
        startLine: z.ZodNumber;
        endLine: z.ZodNumber;
        anchor: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type LearnedLesson = z.infer<typeof LearnedLessonSchema>;
export declare const LearnedContextSchema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    setVersion: z.ZodNumber;
    stage: z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
    }>;
    lessons: z.ZodArray<z.ZodObject<{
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
        title: z.ZodString;
        description: z.ZodString;
        body: z.ZodString;
        scopeLabel: z.ZodString;
        citations: z.ZodArray<z.ZodObject<{
            kind: z.ZodLiteral<"code">;
            repo: z.ZodString;
            path: z.ZodString;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
            anchor: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    priorLoaded: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        title: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type LearnedContext = z.infer<typeof LearnedContextSchema>;
export declare const LESSON_CITATION_RESULTS: readonly ["valid", "moved", "stale_dropped", "unchecked_dropped", "none"];
export declare const LoadReportSchema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    stage: z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
    }>;
    lessons: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        version: z.ZodNumber;
        citation: z.ZodEnum<{
            none: "none";
            moved: "moved";
            valid: "valid";
            stale_dropped: "stale_dropped";
            unchecked_dropped: "unchecked_dropped";
        }>;
        corrected: z.ZodOptional<z.ZodArray<z.ZodObject<{
            index: z.ZodNumber;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type LoadReport = z.infer<typeof LoadReportSchema>;
/** The progress-event field the worker carries its load report in: `{ learnedLoadReport: <report> }`. */
export declare const LEARNED_LOAD_REPORT_FIELD = "learnedLoadReport";
/** The load report in a worker progress payload, or undefined for anything else (a malformed report is dropped whole, never partly used). */
export declare function learnedLoadReportOfProgress(payload: unknown): LoadReport | undefined;
/**
 * What is STORED and QUEUED for a stage's lessons (WL-6): ids and versions only, never lesson text. The outbox row, the queue message, its dead-letter copy and a FAILED row carry this; the
 * dispatcher builds the `learnedContext` from the lesson store at delivery, so a lesson erased, retired or edited after the stage was queued is never delivered, and no text sits in any
 * stored copy. `orgId` and `project` name the lesson store; `audience` is who the load was for (a private task's owner, by canonical developer id), so delivery asks the access records for the same
 * reader. Never sent to a worker (delivery removes it).
 */
export declare const LearnedRefsSchema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    orgId: z.ZodString;
    project: z.ZodString;
    setVersion: z.ZodNumber;
    stage: z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
    }>;
    audience: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"shared">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"private">;
        developerId: z.ZodString;
    }, z.core.$strict>], "kind">;
    taskId: z.ZodOptional<z.ZodString>;
    file: z.ZodOptional<z.ZodObject<{
        repository: z.ZodString;
    }, z.core.$strict>>;
    snapshotId: z.ZodOptional<z.ZodString>;
    lessons: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        version: z.ZodNumber;
    }, z.core.$strict>>;
    priorLoaded: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type LearnedRefs = z.infer<typeof LearnedRefsSchema>;
/** The ids and versions of a loaded context, with who it was loaded for. No text crosses into the result. */
export declare function learnedRefsOf(context: LearnedContext, scope: {
    orgId: string;
    project: string;
    audience: LearnedRefs["audience"];
    taskId?: string | undefined;
    snapshotId?: string | undefined;
    file?: {
        repository: string;
    } | undefined;
}): LearnedRefs;
