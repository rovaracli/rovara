/** What the flags are made from. Lists hold paths or test ids (untrusted); counts are the true totals when a list was cut. */
export interface WeakeningFacts {
    skipRise?: {
        before: number;
        after: number;
    } | undefined;
    removedTests?: readonly string[] | undefined;
    absentOnNew?: readonly string[] | undefined;
    /** How many tests are absent in all, when `absentOnNew` was cut. */
    absentOnNewCount?: number | undefined;
    changedTestConfig?: readonly string[] | undefined;
    changedSnapshots?: readonly string[] | undefined;
    changedFixtures?: readonly string[] | undefined;
    instructionFiles?: readonly string[] | undefined;
    ciExecutedFiles?: readonly string[] | undefined;
}
export declare const WEAKENING_LIMITS: {
    readonly namesListed: 3;
    readonly nameMax: 100;
    readonly lineMax: 300;
};
/**
 * The flag lines (instruction files and CI-executed files: shown first, at the top) and the weakening lines (tests). Each is one plain line, no list marker; an empty list gives no line. `flags` is empty when neither
 * kind of file changed. A count that is not a finite number prints "?" rather than a wrong figure.
 */
export declare function weakeningLines(facts: WeakeningFacts): {
    flags: string[];
    weakening: string[];
};
