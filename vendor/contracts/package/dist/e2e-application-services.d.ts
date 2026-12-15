import { z } from "zod";
import { E2EApplicationEvidenceRefSchema } from "./e2e-application-execution.js";
import type { E2EAppArtifactRef } from "./e2e-application.js";
import type { E2ECollection, E2ERunBinding } from "./e2e-node.js";
/** Whether a repository may name this environment variable in its service contract (the port variable, an origin variable): upper-case, and neither reserved nor secret-shaped. Shared by the contract and by Get ready's app start. */
export declare const isE2EServiceEnvName: (value: unknown) => value is string;
export declare const E2EApplicationExternalConnectionRefSchema: z.ZodObject<{
    connectionId: z.ZodString;
    revision: z.ZodNumber;
    originRef: z.ZodString;
    grantDigest: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationExternalConnectionRef = z.infer<typeof E2EApplicationExternalConnectionRefSchema>;
/**
 * The discovery component that stands for the API contract (OpenAPI/Swagger document) at a repository-relative path. Discovery emits one dependency edge to
 * this component for every such document an application ships, so an approved mock fixture for that edge is linked to the origin whose `contractPath` is the path.
 */
export declare function e2eApiSchemaComponentId(contractPath: string): string;
export declare const E2EApplicationServiceContractSchema: z.ZodObject<{
    listenPort: z.ZodNumber;
    portEnv: z.ZodNullable<z.ZodString>;
    originBindings: z.ZodArray<z.ZodObject<{
        originRef: z.ZodString;
        envName: z.ZodString;
        contractPath: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EApplicationServiceContract = z.infer<typeof E2EApplicationServiceContractSchema>;
export declare const E2EApplicationHostPreparationBindingSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"e2e-application-host-preparation/v1">;
    preparationId: z.ZodString;
    taskId: z.ZodString;
    workspaceId: z.ZodString;
    operationId: z.ZodString;
    operationFence: z.ZodNumber;
    workflowRevision: z.ZodNumber;
    candidateDigest: z.ZodString;
    planDigest: z.ZodString;
    intentDigest: z.ZodString;
    groupId: z.ZodString;
    runtimeProfileId: z.ZodString;
    runtimeManifestDigest: z.ZodString;
    networkPolicyDigest: z.ZodString;
    admittedAt: z.ZodString;
    preparationDeadlineAt: z.ZodString;
    deadlineAt: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationHostPreparationBinding = z.infer<typeof E2EApplicationHostPreparationBindingSchema>;
export declare const E2EApplicationProcessIdentitySchema: z.ZodObject<{
    containerId: z.ZodString;
    pid: z.ZodNumber;
    startTime: z.ZodString;
    namespaceId: z.ZodString;
    incarnation: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationProcessIdentity = z.infer<typeof E2EApplicationProcessIdentitySchema>;
export declare const E2EApplicationPreparedServiceSchema: z.ZodObject<{
    leaseId: z.ZodString;
    applicationId: z.ZodString;
    origin: z.ZodString;
    processIdentity: z.ZodObject<{
        containerId: z.ZodString;
        pid: z.ZodNumber;
        startTime: z.ZodString;
        namespaceId: z.ZodString;
        incarnation: z.ZodString;
    }, z.core.$strict>;
    buildManifestDigest: z.ZodString;
    artifactSha256: z.ZodString;
    recipeDigest: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationPreparedService = z.infer<typeof E2EApplicationPreparedServiceSchema>;
export declare const E2EApplicationPreparedOriginSchema: z.ZodObject<{
    applicationId: z.ZodString;
    origin: z.ZodString;
}, z.core.$strict>;
export declare const E2EApplicationPreparedEnvironmentSchema: z.ZodObject<{
    preparation: z.ZodObject<{
        schemaVersion: z.ZodLiteral<"e2e-application-host-preparation/v1">;
        preparationId: z.ZodString;
        taskId: z.ZodString;
        workspaceId: z.ZodString;
        operationId: z.ZodString;
        operationFence: z.ZodNumber;
        workflowRevision: z.ZodNumber;
        candidateDigest: z.ZodString;
        planDigest: z.ZodString;
        intentDigest: z.ZodString;
        groupId: z.ZodString;
        runtimeProfileId: z.ZodString;
        runtimeManifestDigest: z.ZodString;
        networkPolicyDigest: z.ZodString;
        admittedAt: z.ZodString;
        preparationDeadlineAt: z.ZodString;
        deadlineAt: z.ZodString;
    }, z.core.$strict>;
    authorityDigest: z.ZodString;
    networkLeaseId: z.ZodString;
    services: z.ZodArray<z.ZodObject<{
        leaseId: z.ZodString;
        applicationId: z.ZodString;
        origin: z.ZodString;
        processIdentity: z.ZodObject<{
            containerId: z.ZodString;
            pid: z.ZodNumber;
            startTime: z.ZodString;
            namespaceId: z.ZodString;
            incarnation: z.ZodString;
        }, z.core.$strict>;
        buildManifestDigest: z.ZodString;
        artifactSha256: z.ZodString;
        recipeDigest: z.ZodString;
    }, z.core.$strict>>;
    originByApplicationId: z.ZodArray<z.ZodObject<{
        applicationId: z.ZodString;
        origin: z.ZodString;
    }, z.core.$strict>>;
    receiptRefs: z.ZodArray<z.ZodObject<{
        artifactId: z.ZodString;
        sha256: z.ZodString;
        byteLength: z.ZodNumber;
        mediaType: z.ZodString;
    }, z.core.$strict>>;
    preparedDigest: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationPreparedEnvironment = z.infer<typeof E2EApplicationPreparedEnvironmentSchema>;
export declare function e2eApplicationPreparedEnvironmentDigest(value: Omit<E2EApplicationPreparedEnvironment, "preparedDigest"> | E2EApplicationPreparedEnvironment): string;
export type E2EApplicationServicePorts = Readonly<{
    allocate(input: {
        binding: E2EApplicationHostPreparationBinding;
        application: unknown;
        recipe: unknown;
        serviceContract: E2EApplicationServiceContract;
        networkLeaseId: string;
    }, signal: AbortSignal): Promise<E2EApplicationPreparedService>;
    waitReady(lease: E2EApplicationPreparedService, health: {
        path: string;
        expectedStatus: number;
    }, deadlineAt: string, signal: AbortSignal): Promise<{
        observedStatus: number;
        observedAt: string;
    }>;
    observeIdentity(lease: E2EApplicationPreparedService, signal: AbortSignal): Promise<{
        processIdentity: E2EApplicationProcessIdentity;
        artifactSha256: string;
        buildManifestDigest: string;
        recipeDigest: string;
    }>;
    seal(lease: E2EApplicationPreparedService, input: {
        admissionDigest: string;
        binding: unknown;
    }, signal: AbortSignal): Promise<void>;
    close(lease: E2EApplicationPreparedService, signal: AbortSignal): Promise<{
        confirmed: boolean;
    }>;
}>;
export type E2EApplicationNetworkPorts = Readonly<{
    allocate(input: {
        binding: E2EApplicationHostPreparationBinding;
        networkPolicyDigest: string;
        applications: readonly unknown[];
        approvedExternalConnectionRefs: readonly E2EApplicationExternalConnectionRef[];
        mockManifest: readonly unknown[];
    }, signal: AbortSignal): Promise<{
        leaseId: string;
        originByApplicationId: readonly {
            applicationId: string;
            origin: string;
        }[];
        policyDigest: string;
    }>;
    observe(lease: {
        leaseId: string;
    }, signal: AbortSignal): Promise<{
        policyDigest: string;
        deniedAttempts: readonly unknown[];
        observedRealComponentIds: readonly string[];
        observedMockComponentIds: readonly string[];
        receiptRefs: readonly z.infer<typeof E2EApplicationEvidenceRefSchema>[];
    }>;
    seal(lease: {
        leaseId: string;
    }, input: {
        admissionDigest: string;
        binding: unknown;
    }, signal: AbortSignal): Promise<void>;
    close(lease: {
        leaseId: string;
    }, signal: AbortSignal): Promise<{
        confirmed: boolean;
    }>;
}>;
export type E2EApplicationAccountPorts = Readonly<{
    open(input: {
        binding: E2ERunBinding;
        applicationId: string;
        approvedAccountRef: unknown;
        origin: string;
    }, signal: AbortSignal): Promise<{
        sessionRef: string;
        accountIdDigest: string;
    }>;
    applyToOwnedClient(sessionRef: string, ownedClientRef: string, signal: AbortSignal): Promise<void>;
    close(sessionRef: string, signal: AbortSignal): Promise<{
        confirmed: boolean;
    }>;
}>;
export type E2EApplicationSupervisorPorts = Readonly<{
    launch(input: {
        compiled: unknown;
        binding: unknown;
        runnerToolchain: unknown;
        prepared: E2EApplicationPreparedEnvironment;
        accountSessionRefs: readonly string[];
        modelProxyRef: string | null;
        deadlineAt: string;
    }, signal: AbortSignal): Promise<{
        leaseId: string;
    }>;
    observeEngineIdentity(lease: {
        leaseId: string;
    }, signal: AbortSignal): Promise<readonly unknown[]>;
    execute(lease: {
        leaseId: string;
    }, signal: AbortSignal): Promise<E2ECollection>;
    close(lease: {
        leaseId: string;
    }, signal: AbortSignal): Promise<{
        confirmed: boolean;
    }>;
}>;
export declare const E2ELinuxApplicationProfileSchema: z.ZodObject<{
    profileId: z.ZodString;
    kind: z.ZodEnum<{
        api: "api";
        web: "web";
    }>;
    host: z.ZodObject<{
        platform: z.ZodLiteral<"linux">;
        arch: z.ZodEnum<{
            arm64: "arm64";
            x64: "x64";
        }>;
    }, z.core.$strict>;
    cliHost: z.ZodObject<{
        entryPointId: z.ZodString;
        entryPointManifestDigest: z.ZodString;
    }, z.core.$strict>;
    installedRuntimeManifestDigest: z.ZodString;
    helperManifestDigest: z.ZodString;
    networkPolicyDigest: z.ZodString;
    runnerToolchain: z.ZodObject<{
        execPath: z.ZodString;
        version: z.ZodLiteral<"v22.24.0">;
        platform: z.ZodString;
        arch: z.ZodString;
    }, z.core.$strict>;
    images: z.ZodObject<{
        build: z.ZodString;
        service: z.ZodString;
        cli: z.ZodString;
        browser: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    tools: z.ZodArray<z.ZodObject<{
        toolId: z.ZodString;
        absolutePath: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>;
    dependencySet: z.ZodObject<{
        ref: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>;
    browser: z.ZodNullable<z.ZodObject<{
        executablePath: z.ZodString;
        version: z.ZodString;
        sha256: z.ZodString;
        seccompDigest: z.ZodString;
    }, z.core.$strict>>;
    limits: z.ZodObject<{
        maxProcesses: z.ZodNumber;
        memoryBytes: z.ZodNumber;
        storageBytes: z.ZodNumber;
        startupTimeoutMs: z.ZodNumber;
        operationTimeoutMs: z.ZodNumber;
    }, z.core.$strict>;
    privateRoots: z.ZodObject<{
        helper: z.ZodString;
        state: z.ZodString;
        artifacts: z.ZodString;
        work: z.ZodString;
        browserProfiles: z.ZodString;
    }, z.core.$strict>;
    uids: z.ZodObject<{
        companion: z.ZodNumber;
        helper: z.ZodNumber;
        build: z.ZodNumber;
        service: z.ZodNumber;
        cli: z.ZodNumber;
        browser: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type E2ELinuxApplicationProfile = z.infer<typeof E2ELinuxApplicationProfileSchema>;
export type E2EApplicationArtifactStoreBinding = E2EApplicationHostPreparationBinding | E2ERunBinding;
export type E2EApplicationArtifactChunk = Readonly<{
    offset: number;
    totalBytes: number;
    sha256: string;
    bytes: Uint8Array;
}>;
export type E2EApplicationArtifactReader = Readonly<{
    byteLength: number;
    sha256: string;
    formatId: string;
    readChunk(offset: number, signal: AbortSignal): Promise<E2EApplicationArtifactChunk>;
    close(): Promise<void>;
}>;
export type E2EApplicationArtifactStore = Readonly<{
    open(input: {
        artifact: E2EAppArtifactRef;
        binding: E2EApplicationArtifactStoreBinding;
    }, signal: AbortSignal): Promise<E2EApplicationArtifactReader>;
}>;
