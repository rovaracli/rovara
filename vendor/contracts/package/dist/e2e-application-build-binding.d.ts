import { type E2EApplicationApprovalBinding, type E2EAppArtifactRef, type E2EAppBuildManifest, type SourceRef } from "./e2e-application.js";
import { type E2ESourceSnapshot } from "./e2e-source.js";
/** The dependency lockfiles among an application's approved source references: the set a build manifest must name exactly. */
export declare function e2eApplicationLockfileRefs(refs: readonly SourceRef[]): SourceRef[];
/** Shared pure validation for the exact source, recipe, lock, candidate, and artifact binding. */
export declare function validateE2EAppBuildBinding(input: {
    finalSnapshot: E2ESourceSnapshot;
    binding: E2EApplicationApprovalBinding;
    manifest: E2EAppBuildManifest;
    artifacts: E2EAppArtifactRef[];
}): {
    candidateDigest: string;
    applicationId: string;
    buildManifestDigest: string;
    artifactRefs: E2EAppArtifactRef[];
};
