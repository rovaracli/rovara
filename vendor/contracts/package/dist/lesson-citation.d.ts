/** An anchor must carry real content: a lone `}` or `);` proves nothing about where a lesson points. */
export declare const ANCHOR_MIN_CHARS = 12;
/** The anchor is the first cited line, so it must sit at the start line, give or take this many lines. */
export declare const ANCHOR_TOLERANCE = 3;
export declare function isMeaningfulAnchor(anchor: string): boolean;
/** What a check needs of a file: its line count, and its lines unless it is too large to hold. */
export interface CitedLines {
    lineCount: number;
    lines: string[] | undefined;
}
export type CitationLocation = {
    kind: "valid";
} | {
    kind: "moved";
    startLine: number;
    endLine: number;
} | {
    kind: "stale";
} | {
    kind: "unchecked";
};
/**
 * Valid: the anchor line is at the start line (within ANCHOR_TOLERANCE). Moved: the anchor is found exactly once in the file, elsewhere; the range keeps its
 * length and ends inside the file. Stale: no file, a trivial anchor, or an anchor that is missing or ambiguous. The anchor is checked before the line count,
 * so a file that shrank but still holds the anchor is moved, not stale.
 */
export declare function locateCitation(file: CitedLines | undefined, citation: {
    startLine: number;
    endLine: number;
    anchor: string;
}): CitationLocation;
