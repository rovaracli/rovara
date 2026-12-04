/** What a person is told about a command that fetches code and runs it (the plan's exact words). */
export declare const REMOTE_CODE_REASON = "Runs a script downloaded from the internet.";
/** The project settings take at most this many commands of each kind, each at most this long (`ProjectSettingsBodySchema`). */
export declare const SETUP_DRAFT_COMMANDS_MAX = 16;
export declare const SETUP_DRAFT_COMMAND_MAX_CHARS = 500;
/** `REMOTE_CODE_REASON` when the command fetches code from the internet and runs it (by the rule above), else undefined. */
export declare function remoteCodeReason(command: string): string | undefined;
/** What the agent and the person are told about a `run` with more than one script name. Fixed words, never the command's own text. */
export declare const MALFORMED_RUN_REASON = "A package manager's run takes one script name; to run several commands, write each in its own entry, or join them with &&, and put arguments for a script after --.";
/** `MALFORMED_RUN_REASON` when a part of the command is `npm|yarn|pnpm run <script> <another word>` with no `--` between, else undefined. A command that is not such a run is never refused here. */
export declare function malformedRunReason(command: string): string | undefined;
export declare const isObject: (value: unknown) => value is Record<string, unknown>;
export declare const strings: (value: unknown) => string[];
/** Redacted, on one line (every run of whitespace, control and format characters is one space), and cut to `max` characters. */
export declare function oneLineText(value: unknown, max: number): string;
export declare const utf8Bytes: (text: string) => number;
/** What a command is, as it is shown, and whether it was left out (and why). */
export type CommandReading = {
    kind: "kept";
    text: string;
} | {
    kind: "left_out";
    reason: "hidden" | "too_long" | "empty";
};
export declare function readCommand(raw: string): CommandReading;
export interface CommandResult {
    commands: string[];
    leftOut: {
        hidden: number;
        tooLong: number;
        extra: number;
    };
}
export declare function readCommands(value: unknown): CommandResult;
export declare function looksLikeToken(name: string): boolean;
/** A secret's name from what the model wrote: the part before any `=` (a value that came with it is dropped), if that is a name; `"token"` for a name that looks like a token. */
export declare function secretNameOf(raw: unknown): {
    name: string;
} | "token" | undefined;
