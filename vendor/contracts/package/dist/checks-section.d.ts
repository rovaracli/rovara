import { z } from "zod";
import { type CheckEntry } from "./checks.js";
/** GitHub's limit on a pull request description, in characters. */
export declare const PULL_REQUEST_BODY_MAX_CHARS = 65536;
/**
 * Spec 051 Ruling T: the latest task ended without a check report. `interrupted` is also what a task reads as from its
 * start until its own result arrives, so a task that never reports cannot leave an older report standing.
 */
export declare const LatestNotVerifiedSchema: z.ZodObject<{
    status: z.ZodLiteral<"not_verified">;
    reason: z.ZodEnum<{
        failed: "failed";
        no_report: "no_report";
        cancelled: "cancelled";
        interrupted: "interrupted";
    }>;
}, z.core.$strict>;
export type LatestNotVerified = z.infer<typeof LatestNotVerifiedSchema>;
/** What the workspace keeps about its latest task: the report, or why there is none. */
export declare const LatestChecksSchema: z.ZodUnion<readonly [z.ZodObject<{
    status: z.ZodEnum<{
        regression: "regression";
        verified: "verified";
        not_verified: "not_verified";
    }>;
    notVerifiedReason: z.ZodOptional<z.ZodEnum<{
        error: "error";
        stopped: "stopped";
        no_checks: "no_checks";
    }>>;
    source: z.ZodEnum<{
        project: "project";
        none: "none";
        agent_commands: "agent_commands";
    }>;
    preambleVersion: z.ZodString;
    preambleSha256: z.ZodString;
    checks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        source: z.ZodEnum<{
            project: "project";
            agent_commands: "agent_commands";
        }>;
        before: z.ZodEnum<{
            unknown: "unknown";
            failed: "failed";
            passed: "passed";
            not_run: "not_run";
            timed_out: "timed_out";
        }>;
        after: z.ZodEnum<{
            unknown: "unknown";
            failed: "failed";
            passed: "passed";
            not_run: "not_run";
            timed_out: "timed_out";
        }>;
        class: z.ZodEnum<{
            fixed: "fixed";
            passing: "passing";
            regression: "regression";
            already_failing: "already_failing";
            failing_no_before: "failing_no_before";
            not_rerun: "not_rerun";
        }>;
        output: z.ZodString;
        durationMs: z.ZodNumber;
        exitCode: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        kind: z.ZodOptional<z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>>;
        madeByRovara: z.ZodOptional<z.ZodLiteral<true>>;
        proofNote: z.ZodOptional<z.ZodString>;
        servicesNotStarted: z.ZodOptional<z.ZodObject<{
            names: z.ZodArray<z.ZodString>;
            reason: z.ZodString;
        }, z.core.$strict>>;
        toolchainRefused: z.ZodOptional<z.ZodString>;
        runtimeUnavailable: z.ZodOptional<z.ZodLiteral<true>>;
        docsFake: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    extraTry: z.ZodEnum<{
        not_needed: "not_needed";
        given: "given";
    }>;
    agentClaim: z.ZodEnum<{
        success: "success";
        none: "none";
        failure: "failure";
    }>;
    newTests: z.ZodOptional<z.ZodObject<{
        outcome: z.ZodEnum<{
            not_checked: "not_checked";
            proved: "proved";
            did_not_prove: "did_not_prove";
        }>;
        extraTurn: z.ZodEnum<{
            not_needed: "not_needed";
            given: "given";
        }>;
        unproven: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"not_verified">;
    reason: z.ZodEnum<{
        failed: "failed";
        no_report: "no_report";
        cancelled: "cancelled";
        interrupted: "interrupted";
    }>;
}, z.core.$strict>]>;
export type LatestChecks = z.infer<typeof LatestChecksSchema>;
/**
 * Spec 051 Ruling Y: a check that fails now and that no later report has shown passing. It outlives the report that
 * found it, so a follow-up task that runs no tests (or one that reruns it as already failing) cannot hide it.
 */
export declare const StandingFailureSchema: z.ZodObject<{
    label: z.ZodString;
    source: z.ZodEnum<{
        project: "project";
        agent_commands: "agent_commands";
    }>;
    class: z.ZodEnum<{
        regression: "regression";
        already_failing: "already_failing";
        failing_no_before: "failing_no_before";
    }>;
}, z.core.$strict>;
export type StandingFailure = z.infer<typeof StandingFailureSchema>;
export declare const StandingFailuresSchema: z.ZodArray<z.ZodObject<{
    label: z.ZodString;
    source: z.ZodEnum<{
        project: "project";
        agent_commands: "agent_commands";
    }>;
    class: z.ZodEnum<{
        regression: "regression";
        already_failing: "already_failing";
        failing_no_before: "failing_no_before";
    }>;
}, z.core.$strict>>;
/**
 * Ruling Y: the standing failures after a task ends. A report clears each earlier failure it shows passing, and adds
 * every check that fails in it, whatever its class (an earlier regression keeps its class). A marker (no report) keeps
 * the earlier failures exactly.
 */
export declare function nextStandingFailures(previous: readonly StandingFailure[], latest: LatestChecks): StandingFailure[];
/**
 * The checks that still fail as the pull request sees them: the standing failures and any check failing in the latest
 * report, less a project check that publish reran and found passing (publish judges the project's checks itself). A
 * regression is never taken out that way: it stands until a later task's report shows it passing.
 */
export declare function failingChecks(publishChecks: readonly CheckEntry[] | undefined, latestChecks: LatestChecks | undefined, standingFailures: readonly StandingFailure[] | undefined): StandingFailure[];
/**
 * A draft when any publish-time check fails (Ruling S: the pull request is the workspace's whole change since
 * preparation), or when a check still fails that an earlier task or the latest one found failing (Ruling Y: whatever
 * its class, because the agent's own commands have no preparation baseline). A latest task that failed or sent no
 * report does not make a draft on its own: it keeps what was known before. One that was cancelled or interrupted does
 * (Ruling AA, amending T), until a later task's report replaces it.
 */
export declare function checksMakeDraft(publishChecks: readonly CheckEntry[] | undefined, latestChecks: LatestChecks | undefined, standingFailures?: readonly StandingFailure[]): boolean;
/** The tail of a check's output that the section shows. The worker and broker cut to it before sending or storing. */
export declare function checkOutputTail(output: string, maxChars?: number): string;
/** The latest checks as the workspace record stores them: each output cut to the section's tail, 48,000 chars in all. */
export declare function checksForSection(latest: LatestChecks): LatestChecks;
/**
 * The `## Checks` section for a pull request's description, or "" when there is nothing to report: no task report (or
 * a worker that sends none), and every publish-time check passed. The description is then exactly as before (Review
 * Focus 5). At most `maxLength` characters: check outputs are left out from the last one first, then check lines, each
 * with a note.
 */
export declare function checksSection(publishChecks: readonly CheckEntry[] | undefined, latestChecks: LatestChecks | undefined, maxLength?: number, standingFailures?: readonly StandingFailure[]): string;
/** Fail before, pass after (Build): said plainly when the tests the builder added or changed still pass on the code as it was before, even after its one extra turn. Nothing for any other result. */
export declare function newTestsNote(latest: LatestChecks | undefined): string | undefined;
