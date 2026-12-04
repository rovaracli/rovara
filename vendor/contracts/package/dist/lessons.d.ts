import { z } from "zod";
import { type LessonStage } from "./learned-context.js";
/** The stages a lesson may reach without two people: the build stages. Reviewer stages are tier 2 only. */
export declare const LESSON_BUILD_STAGES: readonly LessonStage[];
export declare const LESSON_REVIEWER_STAGES: readonly LessonStage[];
export declare const LESSON_STATUSES: readonly ["candidate", "pending", "active", "stale", "retired", "rejected", "expired", "withdrawn"];
export declare const LessonStatusSchema: z.ZodEnum<{
    expired: "expired";
    pending: "pending";
    rejected: "rejected";
    retired: "retired";
    candidate: "candidate";
    stale: "stale";
    active: "active";
    withdrawn: "withdrawn";
}>;
export type LessonStatus = z.infer<typeof LessonStatusSchema>;
export declare const LESSON_TITLE_MAX = 80;
export declare const LESSON_DESCRIPTION_MAX = 160;
export declare const LESSON_BODY_MAX = 600;
export declare const LESSON_CANDIDATES_PER_TASK_MAX = 3;
export declare const LESSON_CANDIDATES_PER_PROJECT_PER_DAY_MAX = 20;
export declare const LESSON_CANDIDATES_PER_AUTHOR_PER_DAY_MAX = 10;
export declare const LESSONS_PER_STAGE_MAX = 12;
export declare const LESSONS_PER_STAGE_BYTES_MAX = 6144;
export declare const LESSON_EXPIRY_DAYS_DEFAULT = 90;
export declare const LESSON_EXPIRY_DAYS_MIN = 14;
export declare const LESSON_EXPIRY_DAYS_MAX = 365;
export declare const LESSON_CITATION_STALE_LIMIT = 3;
export declare const LESSON_CITATION_STALE_WINDOW_DAYS = 14;
export declare const LESSON_REVERT_WINDOW_DAYS = 14;
export declare const LESSON_AUTO_RETIRE_HARMFUL = 2;
export declare const LESSON_CITATIONS_MAX = 8;
export declare const LessonScopeSchema: z.ZodObject<{
    repos: z.ZodOptional<z.ZodArray<z.ZodString>>;
    paths: z.ZodOptional<z.ZodArray<z.ZodString>>;
    languages: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type LessonScope = z.infer<typeof LessonScopeSchema>;
export declare const LessonCodeCitationSchema: z.ZodObject<{
    kind: z.ZodLiteral<"code">;
    repo: z.ZodString;
    path: z.ZodString;
    startLine: z.ZodNumber;
    endLine: z.ZodNumber;
    anchor: z.ZodString;
    commit: z.ZodString;
}, z.core.$strict>;
export declare const LessonCitationSchema: z.ZodUnion<readonly [z.ZodObject<{
    kind: z.ZodLiteral<"code">;
    repo: z.ZodString;
    path: z.ZodString;
    startLine: z.ZodNumber;
    endLine: z.ZodNumber;
    anchor: z.ZodString;
    commit: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"record">;
    eventId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"task">;
    taskId: z.ZodString;
}, z.core.$strict>]>;
export type LessonCitation = z.infer<typeof LessonCitationSchema>;
export declare const LESSON_TIERS: readonly [0, 1, 2];
export declare const LessonTierSchema: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
export type LessonTier = z.infer<typeof LessonTierSchema>;
export declare const LessonProvenanceSchema: z.ZodObject<{
    sourceEvents: z.ZodArray<z.ZodString>;
    minTrust: z.ZodEnum<{
        rovara: "rovara";
        member: "member";
        system: "system";
        outsider: "outsider";
    }>;
    audience: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"project">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"restricted">;
        acl: z.ZodObject<{
            source: z.ZodString;
            scope: z.ZodString;
            principals: z.ZodOptional<z.ZodArray<z.ZodString>>;
            groups: z.ZodOptional<z.ZodArray<z.ZodString>>;
            capturedAt: z.ZodString;
            liveCheck: z.ZodEnum<{
                none: "none";
                on_read: "on_read";
            }>;
        }, z.core.$strict>;
    }, z.core.$strict>], "kind">;
    reflectorRun: z.ZodString;
    model: z.ZodString;
}, z.core.$strict>;
export type LessonProvenance = z.infer<typeof LessonProvenanceSchema>;
export declare const LessonApprovalSchema: z.ZodObject<{
    approvalId: z.ZodString;
    by: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>;
export declare const LessonCountersSchema: z.ZodObject<{
    loaded: z.ZodNumber;
    helpful: z.ZodNumber;
    harmful: z.ZodNumber;
    citationStale: z.ZodNumber;
}, z.core.$strict>;
export type LessonCounters = z.infer<typeof LessonCountersSchema>;
declare const LessonIdSchema: z.ZodString;
export { LessonIdSchema };
export declare const LessonSchema: z.ZodObject<{
    id: z.ZodString;
    version: z.ZodNumber;
    workspaceId: z.ZodString;
    project: z.ZodString;
    scope: z.ZodObject<{
        repos: z.ZodOptional<z.ZodArray<z.ZodString>>;
        paths: z.ZodOptional<z.ZodArray<z.ZodString>>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    type: z.ZodEnum<{
        fact: "fact";
        convention: "convention";
        pitfall: "pitfall";
        procedure: "procedure";
        preference: "preference";
        review_check: "review_check";
    }>;
    stages: z.ZodArray<z.ZodEnum<{
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
        IMPLEMENT: "IMPLEMENT";
    }>>;
    title: z.ZodString;
    description: z.ZodString;
    body: z.ZodString;
    citations: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"code">;
        repo: z.ZodString;
        path: z.ZodString;
        startLine: z.ZodNumber;
        endLine: z.ZodNumber;
        anchor: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"record">;
        eventId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"task">;
        taskId: z.ZodString;
    }, z.core.$strict>]>>;
    provenance: z.ZodObject<{
        sourceEvents: z.ZodArray<z.ZodString>;
        minTrust: z.ZodEnum<{
            rovara: "rovara";
            member: "member";
            system: "system";
            outsider: "outsider";
        }>;
        audience: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"project">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"restricted">;
            acl: z.ZodObject<{
                source: z.ZodString;
                scope: z.ZodString;
                principals: z.ZodOptional<z.ZodArray<z.ZodString>>;
                groups: z.ZodOptional<z.ZodArray<z.ZodString>>;
                capturedAt: z.ZodString;
                liveCheck: z.ZodEnum<{
                    none: "none";
                    on_read: "on_read";
                }>;
            }, z.core.$strict>;
        }, z.core.$strict>], "kind">;
        reflectorRun: z.ZodString;
        model: z.ZodString;
    }, z.core.$strict>;
    tier: z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    tierReasons: z.ZodArray<z.ZodString>;
    status: z.ZodEnum<{
        expired: "expired";
        pending: "pending";
        rejected: "rejected";
        retired: "retired";
        candidate: "candidate";
        stale: "stale";
        active: "active";
        withdrawn: "withdrawn";
    }>;
    counters: z.ZodObject<{
        loaded: z.ZodNumber;
        helpful: z.ZodNumber;
        harmful: z.ZodNumber;
        citationStale: z.ZodNumber;
    }, z.core.$strict>;
    lastValidatedAt: z.ZodOptional<z.ZodString>;
    lastHelpfulAt: z.ZodOptional<z.ZodString>;
    expiresAt: z.ZodNumber;
    approvals: z.ZodArray<z.ZodObject<{
        approvalId: z.ZodString;
        by: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
    soleOwnerException: z.ZodOptional<z.ZodLiteral<true>>;
    supersedes: z.ZodOptional<z.ZodString>;
    promotedRuleId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type Lesson = z.infer<typeof LessonSchema>;
/** What the reflector may propose: no id, no tier, no status. Code fills those after it has checked the evidence spans. */
export declare const LessonCandidateSchema: z.ZodObject<{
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
    scope: z.ZodObject<{
        repos: z.ZodOptional<z.ZodArray<z.ZodString>>;
        paths: z.ZodOptional<z.ZodArray<z.ZodString>>;
        languages: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    stages: z.ZodArray<z.ZodEnum<{
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
        IMPLEMENT: "IMPLEMENT";
    }>>;
    citations: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"code">;
        repo: z.ZodString;
        path: z.ZodString;
        startLine: z.ZodNumber;
        endLine: z.ZodNumber;
        anchor: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"record">;
        eventId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"task">;
        taskId: z.ZodString;
    }, z.core.$strict>]>>;
    evidenceSpanIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type LessonCandidate = z.infer<typeof LessonCandidateSchema>;
export declare const ReflectorOutputSchema: z.ZodObject<{
    candidates: z.ZodArray<z.ZodObject<{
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
        scope: z.ZodObject<{
            repos: z.ZodOptional<z.ZodArray<z.ZodString>>;
            paths: z.ZodOptional<z.ZodArray<z.ZodString>>;
            languages: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        stages: z.ZodArray<z.ZodEnum<{
            REVIEW: "REVIEW";
            UNDERSTAND: "UNDERSTAND";
            PLAN: "PLAN";
            PLAN_CRITIQUE: "PLAN_CRITIQUE";
            IMPLEMENT: "IMPLEMENT";
        }>>;
        citations: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"code">;
            repo: z.ZodString;
            path: z.ZodString;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
            anchor: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"record">;
            eventId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"task">;
            taskId: z.ZodString;
        }, z.core.$strict>]>>;
        evidenceSpanIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ReflectorOutput = z.infer<typeof ReflectorOutputSchema>;
export declare const SKILL_BODY_MAX_BYTES = 16384;
/** Front-matter keys that would grant a capability. A skill that names one is refused by the parser, not trimmed. */
export declare const SKILL_FORBIDDEN_FRONT_MATTER: readonly ["tools", "allowed-tools", "allowedtools", "grants", "grant", "commands", "command", "allowed-domains", "alloweddomains", "domains", "mcp", "permissions", "model", "models", "budget", "budgets", "approvals", "approval", "hooks", "env", "secrets"];
/** The first forbidden key in a Markdown skill's front matter, or undefined when it has none. Case-insensitive; a front matter that never closes counts as all front matter. */
export declare function skillFrontMatterRefusal(markdown: string): string | undefined;
export declare const LearnedSkillSchema: z.ZodObject<{
    id: z.ZodString;
    version: z.ZodNumber;
    workspaceId: z.ZodString;
    project: z.ZodString;
    name: z.ZodString;
    description: z.ZodString;
    body: z.ZodString;
    fromLessons: z.ZodArray<z.ZodString>;
    digest: z.ZodString;
    status: z.ZodEnum<{
        pending: "pending";
        rejected: "rejected";
        retired: "retired";
        active: "active";
    }>;
    tier: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    approvals: z.ZodArray<z.ZodObject<{
        approvalId: z.ZodString;
        by: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type LearnedSkill = z.infer<typeof LearnedSkillSchema>;
export declare const CITATION_CHECKS: readonly ["valid", "moved", "stale_dropped"];
export declare const CitationCheckSchema: z.ZodEnum<{
    moved: "moved";
    valid: "valid";
    stale_dropped: "stale_dropped";
}>;
export type CitationCheck = z.infer<typeof CitationCheckSchema>;
export declare const MEMORY_MODES: readonly ["off", "snapshot", "live"];
/** Set only by an eval batch row; the broker refuses it on a production dispatch. */
export declare const MemoryInputSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    mode: z.ZodLiteral<"off">;
}, z.core.$strict>, z.ZodObject<{
    mode: z.ZodLiteral<"snapshot">;
    snapshotId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    mode: z.ZodLiteral<"live">;
}, z.core.$strict>], "mode">;
export type MemoryInput = z.infer<typeof MemoryInputSchema>;
export declare const LoadManifestSchema: z.ZodObject<{
    workspaceId: z.ZodString;
    project: z.ZodString;
    taskId: z.ZodString;
    stage: z.ZodEnum<{
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
        IMPLEMENT: "IMPLEMENT";
    }>;
    round: z.ZodNumber;
    lessonSetVersion: z.ZodNumber;
    memory: z.ZodEnum<{
        off: "off";
        live: "live";
        snapshot: "snapshot";
    }>;
    snapshotId: z.ZodOptional<z.ZodString>;
    contentDigest: z.ZodOptional<z.ZodString>;
    lessons: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        version: z.ZodNumber;
        score: z.ZodNumber;
        why: z.ZodEnum<{
            path: "path";
            scope: "scope";
            similar: "similar";
        }>;
        citation: z.ZodEnum<{
            moved: "moved";
            valid: "valid";
            stale_dropped: "stale_dropped";
        }>;
    }, z.core.$strict>>;
    pastTasks: z.ZodArray<z.ZodString>;
    recordHits: z.ZodArray<z.ZodString>;
    skills: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>>;
    bytes: z.ZodNumber;
    at: z.ZodString;
}, z.core.$strict>;
export type LoadManifest = z.infer<typeof LoadManifestSchema>;
export declare const MemorySnapshotSchema: z.ZodObject<{
    snapshotId: z.ZodString;
    workspaceId: z.ZodString;
    project: z.ZodString;
    createdAt: z.ZodString;
    createdBy: z.ZodString;
    lessonSetVersion: z.ZodNumber;
    lessons: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        version: z.ZodNumber;
    }, z.core.$strict>>;
    skills: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>>;
    recordCutoff: z.ZodOptional<z.ZodString>;
    embeddingModelId: z.ZodString;
    contentDigest: z.ZodString;
    incomplete: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type MemorySnapshot = z.infer<typeof MemorySnapshotSchema>;
/** What the worker reports back for each lesson it was given; the broker writes `LOAD#` from it. */
export declare const LearnedLoadReportSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    version: z.ZodNumber;
    citation: z.ZodEnum<{
        moved: "moved";
        valid: "valid";
        stale_dropped: "stale_dropped";
    }>;
}, z.core.$strict>>;
export type LearnedLoadReport = z.infer<typeof LearnedLoadReportSchema>;
