import { z } from "zod";
import { type Check } from "./code-host.js";
import { type HostScope, type PluginKind, type ReadBudget, type RepositoryRef, type UntrustedText } from "./common.js";
export declare const CheckRunnerCapabilitiesSchema: z.ZodObject<{
    listByChangeRequest: z.ZodBoolean;
    listByRevision: z.ZodBoolean;
    logTail: z.ZodBoolean;
    start: z.ZodBoolean;
    rerun: z.ZodBoolean;
}, z.core.$strict>;
export type CheckRunnerCapabilities = z.infer<typeof CheckRunnerCapabilitiesSchema>;
/** One run the runner started or knows by id: which runner, and its own id. */
export declare const CheckRunRefSchema: z.ZodObject<{
    runner: z.ZodString;
    id: z.ZodString;
}, z.core.$strict>;
export type CheckRunRef = z.infer<typeof CheckRunRefSchema>;
/** What a listing is asked about. */
export declare const CheckTargetSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"change-request">;
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"revision">;
    repository: z.ZodObject<{
        url: z.ZodString;
    }, z.core.$strict>;
    revision: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"run">;
    repository: z.ZodObject<{
        url: z.ZodString;
    }, z.core.$strict>;
    revision: z.ZodString;
    run: z.ZodObject<{
        runner: z.ZodString;
        id: z.ZodString;
    }, z.core.$strict>;
    gate: z.ZodString;
    project: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "kind">;
export type CheckTarget = z.infer<typeof CheckTargetSchema>;
/** What `start` is asked to run: one named gate of a repository at one revision, once (the idempotency key makes a retry the same run). */
export declare const CheckStartRequestSchema: z.ZodObject<{
    repository: z.ZodObject<{
        url: z.ZodString;
    }, z.core.$strict>;
    revision: z.ZodString;
    gate: z.ZodString;
    project: z.ZodString;
    timeoutMinutes: z.ZodNumber;
    idempotencyKey: z.ZodString;
}, z.core.$strict>;
export type CheckStartRequest = z.infer<typeof CheckStartRequestSchema>;
/**
 * TE-E0 option A: what a runner knows about one run beyond its result: when it started and finished, which attempt it was (1 for the first run, 2 for a re-run: the evidence says "passed on run 2",
 * never a plain pass, and says nothing when the attempt is not known), and the run it belongs to (where its reports are). Every field is present only when the runner read it.
 */
export declare const CheckRunFactsSchema: z.ZodObject<{
    resolvedRevision: z.ZodOptional<z.ZodString>;
    startedAt: z.ZodOptional<z.ZodString>;
    completedAt: z.ZodOptional<z.ZodString>;
    attempt: z.ZodOptional<z.ZodNumber>;
    workflowRunId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CheckRunFacts = z.infer<typeof CheckRunFactsSchema>;
/** Where to look for a check's latest run: a commit (the base commit) or a branch's head (the main branch's latest run). */
export declare const CheckLookupSchema: z.ZodUnion<readonly [z.ZodObject<{
    revision: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    branch: z.ZodString;
}, z.core.$strict>]>;
export type CheckLookup = z.infer<typeof CheckLookupSchema>;
/** The latest run of a named check, with the commit it ran on. */
export declare const LatestCheckSchema: z.ZodObject<{
    revision: z.ZodString;
    check: z.ZodObject<{
        name: z.ZodString;
        state: z.ZodEnum<{
            pending: "pending";
            completed: "completed";
        }>;
        conclusion: z.ZodOptional<z.ZodEnum<{
            error: "error";
            success: "success";
            skipped: "skipped";
            timed_out: "timed_out";
            neutral: "neutral";
            stale: "stale";
            failure: "failure";
            cancelled: "cancelled";
            action_required: "action_required";
            startup_failure: "startup_failure";
        }>>;
        required: z.ZodBoolean;
        url: z.ZodString;
        runId: z.ZodOptional<z.ZodString>;
        source: z.ZodOptional<z.ZodString>;
        logReadable: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type LatestCheck = z.infer<typeof LatestCheckSchema>;
/** A check name a runner has seen reported, with the reporting app when there is one: what the setup screen lists for a customer to mark. */
export declare const SeenCheckSchema: z.ZodObject<{
    name: z.ZodString;
    source: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type SeenCheck = z.infer<typeof SeenCheckSchema>;
export interface CheckRunner {
    readonly kind: PluginKind;
    readonly capabilities: CheckRunnerCapabilities;
    /** The checks on a target. A runner that cannot list the kind of target it is given throws; it never answers an empty list for it. */
    listChecks(target: CheckTarget, scope: HostScope, budget?: ReadBudget): Promise<Check[]>;
    /** The tail of a run's log. Untrusted text: it reaches a model only inside a labelled block. Undefined when the log is gone. */
    logTail(target: CheckTarget, check: Check, scope: HostScope, budget?: ReadBudget): Promise<UntrustedText | undefined>;
    start?(request: CheckStartRequest, scope: HostScope): Promise<{
        run: CheckRunRef;
        check: Check;
    }>;
    /** Reads one started run again. */
    getRun?(target: Extract<CheckTarget, {
        kind: "run";
    }>, scope: HostScope): Promise<Check>;
    rerun?(target: CheckTarget, check: Check, scope: HostScope): Promise<void>;
    /** TE-E0 option A: the facts of one listed run (times, attempt). Undefined when the runner has none for it. */
    runFacts?(target: CheckTarget, check: Check, scope: HostScope, budget?: ReadBudget): Promise<CheckRunFacts | undefined>;
    /** TE-E0 option A: the latest run of a named check (and app, when `source` is given) at a commit or a branch's head. Undefined when there is none; a read that fails throws. */
    latestCheck?(repository: RepositoryRef, at: CheckLookup, check: {
        name: string;
        source?: string | undefined;
    }, scope: HostScope, budget?: ReadBudget): Promise<LatestCheck | undefined>;
    /**
     * TE-E0 option B: the per-test report files of one workflow run (`CheckRunFacts.workflowRunId`) made since `since` (the check run's start): `none` when the run has none, `unreadable` when one could not
     * be read whole, `ambiguous` when the run has more than one job (its artifacts cannot be told to be this check's). Report text only; never
     * logs or other artifacts.
     */
    reportFiles?(repository: RepositoryRef, workflowRunId: string, scope: HostScope, budget?: ReadBudget, options?: {
        since?: string;
    }): Promise<{
        kind: "read";
        files: Array<{
            name: string;
            text: string;
        }>;
    } | {
        kind: "none";
    } | {
        kind: "unreadable";
    } | {
        kind: "ambiguous";
    }>;
    /** TE-E0 option A, setup: the check names seen on recent change requests, for a customer to mark. `complete` is false when part could not be read: the list is then not everything seen. */
    seenChecks?(repository: RepositoryRef, scope: HostScope, budget?: ReadBudget): Promise<{
        checks: SeenCheck[];
        complete: boolean;
    }>;
}
