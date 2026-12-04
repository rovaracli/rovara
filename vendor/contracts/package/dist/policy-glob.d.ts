/** Customer globs are a bounded finite-state machine, never a regular expression or a backtracking search. */
export declare const POLICY_PATTERN_MAX = 256;
export declare const POLICY_PATH_MAX = 512;
export declare function validPolicyPath(value: unknown, max?: number): value is string;
export interface PolicyGlobResult {
    matched: boolean;
    steps: number;
    reason?: "invalid_pattern" | "invalid_path";
}
/**
 * A forward-only NFA: a star retains its state; epsilon edges only move forward.
 * A double star followed by a slash has an entry and tail, so it accepts zero directories but never half a directory.
 * At most 257 states and two visits/state/character: steps <= 1024*(pattern units + path units + 1).
 * Thus work is linear in input bytes under the fixed pattern cap, even for alternating stars.
 * `steps` counts compilation, consumed characters, and active closure/transition visits only.
 */
export declare function matchPolicyGlob(pattern: unknown, path: unknown): PolicyGlobResult;
