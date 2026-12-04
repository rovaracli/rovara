import { type E2EAppRecipe, type E2ERepositoryInspection, type E2ESetupProposal, type E2ETarget } from "./e2e-node.js";
import { type E2ESourceSnapshot } from "./e2e-source.js";
import type { CandidateManifest } from "./task-workflow-node.js";
export type { E2EPortableSourceInspection } from "./e2e-portable-source.js";
export type VerifiedE2ESource = E2ESourceSnapshot["sources"][number];
export type VerifiedE2ESourceSnapshot = E2ESourceSnapshot;
export type PortableOperation = {
    applicationId: string;
    targetIds: readonly string[];
    manifestPath: string;
    exportName: string;
    operationId: string;
    sourceRefs: readonly {
        path: string;
        sha256: string;
    }[];
};
export declare function portableOperationId(exportName: string, applicationId?: string): string;
/** A web or API runtime profile whose catalog row is READY for the installation (see admitE2ERegisteredRuntime). */
export type E2EReadyRuntimeProfile = Readonly<{
    kind: "web" | "api";
    profileId: string;
}>;
/** Whether a runtime profile id is the placeholder discovery assigns (or the empty device choice), not an approved profile. */
export declare function isE2EPlaceholderRuntimeProfileId(profileId: string): boolean;
/** Whether a runtime profile id is a qualified web/API profile (the Docker-hosted runtime), as opposed to a placeholder or a fixture id. */
export declare function isE2EQualifiedRuntimeProfileId(profileId: string): boolean;
/**
 * The target as source discovery derives it. A web or API target may carry the qualified runtime profile it was approved against, which is not
 * derivable from source; this maps that one choice back to the discovery placeholder so an approved target compares equal to its source identity.
 * Every other field, and every other profile id, is returned unchanged and so still mismatches.
 */
export declare function e2eTargetSourceIdentity<T extends E2ETarget>(target: T): T;
/**
 * Proposes the setup for an inspected source snapshot. Web and API targets are proposed against the READY profile of their kind when
 * `readyProfiles` has one; otherwise (and for every other target kind) they keep the phase-unavailable placeholder inspection assigned.
 */
export declare function proposeE2ESetup(input: {
    inspection: E2ERepositoryInspection;
    snapshot: VerifiedE2ESourceSnapshot;
    expectedCandidate: CandidateManifest;
    readyProfiles?: readonly E2EReadyRuntimeProfile[];
}): E2ESetupProposal;
/**
 * Re-derives a stored proposal from its source. A web or API target may carry a runtime profile other than the placeholder: the READY profile
 * it was proposed against. That choice is not derivable from source (it was current catalog state at proposal time), so verification takes it
 * from the proposal, re-derives everything else, and rejects any mismatch. Only a qualified web/API profile id is accepted; readiness itself is re-checked at planning.
 */
export declare function verifyE2ESetupProposal(proposal: E2ESetupProposal, snapshot: VerifiedE2ESourceSnapshot, expectedCandidate: CandidateManifest): E2ESetupProposal;
/**
 * The launch recipe discovery yields for the snapshot's root web/API package when it comes from the source rather than the generic start-script
 * fallback: the explicit project contract's recipe, unchanged, or the one inferred from `scripts.start`, `scripts.build` and an npm lockfile.
 * It is read from discovery's own result, so it is null exactly when discovery proposes no such recipe (a start and dev conflict, a non-web
 * package, a malformed contract or native sidecar, no root package, or no lockfile).
 */
export declare function inferNodeWebRecipe(snapshot: E2ESourceSnapshot): E2EAppRecipe | null;
/**
 * Discovery as it was before a web app's project contract could declare its API target (Task 3.4). A stored inspection, setup proposal or admission derived then is verified against this as well
 * as against the current derivation (see `proposeE2ESetup`); nothing new is derived with it.
 */
export declare function inspectE2ERepositoryBeforeContractApiTargets(snapshot: VerifiedE2ESourceSnapshot, expectedCandidate: CandidateManifest): {
    inspection: E2ERepositoryInspection;
    portableOperations: PortableOperation[];
};
/** Discover a bounded app graph from an immutable source snapshot. Discovery parses data only; it never imports or executes candidate code. */
export declare function inspectE2ERepository(snapshot: VerifiedE2ESourceSnapshot, expectedCandidate: CandidateManifest): {
    inspection: E2ERepositoryInspection;
    portableOperations: PortableOperation[];
};
/** The implicit signed-out variants of a repository's base web and API targets (Ruling AZ): which were derived, and which base targets could not be offered one. */
export type E2EAnonymousTargets = Readonly<{
    variants: ReadonlyArray<Readonly<{
        baseTargetId: string;
        targetId: string;
    }>>;
    /** Base targets whose signed-out variant does not fit: the target inventory (12) is full. */
    omittedBaseTargetIds: readonly string[];
}>;
/**
 * Discovery as the application path reads it: the same inspection, plus the implicit `rovara-anonymous` variant of each base web and API target whose application launches from
 * its project contract or from the recipe inferred from its package (not from the generic start-script fallback). The variants are derived on every read from the base
 * targets, and are neither stored in a setup proposal nor part of `inspectE2ERepository`, so a proposal stored before they existed still verifies.
 */
export declare function inspectE2EApplicationRepository(snapshot: VerifiedE2ESourceSnapshot, expectedCandidate: CandidateManifest): {
    inspection: E2ERepositoryInspection;
    portableOperations: PortableOperation[];
    anonymous: E2EAnonymousTargets;
};
/** The targets of a policy or a setup proposal with the derived anonymous variants of the base targets they hold (each copies its base, runtime profile included); none already there is added twice. */
export declare function withE2EAnonymousTargets<T extends E2ETarget>(targets: readonly T[], anonymous: E2EAnonymousTargets): T[];
/** Where the launch recipe of an application of the snapshot came from, or null when it has none: its project contract, the recipe inferred from its package, or the generic start-script fallback. */
export declare function e2eApplicationRecipeOrigin(snapshot: VerifiedE2ESourceSnapshot, applicationId: string): "project-contract" | "inferred-node" | "start-script" | null;
