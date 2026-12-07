/** The steps whose end is recorded as a block reason, by the name the engine always stored. */
export type StepEndStep = "planning" | "implementation" | "verification retry" | "independent review" | "PR feedback review";
/** How a step ended without finishing, by the word the engine always stored. */
export type StepEndStatus = "failed" | "cancelled" | "interrupted" | "timed out";
/**
 * `The build step failed.` / `The build step was cancelled.` / `The build step was stopped.` / `The build step timed out.`
 * A step that ended because a spending limit stopped it (`limitWords`: the stop's own words, `stopWords`) says that instead (`Stopped: this task reached its own spending limit...`), with the way on (raise the limit, then Continue),
 * never "failed". A step the person cancelled keeps its own words.
 */
export declare function stepEndedWords(step: StepEndStep, status: string, limitWords?: string): string;
/** The step and how it ended, when `text` is one of the phrases a step's end is stored as: the present sentence or the engine phrase stored before it (`<step> operation ended <status>`). */
export declare function readStepEnd(text: string | undefined): {
    step: StepEndStep;
    status: StepEndStatus;
} | undefined;
/** The block reasons a step's end is stored as now and before, for one step and status. */
export declare function stepEndStoredReasons(step: StepEndStep, status: StepEndStatus): readonly string[];
/** The sentence for an operation that ended without saying why: `The task failed.`, `The workspace setup was stopped.` */
export declare function operationEndedWords(kind: string, status: string): string;
/**
 * The model monitor's phrases as one plain sentence (`The build step stopped: the AI model call didn't go through. Try the step again.`; `step` names the step when it is known), or nothing when `text` is
 * not one of them. The call's class, signal, request id and attempt are left to the admin record, which keeps the original text.
 */
export declare function modelFailureWords(text: string, step?: StepEndStep): string | undefined;
/**
 * A failed run's error text for a person: the code written in front of it is dropped, the model monitor's phrases become a plain sentence (`modelFailureWords`), and any other text is kept as it is.
 * A text with no code and no model phrase comes back unchanged.
 */
export declare function customerErrorWords(text: string, step?: StepEndStep): string;
