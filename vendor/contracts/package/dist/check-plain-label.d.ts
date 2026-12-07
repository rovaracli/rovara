/** The longest text of a file check that its plain name quotes; longer text is cut and ends in "…". */
export declare const PLAIN_CHECK_LABEL_TEXT_MAX = 60;
/** The name of the one git check that compares with the task's base commit and excludes the planned files. */
export declare const PLAIN_CHECK_LABEL_ONLY_PLANNED = "Only the planned files changed";
/** The name of a git check that lists the files changed since the base commit. */
export declare const PLAIN_CHECK_LABEL_CHANGED_FILES = "The files changed since the task started";
/**
 * The plain name of a check's command: `README.md contains "the text"` or `README.md does not contain "the text"` for a built-in file check (the text cut at `PLAIN_CHECK_LABEL_TEXT_MAX`, one line, double quotes shown as single),
 * `README.md ends with the line "the line"` for the awk last-line check the planner writes, `README.md has the line "the line"` or `README.md contains "the text"` for a fixed-string `grep` of one file, and a sentence for a
 * `git diff` against the task's base commit. Undefined for any other command.
 */
export declare function plainCheckLabel(command: {
    executable: string;
    args: readonly string[];
}): string | undefined;
