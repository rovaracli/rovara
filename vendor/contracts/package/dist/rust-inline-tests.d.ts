/** One test block: the attribute that opens it (with the attributes and doc comments stacked above it) through the closing brace or `;` of the item it opens (offsets into the text). */
export interface TestBlock {
    start: number;
    end: number;
}
/** The file's tests cannot be laid over the original code faithfully; the run on the original code is not made (never a reading from a file this code put together wrongly). */
export declare class InlineTestsUnsafeError extends Error {
    constructor(message: string);
}
/**
 * The top-level inline test blocks of a Rust source file, in order and not overlapping. A `#[cfg(test)]` attribute opens the item after it (a `mod tests { .. }`, a `mod tests;`, a `use`); a `#[test]`-like attribute opens the function after
 * it. Attributes and doc comments stacked above the item (`#[should_panic]`, `#[ignore]`, `///`) belong to it. Text that is not a block is never part of one. Throws `InlineTestsUnsafeError` on text that never closes.
 */
export declare function inlineTestBlocks(text: string): TestBlock[];
/** The text of the inline test blocks, joined: what the file's tests are. Empty when it has none. */
export declare function inlineTestsOf(text: string): string;
/** The file with its top-level inline test blocks taken out: the code alone (test items nested in the code stay with it). */
export declare function withoutInlineTests(text: string): string;
/** Whether the file holds a test block. */
export declare const hasInlineTests: (text: string) => boolean;
/**
 * The original file with the candidate's tests: the original's code, its own top-level test blocks dropped, then the candidate's test blocks at the end. A candidate with no test block of its own leaves the original file as it is (no test
 * of the change lives in this file). Throws `InlineTestsUnsafeError` when the result could fail to build for a reason that is not the change's code (see the top of this file).
 */
export declare function withInlineTestsOf(original: string, candidate: string): string;
/**
 * What the change did to a Rust source file's tests and code: `tests` when its top-level inline test blocks differ from the original's (added, changed or removed), `code` when the rest of the file does (test items nested in the code
 * count as code). A file the original lacks (a new file) has all of it as the change's. Throws `InlineTestsUnsafeError` on text that never closes.
 */
export declare function inlineChangeOf(original: string | undefined, candidate: string): {
    tests: boolean;
    code: boolean;
};
/**
 * Whether ONE line (as a diff shows it, without its `+`) opens a Rust test: its first token is a test attribute (`#[test]`, `#[tokio::test]`, `#[rstest]`, `#[test_case(..)]`, `#[cfg(test)]`), and what follows on the line is anything (`#[cfg(test)] mod tests {`, `#[test] fn a() {}`).
 * The same attribute rule as `inlineTestBlocks` (strings, characters and comments inside the attribute are skipped, so a bracket in one does not end it), applied where only lines are known (the broker reads a diff). A line that is a comment, or has the attribute
 * inside a string or after code, is not one. `inBlockComment`: the line is inside a block comment an earlier line opened (`blockCommentAfter` tells the state a line leaves).
 */
export declare function rustLineOpensTest(line: string, inBlockComment?: boolean): boolean;
/** Whether a block comment is still open after `line`, given whether one was open before it (comments nest; a string is one token, so a comment mark inside it is not read). Reads a line at a time, so it follows a comment a diff's lines open and close. */
export declare function blockCommentAfter(line: string, open: boolean): boolean;
