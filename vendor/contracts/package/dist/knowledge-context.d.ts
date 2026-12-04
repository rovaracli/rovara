import { z } from "zod";
import { type LessonStage } from "./learned-context.js";
export declare const KNOWLEDGE_CONTEXT_FEATURE: "task.knowledgeContext.v1";
/** The whole briefing block (lessons, facts, skill names and the "more" line) stays within this many bytes. Facts, then skills, then lessons' tail are cut first; the "more" line goes last. */
export declare const KNOWLEDGE_BRIEFING_MAX_BYTES = 3584;
export declare const KNOWLEDGE_FACTS_MAX = 5;
export declare const KNOWLEDGE_SKILLS_MAX = 8;
export declare const KNOWLEDGE_MORE_AREAS_MAX = 6;
/** The pull set one step is sent: approved, visible, scoped units of its own project only. */
export declare const KNOWLEDGE_PULL_MAX_UNITS = 150;
export declare const KNOWLEDGE_PULL_MAX_BYTES: number;
/** What one `knowledge_for` answer and one step may hold. */
export declare const KNOWLEDGE_FOR_MAX_UNITS = 10;
export declare const KNOWLEDGE_FOR_MAX_BYTES = 2048;
export declare const KNOWLEDGE_FOR_MAX_CALLS = 12;
export declare const KNOWLEDGE_FOR_TOTAL_BYTES: number;
export declare const KNOWLEDGE_REPORT_MAX_UNITS = 60;
/** The stages that may look up by tool (Understand, Plan, Build and Fix). Plan check and Review judge a fixed set. */
export declare const KNOWLEDGE_PULL_STAGES: readonly ["UNDERSTAND", "PLAN", "IMPLEMENT"];
export declare const knowledgePullStageAllows: (stage: string | undefined) => boolean;
/** What each stage may carry (design 3.2). The broker builds to this table and the worker cuts the payload to it again. */
export declare const KNOWLEDGE_STAGE_PARTS: Readonly<Record<LessonStage, {
    facts: boolean;
    skills: boolean;
    more: boolean;
    pull: boolean;
}>>;
export declare const KNOWLEDGE_KINDS: readonly ["rule", "lesson", "fact", "skill"];
export type KnowledgeKind = (typeof KNOWLEDGE_KINDS)[number];
/** The id a person and an agent both see: the kind letter, a dash and the stored id. */
export declare const knowledgeUnitId: (kind: KnowledgeKind, id: string) => string;
export declare const KNOWLEDGE_TRUST: readonly ["team_rule", "team_approved", "measured"];
export type KnowledgeTrust = (typeof KNOWLEDGE_TRUST)[number];
/** The words the agent sees for each trust level. */
export declare const KNOWLEDGE_TRUST_WORD: Readonly<Record<KnowledgeTrust, string>>;
export declare const KnowledgeUnitSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        rule: "rule";
        skill: "skill";
        fact: "fact";
        lesson: "lesson";
    }>;
    id: z.ZodString;
    version: z.ZodOptional<z.ZodNumber>;
    subtype: z.ZodOptional<z.ZodEnum<{
        fact: "fact";
        convention: "convention";
        pitfall: "pitfall";
        procedure: "procedure";
        preference: "preference";
        review_check: "review_check";
    }>>;
    statement: z.ZodString;
    why: z.ZodString;
    detail: z.ZodOptional<z.ZodString>;
    scopeLabel: z.ZodString;
    repos: z.ZodArray<z.ZodString>;
    paths: z.ZodArray<z.ZodString>;
    trust: z.ZodEnum<{
        measured: "measured";
        team_rule: "team_rule";
        team_approved: "team_approved";
    }>;
    proven: z.ZodOptional<z.ZodLiteral<true>>;
    evidence: z.ZodOptional<z.ZodObject<{
        count: z.ZodNumber;
        windowDays: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type KnowledgeUnit = z.infer<typeof KnowledgeUnitSchema>;
export declare const KnowledgeFactSchema: z.ZodObject<{
    id: z.ZodString;
    statement: z.ZodString;
    evidence: z.ZodOptional<z.ZodObject<{
        count: z.ZodNumber;
        windowDays: z.ZodNumber;
    }, z.core.$strict>>;
    paths: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type KnowledgeFact = z.infer<typeof KnowledgeFactSchema>;
export declare const KnowledgeSkillNameSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    description: z.ZodString;
}, z.core.$strict>;
export type KnowledgeSkillName = z.infer<typeof KnowledgeSkillNameSchema>;
export declare const KnowledgeMoreAreaSchema: z.ZodObject<{
    label: z.ZodString;
    units: z.ZodNumber;
}, z.core.$strict>;
export declare const KnowledgeContextSchema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    stage: z.ZodEnum<{
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
        IMPLEMENT: "IMPLEMENT";
    }>;
    facts: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        statement: z.ZodString;
        evidence: z.ZodOptional<z.ZodObject<{
            count: z.ZodNumber;
            windowDays: z.ZodNumber;
        }, z.core.$strict>>;
        paths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>>;
    skills: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        description: z.ZodString;
    }, z.core.$strict>>>;
    more: z.ZodOptional<z.ZodObject<{
        areas: z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            units: z.ZodNumber;
        }, z.core.$strict>>;
        leftOut: z.ZodNumber;
    }, z.core.$strict>>;
    pushedScopes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        repos: z.ZodArray<z.ZodString>;
        paths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>>;
    pull: z.ZodOptional<z.ZodObject<{
        units: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                rule: "rule";
                skill: "skill";
                fact: "fact";
                lesson: "lesson";
            }>;
            id: z.ZodString;
            version: z.ZodOptional<z.ZodNumber>;
            subtype: z.ZodOptional<z.ZodEnum<{
                fact: "fact";
                convention: "convention";
                pitfall: "pitfall";
                procedure: "procedure";
                preference: "preference";
                review_check: "review_check";
            }>>;
            statement: z.ZodString;
            why: z.ZodString;
            detail: z.ZodOptional<z.ZodString>;
            scopeLabel: z.ZodString;
            repos: z.ZodArray<z.ZodString>;
            paths: z.ZodArray<z.ZodString>;
            trust: z.ZodEnum<{
                measured: "measured";
                team_rule: "team_rule";
                team_approved: "team_approved";
            }>;
            proven: z.ZodOptional<z.ZodLiteral<true>>;
            evidence: z.ZodOptional<z.ZodObject<{
                count: z.ZodNumber;
                windowDays: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        leftOut: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type KnowledgeContext = z.infer<typeof KnowledgeContextSchema>;
/**
 * What is STORED at delivery for validating the worker's report: unit ids only (never text), for ONE operation of ONE task. The report may only speak about these ids.
 * The broker writes it where it can write; the dispatcher that cannot leaves it out, and the report is then checked against the project's own lessons instead.
 */
export declare const KnowledgeDeliveryRecordSchema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    stage: z.ZodEnum<{
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
        IMPLEMENT: "IMPLEMENT";
    }>;
    taskId: z.ZodString;
    project: z.ZodString;
    pushed: z.ZodArray<z.ZodString>;
    pulled: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type KnowledgeDeliveryRecord = z.infer<typeof KnowledgeDeliveryRecordSchema>;
export declare const KNOWLEDGE_USE_REPORT_FIELD = "knowledgeUseReport";
export declare const KNOWLEDGE_GIVEN_HOW: readonly ["push", "pull", "auto", "skill_read"];
export declare const KnowledgeUseReportSchema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    stage: z.ZodEnum<{
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
        IMPLEMENT: "IMPLEMENT";
    }>;
    units: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodEnum<{
            rule: "rule";
            skill: "skill";
            fact: "fact";
            lesson: "lesson";
        }>;
        version: z.ZodOptional<z.ZodNumber>;
        given: z.ZodEnum<{
            pull: "pull";
            push: "push";
            auto: "auto";
            skill_read: "skill_read";
        }>;
        areaTouched: z.ZodBoolean;
        used: z.ZodOptional<z.ZodBoolean>;
        wrong: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    reported: z.ZodBoolean;
}, z.core.$strict>;
export type KnowledgeUseReport = z.infer<typeof KnowledgeUseReportSchema>;
/** The use report in a worker progress payload, or undefined for anything else (a malformed report is dropped whole, never partly used). */
export declare function knowledgeUseReportOfProgress(payload: unknown): KnowledgeUseReport | undefined;
/**
 * The report cut down to what the delivery record allows: an id the step was not given is removed (the report speaks only about what was delivered for this operation), the stage must be the one delivered, and
 * one unit appears once. Undefined when the stage does not match. Pure.
 */
export declare function validateKnowledgeUseReport(report: KnowledgeUseReport, delivered: Pick<KnowledgeDeliveryRecord, "stage" | "pushed" | "pulled">): KnowledgeUseReport | undefined;
/**
 * The 1/k credit SEAM (design 5.4), pure and not yet connected to any counter. Of a clean merge's Build and Fix reports: a lesson or skill is eligible when it was given and the agent said it used it, or when no report
 * was made at all and its area was touched. Each eligible one is owed 1/k. A unit given but unused in an untouched area gets nothing. `wrong` changes no share (it is never an "against": a person decides).
 * Rules and facts are not scored this way. The agent's claim only decides how one credit is SHARED: it can never add credit.
 */
export declare function knowledgeCreditShares(reports: readonly KnowledgeUseReport[]): Map<string, number>;
