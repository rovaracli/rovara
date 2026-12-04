/** One regex, case-insensitive, scanned once per file. A mention in a comment counts too: over-counting is the safe side. */
export declare const AI_MARKER: RegExp;
export declare function hasAiMarker(text: string): boolean;
