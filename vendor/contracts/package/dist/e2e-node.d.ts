import { z } from "zod";
import type { E2EFailedRoundSchema, E2EWorkflowDisplayRefSchema, E2EApplicationSelectionRecordSchema, E2EApplicationSelectionFingerprintSchema, E2EApplicationReapprovalSchema, E2EWorkflowProgressSchema, E2EQualifiedRoundSchema } from "./e2e.js";
import { type WorkflowVerificationResults } from "./task-workflow-node.js";
import { type FixtureConversion } from "./service-mocks.js";
type JsonValue = null | boolean | number | string | JsonValue[] | {
    [key: string]: JsonValue;
};
export declare const E2E_WORKER_PROTOCOL: "trusted-e2e/v1";
export declare const E2EWorkerProtocolSchema: z.ZodLiteral<"trusted-e2e/v1">;
export declare function assertE2EWorkerProtocol(protocol: unknown): typeof E2E_WORKER_PROTOCOL;
export declare const E2E_HARD_LIMITS: {
    readonly runTimeoutMs: 1800000;
    readonly startupTimeoutMs: 120000;
    readonly preparationTimeoutMs: 300000;
    readonly caseTimeoutMs: 300000;
    readonly maxActionsPerCase: 100;
    readonly maxModelRequests: 200;
    readonly maxInputTokens: 1000000;
    readonly maxOutputTokens: 100000;
};
export declare const E2E_DEFAULT_LIMITS: {
    readonly runTimeoutMs: 600000;
    readonly startupTimeoutMs: 60000;
    readonly preparationTimeoutMs: 180000;
    readonly caseTimeoutMs: 90000;
    readonly maxActionsPerCase: 30;
    readonly maxModelRequests: 60;
    readonly maxInputTokens: 200000;
    readonly maxOutputTokens: 20000;
    readonly maxSpendUsd: null;
};
export declare const E2EEvidenceScopeSchema: z.ZodEnum<{
    runtime: "runtime";
    source: "source";
    "mock-contract": "mock-contract";
    "external-live": "external-live";
}>;
export type E2EEvidenceScope = z.infer<typeof E2EEvidenceScopeSchema>;
export declare const E2EExecutionModeSchema: z.ZodEnum<{
    "mock-only": "mock-only";
    hybrid: "hybrid";
    "real-runtime": "real-runtime";
}>;
export type E2EExecutionMode = z.infer<typeof E2EExecutionModeSchema>;
export declare const E2ELimitsSchema: z.ZodObject<{
    runTimeoutMs: z.ZodNumber;
    startupTimeoutMs: z.ZodNumber;
    preparationTimeoutMs: z.ZodNumber;
    caseTimeoutMs: z.ZodNumber;
    maxActionsPerCase: z.ZodNumber;
    maxModelRequests: z.ZodNumber;
    maxInputTokens: z.ZodNumber;
    maxOutputTokens: z.ZodNumber;
    maxSpendUsd: z.ZodNullable<z.ZodNumber>;
}, z.core.$strict>;
export type E2ELimits = z.infer<typeof E2ELimitsSchema>;
/**
 * `screenshotMode` (proof and evidence B1) is absent unless a strip is asked for: "all" adds a screenshot at the end of each step of every case (a passing case's strip, at most six frames), "failed" is the
 * default of one screenshot of each failed case. `apiSamples` (B2) records a redacted request/response sample of each API step. Both are optional so a policy written before it, and its digest, read exactly as before.
 */
export declare const E2ECapturePolicySchema: z.ZodObject<{
    screenshots: z.ZodBoolean;
    traces: z.ZodBoolean;
    video: z.ZodBoolean;
    downloads: z.ZodBoolean;
    screenshotMode: z.ZodOptional<z.ZodEnum<{
        failed: "failed";
        all: "all";
    }>>;
    apiSamples: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type E2ECapturePolicy = z.infer<typeof E2ECapturePolicySchema>;
/** The worker feature string of a worker that reads `screenshotMode` and `apiSamples` in the capture policy and writes strip frames and API samples (proof and evidence B1/B2). */
export declare const E2E_CAPTURE_EXTRAS_FEATURE: "task.workflowE2ECaptureExtras.v1";
/** Whether a capture policy uses a field only a worker with `E2E_CAPTURE_EXTRAS_FEATURE` understands. The broker sets the admission reference's `captureExtras` from this, and never sets either field without it. */
export declare function capturePolicyNeedsExtras(capture: Pick<E2ECapturePolicy, "screenshotMode" | "apiSamples">): boolean;
export declare const E2ETargetSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    targetId: z.ZodString;
    applicationId: z.ZodString;
    runtimeProfileId: z.ZodString;
    accountProfileId: z.ZodString;
    kind: z.ZodLiteral<"web">;
    browser: z.ZodEnum<{
        chromium: "chromium";
        firefox: "firefox";
        webkit: "webkit";
    }>;
    viewport: z.ZodObject<{
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    targetId: z.ZodString;
    applicationId: z.ZodString;
    runtimeProfileId: z.ZodString;
    accountProfileId: z.ZodString;
    kind: z.ZodLiteral<"api">;
    protocol: z.ZodLiteral<"http">;
    originRef: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    targetId: z.ZodString;
    applicationId: z.ZodString;
    runtimeProfileId: z.ZodString;
    accountProfileId: z.ZodString;
    kind: z.ZodLiteral<"mobile">;
    os: z.ZodEnum<{
        android: "android";
        ios: "ios";
    }>;
    appId: z.ZodString;
    deviceProfileId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    targetId: z.ZodString;
    applicationId: z.ZodString;
    runtimeProfileId: z.ZodString;
    accountProfileId: z.ZodString;
    kind: z.ZodLiteral<"desktop">;
    os: z.ZodEnum<{
        linux: "linux";
        macos: "macos";
        windows: "windows";
    }>;
    driver: z.ZodEnum<{
        electron: "electron";
        native: "native";
    }>;
    appId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    targetId: z.ZodString;
    applicationId: z.ZodString;
    runtimeProfileId: z.ZodString;
    accountProfileId: z.ZodString;
    kind: z.ZodLiteral<"contract">;
    requestedTargetId: z.ZodString;
    adapterProfileId: z.ZodString;
}, z.core.$strict>], "kind">;
export type E2ETarget = z.infer<typeof E2ETargetSchema>;
export declare const E2EPolicySchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    policyRevision: z.ZodNumber;
    executionMode: z.ZodLiteral<"trusted-scenarios">;
    baselineScenarioIds: z.ZodArray<z.ZodString>;
    targets: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"web">;
        browser: z.ZodEnum<{
            chromium: "chromium";
            firefox: "firefox";
            webkit: "webkit";
        }>;
        viewport: z.ZodObject<{
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"api">;
        protocol: z.ZodLiteral<"http">;
        originRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"mobile">;
        os: z.ZodEnum<{
            android: "android";
            ios: "ios";
        }>;
        appId: z.ZodString;
        deviceProfileId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"desktop">;
        os: z.ZodEnum<{
            linux: "linux";
            macos: "macos";
            windows: "windows";
        }>;
        driver: z.ZodEnum<{
            electron: "electron";
            native: "native";
        }>;
        appId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"contract">;
        requestedTargetId: z.ZodString;
        adapterProfileId: z.ZodString;
    }, z.core.$strict>], "kind">>;
    defaultSandboxProfileId: z.ZodString;
    fallback: z.ZodLiteral<"mock-unconnected">;
    modelRouteRevision: z.ZodNullable<z.ZodString>;
    capture: z.ZodObject<{
        screenshots: z.ZodBoolean;
        traces: z.ZodBoolean;
        video: z.ZodBoolean;
        downloads: z.ZodBoolean;
        screenshotMode: z.ZodOptional<z.ZodEnum<{
            failed: "failed";
            all: "all";
        }>>;
        apiSamples: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>;
    limits: z.ZodObject<{
        runTimeoutMs: z.ZodNumber;
        startupTimeoutMs: z.ZodNumber;
        preparationTimeoutMs: z.ZodNumber;
        caseTimeoutMs: z.ZodNumber;
        maxActionsPerCase: z.ZodNumber;
        maxModelRequests: z.ZodNumber;
        maxInputTokens: z.ZodNumber;
        maxOutputTokens: z.ZodNumber;
        maxSpendUsd: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type E2EPolicy = z.infer<typeof E2EPolicySchema>;
export declare function e2ePolicyDigest(policy: E2EPolicy): string;
export type E2EFailedRound = z.infer<typeof E2EFailedRoundSchema>;
export type E2EWorkflowDisplayRef = z.infer<typeof E2EWorkflowDisplayRefSchema>;
export type E2EApplicationSelectionRecord = z.infer<typeof E2EApplicationSelectionRecordSchema>;
export type E2EApplicationSelectionFingerprint = z.infer<typeof E2EApplicationSelectionFingerprintSchema>;
export declare function e2eApplicationSelectionFingerprint(record: E2EApplicationSelectionRecord): E2EApplicationSelectionFingerprint;
export type E2EApplicationReapproval = z.infer<typeof E2EApplicationReapprovalSchema>;
/** The test accounts whose pinned ref differs between two approvals of one plan, for the re-approval audit. */
export declare function e2eApplicationAccountChanges(previous: E2EApplicationSelectionRecord, current: E2EApplicationSelectionRecord): NonNullable<E2EApplicationReapproval["accounts"]>;
export type E2EWorkflowProgress = z.infer<typeof E2EWorkflowProgressSchema>;
export type E2EQualifiedRound = z.infer<typeof E2EQualifiedRoundSchema>;
/**
 * Server-assigned admission object reference for a separate native CHECKS operation. `kind` is "application" for a browser or API round (and absent for a
 * portable one): the dispatcher uses it to hand such a round only to a worker that lists "task.workflowE2EApplicationChecks" (Ruling BQ, mixed fleet).
 * Neither side trusts the kind alone: the dispatcher (where it can read admissions) and the worker both read the admission and refuse a round whose reference
 * kind and admission schemaVersion disagree.
 */
export declare const E2EWorkflowAdmissionRefSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    kind: z.ZodOptional<z.ZodLiteral<"application">>;
    agentSteps: z.ZodOptional<z.ZodLiteral<true>>;
    captureExtras: z.ZodOptional<z.ZodLiteral<true>>;
    taskId: z.ZodString;
    workflowRevision: z.ZodNumber;
    candidateDigest: z.ZodString;
    roundId: z.ZodString;
    groupRunIds: z.ZodArray<z.ZodString>;
    admissionRef: z.ZodObject<{
        key: z.ZodString;
        sha256: z.ZodString;
        byteLength: z.ZodNumber;
    }, z.core.$strict>;
    purpose: z.ZodOptional<z.ZodEnum<{
        baseline: "baseline";
        replay: "replay";
        grounding: "grounding";
    }>>;
    baseCommitSha: z.ZodOptional<z.ZodString>;
    attempt: z.ZodOptional<z.ZodNumber>;
    sourceRoundId: z.ZodOptional<z.ZodString>;
    planArtifactSha256: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type E2EWorkflowAdmissionRef = z.infer<typeof E2EWorkflowAdmissionRefSchema>;
/**
 * What an application round's evidence may weigh (Ruling BV): the worker refuses to upload more (the group is UNKNOWN, "evidence too large"), the broker accepts and reads no more.
 * They are what the deployed broker can hold and process, of the same order as the portable bound (24 MiB) the evidence references keep. Revisit them with measured sizes.
 */
export declare const E2E_APPLICATION_GROUP_EVIDENCE_MAX_BYTES: number;
/** All of a round's evidence together, the aggregate included: the aggregate holds every group's run once. */
export declare const E2E_APPLICATION_AGGREGATE_EVIDENCE_MAX_BYTES: number;
export declare const E2EWorkflowEvidenceRefSchema: z.ZodObject<{
    key: z.ZodString;
    sha256: z.ZodString;
    byteLength: z.ZodNumber;
}, z.core.$strict>;
export type E2EWorkflowEvidenceRef = z.infer<typeof E2EWorkflowEvidenceRefSchema>;
export declare const E2EWorkflowGroupEvidenceRefSchema: z.ZodObject<{
    groupRunId: z.ZodString;
    evidenceRef: z.ZodObject<{
        key: z.ZodString;
        sha256: z.ZodString;
        byteLength: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type E2EWorkflowGroupEvidenceRef = z.infer<typeof E2EWorkflowGroupEvidenceRefSchema>;
declare const CommandRecipeSchema: z.ZodObject<{
    program: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
    timeoutMs: z.ZodNumber;
    env: z.ZodRecord<z.ZodString, z.ZodString>;
}, z.core.$strict>;
export type E2ECommandRecipe = z.infer<typeof CommandRecipeSchema>;
/**
 * The smallest, largest and default size of the data volume a recipe may ask for, in MiB. The volume is a tmpfs, so every MiB of it is runner memory, next to the app container, its
 * seed and the executor: two concurrent groups at the cap use 1 GiB of the 8 GiB of the smallest size (`m6i.large`, which is also the default size). The cap stays at 512 until the sizes real apps ask for are measured live.
 */
export declare const E2E_DATA_VOLUME_MIN_MIB = 16;
export declare const E2E_DATA_VOLUME_MAX_MIB = 512;
export declare const E2E_DATA_VOLUME_DEFAULT_MIB = 256;
/** The longest a recipe's seed command may run (Task 3.2). */
export declare const E2E_SEED_COMMAND_MAX_TIMEOUT_MS = 60000;
export declare const E2EAppRecipeSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    recipeDigest: z.ZodString;
    build: z.ZodArray<z.ZodObject<{
        program: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
        timeoutMs: z.ZodNumber;
        env: z.ZodRecord<z.ZodString, z.ZodString>;
    }, z.core.$strict>>;
    launch: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"service">;
        start: z.ZodObject<{
            program: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
            timeoutMs: z.ZodNumber;
            env: z.ZodRecord<z.ZodString, z.ZodString>;
        }, z.core.$strict>;
        health: z.ZodObject<{
            path: z.ZodString;
            expectedStatus: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"application">;
        appId: z.ZodString;
        artifactRef: z.ZodString;
        arguments: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"contract">;
        adapterProfileId: z.ZodString;
        operationIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>], "kind">;
    serviceProfileIds: z.ZodArray<z.ZodString>;
    seedProfileId: z.ZodString;
    accountProfileIds: z.ZodArray<z.ZodString>;
    allowedOrigins: z.ZodArray<z.ZodString>;
    seed: z.ZodOptional<z.ZodObject<{
        program: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
        timeoutMs: z.ZodNumber;
        env: z.ZodRecord<z.ZodString, z.ZodString>;
    }, z.core.$strict>>;
    dataSizeMiB: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type E2EAppRecipe = z.infer<typeof E2EAppRecipeSchema>;
/** The seed profile whose accounts file the host writes for the app (`/app/.owned/rovara-accounts.json`) and the recipe's `seed` command reads (Task 3.2). */
export declare const E2E_ACCOUNTS_FILE_SEED_PROFILE: "rovara-accounts-file/v1";
/** The auth profile whose accounts sign in through the app's own login form (Task 3.2). */
export declare const E2E_FORM_LOGIN_AUTH_PROFILE: "rovara-form-login/v1";
/** How long the executor waits for the signed-in marker after submitting the login form. */
export declare const E2E_FORM_LOGIN_SUCCESS_TIMEOUT_MS = 10000;
/**
 * The login form of `rovara-form-login/v1`: the executor opens `path` in a fresh browser context, fills the field named by `usernameTestId` with the account's email and the
 * one named by `passwordTestId` with its password, clicks `submitTestId`, and waits for `successTestId` to be visible. All four are `data-testid` values.
 */
export declare const E2EFormLoginSchema: z.ZodObject<{
    kind: z.ZodLiteral<"form">;
    path: z.ZodString;
    usernameTestId: z.ZodString;
    passwordTestId: z.ZodString;
    submitTestId: z.ZodString;
    successTestId: z.ZodString;
}, z.core.$strict>;
export type E2EFormLogin = z.infer<typeof E2EFormLoginSchema>;
export declare const E2EStepSchema: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
    kind: "choose-file";
    fixtureFileId: string;
} | {
    kind: "set-permission";
    permission: string;
    value: "deny" | "reset" | "grant";
} | {
    kind: "restart-app";
} | {
    kind: "deep-link";
    path: string;
} | {
    kind: "swipe";
    direction: "up" | "down" | "left" | "right";
} | {
    kind: "tap";
    testId: string;
} | {
    kind: "launch-app";
} | {
    kind: "inspect-contract";
    operationId: string;
} | {
    kind: "invoke-contract";
    operationId: string;
    input: string | number | boolean | JsonValue[] | {
        [key: string]: JsonValue;
    } | null;
} | {
    kind: "request";
    requestId: string;
    path: string;
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body: string | number | boolean | JsonValue[] | {
        [key: string]: JsonValue;
    } | null;
} | {
    kind: "agent";
    goal: string;
    maxActions: number;
} | {
    kind: "click";
    testId: string;
} | {
    kind: "fill";
    testId: string;
    value: string;
} | {
    kind: "navigate";
    path: string;
}, unknown>>;
export type E2EStep = z.infer<typeof E2EStepSchema>;
export declare const E2EAssertionSchema: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
    kind: "text";
    testId: string;
    equals: string;
} | {
    kind: "visible";
    testId: string;
    equals: boolean;
} | {
    kind: "csv";
    downloadName: string;
    columns: string[];
    rows: string[][];
} | {
    kind: "http-status";
    path: string;
    method: "GET" | "POST";
    equals: number;
} | {
    kind: "json";
    responseId: string;
    schemaRef: string;
    equals: string | number | boolean | JsonValue[] | {
        [key: string]: JsonValue;
    } | null;
} | {
    kind: "state";
    probeId: string;
    equals: string | number | boolean | JsonValue[] | {
        [key: string]: JsonValue;
    } | null;
    pollTimeoutMs: number;
} | {
    kind: "file";
    fixtureRootId: string;
    relativePath: string;
    sha256: string;
}, unknown>>;
export type E2EAssertion = z.infer<typeof E2EAssertionSchema>;
/**
 * ONE-PLAN 1210 (plan card): the two optional members of a SIGNED-IN browser scenario. `sessionPath` is the way Rovara signs in inside its sandbox (`a` the repository's own test login, `b` a sign-up, `c` a session it mints), the same letters as
 * `SESSION_PATHS` in `signed-in-check.ts` (not imported: that file imports this one; a test pins the two lists together). `role` is the synthetic account the scenario runs as, one of the roles the planner is offered. A scenario with neither is the signed-out
 * or test-account scenario it always was, and its digest is unchanged.
 */
export declare const E2E_SCENARIO_SESSION_PATHS: readonly ["a", "b", "c"];
export declare const E2EScenarioSessionPathSchema: z.ZodEnum<{
    a: "a";
    b: "b";
    c: "c";
}>;
/** The roles a signed-in scenario may run as: Rovara makes one account for each, per run. */
export declare const E2E_SIGNED_IN_ROLES: readonly ["admin", "member"];
export declare const E2EScenarioRoleSchema: z.ZodString;
export declare const E2EScenarioSchema: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
    scenarioId: string;
    requirementId: string;
    requestedTargetIds: string[];
    required: boolean;
    accountProfileId: string;
    minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
    requiredRealComponentIds: string[];
    steps: ({
        kind: "choose-file";
        fixtureFileId: string;
    } | {
        kind: "set-permission";
        permission: string;
        value: "deny" | "reset" | "grant";
    } | {
        kind: "restart-app";
    } | {
        kind: "deep-link";
        path: string;
    } | {
        kind: "swipe";
        direction: "up" | "down" | "left" | "right";
    } | {
        kind: "tap";
        testId: string;
    } | {
        kind: "launch-app";
    } | {
        kind: "inspect-contract";
        operationId: string;
    } | {
        kind: "invoke-contract";
        operationId: string;
        input: string | number | boolean | JsonValue[] | {
            [key: string]: JsonValue;
        } | null;
    } | {
        kind: "request";
        requestId: string;
        path: string;
        method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
        body: string | number | boolean | JsonValue[] | {
            [key: string]: JsonValue;
        } | null;
    } | {
        kind: "agent";
        goal: string;
        maxActions: number;
    } | {
        kind: "click";
        testId: string;
    } | {
        kind: "fill";
        testId: string;
        value: string;
    } | {
        kind: "navigate";
        path: string;
    })[];
    assertions: ({
        kind: "text";
        testId: string;
        equals: string;
    } | {
        kind: "visible";
        testId: string;
        equals: boolean;
    } | {
        kind: "csv";
        downloadName: string;
        columns: string[];
        rows: string[][];
    } | {
        kind: "http-status";
        path: string;
        method: "GET" | "POST";
        equals: number;
    } | {
        kind: "json";
        responseId: string;
        schemaRef: string;
        equals: string | number | boolean | JsonValue[] | {
            [key: string]: JsonValue;
        } | null;
    } | {
        kind: "state";
        probeId: string;
        equals: string | number | boolean | JsonValue[] | {
            [key: string]: JsonValue;
        } | null;
        pollTimeoutMs: number;
    } | {
        kind: "file";
        fixtureRootId: string;
        relativePath: string;
        sha256: string;
    })[];
    sessionPath?: "a" | "b" | "c" | undefined;
    role?: string | undefined;
}, unknown>>;
export type E2EScenario = z.infer<typeof E2EScenarioSchema>;
/** Untrusted feature-plan intent. The broker still derives inherited floors, target availability and evidence bindings. */
export declare const E2EFeaturePlanIntentSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    requestedTargetIds: z.ZodArray<z.ZodString>;
    portableOperationRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
        operationId: z.ZodString;
        applicationId: z.ZodString;
        requestedTargetIds: z.ZodArray<z.ZodString>;
        packageExportSubpath: z.ZodString;
        moduleSpecifier: z.ZodString;
        callableSelector: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"default">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"named">;
            exportName: z.ZodString;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>>>;
    mockFixtureRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
        componentId: z.ZodString;
        requestedTargetId: z.ZodString;
        operationId: z.ZodString;
        sourcePath: z.ZodString;
        sourceSha256: z.ZodString;
    }, z.core.$strict>>>;
    accountContextRefs: z.ZodArray<z.ZodObject<{
        applicationId: z.ZodString;
        profileId: z.ZodString;
        sourcePath: z.ZodString;
        sourceSha256: z.ZodString;
    }, z.core.$strict>>;
    scenarios: z.ZodArray<z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
        scenarioId: string;
        requirementId: string;
        requestedTargetIds: string[];
        required: boolean;
        accountProfileId: string;
        minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
        requiredRealComponentIds: string[];
        steps: ({
            kind: "choose-file";
            fixtureFileId: string;
        } | {
            kind: "set-permission";
            permission: string;
            value: "deny" | "reset" | "grant";
        } | {
            kind: "restart-app";
        } | {
            kind: "deep-link";
            path: string;
        } | {
            kind: "swipe";
            direction: "up" | "down" | "left" | "right";
        } | {
            kind: "tap";
            testId: string;
        } | {
            kind: "launch-app";
        } | {
            kind: "inspect-contract";
            operationId: string;
        } | {
            kind: "invoke-contract";
            operationId: string;
            input: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "request";
            requestId: string;
            path: string;
            method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
            body: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "agent";
            goal: string;
            maxActions: number;
        } | {
            kind: "click";
            testId: string;
        } | {
            kind: "fill";
            testId: string;
            value: string;
        } | {
            kind: "navigate";
            path: string;
        })[];
        assertions: ({
            kind: "text";
            testId: string;
            equals: string;
        } | {
            kind: "visible";
            testId: string;
            equals: boolean;
        } | {
            kind: "csv";
            downloadName: string;
            columns: string[];
            rows: string[][];
        } | {
            kind: "http-status";
            path: string;
            method: "GET" | "POST";
            equals: number;
        } | {
            kind: "json";
            responseId: string;
            schemaRef: string;
            equals: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "state";
            probeId: string;
            equals: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
            pollTimeoutMs: number;
        } | {
            kind: "file";
            fixtureRootId: string;
            relativePath: string;
            sha256: string;
        })[];
        sessionPath?: "a" | "b" | "c" | undefined;
        role?: string | undefined;
    }, unknown>>>;
    semanticExportDeltas: z.ZodArray<z.ZodObject<{
        applicationId: z.ZodString;
        operationId: z.ZodString;
        requestedTargetIds: z.ZodArray<z.ZodString>;
        expectedExportNames: z.ZodArray<z.ZodString>;
        reason: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EFeaturePlanIntent = z.infer<typeof E2EFeaturePlanIntentSchema>;
export declare const E2EScenarioBundleSchema: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
    schemaVersion: 1;
    planDigest: string;
    bundleDigest: string;
    templateVersion: string;
    scenarios: {
        scenarioId: string;
        requirementId: string;
        requestedTargetIds: string[];
        required: boolean;
        accountProfileId: string;
        minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
        requiredRealComponentIds: string[];
        steps: ({
            kind: "choose-file";
            fixtureFileId: string;
        } | {
            kind: "set-permission";
            permission: string;
            value: "deny" | "reset" | "grant";
        } | {
            kind: "restart-app";
        } | {
            kind: "deep-link";
            path: string;
        } | {
            kind: "swipe";
            direction: "up" | "down" | "left" | "right";
        } | {
            kind: "tap";
            testId: string;
        } | {
            kind: "launch-app";
        } | {
            kind: "inspect-contract";
            operationId: string;
        } | {
            kind: "invoke-contract";
            operationId: string;
            input: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "request";
            requestId: string;
            path: string;
            method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
            body: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "agent";
            goal: string;
            maxActions: number;
        } | {
            kind: "click";
            testId: string;
        } | {
            kind: "fill";
            testId: string;
            value: string;
        } | {
            kind: "navigate";
            path: string;
        })[];
        assertions: ({
            kind: "text";
            testId: string;
            equals: string;
        } | {
            kind: "visible";
            testId: string;
            equals: boolean;
        } | {
            kind: "csv";
            downloadName: string;
            columns: string[];
            rows: string[][];
        } | {
            kind: "http-status";
            path: string;
            method: "GET" | "POST";
            equals: number;
        } | {
            kind: "json";
            responseId: string;
            schemaRef: string;
            equals: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "state";
            probeId: string;
            equals: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
            pollTimeoutMs: number;
        } | {
            kind: "file";
            fixtureRootId: string;
            relativePath: string;
            sha256: string;
        })[];
        sessionPath?: "a" | "b" | "c" | undefined;
        role?: string | undefined;
    }[];
}, unknown>>;
export type E2EScenarioBundle = z.infer<typeof E2EScenarioBundleSchema>;
export declare function e2eScenarioBundleDigest(bundle: E2EScenarioBundle): string;
export declare function validateE2EScenarioBundleForPolicy(bundle: unknown, policy: unknown): E2EScenarioBundle;
export declare const E2EApiMockVariantSchema: z.ZodObject<{
    id: z.ZodEnum<{
        success: "success";
        refusal: "refusal";
        "invalid-data": "invalid-data";
    }>;
    inputValue: z.ZodString;
    status: z.ZodNumber;
    body: z.ZodUnknown;
}, z.core.$strict>;
export declare const E2EApiMockFixtureSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"source-backed-api-fixtures/v1">;
    operationId: z.ZodString;
    method: z.ZodLiteral<"GET">;
    path: z.ZodString;
    inputField: z.ZodString;
    variants: z.ZodArray<z.ZodObject<{
        id: z.ZodEnum<{
            success: "success";
            refusal: "refusal";
            "invalid-data": "invalid-data";
        }>;
        inputValue: z.ZodString;
        status: z.ZodNumber;
        body: z.ZodUnknown;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EApiMockFixture = z.infer<typeof E2EApiMockFixtureSchema>;
export declare const E2EMockSpecSchema: z.ZodObject<{
    componentId: z.ZodString;
    requestedTargetId: z.ZodString;
    effectiveTargetId: z.ZodString;
    kind: z.ZodEnum<{
        identity: "identity";
        model: "model";
        api: "api";
        queue: "queue";
        database: "database";
        driver: "driver";
        "device-service": "device-service";
        "os-service": "os-service";
    }>;
    contractDigest: z.ZodString;
    fixtureVersion: z.ZodString;
    sourceRefs: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>;
    reason: z.ZodEnum<{
        declined: "declined";
        unqualified: "unqualified";
        unconnected: "unconnected";
        unapproved: "unapproved";
        "phase-unavailable": "phase-unavailable";
    }>;
    apiFixture: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<"source-backed-api-fixtures/v1">;
        operationId: z.ZodString;
        method: z.ZodLiteral<"GET">;
        path: z.ZodString;
        inputField: z.ZodString;
        variants: z.ZodArray<z.ZodObject<{
            id: z.ZodEnum<{
                success: "success";
                refusal: "refusal";
                "invalid-data": "invalid-data";
            }>;
            inputValue: z.ZodString;
            status: z.ZodNumber;
            body: z.ZodUnknown;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EMockSpec = z.infer<typeof E2EMockSpecSchema>;
/**
 * An E2E checker API fixture as a v2 fixture set (test services TS3, design 7.1): each of its three variants becomes an entry keyed by its query value (`match.query` is the input field), `origin: "imported"`.
 * The fixture names no host, so the caller says which one it is for (`host`, the component's own). A variant whose body is not JSON, or a set that does not parse, is `invalid`; nothing is repaired.
 * Exported for the wiring that retires `E2EApiMockFixture`; nothing calls it yet.
 */
export declare function e2eApiMockFixtureToFixtureSet(fixtureInput: E2EApiMockFixture, options: {
    host: string;
    revision?: number;
}): FixtureConversion;
export declare const E2ERuntimeAvailabilitySchema: z.ZodObject<{
    targetId: z.ZodString;
    profileId: z.ZodString;
    connection: z.ZodEnum<{
        connected: "connected";
        unconnected: "unconnected";
    }>;
    approval: z.ZodEnum<{
        approved: "approved";
        pending: "pending";
        declined: "declined";
    }>;
    qualification: z.ZodEnum<{
        qualified: "qualified";
        unqualified: "unqualified";
    }>;
    authorizationRevision: z.ZodString;
}, z.core.$strict>;
export type E2ERuntimeAvailability = z.infer<typeof E2ERuntimeAvailabilitySchema>;
export declare const E2ECriterionExpectationSchema: z.ZodObject<{
    criterionId: z.ZodString;
    requirementId: z.ZodString;
    scenarioId: z.ZodString;
    requestedTargetId: z.ZodString;
    required: z.ZodBoolean;
    minimumEvidence: z.ZodEnum<{
        runtime: "runtime";
        source: "source";
        "mock-contract": "mock-contract";
        "external-live": "external-live";
    }>;
    requiredRealComponentIds: z.ZodArray<z.ZodString>;
    expectedCaseIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type E2ECriterionExpectation = z.infer<typeof E2ECriterionExpectationSchema>;
export declare const E2ECaseCoverageSchema: z.ZodObject<{
    observedScope: z.ZodEnum<{
        runtime: "runtime";
        source: "source";
        "mock-contract": "mock-contract";
        "external-live": "external-live";
    }>;
    subject: z.ZodEnum<{
        candidate: "candidate";
        fixture: "fixture";
        simulation: "simulation";
    }>;
    executedCandidateParts: z.ZodArray<z.ZodString>;
    realComponentIds: z.ZodArray<z.ZodString>;
    mockedComponentIds: z.ZodArray<z.ZodString>;
    observedMockedComponentIds: z.ZodArray<z.ZodString>;
    unexercisedBehaviors: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type E2ECaseCoverage = z.infer<typeof E2ECaseCoverageSchema>;
export declare const E2EExpectedCaseSchema: z.ZodObject<{
    caseId: z.ZodString;
    criterionId: z.ZodString;
    scenarioId: z.ZodString;
    upstreamTestId: z.ZodString;
    targetId: z.ZodString;
    requestedTargetId: z.ZodString;
    agentId: z.ZodString;
    repeat: z.ZodLiteral<0>;
    executionDescriptorDigest: z.ZodString;
    accountContextId: z.ZodString;
    accountContextDigest: z.ZodString;
    accountProfileId: z.ZodString;
    assertionDigest: z.ZodString;
    assertionDigests: z.ZodArray<z.ZodString>;
    required: z.ZodBoolean;
    minimumEvidence: z.ZodEnum<{
        runtime: "runtime";
        source: "source";
        "mock-contract": "mock-contract";
        "external-live": "external-live";
    }>;
    requiredRealComponentIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type E2EExpectedCase = z.infer<typeof E2EExpectedCaseSchema>;
export declare const E2EExecutionGroupSchema: z.ZodObject<{
    groupId: z.ZodString;
    targetIds: z.ZodArray<z.ZodString>;
    runtimeProfileId: z.ZodString;
    mode: z.ZodEnum<{
        "mock-only": "mock-only";
        hybrid: "hybrid";
        "real-runtime": "real-runtime";
    }>;
    mockManifestDigest: z.ZodString;
    expectedCases: z.ZodArray<z.ZodObject<{
        caseId: z.ZodString;
        criterionId: z.ZodString;
        scenarioId: z.ZodString;
        upstreamTestId: z.ZodString;
        targetId: z.ZodString;
        requestedTargetId: z.ZodString;
        agentId: z.ZodString;
        repeat: z.ZodLiteral<0>;
        executionDescriptorDigest: z.ZodString;
        accountContextId: z.ZodString;
        accountContextDigest: z.ZodString;
        accountProfileId: z.ZodString;
        assertionDigest: z.ZodString;
        assertionDigests: z.ZodArray<z.ZodString>;
        required: z.ZodBoolean;
        minimumEvidence: z.ZodEnum<{
            runtime: "runtime";
            source: "source";
            "mock-contract": "mock-contract";
            "external-live": "external-live";
        }>;
        requiredRealComponentIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const E2EExecutionPlanSchema: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
    schemaVersion: 1;
    digest: string;
    candidateDigest: string;
    planDigest: string;
    criteria: {
        criterionId: string;
        requirementId: string;
        scenarioId: string;
        requestedTargetId: string;
        required: boolean;
        minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
        requiredRealComponentIds: string[];
        expectedCaseIds: string[];
    }[];
    effectiveTargets: ({
        targetId: string;
        applicationId: string;
        runtimeProfileId: string;
        accountProfileId: string;
        kind: "web";
        browser: "chromium" | "firefox" | "webkit";
        viewport: {
            width: number;
            height: number;
        };
    } | {
        targetId: string;
        applicationId: string;
        runtimeProfileId: string;
        accountProfileId: string;
        kind: "api";
        protocol: "http";
        originRef: string;
    } | {
        targetId: string;
        applicationId: string;
        runtimeProfileId: string;
        accountProfileId: string;
        kind: "mobile";
        os: "android" | "ios";
        appId: string;
        deviceProfileId: string;
    } | {
        targetId: string;
        applicationId: string;
        runtimeProfileId: string;
        accountProfileId: string;
        kind: "desktop";
        os: "linux" | "macos" | "windows";
        driver: "electron" | "native";
        appId: string;
    } | {
        targetId: string;
        applicationId: string;
        runtimeProfileId: string;
        accountProfileId: string;
        kind: "contract";
        requestedTargetId: string;
        adapterProfileId: string;
    })[];
    groups: {
        groupId: string;
        targetIds: string[];
        runtimeProfileId: string;
        mode: "mock-only" | "hybrid" | "real-runtime";
        mockManifestDigest: string;
        expectedCases: {
            caseId: string;
            criterionId: string;
            scenarioId: string;
            upstreamTestId: string;
            targetId: string;
            requestedTargetId: string;
            agentId: string;
            repeat: 0;
            executionDescriptorDigest: string;
            accountContextId: string;
            accountContextDigest: string;
            accountProfileId: string;
            assertionDigest: string;
            assertionDigests: string[];
            required: boolean;
            minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
            requiredRealComponentIds: string[];
        }[];
    }[];
    mocks: {
        componentId: string;
        requestedTargetId: string;
        effectiveTargetId: string;
        kind: "identity" | "model" | "api" | "queue" | "database" | "driver" | "device-service" | "os-service";
        contractDigest: string;
        fixtureVersion: string;
        sourceRefs: {
            path: string;
            sha256: string;
        }[];
        reason: "declined" | "unqualified" | "unconnected" | "unapproved" | "phase-unavailable";
        apiFixture?: {
            schemaVersion: "source-backed-api-fixtures/v1";
            operationId: string;
            method: "GET";
            path: string;
            inputField: string;
            variants: {
                id: "success" | "refusal" | "invalid-data";
                inputValue: string;
                status: number;
                body: unknown;
            }[];
        } | undefined;
    }[];
    unavailableCriteria: {
        criterionId: string;
        reason: string;
    }[];
}, unknown>>;
export type E2EExecutionPlan = z.infer<typeof E2EExecutionPlanSchema>;
export declare function e2eExecutionPlanDigest(plan: E2EExecutionPlan): string;
/** True only when every required criterion in the approved plan has executable, group-bound cases. */
export declare function e2ePlanHasCompleteRequiredCriteria(plan: E2EExecutionPlan): boolean;
export declare const E2EExpectedCaseManifestSchema: z.ZodObject<{
    caseId: z.ZodString;
    criterionId: z.ZodString;
    scenarioId: z.ZodString;
    upstreamTestId: z.ZodString;
    targetId: z.ZodString;
    requestedTargetId: z.ZodString;
    agentId: z.ZodString;
    repeat: z.ZodLiteral<0>;
    executionDescriptorDigest: z.ZodString;
    accountContextId: z.ZodString;
    accountContextDigest: z.ZodString;
    accountProfileId: z.ZodString;
    assertionDigest: z.ZodString;
    assertionDigests: z.ZodArray<z.ZodString>;
    required: z.ZodBoolean;
    minimumEvidence: z.ZodEnum<{
        runtime: "runtime";
        source: "source";
        "mock-contract": "mock-contract";
        "external-live": "external-live";
    }>;
    requiredRealComponentIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export declare const E2ERunBindingSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    runId: z.ZodString;
    roundId: z.ZodString;
    taskId: z.ZodString;
    operationId: z.ZodString;
    operationFence: z.ZodNumber;
    workflowRevision: z.ZodNumber;
    groupId: z.ZodString;
    executionPlanDigest: z.ZodString;
    executionMode: z.ZodEnum<{
        "mock-only": "mock-only";
        hybrid: "hybrid";
        "real-runtime": "real-runtime";
    }>;
    mockManifestDigest: z.ZodString;
    authorizationRevision: z.ZodString;
    candidateDigest: z.ZodString;
    planDigest: z.ZodString;
    policyDigest: z.ZodString;
    bundleDigest: z.ZodString;
    appBuildDigest: z.ZodString;
    environmentDigest: z.ZodString;
    runtimeManifestDigest: z.ZodString;
    modelRouteRevision: z.ZodNullable<z.ZodString>;
    expectedCases: z.ZodArray<z.ZodObject<{
        caseId: z.ZodString;
        criterionId: z.ZodString;
        scenarioId: z.ZodString;
        upstreamTestId: z.ZodString;
        targetId: z.ZodString;
        requestedTargetId: z.ZodString;
        agentId: z.ZodString;
        repeat: z.ZodLiteral<0>;
        executionDescriptorDigest: z.ZodString;
        accountContextId: z.ZodString;
        accountContextDigest: z.ZodString;
        accountProfileId: z.ZodString;
        assertionDigest: z.ZodString;
        assertionDigests: z.ZodArray<z.ZodString>;
        required: z.ZodBoolean;
        minimumEvidence: z.ZodEnum<{
            runtime: "runtime";
            source: "source";
            "mock-contract": "mock-contract";
            "external-live": "external-live";
        }>;
        requiredRealComponentIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    admittedAt: z.ZodString;
    deadlineAt: z.ZodString;
}, z.core.$strict>;
export type E2ERunBinding = z.infer<typeof E2ERunBindingSchema>;
export declare function e2eBindingDigest(binding: E2ERunBinding): string;
export declare const E2ERoundSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    roundId: z.ZodString;
    taskId: z.ZodString;
    operationId: z.ZodString;
    operationFence: z.ZodNumber;
    workflowRevision: z.ZodNumber;
    executionPlanDigest: z.ZodString;
    admittedAt: z.ZodString;
    deadlineAt: z.ZodString;
    limits: z.ZodObject<{
        runTimeoutMs: z.ZodNumber;
        startupTimeoutMs: z.ZodNumber;
        preparationTimeoutMs: z.ZodNumber;
        caseTimeoutMs: z.ZodNumber;
        maxActionsPerCase: z.ZodNumber;
        maxModelRequests: z.ZodNumber;
        maxInputTokens: z.ZodNumber;
        maxOutputTokens: z.ZodNumber;
        maxSpendUsd: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strict>;
    groupBindings: z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        runId: z.ZodString;
        roundId: z.ZodString;
        taskId: z.ZodString;
        operationId: z.ZodString;
        operationFence: z.ZodNumber;
        workflowRevision: z.ZodNumber;
        groupId: z.ZodString;
        executionPlanDigest: z.ZodString;
        executionMode: z.ZodEnum<{
            "mock-only": "mock-only";
            hybrid: "hybrid";
            "real-runtime": "real-runtime";
        }>;
        mockManifestDigest: z.ZodString;
        authorizationRevision: z.ZodString;
        candidateDigest: z.ZodString;
        planDigest: z.ZodString;
        policyDigest: z.ZodString;
        bundleDigest: z.ZodString;
        appBuildDigest: z.ZodString;
        environmentDigest: z.ZodString;
        runtimeManifestDigest: z.ZodString;
        modelRouteRevision: z.ZodNullable<z.ZodString>;
        expectedCases: z.ZodArray<z.ZodObject<{
            caseId: z.ZodString;
            criterionId: z.ZodString;
            scenarioId: z.ZodString;
            upstreamTestId: z.ZodString;
            targetId: z.ZodString;
            requestedTargetId: z.ZodString;
            agentId: z.ZodString;
            repeat: z.ZodLiteral<0>;
            executionDescriptorDigest: z.ZodString;
            accountContextId: z.ZodString;
            accountContextDigest: z.ZodString;
            accountProfileId: z.ZodString;
            assertionDigest: z.ZodString;
            assertionDigests: z.ZodArray<z.ZodString>;
            required: z.ZodBoolean;
            minimumEvidence: z.ZodEnum<{
                runtime: "runtime";
                source: "source";
                "mock-contract": "mock-contract";
                "external-live": "external-live";
            }>;
            requiredRealComponentIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        admittedAt: z.ZodString;
        deadlineAt: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2ERound = z.infer<typeof E2ERoundSchema>;
export declare const E2ECaseStatusSchema: z.ZodEnum<{
    unavailable: "unavailable";
    skipped: "skipped";
    failed: "failed";
    passed: "passed";
    unstable: "unstable";
    stale: "stale";
    cancelled: "cancelled";
}>;
export type E2ECaseStatus = z.infer<typeof E2ECaseStatusSchema>;
export declare const E2EArtifactRefSchema: z.ZodObject<{
    artifactId: z.ZodString;
    sha256: z.ZodString;
    bytes: z.ZodNumber;
    mediaType: z.ZodString;
    kind: z.ZodEnum<{
        report: "report";
        video: "video";
        screenshot: "screenshot";
        download: "download";
    }>;
    captureQualification: z.ZodEnum<{
        synthetic: "synthetic";
        redacted: "redacted";
        restricted: "restricted";
    }>;
}, z.core.$strict>;
export type E2EArtifactRef = z.infer<typeof E2EArtifactRefSchema>;
export declare const E2EAssertionReceiptSchema: z.ZodObject<{
    assertionIndex: z.ZodNumber;
    assertionDigest: z.ZodString;
    status: z.ZodEnum<{
        unavailable: "unavailable";
        skipped: "skipped";
        failed: "failed";
        passed: "passed";
        unstable: "unstable";
        stale: "stale";
        cancelled: "cancelled";
    }>;
    reason: z.ZodString;
}, z.core.$strict>;
export type E2EAssertionReceipt = z.infer<typeof E2EAssertionReceiptSchema>;
export declare const E2ECaseResultSchema: z.ZodObject<{
    caseId: z.ZodString;
    executionDescriptorDigest: z.ZodString;
    accountContextId: z.ZodString;
    accountContextDigest: z.ZodString;
    status: z.ZodEnum<{
        unavailable: "unavailable";
        skipped: "skipped";
        failed: "failed";
        passed: "passed";
        unstable: "unstable";
        stale: "stale";
        cancelled: "cancelled";
    }>;
    reason: z.ZodString;
    attemptCount: z.ZodNumber;
    assertionDigest: z.ZodString;
    assertionReceipts: z.ZodArray<z.ZodObject<{
        assertionIndex: z.ZodNumber;
        assertionDigest: z.ZodString;
        status: z.ZodEnum<{
            unavailable: "unavailable";
            skipped: "skipped";
            failed: "failed";
            passed: "passed";
            unstable: "unstable";
            stale: "stale";
            cancelled: "cancelled";
        }>;
        reason: z.ZodString;
    }, z.core.$strict>>;
    artifacts: z.ZodArray<z.ZodObject<{
        artifactId: z.ZodString;
        sha256: z.ZodString;
        bytes: z.ZodNumber;
        mediaType: z.ZodString;
        kind: z.ZodEnum<{
            report: "report";
            video: "video";
            screenshot: "screenshot";
            download: "download";
        }>;
        captureQualification: z.ZodEnum<{
            synthetic: "synthetic";
            redacted: "redacted";
            restricted: "restricted";
        }>;
    }, z.core.$strict>>;
    coverage: z.ZodObject<{
        observedScope: z.ZodEnum<{
            runtime: "runtime";
            source: "source";
            "mock-contract": "mock-contract";
            "external-live": "external-live";
        }>;
        subject: z.ZodEnum<{
            candidate: "candidate";
            fixture: "fixture";
            simulation: "simulation";
        }>;
        executedCandidateParts: z.ZodArray<z.ZodString>;
        realComponentIds: z.ZodArray<z.ZodString>;
        mockedComponentIds: z.ZodArray<z.ZodString>;
        observedMockedComponentIds: z.ZodArray<z.ZodString>;
        unexercisedBehaviors: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    mockedOrigins: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type E2ECaseResult = z.infer<typeof E2ECaseResultSchema>;
export declare const E2EQualifiedResultSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    binding: z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        runId: z.ZodString;
        roundId: z.ZodString;
        taskId: z.ZodString;
        operationId: z.ZodString;
        operationFence: z.ZodNumber;
        workflowRevision: z.ZodNumber;
        groupId: z.ZodString;
        executionPlanDigest: z.ZodString;
        executionMode: z.ZodEnum<{
            "mock-only": "mock-only";
            hybrid: "hybrid";
            "real-runtime": "real-runtime";
        }>;
        mockManifestDigest: z.ZodString;
        authorizationRevision: z.ZodString;
        candidateDigest: z.ZodString;
        planDigest: z.ZodString;
        policyDigest: z.ZodString;
        bundleDigest: z.ZodString;
        appBuildDigest: z.ZodString;
        environmentDigest: z.ZodString;
        runtimeManifestDigest: z.ZodString;
        modelRouteRevision: z.ZodNullable<z.ZodString>;
        expectedCases: z.ZodArray<z.ZodObject<{
            caseId: z.ZodString;
            criterionId: z.ZodString;
            scenarioId: z.ZodString;
            upstreamTestId: z.ZodString;
            targetId: z.ZodString;
            requestedTargetId: z.ZodString;
            agentId: z.ZodString;
            repeat: z.ZodLiteral<0>;
            executionDescriptorDigest: z.ZodString;
            accountContextId: z.ZodString;
            accountContextDigest: z.ZodString;
            accountProfileId: z.ZodString;
            assertionDigest: z.ZodString;
            assertionDigests: z.ZodArray<z.ZodString>;
            required: z.ZodBoolean;
            minimumEvidence: z.ZodEnum<{
                runtime: "runtime";
                source: "source";
                "mock-contract": "mock-contract";
                "external-live": "external-live";
            }>;
            requiredRealComponentIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        admittedAt: z.ZodString;
        deadlineAt: z.ZodString;
    }, z.core.$strict>;
    producer: z.ZodString;
    startedAt: z.ZodString;
    finishedAt: z.ZodString;
    receivedAt: z.ZodString;
    status: z.ZodEnum<{
        unavailable: "unavailable";
        skipped: "skipped";
        failed: "failed";
        passed: "passed";
        unstable: "unstable";
        stale: "stale";
        cancelled: "cancelled";
    }>;
    qualification: z.ZodEnum<{
        trusted: "trusted";
        exploratory: "exploratory";
    }>;
    executionMode: z.ZodEnum<{
        "mock-only": "mock-only";
        hybrid: "hybrid";
        "real-runtime": "real-runtime";
    }>;
    reason: z.ZodString;
    cases: z.ZodArray<z.ZodObject<{
        caseId: z.ZodString;
        executionDescriptorDigest: z.ZodString;
        accountContextId: z.ZodString;
        accountContextDigest: z.ZodString;
        status: z.ZodEnum<{
            unavailable: "unavailable";
            skipped: "skipped";
            failed: "failed";
            passed: "passed";
            unstable: "unstable";
            stale: "stale";
            cancelled: "cancelled";
        }>;
        reason: z.ZodString;
        attemptCount: z.ZodNumber;
        assertionDigest: z.ZodString;
        assertionReceipts: z.ZodArray<z.ZodObject<{
            assertionIndex: z.ZodNumber;
            assertionDigest: z.ZodString;
            status: z.ZodEnum<{
                unavailable: "unavailable";
                skipped: "skipped";
                failed: "failed";
                passed: "passed";
                unstable: "unstable";
                stale: "stale";
                cancelled: "cancelled";
            }>;
            reason: z.ZodString;
        }, z.core.$strict>>;
        artifacts: z.ZodArray<z.ZodObject<{
            artifactId: z.ZodString;
            sha256: z.ZodString;
            bytes: z.ZodNumber;
            mediaType: z.ZodString;
            kind: z.ZodEnum<{
                report: "report";
                video: "video";
                screenshot: "screenshot";
                download: "download";
            }>;
            captureQualification: z.ZodEnum<{
                synthetic: "synthetic";
                redacted: "redacted";
                restricted: "restricted";
            }>;
        }, z.core.$strict>>;
        coverage: z.ZodObject<{
            observedScope: z.ZodEnum<{
                runtime: "runtime";
                source: "source";
                "mock-contract": "mock-contract";
                "external-live": "external-live";
            }>;
            subject: z.ZodEnum<{
                candidate: "candidate";
                fixture: "fixture";
                simulation: "simulation";
            }>;
            executedCandidateParts: z.ZodArray<z.ZodString>;
            realComponentIds: z.ZodArray<z.ZodString>;
            mockedComponentIds: z.ZodArray<z.ZodString>;
            observedMockedComponentIds: z.ZodArray<z.ZodString>;
            unexercisedBehaviors: z.ZodArray<z.ZodString>;
        }, z.core.$strict>;
        mockedOrigins: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    rawReportSha256: z.ZodNullable<z.ZodString>;
    modelReceiptIds: z.ZodArray<z.ZodString>;
    cleanup: z.ZodEnum<{
        failed: "failed";
        confirmed: "confirmed";
        pending: "pending";
    }>;
    mockedOrigins: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type E2EQualifiedResult = z.infer<typeof E2EQualifiedResultSchema>;
export declare const E2EProcessResultSchema: z.ZodObject<{
    exitCode: z.ZodNullable<z.ZodNumber>;
    timedOut: z.ZodBoolean;
    aborted: z.ZodBoolean;
}, z.core.$strict>;
export type E2EProcessResult = z.infer<typeof E2EProcessResultSchema>;
export declare function projectE2EVerification(input: E2EQualifiedResult): WorkflowVerificationResults;
export declare function aggregateE2EVerification(planInput: E2EExecutionPlan, resultsInput: E2EQualifiedResult[], currentRoundInput?: E2ERound): WorkflowVerificationResults;
export declare const E2EDiscoveredApplicationSchema: z.ZodObject<{
    applicationId: z.ZodString;
    kind: z.ZodEnum<{
        api: "api";
        web: "web";
        desktop: "desktop";
        mobile: "mobile";
    }>;
    sourcePaths: z.ZodArray<z.ZodString>;
    recipe: z.ZodNullable<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        recipeDigest: z.ZodString;
        build: z.ZodArray<z.ZodObject<{
            program: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
            timeoutMs: z.ZodNumber;
            env: z.ZodRecord<z.ZodString, z.ZodString>;
        }, z.core.$strict>>;
        launch: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"service">;
            start: z.ZodObject<{
                program: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
                timeoutMs: z.ZodNumber;
                env: z.ZodRecord<z.ZodString, z.ZodString>;
            }, z.core.$strict>;
            health: z.ZodObject<{
                path: z.ZodString;
                expectedStatus: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"application">;
            appId: z.ZodString;
            artifactRef: z.ZodString;
            arguments: z.ZodArray<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"contract">;
            adapterProfileId: z.ZodString;
            operationIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>], "kind">;
        serviceProfileIds: z.ZodArray<z.ZodString>;
        seedProfileId: z.ZodString;
        accountProfileIds: z.ZodArray<z.ZodString>;
        allowedOrigins: z.ZodArray<z.ZodString>;
        seed: z.ZodOptional<z.ZodObject<{
            program: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
            timeoutMs: z.ZodNumber;
            env: z.ZodRecord<z.ZodString, z.ZodString>;
        }, z.core.$strict>>;
        dataSizeMiB: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EDiscoveredApplication = z.infer<typeof E2EDiscoveredApplicationSchema>;
export declare const E2EDependencyEdgeSchema: z.ZodObject<{
    fromApplicationId: z.ZodString;
    toComponentId: z.ZodString;
    contractRef: z.ZodNullable<z.ZodString>;
    sourcePaths: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type E2EDependencyEdge = z.infer<typeof E2EDependencyEdgeSchema>;
export declare const E2EMissingInputSchema: z.ZodObject<{
    inputId: z.ZodString;
    targetIds: z.ZodArray<z.ZodString>;
    kind: z.ZodEnum<{
        access: "access";
        runtime: "runtime";
        auth: "auth";
        network: "network";
        "business-rule": "business-rule";
        "target-selection": "target-selection";
    }>;
    disposition: z.ZodEnum<{
        blocking: "blocking";
        "mock-substitutable": "mock-substitutable";
    }>;
    reason: z.ZodString;
    sourcePaths: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type E2EMissingInput = z.infer<typeof E2EMissingInputSchema>;
export declare const E2ERepositoryInspectionSchema: z.ZodObject<{
    candidateDigest: z.ZodString;
    sources: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>;
    applications: z.ZodArray<z.ZodObject<{
        applicationId: z.ZodString;
        kind: z.ZodEnum<{
            api: "api";
            web: "web";
            desktop: "desktop";
            mobile: "mobile";
        }>;
        sourcePaths: z.ZodArray<z.ZodString>;
        recipe: z.ZodNullable<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            recipeDigest: z.ZodString;
            build: z.ZodArray<z.ZodObject<{
                program: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
                timeoutMs: z.ZodNumber;
                env: z.ZodRecord<z.ZodString, z.ZodString>;
            }, z.core.$strict>>;
            launch: z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"service">;
                start: z.ZodObject<{
                    program: z.ZodString;
                    args: z.ZodArray<z.ZodString>;
                    cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
                    timeoutMs: z.ZodNumber;
                    env: z.ZodRecord<z.ZodString, z.ZodString>;
                }, z.core.$strict>;
                health: z.ZodObject<{
                    path: z.ZodString;
                    expectedStatus: z.ZodNumber;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"application">;
                appId: z.ZodString;
                artifactRef: z.ZodString;
                arguments: z.ZodArray<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"contract">;
                adapterProfileId: z.ZodString;
                operationIds: z.ZodArray<z.ZodString>;
            }, z.core.$strict>], "kind">;
            serviceProfileIds: z.ZodArray<z.ZodString>;
            seedProfileId: z.ZodString;
            accountProfileIds: z.ZodArray<z.ZodString>;
            allowedOrigins: z.ZodArray<z.ZodString>;
            seed: z.ZodOptional<z.ZodObject<{
                program: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
                timeoutMs: z.ZodNumber;
                env: z.ZodRecord<z.ZodString, z.ZodString>;
            }, z.core.$strict>>;
            dataSizeMiB: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    proposedTargets: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"web">;
        browser: z.ZodEnum<{
            chromium: "chromium";
            firefox: "firefox";
            webkit: "webkit";
        }>;
        viewport: z.ZodObject<{
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"api">;
        protocol: z.ZodLiteral<"http">;
        originRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"mobile">;
        os: z.ZodEnum<{
            android: "android";
            ios: "ios";
        }>;
        appId: z.ZodString;
        deviceProfileId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"desktop">;
        os: z.ZodEnum<{
            linux: "linux";
            macos: "macos";
            windows: "windows";
        }>;
        driver: z.ZodEnum<{
            electron: "electron";
            native: "native";
        }>;
        appId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"contract">;
        requestedTargetId: z.ZodString;
        adapterProfileId: z.ZodString;
    }, z.core.$strict>], "kind">>;
    dependencyEdges: z.ZodArray<z.ZodObject<{
        fromApplicationId: z.ZodString;
        toComponentId: z.ZodString;
        contractRef: z.ZodNullable<z.ZodString>;
        sourcePaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    proposedScenarios: z.ZodArray<z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
        scenarioId: string;
        requirementId: string;
        requestedTargetIds: string[];
        required: boolean;
        accountProfileId: string;
        minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
        requiredRealComponentIds: string[];
        steps: ({
            kind: "choose-file";
            fixtureFileId: string;
        } | {
            kind: "set-permission";
            permission: string;
            value: "deny" | "reset" | "grant";
        } | {
            kind: "restart-app";
        } | {
            kind: "deep-link";
            path: string;
        } | {
            kind: "swipe";
            direction: "up" | "down" | "left" | "right";
        } | {
            kind: "tap";
            testId: string;
        } | {
            kind: "launch-app";
        } | {
            kind: "inspect-contract";
            operationId: string;
        } | {
            kind: "invoke-contract";
            operationId: string;
            input: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "request";
            requestId: string;
            path: string;
            method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
            body: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "agent";
            goal: string;
            maxActions: number;
        } | {
            kind: "click";
            testId: string;
        } | {
            kind: "fill";
            testId: string;
            value: string;
        } | {
            kind: "navigate";
            path: string;
        })[];
        assertions: ({
            kind: "text";
            testId: string;
            equals: string;
        } | {
            kind: "visible";
            testId: string;
            equals: boolean;
        } | {
            kind: "csv";
            downloadName: string;
            columns: string[];
            rows: string[][];
        } | {
            kind: "http-status";
            path: string;
            method: "GET" | "POST";
            equals: number;
        } | {
            kind: "json";
            responseId: string;
            schemaRef: string;
            equals: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "state";
            probeId: string;
            equals: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
            pollTimeoutMs: number;
        } | {
            kind: "file";
            fixtureRootId: string;
            relativePath: string;
            sha256: string;
        })[];
        sessionPath?: "a" | "b" | "c" | undefined;
        role?: string | undefined;
    }, unknown>>>;
    missingInputs: z.ZodArray<z.ZodObject<{
        inputId: z.ZodString;
        targetIds: z.ZodArray<z.ZodString>;
        kind: z.ZodEnum<{
            access: "access";
            runtime: "runtime";
            auth: "auth";
            network: "network";
            "business-rule": "business-rule";
            "target-selection": "target-selection";
        }>;
        disposition: z.ZodEnum<{
            blocking: "blocking";
            "mock-substitutable": "mock-substitutable";
        }>;
        reason: z.ZodString;
        sourcePaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2ERepositoryInspection = z.infer<typeof E2ERepositoryInspectionSchema>;
export declare const E2ESetupProposalSchema: z.ZodObject<{
    candidateDigest: z.ZodString;
    applications: z.ZodArray<z.ZodObject<{
        applicationId: z.ZodString;
        kind: z.ZodEnum<{
            api: "api";
            web: "web";
            desktop: "desktop";
            mobile: "mobile";
        }>;
        sourcePaths: z.ZodArray<z.ZodString>;
        recipe: z.ZodNullable<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            recipeDigest: z.ZodString;
            build: z.ZodArray<z.ZodObject<{
                program: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
                timeoutMs: z.ZodNumber;
                env: z.ZodRecord<z.ZodString, z.ZodString>;
            }, z.core.$strict>>;
            launch: z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"service">;
                start: z.ZodObject<{
                    program: z.ZodString;
                    args: z.ZodArray<z.ZodString>;
                    cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
                    timeoutMs: z.ZodNumber;
                    env: z.ZodRecord<z.ZodString, z.ZodString>;
                }, z.core.$strict>;
                health: z.ZodObject<{
                    path: z.ZodString;
                    expectedStatus: z.ZodNumber;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"application">;
                appId: z.ZodString;
                artifactRef: z.ZodString;
                arguments: z.ZodArray<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"contract">;
                adapterProfileId: z.ZodString;
                operationIds: z.ZodArray<z.ZodString>;
            }, z.core.$strict>], "kind">;
            serviceProfileIds: z.ZodArray<z.ZodString>;
            seedProfileId: z.ZodString;
            accountProfileIds: z.ZodArray<z.ZodString>;
            allowedOrigins: z.ZodArray<z.ZodString>;
            seed: z.ZodOptional<z.ZodObject<{
                program: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
                timeoutMs: z.ZodNumber;
                env: z.ZodRecord<z.ZodString, z.ZodString>;
            }, z.core.$strict>>;
            dataSizeMiB: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    targets: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"web">;
        browser: z.ZodEnum<{
            chromium: "chromium";
            firefox: "firefox";
            webkit: "webkit";
        }>;
        viewport: z.ZodObject<{
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"api">;
        protocol: z.ZodLiteral<"http">;
        originRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"mobile">;
        os: z.ZodEnum<{
            android: "android";
            ios: "ios";
        }>;
        appId: z.ZodString;
        deviceProfileId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"desktop">;
        os: z.ZodEnum<{
            linux: "linux";
            macos: "macos";
            windows: "windows";
        }>;
        driver: z.ZodEnum<{
            electron: "electron";
            native: "native";
        }>;
        appId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"contract">;
        requestedTargetId: z.ZodString;
        adapterProfileId: z.ZodString;
    }, z.core.$strict>], "kind">>;
    dependencyEdges: z.ZodArray<z.ZodObject<{
        fromApplicationId: z.ZodString;
        toComponentId: z.ZodString;
        contractRef: z.ZodNullable<z.ZodString>;
        sourcePaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    scenarios: z.ZodArray<z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
        scenarioId: string;
        requirementId: string;
        requestedTargetIds: string[];
        required: boolean;
        accountProfileId: string;
        minimumEvidence: "runtime" | "source" | "mock-contract" | "external-live";
        requiredRealComponentIds: string[];
        steps: ({
            kind: "choose-file";
            fixtureFileId: string;
        } | {
            kind: "set-permission";
            permission: string;
            value: "deny" | "reset" | "grant";
        } | {
            kind: "restart-app";
        } | {
            kind: "deep-link";
            path: string;
        } | {
            kind: "swipe";
            direction: "up" | "down" | "left" | "right";
        } | {
            kind: "tap";
            testId: string;
        } | {
            kind: "launch-app";
        } | {
            kind: "inspect-contract";
            operationId: string;
        } | {
            kind: "invoke-contract";
            operationId: string;
            input: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "request";
            requestId: string;
            path: string;
            method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
            body: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "agent";
            goal: string;
            maxActions: number;
        } | {
            kind: "click";
            testId: string;
        } | {
            kind: "fill";
            testId: string;
            value: string;
        } | {
            kind: "navigate";
            path: string;
        })[];
        assertions: ({
            kind: "text";
            testId: string;
            equals: string;
        } | {
            kind: "visible";
            testId: string;
            equals: boolean;
        } | {
            kind: "csv";
            downloadName: string;
            columns: string[];
            rows: string[][];
        } | {
            kind: "http-status";
            path: string;
            method: "GET" | "POST";
            equals: number;
        } | {
            kind: "json";
            responseId: string;
            schemaRef: string;
            equals: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
        } | {
            kind: "state";
            probeId: string;
            equals: string | number | boolean | JsonValue[] | {
                [key: string]: JsonValue;
            } | null;
            pollTimeoutMs: number;
        } | {
            kind: "file";
            fixtureRootId: string;
            relativePath: string;
            sha256: string;
        })[];
        sessionPath?: "a" | "b" | "c" | undefined;
        role?: string | undefined;
    }, unknown>>>;
    sources: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>;
    missingInputs: z.ZodArray<z.ZodObject<{
        inputId: z.ZodString;
        targetIds: z.ZodArray<z.ZodString>;
        kind: z.ZodEnum<{
            access: "access";
            runtime: "runtime";
            auth: "auth";
            network: "network";
            "business-rule": "business-rule";
            "target-selection": "target-selection";
        }>;
        disposition: z.ZodEnum<{
            blocking: "blocking";
            "mock-substitutable": "mock-substitutable";
        }>;
        reason: z.ZodString;
        sourcePaths: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    state: z.ZodEnum<{
        proposed: "proposed";
        "needs-input": "needs-input";
    }>;
}, z.core.$strict>;
export type E2ESetupProposal = z.infer<typeof E2ESetupProposalSchema>;
export declare const E2ESetupViewSchema: z.ZodObject<{
    state: z.ZodEnum<{
        "needs-input": "needs-input";
        "mock-ready": "mock-ready";
        mixed: "mixed";
        "runtime-ready": "runtime-ready";
    }>;
    selectedTargetIds: z.ZodArray<z.ZodString>;
    executionPlanDigest: z.ZodNullable<z.ZodString>;
    blockingInputIds: z.ZodArray<z.ZodString>;
    mockSubstitutableInputIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type E2ESetupView = z.infer<typeof E2ESetupViewSchema>;
export declare const E2EMockBindingSchema: z.ZodObject<{
    componentId: z.ZodString;
    requestedTargetId: z.ZodString;
    effectiveTargetId: z.ZodString;
    binding: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"http">;
        runLocalOrigin: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"in-process">;
        adapterProfileId: z.ZodString;
        fixtureVersion: z.ZodString;
    }, z.core.$strict>], "kind">;
    contractDigest: z.ZodString;
}, z.core.$strict>;
export type E2EMockBinding = z.infer<typeof E2EMockBindingSchema>;
export type E2EMockLease = {
    digest: string;
    bindings: readonly E2EMockBinding[];
    close(signal: AbortSignal): Promise<{
        confirmed: boolean;
    }>;
};
export type E2ECollection = {
    process: z.infer<typeof E2EProcessResultSchema>;
    rawReport: Uint8Array | null;
    observedUpstreamRunId: string | null;
    coverageByCase: ReadonlyMap<string, E2ECaseCoverage>;
    artifacts: E2EArtifactRef[];
    modelReceiptIds: string[];
    startedAt: string;
    finishedAt: string;
    cleanup: E2EQualifiedResult["cleanup"];
};
export type E2EValidationContext = {
    binding: E2ERunBinding;
    producer: string;
    now: string;
    qualification: E2EQualifiedResult["qualification"];
};
export type E2EApplicationRuntime = {
    applicationId: string;
    appBuildManifestDigest: string;
    appRecipe: E2EAppRecipe;
};
export type E2ERuntimeProfile = {
    profileId: string;
    kind: "default-sandbox" | "web" | "api" | "android" | "ios" | "electron" | "native-desktop";
    runtimeManifestDigest: string;
    applications: E2EApplicationRuntime[];
    networkPolicyDigest: string;
    seedDigest: string;
    limits: E2ELimits;
    capture: E2ECapturePolicy;
};
export type CompiledE2ESuite = {
    bundle: E2EScenarioBundle;
    files: ReadonlyMap<string, string>;
    expectedCases: E2EExpectedCase[];
};
export type E2ERunInput = {
    binding: E2ERunBinding;
    suite: CompiledE2ESuite;
    profile: E2ERuntimeProfile;
    modelPermit: E2EModelPermit | null;
};
export type E2ERuntimePorts = {
    allocate(input: E2ERunInput, signal: AbortSignal): Promise<E2ELease>;
};
export type E2ELease = {
    leaseId: string;
    execute(signal: AbortSignal): Promise<E2ECollection>;
    close(signal: AbortSignal): Promise<{
        confirmed: boolean;
    }>;
};
export type E2EModelPermit = {
    permitId: string;
    token: string;
    runId: string;
    taskId: string;
    creatorPrincipal: string;
    routeRevision: string;
    expiresAt: string;
};
export type E2EModelRequest = {
    requestId: string;
    permit: E2EModelPermit;
    prompt: unknown;
    tools: unknown;
    responseFormat: unknown;
    toolChoice: unknown;
    maxOutputTokens: number;
    temperature: number | null;
    stopSequences: string[];
};
export type E2EModelResponse = {
    content: unknown;
    finishReason: string;
    usage: {
        inputTokens: number | null;
        outputTokens: number | null;
    };
    receiptId: string;
};
export type E2EModelTransport = {
    generate(request: E2EModelRequest, signal: AbortSignal): Promise<E2EModelResponse>;
};
export { digest, id, positiveInt, E2E_PROJECT_CHECK_ID, E2EQualifiedRoundSchema, E2EFailedRoundSchema, E2EWorkflowDisplayRefSchema, E2EApplicationSelectionRecordSchema, E2EApplicationReapprovalSchema, E2EWorkflowProgressSchema } from "./e2e.js";
