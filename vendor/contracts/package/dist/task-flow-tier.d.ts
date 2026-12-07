import { z } from "zod";
/**
 * The lighter flow's stored record (decisions 178/179), READERS ONLY in 0.5.18: nothing writes it yet. A workflow snapshot may hold one `flow`, and a review
 * finding may hold one `scale`; every field is optional and every row stored before them still reads. The shapes live here, in one place, so the writers
 * that follow (P1-P5) and Cloud's mirror share them. Unknown keys inside `flow` are refused: a later addition comes through the readers first.
 */
/** How far a change reaches. "small" skips planning; "risky" always gets the full care. */
export declare const FLOW_TIER_LEVELS: readonly ["small", "standard", "risky"];
export declare const FlowTierLevelSchema: z.ZodEnum<{
    small: "small";
    standard: "standard";
    risky: "risky";
}>;
export type FlowTierLevel = z.infer<typeof FlowTierLevelSchema>;
/** What kind of change a file or a diff is (the quick check that runs is chosen by kind). */
export declare const FLOW_TIER_KINDS: readonly ["docs", "code_config", "dependency", "install_link", "ci_file"];
export declare const FlowTierKindSchema: z.ZodEnum<{
    docs: "docs";
    code_config: "code_config";
    dependency: "dependency";
    install_link: "install_link";
    ci_file: "ci_file";
}>;
export type FlowTierKind = z.infer<typeof FlowTierKindSchema>;
/** The steps a small change may skip. */
export declare const FLOW_SKIPPABLE_STEPS: readonly ["plan_check", "design_review", "requirements_approval", "design_approval", "plan_approval"];
export declare const FlowSkippableStepSchema: z.ZodEnum<{
    plan_check: "plan_check";
    design_review: "design_review";
    requirements_approval: "requirements_approval";
    design_approval: "design_approval";
    plan_approval: "plan_approval";
}>;
export type FlowSkippableStep = z.infer<typeof FlowSkippableStepSchema>;
/** How serious a review finding is, in three words: it must be fixed, it should be fixed, or it is a remark. Kept beside `severity`, which stays as it is. */
export declare const FINDING_SCALES: readonly ["must_fix", "should_fix", "note"];
export declare const FindingScaleSchema: z.ZodEnum<{
    must_fix: "must_fix";
    should_fix: "should_fix";
    note: "note";
}>;
export type FindingScale = z.infer<typeof FindingScaleSchema>;
export declare const FLOW_TIER_KINDS_MAX = 5;
export declare const FLOW_TIER_REASONS_MAX = 50;
export declare const FLOW_REASON_CODE_MAX = 64;
export declare const FLOW_REASON_PATH_MAX = 500;
export declare const FLOW_TIER_HISTORY_MAX = 20;
export declare const FLOW_QUICK_CHECKS_MAX = 10;
export declare const FLOW_QUICK_CHECK_DETAIL_MAX = 500;
export declare const FLOW_CATCH_COUNTERS_MAX = 20;
export declare const FLOW_CATCH_STEP_MAX = 40;
/** The whole `flow` record, as JSON, stays under this many bytes so the snapshot item stays small. */
export declare const FLOW_MAX_BYTES = 8192;
export declare const FlowTierSchema: z.ZodObject<{
    level: z.ZodEnum<{
        small: "small";
        standard: "standard";
        risky: "risky";
    }>;
    kinds: z.ZodArray<z.ZodEnum<{
        docs: "docs";
        code_config: "code_config";
        dependency: "dependency";
        install_link: "install_link";
        ci_file: "ci_file";
    }>>;
    source: z.ZodEnum<{
        estimate: "estimate";
        diff: "diff";
        merge: "merge";
    }>;
    reasons: z.ZodArray<z.ZodObject<{
        code: z.ZodString;
        path: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    headSha: z.ZodOptional<z.ZodString>;
    mergeBase: z.ZodOptional<z.ZodString>;
    at: z.ZodString;
}, z.core.$strict>;
export type FlowTier = z.infer<typeof FlowTierSchema>;
export declare const FlowQuickCheckSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        docs: "docs";
        code_config: "code_config";
        dependency: "dependency";
        install_link: "install_link";
        ci_file: "ci_file";
    }>;
    outcome: z.ZodEnum<{
        failed: "failed";
        passed: "passed";
        not_run: "not_run";
    }>;
    detail: z.ZodOptional<z.ZodString>;
    at: z.ZodString;
}, z.core.$strict>;
export type FlowQuickCheck = z.infer<typeof FlowQuickCheckSchema>;
export declare const FlowCatchCounterSchema: z.ZodObject<{
    step: z.ZodString;
    findings: z.ZodNumber;
    mustFix: z.ZodNumber;
    changedCode: z.ZodNumber;
    rounds: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type FlowCatchCounter = z.infer<typeof FlowCatchCounterSchema>;
/** The bytes of JSON a `flow` record takes against `FLOW_MAX_BYTES`. One definition, so a writer can measure a record before adding it. */
export declare function flowRecordBytes(flow: unknown): number;
/** The most unplanned files a flow remembers by name. */
export declare const OUTSIDE_PLAN_FILES_MAX = 10;
/** The note the reviewers and the proof carry when the change touched files the plan did not name: "Changed 1 file the plan did not name: test/orders.test.mjs". Empty when it touched none. */
export declare function outsidePlanNote(flow: {
    outsidePlanFiles?: readonly string[] | undefined;
} | undefined): string;
export declare const WorkflowFlowSchema: z.ZodObject<{
    rulesVersion: z.ZodNumber;
    tier: z.ZodOptional<z.ZodObject<{
        level: z.ZodEnum<{
            small: "small";
            standard: "standard";
            risky: "risky";
        }>;
        kinds: z.ZodArray<z.ZodEnum<{
            docs: "docs";
            code_config: "code_config";
            dependency: "dependency";
            install_link: "install_link";
            ci_file: "ci_file";
        }>>;
        source: z.ZodEnum<{
            estimate: "estimate";
            diff: "diff";
            merge: "merge";
        }>;
        reasons: z.ZodArray<z.ZodObject<{
            code: z.ZodString;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        headSha: z.ZodOptional<z.ZodString>;
        mergeBase: z.ZodOptional<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strict>>;
    tierHistory: z.ZodOptional<z.ZodArray<z.ZodObject<{
        level: z.ZodEnum<{
            small: "small";
            standard: "standard";
            risky: "risky";
        }>;
        kinds: z.ZodArray<z.ZodEnum<{
            docs: "docs";
            code_config: "code_config";
            dependency: "dependency";
            install_link: "install_link";
            ci_file: "ci_file";
        }>>;
        source: z.ZodEnum<{
            estimate: "estimate";
            diff: "diff";
            merge: "merge";
        }>;
        reasons: z.ZodArray<z.ZodObject<{
            code: z.ZodString;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        headSha: z.ZodOptional<z.ZodString>;
        mergeBase: z.ZodOptional<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strict>>>;
    skippedSteps: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        plan_check: "plan_check";
        design_review: "design_review";
        requirements_approval: "requirements_approval";
        design_approval: "design_approval";
        plan_approval: "plan_approval";
    }>>>;
    quickChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            docs: "docs";
            code_config: "code_config";
            dependency: "dependency";
            install_link: "install_link";
            ci_file: "ci_file";
        }>;
        outcome: z.ZodEnum<{
            failed: "failed";
            passed: "passed";
            not_run: "not_run";
        }>;
        detail: z.ZodOptional<z.ZodString>;
        at: z.ZodString;
    }, z.core.$strict>>>;
    grewAfterBuild: z.ZodOptional<z.ZodObject<{
        from: z.ZodEnum<{
            small: "small";
            standard: "standard";
            risky: "risky";
        }>;
        to: z.ZodEnum<{
            small: "small";
            standard: "standard";
            risky: "risky";
        }>;
        at: z.ZodString;
    }, z.core.$strict>>;
    reviewDoubt: z.ZodOptional<z.ZodObject<{
        open: z.ZodNumber;
    }, z.core.$strict>>;
    moments: z.ZodOptional<z.ZodObject<{
        used: z.ZodNumber;
        budget: z.ZodNumber;
    }, z.core.$strict>>;
    catchCounters: z.ZodOptional<z.ZodArray<z.ZodObject<{
        step: z.ZodString;
        findings: z.ZodNumber;
        mustFix: z.ZodNumber;
        changedCode: z.ZodNumber;
        rounds: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>>;
    outsidePlanFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
    securityReview: z.ZodOptional<z.ZodObject<{
        level: z.ZodEnum<{
            light: "light";
            normal: "normal";
            full: "full";
        }>;
        code: z.ZodString;
        reason: z.ZodString;
        candidateDigest: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WorkflowFlow = z.infer<typeof WorkflowFlowSchema>;
