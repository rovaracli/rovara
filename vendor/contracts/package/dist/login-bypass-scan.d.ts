import { type LoginBypassFinding } from "./login-bypass.js";
/** Runs one Git command in the repository (arguments after `git`) and returns its output. */
export type LoginBypassGit = (args: string[]) => Promise<string>;
/** The words a push is stopped with when the change cannot be read to judge it. */
export declare const LOGIN_BYPASS_UNREADABLE_WORDS = "Rovara could not read this change to check it for a way to skip sign-in, so it did not push";
export declare class LoginBypassUnreadableError extends Error {
    constructor();
}
/** The login bypasses `to` adds on top of `from` (two commits or trees). Throws `LoginBypassUnreadableError` when the change cannot be read. */
export declare function loginBypassesBetween(git: LoginBypassGit, from: string, to: string, isTestPath: (path: string) => boolean): Promise<LoginBypassFinding[]>;
/**
 * The login bypasses a commit adds, for a push: against `base` when the caller knows where the change started (a publication), else against the commit's parents. A path and kind is flagged only when the commit adds it
 * against EVERY parent, so a clean merge of the base (another person's bypass that came in with it), or a bypass an earlier push already put on the branch, is not flagged again. A root commit is compared with the empty tree.
 */
export declare function loginBypassesAdded(git: LoginBypassGit, commit: string, isTestPath: (path: string) => boolean, base?: string): Promise<LoginBypassFinding[]>;
