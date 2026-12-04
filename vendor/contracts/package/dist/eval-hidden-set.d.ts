import type { EvalCheckResult } from "./eval-check.js";
/** The rounds an eval check can run in (the same words as the model-call ledger's round kinds). Only `check_sealed` has no route out. */
export declare const EVAL_ROUND_KINDS: readonly ["working", "check_unsealed", "check_sealed"];
export type EvalRoundKind = (typeof EVAL_ROUND_KINDS)[number];
export declare const HIDDEN_EVAL_NEEDS_SEALED_SENTENCE = "not run: the hidden eval set needs the sealed round";
/** Where the sealed check sandbox sees the hidden set, read-only. */
export declare const HIDDEN_EVAL_MOUNT_PATH = "/rovara/hidden-eval";
/** Where Rovara keeps a project's hidden set. `exists` tells that a set is kept (it opens nothing); `open` is called only for the sealed round, and answers a host path and the set's SHA-256, never its contents. */
export interface HiddenEvalSetSource {
    exists(): Promise<boolean>;
    open(): Promise<{
        readonly hostPath: string;
        readonly hash: string;
    }>;
}
export interface HiddenEvalMount {
    readonly hostPath: string;
    readonly containerPath: typeof HIDDEN_EVAL_MOUNT_PATH;
    readonly readOnly: true;
}
export type HiddenEvalSetAnswer = {
    readonly status: "none";
} | {
    readonly status: "needs_sealed_round";
    readonly sentence: typeof HIDDEN_EVAL_NEEDS_SEALED_SENTENCE;
} | {
    readonly status: "unavailable";
} | {
    readonly status: "mounted";
    readonly hash: string;
    readonly mount: HiddenEvalMount;
};
/**
 * What a round does about a project's hidden set. Only the exact word `check_sealed` opens it; everything else (a working sandbox, an unsealed check, a misspelt or missing kind) answers `needs_sealed_round` when a set is kept
 * and without opening it. In the sealed round a source that fails, or answers a path that is not a plain absolute path or a hash that is not a SHA-256, is `unavailable`: nothing is mounted on a guess.
 */
export declare function hiddenEvalSetFor(roundKind: EvalRoundKind, source: HiddenEvalSetSource): Promise<HiddenEvalSetAnswer>;
/** Public questions carry inert answers; private results expose one fixed pass/fail only. */
export type EvalAgentFeedback = {
    readonly pass: boolean;
} | {
    readonly questions: EvalCheckResult["questions"];
} | {
    readonly notRun: true;
};
export declare function agentFeedbackFor(result: EvalCheckResult): EvalAgentFeedback;
/**
 * Rovara's OWN hash of an eval set: SHA-256 over a fixed domain and the sorted (path, SHA-256 of content) pairs of the eval files. The hash is computed by Rovara from the files, never read from a value the runner wrote (a runner
 * could claim any hash). Throws RangeError on a path that is absolute, has `..` or `.` parts, or is listed twice, or on no files at all.
 */
export declare function evalSetHashOf(files: ReadonlyArray<{
    readonly path: string;
    readonly bytes: Uint8Array;
}>): string;
