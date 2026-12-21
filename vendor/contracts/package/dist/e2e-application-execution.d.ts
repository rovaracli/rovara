import { z } from "zod";
import { type E2EApplicationApprovalBinding, type E2EAppArtifactRef, type E2EAppBuildManifest } from "./e2e-application.js";
import { type E2ERound, type E2ERunBinding, type E2EExecutionPlan, type E2EScenarioBundle } from "./e2e-node.js";
import { type E2ERegisteredRuntime } from "./e2e-runtime-registration.js";
import type { E2EApplicationPlanSelectionInput } from "./e2e-application-execution-plan.js";
/**
 * The most a build source manifest may weigh when it is exported for a candidate. The manifest travels inside the application admission (whose own object is
 * bounded at 24 MiB), so it gets a third of that; the worker refuses a candidate whose manifest would be larger and the broker refuses to store one.
 */
export declare const E2E_APPLICATION_BUILD_SOURCE_MANIFEST_MAX_BYTES: number;
export declare const E2EApplicationBuildSourceRefSchema: z.ZodObject<{
    artifactId: z.ZodString;
    sha256: z.ZodString;
    byteLength: z.ZodNumber;
    manifestDigest: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationBuildSourceRef = z.infer<typeof E2EApplicationBuildSourceRefSchema>;
export declare const E2EApplicationBuildSourceManifestSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"e2e-application-build-source-manifest/v1">;
    candidateDigest: z.ZodString;
    repository: z.ZodObject<{
        repositoryId: z.ZodString;
        commitSha: z.ZodString;
        treeSha: z.ZodString;
        baseCommitSha: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    sourceState: z.ZodEnum<{
        "committed-tree": "committed-tree";
        "candidate-index-tree": "candidate-index-tree";
    }>;
    pathPolicy: z.ZodLiteral<"existing-safe-e2e-source-path/v1">;
    treeEntries: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        mode: z.ZodEnum<{
            100644: "100644";
            100755: "100755";
            120000: "120000";
            160000: "160000";
        }>;
        objectId: z.ZodString;
    }, z.core.$strict>>;
    files: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        mode: z.ZodEnum<{
            100644: "100644";
            100755: "100755";
        }>;
        gitBlobId: z.ZodString;
        sha256: z.ZodString;
        byteLength: z.ZodNumber;
    }, z.core.$strict>>;
    omissions: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        mode: z.ZodEnum<{
            100644: "100644";
            100755: "100755";
            120000: "120000";
            160000: "160000";
        }>;
        objectId: z.ZodString;
        reason: z.ZodEnum<{
            symlink: "symlink";
            submodule: "submodule";
            "blocked-path": "blocked-path";
        }>;
    }, z.core.$strict>>;
    archive: z.ZodObject<{
        format: z.ZodLiteral<"e2e-application-build-source-archive/v1">;
        sha256: z.ZodString;
        byteLength: z.ZodNumber;
        fileCount: z.ZodNumber;
    }, z.core.$strict>;
    manifestDigest: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationBuildSourceManifest = z.infer<typeof E2EApplicationBuildSourceManifestSchema>;
export declare const E2EApplicationEvidenceRefSchema: z.ZodObject<{
    artifactId: z.ZodString;
    sha256: z.ZodString;
    byteLength: z.ZodNumber;
    mediaType: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationEvidenceRef = z.infer<typeof E2EApplicationEvidenceRefSchema>;
export declare const E2EApplicationBuildBindingSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"e2e-application-build-binding/v1">;
    preparationId: z.ZodString;
    taskId: z.ZodString;
    workspaceId: z.ZodString;
    operationId: z.ZodString;
    operationFence: z.ZodNumber;
    workflowRevision: z.ZodNumber;
    candidateDigest: z.ZodString;
    planDigest: z.ZodString;
    intentDigest: z.ZodString;
    applicationApprovalDigest: z.ZodString;
    applicationId: z.ZodString;
    recipeDigest: z.ZodString;
    buildSourceManifestDigest: z.ZodString;
    buildSourceSha256: z.ZodString;
    runtimeProfileId: z.ZodString;
    runtimeManifestDigest: z.ZodString;
    deadlineAt: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationBuildBinding = z.infer<typeof E2EApplicationBuildBindingSchema>;
export declare const E2EApplicationCliHostDescriptorSchema: z.ZodObject<{
    entryPointId: z.ZodString;
    entryPointManifestDigest: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationCliHostDescriptor = z.infer<typeof E2EApplicationCliHostDescriptorSchema>;
export declare const E2EApplicationPreparedGroupFactsSchema: z.ZodObject<{
    preparedEnvironmentDigest: z.ZodString;
    originByApplicationId: z.ZodArray<z.ZodObject<{
        applicationId: z.ZodString;
        origin: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EApplicationPreparedGroupFacts = z.infer<typeof E2EApplicationPreparedGroupFactsSchema>;
export declare const E2EApplicationLaunchTargetSchema: z.ZodObject<{
    targetId: z.ZodString;
    profileId: z.ZodString;
    factoryId: z.ZodString;
    factoryManifestDigest: z.ZodString;
    engine: z.ZodNullable<z.ZodObject<{
        name: z.ZodString;
        version: z.ZodString;
        spiVersion: z.ZodLiteral<1>;
        platform: z.ZodString;
        workers: z.ZodOptional<z.ZodNumber>;
        capabilities: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    artifactCapabilities: z.ZodArray<z.ZodEnum<{
        video: "video";
        screenshot: "screenshot";
    }>>;
    stateCapability: z.ZodBoolean;
    app: z.ZodNullable<z.ZodObject<{
        url: z.ZodOptional<z.ZodString>;
        bundleId: z.ZodOptional<z.ZodString>;
        appPath: z.ZodOptional<z.ZodString>;
        identity: z.ZodString;
        environment: z.ZodLiteral<"test">;
        launchArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EApplicationLaunchTarget = z.infer<typeof E2EApplicationLaunchTargetSchema>;
export declare const E2EApplicationPortableProjectionSchema: z.ZodObject<{
    scope: z.ZodObject<{
        candidateDigest: z.ZodString;
        planDigest: z.ZodString;
        intentDigest: z.ZodString;
        approvedSemanticApproval: z.ZodObject<{
            artifactId: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>;
    selectionInput: z.ZodUnknown;
    executionPlan: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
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
    bundle: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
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
                input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "request";
                requestId: string;
                path: string;
                method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "state";
                probeId: string;
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
}, z.core.$strict>;
export type E2EApplicationGroupAdmission = {
    protocol: "trusted-e2e-application/v1";
    outerBinding: E2ERunBinding;
    cliHost: {
        profileId: string;
        descriptor: E2EApplicationCliHostDescriptor;
    };
    preparedEnvironmentDigest: string;
    originByApplicationId: Array<{
        applicationId: string;
        origin: string;
    }>;
    compiledInventoryDigest: string;
    shards: Array<{
        shardId: string;
        targetId: string;
        inventoryDigest: string;
        configDigest: string;
        expectedCaseIds: string[];
    }>;
} | {
    protocol: "trusted-e2e/v1";
    outerBinding: E2ERunBinding;
    childBinding: E2ERunBinding;
    childRound: E2ERound;
    projectionDigest: string;
    compiledInventoryDigest: string;
};
export declare const E2EApplicationGroupAdmissionSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    protocol: z.ZodLiteral<"trusted-e2e-application/v1">;
    outerBinding: z.ZodObject<{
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
    cliHost: z.ZodObject<{
        profileId: z.ZodString;
        descriptor: z.ZodObject<{
            entryPointId: z.ZodString;
            entryPointManifestDigest: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>;
    preparedEnvironmentDigest: z.ZodString;
    originByApplicationId: z.ZodArray<z.ZodObject<{
        applicationId: z.ZodString;
        origin: z.ZodString;
    }, z.core.$strict>>;
    compiledInventoryDigest: z.ZodString;
    shards: z.ZodArray<z.ZodObject<{
        shardId: z.ZodString;
        targetId: z.ZodString;
        inventoryDigest: z.ZodString;
        configDigest: z.ZodString;
        expectedCaseIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    protocol: z.ZodLiteral<"trusted-e2e/v1">;
    outerBinding: z.ZodObject<{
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
    childBinding: z.ZodObject<{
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
    childRound: z.ZodObject<{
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
    projectionDigest: z.ZodString;
    compiledInventoryDigest: z.ZodString;
}, z.core.$strict>], "protocol">;
/** The creator's access as the broker proved it when it admitted the round (a direct membership grant, an org owner's or admin's role, or the locally bound channels), compared again at verification. */
export declare const E2ECreatorAuthoritySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"direct-membership">;
    developerId: z.ZodString;
    project: z.ZodString;
    role: z.ZodEnum<{
        administrator: "administrator";
        developer: "developer";
    }>;
    grantId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"org-role">;
    developerId: z.ZodString;
    project: z.ZodString;
    orgId: z.ZodString;
    role: z.ZodEnum<{
        owner: "owner";
        admin: "admin";
    }>;
    memberUpdatedAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"channel-access">;
    developerId: z.ZodString;
    project: z.ZodString;
    teamId: z.ZodString;
    channelIds: z.ZodArray<z.ZodString>;
    bindings: z.ZodArray<z.ZodObject<{
        channelId: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>], "kind">;
export type E2ECreatorAuthority = z.infer<typeof E2ECreatorAuthoritySchema>;
/**
 * The application admission's schema versions. M1.3 Task 3.4 raised it to v2: its runtime bindings are keyed by `<runtimeProfileId>#<kind>` (a profile registers a web row and an API row, and
 * one plan can run both), where v1 keyed them by the profile alone. The broker builds only v2; v1 still decodes, so an admission stored before the change is read and verified as it was.
 */
export declare const E2E_APPLICATION_ADMISSION_SCHEMA_V1: "workflow-e2e-application-admission/v1";
export declare const E2E_APPLICATION_ADMISSION_SCHEMA_V2: "workflow-e2e-application-admission/v2";
export declare const E2E_APPLICATION_ADMISSION_SCHEMAS: readonly ["workflow-e2e-application-admission/v1", "workflow-e2e-application-admission/v2"];
/** Whether a stored object's `schemaVersion` names an application admission (any version); anything else, a non-string included, is not one. */
export declare function isE2EApplicationAdmissionSchemaVersion(value: unknown): value is (typeof E2E_APPLICATION_ADMISSION_SCHEMAS)[number];
export type E2ERuntimeBindingKind = "web" | "api";
/** The key of a v2 runtime binding: the runtime profile and the target kind it serves, the same suffix as the catalog row's sort key (`linux-x64-web-api-v1#web`). */
export declare function e2eRuntimeBindingKey(runtimeProfileId: string, kind: E2ERuntimeBindingKind): string;
/**
 * The runtime row a compiled group runs on, from a bindings map keyed as the admission keyed it: `<profile>#<kind>` (v2) or the profile alone (v1, which could hold one kind only).
 * A row of another kind than asked for is never returned, so a map that holds the wrong kind under a key finds nothing.
 */
export declare function e2eRuntimeBindingOf(bindings: ReadonlyMap<string, E2ERegisteredRuntime>, runtimeProfileId: string, kind: E2ERuntimeBindingKind): E2ERegisteredRuntime | undefined;
export declare const E2EApplicationExecutionAdmissionSchema: z.ZodObject<{
    schemaVersion: z.ZodEnum<{
        "workflow-e2e-application-admission/v1": "workflow-e2e-application-admission/v1";
        "workflow-e2e-application-admission/v2": "workflow-e2e-application-admission/v2";
    }>;
    taskId: z.ZodString;
    operationId: z.ZodString;
    operationFence: z.ZodNumber;
    workflowRevision: z.ZodNumber;
    candidateDigest: z.ZodString;
    candidateCommitSha: z.ZodString;
    candidateTreeSha: z.ZodString;
    sourceSnapshot: z.ZodObject<{
        candidate: z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            repositories: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                commitSha: z.ZodString;
                treeSha: z.ZodString;
                baseCommitSha: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            digest: z.ZodString;
        }, z.core.$strict>;
        commitSha: z.ZodString;
        treeSha: z.ZodString;
        treeComplete: z.ZodLiteral<true>;
        treePaths: z.ZodArray<z.ZodString>;
        sources: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            sha256: z.ZodString;
            bytesBase64: z.ZodString;
            kind: z.ZodLiteral<"blob">;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    intent: z.ZodObject<{
        schemaVersion: z.ZodLiteral<2>;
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
                input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "request";
                requestId: string;
                path: string;
                method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "state";
                probeId: string;
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
        applicationRuntimeRefs: z.ZodArray<z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            recipeDigest: z.ZodString;
            sourceRefs: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>>;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
        }, z.core.$strict>>;
        unavailableTargetRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            accountProfileId: z.ZodString;
            sourceRefs: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        runtimeAccountRefs: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            profileId: z.ZodString;
            revision: z.ZodNumber;
            definitionDigest: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    intentDigest: z.ZodString;
    selectionInput: z.ZodObject<{
        candidateDigest: z.ZodString;
        expectedCandidate: z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            repositories: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                commitSha: z.ZodString;
                treeSha: z.ZodString;
                baseCommitSha: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            digest: z.ZodString;
        }, z.core.$strict>;
        sourceSnapshot: z.ZodObject<{
            candidate: z.ZodObject<{
                schemaVersion: z.ZodLiteral<1>;
                repositories: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    commitSha: z.ZodString;
                    treeSha: z.ZodString;
                    baseCommitSha: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
                digest: z.ZodString;
            }, z.core.$strict>;
            commitSha: z.ZodString;
            treeSha: z.ZodString;
            treeComplete: z.ZodLiteral<true>;
            treePaths: z.ZodArray<z.ZodString>;
            sources: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                sha256: z.ZodString;
                bytesBase64: z.ZodString;
                kind: z.ZodLiteral<"blob">;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        planDigest: z.ZodString;
        policy: z.ZodObject<{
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
                input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "request";
                requestId: string;
                path: string;
                method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "state";
                probeId: string;
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
        selectedTargetIds: z.ZodArray<z.ZodString>;
        sandboxAvailability: z.ZodNullable<z.ZodObject<{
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
            targetId: z.ZodLiteral<"default-sandbox">;
        }, z.core.$strict>>;
        runtimeAvailability: z.ZodArray<z.ZodObject<{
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
        }, z.core.$strict>>;
        portableApprovalBinding: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodLiteral<"portable-approval-binding/v1">;
            planDigest: z.ZodString;
            bindingDigest: z.ZodString;
            semanticApproval: z.ZodObject<{
                artifactId: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>;
            operations: z.ZodArray<z.ZodObject<{
                schemaVersion: z.ZodLiteral<"portable-source-operation/v1">;
                operationId: z.ZodString;
                applicationId: z.ZodString;
                purpose: z.ZodEnum<{
                    "source-interface": "source-interface";
                    "feature-invocation": "feature-invocation";
                }>;
                packageExportSubpath: z.ZodString;
                moduleSpecifier: z.ZodString;
                callableSelector: z.ZodNullable<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"default">;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"named">;
                    exportName: z.ZodString;
                }, z.core.$strict>], "kind">>;
                expectedExportNames: z.ZodNullable<z.ZodArray<z.ZodString>>;
                sourceRefs: z.ZodArray<z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                }, z.core.$strict>>;
                descriptorDigest: z.ZodString;
            }, z.core.$strict>>;
            accountContexts: z.ZodArray<z.ZodObject<{
                schemaVersion: z.ZodLiteral<"synthetic-account-context/v1">;
                contextId: z.ZodString;
                profileId: z.ZodString;
                applicationId: z.ZodString;
                scope: z.ZodLiteral<"SYNTHETIC">;
                fixture: z.ZodObject<{
                    version: z.ZodLiteral<"synthetic-fixture/v1">;
                    sourcePath: z.ZodString;
                    sourceSha256: z.ZodString;
                    definition: z.ZodUnknown;
                }, z.core.$strict>;
                sourceRefs: z.ZodArray<z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                }, z.core.$strict>>;
                approval: z.ZodObject<{
                    artifactId: z.ZodString;
                    digest: z.ZodString;
                    planDigest: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>>;
            mockFixtures: z.ZodOptional<z.ZodArray<z.ZodObject<{
                componentId: z.ZodString;
                requestedTargetId: z.ZodString;
                kind: z.ZodLiteral<"api">;
                sourceRefs: z.ZodArray<z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                }, z.core.$strict>>;
                fixture: z.ZodOptional<z.ZodUnknown>;
                fixtureProfile: z.ZodOptional<z.ZodLiteral<"openapi-auto-witness/v1">>;
            }, z.core.$strict>>>;
            scenarioRegistrations: z.ZodOptional<z.ZodArray<z.ZodObject<{
                scenarioId: z.ZodString;
                registrationKey: z.ZodString;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        approvedSemanticApproval: z.ZodOptional<z.ZodObject<{
            artifactId: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>>;
        mockableComponents: z.ZodOptional<z.ZodArray<z.ZodObject<{
            componentId: z.ZodString;
            requestedTargetId: z.ZodString;
            kind: z.ZodLiteral<"api">;
            sourceRefs: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>>;
            fixture: z.ZodOptional<z.ZodUnknown>;
            fixtureProfile: z.ZodOptional<z.ZodLiteral<"openapi-auto-witness/v1">>;
        }, z.core.$strict>>>;
        intent: z.ZodObject<{
            schemaVersion: z.ZodLiteral<2>;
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
                    input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null;
                } | {
                    kind: "request";
                    requestId: string;
                    path: string;
                    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                    body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
                    equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null;
                } | {
                    kind: "state";
                    probeId: string;
                    equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
            applicationRuntimeRefs: z.ZodArray<z.ZodObject<{
                targetId: z.ZodString;
                applicationId: z.ZodString;
                recipeDigest: z.ZodString;
                sourceRefs: z.ZodArray<z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                }, z.core.$strict>>;
                runtimeProfileId: z.ZodString;
                accountProfileId: z.ZodString;
            }, z.core.$strict>>;
            unavailableTargetRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
                targetId: z.ZodString;
                applicationId: z.ZodString;
                accountProfileId: z.ZodString;
                sourceRefs: z.ZodArray<z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>>>;
            runtimeAccountRefs: z.ZodArray<z.ZodObject<{
                applicationId: z.ZodString;
                profileId: z.ZodString;
                revision: z.ZodNumber;
                definitionDigest: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        intentDigest: z.ZodString;
        setupProposal: z.ZodObject<{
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
                    input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null;
                } | {
                    kind: "request";
                    requestId: string;
                    path: string;
                    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                    body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
                    equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null;
                } | {
                    kind: "state";
                    probeId: string;
                    equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
        setupApproval: z.ZodObject<{
            artifactId: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>;
        applicationApprovalBinding: z.ZodNullable<z.ZodObject<{
            schemaVersion: z.ZodLiteral<"e2e-application-approval/v1">;
            semanticApproval: z.ZodObject<{
                artifactId: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>;
            planDigest: z.ZodString;
            setupApproval: z.ZodObject<{
                artifactId: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>;
            proposalSource: z.ZodObject<{
                candidateDigest: z.ZodString;
                commitSha: z.ZodString;
                treeSha: z.ZodString;
            }, z.core.$strict>;
            applications: z.ZodArray<z.ZodObject<{
                applicationId: z.ZodString;
                sourceRefs: z.ZodArray<z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                }, z.core.$strict>>;
                recipe: z.ZodObject<{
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
            }, z.core.$strict>>;
            runtimeRefs: z.ZodArray<z.ZodObject<{
                targetId: z.ZodString;
                applicationId: z.ZodString;
                recipeDigest: z.ZodString;
                sourceRefs: z.ZodArray<z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                }, z.core.$strict>>;
                runtimeProfileId: z.ZodString;
                accountProfileId: z.ZodString;
            }, z.core.$strict>>;
            accountRefs: z.ZodArray<z.ZodObject<{
                applicationId: z.ZodString;
                profileId: z.ZodString;
                revision: z.ZodNumber;
                definitionDigest: z.ZodString;
            }, z.core.$strict>>;
            bindingDigest: z.ZodString;
        }, z.core.$strict>>;
        registeredRuntimes: z.ZodArray<z.ZodObject<{
            schemaVersion: z.ZodLiteral<2>;
            entityType: z.ZodLiteral<"E2E_FEATURE_VERIFIER">;
            runtimeCatalogId: z.ZodString;
            profileId: z.ZodString;
            catalogRevision: z.ZodNumber;
            generation: z.ZodNumber;
            binding: z.ZodObject<{
                deploymentMode: z.ZodLiteral<"ec2-ebs">;
                launchTemplateId: z.ZodString;
                subnets: z.ZodArray<z.ZodObject<{
                    availabilityZone: z.ZodString;
                    subnetId: z.ZodString;
                }, z.core.$strict>>;
                volumeSizeGiB: z.ZodNumber;
                volumeType: z.ZodEnum<{
                    gp3: "gp3";
                }>;
            }, z.core.$strict>;
            bindingDigest: z.ZodString;
            endpoint: z.ZodString;
            transportCorrelationId: z.ZodString;
            manifestDigest: z.ZodString;
            runnerEnvironment: z.ZodObject<{
                ci: z.ZodLiteral<true>;
                trustNoticeShown: z.ZodLiteral<false>;
                os: z.ZodString;
                arch: z.ZodString;
                runtime: z.ZodString;
            }, z.core.$strict>;
            runnerEnvironmentDigest: z.ZodString;
            runnerToolchain: z.ZodObject<{
                execPath: z.ZodString;
                version: z.ZodLiteral<"v22.24.0">;
                platform: z.ZodString;
                arch: z.ZodString;
            }, z.core.$strict>;
            runnerToolchainDigest: z.ZodString;
            state: z.ZodEnum<{
                UNAVAILABLE: "UNAVAILABLE";
                READY: "READY";
                PARKED: "PARKED";
            }>;
            qualifiedAt: z.ZodString;
            expiresAt: z.ZodString;
            capabilities: z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"default-sandbox">;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    source: "source";
                    "mock-contract": "mock-contract";
                }>>;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                browsers: z.ZodArray<z.ZodEnum<{
                    chromium: "chromium";
                    firefox: "firefox";
                    webkit: "webkit";
                }>>;
                modelChannel: z.ZodOptional<z.ZodLiteral<"rovara-e2e-model-channel/v1">>;
                kind: z.ZodLiteral<"web">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                protocols: z.ZodArray<z.ZodLiteral<"http">>;
                kind: z.ZodLiteral<"api">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                os: z.ZodLiteral<"android">;
                deviceKinds: z.ZodArray<z.ZodEnum<{
                    emulator: "emulator";
                    physical: "physical";
                }>>;
                deviceProfileIds: z.ZodArray<z.ZodString>;
                kind: z.ZodLiteral<"android">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                os: z.ZodLiteral<"ios">;
                deviceKinds: z.ZodArray<z.ZodEnum<{
                    physical: "physical";
                    simulator: "simulator";
                }>>;
                deviceProfileIds: z.ZodArray<z.ZodString>;
                kind: z.ZodLiteral<"ios">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                driver: z.ZodLiteral<"electron">;
                os: z.ZodEnum<{
                    linux: "linux";
                    macos: "macos";
                    windows: "windows";
                }>;
                isolatedSession: z.ZodLiteral<true>;
                kind: z.ZodLiteral<"electron">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                driver: z.ZodLiteral<"native">;
                os: z.ZodEnum<{
                    linux: "linux";
                    macos: "macos";
                    windows: "windows";
                }>;
                isolatedSession: z.ZodLiteral<true>;
                kind: z.ZodLiteral<"native-desktop">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>], "kind">;
            capabilityDigest: z.ZodString;
            probeManifest: z.ZodObject<{
                manifestDigest: z.ZodString;
                schemaVersion: z.ZodLiteral<"e2e-runtime-probe-manifest/v1">;
                profileId: z.ZodString;
                capabilityDigest: z.ZodString;
                runtimeManifestDigest: z.ZodString;
                suiteDigest: z.ZodString;
                fixtureRefs: z.ZodArray<z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                }, z.core.$strict>>;
                positiveProbeIds: z.ZodArray<z.ZodString>;
                negativeProbeIds: z.ZodArray<z.ZodString>;
            }, z.core.$strict>;
            qualificationEvidenceRef: z.ZodObject<{
                key: z.ZodString;
                sha256: z.ZodString;
                byteLength: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        runtimeAccountRefs: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            profileId: z.ZodString;
            revision: z.ZodNumber;
            definitionDigest: z.ZodString;
        }, z.core.$strict>>;
        now: z.ZodNumber;
    }, z.core.$strict>;
    applicationApprovalBinding: z.ZodNullable<z.ZodObject<{
        schemaVersion: z.ZodLiteral<"e2e-application-approval/v1">;
        semanticApproval: z.ZodObject<{
            artifactId: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>;
        planDigest: z.ZodString;
        setupApproval: z.ZodObject<{
            artifactId: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>;
        proposalSource: z.ZodObject<{
            candidateDigest: z.ZodString;
            commitSha: z.ZodString;
            treeSha: z.ZodString;
        }, z.core.$strict>;
        applications: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            sourceRefs: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>>;
            recipe: z.ZodObject<{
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
        }, z.core.$strict>>;
        runtimeRefs: z.ZodArray<z.ZodObject<{
            targetId: z.ZodString;
            applicationId: z.ZodString;
            recipeDigest: z.ZodString;
            sourceRefs: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>>;
            runtimeProfileId: z.ZodString;
            accountProfileId: z.ZodString;
        }, z.core.$strict>>;
        accountRefs: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            profileId: z.ZodString;
            revision: z.ZodNumber;
            definitionDigest: z.ZodString;
        }, z.core.$strict>>;
        bindingDigest: z.ZodString;
    }, z.core.$strict>>;
    applicationBindings: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        value: z.ZodObject<{
            approval: z.ZodObject<{
                schemaVersion: z.ZodLiteral<"e2e-application-approval/v1">;
                semanticApproval: z.ZodObject<{
                    artifactId: z.ZodString;
                    digest: z.ZodString;
                }, z.core.$strict>;
                planDigest: z.ZodString;
                setupApproval: z.ZodObject<{
                    artifactId: z.ZodString;
                    digest: z.ZodString;
                }, z.core.$strict>;
                proposalSource: z.ZodObject<{
                    candidateDigest: z.ZodString;
                    commitSha: z.ZodString;
                    treeSha: z.ZodString;
                }, z.core.$strict>;
                applications: z.ZodArray<z.ZodObject<{
                    applicationId: z.ZodString;
                    sourceRefs: z.ZodArray<z.ZodObject<{
                        path: z.ZodString;
                        sha256: z.ZodString;
                    }, z.core.$strict>>;
                    recipe: z.ZodObject<{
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
                }, z.core.$strict>>;
                runtimeRefs: z.ZodArray<z.ZodObject<{
                    targetId: z.ZodString;
                    applicationId: z.ZodString;
                    recipeDigest: z.ZodString;
                    sourceRefs: z.ZodArray<z.ZodObject<{
                        path: z.ZodString;
                        sha256: z.ZodString;
                    }, z.core.$strict>>;
                    runtimeProfileId: z.ZodString;
                    accountProfileId: z.ZodString;
                }, z.core.$strict>>;
                accountRefs: z.ZodArray<z.ZodObject<{
                    applicationId: z.ZodString;
                    profileId: z.ZodString;
                    revision: z.ZodNumber;
                    definitionDigest: z.ZodString;
                }, z.core.$strict>>;
                bindingDigest: z.ZodString;
            }, z.core.$strict>;
            build: z.ZodObject<{
                schemaVersion: z.ZodLiteral<"e2e-app-build/v1">;
                candidateDigest: z.ZodString;
                applicationId: z.ZodString;
                repository: z.ZodObject<{
                    repositoryId: z.ZodString;
                    commitSha: z.ZodString;
                    treeSha: z.ZodString;
                }, z.core.$strict>;
                recipeDigest: z.ZodString;
                lockfileRefs: z.ZodArray<z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                }, z.core.$strict>>;
                toolchainManifestDigest: z.ZodString;
                outputs: z.ZodArray<z.ZodObject<{
                    artifactId: z.ZodString;
                    sha256: z.ZodString;
                    appId: z.ZodString;
                    platform: z.ZodEnum<{
                        api: "api";
                        web: "web";
                        android: "android";
                        ios: "ios";
                        linux: "linux";
                        macos: "macos";
                        windows: "windows";
                    }>;
                }, z.core.$strict>>;
                createdAt: z.ZodString;
                manifestDigest: z.ZodString;
            }, z.core.$strict>;
            artifacts: z.ZodArray<z.ZodObject<{
                artifactId: z.ZodString;
                sha256: z.ZodString;
                appId: z.ZodString;
                platform: z.ZodEnum<{
                    api: "api";
                    web: "web";
                    android: "android";
                    ios: "ios";
                    linux: "linux";
                    macos: "macos";
                    windows: "windows";
                }>;
                buildManifestDigest: z.ZodString;
            }, z.core.$strict>>;
            buildSource: z.ZodObject<{
                manifest: z.ZodObject<{
                    schemaVersion: z.ZodLiteral<"e2e-application-build-source-manifest/v1">;
                    candidateDigest: z.ZodString;
                    repository: z.ZodObject<{
                        repositoryId: z.ZodString;
                        commitSha: z.ZodString;
                        treeSha: z.ZodString;
                        baseCommitSha: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>;
                    sourceState: z.ZodEnum<{
                        "committed-tree": "committed-tree";
                        "candidate-index-tree": "candidate-index-tree";
                    }>;
                    pathPolicy: z.ZodLiteral<"existing-safe-e2e-source-path/v1">;
                    treeEntries: z.ZodArray<z.ZodObject<{
                        path: z.ZodString;
                        mode: z.ZodEnum<{
                            100644: "100644";
                            100755: "100755";
                            120000: "120000";
                            160000: "160000";
                        }>;
                        objectId: z.ZodString;
                    }, z.core.$strict>>;
                    files: z.ZodArray<z.ZodObject<{
                        path: z.ZodString;
                        mode: z.ZodEnum<{
                            100644: "100644";
                            100755: "100755";
                        }>;
                        gitBlobId: z.ZodString;
                        sha256: z.ZodString;
                        byteLength: z.ZodNumber;
                    }, z.core.$strict>>;
                    omissions: z.ZodArray<z.ZodObject<{
                        path: z.ZodString;
                        mode: z.ZodEnum<{
                            100644: "100644";
                            100755: "100755";
                            120000: "120000";
                            160000: "160000";
                        }>;
                        objectId: z.ZodString;
                        reason: z.ZodEnum<{
                            symlink: "symlink";
                            submodule: "submodule";
                            "blocked-path": "blocked-path";
                        }>;
                    }, z.core.$strict>>;
                    archive: z.ZodObject<{
                        format: z.ZodLiteral<"e2e-application-build-source-archive/v1">;
                        sha256: z.ZodString;
                        byteLength: z.ZodNumber;
                        fileCount: z.ZodNumber;
                    }, z.core.$strict>;
                    manifestDigest: z.ZodString;
                }, z.core.$strict>;
                reference: z.ZodObject<{
                    artifactId: z.ZodString;
                    sha256: z.ZodString;
                    byteLength: z.ZodNumber;
                    manifestDigest: z.ZodString;
                }, z.core.$strict>;
            }, z.core.$strict>;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    runtimeBindings: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        value: z.ZodObject<{
            schemaVersion: z.ZodLiteral<2>;
            entityType: z.ZodLiteral<"E2E_FEATURE_VERIFIER">;
            runtimeCatalogId: z.ZodString;
            profileId: z.ZodString;
            catalogRevision: z.ZodNumber;
            generation: z.ZodNumber;
            binding: z.ZodObject<{
                deploymentMode: z.ZodLiteral<"ec2-ebs">;
                launchTemplateId: z.ZodString;
                subnets: z.ZodArray<z.ZodObject<{
                    availabilityZone: z.ZodString;
                    subnetId: z.ZodString;
                }, z.core.$strict>>;
                volumeSizeGiB: z.ZodNumber;
                volumeType: z.ZodEnum<{
                    gp3: "gp3";
                }>;
            }, z.core.$strict>;
            bindingDigest: z.ZodString;
            endpoint: z.ZodString;
            transportCorrelationId: z.ZodString;
            manifestDigest: z.ZodString;
            runnerEnvironment: z.ZodObject<{
                ci: z.ZodLiteral<true>;
                trustNoticeShown: z.ZodLiteral<false>;
                os: z.ZodString;
                arch: z.ZodString;
                runtime: z.ZodString;
            }, z.core.$strict>;
            runnerEnvironmentDigest: z.ZodString;
            runnerToolchain: z.ZodObject<{
                execPath: z.ZodString;
                version: z.ZodLiteral<"v22.24.0">;
                platform: z.ZodString;
                arch: z.ZodString;
            }, z.core.$strict>;
            runnerToolchainDigest: z.ZodString;
            state: z.ZodEnum<{
                UNAVAILABLE: "UNAVAILABLE";
                READY: "READY";
                PARKED: "PARKED";
            }>;
            qualifiedAt: z.ZodString;
            expiresAt: z.ZodString;
            capabilities: z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"default-sandbox">;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    source: "source";
                    "mock-contract": "mock-contract";
                }>>;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                browsers: z.ZodArray<z.ZodEnum<{
                    chromium: "chromium";
                    firefox: "firefox";
                    webkit: "webkit";
                }>>;
                modelChannel: z.ZodOptional<z.ZodLiteral<"rovara-e2e-model-channel/v1">>;
                kind: z.ZodLiteral<"web">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                protocols: z.ZodArray<z.ZodLiteral<"http">>;
                kind: z.ZodLiteral<"api">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                os: z.ZodLiteral<"android">;
                deviceKinds: z.ZodArray<z.ZodEnum<{
                    emulator: "emulator";
                    physical: "physical";
                }>>;
                deviceProfileIds: z.ZodArray<z.ZodString>;
                kind: z.ZodLiteral<"android">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                os: z.ZodLiteral<"ios">;
                deviceKinds: z.ZodArray<z.ZodEnum<{
                    physical: "physical";
                    simulator: "simulator";
                }>>;
                deviceProfileIds: z.ZodArray<z.ZodString>;
                kind: z.ZodLiteral<"ios">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                driver: z.ZodLiteral<"electron">;
                os: z.ZodEnum<{
                    linux: "linux";
                    macos: "macos";
                    windows: "windows";
                }>;
                isolatedSession: z.ZodLiteral<true>;
                kind: z.ZodLiteral<"electron">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>, z.ZodObject<{
                driver: z.ZodLiteral<"native">;
                os: z.ZodEnum<{
                    linux: "linux";
                    macos: "macos";
                    windows: "windows";
                }>;
                isolatedSession: z.ZodLiteral<true>;
                kind: z.ZodLiteral<"native-desktop">;
                schemaVersion: z.ZodLiteral<"e2e-runtime-capabilities/v1">;
                profileId: z.ZodString;
                host: z.ZodObject<{
                    os: z.ZodEnum<{
                        linux: "linux";
                        darwin: "darwin";
                        win32: "win32";
                    }>;
                    arch: z.ZodEnum<{
                        arm64: "arm64";
                        x64: "x64";
                    }>;
                }, z.core.$strict>;
                engine: z.ZodObject<{
                    name: z.ZodString;
                    version: z.ZodString;
                    spiVersion: z.ZodLiteral<1>;
                }, z.core.$strict>;
                runtimeManifestDigest: z.ZodString;
                supportedSteps: z.ZodArray<z.ZodEnum<{
                    fill: "fill";
                    agent: "agent";
                    request: "request";
                    "invoke-contract": "invoke-contract";
                    "inspect-contract": "inspect-contract";
                    tap: "tap";
                    navigate: "navigate";
                    click: "click";
                    "launch-app": "launch-app";
                    swipe: "swipe";
                    "deep-link": "deep-link";
                    "restart-app": "restart-app";
                    "set-permission": "set-permission";
                    "choose-file": "choose-file";
                }>>;
                supportedAssertions: z.ZodArray<z.ZodEnum<{
                    file: "file";
                    text: "text";
                    json: "json";
                    state: "state";
                    visible: "visible";
                    csv: "csv";
                    "http-status": "http-status";
                }>>;
                evidenceScopes: z.ZodArray<z.ZodEnum<{
                    runtime: "runtime";
                    source: "source";
                    "mock-contract": "mock-contract";
                    "external-live": "external-live";
                }>>;
                networkPolicyDigest: z.ZodString;
                mocks: z.ZodOptional<z.ZodArray<z.ZodLiteral<"source-backed-api-fixtures/v1">>>;
            }, z.core.$strict>], "kind">;
            capabilityDigest: z.ZodString;
            probeManifest: z.ZodObject<{
                manifestDigest: z.ZodString;
                schemaVersion: z.ZodLiteral<"e2e-runtime-probe-manifest/v1">;
                profileId: z.ZodString;
                capabilityDigest: z.ZodString;
                runtimeManifestDigest: z.ZodString;
                suiteDigest: z.ZodString;
                fixtureRefs: z.ZodArray<z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                }, z.core.$strict>>;
                positiveProbeIds: z.ZodArray<z.ZodString>;
                negativeProbeIds: z.ZodArray<z.ZodString>;
            }, z.core.$strict>;
            qualificationEvidenceRef: z.ZodObject<{
                key: z.ZodString;
                sha256: z.ZodString;
                byteLength: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    launchTargets: z.ZodArray<z.ZodObject<{
        targetId: z.ZodString;
        profileId: z.ZodString;
        factoryId: z.ZodString;
        factoryManifestDigest: z.ZodString;
        engine: z.ZodNullable<z.ZodObject<{
            name: z.ZodString;
            version: z.ZodString;
            spiVersion: z.ZodLiteral<1>;
            platform: z.ZodString;
            workers: z.ZodOptional<z.ZodNumber>;
            capabilities: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        artifactCapabilities: z.ZodArray<z.ZodEnum<{
            video: "video";
            screenshot: "screenshot";
        }>>;
        stateCapability: z.ZodBoolean;
        app: z.ZodNullable<z.ZodObject<{
            url: z.ZodOptional<z.ZodString>;
            bundleId: z.ZodOptional<z.ZodString>;
            appPath: z.ZodOptional<z.ZodString>;
            identity: z.ZodString;
            environment: z.ZodLiteral<"test">;
            launchArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    modelRoute: z.ZodNullable<z.ZodObject<{
        routeId: z.ZodString;
        routeRevision: z.ZodString;
    }, z.core.$strict>>;
    cliHosts: z.ZodArray<z.ZodObject<{
        profileId: z.ZodString;
        descriptor: z.ZodObject<{
            entryPointId: z.ZodString;
            entryPointManifestDigest: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    preparedEnvironments: z.ZodArray<z.ZodObject<{
        groupId: z.ZodString;
        preparedEnvironmentDigest: z.ZodString;
        originByApplicationId: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            origin: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    policy: z.ZodObject<{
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
    bundle: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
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
                input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "request";
                requestId: string;
                path: string;
                method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null;
            } | {
                kind: "state";
                probeId: string;
                equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                    [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                } | null)[] | {
                    [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
    executionPlan: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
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
    creatorAuthority: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"direct-membership">;
        developerId: z.ZodString;
        project: z.ZodString;
        role: z.ZodEnum<{
            administrator: "administrator";
            developer: "developer";
        }>;
        grantId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"org-role">;
        developerId: z.ZodString;
        project: z.ZodString;
        orgId: z.ZodString;
        role: z.ZodEnum<{
            owner: "owner";
            admin: "admin";
        }>;
        memberUpdatedAt: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"channel-access">;
        developerId: z.ZodString;
        project: z.ZodString;
        teamId: z.ZodString;
        channelIds: z.ZodArray<z.ZodString>;
        bindings: z.ZodArray<z.ZodObject<{
            channelId: z.ZodString;
            updatedAt: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>], "kind">>;
    baseline: z.ZodOptional<z.ZodObject<{
        purpose: z.ZodLiteral<"baseline">;
        baseCommitSha: z.ZodString;
        attempt: z.ZodNumber;
    }, z.core.$strict>>;
    replay: z.ZodOptional<z.ZodObject<{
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
    }, z.core.$strict>>;
    portableProjection: z.ZodNullable<z.ZodObject<{
        scope: z.ZodObject<{
            candidateDigest: z.ZodString;
            planDigest: z.ZodString;
            intentDigest: z.ZodString;
            approvedSemanticApproval: z.ZodObject<{
                artifactId: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>;
        selectionInput: z.ZodUnknown;
        executionPlan: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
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
        bundle: z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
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
                    input: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null;
                } | {
                    kind: "request";
                    requestId: string;
                    path: string;
                    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
                    body: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
                    equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null;
                } | {
                    kind: "state";
                    probeId: string;
                    equals: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
                        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
                    } | null)[] | {
                        [key: string]: string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null)[] | /*elided*/ any | null;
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
    }, z.core.$strict>>;
    round: z.ZodObject<{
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
    groups: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        protocol: z.ZodLiteral<"trusted-e2e-application/v1">;
        outerBinding: z.ZodObject<{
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
        cliHost: z.ZodObject<{
            profileId: z.ZodString;
            descriptor: z.ZodObject<{
                entryPointId: z.ZodString;
                entryPointManifestDigest: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>;
        preparedEnvironmentDigest: z.ZodString;
        originByApplicationId: z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            origin: z.ZodString;
        }, z.core.$strict>>;
        compiledInventoryDigest: z.ZodString;
        shards: z.ZodArray<z.ZodObject<{
            shardId: z.ZodString;
            targetId: z.ZodString;
            inventoryDigest: z.ZodString;
            configDigest: z.ZodString;
            expectedCaseIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        protocol: z.ZodLiteral<"trusted-e2e/v1">;
        outerBinding: z.ZodObject<{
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
        childBinding: z.ZodObject<{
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
        childRound: z.ZodObject<{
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
        projectionDigest: z.ZodString;
        compiledInventoryDigest: z.ZodString;
    }, z.core.$strict>], "protocol">>;
    admissionDigest: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationExecutionAdmission = z.infer<typeof E2EApplicationExecutionAdmissionSchema>;
export type E2EApplicationCompilationContext = Readonly<{
    selectionInput: E2EApplicationPlanSelectionInput;
    executionPlan: E2EExecutionPlan;
    bundle: E2EScenarioBundle;
    applicationBindings: ReadonlyMap<string, {
        approval: E2EApplicationApprovalBinding;
        build: E2EAppBuildManifest;
        artifacts: readonly E2EAppArtifactRef[];
        buildSource: {
            manifest: E2EApplicationBuildSourceManifest;
            reference: E2EApplicationBuildSourceRef;
        };
    }>;
    runtimeBindings: ReadonlyMap<string, E2ERegisteredRuntime>;
    launchTargets: readonly E2EApplicationLaunchTarget[];
    modelRoute: null | {
        routeId: string;
        routeRevision: string;
    };
    cliHostsByProfile: ReadonlyMap<string, E2EApplicationCliHostDescriptor>;
    preparedEnvironmentsByGroup: ReadonlyMap<string, E2EApplicationPreparedGroupFacts>;
    /**
     * Set only by the worker's validator, for an admission the control plane wrote before Task 4.3a: a route-pinned policy's round with no agent step was admitted with the policy's own
     * limits for its shards, not the model-free ones. The compiler then keeps those limits, so the shard digests the admission was written with still match.
     */
    policyLimitsForModelFreeShards?: true;
    /**
     * Set only by the worker's validator (and by the built-in qualification probes, whose plans are pinned): the shards with no agent step are compiled under the model-free limits as they
     * were before the evaluation fix RUN-1 (60 s run, 10 s case) instead of the normal ones. An admission written by an earlier control plane says so by only matching that way.
     */
    modelFreeShardRule?: "before-run-1";
    /**
     * Set only for an audit replay (Task 4.6b): the group runs with no model route and a read-only store of the bound recordings, whatever agent steps its scenarios have. It carries the
     * binding of each recording (what the verified round showed for the step), never the recording itself, so the compiled files do not depend on the recordings' bytes.
     */
    replay?: Readonly<{
        bindings: ReadonlyArray<Readonly<{
            caseId: string;
            stepIndex: number;
            keyHash: string;
            traceSha256: string;
            actionCount: number;
        }>>;
    }>;
}>;
