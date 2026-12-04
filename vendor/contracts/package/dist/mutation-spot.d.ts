export declare const MUTATION_SPOT_LIMITS: {
    readonly maxMutants: 10;
    readonly maxFiles: 20;
    readonly maxFileBytes: number;
    readonly maxLineChars: 400;
    readonly totalTimeMs: number;
    readonly perMutantTimeMs: 60000;
};
export type MutationLimits = {
    [K in keyof typeof MUTATION_SPOT_LIMITS]: number;
};
export type MutationOperator = "comparison" | "logical" | "boolean" | "integer" | "condition" | "arithmetic";
export interface SpotMutant {
    path: string;
    line: number;
    start: number;
    end: number;
    replacement: string;
    operator: MutationOperator;
}
export interface MutationLines {
    path: string;
    hunks: ReadonlyArray<readonly [number, number]>;
}
export type MutationReason = "unsupported_language" | "path_refused" | "no_mutants" | "no_tests" | "no_results" | "unreadable" | "candidate_changed" | "timed_out" | "partial" | "baseline_failed" | "repo_too_large";
export type MutationOutcome = "caught" | "survived" | "invalid" | "timed_out" | "not_run";
export type MutationMethod = "coverage_map" | "import_graph" | "affected";
export interface MutationSpotResult {
    status: "completed" | "not_run";
    reason?: MutationReason;
    trustedAfter: boolean;
    skippedLanguageFiles?: number;
    caught: number;
    counted: number;
    mutants: Array<{
        line: number;
        operator: MutationOperator;
        outcome: MutationOutcome;
        method: MutationMethod;
    }>;
    refusals: Array<{
        reason: "path_refused";
        fingerprint: string;
    }>;
}
export interface MutationPlan {
    skippedLanguageFiles: number;
    mutants: SpotMutant[];
    reason?: MutationReason;
    refusals: MutationSpotResult["refusals"];
    /** Work counter for the bounded lexer, including characters skipped inside literals. */
    steps: number;
    filesScanned: number;
}
export declare function mutationLimits(overrides?: Partial<MutationLimits>): MutationLimits;
export declare const mutationPathRefused: (path: string) => boolean;
export declare const mutationPathFingerprint: (path: string) => string;
export declare const mutationLanguage: (path: string) => "python" | "javascript" | undefined;
/**
 * The languages of the automatic check (`MutationPlanOptions.extended`): the two above and Go. Each language here has a cheap, exit-code-only way to refuse a planted mistake that does not parse (py_compile, esbuild,
 * gofmt -e). A file of any other language is "unsupported file type": an operator that cannot be applied safely is never guessed.
 */
export type MutationFileLanguage = "python" | "javascript" | "go";
export declare const mutationLanguageOf: (path: string) => MutationFileLanguage | undefined;
/** Options of `planMutants` that change what it plans. Absent: the planner as it always was (two languages, the original operators, operator-first choice). */
export interface MutationPlanOptions {
    /** Go files, the arithmetic operator (Python and JavaScript only: it can break a typed program's build), and the choice spread across the changed hunks first. */
    extended?: boolean;
}
/** Worker-supplied changed ranges only. Seeded round-robin selection spreads across files and operators. */
export declare function planMutants(files: ReadonlyArray<{
    path: string;
    text: string;
}>, changedLines: readonly MutationLines[], seed: string, overrides?: Partial<MutationLimits>, options?: MutationPlanOptions): MutationPlan;
export declare const MUTATION_NOT_RUN_WORDS: Readonly<Record<MutationReason, string>>;
export declare function mutationSentence(result: MutationSpotResult): string;
/** Entry only. A4's FILE source and the evidence baseline are deliberately not invented here. */
export declare function mutationMeasureEntry(result: MutationSpotResult): {
    name: string;
    unit: string;
    value: number;
    count: number;
    direction: "up_good";
} | undefined;
