import { z } from "zod";
/** A worker that lists this takes `setupMode: "best_effort"` on a prepare invocation. A worker that does not is sent no field and keeps today's strict preparation (an older worker, during a rollout only). */
export declare const PREPARE_BEST_EFFORT_FEATURE: "prepare.bestEffort.v1";
/** A worker that lists this takes `pins` together with `setupMode: "best_effort"` on a prepare invocation (a task's workspace made again at the commits it started from, with its setup in best effort). A worker that lists only the two older features refuses the pair, so the broker never sends it (`re-prepare.ts`). */
export declare const PREPARE_PINNED_BEST_EFFORT_FEATURE: "prepare.pinnedBestEffort.v1";
/** A worker that lists this takes `phase: "clone" | "install"` on a best-effort prepare invocation (START): the clone phase leaves the workspace readable with its install pending, the install phase finishes it. An older worker is sent no field and prepares in one pass. */
export declare const PREPARE_PHASES_FEATURE: "prepare.phases.v1";
/**
 * START: the steps that only read the workspace, so they may run on a clone whose install has not run yet (UNDERSTAND, PLAN, PLAN_CRITIQUE, and the reviews). The broker starts any other step (coding, a rerun of the
 * checks, a publication, a push) only after the install phase finished; the worker refuses one while the install is pending (the same words, one list).
 */
export declare const INSTALL_PENDING_READING_MODES: ReadonlySet<string>;
/** The most time a best-effort preparation gives the project's setup steps in all (owner decision): a stuck install waits this long, then the task goes on and the outcome says it timed out. */
export declare const BEST_EFFORT_SETUP_SECONDS: 600;
/** How many failed steps one outcome names (the manifest it rides on is read back under a 64 KiB bound). */
export declare const SETUP_OUTCOME_FAILURES_MAX: 20;
export declare const SETUP_OUTCOME_STAGES: readonly ["setup", "readiness"];
/** How a step ended, in four fixed words: it exited non-zero, it ran out of time, a signal killed it, or it could not run at all (a missing program or folder). */
export declare const SETUP_FAILURE_REASONS: readonly ["exited", "timed_out", "killed", "could_not_run"];
export type SetupFailureReason = (typeof SETUP_FAILURE_REASONS)[number];
/** How much of a failed setup step an outcome keeps: its command (cut), and the last lines of its output (at most this many lines and this many characters, redacted first). */
export declare const SETUP_COMMAND_SHOWN_MAX: 120;
export declare const SETUP_OUTPUT_TAIL_MAX_LINES: 20;
export declare const SETUP_OUTPUT_TAIL_MAX_CHARS: 2048;
export declare const SetupOutcomeFailureSchema: z.ZodObject<{
    stage: z.ZodEnum<{
        setup: "setup";
        readiness: "readiness";
    }>;
    index: z.ZodNumber;
    reason: z.ZodCatch<z.ZodEnum<{
        timed_out: "timed_out";
        exited: "exited";
        killed: "killed";
        could_not_run: "could_not_run";
    }>>;
    exitCode: z.ZodOptional<z.ZodNumber>;
    summary: z.ZodOptional<z.ZodString>;
    command: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    outputTail: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, z.core.$strip>;
export type SetupOutcomeFailure = z.infer<typeof SetupOutcomeFailureSchema>;
/**
 * Why a preparation went on WITHOUT the private package install (owner, 2026-12-06: setup never blocks a task). The check that no registry token was left in the workspace found one, or could not finish; the workspace was
 * wiped and set up again from a fresh clone, with no private-registry install and so no token issued for that attempt. Fixed codes and plain counts only: never a path, a file name or any part of a token.
 * - `scan_*`: the token check could not finish (`scan_files`: more files than it covers; `scan_bytes`: more data than it reads; `scan_file_size`: one file too big to read; `scan_time`: it ran out of time; `scan_unreadable`: a file or folder it could not read).
 * - `token_found`: a package token was left where the agent could read it. `history_changed`: the install changed a repository's tracked files or history.
 * `files`, `bytes` and `seconds` are what the check had covered when it stopped; `limitFiles` and `limitSeconds` are what it covers in all.
 */
export declare const PRIVATE_INSTALL_SKIP_REASONS: readonly ["scan_files", "scan_bytes", "scan_file_size", "scan_time", "scan_unreadable", "token_found", "history_changed"];
export type PrivateInstallSkipReason = (typeof PRIVATE_INSTALL_SKIP_REASONS)[number];
export declare const PRIVATE_INSTALL_SKIP_AREAS: readonly ["workspace", "packages", "cache"];
export declare const PrivateInstallSkipSchema: z.ZodObject<{
    reason: z.ZodEnum<{
        scan_files: "scan_files";
        scan_bytes: "scan_bytes";
        scan_file_size: "scan_file_size";
        scan_time: "scan_time";
        scan_unreadable: "scan_unreadable";
        token_found: "token_found";
        history_changed: "history_changed";
    }>;
    area: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        workspace: "workspace";
        cache: "cache";
        packages: "packages";
    }>>>;
    files: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    bytes: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    seconds: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    limitFiles: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    limitSeconds: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
}, z.core.$strip>;
export type PrivateInstallSkip = z.infer<typeof PrivateInstallSkipSchema>;
/**
 * What the preparation's install and setup steps left in one repository's files, and that Rovara leaves out of the task's change (a lockfile `npm install` created, tracked files it rewrote or removed). Only plain names:
 * a path that is not made of letters, digits and `. _ / -` is counted but never listed, so nothing of the repository's own text reaches a pull request line.
 */
export declare const SETUP_LEFT_OUT_REPOSITORIES_MAX: 10;
export declare const SETUP_LEFT_OUT_PATHS_SHOWN: 5;
export declare const SetupLeftOutSchema: z.ZodObject<{
    repo: z.ZodString;
    created: z.ZodArray<z.ZodString>;
    createdCount: z.ZodNumber;
    rewritten: z.ZodNumber;
    removed: z.ZodNumber;
    overflow: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export type SetupLeftOut = z.infer<typeof SetupLeftOutSchema>;
export declare const isLockfilePath: (path: string) => boolean;
/** The rule for a lockfile a repository does not have: it is left out of the change unless the task asks for it, and a pull request that lacks one may be for that reason. */
export declare const SETUP_LOCKFILE_RULE_LINE: "A lockfile a repository does not already have, in any folder, is left out of this change unless the task asks for it.";
/** The plain sentences a pull request carries about the files setup left and the lockfile rule (none when neither applies), fixed words around the names. */
export declare const setupLeftOutLines: (rows: readonly SetupLeftOut[] | undefined, lockfileRule?: boolean) => string[];
/**
 * What a best-effort preparation did with the project's own commands.
 * - `ok`: every setup step and every readiness command passed.
 * - `failed`: a setup step failed or ran out of time; the later setup steps and the readiness commands were not run (`readinessSkipped`).
 * - `partial`: the setup steps passed and some readiness commands failed (`failed` lists them).
 * Nothing here is a credential, a path or raw command output.
 */
export declare const SetupOutcomeSchema: z.ZodObject<{
    setup: z.ZodEnum<{
        ok: "ok";
        failed: "failed";
        partial: "partial";
    }>;
    privateInstall: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        reason: z.ZodEnum<{
            scan_files: "scan_files";
            scan_bytes: "scan_bytes";
            scan_file_size: "scan_file_size";
            scan_time: "scan_time";
            scan_unreadable: "scan_unreadable";
            token_found: "token_found";
            history_changed: "history_changed";
        }>;
        area: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            workspace: "workspace";
            cache: "cache";
            packages: "packages";
        }>>>;
        files: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        bytes: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        seconds: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        limitFiles: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        limitSeconds: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    }, z.core.$strip>>>;
    failed: z.ZodOptional<z.ZodArray<z.ZodObject<{
        stage: z.ZodEnum<{
            setup: "setup";
            readiness: "readiness";
        }>;
        index: z.ZodNumber;
        reason: z.ZodCatch<z.ZodEnum<{
            timed_out: "timed_out";
            exited: "exited";
            killed: "killed";
            could_not_run: "could_not_run";
        }>>;
        exitCode: z.ZodOptional<z.ZodNumber>;
        summary: z.ZodOptional<z.ZodString>;
        command: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        outputTail: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, z.core.$strip>>>;
    readinessSkipped: z.ZodOptional<z.ZodLiteral<true>>;
    savedImageFailed: z.ZodOptional<z.ZodLiteral<true>>;
    installLeftOut: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        created: z.ZodArray<z.ZodString>;
        createdCount: z.ZodNumber;
        rewritten: z.ZodNumber;
        removed: z.ZodNumber;
        overflow: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>>;
    lockfileRule: z.ZodCatch<z.ZodOptional<z.ZodLiteral<true>>>;
}, z.core.$strip>;
export type SetupOutcome = z.infer<typeof SetupOutcomeSchema>;
/**
 * The plain note a person reads when the private package install was skipped, and what to do next. Built here from the fixed codes, so every surface (the task page, the pull request, a Get ready row) says the same
 * thing and no worker text is ever copied into it. It ends with the reason code and the counts the check had reached (fixed codes and numbers only).
 */
export declare function privateInstallSkipNote(skip: PrivateInstallSkip): string;
/** The fields of a log line or record for a skipped private install: fixed codes and counts. */
export declare const privateInstallSkipFields: (skip: PrivateInstallSkip) => Record<string, string | number>;
/** The outcome as a worker's result or a stored record gave it, or undefined when it is absent or unreadable (an old worker, a strict preparation, a record this release cannot read). */
export declare function readSetupOutcome(value: unknown): SetupOutcome | undefined;
/** What a record that is present but cannot be read says: the setup did not finish (never "nothing", so a worker that said it failed is never silent). */
export declare const UNREADABLE_SETUP_OUTCOME: SetupOutcome;
/** Like `readSetupOutcome`, but a value that is PRESENT and cannot be read is the generic "did not finish" outcome; only an absent value is no outcome. */
export declare function readSetupOutcomeOrUnfinished(value: unknown): SetupOutcome | undefined;
/** True when the project's own setup did not run to its end in this task (a setup step failed or timed out): the checks that need it were not run, and a failed check is the environment's doing. */
export declare const setupFailedIn: (outcome: SetupOutcome | undefined) => boolean;
/** The one-line notice a task shows when its setup did not finish; the work goes on. */
export declare const SETUP_UNFINISHED_NOTICE: "Setup couldn't finish; work continues.";
/**
 * The line the pull request's "Test setup" section carries about this task's own preparation, or undefined when nothing went wrong. It says what was not checked and why, in fixed words (steps are counted from 1,
 * as a person counts them; the worker's own description is never copied into a pull request).
 */
export declare function setupOutcomePullRequestLine(outcome: SetupOutcome | undefined): string | undefined;
/**
 * A failed step's output made safe to keep and to show: terminal escapes gone, redacted before any cut (a secret that straddles a cut must not leave a fragment), control characters gone, blank lines dropped, then only the last
 * `SETUP_OUTPUT_TAIL_MAX_LINES` lines and at most `SETUP_OUTPUT_TAIL_MAX_CHARS` characters from the end (whole lines first; one line longer than that is cut from its start). `undefined` when there is nothing to show.
 * Pure and idempotent, so the broker can scrub again on the way out.
 */
export declare function setupOutputTailOf(...texts: ReadonlyArray<string | undefined>): string | undefined;
/** What a task view shows about the setup step that stopped the project's setup: where, what, how it ended, and the end of its output. Every field is already scrubbed. */
export interface SetupFailureView {
    stage: "setup" | "readiness";
    /** The step's number as a person counts it (from 1). */
    step: number;
    reason: SetupFailureReason;
    exitCode?: number;
    command?: string;
    outputTail?: string;
}
/** The failing step of an outcome whose setup did not finish (the first failure, which is the setup step: the later steps and the test commands were not run), or undefined. Reads the stored fields again through the scrubbers. */
export declare function setupFailureViewOf(outcome: SetupOutcome | undefined): SetupFailureView | undefined;
/** The headline of a failed step, in one line: "Setup step 9 failed: `uv sync` (exit 2)". `code` makes the command's text safe for the place it is printed (a markdown code span, or nothing for plain text). */
export declare function setupFailureHeadline(failure: SetupFailureView, code?: (command: string) => string): string;
/** The fixed-format words for a place that takes no repository text (a drawer's summary line): "Setup step 9 failed (exit 2)", "Setup step 9 timed out". Never the command. */
export declare const setupFailureWords: (failure: SetupFailureView) => string;
