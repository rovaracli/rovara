/** The longest short name: a branch name (GitHub's limit is 255 bytes) stays short enough to read in a list. */
export declare const WORKING_BRANCH_SLUG_MAX = 40;
/** The name's fallback when a title leaves nothing to say (an emoji, a language the slug cannot write). */
export declare const WORKING_BRANCH_FALLBACK_SLUG = "task";
/** Hex characters of the operation id kept in the name. */
export declare const WORKING_BRANCH_HEX = 6;
/**
 * Every working branch a pull request may be read with, in one pattern: `rovara/<short-name>-<6 hex>` (lower-case letters and digits in words joined by single hyphens, the short name at most `WORKING_BRANCH_SLUG_MAX`
 * characters, ending in the operation's six hex characters) or the legacy `agentx/<uuid>`. Anything else (`..`, `%2e`, a leading hyphen, an eval wrapper's `rovara/eval-wrapper-<12 hex>`) never matches.
 */
export declare const WORKING_BRANCH_PATTERN: RegExp;
/** Whether a stored branch is the shape tasks were given before W-BRANCH (`agentx/<uuid>`). */
export declare const isLegacyWorkingBranch: (branch: string) => boolean;
/** The short name of a title: lower-case ASCII words joined by hyphens, at most `WORKING_BRANCH_SLUG_MAX` characters, never empty. */
export declare function workingBranchSlug(title: string): string;
/** The branch a task's pull request is made from: `rovara/<short-name>-<6 hex>`. `title` is the task's stored, already-redacted title (never the raw instructions: the name is public in the customer's repository). */
export declare function workingBranchName(input: {
    title: string;
    operationId: string;
}): string;
