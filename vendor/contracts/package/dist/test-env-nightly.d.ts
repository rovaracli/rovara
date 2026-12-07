import { z } from "zod";
export declare const NIGHTLY_FAILED_MAX = 500;
export declare const NIGHTLY_FLAKY_MAX = 500;
export declare const NIGHTLY_SLOW_MAX = 20;
export declare const NIGHTLY_SOURCE = "agentx.test-env-nightly";
export declare const NightlyFireSchema: z.ZodObject<{
    source: z.ZodLiteral<"agentx.test-env-nightly">;
    orgId: z.ZodString;
    project: z.ZodString;
    scheduledAt: z.ZodString;
}, z.core.$strict>;
export type NightlyFire = z.infer<typeof NightlyFireSchema>;
/** The steps of a nightly run, in the Prove step words plus `pull` and `update`. The first seven are about the setup; `smoke` and `full_suite` are tests. */
export declare const NIGHTLY_STEP_WORDS: readonly ["pull", "update", "setup", "build", "boot", "mocks", "preprod_probe", "smoke", "full_suite"];
export type NightlyStepWord = (typeof NIGHTLY_STEP_WORDS)[number];
export declare const NIGHTLY_STEP_STATUSES: readonly ["passed", "failed", "skipped"];
/** Where the night's code and tools came from: a fresh setup, or the project's saved image (which the night then also checks). */
export declare const NIGHTLY_RAN_FROM: readonly ["fresh", "saved_image"];
export type NightlyRanFrom = (typeof NIGHTLY_RAN_FROM)[number];
/** What a run reports about itself for the health check. Strict and bounded; the broker decides what it means (`classifyNightlyHealth`), the worker's own words about it are never used. */
export declare const NightlyHealthReportSchema: z.ZodObject<{
    steps: z.ZodArray<z.ZodObject<{
        step: z.ZodEnum<{
            pull: "pull";
            setup: "setup";
            update: "update";
            build: "build";
            smoke: "smoke";
            boot: "boot";
            full_suite: "full_suite";
            mocks: "mocks";
            preprod_probe: "preprod_probe";
        }>;
        status: z.ZodEnum<{
            skipped: "skipped";
            failed: "failed";
            passed: "passed";
        }>;
    }, z.core.$strict>>;
    checks: z.ZodArray<z.ZodObject<{
        runsTests: z.ZodBoolean;
        started: z.ZodBoolean;
        timedOut: z.ZodBoolean;
        reportApproved: z.ZodBoolean;
        reportWritten: z.ZodBoolean;
        testsCollected: z.ZodNumber;
    }, z.core.$strict>>;
    tests: z.ZodObject<{
        total: z.ZodNumber;
        passed: z.ZodNumber;
        failures: z.ZodNumber;
        errors: z.ZodNumber;
        skipped: z.ZodNumber;
    }, z.core.$strict>;
    ranFrom: z.ZodOptional<z.ZodEnum<{
        fresh: "fresh";
        saved_image: "saved_image";
    }>>;
}, z.core.$strict>;
export type NightlyHealthReport = z.infer<typeof NightlyHealthReportSchema>;
/** What the broker keeps of the classification, beside the baseline (never inside it, so an older broker still reads the baseline). `cause` is one of the fixed cause words of the classifier. */
export declare const StoredNightlyHealthSchema: z.ZodObject<{
    class: z.ZodEnum<{
        environment: "environment";
        passed: "passed";
        tests: "tests";
        unclear: "unclear";
    }>;
    cause: z.ZodOptional<z.ZodString>;
    ranFrom: z.ZodEnum<{
        fresh: "fresh";
        saved_image: "saved_image";
    }>;
    setupProved: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type StoredNightlyHealth = z.infer<typeof StoredNightlyHealthSchema>;
export declare const NightlyResultSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    slotId: z.ZodString;
    envRevision: z.ZodNumber;
    branch: z.ZodString;
    headSha: z.ZodString;
    startedAt: z.ZodString;
    finishedAt: z.ZodString;
    durationMs: z.ZodNumber;
    tests: z.ZodObject<{
        total: z.ZodNumber;
        passed: z.ZodNumber;
        failed: z.ZodNumber;
        skipped: z.ZodNumber;
    }, z.core.$strict>;
    failed: z.ZodArray<z.ZodString>;
    flaky: z.ZodArray<z.ZodString>;
    coverageMapRef: z.ZodOptional<z.ZodString>;
    failedUnlisted: z.ZodOptional<z.ZodNumber>;
    coverageMapSkipped: z.ZodOptional<z.ZodLiteral<"too_large">>;
    slowest: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        durationMs: z.ZodNumber;
    }, z.core.$strict>>;
    health: z.ZodOptional<z.ZodObject<{
        steps: z.ZodArray<z.ZodObject<{
            step: z.ZodEnum<{
                pull: "pull";
                setup: "setup";
                update: "update";
                build: "build";
                smoke: "smoke";
                boot: "boot";
                full_suite: "full_suite";
                mocks: "mocks";
                preprod_probe: "preprod_probe";
            }>;
            status: z.ZodEnum<{
                skipped: "skipped";
                failed: "failed";
                passed: "passed";
            }>;
        }, z.core.$strict>>;
        checks: z.ZodArray<z.ZodObject<{
            runsTests: z.ZodBoolean;
            started: z.ZodBoolean;
            timedOut: z.ZodBoolean;
            reportApproved: z.ZodBoolean;
            reportWritten: z.ZodBoolean;
            testsCollected: z.ZodNumber;
        }, z.core.$strict>>;
        tests: z.ZodObject<{
            total: z.ZodNumber;
            passed: z.ZodNumber;
            failures: z.ZodNumber;
            errors: z.ZodNumber;
            skipped: z.ZodNumber;
        }, z.core.$strict>;
        ranFrom: z.ZodOptional<z.ZodEnum<{
            fresh: "fresh";
            saved_image: "saved_image";
        }>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type NightlyResult = z.infer<typeof NightlyResultSchema>;
/** What the broker keeps as "the baseline": the latest run's summary. `failedTruncated` is true when the failing set did not fit, and then no failure is excused. */
export declare const NightlyBaselineSchema: z.ZodObject<{
    recordedAt: z.ZodString;
    envRevision: z.ZodNumber;
    branch: z.ZodString;
    headSha: z.ZodString;
    finishedAt: z.ZodString;
    tests: z.ZodObject<{
        total: z.ZodNumber;
        passed: z.ZodNumber;
        failed: z.ZodNumber;
        skipped: z.ZodNumber;
    }, z.core.$strict>;
    failed: z.ZodArray<z.ZodString>;
    flaky: z.ZodArray<z.ZodString>;
    coverageMapRef: z.ZodOptional<z.ZodString>;
    coverageMapBuiltAt: z.ZodOptional<z.ZodString>;
    failedUnlisted: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type NightlyBaseline = z.infer<typeof NightlyBaselineSchema>;
/** Why a fire did not start a run (fixed words). */
export declare const NIGHTLY_SKIP_REASONS: readonly ["environment_missing", "nightly_off", "branch_changed", "no_merges", "head_unreadable", "still_running", "already_handled", "stale_fire", "budget", "ran_recently", "owner_unavailable", "workspace_limit", "automatic_cap", "branch_not_default", "registries_unsupported", "services_unsupported"];
export type NightlySkipReason = (typeof NIGHTLY_SKIP_REASONS)[number];
export declare const COVERAGE_MAP_FILES_MAX = 20000;
export declare const COVERAGE_MAP_BYTES_MAX: number;
/** Which tests touch each source file, from the nightly run (coverage.py dynamic contexts or the like). Test selection reads it; it is only ever as old as its `builtAt`. */
export declare const CoverageMapSchema: z.ZodObject<{
    builtAt: z.ZodString;
    files: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type CoverageMapData = z.infer<typeof CoverageMapSchema>;
