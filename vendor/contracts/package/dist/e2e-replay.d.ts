import { z } from "zod";
/** The feature a worker lists when it can run a replay round. A worker that does not list it is never handed one. */
export declare const E2E_REPLAY_CHECKS_FEATURE: "task.workflowE2EReplayChecks.v1";
/** More traces than a round of four groups can have (three agent steps a group). */
export declare const E2E_REPLAY_TRACES_MAX = 12;
/** The most replays of one verified round that may have started (ran, or timed out); the record of each lives 30 days. */
export declare const E2E_REPLAY_ATTEMPTS_MAX = 5;
/**
 * The most records one verified round's replays may leave, whatever their end, and so the highest record number an admission carries. Starts that were refused before anything ran leave a
 * record but do not count toward `E2E_REPLAY_ATTEMPTS_MAX`, so the numbering goes further than the cap (Task FU2, REPLAYCAP). Admissions signed before this bound was raised carry 1 to 5.
 */
export declare const E2E_REPLAY_RECORDS_MAX = 20;
/** The base64 length of the largest recording file (canonical, padded). */
export declare const E2E_REPLAY_TRACE_BASE64_MAX: number;
/**
 * A recording a replay serves: the file the verified round kept (`{ schemaVersion, keyHash, trace }`, base64), the case and step it is for, the cache key it is stored under and the
 * binding the broker computed when it reviewed the recording against the ledger it verified. The store serves it only when the digest of the file's trace is the binding's.
 */
export declare const E2EReplayTraceSchema: z.ZodObject<{
    caseId: z.ZodString;
    stepIndex: z.ZodNumber;
    keyHash: z.ZodString;
    traceBase64: z.ZodString;
    binding: z.ZodObject<{
        schemaVersion: z.ZodLiteral<"rovara-agent-trace/v1">;
        runId: z.ZodString;
        caseId: z.ZodString;
        stepIndex: z.ZodNumber;
        traceSha256: z.ZodString;
        ledgerSha256: z.ZodString;
        actionCount: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type E2EReplayTrace = z.infer<typeof E2EReplayTraceSchema>;
/** What the source round showed for one case: the broker's own verification of it, signed into the replay so a replay can be judged without reading the source again. */
export declare const E2EReplaySourceCaseSchema: z.ZodObject<{
    caseId: z.ZodString;
    assertionOutcomes: z.ZodArray<z.ZodEnum<{
        unavailable: "unavailable";
        failed: "failed";
        passed: "passed";
    }>>;
    csvSha256: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
export type E2EReplaySourceCase = z.infer<typeof E2EReplaySourceCaseSchema>;
/**
 * The part of an application admission that makes it a replay: signed into the admission (so its digest binds the recordings and what the source showed) and absent from every other
 * round. A replay admission names no model route.
 */
export declare const E2EApplicationReplaySchema: z.ZodObject<{
    purpose: z.ZodLiteral<"replay">;
    sourceRoundId: z.ZodString;
    sourceAdmissionSha256: z.ZodString;
    sourceEvidenceSha256: z.ZodString;
    attempt: z.ZodNumber;
    sourceCases: z.ZodArray<z.ZodObject<{
        caseId: z.ZodString;
        assertionOutcomes: z.ZodArray<z.ZodEnum<{
            unavailable: "unavailable";
            failed: "failed";
            passed: "passed";
        }>>;
        csvSha256: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>>;
    traces: z.ZodArray<z.ZodObject<{
        caseId: z.ZodString;
        stepIndex: z.ZodNumber;
        keyHash: z.ZodString;
        traceBase64: z.ZodString;
        binding: z.ZodObject<{
            schemaVersion: z.ZodLiteral<"rovara-agent-trace/v1">;
            runId: z.ZodString;
            caseId: z.ZodString;
            stepIndex: z.ZodNumber;
            traceSha256: z.ZodString;
            ledgerSha256: z.ZodString;
            actionCount: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EApplicationReplay = z.infer<typeof E2EApplicationReplaySchema>;
/**
 * Why a replay did not reproduce the round, as a code (the operator reads a fixed sentence; nothing free is ever stored).
 * - `typed-value-not-replayable`: a step needed a value the model chose, which Rovara never keeps (owner decision Q4).
 * - `replay-needs-model`: a step could not be replayed whole (the page changed, no recording matched) and only a model could go on.
 * - `replay-model-called`: the report showed a model call or tokens, which a replay can never have; the replay is UNKNOWN.
 * - `replay-outcome-differs`: an assertion came out otherwise than in the source round.
 * - `replay-download-differs`: the CSV bytes differ from the source round's.
 * - `replay-unverified`: the broker could not verify the replay's evidence as a replay.
 */
export declare const E2E_REPLAY_REASONS: readonly ["typed-value-not-replayable", "replay-needs-model", "replay-model-called", "replay-outcome-differs", "replay-download-differs", "replay-unverified"];
export type E2EReplayReason = (typeof E2E_REPLAY_REASONS)[number];
/** The stop codes an agent step of a replay can end with: the two ways a step cannot be replayed whole. The collector reads them from the step's retained observation. */
export declare const E2E_REPLAY_STOP_CODES: readonly ["typed-value-not-replayable", "replay-needs-model"];
/** The reasons the operator's request is refused before anything is started or recorded. */
export declare const E2E_REPLAY_REFUSALS: readonly ["replay-not-qualified", "replay-source-not-pass", "replay-no-recording", "replay-source-unavailable", "replay-in-progress", "replay-attempts-exhausted", "replay-task-closed", "replay-runtime-renewed"];
export type E2EReplayRefusal = (typeof E2E_REPLAY_REFUSALS)[number];
/** The record of a replay: apart from the task, the broker's own verification of the replay's evidence and never a row a caller supplied. */
export declare const E2EReplayResultSchema: z.ZodObject<{
    status: z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        PASS: "PASS";
    }>;
    reproduced: z.ZodBoolean;
    downloadSha256Match: z.ZodBoolean;
    reason: z.ZodOptional<z.ZodEnum<{
        "typed-value-not-replayable": "typed-value-not-replayable";
        "replay-needs-model": "replay-needs-model";
        "replay-model-called": "replay-model-called";
        "replay-outcome-differs": "replay-outcome-differs";
        "replay-download-differs": "replay-download-differs";
        "replay-unverified": "replay-unverified";
    }>>;
}, z.core.$strict>;
export type E2EReplayResult = z.infer<typeof E2EReplayResultSchema>;
