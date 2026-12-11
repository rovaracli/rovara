import { z } from "zod";
/** The jobs a pick is recorded for. The understand and plan steps share one. */
export declare const PICK_JOBS: readonly ["plan", "build", "plan_check", "code_review", "security_review"];
export declare const PickJobSchema: z.ZodEnum<{
    plan: "plan";
    build: "build";
    plan_check: "plan_check";
    code_review: "code_review";
    security_review: "security_review";
}>;
export type PickJob = z.infer<typeof PickJobSchema>;
/** The version of the words and codes, written with every pick, so a stored pick says which build made it. */
export declare const PICK_RULE_VERSION = 1;
/** The ONE reason of a pick. */
export declare const PICK_RULE_CODES: readonly ["PINNED", "KEPT_FROM_BEFORE", "CHANGED_FOR_TASK", "SETUP", "STEP_UP_FAILED_CHECKS", "STEP_UP_FORMAT", "STEP_UP_HIGH_RISK", "REPLACED_RETIRED"];
export declare const PickRuleCodeSchema: z.ZodEnum<{
    PINNED: "PINNED";
    KEPT_FROM_BEFORE: "KEPT_FROM_BEFORE";
    CHANGED_FOR_TASK: "CHANGED_FOR_TASK";
    SETUP: "SETUP";
    STEP_UP_FAILED_CHECKS: "STEP_UP_FAILED_CHECKS";
    STEP_UP_FORMAT: "STEP_UP_FORMAT";
    STEP_UP_HIGH_RISK: "STEP_UP_HIGH_RISK";
    REPLACED_RETIRED: "REPLACED_RETIRED";
}>;
export type PickRuleCode = z.infer<typeof PickRuleCodeSchema>;
/** Who decided: a pin of the company, a person's change for this one task, the company's setup (a slot), or Rovara's step-up on evidence (to the company's own Strong model). */
export declare const PICK_DECIDERS: readonly ["pin", "task_override", "setup", "step_up"];
export declare const ModelPickSchema: z.ZodObject<{
    job: z.ZodEnum<{
        plan: "plan";
        build: "build";
        plan_check: "plan_check";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    source: z.ZodString;
    rule: z.ZodEnum<{
        PINNED: "PINNED";
        KEPT_FROM_BEFORE: "KEPT_FROM_BEFORE";
        CHANGED_FOR_TASK: "CHANGED_FOR_TASK";
        SETUP: "SETUP";
        STEP_UP_FAILED_CHECKS: "STEP_UP_FAILED_CHECKS";
        STEP_UP_FORMAT: "STEP_UP_FORMAT";
        STEP_UP_HIGH_RISK: "STEP_UP_HIGH_RISK";
        REPLACED_RETIRED: "REPLACED_RETIRED";
    }>;
    by: z.ZodEnum<{
        setup: "setup";
        pin: "pin";
        task_override: "task_override";
        step_up: "step_up";
    }>;
    who: z.ZodOptional<z.ZodObject<{
        by: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
    setup: z.ZodOptional<z.ZodObject<{
        pattern: z.ZodEnum<{
            balanced: "balanced";
            lowest_cost: "lowest_cost";
            highest_assurance: "highest_assurance";
            customize: "customize";
        }>;
        slot: z.ZodEnum<{
            strong: "strong";
            fast: "fast";
        }>;
        highRisk: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    ruleVersion: z.ZodNumber;
}, z.core.$strict>;
export type ModelPick = z.infer<typeof ModelPickSchema>;
/** The one set of words for a pick, the same on every surface. `who` is a person's own text: the caller makes the line inert for its surface. */
export declare function pickWords(pick: Pick<ModelPick, "rule" | "who" | "setup">): string;
export declare const pickJobWords: (job: PickJob) => string;
/** The model of a pick as every surface names it (the pull request line and the task view's step): the pretty name of its id. */
export declare const pickModelName: (pick: Pick<ModelPick, "model">) => string;
/** One line for a pick: "Code review: Claude Opus 5.5 (pinned by Priya on 2026-12-01)". */
export declare function pickLine(pick: ModelPick): string;
/**
 * The changes a person can make for ONE task. Today one: a model for one job. (A later release may add more; the `mode` field is there so that is additive.) A task's own change is read only by the model choice for that
 * task, as the person's setting (above a company pin, below a company lock).
 */
export declare const TASK_MODEL_CHANGE_MODES: readonly ["one_job"];
/** What a person sends: the job and the model. The server writes who and when. */
export declare const TaskModelChangeInputSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        one_job: "one_job";
    }>;
    job: z.ZodEnum<{
        plan: "plan";
        build: "build";
        plan_check: "plan_check";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TaskModelChangeInput = z.infer<typeof TaskModelChangeInputSchema>;
/** What a person changed for ONE task, as the task record keeps it. `by` and `at` are the live person and the time of the change. */
export declare const TaskModelChangeSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        one_job: "one_job";
    }>;
    job: z.ZodEnum<{
        plan: "plan";
        build: "build";
        plan_check: "plan_check";
        code_review: "code_review";
        security_review: "security_review";
    }>;
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    by: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>;
export type TaskModelChange = z.infer<typeof TaskModelChangeSchema>;
/** The newest pick of each job (the list is oldest first), in the order the task page shows jobs. A record this build cannot read is not a pick (it never fails a read). */
export declare function latestPicks(picks: ReadonlyArray<unknown>): ModelPick[];
/** The lines a task shows for its picks (the same words on the task page, the pull request, Slack and Linear); each line is for the caller to make inert for its surface. */
export declare const modelPickLines: (picks: readonly ModelPick[]) => string[];
