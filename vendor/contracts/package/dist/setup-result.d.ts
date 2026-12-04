import type { SetupJournalEntry } from "./setup-run.js";
/**
 * How one command of a setup run ended, in one place for every reader (the worker's try counter, the next run's carry-over, the local page, and the Cloud screens that mirror this file):
 *   worked         exit 0;
 *   timed_out      it ran out of time;
 *   nothing_found  a PURE search or listing (`isPureSearchCommand`: grep, rg, find piped into grep, test, which ..., optionally after `cd <dir> &&`) exited 1 with no output at all. That is an answer, not a failure;
 *   failed         everything else: any other exit, a command that did not finish, anything printed (the tail is the merged, redacted output, so an error message keeps it failed), and every command that is not
 *                  a pure search (a `source`, `||`, `;`, a chain with a non-search step, a package manager, an interpreter): their exit 1 is a real failure.
 * Lives beside the parser, not in setup-run.ts: that module is pinned to import only zod (the DNS helper's memory limit).
 */
export declare const SETUP_RESULT_WORDS: readonly ["worked", "nothing_found", "timed_out", "failed"];
export type SetupResultWord = (typeof SETUP_RESULT_WORDS)[number];
/** The fixed words of a "nothing found" row (the row's result and its tooltip). */
export declare const SETUP_NOTHING_FOUND_WORDS: {
    readonly row: "Nothing found";
    readonly tooltip: "The search ran and matched nothing. That is an answer, not a failure.";
};
/** What `setupResultOf` reads of an entry: the journal entry's own fields. */
export type SetupResultInput = Pick<SetupJournalEntry, "command" | "exitCode" | "timedOut" | "tail">;
/** How a command ended (see `SETUP_RESULT_WORDS`). Pure; never throws; the command's words decide only whether it is a pure search, never whether it worked. */
export declare function setupResultOf(entry: SetupResultInput): SetupResultWord;
/**
 * Whether the command is a pure search or listing: only then may an exit of 1 with nothing printed read "nothing found". A command this does not read whole, any `source`, `.`, `eval`, package manager, interpreter or
 * build tool, `||`, `;`, a command substitution, and a search that is not the last thing to run all give false. Pure; never throws.
 */
export declare function isPureSearchCommand(command: string): boolean;
