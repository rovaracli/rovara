import { z } from "zod";
export declare const MUTATION_CHECK_SETTINGS: readonly ["auto", "always", "off"];
export declare const MutationCheckSettingSchema: z.ZodEnum<{
    off: "off";
    auto: "auto";
    always: "always";
}>;
export type MutationCheckSetting = z.infer<typeof MutationCheckSettingSchema>;
/** What a project that never chose has. */
export declare const DEFAULT_MUTATION_CHECK_SETTING: MutationCheckSetting;
/** The setting a record names, else the default. Anything else (an unreadable value) reads as the default too: a setting that cannot be read never turns the check off. */
export declare const mutationCheckOf: (settings: {
    mutationCheck?: MutationCheckSetting | undefined;
} | undefined) => MutationCheckSetting;
/** Whether `next` checks less than `current`: always to auto, or either to off. The same rule as the other settings: a loosening change is made from the website's own client only. */
export declare const mutationCheckLoosens: (current: MutationCheckSetting, next: MutationCheckSetting) => boolean;
/** The line How we work shows on the Check step for the setting (the control to change it is the website's, a Cloud follow-up). */
export declare function mutationCheckLine(setting: MutationCheckSetting): string;
/** The most planted mistakes in one run, chosen across the changed hunks. */
export declare const MUTATION_AUTO_MAX_MUTANTS = 8;
/** The whole run's time cap, copies and test runs together. */
export declare const MUTATION_AUTO_TOTAL_MS: number;
/** One test run's cap on a planted mistake. */
export declare const MUTATION_AUTO_RUN_MS = 60000;
/** Less time than this left in the round is "not enough budget left". */
export declare const MUTATION_AUTO_MIN_MS = 60000;
/** The builder gets ONE extra turn for survivors, and the check runs once more after it. */
export declare const MUTATION_AUTO_EXTRA_TURNS = 1;
/** New logic: at least this many added non-test code lines... */
export declare const MUTATION_NEW_LOGIC_MIN_LINES = 10;
/** ...with fewer than one new test assertion for every this many of them. */
export declare const MUTATION_LINES_PER_ASSERTION = 10;
/** What the extra builder turn is counted at in the Start quote's "up to": model calls at the build stage's rates (estimate service). The test runs are compute, not model spend. */
export declare const MUTATION_EXTRA_UP_TO_CALLS = 3;
/** The expected extra cost when no rates are known (the quote cannot price the stage): dollars. */
export declare const MUTATION_FALLBACK_EXTRA_USD = 0.5;
export declare const MUTATION_WORDS: {
    readonly off: "Off for this project";
    readonly lowRisk: "Not needed: low-risk change";
    readonly noBudget: "Skipped: not enough budget left";
    readonly unsupported: "Not run: unsupported file type";
    readonly noMutants: "Not run: no safe changed lines to change";
    readonly noTestCommand: "Not run: no test command found";
    readonly baselineFailed: "Not run: the tests did not pass on a clean copy";
    readonly unstable: "Not run: the tests were not stable";
    readonly timedOut: "Not run: the check ran out of time";
    readonly unreadable: "Not run: the changed code could not be read safely";
    readonly tooLarge: "Not run: the repository is too large to copy";
    readonly noResults: "Not run: no planted mistake gave a usable result";
    readonly noSafePlace: "Not run: no safe place to run the planted mistakes";
    readonly workerOld: "Not run: worker doesn't support it yet";
};
export type MutationArea = "money" | "sign-in" | "permissions" | "security" | "data deletion" | "migrations";
/**
 * The paths that make a change risky: the same set `assessRisk` uses (broker `core/proof/risk.ts`, a test pins that the two agree), so Rovara has one idea of a sensitive path. Matched on the whole path, lower-cased,
 * written with `/`, so a directory name is a whole path segment.
 */
export declare const MUTATION_SENSITIVE_PATH_PATTERNS: readonly RegExp[];
/** Whether a path is sensitive (a sensitive folder or file name; documents about a topic are not code for it). */
export declare function isMutationSensitivePath(path: string): boolean;
/** The words of an identifier or a line: camelCase, snake_case, kebab-case and dotted names split, lower-cased. */
export declare function mutationWordsOf(text: string): string[];
/** The risky areas a line of added code names, by its words. Pure; nothing about the line is kept. */
export declare function mutationAreasOfLine(line: string): MutationArea[];
export declare const isMutationTestPath: (path: string) => boolean;
export declare const isMutationCodePath: (path: string) => boolean;
/** Whether a line of a test file asserts something (a language-agnostic read: the common assertion words and call shapes). */
export declare const isMutationAssertionLine: (line: string) => boolean;
/** Whether a line of added code is logic: not blank and not only a comment. */
export declare const isMutationCodeLine: (line: string) => boolean;
export type MutationTrigger = "always" | "risky_area" | "rated_high_risk" | "new_logic_few_tests";
/** One changed file as the worker read it from the diff (the exact lines of the candidate, never the agent's own account). */
export interface MutationChangeFile {
    path: string;
    /** Added, non-blank, non-comment lines of code in the file (the hunks' lines). */
    addedCodeLines: number;
    /** Added lines that assert something (counted in test files only). */
    addedAssertions: number;
    /** The added lines' words, for the risky-area read: at most `MUTATION_ADDED_TEXT_MAX` characters; never shown. */
    addedText?: string | undefined;
}
export declare const MUTATION_ADDED_TEXT_MAX = 40000;
export interface MutationDecisionInput {
    setting: MutationCheckSetting;
    files: readonly MutationChangeFile[];
    /** The plan or the code reviewer rated this change high risk (the broker reads it from the task's own records). */
    ratedHighRisk?: boolean | undefined;
    /** What is left to spend: dollars left under the task's limit, what the extra builder turn is expected to cost, and the time left in the round. Any that is unknown does not block. */
    budget?: {
        remainingUsd?: number | undefined;
        expectedExtraUsd?: number | undefined;
        timeLeftMs?: number | undefined;
    } | undefined;
}
export type MutationDecision = {
    run: true;
    triggers: MutationTrigger[];
    areas: MutationArea[];
} | {
    run: false;
    reason: "off" | "low_risk" | "no_budget";
    sentence: string;
};
/** Whether the remaining budget cannot cover the check: the money left is under the expected extra cost, or less than a minute is left. A figure that is not a finite non-negative number is unknown, and unknown does not block. */
export declare function mutationBudgetShort(budget: MutationDecisionInput["budget"]): boolean;
/** When the check runs. Pure: the setting, the change's own facts and what budget is left decide it; no model text does. */
export declare function decideMutationCheck(input: MutationDecisionInput): MutationDecision;
/**
 * The coding run's `mutationCheck` payload (only when the project's setting is auto or always; "off" sends nothing). The worker decides from the diff it reads itself and these facts, which only the broker has.
 * Sent only to a worker whose /ping lists `task.mutationCheck.v1`.
 */
export declare const MutationCheckPayloadSchema: z.ZodObject<{
    setting: z.ZodEnum<{
        auto: "auto";
        always: "always";
    }>;
    ratedHighRisk: z.ZodOptional<z.ZodLiteral<true>>;
    remainingUsd: z.ZodOptional<z.ZodNumber>;
    expectedExtraUsd: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type MutationCheckPayload = z.infer<typeof MutationCheckPayloadSchema>;
export declare const MUTATION_CHECK_FEATURE = "task.mutationCheck.v1";
/** One survivor line as `survivorSentence` writes it: the shape, with the quoted tokens from the fixed table. */
export declare function isSurvivorSentence(text: string): boolean;
export declare const MutationCheckReportSchema: z.ZodObject<{
    candidateDigest: z.ZodString;
    status: z.ZodEnum<{
        skipped: "skipped";
        not_run: "not_run";
        ran: "ran";
    }>;
    sentence: z.ZodString;
    triggers: z.ZodArray<z.ZodEnum<{
        always: "always";
        risky_area: "risky_area";
        rated_high_risk: "rated_high_risk";
        new_logic_few_tests: "new_logic_few_tests";
    }>>;
    caught: z.ZodNumber;
    counted: z.ZodNumber;
    survivors: z.ZodArray<z.ZodString>;
    extraTurn: z.ZodBoolean;
}, z.core.$strict>;
export type MutationCheckReport = z.infer<typeof MutationCheckReportSchema>;
/** The words for a finished run. */
export declare const mutationRanSentence: (caught: number, counted: number) => string;
/** One survivor as a sentence: "Changing `>` to `>=` on billing.ts:42 was not caught by any test". The file is shown only when its name is plain; the tokens only from the fixed table. */
export declare function survivorSentence(input: {
    path: string;
    line: number;
    operator: string;
    original: string;
    replacement: string;
}): string;
/** The lines the pull request and the task page show under "Test strength": the one sentence, then each survivor. */
export declare function testStrengthLines(report: MutationCheckReport): string[];
/**
 * What the builder reads for its ONE extra turn: the surviving planted mistakes, and what to do about them. The sentences are the report's own (fixed words and plain tokens); nothing from a test log goes in.
 */
export declare function mutationFeedbackText(survivors: readonly string[]): string;
/** What a workflow keeps of its "Test strength" when its checks are recorded again: the report for the same code, nothing for other code. Spread into the new snapshot. */
export declare function testStrengthKept(report: MutationCheckReport | undefined, candidateChanged: boolean): {
    testStrength?: MutationCheckReport;
};
/** Whether a coding run's payload may carry `mutationCheck`: a coding run alone. Adds the issue when it does not. */
export declare function addMutationModeIssue(payload: {
    mutationCheck?: unknown;
    workflowMode?: string | undefined;
}, context: {
    addIssue(issue: {
        code: "custom";
        path: string[];
        message: string;
    }): void;
}): void;
