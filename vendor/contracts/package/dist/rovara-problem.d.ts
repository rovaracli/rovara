/** The kinds of fault, one row each in `ROVARA_PROBLEM_WORDS` (adding a kind without a row fails the build). */
export declare const ROVARA_PROBLEM_KINDS: readonly ["out_of_memory", "round_time_ran_out", "service_did_not_start", "machine_lost", "image_pull_failed", "code_host_unreachable", "model_provider_error", "budget_reached"];
export type RovaraProblemKind = (typeof ROVARA_PROBLEM_KINDS)[number];
/** What the cause sentence may be made from: each already inert and bounded (or "?" for a number that is not usable). Empty when the caller gave nothing. */
export interface RovaraProblemDetails {
    check?: string;
    used?: string;
    limit?: string;
    minutes?: string;
    service?: string;
    step?: string;
    code?: string;
    budgetWords?: string;
    unit?: string;
    id?: string;
}
export interface RovaraProblemRow {
    /** The cause, as a sentence without a full stop. */
    cause: (details: RovaraProblemDetails) => string;
    /** True when the automatic next step in `next` exists today. False: the line says `nextBefore` until the lane that adds the step flips this. */
    liveToday: boolean;
    /** How many automatic retries the step makes before it waits for a person (0: none). Used only when `liveToday`. */
    autoRetries: number;
    /** The next step as it can be worded today (no promise of anything not yet built). */
    nextBefore: string;
    /** The next step once it is live. */
    next: string;
    /** The person's action label while the row is not live, and once it is. */
    buttonBefore: string;
    button: string;
}
export declare const ROVARA_PROBLEM_WORDS: Record<RovaraProblemKind, RovaraProblemRow>;
/** A kind this build does not know (a later writer's): said as what it is, with its id when the id is a plain word. */
export type RovaraProblemUnknownRow = Omit<RovaraProblemRow, "next" | "button">;
export declare const ROVARA_PROBLEM_UNKNOWN: RovaraProblemUnknownRow;
/** What the line is made from. Everything but `kind` is optional and untrusted: a name is made inert, a number is checked, and a value that is not usable prints "?" or is left out. */
export interface RovaraProblemFacts {
    kind: unknown;
    /** How many times it was already retried. Anything but a whole number from 0 up says "what was tried is not recorded". */
    retries?: number | undefined;
    /** The check or round the fault hit ("the full suite"). */
    check?: string | undefined;
    /** Out of memory: used and limit, in GB. */
    usedGb?: number | undefined;
    limitGb?: number | undefined;
    /** Round time ran out: the limit, in minutes. */
    minutes?: number | undefined;
    service?: string | undefined;
    step?: string | undefined;
    /** The model provider's error code. */
    code?: string | undefined;
    /** Budget reached: which budget, and used and cap (dollars for `model`, machine minutes for `machine`). */
    budget?: unknown;
    used?: number | undefined;
    cap?: number | undefined;
    /**
     * True only when the retry the row's live step names is really going to run (Cloud sets it only from an autofix RETRY decision: enabled, no ASK limit). Anything else (absent, false, not a boolean) says the step is waiting for a person,
     * whatever `retries` and `nextAtMs` say.
     */
    retryPending?: boolean | undefined;
    /** When the automatic retry is due, in epoch milliseconds. Said only for a live step that has retries left. */
    nextAtMs?: number | undefined;
}
export interface RovaraProblemOutput {
    /** One line, already inert. */
    line: string;
    /** The person's action, as a label (the page or the Check puts the button; the text of a pull request has none). */
    button: string;
}
/** The line and the button label for a fault. `table` is `ROVARA_PROBLEM_WORDS`; a test passes another to flip a row. */
export declare function rovaraProblem(facts: RovaraProblemFacts, table?: Record<RovaraProblemKind, RovaraProblemRow>): RovaraProblemOutput;
