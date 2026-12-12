/** Git's C-style quoting (`"a/\303\274.ts"`, `\"`, `\\`, `\t`, `\n`) undone; an unquoted name is returned as it is. */
export declare function unquoteGitPath(token: string): string;
