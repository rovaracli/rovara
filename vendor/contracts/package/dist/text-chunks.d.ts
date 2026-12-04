/**
 * A text in chunks of at most `limit` characters, each ending at a line break whenever one fits, so a line (a check's
 * command, say) is never split; only a single line too long for one chunk is split, at a safe place.
 */
export declare function splitTextAtLines(text: string, limit: number): string[];
