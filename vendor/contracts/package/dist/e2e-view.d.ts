import { z } from "zod";
export declare const E2ESharedSetupViewSchema: z.ZodObject<{
    status: z.ZodEnum<{
        unavailable: "unavailable";
        proposed: "proposed";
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
export declare const E2ESharedViewSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    setup: z.ZodObject<{
        status: z.ZodEnum<{
            unavailable: "unavailable";
            proposed: "proposed";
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
    e2e: z.ZodObject<{
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASS: "PASS";
        }>;
        label: z.ZodString;
        executionPlanDigest: z.ZodNullable<z.ZodString>;
        expectedGroups: z.ZodNumber;
        receivedGroups: z.ZodNumber;
        executedCases: z.ZodNumber;
        qualifiedCriteria: z.ZodNumber;
        requiredCriteria: z.ZodNumber;
        unavailableCriteria: z.ZodNumber;
        optionalUnavailableCriteria: z.ZodNumber;
        mockedComponentIds: z.ZodArray<z.ZodString>;
        observedMockedComponentIds: z.ZodArray<z.ZodString>;
        unexercisedBehaviors: z.ZodArray<z.ZodString>;
        policyPresence: z.ZodEnum<{
            present: "present";
            absent: "absent";
        }>;
        workflowPhase: z.ZodNullable<z.ZodString>;
        requiredUnexercisedCriteriaIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    actions: z.ZodArray<z.ZodEnum<{
        "review-setup": "review-setup";
        "retry-run": "retry-run";
        "connect-runtime": "connect-runtime";
    }>>;
}, z.core.$strict>;
