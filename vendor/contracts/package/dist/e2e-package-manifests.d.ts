import type { E2ESourceSnapshot } from "./e2e-source.js";
type SnapshotSource = E2ESourceSnapshot["sources"][number];
/** Paths the runner never reads as source, whatever their content. */
export declare const e2eRunnerUnsafePath: RegExp;
/**
 * The package manifests discovery and the project-contract reader both treat as owning an application.
 * One definition keeps their same-name counts, and so their derived application identities, in agreement.
 */
export declare function e2ePackageManifests(sources: Iterable<SnapshotSource>): SnapshotSource[];
/** Lossy UTF-8 decode, as discovery has always read manifests; it throws only on invalid JSON. */
export declare function parseE2EPackageManifest(source: SnapshotSource): unknown;
export {};
