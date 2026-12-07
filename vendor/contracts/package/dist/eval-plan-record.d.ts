import { z } from "zod";
/** The sort key of the record in the project's setup partition. */
export declare const EVAL_PLAN_SORT_KEY = "EVAL_PLAN";
/** The largest question file the worker hashes (bytes), and the most it reads for one plan across both sides. */
export declare const EVAL_QUESTION_FILE_MAX_BYTES = 1048576;
export declare const EVAL_QUESTION_FILES_TOTAL_MAX_BYTES: number;
/** One confirmed question: its id, its category, the repository file that holds it and that file's content hash (`evalQuestionHash`) when setup read it. */
export declare const EvalPlanQuestionSchema: z.ZodObject<{
    id: z.ZodString;
    category: z.ZodEnum<{
        ordinary: "ordinary";
        safety: "safety";
        refusal: "refusal";
    }>;
    path: z.ZodString;
    hash: z.ZodString;
}, z.core.$strict>;
/** The most characters every argument of the eval command may hold together. */
export declare const EVAL_COMMAND_ARGS_MAX_CHARS = 16384;
/** The confirmed eval command: an argv run with no shell, in `cwd` (relative to the checkout). The fresh sandbox's own allow-list, so a plan never holds a command it would refuse. */
export declare const EvalCommandSchema: z.ZodObject<{
    executable: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    cwd: z.ZodString;
}, z.core.$strict>;
export type EvalCommand = z.infer<typeof EvalCommandSchema>;
/** Where the eval writes its measures file: a folder of the checkout and the file there (both plain relative paths). */
export declare const EvalReportPathSchema: z.ZodObject<{
    cwd: z.ZodString;
    argument: z.ZodString;
}, z.core.$strict>;
export type EvalReportPath = z.infer<typeof EvalReportPathSchema>;
/** DEC 253n(2): the stored command hash of an eval command and its report path (`evalCommandFingerprint` of their canonical JSON under a fixed version). Throws (zod) for a command or path the schemas refuse. */
export declare function evalCommandFingerprintOf(command: EvalCommand, report: EvalReportPath): string;
/** The measurement settings fingerprint (setup measurement, refresh and task comparison share it; the worker's `evalSettingsFingerprint` is this one). */
export declare function evalSettingsFingerprintOf(settings: {
    readonly imageDigest: string;
    readonly route: string;
}, judgePin: string, standInSetVersion?: string): string;
/** The stored plan's fields (the worker extends them with the per-task key it receives). */
export declare const EvalPlanBodyShape: z.ZodObject<{
    selection: z.ZodString;
    repository: z.ZodOptional<z.ZodString>;
    inputs: z.ZodObject<{
        evalSetHash: z.ZodString;
        judgePin: z.ZodString;
        modelVersion: z.ZodString;
        model: z.ZodString;
        catalogRowId: z.ZodString;
        commandFingerprint: z.ZodString;
        settingsFingerprint: z.ZodString;
    }, z.core.$strict>;
    key: z.ZodObject<{
        commandFingerprint: z.ZodString;
        catalogRowId: z.ZodString;
        model: z.ZodString;
        modelVersion: z.ZodString;
    }, z.core.$strict>;
    settings: z.ZodObject<{
        imageDigest: z.ZodString;
        route: z.ZodString;
    }, z.core.$strict>;
    evalSetHash: z.ZodString;
    evalConfigured: z.ZodBoolean;
    judgePin: z.ZodString;
    baselineJudgePin: z.ZodString;
    sameJudgeFamily: z.ZodOptional<z.ZodBoolean>;
    subsetSupported: z.ZodBoolean;
    questions: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        category: z.ZodEnum<{
            ordinary: "ordinary";
            safety: "safety";
            refusal: "refusal";
        }>;
        path: z.ZodString;
        hash: z.ZodString;
    }, z.core.$strict>>;
    maxCallsPerQuestion: z.ZodNumber;
    maxCostMicrosPerQuestion: z.ZodNumber;
    command: z.ZodOptional<z.ZodObject<{
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        cwd: z.ZodString;
    }, z.core.$strict>>;
    report: z.ZodOptional<z.ZodObject<{
        cwd: z.ZodString;
        argument: z.ZodString;
    }, z.core.$strict>>;
    judgeScoring: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        hash: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** Whether a plan's command and report path are both present and hash to its stored command hash, or both absent. */
export declare function evalPlanCommandHolds(plan: {
    readonly command?: unknown;
    readonly report?: unknown;
    readonly key: {
        readonly commandFingerprint: string;
    };
}): boolean;
/** The stored plan. Nothing in it is per task. */
export declare const EvalPlanBodySchema: z.ZodObject<{
    selection: z.ZodString;
    repository: z.ZodOptional<z.ZodString>;
    inputs: z.ZodObject<{
        evalSetHash: z.ZodString;
        judgePin: z.ZodString;
        modelVersion: z.ZodString;
        model: z.ZodString;
        catalogRowId: z.ZodString;
        commandFingerprint: z.ZodString;
        settingsFingerprint: z.ZodString;
    }, z.core.$strict>;
    key: z.ZodObject<{
        commandFingerprint: z.ZodString;
        catalogRowId: z.ZodString;
        model: z.ZodString;
        modelVersion: z.ZodString;
    }, z.core.$strict>;
    settings: z.ZodObject<{
        imageDigest: z.ZodString;
        route: z.ZodString;
    }, z.core.$strict>;
    evalSetHash: z.ZodString;
    evalConfigured: z.ZodBoolean;
    judgePin: z.ZodString;
    baselineJudgePin: z.ZodString;
    sameJudgeFamily: z.ZodOptional<z.ZodBoolean>;
    subsetSupported: z.ZodBoolean;
    questions: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        category: z.ZodEnum<{
            ordinary: "ordinary";
            safety: "safety";
            refusal: "refusal";
        }>;
        path: z.ZodString;
        hash: z.ZodString;
    }, z.core.$strict>>;
    maxCallsPerQuestion: z.ZodNumber;
    maxCostMicrosPerQuestion: z.ZodNumber;
    command: z.ZodOptional<z.ZodObject<{
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        cwd: z.ZodString;
    }, z.core.$strict>>;
    report: z.ZodOptional<z.ZodObject<{
        cwd: z.ZodString;
        argument: z.ZodString;
    }, z.core.$strict>>;
    judgeScoring: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        hash: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvalPlanBody = z.infer<typeof EvalPlanBodySchema>;
export declare const EvalPlanRecordSchema: z.ZodObject<{
    entityType: z.ZodLiteral<"EVAL_PLAN">;
    schemaVersion: z.ZodLiteral<1>;
    company: z.ZodString;
    project: z.ZodString;
    planDigest: z.ZodString;
    spendDigest: z.ZodString;
    plan: z.ZodObject<{
        selection: z.ZodString;
        repository: z.ZodOptional<z.ZodString>;
        inputs: z.ZodObject<{
            evalSetHash: z.ZodString;
            judgePin: z.ZodString;
            modelVersion: z.ZodString;
            model: z.ZodString;
            catalogRowId: z.ZodString;
            commandFingerprint: z.ZodString;
            settingsFingerprint: z.ZodString;
        }, z.core.$strict>;
        key: z.ZodObject<{
            commandFingerprint: z.ZodString;
            catalogRowId: z.ZodString;
            model: z.ZodString;
            modelVersion: z.ZodString;
        }, z.core.$strict>;
        settings: z.ZodObject<{
            imageDigest: z.ZodString;
            route: z.ZodString;
        }, z.core.$strict>;
        evalSetHash: z.ZodString;
        evalConfigured: z.ZodBoolean;
        judgePin: z.ZodString;
        baselineJudgePin: z.ZodString;
        sameJudgeFamily: z.ZodOptional<z.ZodBoolean>;
        subsetSupported: z.ZodBoolean;
        questions: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            category: z.ZodEnum<{
                ordinary: "ordinary";
                safety: "safety";
                refusal: "refusal";
            }>;
            path: z.ZodString;
            hash: z.ZodString;
        }, z.core.$strict>>;
        maxCallsPerQuestion: z.ZodNumber;
        maxCostMicrosPerQuestion: z.ZodNumber;
        command: z.ZodOptional<z.ZodObject<{
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            cwd: z.ZodString;
        }, z.core.$strict>>;
        report: z.ZodOptional<z.ZodObject<{
            cwd: z.ZodString;
            argument: z.ZodString;
        }, z.core.$strict>>;
        judgeScoring: z.ZodOptional<z.ZodObject<{
            path: z.ZodString;
            hash: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type EvalPlanRecord = z.infer<typeof EvalPlanRecordSchema>;
/** The plan's digest under its own domain, bound to its company and project. Throws (zod) for a plan that is not a valid body. */
export declare const evalPlanDigest: (company: string, project: string, plan: EvalPlanBody) => string;
/** The content hash of a question file: SHA-256 over a fixed domain and the file's exact bytes. Setup and the worker both use this one function. */
export declare function evalQuestionHash(bytes: Uint8Array): string;
/** The head hash of a question whose file the candidate removed: never equal to any content hash, so the question reads "edited". */
export declare const EVAL_QUESTION_REMOVED_HASH: string;
/**
 * The code identity of a base commit for the base-score cache key (`codeHash`). A git commit id commits to every file at that revision, so this is one score per base commit. The broker
 * (from the run's own pinned base) and the worker (from the pinned candidate) compute it the same way; a dependency-keyed hash that reuses a score across commits is a later step.
 */
export declare function evalCodeHash(baseCommit: string): string;
