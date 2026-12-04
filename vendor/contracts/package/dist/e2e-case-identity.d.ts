export type E2ECaseIdentityInput = Readonly<{
    scenarioId: string;
    targetId: string;
    requestedTargetId: string;
    accountProfileId: string;
    accountContextId: string;
    accountContextDigest: string;
    executionDescriptorDigest: string;
    minimumEvidence: string;
    requiredRealComponentIds: readonly string[];
    agentId: string;
    repeat: number;
    assertionDigests: readonly string[];
}>;
export declare function e2eCaseIdentityDigest(input: E2ECaseIdentityInput): string;
export declare function e2eCaseIdFromIdentity(input: E2ECaseIdentityInput): string;
export declare function e2eUpstreamTestIdFromIdentity(input: E2ECaseIdentityInput): string;
export declare const APPLICATION_E2E_TEST_PATH: ".agentx/e2e/generated-application.test.ts";
export declare function e2eApplicationUpstreamTestIdFromIdentity(input: E2ECaseIdentityInput): string;
