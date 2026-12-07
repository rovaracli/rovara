/** The most blocking findings a blocked task read lists by name (the rest are counted). */
export declare const BLOCKED_FINDINGS_MAX = 5;
export declare const NOT_FIXED_LEAD = "Not fixed from the last review round: ";
/**
 * What two findings must share to be one: the text with the "Not fixed from the last review round" lead (and the reviewer's evidence in brackets after it) taken off, in lower case and words only, and the file. A finding that
 * only restates one of the round before has the same key as it. Exact on the words: a finding that says something else is never merged.
 */
export declare function findingRestatementKey(finding: {
    text: string;
    file?: string | undefined;
}): string;
/** The findings without a later one that only restates an earlier one (the first of each stays, in order), so a finding is listed and counted once. It never changes which finding blocks: the caller passes the findings that block. */
export declare function withoutRestatedFindings<T extends {
    text: string;
    file?: string | undefined;
}>(findings: readonly T[]): T[];
/** Takes out of `findings` every finding that only restates `earlier` (the one the "Not fixed" entry stands for). */
export declare function dropRestatements(findings: Array<{
    text: string;
    file?: string | undefined;
}>, earlier: {
    text: string;
    file?: string | undefined;
}): void;
