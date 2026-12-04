export interface ChecksShapeInput {
    /** The plan's own claim IDs: `proves` may name only these and the Not changing entries (`nc1`...). */
    claimIds: ReadonlySet<string>;
    notChangingCount: number;
    /** The task's repositories; when given, each check's folder must be one of them or inside one. */
    repositoryPaths?: readonly string[] | undefined;
}
/**
 * Plain-English problems with a plan's raw `checks` object. Never echoes the planner's text beyond a check's label (one line, cut). Empty for a value that is not an object (another reader says so).
 * Control characters are named by `proposedCheckTextIssues`, not here.
 */
export declare function proposedChecksShapeIssues(rawChecks: unknown, input: ChecksShapeInput): string[];
/**
 * The shape problems a coding plan's `checks` has for a reader that does not read them itself: none when the member is absent, when the document is not a coding plan, or when the reader reads
 * the checks (the broker, which treats the same problems as unreadable checks).
 */
export declare function readerChecksShapeIssues(input: {
    document: Record<string, unknown>;
    kind: string;
    readsChecks: boolean;
} & ChecksShapeInput): string[];
