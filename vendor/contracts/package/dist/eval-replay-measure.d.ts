import { z } from "zod";
/** Each task is run this many times in each arm (DECISIONS 49). */
export declare const REPLAY_REPEATS = 3;
/** The size of the replay set (DECISIONS 49): 40 to 60 past tasks. */
export declare const REPLAY_TASKS_MIN = 40;
export declare const REPLAY_TASKS_MAX = 60;
/** Two arms loaded "nearly the same" lessons when fewer than this share of their (task, lesson) loads differ. */
export declare const LOADED_DIFFERENCE_NEARLY_SAME = 0.1;
export declare const REPLAY_GRADED_BY: readonly ["hidden_tests", "rubric"];
export type ReplayGradedBy = (typeof REPLAY_GRADED_BY)[number];
export interface ReplayGrader {
    model: string;
    version: string;
}
export declare const ReplayGraderSchema: z.ZodObject<{
    model: z.ZodString;
    version: z.ZodString;
}, z.core.$strict>;
/** One run of one task in one arm. Old two-arm rows (task, arm, resolved, repeat) read with the rest absent. */
export declare const ReplayRunRowSchema: z.ZodObject<{
    task: z.ZodString;
    repeat: z.ZodDefault<z.ZodNumber>;
    arm: z.ZodString;
    resolved: z.ZodDefault<z.ZodNullable<z.ZodBoolean>>;
    grader: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        model: z.ZodString;
        version: z.ZodString;
    }, z.core.$strict>>>;
    gradedBy: z.ZodDefault<z.ZodNullable<z.ZodEnum<{
        hidden_tests: "hidden_tests";
        rubric: "rubric";
    }>>>;
    loaded: z.ZodDefault<z.ZodArray<z.ZodString>>;
    mistakes: z.ZodDefault<z.ZodArray<z.ZodString>>;
    costUsd: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
}, z.core.$strict>;
export type ReplayRunRow = z.infer<typeof ReplayRunRowSchema>;
/** Reads result rows, old or new. Anything malformed is refused (nothing is skipped); the arm is made canonical. */
export declare function readReplayRunRows(raw: unknown): ReplayRunRow[];
/** Runs were graded by different graders, or one task was graded by tests in one arm and by a rubric in another. */
export declare class GraderMismatchError extends Error {
    constructor(message: string);
}
/**
 * The one grader every graded run used: null when every graded run is an old row that recorded none. Refuses runs graded by different graders (or some by a recorded grader and some by none), and a task graded by
 * hidden tests in one arm and by a rubric in another.
 */
export declare function assertOneGrader(rows: readonly ReplayRunRow[]): ReplayGrader | null;
export interface LoadedDifference {
    a: string;
    b: string;
    /** Both arms have COMPLETED (graded) runs on at least one common (task, repeat). */
    comparable: boolean;
    /** Runs completed in both arms (a task's repeat), and the tasks they cover. */
    completedPairs: number;
    tasksCompared: number;
    /** (task, lesson) loads made by both arms, by only `a`, by only `b`, over the completed pairs only. */
    identical: number;
    onlyA: number;
    onlyB: number;
    /** The share of (task, lesson) loads that only one arm made; null when no lesson was loaded by either. */
    differ: number | null;
    /** Of the completed pairs, in how many each arm loaded at least one lesson. */
    loadedRunsA: number;
    loadedRunsB: number;
    /** The arms loaded nothing at all. */
    nothingLoaded: boolean;
    /** (task, repeat) pairs the plan had in either arm, and the share of them that completed in both. A replay where fewer than `MIN_COMPLETED_PAIR_SHARE` of them did says too little to compare (a stall in one arm is not a loss for the other). */
    plannedPairs: number;
    /** Runs each arm left ungraded (a stalled plan, a failure, a grading that failed): their own outcome, never a pass or a miss. */
    ungradedA: number;
    ungradedB: number;
    /** Fewer than `MIN_COMPLETED_PAIR_SHARE` of the planned pairs completed in both arms. */
    thinPairs?: true;
    /** An arm that has runs in the results but none completed: it did not run, and nothing can be said of it. */
    armDidNotRun?: string;
    /** An arm that loaded no lesson on more than half of its completed runs: its pipeline gave the replay nothing to measure. */
    armLoadedNothing?: string;
    /** Fewer than LOADED_DIFFERENCE_NEARLY_SAME of the loads differ, or an arm did not run or loaded nothing, or nothing was loaded: the replay says nothing about the two pipelines, and the report stops. */
    nearlySame: boolean;
}
/**
 * Per completed (task, repeat) pair, the lessons each arm loaded; over a task, the union of its repeats. Lessons are compared by their content key, so a reworded lesson is a different one. Only runs that COMPLETED
 * in both arms count: an arm whose runs all failed is reported as not having run, never as having loaded "different" (nothing) lessons.
 */
/** The least share of the planned (task, repeat) pairs that must have completed in BOTH arms for the comparison to be reported. */
export declare const MIN_COMPLETED_PAIR_SHARE = 0.5;
export declare function loadedLessonDifference(rows: readonly ReplayRunRow[], a: string, b: string): LoadedDifference;
/** What learning cost an arm, over the whole replay: building its lesson snapshots (reflector, curator, judge, or the consolidation pass). `off` costs 0. */
export interface ArmLearningCost {
    arm: string; /** null: this arm's learning cost was not measured (a pipeline read as of a date, not run). */
    usd: number | null;
    calls: number | null;
    /** Lessons the pipeline proposed over the whole replay (active, pending or candidate at the end of each day, summed over days' last set), how many of them would have needed a person under the project's real rules (so were NOT delivered), how many the 80-lesson cap cut, and how many model calls failed and were left out. Absent: not recorded (an older result). */
    proposed?: number;
    needsPerson?: number;
    truncated?: number;
    droppedCalls?: number;
    /** Of the proposed lessons, how many had a code citation that could not be verified (they wait for a person under the live rule). */
    unverified?: number;
    /** Every way the arm's lessons were built differently from live (no embedder, citations unchecked, the lessons switch assumed on, ...). */
    overrides?: string[];
}
export interface ArmLessonSet {
    arm: string;
    size: number;
    duplicates: number;
    contradictions: number;
}
export interface ArmUsefulMarks {
    arm: string;
    size: number;
    marked: number;
    useful: number;
}
/** The repeat-mistake metric's own check of the grader's flags (`sameMistakeTwice` over the arm's frozen lessons). */
export interface ArmSameMistakeCheck {
    arm: string;
    confirmed: number;
    unjudged: number;
    split: {
        lessonLoaded: number;
        lessonNotLoaded: number;
        noLesson: number;
    };
}
/** Decision 47: what the replay was run under. */
export interface LearningCallsNote {
    lessonsSwitch: "off" | "on";
    replayLearningCalls: number;
    snapshotBuilds: "explicit";
}
export interface MeasureInput {
    rows: readonly ReplayRunRow[];
    /** The two pipelines whose loaded lessons are compared first (B and C). */
    compare: {
        b: string;
        c: string;
    };
    /** Simulated project-days the replay covered, for the cost per project-day. */
    projectDays: number;
    learning: readonly ArmLearningCost[];
    lessonSets: readonly ArmLessonSet[];
    marks?: readonly ArmUsefulMarks[];
    sameMistakeChecks?: readonly ArmSameMistakeCheck[];
    learningCalls?: LearningCallsNote;
    /** Print everything even though the pipelines loaded nearly the same lessons; the STOP line stays first. */
    continueAnyway?: boolean;
}
export interface MeasureResults {
    /** Task runs graded in every arm, and runs left out. */
    pairs: number;
    unpaired: number;
    arms: Array<{
        arm: string;
        runs: number;
        resolved: number;
        rate: number | null;
        low: number;
        high: number; /** The same over tasks: each task counted once (solved when most of its repeats resolved). */
        tasks: {
            tasks: number;
            solved: number;
            rate: number | null;
            low: number;
            high: number;
        };
    }>;
    discordant: Array<{
        a: string;
        b: string;
        onlyA: string[];
        onlyB: string[];
    }>;
    sameMistakes: Array<{
        arm: string;
        runs: number;
        runsWithRepeat: number;
        repeats: number;
        confirmed: number | null;
        unjudged: number | null;
        split: ArmSameMistakeCheck["split"] | null;
    }>;
    learningCost: Array<{
        arm: string;
        usd: number | null;
        calls: number | null;
        projectDays: number;
        perProjectDay: number | null;
        proposed: number | null;
        needsPerson: number | null;
        unverified: number | null;
        truncated: number | null;
        droppedCalls: number | null;
    }>;
    /** Per arm: the runs the plan had, how many were graded and how many were left ungraded (a stalled plan, a failure, a failed grading): their own outcome. */
    outcomes: Array<{
        arm: string;
        runs: number;
        graded: number;
        ungraded: number;
    }>;
    runCost: Array<{
        arm: string;
        runs: number;
        meanUsd: number | null;
    }>;
    lessonSets: ArmLessonSet[];
    usefulMarks: ArmUsefulMarks[];
}
export interface MeasureReport {
    version: 1;
    grader: ReplayGrader | null;
    loadedDifference: LoadedDifference;
    nearlySameLine: number;
    stopped: boolean;
    continuedAnyway: boolean;
    learningCalls?: LearningCallsNote;
    /** Every override in force, per arm, stated even when the report stops. */
    overrides?: Array<{
        arm: string;
        overrides: string[];
    }>;
    results?: MeasureResults;
}
/** Builds the report. Refuses runs graded differently (`GraderMismatchError`) and rows that name one run twice. Reports numbers only: it never says which arm to choose. */
export declare function buildMeasureReport(input: MeasureInput): MeasureReport;
/** The report in plain words. It states numbers and what they mean; it never says which pipeline to keep. */
export declare function renderMeasureReport(report: MeasureReport): string;
export interface BlindLesson {
    arm: string;
    title: string;
    body: string;
}
export interface BlindSheet {
    items: Array<{
        id: string;
        title: string;
        body: string;
    }>;
}
/** The key to a sheet: for each id, the arms whose final lesson set held that lesson. Kept apart from the sheet and never given to the reviewer. */
export type BlindKey = Record<string, {
    arms: string[];
}>;
export interface BlindMark {
    id: string;
    useful: boolean | null;
}
/**
 * The reviewer's sheet: each distinct lesson once (a lesson two arms share is one item and counts for both), under an opaque id, in an order that depends only on the seed and the lessons, never on the arm that
 * held them. The sheet shows no arm, pipeline or lesson id. The key says which arms held each item.
 */
export declare function blindSheet(lessons: readonly BlindLesson[], seed: string): {
    sheet: BlindSheet;
    key: BlindKey;
};
/** Reads the reviewer's marks back against the key. A mark for an unknown id, an id marked twice, or a mark that is not true, false or null is refused. */
export declare function importMarks(key: BlindKey, marks: readonly BlindMark[]): ArmUsefulMarks[];
