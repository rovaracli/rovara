import { z } from "zod";
import { type E2EAssertion, type E2EEvidenceScope, type E2ERuntimeAvailability, type E2EStep, type E2ETarget } from "./e2e-node.js";
export declare const E2ERuntimeCapabilityDescriptorSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
        state: "state";
        json: "json";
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
        state: "state";
        json: "json";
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
        state: "state";
        json: "json";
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
        state: "state";
        json: "json";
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
        state: "state";
        json: "json";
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
        state: "state";
        json: "json";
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
        state: "state";
        json: "json";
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
export type E2ERuntimeCapabilityDescriptor = z.infer<typeof E2ERuntimeCapabilityDescriptorSchema>;
declare const DefaultSandboxTargetSchema: z.ZodObject<{
    targetId: z.ZodLiteral<"default-sandbox">;
    runtimeProfileId: z.ZodString;
    kind: z.ZodLiteral<"default-sandbox">;
}, z.core.$strict>;
export declare const E2ERuntimeReadinessSchema: z.ZodObject<{
    targetId: z.ZodString;
    profileId: z.ZodString;
    status: z.ZodEnum<{
        READY: "READY";
        MISSING: "MISSING";
        EXPIRED: "EXPIRED";
        UNQUALIFIED: "UNQUALIFIED";
        INCOMPATIBLE: "INCOMPATIBLE";
        ACCESS_REQUIRED: "ACCESS_REQUIRED";
        DISABLED: "DISABLED";
    }>;
    reasonCode: z.ZodString;
    requiredCapabilities: z.ZodArray<z.ZodString>;
    supportedCapabilities: z.ZodArray<z.ZodString>;
    suggestedAction: z.ZodNullable<z.ZodEnum<{
        install: "install";
        approve: "approve";
        connect: "connect";
        renew: "renew";
    }>>;
}, z.core.$strict>;
export type E2ERuntimeReadiness = z.infer<typeof E2ERuntimeReadinessSchema>;
export type E2ERuntimeReadinessInput = {
    target: E2ETarget | z.infer<typeof DefaultSandboxTargetSchema>;
    requiredSteps: E2EStep["kind"][];
    requiredAssertions: E2EAssertion["kind"][];
    minimumEvidence: E2EEvidenceScope;
    installationEnabled: boolean;
    activationEnabled: boolean;
    connection: "connected" | "unconnected";
    approval: "approved" | "pending" | "declined";
    qualification: "qualified" | "unqualified";
    state: "READY" | "PARKED" | "UNAVAILABLE";
    expiresAt: string | null;
    now: number;
    capabilities: E2ERuntimeCapabilityDescriptor | null;
};
/** Whether a registered runtime of this descriptor kind can serve a target of the target's kind (a profile may register one row per kind). */
export declare function e2eRuntimeKindMatchesTarget(target: E2ERuntimeReadinessInput["target"], descriptor: E2ERuntimeCapabilityDescriptor): boolean;
/** Resolves trusted broker-projected runtime state. Descriptors alone do not qualify or register a runtime. */
export declare function resolveE2ERuntimeReadiness(input: E2ERuntimeReadinessInput): E2ERuntimeReadiness;
/** Converts descriptive readiness into the legacy projection without widening its trust semantics. */
export declare function toE2ERuntimeAvailability(readinessValue: E2ERuntimeReadiness, authorizationRevision: string): E2ERuntimeAvailability;
export {};
