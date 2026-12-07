import { z } from "zod";
/** The checklist's rows, in the order the screen shows them. */
export declare const SETUP_STATUS_ROWS: readonly ["repos", "setupRun", "evalConfirm", "aiAndSpend", "slackChannel", "linear", "invites", "firstTask"];
export type SetupStatusRow = (typeof SETUP_STATUS_ROWS)[number];
/** The rows a person may mark "Set up later" (DEC 254k). Skipped rows count toward 100%. */
export declare const SETUP_SKIPPABLE_ROWS: readonly ["slackChannel", "linear", "invites"];
export type SetupSkippableRow = (typeof SETUP_SKIPPABLE_ROWS)[number];
/** done: complete. needs_you: a person must act. running: Rovara is working. optional: not set up, and not required. skipped: an optional row set aside. failed: it ran and did not work. */
export declare const SETUP_ROW_STATES: readonly ["done", "needs_you", "running", "optional", "skipped", "failed"];
export type SetupRowState = (typeof SETUP_ROW_STATES)[number];
/**
 * L4-T2 (setup review D1, G1): where the project's setup stands in the approval, which is what makes the "Setup run" row done.
 * none: no setup of Rovara's has been turned into a candidate (no run yet, a run still going, a proposal nobody has used, or one a person rejected or discarded).
 * candidate: a setup was made into a candidate revision and waits for a person's decision (its check is ready, or it failed or went stale: `check` says which).
 * checking: that candidate's check is running on a fresh machine.
 * approved: a person approved a candidate revision. The row is done only when its check is also ready. A newer proposal (a re-run's) never takes it away: the approved setup is what tasks use until another is approved (`newerProposal`).
 */
export declare const SETUP_APPROVALS: readonly ["none", "candidate", "checking", "approved"];
export type SetupApproval = (typeof SETUP_APPROVALS)[number];
/** L4-T2b: with `approval: "approved"`, a newer proposal that has not replaced it. needs_you: it waits for a person (a run's proposal nobody used, or a candidate waiting for its decision). checking: its check is running. rejected: it was rejected or discarded. */
export declare const SETUP_NEWER_PROPOSALS: readonly ["needs_you", "checking", "rejected"];
/** The status of a setup check, as the project's setup state words it (`setupStateOf`). */
export declare const SETUP_CHECK_STATUSES: readonly ["unchecked", "outdated", "checking", "failed", "ready"];
/**
 * DEC 254zc(1): what GitHub's signed webhooks said about a repository since the project was set up. transferred: it moved to another owner (`repository` transferred). removed: it left the
 * GitHub App's repository list (`installation_repositories` removed; a transfer out looks the same, so the word stays "removed" unless GitHub said "transferred"). Absent: GitHub said nothing.
 */
export declare const REPOSITORY_ACCESS_STATES: readonly ["transferred", "removed"];
export type RepositoryAccessState = (typeof REPOSITORY_ACCESS_STATES)[number];
/**
 * `GET .../setup-status`. Unknown fields are allowed (a newer server may add some); every field named here is fixed.
 * Rows with no Code state yet (linear, invites) are `optional`/`skipped` only; `linear.team` is the seam PR #838 (Linear OAuth team picks) fills.
 */
export declare const ProjectSetupChecklistSchema: z.ZodObject<{
    project: z.ZodString;
    viewer: z.ZodObject<{
        companyRole: z.ZodNullable<z.ZodEnum<{
            member: "member";
            owner: "owner";
            admin: "admin";
        }>>;
        projectAdmin: z.ZodBoolean;
        canSkip: z.ZodBoolean;
    }, z.core.$loose>;
    progress: z.ZodObject<{
        done: z.ZodNumber;
        total: z.ZodNumber;
        percent: z.ZodNumber;
        nextRequired: z.ZodNullable<z.ZodEnum<{
            linear: "linear";
            repos: "repos";
            invites: "invites";
            setupRun: "setupRun";
            evalConfirm: "evalConfirm";
            aiAndSpend: "aiAndSpend";
            slackChannel: "slackChannel";
            firstTask: "firstTask";
        }>>;
    }, z.core.$loose>;
    repos: z.ZodObject<{
        state: z.ZodEnum<{
            optional: "optional";
            skipped: "skipped";
            failed: "failed";
            done: "done";
            running: "running";
            needs_you: "needs_you";
        }>;
        count: z.ZodNumber;
        items: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            fullName: z.ZodOptional<z.ZodString>;
            defaultBranch: z.ZodString;
            access: z.ZodOptional<z.ZodEnum<{
                removed: "removed";
                transferred: "transferred";
            }>>;
        }, z.core.$loose>>;
    }, z.core.$loose>;
    setupRun: z.ZodObject<{
        state: z.ZodEnum<{
            optional: "optional";
            skipped: "skipped";
            failed: "failed";
            done: "done";
            running: "running";
            needs_you: "needs_you";
        }>;
        status: z.ZodEnum<{
            none: "none";
            failed: "failed";
            ready: "ready";
            running: "running";
        }>;
        startedAt: z.ZodOptional<z.ZodString>;
        elapsedMs: z.ZodOptional<z.ZodNumber>;
        costCents: z.ZodOptional<z.ZodNumber>;
        commandsRun: z.ZodOptional<z.ZodNumber>;
        commandsFound: z.ZodOptional<z.ZodObject<{
            setup: z.ZodNumber;
            tests: z.ZodNumber;
        }, z.core.$loose>>;
        testOutcome: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            failed: "failed";
            passed: "passed";
        }>>;
        partial: z.ZodOptional<z.ZodBoolean>;
        stop: z.ZodOptional<z.ZodString>;
        failure: z.ZodOptional<z.ZodString>;
        approval: z.ZodEnum<{
            none: "none";
            approved: "approved";
            checking: "checking";
            candidate: "candidate";
        }>;
        check: z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                failed: "failed";
                unchecked: "unchecked";
                outdated: "outdated";
                checking: "checking";
                ready: "ready";
            }>;
            failedStep: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
        approvedAt: z.ZodOptional<z.ZodString>;
        newerProposal: z.ZodOptional<z.ZodEnum<{
            checking: "checking";
            rejected: "rejected";
            needs_you: "needs_you";
        }>>;
        endState: z.ZodOptional<z.ZodLiteral<"ready_no_tests">>;
        noAutomatedTests: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            looked: z.ZodArray<z.ZodString>;
        }, z.core.$loose>>;
        failedCommand: z.ZodOptional<z.ZodObject<{
            n: z.ZodNumber;
            command: z.ZodString;
            exitCode: z.ZodNullable<z.ZodNumber>;
            timedOut: z.ZodBoolean;
            lastLines: z.ZodArray<z.ZodString>;
        }, z.core.$loose>>;
    }, z.core.$loose>;
    evalConfirm: z.ZodObject<{
        state: z.ZodEnum<{
            optional: "optional";
            skipped: "skipped";
            failed: "failed";
            done: "done";
            running: "running";
            needs_you: "needs_you";
        }>;
        report: z.ZodEnum<{
            none: "none";
            confirmed: "confirmed";
            reported: "reported";
            no_evals: "no_evals";
        }>;
        blockedBy: z.ZodOptional<z.ZodLiteral<"setupRun">>;
        suites: z.ZodOptional<z.ZodArray<z.ZodObject<{
            selection: z.ZodString;
            questions: z.ZodNumber;
        }, z.core.$loose>>>;
        confirmedSelection: z.ZodOptional<z.ZodString>;
        noEvals: z.ZodOptional<z.ZodObject<{
            confirmedAt: z.ZodString;
        }, z.core.$loose>>;
    }, z.core.$loose>;
    aiAndSpend: z.ZodObject<{
        state: z.ZodEnum<{
            optional: "optional";
            skipped: "skipped";
            failed: "failed";
            done: "done";
            running: "running";
            needs_you: "needs_you";
        }>;
        source: z.ZodEnum<{
            default: "default";
            project: "project";
            company: "company";
        }>;
        companyModelSaved: z.ZodBoolean;
        modelBudgetUsd: z.ZodNullable<z.ZodNumber>;
        modelCall: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            none: "none";
            possible: "possible";
        }>>;
    }, z.core.$loose>;
    slackChannel: z.ZodObject<{
        state: z.ZodEnum<{
            optional: "optional";
            skipped: "skipped";
            failed: "failed";
            done: "done";
            running: "running";
            needs_you: "needs_you";
        }>;
        channels: z.ZodArray<z.ZodObject<{
            channelId: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            isPrivate: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$loose>>;
    }, z.core.$loose>;
    linear: z.ZodObject<{
        state: z.ZodEnum<{
            optional: "optional";
            skipped: "skipped";
            failed: "failed";
            done: "done";
            running: "running";
            needs_you: "needs_you";
        }>;
        team: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
    }, z.core.$loose>;
    invites: z.ZodObject<{
        state: z.ZodEnum<{
            optional: "optional";
            skipped: "skipped";
            failed: "failed";
            done: "done";
            running: "running";
            needs_you: "needs_you";
        }>;
    }, z.core.$loose>;
    firstTask: z.ZodObject<{
        state: z.ZodEnum<{
            optional: "optional";
            skipped: "skipped";
            failed: "failed";
            done: "done";
            running: "running";
            needs_you: "needs_you";
        }>;
        hasTask: z.ZodBoolean;
        canStart: z.ZodBoolean;
    }, z.core.$loose>;
}, z.core.$loose>;
export type ProjectSetupChecklist = z.infer<typeof ProjectSetupChecklistSchema>;
/** `PUT .../setup-status/skips`: strict; a row that is not skippable, or a missing flag, is refused. */
export declare const ProjectSetupSkipBodySchema: z.ZodObject<{
    row: z.ZodEnum<{
        linear: "linear";
        invites: "invites";
        slackChannel: "slackChannel";
    }>;
    skipped: z.ZodBoolean;
}, z.core.$strict>;
export type ProjectSetupSkipBody = z.infer<typeof ProjectSetupSkipBodySchema>;
/** The answer of the skip PUT: the row, its new flag (a repeat answers the same, writes nothing) and every skipped row now. */
export declare const ProjectSetupSkipResponseSchema: z.ZodObject<{
    project: z.ZodString;
    row: z.ZodEnum<{
        linear: "linear";
        invites: "invites";
        slackChannel: "slackChannel";
    }>;
    skipped: z.ZodBoolean;
    skippedRows: z.ZodArray<z.ZodEnum<{
        linear: "linear";
        invites: "invites";
        slackChannel: "slackChannel";
    }>>;
}, z.core.$loose>;
export type ProjectSetupSkipResponse = z.infer<typeof ProjectSetupSkipResponseSchema>;
/** `PUT .../setup-status/eval-none` (L2-5 c): strict. `true` confirms that the project runs no evals for its latest finished setup run; `false` takes that back. `viewer.canSkip` says who may. */
export declare const ProjectSetupEvalNoneBodySchema: z.ZodObject<{
    noEvals: z.ZodBoolean;
}, z.core.$strict>;
export type ProjectSetupEvalNoneBody = z.infer<typeof ProjectSetupEvalNoneBodySchema>;
/** Its answer: the flag now and the setup run it is bound to (null when taken back). A repeat answers the same and writes nothing. */
export declare const ProjectSetupEvalNoneResponseSchema: z.ZodObject<{
    project: z.ZodString;
    noEvals: z.ZodBoolean;
    taskId: z.ZodNullable<z.ZodString>;
}, z.core.$loose>;
export type ProjectSetupEvalNoneResponse = z.infer<typeof ProjectSetupEvalNoneResponseSchema>;
