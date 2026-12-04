import { type EvalRoundKind } from "./eval-hidden-set.js";
import { type EvalRoundFacts } from "./eval-pacing.js";
import { type EvalRunDiagnostic } from "./eval-run-diagnostic.js";
import type { EvalStandInResult } from "./eval-standin-set.js";
export declare const EVAL_NOT_RUN_REASONS: readonly [...import("./eval-pacing.js").EvalNotRunClass[], "baseline_measuring", "baseline_not_confirmed", "too_many_not_run", "too_few_questions", "hidden_set_needs_sealed_round", "hidden_set_unavailable", "no_base_score", "partial_run", "unreadable_score", "no_measures_file", "eval_set_changed", "eval_set_unknown", "base_round_unattested", "question_data_missing", "no_changed_prompt_call", "judge_changed", "round_limit", "invalid_question_data", "no_product_key", "no_eval_configured", "not_connected", "provider_not_connected", "spend_not_approved", "needs_fresh_sandbox", "checks_failed", "stopped", "questions_changed", "eval_run_failed", "outside_calls_made_up"];
export type EvalNotRunReason = (typeof EVAL_NOT_RUN_REASONS)[number];
/** Why an eval (or one measure of it) was not run, in fixed words. Provider reasons reuse F1-a's sentences; budget refusals name the eval budget. */
export declare const EVAL_NOT_RUN_SENTENCES: Readonly<Record<EvalNotRunReason, string>>;
export declare const EVAL_QUESTION_LIMIT = 1000;
export interface EvalAnswer {
    readonly pass: boolean;
    readonly answer: string;
}
export interface EvalQuestionComparison {
    readonly id: string;
    readonly category: "ordinary" | "safety" | "refusal";
    readonly old: readonly EvalAnswer[];
    readonly first: EvalAnswer;
    readonly freshOld?: readonly EvalAnswer[] | undefined;
    readonly freshNew?: readonly EvalAnswer[] | undefined;
    readonly moreNew?: readonly EvalAnswer[] | undefined;
    readonly edited?: boolean;
}
export interface EvalQuestionResult {
    readonly id: string;
    readonly change: "broke" | "newly_pass" | "newly_fail" | "flaky" | "unchanged";
    readonly oldAnswers: readonly string[];
    readonly newAnswers: readonly string[];
}
export type EvalLabel = "Worse on eval" | "No regression measured (eval)" | "Improved on eval" | "Not run";
export interface EvalCheckResult {
    readonly kind: "eval";
    readonly roundKind: EvalRoundKind;
    readonly outcome: "ran" | "not_run";
    readonly label: EvalLabel;
    readonly notRun?: {
        readonly reason: EvalNotRunReason;
        readonly sentence: string; /** L4-EVS: why the eval could not run, only with `eval_run_failed`. */
        readonly runFailure?: EvalRunDiagnostic;
    };
    readonly usedHiddenSet: boolean;
    readonly casesRun: number;
    readonly casesTotal: number;
    readonly measures: readonly never[];
    readonly verdicts: readonly never[];
    readonly questions: readonly EvalQuestionResult[];
    /** `stand_in_gap` (L4-E56): a question that failed in a run where Rovara had to make up an answer for an outside service: dropped from BOTH sides, never "Worse on eval". */
    readonly excluded: ReadonlyArray<{
        readonly id: string;
        readonly reason: "edited" | "suspect_limit" | "stand_in_gap";
    }>;
    readonly notices: readonly string[];
    /** L4-E56: what the outside-HTTP stand-in did this round (numbers only). Absent when there was none. */
    readonly standIns?: EvalStandInResult;
    readonly summary: string;
    readonly fixRequested: boolean;
    readonly disposition: {
        readonly draft: boolean;
        readonly check: "failure" | "success" | "neutral";
        readonly retry: boolean;
    };
}
export interface EvalCheckInput {
    readonly roundKind: EvalRoundKind;
    readonly questions?: readonly EvalQuestionComparison[];
    readonly changedPromptCalls?: number;
    readonly subsetSupported?: boolean;
    readonly hiddenSetUsed?: boolean;
    readonly judgePinned?: boolean;
    readonly sameJudgeFamily?: boolean;
}
/** Exact stratified permutation tail. Each question conditions on its total passes.
 * Matches evalsim2's convolution of hypergeometric distributions. */
export declare function exactEvalTail(old: readonly (readonly number[])[], newer: readonly (readonly number[])[]): number;
export declare function evalSuspects(questions: readonly EvalQuestionComparison[]): {
    down: string[];
    up: string[];
    omitted: string[];
};
export declare function evalNotRunResult(args: {
    readonly roundKind: EvalRoundKind;
    readonly reason: EvalNotRunReason;
    readonly facts?: EvalRoundFacts;
    readonly capMicros?: number;
    readonly hiddenSetUsed?: boolean;
    readonly runFailure?: EvalRunDiagnostic;
}): EvalCheckResult;
/** Pure projection for the evidence writer; later cache writes cannot change a round's evidence. */
export declare function evalNotTestedEntry(result: EvalCheckResult): {
    kind: "check";
    id: "eval";
    what: "Eval comparison";
    reason: string;
} | undefined;
/** First-look p in [.01,.2) justifies exactly two more new runs; mirror upward. */
export declare function evalNeedsSecondLook(questions: readonly EvalQuestionComparison[]): boolean;
export declare function evalCheckResult(input: EvalCheckInput): EvalCheckResult;
