/** One argument as a shell reads it back unchanged: as written when it is plain, otherwise in single quotes (a single quote inside becomes `'\''`). An empty argument is `''`. */
export declare function shellQuoteArgument(argument: string): string;
/** A check's program and arguments as one line a shell reads back as the same program and the same arguments. */
export declare function shellCommandText(command: {
    executable: string;
    args: readonly string[];
}): string;
/**
 * A check's line for a Markdown code span, where a backtick cannot be written: every backtick of the program and its arguments is shown as `'`, and the line is quoted AFTER that, so the quotes stay balanced and the line
 * still reads back in a shell as one program and its arguments (a backtick turned into a quote after quoting would close the argument early). Only the characters that cannot be shown differ from `shellCommandText`.
 */
export declare function shellCommandCodeSpanText(command: {
    executable: string;
    args: readonly string[];
}): string;
/**
 * The program and arguments of a line written by `shellCommandText`, read back WITHOUT a shell: each word is either plain (the safe characters only) or made of single-quoted parts and `\'`, the only forms `shellQuoteArgument`
 * writes, and words are parted by one space. Anything else (a `;`, `&&`, `|`, `$(...)`, a backtick, a redirect, a double quote, an unclosed quote) is not such a line: undefined. So a line can be run as its program with its
 * arguments, with nothing a shell would do to it first.
 */
export declare function shellCommandWords(line: string): {
    executable: string;
    args: string[];
} | undefined;
