import { type ArtifactRef } from "./evidence.js";
import { SIDE_BY_SIDE_CHECK_KIND, type SideBySideSummary } from "./side-by-side.js";
export type SideBySideMode = "public" | "full";
/** The one sentence printed for a summary that is not the shape this file reads (it may have come from storage). */
export declare const SIDE_BY_SIDE_UNREADABLE_SENTENCE = "This side-by-side summary could not be read.";
export declare function renderSideBySide(summary: SideBySideSummary, options: {
    readonly mode: SideBySideMode;
}): string;
/** Stores one answer and gives back the artifact ref the pack holds (A2b's writer supplies this; it is the only thing that touches a store). */
export type SideBySideAnswerWriter = (answer: {
    readonly pairId: string;
    readonly side: "old" | "new";
    readonly text: string;
}) => ArtifactRef | undefined;
export interface SideBySidePairsPart {
    readonly kind: typeof SIDE_BY_SIDE_CHECK_KIND;
    readonly label: string;
    readonly pairs: ReadonlyArray<{
        readonly id: string;
        readonly before?: ArtifactRef;
        readonly after?: ArtifactRef;
    }>;
}
/** The start of the check's label; the judge's identity follows it. */
export declare const SIDE_BY_SIDE_CHECK_LABEL = "Old vs new prompt";
/**
 * The `pairs` part of a `prompt_side_by_side` check: at most three pairs, each the old and new answer as artifact refs (never text), with no trust class and no proof basis. Public mode has no pairs: an artifact is customer data. Texts go to the writer
 * redacted. A ref the pack's schema would refuse, a writer that throws and a writer that stores nothing all leave that side out.
 */
export declare function sideBySidePairsPart(summary: SideBySideSummary, options: {
    readonly mode: SideBySideMode;
}, write: SideBySideAnswerWriter): SideBySidePairsPart;
