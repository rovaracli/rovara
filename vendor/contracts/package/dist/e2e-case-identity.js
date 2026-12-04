import { createHash } from "node:crypto";
import { canonicalJson } from "./canonical-json.js";
export function e2eCaseIdentityDigest(input) {
    return createHash("sha256").update(canonicalJson([input.scenarioId, input.targetId, input.requestedTargetId, input.accountProfileId,
        input.accountContextId, input.accountContextDigest, input.executionDescriptorDigest, input.minimumEvidence,
        input.requiredRealComponentIds, input.agentId, input.repeat, input.assertionDigests])).digest("hex");
}
export function e2eCaseIdFromIdentity(input) { return `case-${e2eCaseIdentityDigest(input)}`; }
export function e2eUpstreamTestIdFromIdentity(input) { return `.agentx/e2e/generated-contract.test.ts::case-${e2eCaseIdentityDigest(input)}`; }
export const APPLICATION_E2E_TEST_PATH = ".agentx/e2e/generated-application.test.ts";
export function e2eApplicationUpstreamTestIdFromIdentity(input) {
    return `${APPLICATION_E2E_TEST_PATH}::case-${e2eCaseIdentityDigest(input)}`;
}
