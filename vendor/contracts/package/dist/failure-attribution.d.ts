export declare const FAILURE_ATTRIBUTION_LIMITS: {
    readonly failuresMax: 50;
    readonly changesMax: 5000;
    readonly textMax: 4000;
    readonly totalTextMax: 120000;
    readonly pathMax: 500;
    readonly idMax: 500;
    readonly pathsShown: 3;
};
export declare const FAILURE_SIGNALS: readonly ["named_in_failure", "own_test_file"];
export type FailureSignal = (typeof FAILURE_SIGNALS)[number];
export declare const FAILURE_SIGNAL_SCORES: Record<FailureSignal, number>;
/** The least score that names a change. One strong signal reaches it; the weak one alone does not. */
export declare const FAILURE_MIN_SCORE = 3;
/** How far the best change must be ahead of the next one. A tie is `several_changes`. */
export declare const FAILURE_MIN_MARGIN = 1;
export declare const FAILURE_UNKNOWN_REASONS: readonly ["no_failure_details", "no_changed_file_named", "weak_evidence", "several_changes"];
export type FailureUnknownReason = (typeof FAILURE_UNKNOWN_REASONS)[number];
/** The words after "unknown:" for each reason. Fixed text: nothing a repository wrote. */
export declare const FAILURE_UNKNOWN_WORDS: Record<FailureUnknownReason, string>;
export declare const FAILURE_PER_CHECK_REASONS: readonly ["no_failures", "too_many_failures", "too_many_changes", "too_much_text", "duplicate_ids", "bad_input"];
export type FailurePerCheckReason = (typeof FAILURE_PER_CHECK_REASONS)[number];
export interface FailureInput {
    /** The test's id (`file::name`). */
    id: string;
    /** The test's file as the id names it, relative to the repository root. Absent when the report did not say. */
    file?: string;
    /** The test's own failure message or stack, as the report wrote it (redacted and cut by the caller). Read, never copied. */
    text?: string;
}
export interface FailureChange {
    /** The changed file, relative to the repository root. Unique in one call (give a repository prefix when several repositories are joined). */
    path: string;
    status: "ADDED" | "MODIFIED" | "DELETED" | "UNPLACEABLE";
    /** The one commit that changed this file in the task's range. Only when the caller knows that exactly one did; otherwise leave it out. A full 40 (or 64) character lowercase hex id. */
    commit?: string;
}
export interface FailureAttributionInput {
    failures: readonly FailureInput[];
    changes: readonly FailureChange[];
}
export type FailureCause = {
    kind: "change";
    paths: string[];
    pathsCount: number;
    commit?: string;
    basis: FailureSignal[];
} | {
    kind: "unknown";
    reason: FailureUnknownReason;
};
export type FailureAttribution = {
    mode: "per_test";
    results: Array<{
        testId: string;
        cause: FailureCause;
    }>;
} | {
    mode: "per_check";
    reason: FailurePerCheckReason;
};
/**
 * The paths among `paths` that a failure text names, each once, sorted. A text names a path when a token of it (split at spaces, quotes and brackets, backslashes read as slashes, a `file://` start, a trailing `:line:column`
 * and trailing punctuation removed) IS the path or ENDS with it after a `/`. A path with no `/` (a root file such as `index.ts`) is named only by a token that is exactly it with a `:line` after it: its name alone also ends other packages' files and is ordinary prose.
 * A token inside `node_modules`, `.git` or `site-packages` names nothing. Bounded: each token is cut to its last 500 characters, stripped in one backwards pass, and looked up under at most 16 endings.
 */
export declare function namedChangedPaths(text: string, paths: ReadonlySet<string>): string[];
/** Joins one check's failing tests to the change. Never throws: an input that throws when read (a getter, a proxy) is `bad_input`. */
export declare function attributeFailures(input: FailureAttributionInput): FailureAttribution;
