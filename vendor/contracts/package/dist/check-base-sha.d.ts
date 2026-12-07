/** The variable a check reads to learn the base commit of the repository it runs in. */
export declare const CHECK_BASE_SHA_VARIABLE = "ROVARA_BASE_SHA";
/** The text a plan writes in an argument where the base commit goes. */
export declare const CHECK_BASE_SHA_PLACEHOLDER = "$ROVARA_BASE_SHA";
/** Whether any argument names the base commit with the variable. */
export declare function checkUsesBaseSha(args: readonly string[]): boolean;
/** Whether a piece of text holds a 40-character commit id typed out. */
export declare const hasShaLiteral: (text: string) => boolean;
/**
 * The command as it runs once the base commit is known: the variable in each argument is replaced by the commit id, and the environment carries it as `ROVARA_BASE_SHA`. A command with no known base (`undefined` or not
 * a 40-character id) is returned as it is. Nothing else about the command changes, so its stored form (and every digest of it) stays the plan's own.
 */
export declare function withCheckBaseSha<T extends {
    args: readonly string[];
    env?: Readonly<Record<string, string>> | undefined;
}>(command: T, baseSha: string | undefined): T;
