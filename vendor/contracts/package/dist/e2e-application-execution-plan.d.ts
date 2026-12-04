import { type E2EApplicationApprovalBinding, type E2EApplicationPlanIntent, type PlanApprovalRef, type E2ERuntimeAccountRef } from "./e2e-application.js";
import { type E2EPlanSelectionInput } from "./e2e-execution-plan.js";
import { type E2EExecutionPlan, type E2EScenarioBundle, type E2ESetupProposal } from "./e2e-node.js";
import { type E2EPortableApprovalBinding } from "./e2e-portable.js";
import { type E2ERegisteredRuntime } from "./e2e-runtime-registration.js";
export { APPLICATION_E2E_TEST_PATH, e2eApplicationUpstreamTestIdFromIdentity } from "./e2e-case-identity.js";
export type E2EApplicationPlanSelectionInput = Omit<E2EPlanSelectionInput, "approvedSemanticApproval"> & {
    intent: E2EApplicationPlanIntent;
    intentDigest: string;
    setupProposal: E2ESetupProposal;
    setupApproval: PlanApprovalRef;
    approvedSemanticApproval: PlanApprovalRef;
    applicationApprovalBinding: E2EApplicationApprovalBinding | null;
    portableApprovalBinding?: E2EPortableApprovalBinding;
    registeredRuntimes: E2ERegisteredRuntime[];
    runtimeAccountRefs: E2ERuntimeAccountRef[];
    now: number;
};
export type E2EApplicationPortableProjection = {
    scope: {
        candidateDigest: string;
        planDigest: string;
        intentDigest: string;
        approvedSemanticApproval: PlanApprovalRef;
    };
    selectionInput: E2EPlanSelectionInput;
    executionPlan: E2EExecutionPlan;
    bundle: E2EScenarioBundle;
};
/** Why a scenario whose target has an approved mock has no executable case yet: the registered runtime does not declare that it serves source-backed API fixtures. */
export declare const MOCKS_UNAVAILABLE_REASON = "runtime-cannot-serve-approved-mocks";
/** Why a web/API target whose launch recipe is only inferred (no agentx.e2e project contract) has no executable case yet. */
export declare const NEEDS_PROJECT_CONTRACT_REASON = "needs-project-contract";
/** One canonical v1 compiler projection. It is intentionally a projection, never full acceptance. */
export declare function projectE2EApplicationPortableSelection(input: E2EApplicationPlanSelectionInput): E2EApplicationPortableProjection | null;
/** Composes a complete criterion inventory with the unchanged portable v1 plan. */
export declare function selectE2EApplicationExecutionPlan(input: E2EApplicationPlanSelectionInput): E2EExecutionPlan;
