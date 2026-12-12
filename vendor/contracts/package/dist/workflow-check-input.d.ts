import { z } from "zod";
/**
 * A check as a model proposes it: a coding plan's `agentx-checks` entry, or a corrected check a PR feedback reviewer
 * proposes beside its fix. Both follow the same rules, so this module holds them once.
 */
export declare const WORKFLOW_PROPOSED_CHECK_DEFAULT_TIMEOUT_SECONDS = 600;
/** True when the text holds a character below U+0020 (line breaks and tabs included) or U+007F. */
export declare function hasControlCharacter(value: string): boolean;
/**
 * Beta 1211: true when the text holds a character a person cannot see: a format character (zero-width space, joiner and non-joiner, direction marks and overrides, the tag block, a soft hyphen, a byte-order mark) or a line or
 * paragraph separator. In a check a planner writes, such a character makes the check look for text no file holds (or holds only by the same trick), while the plan shows the same words as a check that works: it is refused, so
 * the planner writes the check again in plain text.
 */
export declare function hasHiddenCharacter(value: string): boolean;
/**
 * Every character a person cannot see, the one list `hasHiddenCharacter` and the plan's check block both read: format and control characters, line and paragraph separators, variation selectors, the Hangul and Braille
 * blanks (U+3164, U+2800, U+115F, U+1160, U+FFA0) and the tag block (U+E0000 to U+E007F). Review 1211: the format characters alone let a blank that renders as nothing through.
 */
export declare const HIDDEN_CHARACTER_CLASS = "\\p{Cf}\\p{Cc}\\p{Zl}\\p{Zp}\\u{FE00}-\\u{FE0F}\\u{3164}\\u{2800}\\u{115F}\\u{1160}\\u{FFA0}\\u{E0000}-\\u{E007F}";
/** The text without any invisible character: for a NAME shown to a person (a CI step's name, a check's label), which is cleaned rather than refused; a plan being accepted refuses them (`proposedCheckProblem`). */
export declare function withoutHiddenCharacters(value: string): string;
/** A plain program name, or a `./` path inside the repository. */
export declare function proposedCheckExecutableAllowed(value: string): boolean;
export declare const WorkflowProposedCheckInputSchema: z.ZodObject<{
    label: z.ZodString;
    cwd: z.ZodString;
    executable: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    timeoutSeconds: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type WorkflowProposedCheckInput = z.infer<typeof WorkflowProposedCheckInputSchema>;
/** A planner's own prediction of how a proposed check does on the unchanged code: "fail" means the check tests new behaviour. */
export declare const WorkflowCheckExpectOnBaseSchema: z.ZodEnum<{
    pass: "pass";
    fail: "fail";
}>;
export type WorkflowCheckExpectOnBase = z.infer<typeof WorkflowCheckExpectOnBaseSchema>;
/**
 * Built-in check kinds with fixed meanings, so a plan never needs a hand-written `grep` to test that a file holds, or
 * lacks, a piece of text. The planner names the kind, the file and the literal text; AgentX writes the command (below),
 * so the exit code can only mean what the kind says: `file-contains` passes when the text is in the file;
 * `file-not-contains` passes only when the file is readable and the text is not in it; `file-ends-with` passes only when the file's LAST line is exactly the text (a missing file fails all three).
 * Rovara's own command, never a model-written script: a requirement about a file's text is proved by reading it (a document that "ends with this line", "holds" or "lacks" some text), and only these commands are shown to read nothing else.
 */
export declare const WORKFLOW_BUILTIN_CHECK_KINDS: readonly ["file-contains", "file-not-contains", "file-ends-with"];
export type WorkflowBuiltinCheckKind = (typeof WORKFLOW_BUILTIN_CHECK_KINDS)[number];
/** What a built-in file check says of its file, as words after "the file": `src/a.ts contains "x"`, `README.md ends with "x"`. */
export declare const WORKFLOW_BUILTIN_CHECK_VERBS: Record<WorkflowBuiltinCheckKind, string>;
/** The longest literal text a built-in file check looks for. */
export declare const WORKFLOW_BUILTIN_CHECK_TEXT_MAX = 300;
/**
 * True when a built-in file check may not read the path: anything in a `.git` folder, a dotenv file, a key or a token
 * file. A check that says "this file holds, or lacks, this text" would leak one bit about it, and a file check has no
 * reason to read them.
 */
export declare function builtinCheckPathRefused(path: string): boolean;
/** The file a built-in check may read: relative (no leading slash, no `..`, no empty segment), on one line, and not one `builtinCheckPathRefused` names. */
export declare const WorkflowBuiltinCheckPathSchema: z.ZodString;
/** The literal text a built-in check looks for: one to 300 characters on one line. */
export declare const WorkflowBuiltinCheckTextSchema: z.ZodString;
/** A built-in check as the planner writes it in a plan's `checks` member: the kind, a file in its folder and the exact text. */
export declare const WorkflowBuiltinCheckInputSchema: z.ZodObject<{
    label: z.ZodString;
    kind: z.ZodEnum<{
        "file-contains": "file-contains";
        "file-not-contains": "file-not-contains";
        "file-ends-with": "file-ends-with";
    }>;
    cwd: z.ZodString;
    path: z.ZodString;
    text: z.ZodString;
    timeoutSeconds: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type WorkflowBuiltinCheckInput = z.infer<typeof WorkflowBuiltinCheckInputSchema>;
/** The command a built-in check runs. */
export declare function builtinFileCheckCommand(input: Pick<WorkflowBuiltinCheckInput, "kind" | "cwd" | "path" | "text">): {
    cwd: string;
    executable: string;
    args: string[];
};
/**
 * What a stored command is when it has the SHAPE of a built-in check, whatever its text and file are: `sh -c <the exact script of a kind> sh <text> <file>`. A model can write that shape too, so this alone proves nothing:
 * `builtinFileCheckOf` also holds the arguments to the rules of the planner's own built-in check.
 */
export declare function builtinFileCheckShapeOf(command: {
    executable: string;
    args: readonly string[];
}): {
    kind: WorkflowBuiltinCheckKind;
    text: string;
    path: string;
} | undefined;
/**
 * What a stored command is when AgentX wrote it for a built-in check; undefined for any other command. The command must have the shape AND its file and text must pass the SAME rules as the structured built-in check
 * (`WorkflowBuiltinCheckPathSchema`, `WorkflowBuiltinCheckTextSchema`): a model-written `sh -c <the script> sh "" /etc/hosts` is a plain command, never a file check (an empty text would make `file-contains` always pass; an
 * absolute path, `..`, a secret file or a control character would read what a file check may not).
 */
export declare function builtinFileCheckOf(command: {
    executable: string;
    args: readonly string[];
}): {
    kind: WorkflowBuiltinCheckKind;
    text: string;
    path: string;
} | undefined;
/**
 * The same reading as `builtinFileCheckOf` for the one job of NAMING a check: a text or file holding an invisible character is still a built-in file check, so its plain name can drop the character
 * (`plainCheckLabel`). Only a plan being accepted refuses the character (`builtinFileCheckOf`, the structured schema, `proposedCheckProblem`); showing a name never refuses it.
 */
export declare function builtinFileCheckForDisplayOf(command: {
    executable: string;
    args: readonly string[];
}): {
    kind: WorkflowBuiltinCheckKind;
    text: string;
    path: string;
} | undefined;
/**
 * What is wrong with one proposed check, in plain words (never echoing its text), or undefined when it follows every
 * rule. With `repositoryPaths`, it must also run in one of those repositories or a folder inside one.
 */
export declare function proposedCheckProblem(value: unknown, repositoryPaths?: readonly string[]): string | undefined;
/**
 * A check's command as the owner reads it before approving it: the program, then each argument (in single quotes when it holds
 * anything but plain characters, as `shellCommandText` writes it, so the text is the line that runs). Past `max` characters only the arguments are cut, ending in "…": the program always shows.
 */
export declare function workflowCheckCommandText(command: {
    executable: string;
    args: readonly string[];
}, max?: number): string;
/** The longest command (program and arguments joined by spaces) a corrected check from PR feedback may have. */
export declare const WORKFLOW_FEEDBACK_CHECK_COMMAND_MAX = 300;
/** The longest folder a corrected check from PR feedback may run in. */
export declare const WORKFLOW_FEEDBACK_CHECK_FOLDER_MAX = 120;
/**
 * What is wrong with a corrected check a PR feedback reviewer proposes, or undefined. Besides the coding plan's rules,
 * it must be short and plain so the owner reads exactly what runs before approving it: the label, folder, program and
 * arguments only printable ASCII, the whole command at most 300 characters, and no argument with ` or $(.
 */
export declare function feedbackReplacementCheckProblem(value: unknown, repositoryPaths?: readonly string[]): string | undefined;
