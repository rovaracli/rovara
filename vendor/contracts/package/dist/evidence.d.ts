import { z } from "zod";
import { type EvidenceTrustClass } from "./check-kinds.js";
import { type TolerantRead } from "./forward-reader.js";
/** What a check is for. The setup agent proposes it and the maintainer confirms it; a check with none is `other`. */
export declare const CHECK_KINDS: readonly ["test", "lint", "typecheck", "security", "migration", "build", "smoke", "other"];
export declare const CheckKindSchema: z.ZodEnum<{
    other: "other";
    build: "build";
    security: "security";
    test: "test";
    lint: "lint";
    typecheck: "typecheck";
    migration: "migration";
    smoke: "smoke";
}>;
export type CheckKind = z.infer<typeof CheckKindSchema>;
/** A check with no recorded kind is `other`. */
export declare function checkKindOf(kind: CheckKind | undefined): CheckKind;
/** Browser-safe copies of `CheckOutcomeSchema` and `CheckClassSchema` (checks.ts is Node-only); a contract test keeps them equal. */
export declare const EVIDENCE_CHECK_OUTCOMES: readonly ["passed", "failed", "timed_out", "unknown", "not_run"];
export declare const EVIDENCE_CHECK_CLASSES: readonly ["passing", "regression", "already_failing", "fixed", "failing_no_before", "not_rerun"];
/**
 * Retention classes, applied as an S3 lifecycle tag per artifact kind.
 * evidence-short: video and trace. evidence-std: screenshots, API samples, output tails. evidence-record: the pack itself as a class of record; the stored pack object is tagged evidence-std (it expires with the tails) and is deleted with them on erasure.
 */
export declare const EVIDENCE_RETENTION_CLASSES: readonly ["evidence-short", "evidence-std", "evidence-record"];
export declare const EvidenceRetentionClassSchema: z.ZodEnum<{
    "evidence-short": "evidence-short";
    "evidence-std": "evidence-std";
    "evidence-record": "evidence-record";
}>;
export type EvidenceRetentionClass = z.infer<typeof EvidenceRetentionClassSchema>;
export declare const EVIDENCE_ARTIFACT_KINDS: readonly ["jpeg", "webm", "trace_zip", "api_sample_json", "log_txt"];
export declare const EvidenceArtifactKindSchema: z.ZodEnum<{
    jpeg: "jpeg";
    webm: "webm";
    trace_zip: "trace_zip";
    api_sample_json: "api_sample_json";
    log_txt: "log_txt";
}>;
export type EvidenceArtifactKind = z.infer<typeof EvidenceArtifactKindSchema>;
/** The class each kind is kept under. */
export declare const EVIDENCE_ARTIFACT_RETENTION: Record<EvidenceArtifactKind, EvidenceRetentionClass>;
/** The most bytes one artifact of each kind may be; a ref that claims more is refused. */
export declare const EVIDENCE_ARTIFACT_MAX_BYTES: Record<EvidenceArtifactKind, number>;
/** The content type each kind is served with, and the magic bytes the store checks before it keeps one (hex). Plain text and JSON have no magic bytes: they are parsed. */
export declare const EVIDENCE_ARTIFACT_CONTENT_TYPES: Record<EvidenceArtifactKind, string>;
export declare const EVIDENCE_ARTIFACT_MAGIC: Partial<Record<EvidenceArtifactKind, string>>;
/** Days an artifact is kept, per class: the default and the range a company may set (where the install lets a company choose). Otherwise the defaults apply. */
export declare const EVIDENCE_RETENTION_DAYS: {
    readonly "evidence-short": {
        readonly default: 14;
        readonly min: 1;
        readonly max: 90;
    };
    readonly "evidence-std": {
        readonly default: 30;
        readonly min: 7;
        readonly max: 180;
    };
};
/** The days an artifact of `retentionClass` is kept, given a company setting (the default when there is none, and always inside the allowed range). `evidence-record` has no lifecycle rule of its own (the stored pack is tagged evidence-std): null. */
export declare function evidenceRetentionDays(retentionClass: EvidenceRetentionClass, configured?: number): number | null;
/**
 * The company's days as the infrastructure reads them. An install's recorded settings are text, so the value is JSON text (an object, as `cdk.json` writes it, is accepted too). Text that is not a JSON
 * object is an ERROR, never "use the defaults": a customer who asked for 60 days must not get 14 without being told. Values are checked one by one by `evidenceRetentionDays` (clamped to the range).
 */
export declare function evidenceRetentionSetting(value: unknown): Record<string, unknown> | undefined;
/** What may be RECORDED as the setting: only the two classes, each a whole number of days inside its allowed range (the infrastructure clamps; a record states what it means). */
export declare function evidenceRetentionSettingProblem(value: string): string | undefined;
/** What the pack holds about one stored artifact: never its bytes. */
export declare const ArtifactRefSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        jpeg: "jpeg";
        webm: "webm";
        trace_zip: "trace_zip";
        api_sample_json: "api_sample_json";
        log_txt: "log_txt";
    }>;
    sha256: z.ZodString;
    bytes: z.ZodNumber;
    retentionClass: z.ZodEnum<{
        "evidence-short": "evidence-short";
        "evidence-std": "evidence-std";
        "evidence-record": "evidence-record";
    }>;
}, z.core.$strict>;
export type ArtifactRef = z.infer<typeof ArtifactRefSchema>;
/**
 * What the task page gets for an artifact: the ref and the route that serves it (a 60-second presigned URL after a per-request access check), or why there is no route.
 * `href` is present exactly when `state` is `available`.
 */
export declare const ARTIFACT_LINK_STATES: readonly ["available", "expired", "withheld"];
export declare const EvidenceHrefSchema: z.ZodString;
export declare const ArtifactLinkSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        jpeg: "jpeg";
        webm: "webm";
        trace_zip: "trace_zip";
        api_sample_json: "api_sample_json";
        log_txt: "log_txt";
    }>;
    sha256: z.ZodString;
    bytes: z.ZodNumber;
    retentionClass: z.ZodEnum<{
        "evidence-short": "evidence-short";
        "evidence-std": "evidence-std";
        "evidence-record": "evidence-record";
    }>;
    state: z.ZodEnum<{
        expired: "expired";
        withheld: "withheld";
        available: "available";
    }>;
    href: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ArtifactLink = z.infer<typeof ArtifactLinkSchema>;
export declare const EVIDENCE_TIERS: readonly ["sandbox", "preview", "shared"];
export declare const EVIDENCE_SERVICE_MODES: readonly ["preprod", "mocked", "live-forbidden"];
export declare const EVIDENCE_ACCOUNT_KINDS: readonly ["run_scoped", "registered"];
export declare const EVIDENCE_SELECTION_METHODS: readonly ["coverage_map", "import_graph", "declared", "full"];
/** Why a video or a trace is not on the page (fixed words, never an error text). */
export declare const EVIDENCE_WITHHELD_REASONS: readonly ["account_not_run_scoped", "tier_not_allowed", "data_not_synthetic", "company_setting_off", "revocation_not_confirmed", "size_over_cap", "upload_failed"];
export type EvidenceWithheldReason = (typeof EVIDENCE_WITHHELD_REASONS)[number];
export declare const EVIDENCE_NOT_TESTED_KINDS: readonly ["claim", "scenario", "check", "mocked_service", "not_selected", "environment"];
export declare const EVIDENCE_FINDING_SEVERITIES: readonly ["critical", "high", "medium", "low", "info"];
export declare const EVIDENCE_TEST_STATUSES: readonly ["passed", "failed", "skipped", "errored"];
export declare const EVIDENCE_CHECKS_MAX = 64;
export declare const EVIDENCE_TEST_NAMES_MAX = 500;
export declare const EVIDENCE_NEW_TESTS_MAX = 100;
export declare const EVIDENCE_TEST_NAMES_TOTAL_MAX = 2000;
export declare const EVIDENCE_COVERAGE_FILES_MAX = 100;
export declare const EVIDENCE_UNCOVERED_LINES_MAX = 200;
export declare const EVIDENCE_FINDINGS_MAX = 100;
export declare const EVIDENCE_SCENARIOS_MAX = 64;
export declare const EVIDENCE_API_SAMPLES_MAX = 5;
export declare const EVIDENCE_STRIP_MAX = 6;
export declare const EVIDENCE_NOT_TESTED_MAX = 200;
export declare const EvidenceTestSchema: z.ZodObject<{
    name: z.ZodString;
    unlisted: z.ZodOptional<z.ZodLiteral<true>>;
    status: z.ZodEnum<{
        skipped: "skipped";
        failed: "failed";
        passed: "passed";
        errored: "errored";
    }>;
    proof: z.ZodOptional<z.ZodEnum<{
        proves_change: "proves_change";
        could_not_run_on_old: "could_not_run_on_old";
        does_not_prove: "does_not_prove";
        not_checked: "not_checked";
        not_applicable: "not_applicable";
    }>>;
    durationMs: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type EvidenceTest = z.infer<typeof EvidenceTestSchema>;
export declare const EvidenceFindingSchema: z.ZodObject<{
    ruleId: z.ZodString;
    severity: z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
        critical: "critical";
        info: "info";
    }>;
    path: z.ZodString;
    line: z.ZodNumber;
    message: z.ZodString;
}, z.core.$strict>;
export type EvidenceFinding = z.infer<typeof EvidenceFindingSchema>;
export declare const EVIDENCE_BACKING_KINDS: readonly ["local", "project_image", "emulated", "test_account", "vendor_test", "fake", "none"];
export type EvidenceBackingKind = (typeof EVIDENCE_BACKING_KINDS)[number];
/** The honesty labels of 2.4, by id. The BROKER computes the label from the pinned plan (`evidenceDependencyLabelFor`); a worker's own words never set it. */
export declare const EVIDENCE_DEPENDENCY_LABELS: readonly ["real", "real_project_image", "company_approved", "rovara_local_aws", "test_account", "vendor_test", "recorded_fake", "hand_written_fake", "rovara_made_fake", "faked_by_tests", "not_available"];
export type EvidenceDependencyLabel = (typeof EVIDENCE_DEPENDENCY_LABELS)[number];
/** The backing each label can belong to: a label that does not fit its backing is refused. */
export declare const EVIDENCE_DEPENDENCY_LABEL_BACKING: Record<EvidenceDependencyLabel, EvidenceBackingKind>;
/**
 * The trust class each label earns (O51; the nine labels stay as the detail under the owner's words). Real: real software, a project or company image, a test account, a vendor's test mode. Recorded: a recording of a real
 * answer (never Real, O11). Simulated: Rovara local AWS, the customer's own fakes, a test that fakes the dependency itself, and a dependency nothing answered (it says no more than "not the real thing"). Made by Rovara: a mock Rovara wrote.
 */
export declare const EVIDENCE_DEPENDENCY_LABEL_TRUST: Record<EvidenceDependencyLabel, EvidenceTrustClass>;
/** The trust class of a label. A label this build does not know is the weakest class (Simulated), never Real: a newer writer's better word is not trusted by an older reader. */
export declare function trustClassOf(label: string): EvidenceTrustClass;
/**
 * The trust class of a dependency row: the class its label earns, except that a row whose fake made up ANY answer is Made by Rovara, whatever else answered (DECISIONS 169 and 155(b): made-up answers are labelled
 * "Made by Rovara" and never count toward the proof). Fail closed on an unknown count: a count that is not a whole number is read as some, and so is a fake that may make up answers (`pinned.makesUpAnswers`, the
 * pinned backing's `schema_synth`) whose ledger was not read (no `usage`), unless the count was read as 0. A caller that does not know the pinned fake gets today's reading. The row's words are unchanged.
 */
export declare function evidenceDependencyTrustClass(row: {
    label: string;
    madeUpAnswers?: number | undefined;
    usage?: unknown;
}, pinned?: {
    makesUpAnswers?: boolean | undefined;
}): EvidenceTrustClass;
/** The fixed words of each label. `company_approved` is completed with the service by `evidenceDependencyLabelWords`; a fake that made up answers adds "(+N made-up answers)" there too. */
export declare const EVIDENCE_DEPENDENCY_LABEL_WORDS: Record<EvidenceDependencyLabel, string>;
/** Why a run used the fallback (a fake, or nothing) in place of the dependency's backing. Fixed words, never an error text. */
export declare const EVIDENCE_FALLBACK_REASONS: readonly ["test_account_unreachable", "test_account_expired", "test_account_busy", "did_not_start"];
export type EvidenceFallbackReason = (typeof EVIDENCE_FALLBACK_REASONS)[number];
export declare const EVIDENCE_FALLBACK_REASON_WORDS: Record<EvidenceFallbackReason, string>;
export declare const EVIDENCE_DEPENDENCIES_MAX = 24;
/** The label a pinned backing earns. A fake of unknown origin is "hand-written", the less trusted of the two words; a fake Rovara made is "made by Rovara" even when it was recorded (never the better word). */
export declare function evidenceDependencyLabelFor(input: {
    backing: "local";
    substituteImage?: boolean;
} | {
    backing: "project_image";
} | {
    backing: "emulated";
} | {
    backing: "test_account";
} | {
    backing: "vendor_test";
} | {
    backing: "fake";
    recorded: boolean;
    madeByRovara?: boolean;
} | {
    backing: "none";
    fakedByTests: boolean;
}): EvidenceDependencyLabel;
/** The words of a label: "company-approved <service> image" names its service (owner Q9), and a fake that made up answers says how many. */
export declare function evidenceDependencyLabelWords(label: EvidenceDependencyLabel, service: string, madeUpAnswers?: number): string;
export declare const EvidenceDependencySchema: z.ZodObject<{
    name: z.ZodString;
    backing: z.ZodEnum<{
        none: "none";
        local: "local";
        project_image: "project_image";
        emulated: "emulated";
        test_account: "test_account";
        vendor_test: "vendor_test";
        fake: "fake";
    }>;
    label: z.ZodEnum<{
        real: "real";
        not_available: "not_available";
        test_account: "test_account";
        vendor_test: "vendor_test";
        real_project_image: "real_project_image";
        company_approved: "company_approved";
        rovara_local_aws: "rovara_local_aws";
        recorded_fake: "recorded_fake";
        hand_written_fake: "hand_written_fake";
        rovara_made_fake: "rovara_made_fake";
        faked_by_tests: "faked_by_tests";
    }>;
    imageDigest: z.ZodOptional<z.ZodString>;
    fixtureRevision: z.ZodOptional<z.ZodNumber>;
    recordedAt: z.ZodOptional<z.ZodString>;
    approvedAt: z.ZodOptional<z.ZodString>;
    mockSpecResult: z.ZodOptional<z.ZodEnum<{
        matches: "matches";
        mismatch: "mismatch";
        no_spec: "no_spec";
    }>>;
    mockSpecVendor: z.ZodOptional<z.ZodEnum<{
        github: "github";
        stripe: "stripe";
    }>>;
    madeUpAnswers: z.ZodOptional<z.ZodNumber>;
    testsNotRun: z.ZodOptional<z.ZodNumber>;
    fellBack: z.ZodOptional<z.ZodObject<{
        from: z.ZodEnum<{
            local: "local";
            project_image: "project_image";
            emulated: "emulated";
            test_account: "test_account";
            vendor_test: "vendor_test";
        }>;
        reason: z.ZodEnum<{
            test_account_unreachable: "test_account_unreachable";
            test_account_expired: "test_account_expired";
            test_account_busy: "test_account_busy";
            did_not_start: "did_not_start";
        }>;
    }, z.core.$strict>>;
    startedMs: z.ZodOptional<z.ZodNumber>;
    usage: z.ZodOptional<z.ZodObject<{
        requests: z.ZodNumber;
        unmatched: z.ZodNumber;
        faults: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvidenceDependency = z.infer<typeof EvidenceDependencySchema>;
export declare const EvidenceEnvironmentSchema: z.ZodObject<{
    tier: z.ZodEnum<{
        sandbox: "sandbox";
        preview: "preview";
        shared: "shared";
    }>;
    envRevision: z.ZodNumber;
    services: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        mode: z.ZodEnum<{
            preprod: "preprod";
            mocked: "mocked";
            "live-forbidden": "live-forbidden";
        }>;
        fixtureRevision: z.ZodOptional<z.ZodNumber>;
        schemaVersion: z.ZodOptional<z.ZodNumber>;
        recordedAt: z.ZodOptional<z.ZodString>;
        unrecordedAnswered: z.ZodOptional<z.ZodNumber>;
        newAnswers: z.ZodOptional<z.ZodNumber>;
        newAnswersDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        backing: z.ZodEnum<{
            none: "none";
            local: "local";
            project_image: "project_image";
            emulated: "emulated";
            test_account: "test_account";
            vendor_test: "vendor_test";
            fake: "fake";
        }>;
        label: z.ZodEnum<{
            real: "real";
            not_available: "not_available";
            test_account: "test_account";
            vendor_test: "vendor_test";
            real_project_image: "real_project_image";
            company_approved: "company_approved";
            rovara_local_aws: "rovara_local_aws";
            recorded_fake: "recorded_fake";
            hand_written_fake: "hand_written_fake";
            rovara_made_fake: "rovara_made_fake";
            faked_by_tests: "faked_by_tests";
        }>;
        imageDigest: z.ZodOptional<z.ZodString>;
        fixtureRevision: z.ZodOptional<z.ZodNumber>;
        recordedAt: z.ZodOptional<z.ZodString>;
        approvedAt: z.ZodOptional<z.ZodString>;
        mockSpecResult: z.ZodOptional<z.ZodEnum<{
            matches: "matches";
            mismatch: "mismatch";
            no_spec: "no_spec";
        }>>;
        mockSpecVendor: z.ZodOptional<z.ZodEnum<{
            github: "github";
            stripe: "stripe";
        }>>;
        madeUpAnswers: z.ZodOptional<z.ZodNumber>;
        testsNotRun: z.ZodOptional<z.ZodNumber>;
        fellBack: z.ZodOptional<z.ZodObject<{
            from: z.ZodEnum<{
                local: "local";
                project_image: "project_image";
                emulated: "emulated";
                test_account: "test_account";
                vendor_test: "vendor_test";
            }>;
            reason: z.ZodEnum<{
                test_account_unreachable: "test_account_unreachable";
                test_account_expired: "test_account_expired";
                test_account_busy: "test_account_busy";
                did_not_start: "did_not_start";
            }>;
        }, z.core.$strict>>;
        startedMs: z.ZodOptional<z.ZodNumber>;
        usage: z.ZodOptional<z.ZodObject<{
            requests: z.ZodNumber;
            unmatched: z.ZodNumber;
            faults: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    data: z.ZodLiteral<"synthetic">;
    accounts: z.ZodArray<z.ZodObject<{
        profileId: z.ZodString;
        kind: z.ZodEnum<{
            run_scoped: "run_scoped";
            registered: "registered";
        }>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvidenceEnvironment = z.infer<typeof EvidenceEnvironmentSchema>;
export declare const EvidenceNotTestedSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        check: "check";
        environment: "environment";
        claim: "claim";
        scenario: "scenario";
        mocked_service: "mocked_service";
        not_selected: "not_selected";
    }>;
    id: z.ZodString;
    text: z.ZodString;
    reason: z.ZodString;
}, z.core.$strict>;
export type EvidenceNotTested = z.infer<typeof EvidenceNotTestedSchema>;
/** What the WRITER builds and the worker's raw file holds: strict. */
export declare const EvidenceChecksTestsSchema: z.ZodObject<{
    total: z.ZodNumber;
    passed: z.ZodNumber;
    failed: z.ZodNumber;
    skipped: z.ZodNumber;
    errored: z.ZodNumber;
    skippedBefore: z.ZodOptional<z.ZodNumber>;
    skippedAfter: z.ZodOptional<z.ZodNumber>;
    absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
    absentOnNewCount: z.ZodOptional<z.ZodNumber>;
    flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
    flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
    names: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        unlisted: z.ZodOptional<z.ZodLiteral<true>>;
        status: z.ZodEnum<{
            skipped: "skipped";
            failed: "failed";
            passed: "passed";
            errored: "errored";
        }>;
        proof: z.ZodOptional<z.ZodEnum<{
            proves_change: "proves_change";
            could_not_run_on_old: "could_not_run_on_old";
            does_not_prove: "does_not_prove";
            not_checked: "not_checked";
            not_applicable: "not_applicable";
        }>>;
        durationMs: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    newTests: z.ZodArray<z.ZodString>;
    failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
        testId: z.ZodString;
        cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"change">;
            paths: z.ZodArray<z.ZodString>;
            pathsCount: z.ZodNumber;
            commit: z.ZodOptional<z.ZodString>;
            basis: z.ZodArray<z.ZodEnum<{
                named_in_failure: "named_in_failure";
                own_test_file: "own_test_file";
            }>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"unknown">;
            reason: z.ZodEnum<{
                no_failure_details: "no_failure_details";
                no_changed_file_named: "no_changed_file_named";
                weak_evidence: "weak_evidence";
                several_changes: "several_changes";
            }>;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>>>;
}, z.core.$strict>;
/**
 * What a v1 pack's READERS parse: the same fields, plus two optional ones a later writer sets (TE-B3: `absentOnNew`, the test ids that ran on the original code and are not in this code's report, at most `ABSENT_ON_NEW_MAX`,
 * and `absentOnNewCount`, how many there are in all), and a key it does not know is dropped instead of refusing the whole pack. Readers ship before writers: a writer may add a part to `tests` once every reader has this schema.
 */
export declare const EvidenceChecksTestsReadSchema: z.ZodObject<{
    absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
    absentOnNewCount: z.ZodOptional<z.ZodNumber>;
    total: z.ZodNumber;
    passed: z.ZodNumber;
    failed: z.ZodNumber;
    skipped: z.ZodNumber;
    errored: z.ZodNumber;
    skippedBefore: z.ZodOptional<z.ZodNumber>;
    skippedAfter: z.ZodOptional<z.ZodNumber>;
    flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
    flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
    names: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        unlisted: z.ZodOptional<z.ZodLiteral<true>>;
        status: z.ZodEnum<{
            skipped: "skipped";
            failed: "failed";
            passed: "passed";
            errored: "errored";
        }>;
        proof: z.ZodOptional<z.ZodEnum<{
            proves_change: "proves_change";
            could_not_run_on_old: "could_not_run_on_old";
            does_not_prove: "does_not_prove";
            not_checked: "not_checked";
            not_applicable: "not_applicable";
        }>>;
        durationMs: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    newTests: z.ZodArray<z.ZodString>;
    failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
        testId: z.ZodString;
        cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"change">;
            paths: z.ZodArray<z.ZodString>;
            pathsCount: z.ZodNumber;
            commit: z.ZodOptional<z.ZodString>;
            basis: z.ZodArray<z.ZodEnum<{
                named_in_failure: "named_in_failure";
                own_test_file: "own_test_file";
            }>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"unknown">;
            reason: z.ZodEnum<{
                no_failure_details: "no_failure_details";
                no_changed_file_named: "no_changed_file_named";
                weak_evidence: "weak_evidence";
                several_changes: "several_changes";
            }>;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>>>;
}, z.core.$strip>;
export declare const EvidenceCoverageSchema: z.ZodObject<{
    linesChanged: z.ZodNumber;
    linesCovered: z.ZodNumber;
    files: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        uncovered: z.ZodArray<z.ZodNumber>;
    }, z.core.$strict>>;
    unlistedFiles: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const EvidenceFindingsSchema: z.ZodObject<{
    tool: z.ZodString;
    newCount: z.ZodNumber;
    bySeverity: z.ZodObject<{
        critical: z.ZodNumber;
        high: z.ZodNumber;
        medium: z.ZodNumber;
        low: z.ZodNumber;
        info: z.ZodNumber;
    }, z.core.$strict>;
    items: z.ZodArray<z.ZodObject<{
        ruleId: z.ZodString;
        severity: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
            critical: "critical";
            info: "info";
        }>;
        path: z.ZodString;
        line: z.ZodNumber;
        message: z.ZodString;
    }, z.core.$strict>>;
    unverified: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const EvidenceMigrationsSchema: z.ZodObject<{
    applied: z.ZodArray<z.ZodString>;
    rolledBack: z.ZodNullable<z.ZodBoolean>;
    schemaChanges: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export declare const EvidenceSelectionSchema: z.ZodObject<{
    method: z.ZodEnum<{
        full: "full";
        coverage_map: "coverage_map";
        import_graph: "import_graph";
        declared: "declared";
    }>;
    selected: z.ZodNumber;
    total: z.ZodNumber;
    mapAgeHours: z.ZodOptional<z.ZodNumber>;
    fallbackReason: z.ZodOptional<z.ZodEnum<{
        full_suite_on_path: "full_suite_on_path";
        map_missing: "map_missing";
        map_stale: "map_stale";
        unknown_file: "unknown_file";
        over_selected: "over_selected";
        no_template: "no_template";
    }>>;
    lastFullRun: z.ZodOptional<z.ZodObject<{
        at: z.ZodString;
        status: z.ZodEnum<{
            failed: "failed";
            passed: "passed";
        }>;
        passed: z.ZodNumber;
        total: z.ZodNumber;
        flaky: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare function evidencePackShape<A extends z.ZodType>(artifact: A, reader?: boolean): z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    environment: z.ZodObject<{
        tier: z.ZodEnum<{
            sandbox: "sandbox";
            preview: "preview";
            shared: "shared";
        }>;
        envRevision: z.ZodNumber;
        services: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            mode: z.ZodEnum<{
                preprod: "preprod";
                mocked: "mocked";
                "live-forbidden": "live-forbidden";
            }>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            schemaVersion: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            unrecordedAnswered: z.ZodOptional<z.ZodNumber>;
            newAnswers: z.ZodOptional<z.ZodNumber>;
            newAnswersDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            backing: z.ZodEnum<{
                none: "none";
                local: "local";
                project_image: "project_image";
                emulated: "emulated";
                test_account: "test_account";
                vendor_test: "vendor_test";
                fake: "fake";
            }>;
            label: z.ZodEnum<{
                real: "real";
                not_available: "not_available";
                test_account: "test_account";
                vendor_test: "vendor_test";
                real_project_image: "real_project_image";
                company_approved: "company_approved";
                rovara_local_aws: "rovara_local_aws";
                recorded_fake: "recorded_fake";
                hand_written_fake: "hand_written_fake";
                rovara_made_fake: "rovara_made_fake";
                faked_by_tests: "faked_by_tests";
            }>;
            imageDigest: z.ZodOptional<z.ZodString>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            approvedAt: z.ZodOptional<z.ZodString>;
            mockSpecResult: z.ZodOptional<z.ZodEnum<{
                matches: "matches";
                mismatch: "mismatch";
                no_spec: "no_spec";
            }>>;
            mockSpecVendor: z.ZodOptional<z.ZodEnum<{
                github: "github";
                stripe: "stripe";
            }>>;
            madeUpAnswers: z.ZodOptional<z.ZodNumber>;
            testsNotRun: z.ZodOptional<z.ZodNumber>;
            fellBack: z.ZodOptional<z.ZodObject<{
                from: z.ZodEnum<{
                    local: "local";
                    project_image: "project_image";
                    emulated: "emulated";
                    test_account: "test_account";
                    vendor_test: "vendor_test";
                }>;
                reason: z.ZodEnum<{
                    test_account_unreachable: "test_account_unreachable";
                    test_account_expired: "test_account_expired";
                    test_account_busy: "test_account_busy";
                    did_not_start: "did_not_start";
                }>;
            }, z.core.$strict>>;
            startedMs: z.ZodOptional<z.ZodNumber>;
            usage: z.ZodOptional<z.ZodObject<{
                requests: z.ZodNumber;
                unmatched: z.ZodNumber;
                faults: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        data: z.ZodLiteral<"synthetic">;
        accounts: z.ZodArray<z.ZodObject<{
            profileId: z.ZodString;
            kind: z.ZodEnum<{
                run_scoped: "run_scoped";
                registered: "registered";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    checks: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        kind: z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>;
        label: z.ZodString;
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
        durationMs: z.ZodNumber;
        exitCode: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        tests: z.ZodOptional<z.ZodObject<{
            total: z.ZodNumber;
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            skipped: z.ZodNumber;
            errored: z.ZodNumber;
            skippedBefore: z.ZodOptional<z.ZodNumber>;
            skippedAfter: z.ZodOptional<z.ZodNumber>;
            absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
            absentOnNewCount: z.ZodOptional<z.ZodNumber>;
            flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
            flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
            names: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                unlisted: z.ZodOptional<z.ZodLiteral<true>>;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                    errored: "errored";
                }>;
                proof: z.ZodOptional<z.ZodEnum<{
                    proves_change: "proves_change";
                    could_not_run_on_old: "could_not_run_on_old";
                    does_not_prove: "does_not_prove";
                    not_checked: "not_checked";
                    not_applicable: "not_applicable";
                }>>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            newTests: z.ZodArray<z.ZodString>;
            failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
                testId: z.ZodString;
                cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"change">;
                    paths: z.ZodArray<z.ZodString>;
                    pathsCount: z.ZodNumber;
                    commit: z.ZodOptional<z.ZodString>;
                    basis: z.ZodArray<z.ZodEnum<{
                        named_in_failure: "named_in_failure";
                        own_test_file: "own_test_file";
                    }>>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"unknown">;
                    reason: z.ZodEnum<{
                        no_failure_details: "no_failure_details";
                        no_changed_file_named: "no_changed_file_named";
                        weak_evidence: "weak_evidence";
                        several_changes: "several_changes";
                    }>;
                }, z.core.$strict>], "kind">;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        coverage: z.ZodOptional<z.ZodObject<{
            linesChanged: z.ZodNumber;
            linesCovered: z.ZodNumber;
            files: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                uncovered: z.ZodArray<z.ZodNumber>;
            }, z.core.$strict>>;
            unlistedFiles: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        findings: z.ZodOptional<z.ZodObject<{
            tool: z.ZodString;
            newCount: z.ZodNumber;
            bySeverity: z.ZodObject<{
                critical: z.ZodNumber;
                high: z.ZodNumber;
                medium: z.ZodNumber;
                low: z.ZodNumber;
                info: z.ZodNumber;
            }, z.core.$strict>;
            items: z.ZodArray<z.ZodObject<{
                ruleId: z.ZodString;
                severity: z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                    critical: "critical";
                    info: "info";
                }>;
                path: z.ZodString;
                line: z.ZodNumber;
                message: z.ZodString;
            }, z.core.$strict>>;
            unverified: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        migrations: z.ZodOptional<z.ZodObject<{
            applied: z.ZodArray<z.ZodString>;
            rolledBack: z.ZodNullable<z.ZodBoolean>;
            schemaChanges: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        outputTailRef: z.ZodOptional<A>;
    }, z.core.$strict>>;
    selection: z.ZodObject<{
        method: z.ZodEnum<{
            full: "full";
            coverage_map: "coverage_map";
            import_graph: "import_graph";
            declared: "declared";
        }>;
        selected: z.ZodNumber;
        total: z.ZodNumber;
        mapAgeHours: z.ZodOptional<z.ZodNumber>;
        fallbackReason: z.ZodOptional<z.ZodEnum<{
            full_suite_on_path: "full_suite_on_path";
            map_missing: "map_missing";
            map_stale: "map_stale";
            unknown_file: "unknown_file";
            over_selected: "over_selected";
            no_template: "no_template";
        }>>;
        lastFullRun: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            status: z.ZodEnum<{
                failed: "failed";
                passed: "passed";
            }>;
            passed: z.ZodNumber;
            total: z.ZodNumber;
            flaky: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    api: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        samples: z.ZodArray<A>;
        diff: z.ZodEnum<{
            none: "none";
            changed: "changed";
            no_baseline: "no_baseline";
        }>;
        changedPaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    browser: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        strip: z.ZodObject<{
            before: z.ZodArray<A>;
            after: z.ZodArray<A>;
        }, z.core.$strict>;
        video: z.ZodOptional<A>;
        trace: z.ZodOptional<A>;
        consoleErrors: z.ZodOptional<z.ZodNumber>;
        withheld: z.ZodOptional<z.ZodArray<z.ZodObject<{
            artifact: z.ZodEnum<{
                trace: "trace";
                video: "video";
            }>;
            reason: z.ZodEnum<{
                account_not_run_scoped: "account_not_run_scoped";
                tier_not_allowed: "tier_not_allowed";
                data_not_synthetic: "data_not_synthetic";
                company_setting_off: "company_setting_off";
                revocation_not_confirmed: "revocation_not_confirmed";
                size_over_cap: "size_over_cap";
                upload_failed: "upload_failed";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    notTested: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            check: "check";
            environment: "environment";
            claim: "claim";
            scenario: "scenario";
            mocked_service: "mocked_service";
            not_selected: "not_selected";
        }>;
        id: z.ZodString;
        text: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** What the broker builds from the worker's raw parts and keeps in the artifact store, next to the task's evidence (tagged evidence-std; see rovara-code/evidence-keep.ts). */
export declare const EvidencePackSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    environment: z.ZodObject<{
        tier: z.ZodEnum<{
            sandbox: "sandbox";
            preview: "preview";
            shared: "shared";
        }>;
        envRevision: z.ZodNumber;
        services: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            mode: z.ZodEnum<{
                preprod: "preprod";
                mocked: "mocked";
                "live-forbidden": "live-forbidden";
            }>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            schemaVersion: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            unrecordedAnswered: z.ZodOptional<z.ZodNumber>;
            newAnswers: z.ZodOptional<z.ZodNumber>;
            newAnswersDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            backing: z.ZodEnum<{
                none: "none";
                local: "local";
                project_image: "project_image";
                emulated: "emulated";
                test_account: "test_account";
                vendor_test: "vendor_test";
                fake: "fake";
            }>;
            label: z.ZodEnum<{
                real: "real";
                not_available: "not_available";
                test_account: "test_account";
                vendor_test: "vendor_test";
                real_project_image: "real_project_image";
                company_approved: "company_approved";
                rovara_local_aws: "rovara_local_aws";
                recorded_fake: "recorded_fake";
                hand_written_fake: "hand_written_fake";
                rovara_made_fake: "rovara_made_fake";
                faked_by_tests: "faked_by_tests";
            }>;
            imageDigest: z.ZodOptional<z.ZodString>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            approvedAt: z.ZodOptional<z.ZodString>;
            mockSpecResult: z.ZodOptional<z.ZodEnum<{
                matches: "matches";
                mismatch: "mismatch";
                no_spec: "no_spec";
            }>>;
            mockSpecVendor: z.ZodOptional<z.ZodEnum<{
                github: "github";
                stripe: "stripe";
            }>>;
            madeUpAnswers: z.ZodOptional<z.ZodNumber>;
            testsNotRun: z.ZodOptional<z.ZodNumber>;
            fellBack: z.ZodOptional<z.ZodObject<{
                from: z.ZodEnum<{
                    local: "local";
                    project_image: "project_image";
                    emulated: "emulated";
                    test_account: "test_account";
                    vendor_test: "vendor_test";
                }>;
                reason: z.ZodEnum<{
                    test_account_unreachable: "test_account_unreachable";
                    test_account_expired: "test_account_expired";
                    test_account_busy: "test_account_busy";
                    did_not_start: "did_not_start";
                }>;
            }, z.core.$strict>>;
            startedMs: z.ZodOptional<z.ZodNumber>;
            usage: z.ZodOptional<z.ZodObject<{
                requests: z.ZodNumber;
                unmatched: z.ZodNumber;
                faults: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        data: z.ZodLiteral<"synthetic">;
        accounts: z.ZodArray<z.ZodObject<{
            profileId: z.ZodString;
            kind: z.ZodEnum<{
                run_scoped: "run_scoped";
                registered: "registered";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    checks: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        kind: z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>;
        label: z.ZodString;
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
        durationMs: z.ZodNumber;
        exitCode: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        tests: z.ZodOptional<z.ZodObject<{
            total: z.ZodNumber;
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            skipped: z.ZodNumber;
            errored: z.ZodNumber;
            skippedBefore: z.ZodOptional<z.ZodNumber>;
            skippedAfter: z.ZodOptional<z.ZodNumber>;
            absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
            absentOnNewCount: z.ZodOptional<z.ZodNumber>;
            flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
            flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
            names: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                unlisted: z.ZodOptional<z.ZodLiteral<true>>;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                    errored: "errored";
                }>;
                proof: z.ZodOptional<z.ZodEnum<{
                    proves_change: "proves_change";
                    could_not_run_on_old: "could_not_run_on_old";
                    does_not_prove: "does_not_prove";
                    not_checked: "not_checked";
                    not_applicable: "not_applicable";
                }>>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            newTests: z.ZodArray<z.ZodString>;
            failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
                testId: z.ZodString;
                cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"change">;
                    paths: z.ZodArray<z.ZodString>;
                    pathsCount: z.ZodNumber;
                    commit: z.ZodOptional<z.ZodString>;
                    basis: z.ZodArray<z.ZodEnum<{
                        named_in_failure: "named_in_failure";
                        own_test_file: "own_test_file";
                    }>>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"unknown">;
                    reason: z.ZodEnum<{
                        no_failure_details: "no_failure_details";
                        no_changed_file_named: "no_changed_file_named";
                        weak_evidence: "weak_evidence";
                        several_changes: "several_changes";
                    }>;
                }, z.core.$strict>], "kind">;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        coverage: z.ZodOptional<z.ZodObject<{
            linesChanged: z.ZodNumber;
            linesCovered: z.ZodNumber;
            files: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                uncovered: z.ZodArray<z.ZodNumber>;
            }, z.core.$strict>>;
            unlistedFiles: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        findings: z.ZodOptional<z.ZodObject<{
            tool: z.ZodString;
            newCount: z.ZodNumber;
            bySeverity: z.ZodObject<{
                critical: z.ZodNumber;
                high: z.ZodNumber;
                medium: z.ZodNumber;
                low: z.ZodNumber;
                info: z.ZodNumber;
            }, z.core.$strict>;
            items: z.ZodArray<z.ZodObject<{
                ruleId: z.ZodString;
                severity: z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                    critical: "critical";
                    info: "info";
                }>;
                path: z.ZodString;
                line: z.ZodNumber;
                message: z.ZodString;
            }, z.core.$strict>>;
            unverified: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        migrations: z.ZodOptional<z.ZodObject<{
            applied: z.ZodArray<z.ZodString>;
            rolledBack: z.ZodNullable<z.ZodBoolean>;
            schemaChanges: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        outputTailRef: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    selection: z.ZodObject<{
        method: z.ZodEnum<{
            full: "full";
            coverage_map: "coverage_map";
            import_graph: "import_graph";
            declared: "declared";
        }>;
        selected: z.ZodNumber;
        total: z.ZodNumber;
        mapAgeHours: z.ZodOptional<z.ZodNumber>;
        fallbackReason: z.ZodOptional<z.ZodEnum<{
            full_suite_on_path: "full_suite_on_path";
            map_missing: "map_missing";
            map_stale: "map_stale";
            unknown_file: "unknown_file";
            over_selected: "over_selected";
            no_template: "no_template";
        }>>;
        lastFullRun: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            status: z.ZodEnum<{
                failed: "failed";
                passed: "passed";
            }>;
            passed: z.ZodNumber;
            total: z.ZodNumber;
            flaky: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    api: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        samples: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        diff: z.ZodEnum<{
            none: "none";
            changed: "changed";
            no_baseline: "no_baseline";
        }>;
        changedPaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    browser: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        strip: z.ZodObject<{
            before: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
            after: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        video: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        trace: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        consoleErrors: z.ZodOptional<z.ZodNumber>;
        withheld: z.ZodOptional<z.ZodArray<z.ZodObject<{
            artifact: z.ZodEnum<{
                trace: "trace";
                video: "video";
            }>;
            reason: z.ZodEnum<{
                account_not_run_scoped: "account_not_run_scoped";
                tier_not_allowed: "tier_not_allowed";
                data_not_synthetic: "data_not_synthetic";
                company_setting_off: "company_setting_off";
                revocation_not_confirmed: "revocation_not_confirmed";
                size_over_cap: "size_over_cap";
                upload_failed: "upload_failed";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    notTested: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            check: "check";
            environment: "environment";
            claim: "claim";
            scenario: "scenario";
            mocked_service: "mocked_service";
            not_selected: "not_selected";
        }>;
        id: z.ZodString;
        text: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** The same pack as a READER parses it: the `tests` part of a check ignores a key it does not know and accepts TE-B3's two optional ones. The writer keeps `EvidencePackSchema`. */
export declare const EvidencePackReadSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    environment: z.ZodObject<{
        tier: z.ZodEnum<{
            sandbox: "sandbox";
            preview: "preview";
            shared: "shared";
        }>;
        envRevision: z.ZodNumber;
        services: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            mode: z.ZodEnum<{
                preprod: "preprod";
                mocked: "mocked";
                "live-forbidden": "live-forbidden";
            }>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            schemaVersion: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            unrecordedAnswered: z.ZodOptional<z.ZodNumber>;
            newAnswers: z.ZodOptional<z.ZodNumber>;
            newAnswersDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            backing: z.ZodEnum<{
                none: "none";
                local: "local";
                project_image: "project_image";
                emulated: "emulated";
                test_account: "test_account";
                vendor_test: "vendor_test";
                fake: "fake";
            }>;
            label: z.ZodEnum<{
                real: "real";
                not_available: "not_available";
                test_account: "test_account";
                vendor_test: "vendor_test";
                real_project_image: "real_project_image";
                company_approved: "company_approved";
                rovara_local_aws: "rovara_local_aws";
                recorded_fake: "recorded_fake";
                hand_written_fake: "hand_written_fake";
                rovara_made_fake: "rovara_made_fake";
                faked_by_tests: "faked_by_tests";
            }>;
            imageDigest: z.ZodOptional<z.ZodString>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            approvedAt: z.ZodOptional<z.ZodString>;
            mockSpecResult: z.ZodOptional<z.ZodEnum<{
                matches: "matches";
                mismatch: "mismatch";
                no_spec: "no_spec";
            }>>;
            mockSpecVendor: z.ZodOptional<z.ZodEnum<{
                github: "github";
                stripe: "stripe";
            }>>;
            madeUpAnswers: z.ZodOptional<z.ZodNumber>;
            testsNotRun: z.ZodOptional<z.ZodNumber>;
            fellBack: z.ZodOptional<z.ZodObject<{
                from: z.ZodEnum<{
                    local: "local";
                    project_image: "project_image";
                    emulated: "emulated";
                    test_account: "test_account";
                    vendor_test: "vendor_test";
                }>;
                reason: z.ZodEnum<{
                    test_account_unreachable: "test_account_unreachable";
                    test_account_expired: "test_account_expired";
                    test_account_busy: "test_account_busy";
                    did_not_start: "did_not_start";
                }>;
            }, z.core.$strict>>;
            startedMs: z.ZodOptional<z.ZodNumber>;
            usage: z.ZodOptional<z.ZodObject<{
                requests: z.ZodNumber;
                unmatched: z.ZodNumber;
                faults: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        data: z.ZodLiteral<"synthetic">;
        accounts: z.ZodArray<z.ZodObject<{
            profileId: z.ZodString;
            kind: z.ZodEnum<{
                run_scoped: "run_scoped";
                registered: "registered";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    checks: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        kind: z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>;
        label: z.ZodString;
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
        durationMs: z.ZodNumber;
        exitCode: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        tests: z.ZodOptional<z.ZodObject<{
            total: z.ZodNumber;
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            skipped: z.ZodNumber;
            errored: z.ZodNumber;
            skippedBefore: z.ZodOptional<z.ZodNumber>;
            skippedAfter: z.ZodOptional<z.ZodNumber>;
            absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
            absentOnNewCount: z.ZodOptional<z.ZodNumber>;
            flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
            flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
            names: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                unlisted: z.ZodOptional<z.ZodLiteral<true>>;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                    errored: "errored";
                }>;
                proof: z.ZodOptional<z.ZodEnum<{
                    proves_change: "proves_change";
                    could_not_run_on_old: "could_not_run_on_old";
                    does_not_prove: "does_not_prove";
                    not_checked: "not_checked";
                    not_applicable: "not_applicable";
                }>>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            newTests: z.ZodArray<z.ZodString>;
            failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
                testId: z.ZodString;
                cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"change">;
                    paths: z.ZodArray<z.ZodString>;
                    pathsCount: z.ZodNumber;
                    commit: z.ZodOptional<z.ZodString>;
                    basis: z.ZodArray<z.ZodEnum<{
                        named_in_failure: "named_in_failure";
                        own_test_file: "own_test_file";
                    }>>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"unknown">;
                    reason: z.ZodEnum<{
                        no_failure_details: "no_failure_details";
                        no_changed_file_named: "no_changed_file_named";
                        weak_evidence: "weak_evidence";
                        several_changes: "several_changes";
                    }>;
                }, z.core.$strict>], "kind">;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        coverage: z.ZodOptional<z.ZodObject<{
            linesChanged: z.ZodNumber;
            linesCovered: z.ZodNumber;
            files: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                uncovered: z.ZodArray<z.ZodNumber>;
            }, z.core.$strict>>;
            unlistedFiles: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        findings: z.ZodOptional<z.ZodObject<{
            tool: z.ZodString;
            newCount: z.ZodNumber;
            bySeverity: z.ZodObject<{
                critical: z.ZodNumber;
                high: z.ZodNumber;
                medium: z.ZodNumber;
                low: z.ZodNumber;
                info: z.ZodNumber;
            }, z.core.$strict>;
            items: z.ZodArray<z.ZodObject<{
                ruleId: z.ZodString;
                severity: z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                    critical: "critical";
                    info: "info";
                }>;
                path: z.ZodString;
                line: z.ZodNumber;
                message: z.ZodString;
            }, z.core.$strict>>;
            unverified: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        migrations: z.ZodOptional<z.ZodObject<{
            applied: z.ZodArray<z.ZodString>;
            rolledBack: z.ZodNullable<z.ZodBoolean>;
            schemaChanges: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        outputTailRef: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    selection: z.ZodObject<{
        method: z.ZodEnum<{
            full: "full";
            coverage_map: "coverage_map";
            import_graph: "import_graph";
            declared: "declared";
        }>;
        selected: z.ZodNumber;
        total: z.ZodNumber;
        mapAgeHours: z.ZodOptional<z.ZodNumber>;
        fallbackReason: z.ZodOptional<z.ZodEnum<{
            full_suite_on_path: "full_suite_on_path";
            map_missing: "map_missing";
            map_stale: "map_stale";
            unknown_file: "unknown_file";
            over_selected: "over_selected";
            no_template: "no_template";
        }>>;
        lastFullRun: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            status: z.ZodEnum<{
                failed: "failed";
                passed: "passed";
            }>;
            passed: z.ZodNumber;
            total: z.ZodNumber;
            flaky: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    api: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        samples: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        diff: z.ZodEnum<{
            none: "none";
            changed: "changed";
            no_baseline: "no_baseline";
        }>;
        changedPaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    browser: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        strip: z.ZodObject<{
            before: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
            after: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        video: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        trace: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        consoleErrors: z.ZodOptional<z.ZodNumber>;
        withheld: z.ZodOptional<z.ZodArray<z.ZodObject<{
            artifact: z.ZodEnum<{
                trace: "trace";
                video: "video";
            }>;
            reason: z.ZodEnum<{
                account_not_run_scoped: "account_not_run_scoped";
                tier_not_allowed: "tier_not_allowed";
                data_not_synthetic: "data_not_synthetic";
                company_setting_off: "company_setting_off";
                revocation_not_confirmed: "revocation_not_confirmed";
                size_over_cap: "size_over_cap";
                upload_failed: "upload_failed";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    notTested: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            check: "check";
            environment: "environment";
            claim: "claim";
            scenario: "scenario";
            mocked_service: "mocked_service";
            not_selected: "not_selected";
        }>;
        id: z.ZodString;
        text: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvidencePack = z.infer<typeof EvidencePackSchema>;
/** What the task page reads (version 2 views, full reads only): the pack with each artifact as a link, or as expired or withheld. */
export declare const EvidenceViewSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    environment: z.ZodObject<{
        tier: z.ZodEnum<{
            sandbox: "sandbox";
            preview: "preview";
            shared: "shared";
        }>;
        envRevision: z.ZodNumber;
        services: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            mode: z.ZodEnum<{
                preprod: "preprod";
                mocked: "mocked";
                "live-forbidden": "live-forbidden";
            }>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            schemaVersion: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            unrecordedAnswered: z.ZodOptional<z.ZodNumber>;
            newAnswers: z.ZodOptional<z.ZodNumber>;
            newAnswersDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            backing: z.ZodEnum<{
                none: "none";
                local: "local";
                project_image: "project_image";
                emulated: "emulated";
                test_account: "test_account";
                vendor_test: "vendor_test";
                fake: "fake";
            }>;
            label: z.ZodEnum<{
                real: "real";
                not_available: "not_available";
                test_account: "test_account";
                vendor_test: "vendor_test";
                real_project_image: "real_project_image";
                company_approved: "company_approved";
                rovara_local_aws: "rovara_local_aws";
                recorded_fake: "recorded_fake";
                hand_written_fake: "hand_written_fake";
                rovara_made_fake: "rovara_made_fake";
                faked_by_tests: "faked_by_tests";
            }>;
            imageDigest: z.ZodOptional<z.ZodString>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            approvedAt: z.ZodOptional<z.ZodString>;
            mockSpecResult: z.ZodOptional<z.ZodEnum<{
                matches: "matches";
                mismatch: "mismatch";
                no_spec: "no_spec";
            }>>;
            mockSpecVendor: z.ZodOptional<z.ZodEnum<{
                github: "github";
                stripe: "stripe";
            }>>;
            madeUpAnswers: z.ZodOptional<z.ZodNumber>;
            testsNotRun: z.ZodOptional<z.ZodNumber>;
            fellBack: z.ZodOptional<z.ZodObject<{
                from: z.ZodEnum<{
                    local: "local";
                    project_image: "project_image";
                    emulated: "emulated";
                    test_account: "test_account";
                    vendor_test: "vendor_test";
                }>;
                reason: z.ZodEnum<{
                    test_account_unreachable: "test_account_unreachable";
                    test_account_expired: "test_account_expired";
                    test_account_busy: "test_account_busy";
                    did_not_start: "did_not_start";
                }>;
            }, z.core.$strict>>;
            startedMs: z.ZodOptional<z.ZodNumber>;
            usage: z.ZodOptional<z.ZodObject<{
                requests: z.ZodNumber;
                unmatched: z.ZodNumber;
                faults: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        data: z.ZodLiteral<"synthetic">;
        accounts: z.ZodArray<z.ZodObject<{
            profileId: z.ZodString;
            kind: z.ZodEnum<{
                run_scoped: "run_scoped";
                registered: "registered";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    checks: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        kind: z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>;
        label: z.ZodString;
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
        durationMs: z.ZodNumber;
        exitCode: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        tests: z.ZodOptional<z.ZodObject<{
            total: z.ZodNumber;
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            skipped: z.ZodNumber;
            errored: z.ZodNumber;
            skippedBefore: z.ZodOptional<z.ZodNumber>;
            skippedAfter: z.ZodOptional<z.ZodNumber>;
            absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
            absentOnNewCount: z.ZodOptional<z.ZodNumber>;
            flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
            flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
            names: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                unlisted: z.ZodOptional<z.ZodLiteral<true>>;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                    errored: "errored";
                }>;
                proof: z.ZodOptional<z.ZodEnum<{
                    proves_change: "proves_change";
                    could_not_run_on_old: "could_not_run_on_old";
                    does_not_prove: "does_not_prove";
                    not_checked: "not_checked";
                    not_applicable: "not_applicable";
                }>>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            newTests: z.ZodArray<z.ZodString>;
            failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
                testId: z.ZodString;
                cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"change">;
                    paths: z.ZodArray<z.ZodString>;
                    pathsCount: z.ZodNumber;
                    commit: z.ZodOptional<z.ZodString>;
                    basis: z.ZodArray<z.ZodEnum<{
                        named_in_failure: "named_in_failure";
                        own_test_file: "own_test_file";
                    }>>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"unknown">;
                    reason: z.ZodEnum<{
                        no_failure_details: "no_failure_details";
                        no_changed_file_named: "no_changed_file_named";
                        weak_evidence: "weak_evidence";
                        several_changes: "several_changes";
                    }>;
                }, z.core.$strict>], "kind">;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        coverage: z.ZodOptional<z.ZodObject<{
            linesChanged: z.ZodNumber;
            linesCovered: z.ZodNumber;
            files: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                uncovered: z.ZodArray<z.ZodNumber>;
            }, z.core.$strict>>;
            unlistedFiles: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        findings: z.ZodOptional<z.ZodObject<{
            tool: z.ZodString;
            newCount: z.ZodNumber;
            bySeverity: z.ZodObject<{
                critical: z.ZodNumber;
                high: z.ZodNumber;
                medium: z.ZodNumber;
                low: z.ZodNumber;
                info: z.ZodNumber;
            }, z.core.$strict>;
            items: z.ZodArray<z.ZodObject<{
                ruleId: z.ZodString;
                severity: z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                    critical: "critical";
                    info: "info";
                }>;
                path: z.ZodString;
                line: z.ZodNumber;
                message: z.ZodString;
            }, z.core.$strict>>;
            unverified: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        migrations: z.ZodOptional<z.ZodObject<{
            applied: z.ZodArray<z.ZodString>;
            rolledBack: z.ZodNullable<z.ZodBoolean>;
            schemaChanges: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        outputTailRef: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
            state: z.ZodEnum<{
                expired: "expired";
                withheld: "withheld";
                available: "available";
            }>;
            href: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    selection: z.ZodObject<{
        method: z.ZodEnum<{
            full: "full";
            coverage_map: "coverage_map";
            import_graph: "import_graph";
            declared: "declared";
        }>;
        selected: z.ZodNumber;
        total: z.ZodNumber;
        mapAgeHours: z.ZodOptional<z.ZodNumber>;
        fallbackReason: z.ZodOptional<z.ZodEnum<{
            full_suite_on_path: "full_suite_on_path";
            map_missing: "map_missing";
            map_stale: "map_stale";
            unknown_file: "unknown_file";
            over_selected: "over_selected";
            no_template: "no_template";
        }>>;
        lastFullRun: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            status: z.ZodEnum<{
                failed: "failed";
                passed: "passed";
            }>;
            passed: z.ZodNumber;
            total: z.ZodNumber;
            flaky: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    api: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        samples: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
            state: z.ZodEnum<{
                expired: "expired";
                withheld: "withheld";
                available: "available";
            }>;
            href: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        diff: z.ZodEnum<{
            none: "none";
            changed: "changed";
            no_baseline: "no_baseline";
        }>;
        changedPaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    browser: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        strip: z.ZodObject<{
            before: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
                state: z.ZodEnum<{
                    expired: "expired";
                    withheld: "withheld";
                    available: "available";
                }>;
                href: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            after: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
                state: z.ZodEnum<{
                    expired: "expired";
                    withheld: "withheld";
                    available: "available";
                }>;
                href: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        video: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
            state: z.ZodEnum<{
                expired: "expired";
                withheld: "withheld";
                available: "available";
            }>;
            href: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        trace: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
            state: z.ZodEnum<{
                expired: "expired";
                withheld: "withheld";
                available: "available";
            }>;
            href: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        consoleErrors: z.ZodOptional<z.ZodNumber>;
        withheld: z.ZodOptional<z.ZodArray<z.ZodObject<{
            artifact: z.ZodEnum<{
                trace: "trace";
                video: "video";
            }>;
            reason: z.ZodEnum<{
                account_not_run_scoped: "account_not_run_scoped";
                tier_not_allowed: "tier_not_allowed";
                data_not_synthetic: "data_not_synthetic";
                company_setting_off: "company_setting_off";
                revocation_not_confirmed: "revocation_not_confirmed";
                size_over_cap: "size_over_cap";
                upload_failed: "upload_failed";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    notTested: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            check: "check";
            environment: "environment";
            claim: "claim";
            scenario: "scenario";
            mocked_service: "mocked_service";
            not_selected: "not_selected";
        }>;
        id: z.ZodString;
        text: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** The view as a READER parses it (the task view that the page and the CLI read): the `tests` part of a check ignores a key it does not know and accepts TE-B3's two optional parts. The broker keeps `EvidenceViewSchema` to build it. */
export declare const EvidenceViewReadSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    environment: z.ZodObject<{
        tier: z.ZodEnum<{
            sandbox: "sandbox";
            preview: "preview";
            shared: "shared";
        }>;
        envRevision: z.ZodNumber;
        services: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            mode: z.ZodEnum<{
                preprod: "preprod";
                mocked: "mocked";
                "live-forbidden": "live-forbidden";
            }>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            schemaVersion: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            unrecordedAnswered: z.ZodOptional<z.ZodNumber>;
            newAnswers: z.ZodOptional<z.ZodNumber>;
            newAnswersDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            backing: z.ZodEnum<{
                none: "none";
                local: "local";
                project_image: "project_image";
                emulated: "emulated";
                test_account: "test_account";
                vendor_test: "vendor_test";
                fake: "fake";
            }>;
            label: z.ZodEnum<{
                real: "real";
                not_available: "not_available";
                test_account: "test_account";
                vendor_test: "vendor_test";
                real_project_image: "real_project_image";
                company_approved: "company_approved";
                rovara_local_aws: "rovara_local_aws";
                recorded_fake: "recorded_fake";
                hand_written_fake: "hand_written_fake";
                rovara_made_fake: "rovara_made_fake";
                faked_by_tests: "faked_by_tests";
            }>;
            imageDigest: z.ZodOptional<z.ZodString>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            approvedAt: z.ZodOptional<z.ZodString>;
            mockSpecResult: z.ZodOptional<z.ZodEnum<{
                matches: "matches";
                mismatch: "mismatch";
                no_spec: "no_spec";
            }>>;
            mockSpecVendor: z.ZodOptional<z.ZodEnum<{
                github: "github";
                stripe: "stripe";
            }>>;
            madeUpAnswers: z.ZodOptional<z.ZodNumber>;
            testsNotRun: z.ZodOptional<z.ZodNumber>;
            fellBack: z.ZodOptional<z.ZodObject<{
                from: z.ZodEnum<{
                    local: "local";
                    project_image: "project_image";
                    emulated: "emulated";
                    test_account: "test_account";
                    vendor_test: "vendor_test";
                }>;
                reason: z.ZodEnum<{
                    test_account_unreachable: "test_account_unreachable";
                    test_account_expired: "test_account_expired";
                    test_account_busy: "test_account_busy";
                    did_not_start: "did_not_start";
                }>;
            }, z.core.$strict>>;
            startedMs: z.ZodOptional<z.ZodNumber>;
            usage: z.ZodOptional<z.ZodObject<{
                requests: z.ZodNumber;
                unmatched: z.ZodNumber;
                faults: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        data: z.ZodLiteral<"synthetic">;
        accounts: z.ZodArray<z.ZodObject<{
            profileId: z.ZodString;
            kind: z.ZodEnum<{
                run_scoped: "run_scoped";
                registered: "registered";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    checks: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        kind: z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>;
        label: z.ZodString;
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
        durationMs: z.ZodNumber;
        exitCode: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        tests: z.ZodOptional<z.ZodObject<{
            total: z.ZodNumber;
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            skipped: z.ZodNumber;
            errored: z.ZodNumber;
            skippedBefore: z.ZodOptional<z.ZodNumber>;
            skippedAfter: z.ZodOptional<z.ZodNumber>;
            absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
            absentOnNewCount: z.ZodOptional<z.ZodNumber>;
            flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
            flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
            names: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                unlisted: z.ZodOptional<z.ZodLiteral<true>>;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                    errored: "errored";
                }>;
                proof: z.ZodOptional<z.ZodEnum<{
                    proves_change: "proves_change";
                    could_not_run_on_old: "could_not_run_on_old";
                    does_not_prove: "does_not_prove";
                    not_checked: "not_checked";
                    not_applicable: "not_applicable";
                }>>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            newTests: z.ZodArray<z.ZodString>;
            failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
                testId: z.ZodString;
                cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"change">;
                    paths: z.ZodArray<z.ZodString>;
                    pathsCount: z.ZodNumber;
                    commit: z.ZodOptional<z.ZodString>;
                    basis: z.ZodArray<z.ZodEnum<{
                        named_in_failure: "named_in_failure";
                        own_test_file: "own_test_file";
                    }>>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"unknown">;
                    reason: z.ZodEnum<{
                        no_failure_details: "no_failure_details";
                        no_changed_file_named: "no_changed_file_named";
                        weak_evidence: "weak_evidence";
                        several_changes: "several_changes";
                    }>;
                }, z.core.$strict>], "kind">;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        coverage: z.ZodOptional<z.ZodObject<{
            linesChanged: z.ZodNumber;
            linesCovered: z.ZodNumber;
            files: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                uncovered: z.ZodArray<z.ZodNumber>;
            }, z.core.$strict>>;
            unlistedFiles: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        findings: z.ZodOptional<z.ZodObject<{
            tool: z.ZodString;
            newCount: z.ZodNumber;
            bySeverity: z.ZodObject<{
                critical: z.ZodNumber;
                high: z.ZodNumber;
                medium: z.ZodNumber;
                low: z.ZodNumber;
                info: z.ZodNumber;
            }, z.core.$strict>;
            items: z.ZodArray<z.ZodObject<{
                ruleId: z.ZodString;
                severity: z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                    critical: "critical";
                    info: "info";
                }>;
                path: z.ZodString;
                line: z.ZodNumber;
                message: z.ZodString;
            }, z.core.$strict>>;
            unverified: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        migrations: z.ZodOptional<z.ZodObject<{
            applied: z.ZodArray<z.ZodString>;
            rolledBack: z.ZodNullable<z.ZodBoolean>;
            schemaChanges: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        outputTailRef: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
            state: z.ZodEnum<{
                expired: "expired";
                withheld: "withheld";
                available: "available";
            }>;
            href: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    selection: z.ZodObject<{
        method: z.ZodEnum<{
            full: "full";
            coverage_map: "coverage_map";
            import_graph: "import_graph";
            declared: "declared";
        }>;
        selected: z.ZodNumber;
        total: z.ZodNumber;
        mapAgeHours: z.ZodOptional<z.ZodNumber>;
        fallbackReason: z.ZodOptional<z.ZodEnum<{
            full_suite_on_path: "full_suite_on_path";
            map_missing: "map_missing";
            map_stale: "map_stale";
            unknown_file: "unknown_file";
            over_selected: "over_selected";
            no_template: "no_template";
        }>>;
        lastFullRun: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            status: z.ZodEnum<{
                failed: "failed";
                passed: "passed";
            }>;
            passed: z.ZodNumber;
            total: z.ZodNumber;
            flaky: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    api: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        samples: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
            state: z.ZodEnum<{
                expired: "expired";
                withheld: "withheld";
                available: "available";
            }>;
            href: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        diff: z.ZodEnum<{
            none: "none";
            changed: "changed";
            no_baseline: "no_baseline";
        }>;
        changedPaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    browser: z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        strip: z.ZodObject<{
            before: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
                state: z.ZodEnum<{
                    expired: "expired";
                    withheld: "withheld";
                    available: "available";
                }>;
                href: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            after: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
                state: z.ZodEnum<{
                    expired: "expired";
                    withheld: "withheld";
                    available: "available";
                }>;
                href: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        video: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
            state: z.ZodEnum<{
                expired: "expired";
                withheld: "withheld";
                available: "available";
            }>;
            href: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        trace: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
            state: z.ZodEnum<{
                expired: "expired";
                withheld: "withheld";
                available: "available";
            }>;
            href: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        consoleErrors: z.ZodOptional<z.ZodNumber>;
        withheld: z.ZodOptional<z.ZodArray<z.ZodObject<{
            artifact: z.ZodEnum<{
                trace: "trace";
                video: "video";
            }>;
            reason: z.ZodEnum<{
                account_not_run_scoped: "account_not_run_scoped";
                tier_not_allowed: "tier_not_allowed";
                data_not_synthetic: "data_not_synthetic";
                company_setting_off: "company_setting_off";
                revocation_not_confirmed: "revocation_not_confirmed";
                size_over_cap: "size_over_cap";
                upload_failed: "upload_failed";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    notTested: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            check: "check";
            environment: "environment";
            claim: "claim";
            scenario: "scenario";
            mocked_service: "mocked_service";
            not_selected: "not_selected";
        }>;
        id: z.ZodString;
        text: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvidenceView = z.infer<typeof EvidenceViewSchema>;
export declare const EvidenceViewReaderSchema: z.ZodType<{
    schemaVersion: 1;
    candidateDigest: string;
    environment: {
        tier: "unknown" | "sandbox" | "preview" | "shared";
        envRevision: number;
        services: ({
            name: string;
            mode: "unknown" | "preprod" | "mocked" | "live-forbidden";
            fixtureRevision?: number | undefined;
            schemaVersion?: number | undefined;
            recordedAt?: string | undefined;
            unrecordedAnswered?: number | undefined;
            newAnswers?: number | undefined;
            newAnswersDigest?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        data: "unknown" | "synthetic";
        accounts: ({
            profileId: string;
            kind: "unknown" | "run_scoped" | "registered";
        } & {
            [other: string]: unknown;
        })[];
        dependencies?: ({
            name: string;
            backing: "unknown" | "none" | "local" | "project_image" | "emulated" | "test_account" | "vendor_test" | "fake";
            label: "unknown" | "real" | "not_available" | "test_account" | "vendor_test" | "real_project_image" | "company_approved" | "rovara_local_aws" | "recorded_fake" | "hand_written_fake" | "rovara_made_fake" | "faked_by_tests";
            imageDigest?: string | undefined;
            fixtureRevision?: number | undefined;
            recordedAt?: string | undefined;
            approvedAt?: string | undefined;
            mockSpecResult?: "unknown" | "matches" | "mismatch" | "no_spec" | undefined;
            mockSpecVendor?: "unknown" | "github" | "stripe" | undefined;
            madeUpAnswers?: number | undefined;
            testsNotRun?: number | undefined;
            fellBack?: ({
                from: "unknown" | "local" | "project_image" | "emulated" | "test_account" | "vendor_test";
                reason: "unknown" | "test_account_unreachable" | "test_account_expired" | "test_account_busy" | "did_not_start";
            } & {
                [other: string]: unknown;
            }) | undefined;
            startedMs?: number | undefined;
            usage?: ({
                requests: number;
                unmatched: number;
                faults: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
    } & {
        [other: string]: unknown;
    };
    checks: ({
        checkId: string;
        kind: "unknown" | "other" | "build" | "security" | "test" | "lint" | "typecheck" | "migration" | "smoke";
        label: string;
        before: "unknown" | "failed" | "passed" | "not_run" | "timed_out";
        after: "unknown" | "failed" | "passed" | "not_run" | "timed_out";
        class: "unknown" | "fixed" | "passing" | "regression" | "already_failing" | "failing_no_before" | "not_rerun";
        durationMs: number;
        exitCode?: number | null | undefined;
        tests?: ({
            total: number;
            passed: number;
            failed: number;
            skipped: number;
            errored: number;
            names: ({
                name: string;
                status: "unknown" | "skipped" | "failed" | "passed" | "errored";
                unlisted?: true | undefined;
                proof?: "unknown" | "proves_change" | "could_not_run_on_old" | "does_not_prove" | "not_checked" | "not_applicable" | undefined;
                durationMs?: number | undefined;
            } & {
                [other: string]: unknown;
            })[];
            newTests: string[];
            skippedBefore?: number | undefined;
            skippedAfter?: number | undefined;
            absentOnNew?: string[] | undefined;
            absentOnNewCount?: number | undefined;
            flakyOnRerun?: string[] | undefined;
            flakyOnRerunCount?: number | undefined;
            failureCauses?: ({
                testId: string;
                cause: ({
                    kind: "unknown" | "change";
                    paths: string[];
                    pathsCount: number;
                    basis: ("unknown" | "named_in_failure" | "own_test_file")[];
                    commit?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown";
                    reason: "unknown" | "no_failure_details" | "no_changed_file_named" | "weak_evidence" | "several_changes";
                } & {
                    [other: string]: unknown;
                });
            } & {
                [other: string]: unknown;
            })[] | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        coverage?: ({
            linesChanged: number;
            linesCovered: number;
            files: ({
                path: string;
                uncovered: number[];
            } & {
                [other: string]: unknown;
            })[];
            unlistedFiles?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        findings?: ({
            tool: string;
            newCount: number;
            bySeverity: {
                critical: number;
                high: number;
                medium: number;
                low: number;
                info: number;
            } & {
                [other: string]: unknown;
            };
            items: ({
                ruleId: string;
                severity: "unknown" | "low" | "medium" | "high" | "critical" | "info";
                path: string;
                line: number;
                message: string;
            } & {
                [other: string]: unknown;
            })[];
            unverified?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        migrations?: ({
            applied: string[];
            rolledBack: boolean | null;
            schemaChanges: string[];
        } & {
            [other: string]: unknown;
        }) | undefined;
        outputTailRef?: ({
            kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
            sha256: string;
            bytes: number;
            retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
            state: "unknown" | "expired" | "withheld" | "available";
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    })[];
    selection: {
        method: "unknown" | "full" | "coverage_map" | "import_graph" | "declared";
        selected: number;
        total: number;
        mapAgeHours?: number | undefined;
        fallbackReason?: "unknown" | "full_suite_on_path" | "map_missing" | "map_stale" | "unknown_file" | "over_selected" | "no_template" | undefined;
        lastFullRun?: ({
            at: string;
            status: "unknown" | "failed" | "passed";
            passed: number;
            total: number;
            flaky: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    };
    api: ({
        scenarioId: string;
        samples: ({
            kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
            sha256: string;
            bytes: number;
            retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
            state: "unknown" | "expired" | "withheld" | "available";
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        diff: "unknown" | "none" | "changed" | "no_baseline";
        changedPaths: string[];
    } & {
        [other: string]: unknown;
    })[];
    browser: ({
        scenarioId: string;
        strip: {
            before: ({
                kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                sha256: string;
                bytes: number;
                retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                state: "unknown" | "expired" | "withheld" | "available";
                href?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
            after: ({
                kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                sha256: string;
                bytes: number;
                retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                state: "unknown" | "expired" | "withheld" | "available";
                href?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        };
        video?: ({
            kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
            sha256: string;
            bytes: number;
            retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
            state: "unknown" | "expired" | "withheld" | "available";
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        trace?: ({
            kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
            sha256: string;
            bytes: number;
            retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
            state: "unknown" | "expired" | "withheld" | "available";
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        consoleErrors?: number | undefined;
        withheld?: ({
            artifact: "unknown" | "trace" | "video";
            reason: "unknown" | "account_not_run_scoped" | "tier_not_allowed" | "data_not_synthetic" | "company_setting_off" | "revocation_not_confirmed" | "size_over_cap" | "upload_failed";
        } & {
            [other: string]: unknown;
        })[] | undefined;
    } & {
        [other: string]: unknown;
    })[];
    notTested: ({
        kind: "check" | "unknown" | "environment" | "claim" | "scenario" | "mocked_service" | "not_selected";
        id: string;
        text: string;
        reason: string;
    } & {
        [other: string]: unknown;
    })[];
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    schemaVersion: 1;
    candidateDigest: string;
    environment: {
        tier: "unknown" | "sandbox" | "preview" | "shared";
        envRevision: number;
        services: ({
            name: string;
            mode: "unknown" | "preprod" | "mocked" | "live-forbidden";
            fixtureRevision?: number | undefined;
            schemaVersion?: number | undefined;
            recordedAt?: string | undefined;
            unrecordedAnswered?: number | undefined;
            newAnswers?: number | undefined;
            newAnswersDigest?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        data: "unknown" | "synthetic";
        accounts: ({
            profileId: string;
            kind: "unknown" | "run_scoped" | "registered";
        } & {
            [other: string]: unknown;
        })[];
        dependencies?: ({
            name: string;
            backing: "unknown" | "none" | "local" | "project_image" | "emulated" | "test_account" | "vendor_test" | "fake";
            label: "unknown" | "real" | "not_available" | "test_account" | "vendor_test" | "real_project_image" | "company_approved" | "rovara_local_aws" | "recorded_fake" | "hand_written_fake" | "rovara_made_fake" | "faked_by_tests";
            imageDigest?: string | undefined;
            fixtureRevision?: number | undefined;
            recordedAt?: string | undefined;
            approvedAt?: string | undefined;
            mockSpecResult?: "unknown" | "matches" | "mismatch" | "no_spec" | undefined;
            mockSpecVendor?: "unknown" | "github" | "stripe" | undefined;
            madeUpAnswers?: number | undefined;
            testsNotRun?: number | undefined;
            fellBack?: ({
                from: "unknown" | "local" | "project_image" | "emulated" | "test_account" | "vendor_test";
                reason: "unknown" | "test_account_unreachable" | "test_account_expired" | "test_account_busy" | "did_not_start";
            } & {
                [other: string]: unknown;
            }) | undefined;
            startedMs?: number | undefined;
            usage?: ({
                requests: number;
                unmatched: number;
                faults: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
    } & {
        [other: string]: unknown;
    };
    checks: ({
        checkId: string;
        kind: "unknown" | "other" | "build" | "security" | "test" | "lint" | "typecheck" | "migration" | "smoke";
        label: string;
        before: "unknown" | "failed" | "passed" | "not_run" | "timed_out";
        after: "unknown" | "failed" | "passed" | "not_run" | "timed_out";
        class: "unknown" | "fixed" | "passing" | "regression" | "already_failing" | "failing_no_before" | "not_rerun";
        durationMs: number;
        exitCode?: number | null | undefined;
        tests?: ({
            total: number;
            passed: number;
            failed: number;
            skipped: number;
            errored: number;
            names: ({
                name: string;
                status: "unknown" | "skipped" | "failed" | "passed" | "errored";
                unlisted?: true | undefined;
                proof?: "unknown" | "proves_change" | "could_not_run_on_old" | "does_not_prove" | "not_checked" | "not_applicable" | undefined;
                durationMs?: number | undefined;
            } & {
                [other: string]: unknown;
            })[];
            newTests: string[];
            skippedBefore?: number | undefined;
            skippedAfter?: number | undefined;
            absentOnNew?: string[] | undefined;
            absentOnNewCount?: number | undefined;
            flakyOnRerun?: string[] | undefined;
            flakyOnRerunCount?: number | undefined;
            failureCauses?: ({
                testId: string;
                cause: ({
                    kind: "unknown" | "change";
                    paths: string[];
                    pathsCount: number;
                    basis: ("unknown" | "named_in_failure" | "own_test_file")[];
                    commit?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown";
                    reason: "unknown" | "no_failure_details" | "no_changed_file_named" | "weak_evidence" | "several_changes";
                } & {
                    [other: string]: unknown;
                });
            } & {
                [other: string]: unknown;
            })[] | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        coverage?: ({
            linesChanged: number;
            linesCovered: number;
            files: ({
                path: string;
                uncovered: number[];
            } & {
                [other: string]: unknown;
            })[];
            unlistedFiles?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        findings?: ({
            tool: string;
            newCount: number;
            bySeverity: {
                critical: number;
                high: number;
                medium: number;
                low: number;
                info: number;
            } & {
                [other: string]: unknown;
            };
            items: ({
                ruleId: string;
                severity: "unknown" | "low" | "medium" | "high" | "critical" | "info";
                path: string;
                line: number;
                message: string;
            } & {
                [other: string]: unknown;
            })[];
            unverified?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        migrations?: ({
            applied: string[];
            rolledBack: boolean | null;
            schemaChanges: string[];
        } & {
            [other: string]: unknown;
        }) | undefined;
        outputTailRef?: ({
            kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
            sha256: string;
            bytes: number;
            retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
            state: "unknown" | "expired" | "withheld" | "available";
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    })[];
    selection: {
        method: "unknown" | "full" | "coverage_map" | "import_graph" | "declared";
        selected: number;
        total: number;
        mapAgeHours?: number | undefined;
        fallbackReason?: "unknown" | "full_suite_on_path" | "map_missing" | "map_stale" | "unknown_file" | "over_selected" | "no_template" | undefined;
        lastFullRun?: ({
            at: string;
            status: "unknown" | "failed" | "passed";
            passed: number;
            total: number;
            flaky: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    };
    api: ({
        scenarioId: string;
        samples: ({
            kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
            sha256: string;
            bytes: number;
            retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
            state: "unknown" | "expired" | "withheld" | "available";
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        })[];
        diff: "unknown" | "none" | "changed" | "no_baseline";
        changedPaths: string[];
    } & {
        [other: string]: unknown;
    })[];
    browser: ({
        scenarioId: string;
        strip: {
            before: ({
                kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                sha256: string;
                bytes: number;
                retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                state: "unknown" | "expired" | "withheld" | "available";
                href?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
            after: ({
                kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                sha256: string;
                bytes: number;
                retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                state: "unknown" | "expired" | "withheld" | "available";
                href?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        };
        video?: ({
            kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
            sha256: string;
            bytes: number;
            retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
            state: "unknown" | "expired" | "withheld" | "available";
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        trace?: ({
            kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
            sha256: string;
            bytes: number;
            retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
            state: "unknown" | "expired" | "withheld" | "available";
            href?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        consoleErrors?: number | undefined;
        withheld?: ({
            artifact: "unknown" | "trace" | "video";
            reason: "unknown" | "account_not_run_scoped" | "tier_not_allowed" | "data_not_synthetic" | "company_setting_off" | "revocation_not_confirmed" | "size_over_cap" | "upload_failed";
        } & {
            [other: string]: unknown;
        })[] | undefined;
    } & {
        [other: string]: unknown;
    })[];
    notTested: ({
        kind: "check" | "unknown" | "environment" | "claim" | "scenario" | "mocked_service" | "not_selected";
        id: string;
        text: string;
        reason: string;
    } & {
        [other: string]: unknown;
    })[];
} & {
    [other: string]: unknown;
}, unknown>>;
/**
 * What the worker writes at the end of a CHECKS run (`evidence-raw.json`, through the evidence upload path; a coding run writes the tests of its clean proof round's reports only) and the broker reads as UNTRUSTED input: the parts only a worker can know (a check's test
 * report, coverage, findings, migrations and output tail, the test selection, and the API and browser artifacts it uploaded). The broker takes labels, outcomes and classes from its own check report and
 * the environment from the approved setting, so none of those is here. A file larger than `EVIDENCE_RAW_MAX_BYTES` is not read.
 */
export declare const EVIDENCE_RAW_ARTIFACT = "evidence-raw.json";
/** The worker feature that reads `evidenceCapture` (a CHECKS run writes `evidence-raw.json`). The broker sends the field only when the proof switch is on, and never to a worker that does not list this. */
export declare const EVAL_ROUND_FEATURE: "task.evalRound.v1";
/** The worker feature that reads `evalGatewayUrl` (the model gateway's https origin the broker delivers with an eval request, so a hosted worker needs no setting of its own). Sent only to a worker that lists it. */
export declare const EVAL_GATEWAY_FEATURE: "task.evalGateway.v1";
export declare const EVIDENCE_CAPTURE_FEATURE: "task.evidenceCapture.v1";
export declare const EVIDENCE_RAW_MAX_BYTES: number;
export declare const EvidenceRawCheckSchema: z.ZodObject<{
    checkId: z.ZodString;
    tests: z.ZodOptional<z.ZodObject<{
        total: z.ZodNumber;
        passed: z.ZodNumber;
        failed: z.ZodNumber;
        skipped: z.ZodNumber;
        errored: z.ZodNumber;
        skippedBefore: z.ZodOptional<z.ZodNumber>;
        skippedAfter: z.ZodOptional<z.ZodNumber>;
        absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
        absentOnNewCount: z.ZodOptional<z.ZodNumber>;
        flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
        flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
        names: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            unlisted: z.ZodOptional<z.ZodLiteral<true>>;
            status: z.ZodEnum<{
                skipped: "skipped";
                failed: "failed";
                passed: "passed";
                errored: "errored";
            }>;
            proof: z.ZodOptional<z.ZodEnum<{
                proves_change: "proves_change";
                could_not_run_on_old: "could_not_run_on_old";
                does_not_prove: "does_not_prove";
                not_checked: "not_checked";
                not_applicable: "not_applicable";
            }>>;
            durationMs: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        newTests: z.ZodArray<z.ZodString>;
        failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
            testId: z.ZodString;
            cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"change">;
                paths: z.ZodArray<z.ZodString>;
                pathsCount: z.ZodNumber;
                commit: z.ZodOptional<z.ZodString>;
                basis: z.ZodArray<z.ZodEnum<{
                    named_in_failure: "named_in_failure";
                    own_test_file: "own_test_file";
                }>>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"unknown">;
                reason: z.ZodEnum<{
                    no_failure_details: "no_failure_details";
                    no_changed_file_named: "no_changed_file_named";
                    weak_evidence: "weak_evidence";
                    several_changes: "several_changes";
                }>;
            }, z.core.$strict>], "kind">;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    coverage: z.ZodOptional<z.ZodObject<{
        linesChanged: z.ZodNumber;
        linesCovered: z.ZodNumber;
        files: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            uncovered: z.ZodArray<z.ZodNumber>;
        }, z.core.$strict>>;
        unlistedFiles: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    findings: z.ZodOptional<z.ZodObject<{
        tool: z.ZodString;
        newCount: z.ZodNumber;
        bySeverity: z.ZodObject<{
            critical: z.ZodNumber;
            high: z.ZodNumber;
            medium: z.ZodNumber;
            low: z.ZodNumber;
            info: z.ZodNumber;
        }, z.core.$strict>;
        items: z.ZodArray<z.ZodObject<{
            ruleId: z.ZodString;
            severity: z.ZodEnum<{
                low: "low";
                medium: "medium";
                high: "high";
                critical: "critical";
                info: "info";
            }>;
            path: z.ZodString;
            line: z.ZodNumber;
            message: z.ZodString;
        }, z.core.$strict>>;
        unverified: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    migrations: z.ZodOptional<z.ZodObject<{
        applied: z.ZodArray<z.ZodString>;
        rolledBack: z.ZodNullable<z.ZodBoolean>;
        schemaChanges: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    outputTail: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * MR1-LIVE: why a local multi-repository round with edges ran on today's per-repository path instead of MR1's check root. Fixed words only, in this order
 * (the worker maps its refusals onto them by position): a submodule, the candidate tree's copy limits, the installed dependencies' copy limits, a link out
 * of the check copy, an unsupported dependency layout, a repository not at its task branch or base, a failed dependency wiring setup, anything else.
 */
export declare const MULTI_REPO_FALLBACK_NOTES: readonly ["multi-repo check not run: a repository has a submodule", "multi-repo check not run: the repositories exceed the copy limits", "multi-repo check not run: the installed dependencies exceed the copy limits", "multi-repo check not run: a link leaves the check copy", "multi-repo check not run: the installed dependencies use an unsupported layout", "multi-repo check not run: a repository is not at its task branch or base", "multi-repo check not run: dependency wiring setup failed", "multi-repo check not run: the check copy could not be made"];
export type MultiRepoFallbackNote = (typeof MULTI_REPO_FALLBACK_NOTES)[number];
/**
 * What a task with several repositories says when the checks could only run on each repository alone (the devcontainer and sealed runners have no cross-repository wiring yet): plain words for the person who reads the task's progress (G1206-287;
 * the old note named a "local runner", a word nobody outside Rovara uses). The old note is still read, so evidence written before this change still parses.
 */
export declare const MULTI_REPO_NOT_TOGETHER_NOTE = "Each repository's checks ran on their own. Changes that depend on each other across repositories were not tested together.";
/** Repository facts only. MR3/MR2b must NEVER use absence from the candidate to skip or narrow tests. */
export declare const RepositoryEdgesSchema: z.ZodObject<{
    edges: z.ZodArray<z.ZodObject<{
        consumer: z.ZodString;
        provider: z.ZodString;
        language: z.ZodEnum<{
            node: "node";
            go: "go";
            python: "python";
            maven: "maven";
            gradle: "gradle";
        }>;
        source: z.ZodEnum<{
            base: "base";
            candidate: "candidate";
            both: "both";
        }>;
    }, z.core.$strict>>;
    notes: z.ZodArray<z.ZodEnum<{
        ambiguous: "ambiguous";
        "multi-repo check not run: a repository has a submodule": "multi-repo check not run: a repository has a submodule";
        "multi-repo check not run: the repositories exceed the copy limits": "multi-repo check not run: the repositories exceed the copy limits";
        "multi-repo check not run: the installed dependencies exceed the copy limits": "multi-repo check not run: the installed dependencies exceed the copy limits";
        "multi-repo check not run: a link leaves the check copy": "multi-repo check not run: a link leaves the check copy";
        "multi-repo check not run: the installed dependencies use an unsupported layout": "multi-repo check not run: the installed dependencies use an unsupported layout";
        "multi-repo check not run: a repository is not at its task branch or base": "multi-repo check not run: a repository is not at its task branch or base";
        "multi-repo check not run: dependency wiring setup failed": "multi-repo check not run: dependency wiring setup failed";
        "multi-repo check not run: the check copy could not be made": "multi-repo check not run: the check copy could not be made";
        "Each repository's checks ran on their own. Changes that depend on each other across repositories were not tested together.": "Each repository's checks ran on their own. Changes that depend on each other across repositories were not tested together.";
        "dependency manifest unreadable": "dependency manifest unreadable";
        "too many repositories or dependencies; tested separately": "too many repositories or dependencies; tested separately";
        "tested separately: no cross-repo wiring for maven": "tested separately: no cross-repo wiring for maven";
        "tested separately: no cross-repo wiring for gradle": "tested separately: no cross-repo wiring for gradle";
        "tested separately: multi-repository checks run only on the local runner for now": "tested separately: multi-repository checks run only on the local runner for now";
    }>>;
}, z.core.$strict>;
export declare const EvidenceRawSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    checks: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        tests: z.ZodOptional<z.ZodObject<{
            total: z.ZodNumber;
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            skipped: z.ZodNumber;
            errored: z.ZodNumber;
            skippedBefore: z.ZodOptional<z.ZodNumber>;
            skippedAfter: z.ZodOptional<z.ZodNumber>;
            absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
            absentOnNewCount: z.ZodOptional<z.ZodNumber>;
            flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
            flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
            names: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                unlisted: z.ZodOptional<z.ZodLiteral<true>>;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                    errored: "errored";
                }>;
                proof: z.ZodOptional<z.ZodEnum<{
                    proves_change: "proves_change";
                    could_not_run_on_old: "could_not_run_on_old";
                    does_not_prove: "does_not_prove";
                    not_checked: "not_checked";
                    not_applicable: "not_applicable";
                }>>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            newTests: z.ZodArray<z.ZodString>;
            failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
                testId: z.ZodString;
                cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"change">;
                    paths: z.ZodArray<z.ZodString>;
                    pathsCount: z.ZodNumber;
                    commit: z.ZodOptional<z.ZodString>;
                    basis: z.ZodArray<z.ZodEnum<{
                        named_in_failure: "named_in_failure";
                        own_test_file: "own_test_file";
                    }>>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"unknown">;
                    reason: z.ZodEnum<{
                        no_failure_details: "no_failure_details";
                        no_changed_file_named: "no_changed_file_named";
                        weak_evidence: "weak_evidence";
                        several_changes: "several_changes";
                    }>;
                }, z.core.$strict>], "kind">;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        coverage: z.ZodOptional<z.ZodObject<{
            linesChanged: z.ZodNumber;
            linesCovered: z.ZodNumber;
            files: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                uncovered: z.ZodArray<z.ZodNumber>;
            }, z.core.$strict>>;
            unlistedFiles: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        findings: z.ZodOptional<z.ZodObject<{
            tool: z.ZodString;
            newCount: z.ZodNumber;
            bySeverity: z.ZodObject<{
                critical: z.ZodNumber;
                high: z.ZodNumber;
                medium: z.ZodNumber;
                low: z.ZodNumber;
                info: z.ZodNumber;
            }, z.core.$strict>;
            items: z.ZodArray<z.ZodObject<{
                ruleId: z.ZodString;
                severity: z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                    critical: "critical";
                    info: "info";
                }>;
                path: z.ZodString;
                line: z.ZodNumber;
                message: z.ZodString;
            }, z.core.$strict>>;
            unverified: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        migrations: z.ZodOptional<z.ZodObject<{
            applied: z.ZodArray<z.ZodString>;
            rolledBack: z.ZodNullable<z.ZodBoolean>;
            schemaChanges: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        outputTail: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    selection: z.ZodOptional<z.ZodObject<{
        method: z.ZodEnum<{
            full: "full";
            coverage_map: "coverage_map";
            import_graph: "import_graph";
            declared: "declared";
        }>;
        selected: z.ZodNumber;
        total: z.ZodNumber;
        mapAgeHours: z.ZodOptional<z.ZodNumber>;
        fallbackReason: z.ZodOptional<z.ZodEnum<{
            full_suite_on_path: "full_suite_on_path";
            map_missing: "map_missing";
            map_stale: "map_stale";
            unknown_file: "unknown_file";
            over_selected: "over_selected";
            no_template: "no_template";
        }>>;
        lastFullRun: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            status: z.ZodEnum<{
                failed: "failed";
                passed: "passed";
            }>;
            passed: z.ZodNumber;
            total: z.ZodNumber;
            flaky: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    api: z.ZodOptional<z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        samples: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        diff: z.ZodEnum<{
            none: "none";
            changed: "changed";
            no_baseline: "no_baseline";
        }>;
        changedPaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>>;
    browser: z.ZodOptional<z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        strip: z.ZodObject<{
            before: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
            after: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        video: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        trace: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        consoleErrors: z.ZodOptional<z.ZodNumber>;
        withheld: z.ZodOptional<z.ZodArray<z.ZodObject<{
            artifact: z.ZodEnum<{
                trace: "trace";
                video: "video";
            }>;
            reason: z.ZodEnum<{
                account_not_run_scoped: "account_not_run_scoped";
                tier_not_allowed: "tier_not_allowed";
                data_not_synthetic: "data_not_synthetic";
                company_setting_off: "company_setting_off";
                revocation_not_confirmed: "revocation_not_confirmed";
                size_over_cap: "size_over_cap";
                upload_failed: "upload_failed";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>>;
    testServices: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        dependencies: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            started: z.ZodBoolean;
            healthy: z.ZodBoolean;
            startMs: z.ZodNumber;
            resetCount: z.ZodNumber;
            failure: z.ZodOptional<z.ZodEnum<{
                start_failed: "start_failed";
                pull_failed: "pull_failed";
                not_healthy: "not_healthy";
                seed_failed: "seed_failed";
                reset_failed: "reset_failed";
            }>>;
        }, z.core.$strict>>;
        unknownCalls: z.ZodObject<{
            domains: z.ZodArray<z.ZodObject<{
                domain: z.ZodString;
                count: z.ZodNumber;
            }, z.core.$strict>>;
            otherCount: z.ZodNumber;
        }, z.core.$strict>;
        aws: z.ZodOptional<z.ZodObject<{
            ledger: z.ZodEnum<{
                read: "read";
                unreadable: "unreadable";
                flooded: "flooded";
            }>;
            services: z.ZodArray<z.ZodObject<{
                service: z.ZodString;
                calls: z.ZodNumber;
                unsupported: z.ZodNumber;
                outOfPlan: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            unsupportedOperations: z.ZodArray<z.ZodObject<{
                service: z.ZodString;
                operation: z.ZodString;
                count: z.ZodNumber;
            }, z.core.$strict>>;
            otherCalls: z.ZodNumber;
            otherUnsupported: z.ZodNumber;
            heavyFunctions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                reason: z.ZodEnum<{
                    runtime: "runtime";
                    unchecked: "unchecked";
                    image: "image";
                    "native-code": "native-code";
                    "x86-native": "x86-native";
                    "timeout-over-28s": "timeout-over-28s";
                }>;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        fakes: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            ledger: z.ZodEnum<{
                read: "read";
                unreadable: "unreadable";
            }>;
            matched: z.ZodNumber;
            unmatched: z.ZodNumber;
            synthesized: z.ZodNumber;
            faults: z.ZodNumber;
            foreign: z.ZodNumber;
        }, z.core.$strict>>>;
        seedFiles: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            path: z.ZodString;
            sha256: z.ZodString;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    baseline: z.ZodOptional<z.ZodObject<{
        sha: z.ZodString;
        commitsBack: z.ZodNumber;
    }, z.core.$strict>>;
    baselines: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        sha: z.ZodString;
        commitsBack: z.ZodNumber;
    }, z.core.$strict>>>;
    repositoryEdges: z.ZodOptional<z.ZodObject<{
        edges: z.ZodArray<z.ZodObject<{
            consumer: z.ZodString;
            provider: z.ZodString;
            language: z.ZodEnum<{
                node: "node";
                go: "go";
                python: "python";
                maven: "maven";
                gradle: "gradle";
            }>;
            source: z.ZodEnum<{
                base: "base";
                candidate: "candidate";
                both: "both";
            }>;
        }, z.core.$strict>>;
        notes: z.ZodArray<z.ZodEnum<{
            ambiguous: "ambiguous";
            "multi-repo check not run: a repository has a submodule": "multi-repo check not run: a repository has a submodule";
            "multi-repo check not run: the repositories exceed the copy limits": "multi-repo check not run: the repositories exceed the copy limits";
            "multi-repo check not run: the installed dependencies exceed the copy limits": "multi-repo check not run: the installed dependencies exceed the copy limits";
            "multi-repo check not run: a link leaves the check copy": "multi-repo check not run: a link leaves the check copy";
            "multi-repo check not run: the installed dependencies use an unsupported layout": "multi-repo check not run: the installed dependencies use an unsupported layout";
            "multi-repo check not run: a repository is not at its task branch or base": "multi-repo check not run: a repository is not at its task branch or base";
            "multi-repo check not run: dependency wiring setup failed": "multi-repo check not run: dependency wiring setup failed";
            "multi-repo check not run: the check copy could not be made": "multi-repo check not run: the check copy could not be made";
            "Each repository's checks ran on their own. Changes that depend on each other across repositories were not tested together.": "Each repository's checks ran on their own. Changes that depend on each other across repositories were not tested together.";
            "dependency manifest unreadable": "dependency manifest unreadable";
            "too many repositories or dependencies; tested separately": "too many repositories or dependencies; tested separately";
            "tested separately: no cross-repo wiring for maven": "tested separately: no cross-repo wiring for maven";
            "tested separately: no cross-repo wiring for gradle": "tested separately: no cross-repo wiring for gradle";
            "tested separately: multi-repository checks run only on the local runner for now": "tested separately: multi-repository checks run only on the local runner for now";
        }>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EvidenceRaw = z.infer<typeof EvidenceRawSchema>;
/** True when the pack is for exactly this candidate. Any other digest means the pack is for other code, and it is ignored. */
export declare function evidenceIsFor(pack: Pick<EvidencePack, "candidateDigest"> | undefined, candidateDigest: string): boolean;
/** What a page says for a scenario's console error count: the number when one was measured, "not measured" when none was (the count is absent, never zero by default). */
export declare function consoleErrorsWords(count: number | undefined): string;
/** Every artifact link in a view, in a fixed order. */
export declare function evidenceViewLinks(view: EvidenceView): ArtifactLink[];
/**
 * The download contract: an artifact is served only when it is named by the CURRENT pack of the task (the one for the candidate's digest now) and is `available` there. A hash the store happens to hold (a withheld
 * video, a file of an older candidate, another task's file) is never served by this answer. Retention is part of `available`: the view says `expired` once the period has passed.
 */
export declare function servableEvidenceArtifact(view: EvidenceView | undefined, candidateDigest: string | undefined, sha256: string): ArtifactLink | undefined;
/** The fixed words a proof row's evidence may add after its label (the Proof table's `detail`). Never a test's or a repository's own words. */
export declare const PROOF_DETAILS: readonly ["fails on old code", "passes on old code too", "not run on old code", "no API diff", "API fields changed", "no baseline to compare", "before and after screenshots"];
export declare const ProofDetailSchema: z.ZodEnum<{
    "fails on old code": "fails on old code";
    "passes on old code too": "passes on old code too";
    "not run on old code": "not run on old code";
    "no API diff": "no API diff";
    "API fields changed": "API fields changed";
    "no baseline to compare": "no baseline to compare";
    "before and after screenshots": "before and after screenshots";
}>;
export type ProofDetail = z.infer<typeof ProofDetailSchema>;
/**
 * What the pull request carries of the evidence (a company setting, lockable; per project when not locked).
 * summary: counts and labels only, no link. link: the same plus a link to the task page behind sign-in. embed (less safe): also the after screenshot of each UI scenario as an image, private repositories only.
 */
export declare const EVIDENCE_MODES: readonly ["summary", "link", "embed"];
export declare const EvidenceModeSchema: z.ZodEnum<{
    link: "link";
    summary: "summary";
    embed: "embed";
}>;
export type EvidenceMode = z.infer<typeof EvidenceModeSchema>;
/** Owner decision 2026-10-30 (DECISIONS.md, Proof Q8): both editions default to a summary on the pull request plus a link to the full evidence behind sign-in. */
export declare const EVIDENCE_MODE_DEFAULT: EvidenceMode;
/**
 * The mode a pull request is written with. Fails closed: `embed` is used only for a private repository whose visibility was just read and only when the company allows it
 * (otherwise it is `link`), and an unknown visibility is read as public.
 */
export declare function resolveEvidenceMode(input: {
    configured?: EvidenceMode;
    repositoryVisibility: "private" | "public" | "unknown";
    embedAllowed: boolean;
}): EvidenceMode;
export declare const EVIDENCE_V2_SCHEMA_VERSION: 2;
export declare const EVIDENCE_EDITIONS: readonly ["cloud", "code"];
/** Where the checks ran. `sealed`: Rovara's sealed round. `sandbox`: the agent's own sandbox (not sealed, O44). `developer_machine`: a person's laptop (O26). `imported`: another system's result Rovara fetched or was sent. */
export declare const EVIDENCE_ISOLATIONS: readonly ["sealed", "sandbox", "developer_machine", "imported"];
/** The five levels of the first line: never better than the weakest required stage. */
export declare const EVIDENCE_LEVELS: readonly ["their_ci", "rovara_real_run", "sandbox_only", "no_ci", "ci_not_readable"];
/** The v1 result axis, kept. */
export declare const EVIDENCE_RESULTS: readonly ["verified", "code_failed", "partially_verified", "blocked_by_environment"];
export declare const EVIDENCE_CHECK_STAGES: readonly ["sandbox", "sealed", "confirm", "followup", "imported"];
/** Who ran a check (`run_by` in the design): Rovara, or another system whose result was imported. */
export declare const EVIDENCE_CHECK_RUN_BY: readonly ["rovara", "imported"];
export declare const EVIDENCE_ATTRIBUTIONS: readonly ["per_test", "per_check", "none"];
export declare const EVIDENCE_MEASURE_DIRECTIONS: readonly ["up_good", "down_good"];
export declare const EVIDENCE_MOCK_MADE_IN: readonly ["setup", "this_task", "merged"];
export declare const EVIDENCE_MOCK_STORES: readonly ["rovara", "repo"];
export declare const EVIDENCE_RECORDING_STORES: readonly ["customer_bucket", "rovara", "repo", "local_file"];
export declare const EVIDENCE_REPOSITORIES_MAX = 16;
export declare const EVIDENCE_MEASURES_MAX = 50;
export declare const EVIDENCE_PAIRS_MAX = 50;
export declare const EVIDENCE_PROOF_VERDICTS_MAX = 200;
export declare const EVIDENCE_WEAKENING_LIST_MAX = 200;
/** The most bytes `readEvidencePack` and `readEvidencePackText` read. A v1 pack is bounded by its parts (about 2 MiB of test names); this leaves room for the v2 parts. */
export declare const EVIDENCE_V2_MAX_BYTES: number;
/** Shared evidence measure: file adapters reuse these fields instead of defining another numeric or label shape. */
export declare const EvidenceMeasureSchema: z.ZodObject<{
    name: z.ZodString;
    unit: z.ZodString;
    base: z.ZodNumber;
    head: z.ZodNumber;
    spread: z.ZodOptional<z.ZodNumber>;
    direction: z.ZodEnum<{
        up_good: "up_good";
        down_good: "down_good";
    }>;
    band: z.ZodOptional<z.ZodObject<{
        low: z.ZodNumber;
        high: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
/** What the writer builds. Strict: every kind registered, every part one the kind carries, unknown fields refused. */
export declare const EvidencePackV2Schema: z.ZodObject<{
    ai: z.ZodOptional<z.ZodObject<{
        eval: z.ZodObject<{
            catchableDrop: z.ZodOptional<z.ZodNumber>;
            fixRound: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<0>, z.ZodLiteral<1>]>>;
            notices: z.ZodArray<z.ZodEnum<{
                baseline_measuring: "baseline_measuring";
                details_withheld: "details_withheld";
                subset_unsupported: "subset_unsupported";
                same_judge_family: "same_judge_family";
            }>>;
            questions: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                change: z.ZodEnum<{
                    broke: "broke";
                    flaky: "flaky";
                    newly_fail: "newly_fail";
                    newly_pass: "newly_pass";
                }>;
                category: z.ZodOptional<z.ZodEnum<{
                    ordinary: "ordinary";
                    safety: "safety";
                    refusal: "refusal";
                }>>;
                old: z.ZodArray<z.ZodString>;
                new: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
            label: z.ZodEnum<{
                "No regression measured (eval)": "No regression measured (eval)";
                "Improved on eval": "Improved on eval";
                "Worse on eval": "Worse on eval";
                "Not run": "Not run";
            }>;
            notRunReason: z.ZodOptional<z.ZodEnum<{
                refused: "refused";
                not_connected: "not_connected";
                too_few_questions: "too_few_questions";
                quota: "quota";
                rate_limit: "rate_limit";
                overloaded: "overloaded";
                cap: "cap";
                key_refused: "key_refused";
                provider_error: "provider_error";
                baseline_measuring: "baseline_measuring";
                baseline_not_confirmed: "baseline_not_confirmed";
                too_many_not_run: "too_many_not_run";
                hidden_set_needs_sealed_round: "hidden_set_needs_sealed_round";
                hidden_set_unavailable: "hidden_set_unavailable";
                no_base_score: "no_base_score";
                partial_run: "partial_run";
                unreadable_score: "unreadable_score";
                no_measures_file: "no_measures_file";
                eval_set_changed: "eval_set_changed";
                eval_set_unknown: "eval_set_unknown";
                base_round_unattested: "base_round_unattested";
                question_data_missing: "question_data_missing";
                no_changed_prompt_call: "no_changed_prompt_call";
                judge_changed: "judge_changed";
                round_limit: "round_limit";
                invalid_question_data: "invalid_question_data";
                no_product_key: "no_product_key";
                no_eval_configured: "no_eval_configured";
                provider_not_connected: "provider_not_connected";
                spend_not_approved: "spend_not_approved";
                needs_fresh_sandbox: "needs_fresh_sandbox";
                checks_failed: "checks_failed";
                stopped: "stopped";
                questions_changed: "questions_changed";
                eval_run_failed: "eval_run_failed";
                outside_calls_made_up: "outside_calls_made_up";
            }>>;
            runFailure: z.ZodOptional<z.ZodObject<{
                code: z.ZodEnum<{
                    missing_package: "missing_package";
                    missing_file: "missing_file";
                    command_not_found: "command_not_found";
                    install_failed: "install_failed";
                    install_timed_out: "install_timed_out";
                    run_timed_out: "run_timed_out";
                    blocked_connection: "blocked_connection";
                    exited: "exited";
                }>;
                phase: z.ZodEnum<{
                    run: "run";
                    install: "install";
                }>;
                name: z.ZodOptional<z.ZodString>;
                exitCode: z.ZodOptional<z.ZodNumber>;
                blocked: z.ZodOptional<z.ZodObject<{
                    items: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                        kind: z.ZodLiteral<"database">;
                        port: z.ZodOptional<z.ZodNumber>;
                    }, z.core.$strict>, z.ZodObject<{
                        kind: z.ZodLiteral<"service">;
                        host: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>], "kind">>;
                    more: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>>;
                tail: z.ZodString;
            }, z.core.$strict>>;
            privateSet: z.ZodBoolean;
            counts: z.ZodOptional<z.ZodObject<{
                questions: z.ZodNumber;
                broke: z.ZodNumber;
                newlyFail: z.ZodNumber;
                newlyPass: z.ZodNumber;
                flaky: z.ZodNumber;
                unchanged: z.ZodNumber;
                excluded: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        realModelRun: z.ZodDiscriminatedUnion<[z.ZodObject<{
            status: z.ZodLiteral<"ran">;
            passed: z.ZodNumber;
            total: z.ZodNumber;
            rerunFailures: z.ZodNumber;
            trust: z.ZodLiteral<"real">;
        }, z.core.$strict>, z.ZodObject<{
            status: z.ZodLiteral<"not_run">;
            reason: z.ZodEnum<{
                not_connected: "not_connected";
                not_available: "not_available";
                provider_error: "provider_error";
                no_product_key: "no_product_key";
                stopped: "stopped";
                invalid_result: "invalid_result";
            }>;
        }, z.core.$strict>], "status">;
        promptWithoutEval: z.ZodBoolean;
        oldNewLines: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    proof: z.ZodOptional<z.ZodObject<{
        verdicts: z.ZodArray<z.ZodObject<{
            checkId: z.ZodOptional<z.ZodString>;
            testId: z.ZodOptional<z.ZodString>;
            verdict: z.ZodEnum<{
                proves_change: "proves_change";
                could_not_run_on_old: "could_not_run_on_old";
                does_not_prove: "does_not_prove";
                not_checked: "not_checked";
                not_applicable: "not_applicable";
            }>;
            reason: z.ZodOptional<z.ZodEnum<{
                budget: "budget";
                timed_out: "timed_out";
                stopped: "stopped";
                assertion_failed_on_old: "assertion_failed_on_old";
                new_code_missing_on_old: "new_code_missing_on_old";
                load_failure_on_old: "load_failure_on_old";
                unrecognized_failure_on_old: "unrecognized_failure_on_old";
                passed_on_old: "passed_on_old";
                test_missing_on_old: "test_missing_on_old";
                infrastructure: "infrastructure";
                not_passed_on_new: "not_passed_on_new";
                not_a_test_check: "not_a_test_check";
                failed_on_old: "failed_on_old";
                needs_change_to_load: "needs_change_to_load";
                old_code_does_not_build: "old_code_does_not_build";
                hidden_environment_in_work_tree: "hidden_environment_in_work_tree";
            }>>;
        }, z.core.$strict>>;
        provenCount: z.ZodNumber;
        loadFailureOnOld: z.ZodNumber;
        heldDraft: z.ZodBoolean;
        override: z.ZodOptional<z.ZodObject<{
            actorId: z.ZodString;
            at: z.ZodString;
            reason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    weakening: z.ZodOptional<z.ZodObject<{
        skipRise: z.ZodOptional<z.ZodObject<{
            before: z.ZodNumber;
            after: z.ZodNumber;
        }, z.core.$strict>>;
        removedTests: z.ZodArray<z.ZodString>;
        absentOnNew: z.ZodArray<z.ZodString>;
        absentOnNewCount: z.ZodOptional<z.ZodNumber>;
        changedTestConfig: z.ZodArray<z.ZodString>;
        changedSnapshots: z.ZodArray<z.ZodString>;
        changedFixtures: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    flags: z.ZodOptional<z.ZodObject<{
        instructionFiles: z.ZodArray<z.ZodString>;
        ciExecutedFiles: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        kind: z.ZodString;
        backing: z.ZodEnum<{
            none: "none";
            local: "local";
            project_image: "project_image";
            emulated: "emulated";
            test_account: "test_account";
            vendor_test: "vendor_test";
            fake: "fake";
        }>;
        label: z.ZodEnum<{
            real: "real";
            not_available: "not_available";
            test_account: "test_account";
            vendor_test: "vendor_test";
            real_project_image: "real_project_image";
            company_approved: "company_approved";
            rovara_local_aws: "rovara_local_aws";
            recorded_fake: "recorded_fake";
            hand_written_fake: "hand_written_fake";
            rovara_made_fake: "rovara_made_fake";
            faked_by_tests: "faked_by_tests";
        }>;
        trust: z.ZodEnum<{
            real: "real";
            recorded: "recorded";
            simulated: "simulated";
            made_by_rovara: "made_by_rovara";
            no_outside_calls: "no_outside_calls";
        }>;
        recordedOn: z.ZodOptional<z.ZodString>;
        mock: z.ZodOptional<z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            branch: z.ZodString;
            madeIn: z.ZodEnum<{
                setup: "setup";
                this_task: "this_task";
                merged: "merged";
            }>;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            link: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        recording: z.ZodOptional<z.ZodObject<{
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
                customer_bucket: "customer_bucket";
                local_file: "local_file";
            }>;
            recordedOn: z.ZodString;
        }, z.core.$strict>>;
        protocol: z.ZodOptional<z.ZodString>;
        spec: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    tests: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
    }, z.core.$strict>>>;
    meters: z.ZodOptional<z.ZodObject<{
        modelUsd: z.ZodNumber;
        machineMinutes: z.ZodNumber;
        machineUsd: z.ZodNumber;
        caps: z.ZodObject<{
            modelUsd: z.ZodNumber;
            machineMinutes: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    notTested: z.ZodArray<z.ZodObject<{
        what: z.ZodString;
        reason: z.ZodString;
        kind: z.ZodOptional<z.ZodEnum<{
            check: "check";
            environment: "environment";
            claim: "claim";
            scenario: "scenario";
            mocked_service: "mocked_service";
            not_selected: "not_selected";
        }>>;
        id: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    environment: z.ZodOptional<z.ZodObject<{
        tier: z.ZodEnum<{
            sandbox: "sandbox";
            preview: "preview";
            shared: "shared";
        }>;
        envRevision: z.ZodNumber;
        services: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            mode: z.ZodEnum<{
                preprod: "preprod";
                mocked: "mocked";
                "live-forbidden": "live-forbidden";
            }>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            schemaVersion: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            unrecordedAnswered: z.ZodOptional<z.ZodNumber>;
            newAnswers: z.ZodOptional<z.ZodNumber>;
            newAnswersDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            backing: z.ZodEnum<{
                none: "none";
                local: "local";
                project_image: "project_image";
                emulated: "emulated";
                test_account: "test_account";
                vendor_test: "vendor_test";
                fake: "fake";
            }>;
            label: z.ZodEnum<{
                real: "real";
                not_available: "not_available";
                test_account: "test_account";
                vendor_test: "vendor_test";
                real_project_image: "real_project_image";
                company_approved: "company_approved";
                rovara_local_aws: "rovara_local_aws";
                recorded_fake: "recorded_fake";
                hand_written_fake: "hand_written_fake";
                rovara_made_fake: "rovara_made_fake";
                faked_by_tests: "faked_by_tests";
            }>;
            imageDigest: z.ZodOptional<z.ZodString>;
            fixtureRevision: z.ZodOptional<z.ZodNumber>;
            recordedAt: z.ZodOptional<z.ZodString>;
            approvedAt: z.ZodOptional<z.ZodString>;
            mockSpecResult: z.ZodOptional<z.ZodEnum<{
                matches: "matches";
                mismatch: "mismatch";
                no_spec: "no_spec";
            }>>;
            mockSpecVendor: z.ZodOptional<z.ZodEnum<{
                github: "github";
                stripe: "stripe";
            }>>;
            madeUpAnswers: z.ZodOptional<z.ZodNumber>;
            testsNotRun: z.ZodOptional<z.ZodNumber>;
            fellBack: z.ZodOptional<z.ZodObject<{
                from: z.ZodEnum<{
                    local: "local";
                    project_image: "project_image";
                    emulated: "emulated";
                    test_account: "test_account";
                    vendor_test: "vendor_test";
                }>;
                reason: z.ZodEnum<{
                    test_account_unreachable: "test_account_unreachable";
                    test_account_expired: "test_account_expired";
                    test_account_busy: "test_account_busy";
                    did_not_start: "did_not_start";
                }>;
            }, z.core.$strict>>;
            startedMs: z.ZodOptional<z.ZodNumber>;
            usage: z.ZodOptional<z.ZodObject<{
                requests: z.ZodNumber;
                unmatched: z.ZodNumber;
                faults: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        data: z.ZodLiteral<"synthetic">;
        accounts: z.ZodArray<z.ZodObject<{
            profileId: z.ZodString;
            kind: z.ZodEnum<{
                run_scoped: "run_scoped";
                registered: "registered";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    selection: z.ZodOptional<z.ZodObject<{
        method: z.ZodEnum<{
            full: "full";
            coverage_map: "coverage_map";
            import_graph: "import_graph";
            declared: "declared";
        }>;
        selected: z.ZodNumber;
        total: z.ZodNumber;
        mapAgeHours: z.ZodOptional<z.ZodNumber>;
        fallbackReason: z.ZodOptional<z.ZodEnum<{
            full_suite_on_path: "full_suite_on_path";
            map_missing: "map_missing";
            map_stale: "map_stale";
            unknown_file: "unknown_file";
            over_selected: "over_selected";
            no_template: "no_template";
        }>>;
        lastFullRun: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            status: z.ZodEnum<{
                failed: "failed";
                passed: "passed";
            }>;
            passed: z.ZodNumber;
            total: z.ZodNumber;
            flaky: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    api: z.ZodOptional<z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        samples: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        diff: z.ZodEnum<{
            none: "none";
            changed: "changed";
            no_baseline: "no_baseline";
        }>;
        changedPaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>>;
    browser: z.ZodOptional<z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        strip: z.ZodObject<{
            before: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
            after: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        video: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        trace: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        consoleErrors: z.ZodOptional<z.ZodNumber>;
        withheld: z.ZodOptional<z.ZodArray<z.ZodObject<{
            artifact: z.ZodEnum<{
                trace: "trace";
                video: "video";
            }>;
            reason: z.ZodEnum<{
                account_not_run_scoped: "account_not_run_scoped";
                tier_not_allowed: "tier_not_allowed";
                data_not_synthetic: "data_not_synthetic";
                company_setting_off: "company_setting_off";
                revocation_not_confirmed: "revocation_not_confirmed";
                size_over_cap: "size_over_cap";
                upload_failed: "upload_failed";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>>;
    checks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodString;
        label: z.ZodString;
        command: z.ZodOptional<z.ZodString>;
        stage: z.ZodOptional<z.ZodEnum<{
            sandbox: "sandbox";
            sealed: "sealed";
            confirm: "confirm";
            followup: "followup";
            imported: "imported";
        }>>;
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
        runBy: z.ZodOptional<z.ZodEnum<{
            rovara: "rovara";
            imported: "imported";
        }>>;
        durationMs: z.ZodNumber;
        exitCode: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        tests: z.ZodOptional<z.ZodObject<{
            total: z.ZodNumber;
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            skipped: z.ZodNumber;
            errored: z.ZodNumber;
            skippedBefore: z.ZodOptional<z.ZodNumber>;
            skippedAfter: z.ZodOptional<z.ZodNumber>;
            absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
            absentOnNewCount: z.ZodOptional<z.ZodNumber>;
            flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
            flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
            names: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                unlisted: z.ZodOptional<z.ZodLiteral<true>>;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                    errored: "errored";
                }>;
                proof: z.ZodOptional<z.ZodEnum<{
                    proves_change: "proves_change";
                    could_not_run_on_old: "could_not_run_on_old";
                    does_not_prove: "does_not_prove";
                    not_checked: "not_checked";
                    not_applicable: "not_applicable";
                }>>;
                durationMs: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            newTests: z.ZodArray<z.ZodString>;
            failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
                testId: z.ZodString;
                cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"change">;
                    paths: z.ZodArray<z.ZodString>;
                    pathsCount: z.ZodNumber;
                    commit: z.ZodOptional<z.ZodString>;
                    basis: z.ZodArray<z.ZodEnum<{
                        named_in_failure: "named_in_failure";
                        own_test_file: "own_test_file";
                    }>>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"unknown">;
                    reason: z.ZodEnum<{
                        no_failure_details: "no_failure_details";
                        no_changed_file_named: "no_changed_file_named";
                        weak_evidence: "weak_evidence";
                        several_changes: "several_changes";
                    }>;
                }, z.core.$strict>], "kind">;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        coverage: z.ZodOptional<z.ZodObject<{
            linesChanged: z.ZodNumber;
            linesCovered: z.ZodNumber;
            files: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                uncovered: z.ZodArray<z.ZodNumber>;
            }, z.core.$strict>>;
            unlistedFiles: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        findings: z.ZodOptional<z.ZodObject<{
            tool: z.ZodString;
            newCount: z.ZodNumber;
            bySeverity: z.ZodObject<{
                critical: z.ZodNumber;
                high: z.ZodNumber;
                medium: z.ZodNumber;
                low: z.ZodNumber;
                info: z.ZodNumber;
            }, z.core.$strict>;
            items: z.ZodArray<z.ZodObject<{
                ruleId: z.ZodString;
                severity: z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                    critical: "critical";
                    info: "info";
                }>;
                path: z.ZodString;
                line: z.ZodNumber;
                message: z.ZodString;
            }, z.core.$strict>>;
            unverified: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        migrations: z.ZodOptional<z.ZodObject<{
            applied: z.ZodArray<z.ZodString>;
            rolledBack: z.ZodNullable<z.ZodBoolean>;
            schemaChanges: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        outputTailRef: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                jpeg: "jpeg";
                webm: "webm";
                trace_zip: "trace_zip";
                api_sample_json: "api_sample_json";
                log_txt: "log_txt";
            }>;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            retentionClass: z.ZodEnum<{
                "evidence-short": "evidence-short";
                "evidence-std": "evidence-std";
                "evidence-record": "evidence-record";
            }>;
        }, z.core.$strict>>;
        measures: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            unit: z.ZodString;
            base: z.ZodNumber;
            head: z.ZodNumber;
            spread: z.ZodOptional<z.ZodNumber>;
            direction: z.ZodEnum<{
                up_good: "up_good";
                down_good: "down_good";
            }>;
            band: z.ZodOptional<z.ZodObject<{
                low: z.ZodNumber;
                high: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        pairs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            before: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
            after: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
            diff: z.ZodOptional<z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        traces: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            before: z.ZodType<import("./browser-evidence-trace.js").BrowserTrace, unknown, z.core.$ZodTypeInternals<import("./browser-evidence-trace.js").BrowserTrace, unknown>>;
            after: z.ZodType<import("./browser-evidence-trace.js").BrowserTrace, unknown, z.core.$ZodTypeInternals<import("./browser-evidence-trace.js").BrowserTrace, unknown>>;
        }, z.core.$strict>>>;
        assertions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            before: z.ZodEnum<{
                not_run: "not_run";
                pass: "pass";
                fail: "fail";
                needs_sign_in: "needs_sign_in";
            }>;
            after: z.ZodEnum<{
                not_run: "not_run";
                pass: "pass";
                fail: "fail";
                needs_sign_in: "needs_sign_in";
            }>;
        }, z.core.$strict>>>;
        assertionsFor: z.ZodOptional<z.ZodString>;
        signedIn: z.ZodOptional<z.ZodArray<z.ZodObject<{
            claimId: z.ZodString;
            status: z.ZodEnum<{
                not_run: "not_run";
                ran: "ran";
            }>;
        }, z.core.$loose>>>;
        signedInFor: z.ZodOptional<z.ZodString>;
        signedInMeasures: z.ZodOptional<z.ZodArray<z.ZodObject<{
            claimId: z.ZodString;
            status: z.ZodEnum<{
                not_run: "not_run";
                ran: "ran";
            }>;
        }, z.core.$loose>>>;
        signedInMeasuresFor: z.ZodOptional<z.ZodString>;
        measureRun: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodLiteral<"page-measure-run/v1">;
        }, z.core.$loose>>;
        measureRunFor: z.ZodOptional<z.ZodString>;
        states: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            checks: z.ZodArray<z.ZodString>;
            viewport: z.ZodObject<{
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>;
            before: z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>;
            after: z.ZodObject<{
                kind: z.ZodEnum<{
                    jpeg: "jpeg";
                    webm: "webm";
                    trace_zip: "trace_zip";
                    api_sample_json: "api_sample_json";
                    log_txt: "log_txt";
                }>;
                sha256: z.ZodString;
                bytes: z.ZodNumber;
                retentionClass: z.ZodEnum<{
                    "evidence-short": "evidence-short";
                    "evidence-std": "evidence-std";
                    "evidence-record": "evidence-record";
                }>;
            }, z.core.$strict>;
        }, z.core.$strict>>>;
        attribution: z.ZodOptional<z.ZodEnum<{
            none: "none";
            per_test: "per_test";
            per_check: "per_check";
        }>>;
        trust: z.ZodOptional<z.ZodEnum<{
            real: "real";
            recorded: "recorded";
            simulated: "simulated";
            made_by_rovara: "made_by_rovara";
            no_outside_calls: "no_outside_calls";
        }>>;
        proofBasis: z.ZodOptional<z.ZodEnum<{
            scripted_ai_replies: "scripted_ai_replies";
        }>>;
    }, z.core.$strict>>;
    schemaVersion: z.ZodLiteral<2>;
    candidate: z.ZodObject<{
        digest: z.ZodString;
        repositories: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            baseBranch: z.ZodString;
            baseCommit: z.ZodString;
            headCommit: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    producer: z.ZodObject<{
        edition: z.ZodEnum<{
            code: "code";
            cloud: "cloud";
        }>;
        isolation: z.ZodEnum<{
            sandbox: "sandbox";
            developer_machine: "developer_machine";
            sealed: "sealed";
            imported: "imported";
        }>;
    }, z.core.$strict>;
    level: z.ZodObject<{
        reached: z.ZodEnum<{
            their_ci: "their_ci";
            rovara_real_run: "rovara_real_run";
            sandbox_only: "sandbox_only";
            no_ci: "no_ci";
            ci_not_readable: "ci_not_readable";
        }>;
        required: z.ZodArray<z.ZodString>;
        weakest: z.ZodOptional<z.ZodObject<{
            stageId: z.ZodString;
            words: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    result: z.ZodEnum<{
        verified: "verified";
        code_failed: "code_failed";
        partially_verified: "partially_verified";
        blocked_by_environment: "blocked_by_environment";
    }>;
}, z.core.$strict>;
export type EvidencePackV2 = z.infer<typeof EvidencePackV2Schema>;
export type EvidenceCheckV2 = EvidencePackV2["checks"][number];
/** What a reader gives: unknown fields kept, a value of an enum it does not know as `NEWER_VALUE`. */
export type EvidencePackV2Read = TolerantRead<EvidencePackV2>;
/** What a reader met that it does not know. Each list is cut at `NEWER_EVIDENCE_LISTED` entries and every entry is bounded and safe to print (it came from the pack: a path has only letters, digits and `_$-.[]`, a kind is made inert); the flags are exact. */
export interface NewerEvidence {
    /** Fields a newer writer added, by path (`hologram`, `checks[2].coverage.extra`), and parts this reader could not read at all (by path). */
    unknownParts: string[];
    /** Check kinds this build has not registered. */
    unknownKinds: string[];
    /** An enum had a value this build does not know (it reads as `NEWER_VALUE`). */
    unknownValues: boolean;
    /** Checks that could not be read, or were beyond the limit: counted, left out. */
    unreadableChecks: number;
}
export declare const NEWER_EVIDENCE_LISTED = 20;
export declare const noNewerEvidence: () => NewerEvidence;
export declare function hasNewerEvidence(newer: NewerEvidence): boolean;
export type EvidencePackRead = {
    status: "v1";
    pack: EvidencePack;
} | {
    status: "v2";
    pack: EvidencePackV2Read;
    newer: NewerEvidence;
} | {
    status: "newer";
    schemaVersion: number;
    candidateDigest?: string;
} | {
    status: "unreadable";
    reason: "not_json" | "too_large" | "not_a_pack" | "core_invalid";
};
/**
 * The reader rule for every version of the pack. Never throws and never fails on what it does not know:
 *   - a value larger or deeper than the reader reads is `unreadable` (`too_large`), before anything else is done with it;
 *   - version 1: the strict v1 parse, as before (a v1 pack that does not parse is `unreadable`);
 *   - version 2: the core (version, candidate, producer, level, result) is strict, so a pack that cannot say what it is for or where it ran is `unreadable`. Everything else is read by `tolerantRead`: unknown fields are KEPT
 *     (a `__proto__` key too, as an ordinary own key) and reported by path at every level, an enum value it does not know reads as `NEWER_VALUE`, an unknown check kind is kept, a part that cannot be read is left out and
 *     reported, and a check that cannot be read, is inconsistent (covered lines above changed lines, more than 2,000 test names in all) or is beyond the 64-check limit is left out and counted. All of it is in `newer`;
 *   - a later version: `newer`, not parsed, with the candidate digest when it is there.
 */
export declare function readEvidencePack(input: unknown): EvidencePackRead;
/** `readEvidencePack` for stored text: larger than `EVIDENCE_V2_MAX_BYTES` is refused before it is even encoded (a string is at least as many bytes as it has characters), and text that is not JSON is `unreadable`. */
export declare function readEvidencePackText(text: string): EvidencePackRead;
/** What a v1 pack does not say and a v2 pack must: who ran it, how far it got, and the result. The repositories are unknown to a v1 pack and default to none. */
export interface EvidenceV2Context {
    producer: EvidencePackV2["producer"];
    level: EvidencePackV2["level"];
    result: EvidencePackV2["result"];
    repositories?: EvidencePackV2["candidate"]["repositories"];
}
/**
 * A v1 environment's dependency row as a v2 pack's row, with its trust class (`evidenceDependencyTrustClass`: a recording is Recorded, never Real; a fake that made up answers is Made by Rovara and states no recording
 * day). A v1 row has no kind, so the caller may name one (`other` by default).
 */
export declare function evidenceDependencyV1ToV2(row: EvidenceDependency, kind?: string, pinned?: {
    makesUpAnswers?: boolean | undefined;
}): NonNullable<EvidencePackV2["dependencies"]>[number];
/** A v1 pack as a v2 pack, with everything v1 held kept (`evidencePackV2ToV1` gives the same v1 pack back). Validate the result with `EvidencePackV2Schema` before storing it. */
export declare function evidencePackV1ToV2(pack: EvidencePack, context: EvidenceV2Context): EvidencePackV2;
/**
 * A v2 pack as a v1 pack, for a v1-only reader: what v1 has no place for (producer, level, proof, weakening, dependencies, meters, `measures`, `pairs`) is dropped, and a check kind v1 does not have is `other`.
 * Undefined when the v2 pack does not carry the parts v1 requires (`environment`, `selection`, `api`, `browser`): a pack Rovara built for v2 has no honest v1 form.
 */
export declare function evidencePackV2ToV1(pack: EvidencePackV2): EvidencePack | undefined;
