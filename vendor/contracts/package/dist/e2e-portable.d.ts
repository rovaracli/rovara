import { z } from "zod";
export declare const E2ECallableSelectorSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"default">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"named">;
    exportName: z.ZodString;
}, z.core.$strict>], "kind">;
export type E2ECallableSelector = z.infer<typeof E2ECallableSelectorSchema>;
export declare const E2EPortablePurposeSchema: z.ZodEnum<{
    "source-interface": "source-interface";
    "feature-invocation": "feature-invocation";
}>;
export type E2EPortablePurpose = z.infer<typeof E2EPortablePurposeSchema>;
export declare function e2ePortableRegistrationKey(value: {
    operationId: string;
    purpose: E2EPortablePurpose;
    callableSelector: E2ECallableSelector | null;
}): string;
export declare const E2EPortableOperationRegistrationSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type E2EPortableOperationRegistration = z.infer<typeof E2EPortableOperationRegistrationSchema>;
export declare function resolveE2EPortableRegistration(scenario: {
    scenarioId: string;
    steps: readonly {
        kind: string;
        operationId?: string;
    }[];
}, registrations: readonly E2EPortableOperationRegistration[], associations?: readonly {
    scenarioId: string;
    registrationKey: string;
}[]): {
    registration: E2EPortableOperationRegistration;
    registrationKey: string;
} | undefined;
export declare const E2ESyntheticAccountContextSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type E2ESyntheticAccountContext = z.infer<typeof E2ESyntheticAccountContextSchema>;
export declare const E2EPortableMockFixtureRegistrationSchema: z.ZodObject<{
    componentId: z.ZodString;
    requestedTargetId: z.ZodString;
    kind: z.ZodLiteral<"api">;
    sourceRefs: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>;
    fixture: z.ZodOptional<z.ZodUnknown>;
    fixtureProfile: z.ZodOptional<z.ZodLiteral<"openapi-auto-witness/v1">>;
}, z.core.$strict>;
export type E2EPortableMockFixtureRegistration = z.infer<typeof E2EPortableMockFixtureRegistrationSchema>;
export declare const E2E_DEFAULT_SYNTHETIC_ACCOUNT_SCHEMA: "managed-default-synthetic-account/v1";
export declare function e2EDefaultSyntheticAccountDefinition(applicationId: string, profileId: string): Readonly<{
    schemaVersion: typeof E2E_DEFAULT_SYNTHETIC_ACCOUNT_SCHEMA;
    applicationId: string;
    profileId: string;
}>;
export declare const E2EPortableApprovalBindingSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type E2EPortableApprovalBinding = z.infer<typeof E2EPortableApprovalBindingSchema>;
export declare const E2E_CANDIDATE_RESPONSE_SCOPE: "contained-candidate-process-response/v1";
export declare const E2E_CANDIDATE_ADAPTER_VERSION: 1;
export declare const E2E_CANDIDATE_INSPECTION_PROTOCOL: "registered-module-export-inventory/v1";
export declare const E2E_CANDIDATE_INSPECTION_ADAPTER_VERSION: 1;
export declare function e2eSourceInterfaceAssertion(registration: Pick<E2EPortableOperationRegistration, "expectedExportNames">): Readonly<Record<string, unknown>>;
export declare const E2E_FIXED_CANDIDATE_BOOTSTRAP_SHA256: "a6565dab541b51f8777e59d24e58421de488b02228914ef794189b346c4b68ff";
export declare const E2E_CANDIDATE_ADAPTER_IDENTITY: Readonly<{
    schemaVersion: "contained-candidate-process-response-adapter/v1";
    scope: "contained-candidate-process-response/v1";
    adapterVersion: 1;
    fixedBootstrapSha256: "a6565dab541b51f8777e59d24e58421de488b02228914ef794189b346c4b68ff";
    hostRequest: {
        version: string;
        fields: string[];
    };
    appWire: {
        version: string;
        requestFields: string[];
        responseFields: string[];
    };
    moduleInspection: {
        protocol: "registered-module-export-inventory/v1";
        adapterVersion: 1;
        hostPort: string;
        projection: {
            schemaVersion: string;
            probeId: string;
            shape: string;
        };
    };
}>;
export declare function e2ePortableOperationDescriptorDigest(registration: Record<string, unknown>): string;
export declare function e2EPortableApprovalBindingDigest(binding: Record<string, unknown>): string;
