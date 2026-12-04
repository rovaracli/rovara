/** Removes hidden and control characters. */
export declare function stripLessonHiddenCharacters(text: string): string;
/**
 * Makes text inert as a prompt boundary: drops any `<...>` tag, turns the `<<` and `>>` delimiters this feature uses into plain parentheses, and collapses
 * runs of blank lines. Applied again at render time, so a lesson stored by an older build cannot close the lessons block.
 */
export declare function neutraliseMarkup(text: string): string;
/** Text folded for matching word lists: hidden characters out, NFKC, combining marks out, look-alikes to Latin. Never used for storage or display. */
export declare function foldForMatching(text: string): string;
/** Hidden characters out, then markup out, then trimmed and cut to `maxChars` (code points). */
export declare function cleanLessonText(text: string, maxChars: number): string;
