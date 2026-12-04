import { type E2EApplicationApprovalBinding, type E2EApplicationPlanIntent } from "./e2e-application.js";
import { type E2ESetupProposal } from "./e2e-node.js";
import { type E2ESourceSnapshot } from "./e2e-source.js";
export declare function deriveE2EApplicationApprovalBinding(input: {
    preparedSnapshot: E2ESourceSnapshot;
    intent: E2EApplicationPlanIntent;
    artifactId: string;
    artifactSha256: string;
    planDigest: string;
    setupProposal: E2ESetupProposal;
    setupApproval: {
        artifactId: string;
        digest: string;
    };
}): E2EApplicationApprovalBinding;
