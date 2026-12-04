import type { ProjectCommand } from "./project-node.js";
/** The orchestrator instructions of a project registered by `project add` or created by a cloud org. */
export declare const DEFAULT_ORCHESTRATOR_INSTRUCTIONS = "Delegate every repository read, edit, build, and test to the remote AgentX worker.";
/** Seconds a setup command may run (the proposal's and a typed command's alike). */
export declare const SETUP_TIMEOUT = 900;
/** Seconds a test (readiness) command may run. */
export declare const TEST_TIMEOUT = 1800;
export declare function agentxRepositoryName(githubName: string): string;
/**
 * The program a saved SHELL line is stored under: `bash -c <line>` (SETUP-L9-SHELL, DEC 254zzz562). A line that only names a program and its words ("npm ci") is stored as that program and its arguments, as it always was.
 * A line that needs a shell to mean what it says (`source .venv/bin/activate && pip install -r requirements.txt`, `cd sub && npm ci`, `FOO=1 make`, `pytest tests/*.py`) is stored as this one program with the line as its
 * single argument, so the stored shape, its schema, its digests and every older reader are unchanged. `shellLineOf` reads it back and `formatCommandLine` shows the bare line. The worker's one command runner (`runContainerCommand`)
 * runs EVERY saved command, shell or not, in a bash session (see worker/src/shell-session.ts).
 */
export declare const SHELL_PROGRAM = "bash";
/**
 * The arguments before the line: `-e -o pipefail -c`. A shell line is stored with the options it runs under (a CI step's `bash -e -o pipefail`), so a command stored BEFORE shell lines existed, a hand-stored `bash -c "<line>"`, stays
 * what it was byte for byte and is run as the program it is: only a line this parser wrote gets them.
 */
export declare const SHELL_ARGS_PREFIX: readonly string[];
/**
 * A character a person cannot see as what it is: a control or format character (a line break, an escape, a bidirectional override, a zero-width character), the line and paragraph separators (U+2028, U+2029), a space that is not the
 * ASCII one (U+00A0, U+1680, U+2000-U+200A, U+202F, U+205F, U+3000), and a Hangul filler (U+115F, U+1160, U+3164, U+FFA0), which look like a space and are part of a word to a shell.
 */
export declare const HIDDEN_COMMAND_CHARACTER: RegExp;
/** Whether a line needs a shell to mean what it says (an operator, a redirection, an expansion, a glob, a builtin such as `cd` or `source`, a `NAME=value` prefix). Pure; the same reading as `parseCommandLine`. */
export declare function needsShell(line: string): boolean;
/**
 * The `NAME=value` words a shell line puts in a command's environment inline: `FOO=1 make`, `export FOO=1 && make`, `env FOO=1 make`, `a; BAR=2 b`. Read statement by statement (split at `&&`, `||`, `;`, `|`, `&`, `(`; a split inside a quote only
 * reads more, never less), conservative on purpose: setup risk treats such an entry like a command's `env` (a secret, a cloud account or a credential can ride on it).
 */
export declare function inlineEnvEntries(line: string): string[];
/** The line a command runs as a SHELL line (stored as `bash -c <line>`), or undefined for a command that is one program and its arguments. */
export declare function shellLineOf(command: Pick<ProjectCommand, "executable" | "args">): string | undefined;
export declare function parseCommandLine(line: string, cwd: string, timeoutSeconds: number): ProjectCommand;
/**
 * A command as one line, quoting a word only where it needs it, so `parseCommandLine` reads it back to the same executable and
 * arguments (it joins adjacent quoted pieces into one word, as a POSIX shell does).
 */
export declare function formatCommandLine(command: ProjectCommand): string;
/**
 * Per-line options survive an edit of another line. A settings save, and the candidate check that proves it, hold commands as lines; a line carries no timeout or env, so a line that reads back as exactly one of the
 * STORED commands (same program and arguments) is that stored command, options and directory included. Matched in order, each stored command used once (so a reorder, a deletion or a repeated line keeps each
 * command's own options). Any other line stays as parsed: its defaults. Pure; the same function for the save and for the check, so what is proved is what is written.
 */
export declare function keepStoredOptions(commands: readonly ProjectCommand[], stored: readonly ProjectCommand[]): ProjectCommand[];
