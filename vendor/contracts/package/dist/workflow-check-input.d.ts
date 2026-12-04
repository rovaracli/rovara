import { z } from "zod";
/**
 * A check as a model proposes it: a coding plan's `agentx-checks` entry, or a corrected check a PR feedback reviewer
 * proposes beside its fix. Both follow the same rules, so this module holds them once.
 */
export declare const WORKFLOW_PROPOSED_CHECK_DEFAULT_TIMEOUT_SECONDS = 600;
/** True when the text holds a character below U+0020 (line breaks and tabs included) or U+007F. */
export declare function hasControlCharacter(value: string): boolean;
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
 * `file-not-contains` passes only when the file is readable and the text is not in it (a missing file fails both).
 */
export declare const WORKFLOW_BUILTIN_CHECK_KINDS: readonly ["file-contains", "file-not-contains"];
export type WorkflowBuiltinCheckKind = (typeof WORKFLOW_BUILTIN_CHECK_KINDS)[number];
/** The longest literal text a built-in file check looks for. */
export declare const WORKFLOW_BUILTIN_CHECK_TEXT_MAX = 300;
/**
 * True when a built-in file check may not read the path: anything in a `.git` folder, a dotenv file, a key or a token
 * file. A check that says "this file holds, or lacks, this text" would leak one bit about it, and a file check has no
 * reason to read them.
 */
export declare function builtinCheckPathRefused(path: string): boolean;
/** A built-in check as the planner writes it in a plan's `checks` member: the kind, a file in its folder and the exact text. */
export declare const WorkflowBuiltinCheckInputSchema: z.ZodObject<{
    label: z.ZodString;
    kind: z.ZodEnum<{
        "file-contains": "file-contains";
        "file-not-contains": "file-not-contains";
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
/** What a stored command is when AgentX wrote it for a built-in check; undefined for any other command. */
export declare function builtinFileCheckOf(command: {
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
