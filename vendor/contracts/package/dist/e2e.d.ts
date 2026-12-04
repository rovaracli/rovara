import { z } from "zod";
export declare const digest: z.ZodString;
export declare const id: (max?: number) => z.ZodString;
export declare const positiveInt: z.ZodNumber;
export declare const E2E_PROJECT_CHECK_ID: "project-e2e";
export declare const E2EQualifiedRoundSchema: z.ZodObject<{
    candidateDigest: z.ZodString;
    contractDigest: z.ZodString;
    policyDigest: z.ZodString;
    bundleDigest: z.ZodString;
    executionPlanDigest: z.ZodString;
    roundId: z.ZodString;
    groupRunIds: z.ZodArray<z.ZodString>;
    admissionSha256: z.ZodString;
    evidenceSha256: z.ZodString;
}, z.core.$strict>;
export declare const E2EFailedRoundSchema: z.ZodObject<{
    status: z.ZodLiteral<"FAILED">;
    candidateDigest: z.ZodString;
    roundId: z.ZodString;
    groupRunIds: z.ZodArray<z.ZodString>;
    admissionSha256: z.ZodString;
    evidenceSha256: z.ZodString;
}, z.core.$strict>;
/** Bounded notifier display cache. It is never qualification or action authority. */
export declare const E2EWorkflowDisplayRefSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    key: z.ZodString;
    sha256: z.ZodString;
    byteLength: z.ZodNumber;
    candidateDigest: z.ZodString;
    roundId: z.ZodString;
    groupRunIds: z.ZodArray<z.ZodString>;
    admissionSha256: z.ZodString;
    evidenceSha256: z.ZodString;
}, z.core.$strict>;
/**
 * What plan approval derived for a plan that carries a v2 application intent: the digests that identify the approved selection, the targets that
 * can run application scenarios, the criteria that will wait (and why), and the READY runtime rows it was derived against. Dispatch re-reads the
 * rows and re-derives the selection (Ruling AL); this record is what the Owner approved, never authority to run.
 */
export declare const E2EApplicationSelectionRecordSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"e2e-application-selection/v1">;
    intentDigest: z.ZodString;
    planDigest: z.ZodString;
    semanticApproval: z.ZodObject<{
        artifactId: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>;
    setupApproval: z.ZodObject<{
        artifactId: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>;
    applicationApprovalBindingDigest: z.ZodNullable<z.ZodString>;
    applicationExecutionPlanDigest: z.ZodString;
    applicationBundleDigest: z.ZodString;
    executableTargetIds: z.ZodArray<z.ZodString>;
    unavailableCriteria: z.ZodArray<z.ZodObject<{
        criterionId: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>;
    runtimeRows: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            api: "api";
            web: "web";
        }>;
        profileId: z.ZodString;
        runtimeCatalogId: z.ZodString;
        catalogRevision: z.ZodNumber;
        generation: z.ZodNumber;
        bindingDigest: z.ZodString;
        capabilityDigest: z.ZodString;
        expiresAt: z.ZodString;
    }, z.core.$strict>>;
    accountRefs: z.ZodDefault<z.ZodArray<z.ZodObject<{
        applicationId: z.ZodString;
        profileId: z.ZodString;
        revision: z.ZodNumber;
        definitionDigest: z.ZodString;
    }, z.core.$strict>>>;
    evaluatedAt: z.ZodString;
}, z.core.$strict>;
export declare const E2EApplicationSelectionFingerprintSchema: z.ZodObject<{
    selectionDigest: z.ZodString;
    intentDigest: z.ZodString;
    executableTargetIds: z.ZodArray<z.ZodString>;
    runtimeRowsDigest: z.ZodString;
}, z.core.$strict>;
/**
 * The owner's re-approval of an application plan against the runtime rows READY now (a retry after the approved selection changed): who, why, when, and the selection
 * it replaced and the one it recorded. Appended, never overwritten, so what the owner authorized can always be reconstructed.
 */
export declare const E2EApplicationReapprovalSchema: z.ZodObject<{
    requestId: z.ZodString;
    actorId: z.ZodString;
    reason: z.ZodString;
    at: z.ZodString;
    previous: z.ZodObject<{
        selectionDigest: z.ZodString;
        intentDigest: z.ZodString;
        executableTargetIds: z.ZodArray<z.ZodString>;
        runtimeRowsDigest: z.ZodString;
    }, z.core.$strict>;
    current: z.ZodObject<{
        selectionDigest: z.ZodString;
        intentDigest: z.ZodString;
        executableTargetIds: z.ZodArray<z.ZodString>;
        runtimeRowsDigest: z.ZodString;
    }, z.core.$strict>;
    accounts: z.ZodOptional<z.ZodArray<z.ZodObject<{
        applicationId: z.ZodString;
        profileId: z.ZodString;
        from: z.ZodNullable<z.ZodNumber>;
        to: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export declare const E2EWorkflowProgressSchema: z.ZodObject<{
    contractDigest: z.ZodString;
    policyDigest: z.ZodString;
    bundleDigest: z.ZodString;
    executionPlanDigest: z.ZodString;
    required: z.ZodBoolean;
    currentRoundId: z.ZodOptional<z.ZodString>;
    currentGroupRunIds: z.ZodArray<z.ZodString>;
    resultRefs: z.ZodArray<z.ZodString>;
    qualifiedRound: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        contractDigest: z.ZodString;
        policyDigest: z.ZodString;
        bundleDigest: z.ZodString;
        executionPlanDigest: z.ZodString;
        roundId: z.ZodString;
        groupRunIds: z.ZodArray<z.ZodString>;
        admissionSha256: z.ZodString;
        evidenceSha256: z.ZodString;
    }, z.core.$strict>>;
    failedRound: z.ZodOptional<z.ZodObject<{
        status: z.ZodLiteral<"FAILED">;
        candidateDigest: z.ZodString;
        roundId: z.ZodString;
        groupRunIds: z.ZodArray<z.ZodString>;
        admissionSha256: z.ZodString;
        evidenceSha256: z.ZodString;
    }, z.core.$strict>>;
    displayRef: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        key: z.ZodString;
        sha256: z.ZodString;
        byteLength: z.ZodNumber;
        candidateDigest: z.ZodString;
        roundId: z.ZodString;
        groupRunIds: z.ZodArray<z.ZodString>;
        admissionSha256: z.ZodString;
        evidenceSha256: z.ZodString;
    }, z.core.$strict>>;
    applicationSelection: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<"e2e-application-selection/v1">;
        intentDigest: z.ZodString;
        planDigest: z.ZodString;
        semanticApproval: z.ZodObject<{
            artifactId: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>;
        setupApproval: z.ZodObject<{
            artifactId: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>;
        applicationApprovalBindingDigest: z.ZodNullable<z.ZodString>;
        applicationExecutionPlanDigest: z.ZodString;
        applicationBundleDigest: z.ZodString;
        executableTargetIds: z.ZodArray<z.ZodString>;
        unavailableCriteria: z.ZodArray<z.ZodObject<{
            criterionId: z.ZodString;
            reason: z.ZodString;
        }, z.core.$strict>>;
        runtimeRows: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                api: "api";
                web: "web";
            }>;
            profileId: z.ZodString;
            runtimeCatalogId: z.ZodString;
            catalogRevision: z.ZodNumber;
            generation: z.ZodNumber;
            bindingDigest: z.ZodString;
            capabilityDigest: z.ZodString;
            expiresAt: z.ZodString;
        }, z.core.$strict>>;
        accountRefs: z.ZodDefault<z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            profileId: z.ZodString;
            revision: z.ZodNumber;
            definitionDigest: z.ZodString;
        }, z.core.$strict>>>;
        evaluatedAt: z.ZodString;
    }, z.core.$strict>>;
    applicationReapprovals: z.ZodOptional<z.ZodArray<z.ZodObject<{
        requestId: z.ZodString;
        actorId: z.ZodString;
        reason: z.ZodString;
        at: z.ZodString;
        previous: z.ZodObject<{
            selectionDigest: z.ZodString;
            intentDigest: z.ZodString;
            executableTargetIds: z.ZodArray<z.ZodString>;
            runtimeRowsDigest: z.ZodString;
        }, z.core.$strict>;
        current: z.ZodObject<{
            selectionDigest: z.ZodString;
            intentDigest: z.ZodString;
            executableTargetIds: z.ZodArray<z.ZodString>;
            runtimeRowsDigest: z.ZodString;
        }, z.core.$strict>;
        accounts: z.ZodOptional<z.ZodArray<z.ZodObject<{
            applicationId: z.ZodString;
            profileId: z.ZodString;
            from: z.ZodNullable<z.ZodNumber>;
            to: z.ZodNullable<z.ZodNumber>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
