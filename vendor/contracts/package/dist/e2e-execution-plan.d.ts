import { type E2EExecutionPlan, type E2EPolicy, type E2ERuntimeAvailability, type E2EScenario } from "./e2e-node.js";
import { type E2ESourceSnapshot } from "./e2e-source.js";
import type { CandidateManifest } from "./task-workflow-node.js";
import { type E2EPortableApprovalBinding } from "./e2e-portable.js";
export declare const PORTABLE_E2E_TEST_PATH = ".agentx/e2e/generated-contract.test.ts";
type MockableComponent = {
    componentId: string;
    requestedTargetId: string;
    kind: "api";
    sourceRefs: Array<{
        path: string;
        sha256: string;
    }>;
    fixture?: unknown;
    fixtureProfile?: "openapi-auto-witness/v1";
};
export type E2EPlanSelectionInput = {
    candidateDigest: string;
    expectedCandidate: CandidateManifest;
    sourceSnapshot: E2ESourceSnapshot;
    planDigest: string;
    policy: E2EPolicy;
    scenarios: E2EScenario[];
    selectedTargetIds: string[];
    sandboxAvailability: (E2ERuntimeAvailability & {
        targetId: "default-sandbox";
    }) | null;
    runtimeAvailability: E2ERuntimeAvailability[];
    /** Structural projection; native callers must load the matching approval lineage from trusted storage. */
    portableApprovalBinding?: E2EPortableApprovalBinding;
    /** Independently supplied approved semantic identity, checked against the binding. */
    approvedSemanticApproval?: {
        artifactId: string;
        digest: string;
    };
    /** Legacy-shaped entries are ignored unless they match a source-derived API schema edge. */
    mockableComponents?: MockableComponent[];
};
export declare function effectiveContractTargetId(requestedTargetId: string): string;
/** Compiler-stable upstream test identity; generated titles contain only a tuple digest, never scenario text. */
export declare function portableE2EUpstreamTestId(identity: unknown): string;
export declare function portableE2ECaseId(identity: unknown): string;
export declare function selectE2EExecutionPlan(input: E2EPlanSelectionInput): E2EExecutionPlan;
export {};
