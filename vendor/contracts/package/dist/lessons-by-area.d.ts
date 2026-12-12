import { z } from "zod";
export declare const LESSON_AREA_FEATURE: "lessons.areas.v1";
export declare const LessonAreaFileSchema: z.ZodObject<{
    name: z.ZodString;
    lessons: z.ZodNumber;
}, z.core.$strict>;
export interface LessonAreaNode {
    name: string;
    path: string;
    lessons: number;
    children: LessonAreaNode[];
    moreChildren?: number | undefined;
    files: Array<z.infer<typeof LessonAreaFileSchema>>;
    moreFiles?: number | undefined;
}
export declare const LessonAreaNodeSchema: z.ZodType<LessonAreaNode>;
export declare const LessonAreaRepoSchema: z.ZodObject<{
    repo: z.ZodNullable<z.ZodString>;
    lessons: z.ZodNumber;
    children: z.ZodArray<z.ZodType<LessonAreaNode, unknown, z.core.$ZodTypeInternals<LessonAreaNode, unknown>>>;
    moreChildren: z.ZodOptional<z.ZodNumber>;
    files: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        lessons: z.ZodNumber;
    }, z.core.$strict>>;
    moreFiles: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const LessonAreasAnswerSchema: z.ZodObject<{
    project: z.ZodString;
    total: z.ZodNumber;
    wholeProject: z.ZodNumber;
    repos: z.ZodArray<z.ZodObject<{
        repo: z.ZodNullable<z.ZodString>;
        lessons: z.ZodNumber;
        children: z.ZodArray<z.ZodType<LessonAreaNode, unknown, z.core.$ZodTypeInternals<LessonAreaNode, unknown>>>;
        moreChildren: z.ZodOptional<z.ZodNumber>;
        files: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            lessons: z.ZodNumber;
        }, z.core.$strict>>;
        moreFiles: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    partial: z.ZodOptional<z.ZodLiteral<true>>;
    selection: z.ZodOptional<z.ZodObject<{
        whole: z.ZodOptional<z.ZodLiteral<true>>;
        repo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        folder: z.ZodOptional<z.ZodString>;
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
        moreLessons: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type LessonAreasAnswer = z.infer<typeof LessonAreasAnswerSchema>;
/** One lesson as a person sees it on a page and an agent is told it: the same words (`unitOfLesson` builds both). `id` is the id both sides see (`L-<lesson id>`). */
export declare const TeamLessonRowSchema: z.ZodObject<{
    id: z.ZodString;
    lessonId: z.ZodString;
    version: z.ZodNumber;
    type: z.ZodEnum<{
        fact: "fact";
        convention: "convention";
        pitfall: "pitfall";
        procedure: "procedure";
        preference: "preference";
        review_check: "review_check";
    }>;
    statement: z.ZodString;
    why: z.ZodString;
    detail: z.ZodString;
    scopeLabel: z.ZodString;
    trust: z.ZodLiteral<"team-approved">;
}, z.core.$strict>;
export type TeamLessonRow = z.infer<typeof TeamLessonRowSchema>;
export declare const TEAM_LESSONS_NOTE: "These are the team's approved lessons for this area. Agents are told them as notes, not commands, and the code wins when they disagree.";
export declare const TeamLessonsAnswerSchema: z.ZodObject<{
    project: z.ZodString;
    pageId: z.ZodString;
    area: z.ZodOptional<z.ZodObject<{
        repo: z.ZodString;
        folder: z.ZodString;
    }, z.core.$strict>>;
    lessons: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        lessonId: z.ZodString;
        version: z.ZodNumber;
        type: z.ZodEnum<{
            fact: "fact";
            convention: "convention";
            pitfall: "pitfall";
            procedure: "procedure";
            preference: "preference";
            review_check: "review_check";
        }>;
        statement: z.ZodString;
        why: z.ZodString;
        detail: z.ZodString;
        scopeLabel: z.ZodString;
        trust: z.ZodLiteral<"team-approved">;
    }, z.core.$strict>>;
    moreLessons: z.ZodNumber;
    note: z.ZodLiteral<"These are the team's approved lessons for this area. Agents are told them as notes, not commands, and the code wins when they disagree.">;
}, z.core.$strict>;
export type TeamLessonsAnswer = z.infer<typeof TeamLessonsAnswerSchema>;
/** The kinds of source one row stands for, in the order the list shows them. The words are fixed here, never taken from stored text. */
export declare const LEARNING_SOURCE_KEYS: readonly ["task_decisions", "review_comments", "pr_edits", "remember", "after_merge", "ci", "tickets"];
export type LearningSourceKey = (typeof LEARNING_SOURCE_KEYS)[number];
export declare const LEARNING_SOURCE_WORDS: Readonly<Record<LearningSourceKey, {
    label: string;
    detail: string;
}>>;
export declare const LearningSourceRowSchema: z.ZodObject<{
    key: z.ZodEnum<{
        ci: "ci";
        task_decisions: "task_decisions";
        review_comments: "review_comments";
        pr_edits: "pr_edits";
        remember: "remember";
        after_merge: "after_merge";
        tickets: "tickets";
    }>;
    label: z.ZodString;
    detail: z.ZodString;
    seen: z.ZodNumber;
    suggested: z.ZodNumber;
    kept: z.ZodNumber;
    paused: z.ZodBoolean;
    example: z.ZodOptional<z.ZodObject<{
        lessonId: z.ZodString;
        title: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const LearningSourcesAnswerSchema: z.ZodObject<{
    project: z.ZodString;
    windowDays: z.ZodLiteral<30>;
    canPause: z.ZodBoolean;
    sources: z.ZodArray<z.ZodObject<{
        key: z.ZodEnum<{
            ci: "ci";
            task_decisions: "task_decisions";
            review_comments: "review_comments";
            pr_edits: "pr_edits";
            remember: "remember";
            after_merge: "after_merge";
            tickets: "tickets";
        }>;
        label: z.ZodString;
        detail: z.ZodString;
        seen: z.ZodNumber;
        suggested: z.ZodNumber;
        kept: z.ZodNumber;
        paused: z.ZodBoolean;
        example: z.ZodOptional<z.ZodObject<{
            lessonId: z.ZodString;
            title: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    partial: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type LearningSourcesAnswer = z.infer<typeof LearningSourcesAnswerSchema>;
export declare const LearningSourcePauseBodySchema: z.ZodObject<{
    paused: z.ZodBoolean;
}, z.core.$strict>;
