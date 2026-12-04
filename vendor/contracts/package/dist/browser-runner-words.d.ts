/** The one sentence. It is true when no web or API runtime of the project is READY (the install never qualified one) or the worker handed the step lists no browser checks. */
export declare const BROWSER_RUNNER_NOT_RUN = "Browser checks not run: this install has no browser runner.";
export declare const BROWSER_RUNNER_WORDS: {
    /** The task and its checks. */
    readonly notRun: "Browser checks not run: this install has no browser runner.";
    /** A planned check or scenario that needed a browser and was not run; the reason in a "what wasn't tested" row. */
    readonly notTestedReason: "browser checks not run, this install has no browser runner";
    /** The worker that was handed the step lists no browser checks (its executor image is not set, not pulled, or its host has no shared runtime directory). Said of that worker, never of the install. */
    readonly workerNotRun: "Browser checks not run: the worker for this task has no browser runner ready.";
    /** The Testing view's reason (a fixed sentence, lower case, after "blocked by environment"). */
    readonly testingReason: "browser checks did not run: there is no browser runner";
    /** TE-H1 before and after pictures, asked for by a project's recipe, on a machine that has no executor image. */
    readonly evidenceNotRun: "Browser evidence not run: this install has no browser runner.";
    /** The plan finding: a target could not run browser or API scenarios now (future tense: nothing ran yet). */
    readonly planWillNotRun: "Browser checks will not run: this install has no browser runner.";
};
/** The worker features that only a worker with a usable executor image lists (it withholds them otherwise: `createApplicationChecksFeatureMonitor`). */
export declare const BROWSER_RUNNER_CHECK_FEATURES: readonly ["task.workflowE2EApplicationChecks", "task.workflowE2EApplicationChecks.v2", "task.workflowE2EBaselineChecks"];
/**
 * The words for a step refused because the worker lacks features, when what it lacks is the browser runner and nothing else (a worker that lists the application plan feature knows the checks and withholds them).
 * Undefined for any other lack: the caller keeps its own words ("too old; upgrade it").
 */
export declare function browserRunnerMissingWords(missing: readonly string[], listed: readonly string[]): string | undefined;
/** The sentence a block reason carries about the browser runner (the install's or the worker's), or undefined when it carries none. */
export declare const browserRunnerSentenceOf: (reason: string | undefined) => string | undefined;
/** Whether a block reason says the browser checks were not run for want of a browser runner (either sentence). */
export declare const isBrowserRunnerBlock: (reason: string | undefined) => boolean;
