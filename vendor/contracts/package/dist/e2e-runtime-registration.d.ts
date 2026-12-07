import { z } from "zod";
import { type E2ERuntimeCapabilityDescriptor } from "./e2e-runtime-capabilities.js";
export declare const E2ERuntimeProbeManifestSchema: z.ZodObject<{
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
export type E2ERuntimeProbeManifest = z.infer<typeof E2ERuntimeProbeManifestSchema>;
export declare function e2eRuntimeCapabilityDigest(descriptor: E2ERuntimeCapabilityDescriptor): string;
/** Confirms identity with a server-owned installed oracle manifest; the descriptor records intent, not probe execution. */
export declare function assertE2ERuntimeProbeManifestIdentity(actual: unknown, installedExpected: unknown): void;
export declare const E2EQualificationEvidenceRefSchema: z.ZodObject<{
    key: z.ZodString;
    sha256: z.ZodString;
    byteLength: z.ZodNumber;
}, z.core.$strict>;
export type E2EQualificationEvidenceRef = z.infer<typeof E2EQualificationEvidenceRefSchema>;
export declare const E2ERegisteredRuntimeSchema: z.ZodObject<{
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
        version: z.ZodLiteral<"v22.23.2">;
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
export type E2ERegisteredRuntime = z.infer<typeof E2ERegisteredRuntimeSchema>;
