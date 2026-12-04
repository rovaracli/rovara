import { type CandidateManifest } from "./task-workflow-node.js";
export type E2ESourceSnapshot = {
    candidate: CandidateManifest;
    commitSha: string;
    treeSha: string;
    treeComplete: true;
    treePaths: readonly string[];
    sources: readonly {
        path: string;
        sha256: string;
        bytes: Uint8Array;
        kind: "blob" | "symlink" | "submodule";
    }[];
};
export declare function isSafeE2ESourcePath(path: string): boolean;
/** Structural candidate-bound verification. Native callers still load expectedCandidate from their authenticated record. */
export declare function verifyE2ESourceSnapshot(snapshotInput: E2ESourceSnapshot, expectedCandidateInput: CandidateManifest): Map<string, E2ESourceSnapshot["sources"][number]>;
