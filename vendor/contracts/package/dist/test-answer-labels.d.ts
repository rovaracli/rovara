import { z } from "zod";
import { type EvidenceTrustClass } from "./check-kinds.js";
export declare const TEST_ANSWER_RECORDS_MAX = 5000;
export declare const TEST_ANSWER_USES_MAX = 16;
/**
 * What answered one dependency a test called, from every kind of backing (TE-A3):
 *   `faked`          an answer a fake served that was not recorded from the real service. A record of this source cannot tell a hand-written answer from one the fake made up, so it never counts toward the proof
 *                    (DECISIONS 169: made-up answers never count). A writer that knows a fake MADE UP the answer (it had no recording for the request) writes `made_by_rovara` instead.
 *   `recorded`       a recording, with the day it was recorded.
 *   `emulated`       Rovara local AWS.
 *   `made_by_rovara` a mock Rovara made, or an answer Rovara made up for a request it had no recording for. Labelled "Made by Rovara"; never counts.
 *   `scripted`       scripted AI replies, with the reply set's own provenance (`before_task`, `independent`, `task_made`; model-reply-provenance.ts, DECISIONS 192a).
 * A real answer needs no record. A record written before TE-A3 holds only the first two and still reads.
 */
export declare const TestAnswerUseSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    source: z.ZodLiteral<"faked">;
    dependency: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    source: z.ZodLiteral<"recorded">;
    dependency: z.ZodString;
    recordedOn: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    source: z.ZodLiteral<"emulated">;
    dependency: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    source: z.ZodLiteral<"made_by_rovara">;
    dependency: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    source: z.ZodLiteral<"scripted">;
    dependency: z.ZodString;
    provenance: z.ZodEnum<{
        before_task: "before_task";
        independent: "independent";
        task_made: "task_made";
    }>;
}, z.core.$strict>], "source">;
export type TestAnswerUse = z.infer<typeof TestAnswerUseSchema>;
export declare const TEST_NOT_RUN_REASONS: readonly ["no_recording"];
export declare const TestNotRunSchema: z.ZodObject<{
    dependency: z.ZodString;
    reason: z.ZodEnum<{
        no_recording: "no_recording";
    }>;
}, z.core.$strict>;
export type TestNotRun = z.infer<typeof TestNotRunSchema>;
export declare const TestAnswerRecordSchema: z.ZodObject<{
    testId: z.ZodString;
    status: z.ZodEnum<{
        failed: "failed";
        passed: "passed";
        not_run: "not_run";
    }>;
    uses: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"faked">;
        dependency: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"recorded">;
        dependency: z.ZodString;
        recordedOn: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"emulated">;
        dependency: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"made_by_rovara">;
        dependency: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"scripted">;
        dependency: z.ZodString;
        provenance: z.ZodEnum<{
            before_task: "before_task";
            independent: "independent";
            task_made: "task_made";
        }>;
    }, z.core.$strict>], "source">>;
    notRun: z.ZodOptional<z.ZodObject<{
        dependency: z.ZodString;
        reason: z.ZodEnum<{
            no_recording: "no_recording";
        }>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TestAnswerRecord = z.infer<typeof TestAnswerRecordSchema>;
export declare const TestAnswerRecordsSchema: z.ZodArray<z.ZodObject<{
    testId: z.ZodString;
    status: z.ZodEnum<{
        failed: "failed";
        passed: "passed";
        not_run: "not_run";
    }>;
    uses: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        source: z.ZodLiteral<"faked">;
        dependency: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"recorded">;
        dependency: z.ZodString;
        recordedOn: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"emulated">;
        dependency: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"made_by_rovara">;
        dependency: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        source: z.ZodLiteral<"scripted">;
        dependency: z.ZodString;
        provenance: z.ZodEnum<{
            before_task: "before_task";
            independent: "independent";
            task_made: "task_made";
        }>;
    }, z.core.$strict>], "source">>;
    notRun: z.ZodOptional<z.ZodObject<{
        dependency: z.ZodString;
        reason: z.ZodEnum<{
            no_recording: "no_recording";
        }>;
    }, z.core.$strict>>;
}, z.core.$strict>>;
/** The state a test result has. `passed` is only for a test that no faked or recorded answer stood behind. */
export declare const TEST_RESULT_STATES: readonly ["passed", "passed_faked", "passed_recorded", "passed_emulated", "passed_made_by_rovara", "passed_scripted", "failed", "not_run_no_recording"];
export type TestResultState = (typeof TEST_RESULT_STATES)[number];
export declare const TEST_RESULT_STATE_WORDS: Record<TestResultState, string>;
/** The state of one record. A passing test is in the state of the least trusted answer behind it (Made by Rovara, then scripted, faked, Rovara local AWS, recorded), else `passed`. */
export declare function testResultState(record: TestAnswerRecord): TestResultState;
/**
 * The trust class of one answer (O51): a recording is Recorded, never Real; a mock Rovara made is Made by Rovara, and so is a `faked` answer, which may have been made up (DECISIONS 169), so its class never counts
 * where `testAnswerCountsTowardProof` does not; everything else that is not a real answer is Simulated, and so is a source this build does not know (which still never counts, by `testAnswerCountsTowardProof`).
 */
export declare function testAnswerTrustClass(use: TestAnswerUse): EvidenceTrustClass;
/** The trust classes of the answers behind a test, each once, in the order of `EVIDENCE_TRUST_CLASSES`. A test with no recorded use has none: this lane only maps what the worker recorded (the join with detected in-process fakes is TE-A6). */
export declare function testTrustClasses(record: TestAnswerRecord): EvidenceTrustClass[];
/**
 * Whether one answer can stand behind a proof. A recording and Rovara local AWS can. A mock Rovara made, or an answer it made up, never can, and neither can a `faked` answer, which may have been made up (DECISIONS
 * 169). Scripted replies follow the Proof table's rule (`scriptedRepliesCountTowardProof`, DECISIONS 192a): replies written in this task count only when `realModel`, the real-model final check's result for this test,
 * is "confirmed". A source this build does not know does not count.
 */
export declare function testAnswerCountsTowardProof(use: TestAnswerUse, realModel?: unknown): boolean;
/** Whether a test counts toward the proof: it passed, and every answer behind it counts (`realModel` is the real-model final check's result for this test, if it ran). */
export declare function testCountsTowardProof(record: TestAnswerRecord, realModel?: unknown): boolean;
/** The oldest recording a test's answers came from (the least fresh answer names the date), or undefined when none was recorded. */
export declare function testRecordedOn(record: TestAnswerRecord): string | undefined;
export interface TestAnswerSummaryOptions {
    /** The service whose answers were faked or recorded, in a pull request's words: `SageMaker`, `Bedrock`, `the payments API`. */
    service: string;
    /** What the real answer would have been: `model output` for a model, `output` by default. */
    realThing?: string;
    /** What a dependency is called in "no recording for endpoint X": `endpoint` by default. */
    dependencyNoun?: string;
}
/**
 * The pull request lines for a list of test records, one per state worth saying, in a fixed order: tests that passed against faked answers, then against recorded ones (one line for each recording date), then
 * tests not run. A run where every test passed against real answers gives no line. Words are fixed; test ids and names are made plain and at most five ids are listed.
 *   12 tests passed against faked SageMaker answers (not real model output): a, b, c, d, e, and 7 more
 *   3 tests passed against recorded SageMaker answers (recorded 2026-11-20; not real model output): x, y, z
 *   3 tests not run: no recording for endpoint fraud-scorer (tests: x, y, z)
 */
export declare function testAnswerSummaryLines(records: readonly TestAnswerRecord[], options: TestAnswerSummaryOptions): string[];
