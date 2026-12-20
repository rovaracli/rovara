import type { ScenarioProofResult } from "./scenario-proof.js";
/**
 * The proof rule for a PLACEMENT requirement (DEEP-CHECK-1220 Issue 2, part 2d; owner 12-20): where the request asks code or tests to go ("the tests are added in the new file test/clamp.test.js"). A pure function.
 *
 * No test proves where a file is, and reviewer judgment on it split Proven and Not proven at random (beta 12-20: 1.2.1 Proven, 3.1 Not proven, for the same kind of claim). The change's own file list does show it:
 *  P1. The row is a placement row only by the planner's tag (`kind: "placement"`) CONFIRMED by the independent kind review (`row-kind.ts` `confirmedKindOf`): never guessed from the words when the proof is read. Any other row is none
 *      of this rule's business.
 *  P2. The paths are the ones the requirement's own words name (`placementPathsOf`: a token with a folder or a file extension). It names none: Couldn't check.
 *  P3. The change's complete file list is not known: Couldn't check.
 *  P4. Every named path is EXACTLY a path the change adds or edits (a file it deletes is neither): Proven, "Proven: the change adds <path>" (owner wording; a file that was there before reads "edits"). One that is not, or (words that say the file is NEW) one that was there before: Not proven.
 * Proven here says only that: the file is in the change. What the file does is any other requirement's business, and a placement row is still a detail of its parent where its words say so.
 */
export declare const PLACEMENT_REASONS: readonly ["placement_added", "placement_edited", "placement_not_in_change", "placement_not_new", "placement_no_path", "placement_files_unknown"];
export type PlacementReason = (typeof PLACEMENT_REASONS)[number];
/** The most paths one requirement is read for: a placement names one file, or a few. */
export declare const PLACEMENT_PATHS_MAX = 5;
/** How the change touches one path, from its complete file list. */
export type PlacementFileState = "added" | "edited" | "removed";
export interface PlacementClaim {
    claimId: string;
    text: string;
}
export interface PlacementInput {
    /** Only rows the planner tagged placement and the kind review confirmed (P1). */
    claims: readonly PlacementClaim[];
    /** The change's complete file list, path to how the change touches it; undefined when the list is not known or not complete (P3). */
    changedFiles: ReadonlyMap<string, PlacementFileState> | undefined;
}
export interface PlacementVerdict {
    claimId: string;
    result: ScenarioProofResult;
    reason: PlacementReason;
    /** The paths the requirement names (P2), as read: data for the sentence, never a decision. */
    paths: string[];
}
/** The file paths a requirement's words name, in order, each once (P2). A leading `./` is dropped. Pure text: what it reads is only ever compared EXACTLY with the change's own file list. */
export declare function placementPathsOf(text: string): string[];
/** One verdict per claim, in the order given. */
export declare function placementProofOf(input: PlacementInput): PlacementVerdict[];
/** The sentence of a verdict. The paths are the requirement's own (path characters only); every other word is fixed. */
export declare function placementProofWords(reason: PlacementReason, paths: readonly string[]): string;
