import type { SessionActivityItem } from "@agentx/contracts/web";
import { withoutPlanFence } from "./rail-words.js";

// The plan check (Rovara's "plan_critic" step) reads the plan in a sandbox and writes its reasoning for engineers: file lookups, paths inside the machine ("Path not found: /mnt/workspace/..."), raw notes.
// The feed shows one plain line for each such item and keeps the text behind "Technical detail".

/** The label of the folded text. */
export const TECHNICAL_DETAIL = "Full text";
/** The label over a note Rovara wrote about what it could and could not read of the project (G1204-126: a plain label, not "Technical note"). */
export const TECHNICAL_NOTE = "What Rovara could read of the project";
/** A path inside the agent's machine, or a file lookup that failed there: words for engineers, never for the person. */
export const INTERNAL_PATH = /\/mnt\/workspace\b|\bPath not found:|\bFile not found:/u;
const PLAN_CHECK_STEP = "plan_critic";
/** One calm line for a look-up that found nothing (the agent often checks a path that is not in the project): not an error. */
export const FILE_WORDS = "The agent checked for a file that isn't in the project.";

/** The operations of the plan check: the ones whose step line is `plan_critic`. */
export function criticOperations(items: readonly SessionActivityItem[]): ReadonlySet<string> {
 return new Set(items.flatMap(item => (item.kind === "step" && item.label.trim().toLowerCase() === PLAN_CHECK_STEP ? [item.operationId] : [])));
}


const LOOKUP_TOOLS: ReadonlySet<string> = new Set(["read", "ls", "find", "grep"]);
const SHELL_TOOLS: ReadonlySet<string> = new Set(["bash", "shell", "sh", "exec", "run_command", "terminal"]);
/** A program that is not installed says "command not found": a real problem, not a missing file. */
const PROGRAM_MISSING = /command not found/iu;
const MISSING = /\b(?:not found|no such file|ENOENT|does not exist|cannot find)\b/iu;
/** The commands that only look: they read, list, search or test, and change nothing. */
const LOOKING_PROGRAMS: ReadonlySet<string> = new Set(["cat", "ls", "head", "tail", "grep", "rg", "find", "stat", "test", "wc", "file", "readlink", "["]);
/** Anything that could chain, pipe, redirect, substitute, background or span lines: a command with one is never judged by its first word. */
const SHELL_SYNTAX = /[;&|<>`$(){}\\\n\r!#]/u;
/** Options that make a "looking" program act: `find` deleting or running something, `rg` running a preprocessor. */
const ACTING_OPTION = /(?:^|\s)(?:-(?:exec|execdir|ok|okdir|delete|fprint0?|fprintf|fls)|--pre(?:-glob)?(?:=|\s|$))/u;
/**
 * The shell command a tool call ran: the `command` (or `cmd`, `script`) of its JSON arguments. Arguments cut short by the clip are not valid JSON, so the field is read from the text only when its string is closed;
 * a command whose end is missing is never judged (undefined).
 */
function shellCommandOf(args: string): string | undefined {
  try {
    const value = JSON.parse(args) as unknown;
    if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
    const fields = value as Record<string, unknown>;
    const found = ["command", "cmd", "script"].map((key) => fields[key]).find((field) => typeof field === "string");
    return typeof found === "string" ? found : undefined;
  } catch { return undefined; }
}
/**
 * The agent's shell used only to look: ONE read-only command (cat, ls, head, grep, find, stat, test ...) that found nothing is the agent exploring the project, not a failure of the task (G1204-98). Code sends the result as it
 * came, so Cloud decides how it reads. Conservative by design: the command is read from the parsed arguments (a quote inside it cannot end the check early), it must start with a looking program, it must hold no
 * chain, pipe, redirect, substitution, comment or line break at all (quoted or not), and `find -exec` / `-delete` / `rg --pre` act, so they do not count. Anything else, a build, a test run or git, stays a failure.
 */
const lookingCommand = (tool: string, args: string): boolean => {
  if (!SHELL_TOOLS.has(tool.trim().toLowerCase())) return false;
  const command = shellCommandOf(args)?.trim();
  if (command === undefined || command === "" || SHELL_SYNTAX.test(command) || ACTING_OPTION.test(command)) return false;
  return LOOKING_PROGRAMS.has(command.split(/\s+/u)[0]!);
};
/** The words for a look-up that matched nothing. */
export const NOTHING_FOUND_WORDS = "Nothing found";
/**
 * The whole result of a shell call that exited 1 with nothing printed, exactly as Code's shell tool (Pi's bash tool, `appendStatus(outputText, "Command exited with code N")`) writes it: the output, or "(no output)" when
 * there is none, a blank line, then "Command exited with code 1". Code's structured `exit_code` is stripped from the timeline event (Ruling E), so this text is the only exit code Cloud sees. Nothing else matches: not another
 * wording, not another number, not any text before the status line.
 */
const NO_MATCH_RESULT = /^(?:\(no output\)\n\n)?Command exited with code 1$/u;
/**
 * A search that matched nothing (G1204-115): `grep`, `rg`, `find` and the like exit 1 with no output when they find nothing, which is an answer and not a failure. Only when the command is the strict
 * one-plain-read-only-command check above and the result is exactly Code's "no output, exit 1" text (any error text, even a warning, or any other code stays a failure).
 */
export const isNothingFound = (tool: string, result: string, args = ""): boolean => NO_MATCH_RESULT.test(result.trim()) && lookingCommand(tool, args);
/** A failed look-up that only found nothing there (a file or folder that is not in the project, a path inside the agent's machine): an exploration miss, not a task error. */
export const isNotFoundMiss = (tool: string, result: string, args = ""): boolean =>
  isNothingFound(tool, result, args) || INTERNAL_PATH.test(result) || (LOOKUP_TOOLS.has(tool.trim().toLowerCase()) && MISSING.test(result)) || (MISSING.test(result) && !PROGRAM_MISSING.test(result) && lookingCommand(tool, args));
const UNKNOWN_TOOL = /^\s*(?:Error:\s*)?Tool\s+\S+\s+not found\b/iu;
const BAD_ARGUMENTS = /\bvalidation failed\b|\bvalidation error\b|\binvalid (?:arguments|parameters|input)\b/iu;
/**
 * How a failed tool call was misused, when its result says so: a tool the agent named that does not exist here ("Tool submit_understanding not found"), or arguments the tool did not accept ("Validation failed
 * for tool find"). The agent's own slip, which it recovers from, not a failure of the task's work. Undefined for any other failure.
 */
export function toolMisuse(result: string): "unknown_tool" | "bad_arguments" | undefined {
 return UNKNOWN_TOOL.test(result) ? "unknown_tool" : BAD_ARGUMENTS.test(result) ? "bad_arguments" : undefined;
}
/** The one grey line for a misused tool. */
export const TOOL_MISUSE_WORDS = { unknown_tool: "The agent tried a tool that isn't available here.", bad_arguments: "The agent sent a tool call that wasn't accepted, so it adjusted." } as const;
/** The step's own words for how it ended mean it failed (so a misused tool in it stays red). */
const STEP_FAILED = /^(?:failed|error|errored|cancelled|canceled|timed[_ ]?out)$/iu;
/** The operations whose step itself failed: a tool misuse inside one of them is not shown as harmless. */
export function failedSteps(items: readonly SessionActivityItem[]): ReadonlySet<string> {
 return new Set(items.flatMap(item => (item.kind === "step" && item.status !== undefined && STEP_FAILED.test(item.status.trim()) ? [item.operationId] : [])));
}

/**
 * The failed tool calls that the agent later repeated successfully (the same tool, later in the same step, ended done): a first try that missed and a retry that worked, which is how
 * agents normally work and not a problem with the task. Keyed like an activity item: operation, sequence, kind.
 */
export function retriedFailures(items: readonly SessionActivityItem[]): ReadonlySet<string> {
 const retried = new Set<string>(), worked = new Set<string>();
 for (let index = items.length - 1; index >= 0; index -= 1) {
  const item = items[index]!;
  if (item.kind !== "tool") continue;
  const key = item.operationId + "\u0000" + item.name.trim().toLowerCase();
  if (item.status === "done") worked.add(key);
  else if (item.status === "failed" && worked.has(key)) retried.add(item.operationId + ":" + String(item.sequence) + ":" + item.kind);
 }
 return retried;
}

/** What a tool's failed result says in one line when its text is internal (a path in the machine), else undefined: the raw text stays behind Details. */
export const internalFailureWords = (result: string): string | undefined => (INTERNAL_PATH.test(result) ? FILE_WORDS : undefined);

/**
 * The one plain line and the folded text for an item that is the plan check's own reasoning (an assistant message, a note or an error from its operation) or any note or message that carries an internal path;
 * undefined for every other item, which is drawn as it was.
 */
export function foldedText(item: SessionActivityItem, critic: boolean): { summary: string; detail: string } | undefined {
 if (item.kind === "message" && item.role === "assistant") {
  const detail = withoutPlanFence([item.thinking, item.text].filter((part): part is string => part !== undefined && part !== "").join("\n\n"));
  if (critic) return { summary: "The plan check reviewed the plan.", detail };
  return INTERNAL_PATH.test(detail) ? { summary: FILE_WORDS, detail } : undefined;
 }
 if (item.kind === "note" || item.kind === "error") {
  if (critic) return { summary: item.kind === "error" ? "The plan check ran into a problem." : "A note from the plan check.", detail: item.text };
  return INTERNAL_PATH.test(item.text) ? { summary: FILE_WORDS, detail: item.text } : undefined;
 }
 return undefined;
}
