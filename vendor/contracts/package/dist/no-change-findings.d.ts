import { z } from "zod";
/** At most this many commands are kept (the last ones the agent ran); `omitted` counts the earlier ones. */
export declare const NO_CHANGE_FINDINGS_COMMANDS_MAX = 10;
/** Each command is one line of at most this many characters. */
export declare const NO_CHANGE_FINDINGS_COMMAND_MAX = 160;
/** Each command's output is cut to this many characters (its beginning and its end are kept). */
export declare const NO_CHANGE_FINDINGS_OUTPUT_MAX = 400;
/** The agent's own conclusion is cut to this many characters. */
export declare const NO_CHANGE_FINDINGS_CONCLUSION_MAX = 1500;
/** The commands, their outputs and the conclusion together never exceed this many characters. */
export declare const NO_CHANGE_FINDINGS_TOTAL_MAX = 5000;
/** The block reason of a coding run that finished with the code as it was (the worker's WORKFLOW_NO_CODE_CHANGE_MESSAGE). */
export declare const NO_CODE_CHANGED_REASON = "No code changes were needed, so no tests were run and no pull request was opened. Close the task, or ask for a change.";
/** What that block reason said before its wording changed; a task stored blocked with it still reads as this stop. */
export declare const NO_CODE_CHANGED_LEGACY_REASONS: readonly string[];
/** Whether a stored block reason is the no-code-change stop, in its present or earlier words. */
export declare function isNoCodeChangedReason(reason: string | undefined): boolean;
/** What the session reads as its step while the task waits on this stop. */
export declare const NO_CODE_CHANGED_STEP = "No code changes were needed";
/** The first line when no findings came with the result (an older worker sent none): what is known is that no change was needed. */
export declare const NO_CHANGE_NEEDED_LINE = "No code changes were needed.";
/** The first line of the message and of the task page's section. */
export declare const NO_CHANGE_FOUND_HEADER = "No code changes were needed. Here's what I found:";
/** Said before the list of commands. */
export declare const NO_CHANGE_COMMANDS_HEADER = "Commands I ran:";
/** Said between the commands and the link to the full output, in Slack. */
export declare const NO_CHANGE_FULL_OUTPUT_LABEL = "Full output on the task page:";
/** The start of the line said when the agent wrote no conclusion; Slack goes on "see what it ran on the task page: <link>", a page "see what it ran below.". */
export declare const NO_CHANGE_NO_CONCLUSION_LEAD = "No code changes were needed. The agent didn't write a conclusion;";
/** The last line, in the Slack thread and on the task page of a task that has a thread: what was not done, and the two ways on. */
export declare const NO_CHANGE_CHOICES_LINE = "No tests were run and no pull request was opened. To change something, reply here and choose Retry coding; otherwise close the task.";
/** The same last line on the task page and in the app. */
export declare const NO_CHANGE_CHOICES_PAGE = "No tests were run and no pull request was opened. To change something, reply here and choose Retry coding; otherwise close the task.";
/** The last line for a task with no Slack thread: a change is asked for in a new request. */
export declare const NO_CHANGE_CHOICES_NO_THREAD = "No tests were run and no pull request was opened. To change something, start a new request describing it; otherwise close the task.";
/** Said in place of the output of a command that reads environment or secret material. */
export declare const NO_CHANGE_OUTPUT_HIDDEN = "(output not shown)";
/** Said before the link to the task page when a Slack message has no list of commands. */
export declare const NO_CHANGE_DETAILS_LABEL = "Details on the task page:";
/** Whether a task has a Slack thread, from the share the task view and the task page both carry (`threadUrl` in the view, `threadTs` on the record): the app and the page choose the last line by this. */
export declare function noChangeHasThread(share: {
    threadUrl?: string | undefined;
    threadTs?: string | undefined;
} | undefined): boolean;
/** The word that takes the place of a secret-looking value. */
export declare const NO_CHANGE_VALUE_HIDDEN = "[hidden]";
/** The most commands an `omitted` count can name: the schema's own maximum. */
export declare const NO_CHANGE_FINDINGS_OMITTED_MAX = 100000;
export declare const NoChangeFindingsSchema: z.ZodObject<{
    commands: z.ZodArray<z.ZodObject<{
        command: z.ZodString;
        output: z.ZodOptional<z.ZodString>;
        failed: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strip>>;
    omitted: z.ZodOptional<z.ZodNumber>;
    conclusion: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type NoChangeFindings = z.infer<typeof NoChangeFindingsSchema>;
/** How many characters the findings hold in all. */
export declare function noChangeFindingsSize(findings: {
    commands: ReadonlyArray<{
        command: string;
        output?: string | undefined;
    }>;
    conclusion?: string | undefined;
}): number;
/**
 * Whether a name looks like a secret's: one of its parts is TOKEN, SECRET, KEY, PASSWORD, PASS, SALT, HMAC, PRIVATE, CREDENTIAL, AUTH, SESSION or COOKIE (or its plural). The name is split into parts at `_`, `-`, `.`
 * and camelCase, and a part must be the whole word, so `API_KEY`, `apiKey` and `db.password` are, and `author`, `monkey` and `bypass` are not.
 */
export declare function isSecretName(name: string): boolean;
/**
 * The value of every `NAME=value` and `NAME: value` line whose name looks like a secret's (`isSecretName`) is hidden and the name stays. With `"any-name"` (for Slack) every `NAME=value`
 * is hidden whatever the name (this includes `export X=…` and an inline `X=… cmd`), and so is every `NAME: value` whose name reads as a variable. Text inside a value that is not hidden is read as well.
 */
export declare function maskSecretValues(text: string, mode?: "secret-names" | "any-name"): string;
/**
 * Whether a command reads environment or secret material, so that none of its output is kept: `env`, `printenv`, `set`, `export -p` and the like, and any command that names a secret file
 * (`.env*`, `*.pem`, `*.key`, `id_*`, `*credentials*`, `*secret*`, `.npmrc`, `.netrc`, `.pypirc`, `.git-credentials`, `kubeconfig`, `.aws/*`, `.docker/config.json`). It judges the command's words only, so it errs on the side of hiding.
 */
export declare function commandReadsSecrets(command: string): boolean;
export interface NoChangeFindingsInput {
    commands: ReadonlyArray<{
        command?: unknown;
        output?: unknown;
        failed?: unknown;
    }>;
    conclusion?: unknown;
}
/**
 * The findings block for a run's record: the last commands (at most ten, one line each), each with its output cut to its limit, and the agent's conclusion, all redacted, and the whole never over
 * NO_CHANGE_FINDINGS_TOTAL_MAX characters (the conclusion keeps its room first, then the later commands' outputs). The input is untrusted: anything that is not text is left out.
 */
export declare function buildNoChangeFindings(input: NoChangeFindingsInput): NoChangeFindings;
/**
 * What a result or a stored workflow holds as findings, made safe again: read leniently (a malformed block is no findings, never an error), then rebuilt through `buildNoChangeFindings`, so
 * whatever a worker sent (an older build, a newer one, a hostile one) is redacted and bounded on this side too. Undefined only when there is no block at all (an older worker sent none); a block with no commands and no conclusion is kept, and says the agent wrote no conclusion.
 */
export declare function noChangeFindingsFrom(raw: unknown): NoChangeFindings | undefined;
