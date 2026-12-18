import { z } from "zod";
import { type ForwardReader } from "./forward-reader.js";
export declare const ActorIdSchema: z.ZodString;
export declare const WORKFLOW_PLAN_MAX_BYTES = 32768;
/** S2: every reason a step was not started because its owner may no longer have work started for them begins with these words (the broker's messages, and the one place the schema recognises them). */
export declare const WORKFLOW_NOT_RUN_PREFIX = "Rovara didn't start";
export declare const isStepNotRunReason: (reason: string | undefined) => boolean;
/**
 * The block reason STORED when Rovara gave up opening the draft pull request on its own (Retry opening the pull request starts it again). It keeps the old product name on purpose: CLI and MCP builds
 * from before the rename read the task view with the strict workflow schema, whose pull-request rule matches this exact sentence, so a task stored with the new wording would be unreadable to them.
 * Nobody is shown this text as it is: every display reads `WORKFLOW_AUTO_PUBLISH_FAILED_WORDS` (or `rovaraWords` of the stored reason), and readers match it with `isAutoPublishFailedReason`.
 * Store the Rovara wording (and drop this note) once CLI/MCP builds older than the release that carries this comment are no longer supported.
 */
export declare const WORKFLOW_AUTO_PUBLISH_FAILED_MESSAGE = "AgentX couldn't open the pull request automatically. Use Retry opening the pull request to try again.";
/** The auto-publish block as people read it. */
export declare const WORKFLOW_AUTO_PUBLISH_FAILED_WORDS = "Rovara couldn't open the pull request automatically. Use Retry opening the pull request to try again.";
/** Whether a stored block reason is the auto-publish block, in either wording. */
export declare const isAutoPublishFailedReason: (reason: string | undefined) => boolean;
/**
 * Decision 70(c): the reason an automatic re-run of the checks after a merge of the base records. A decision with exactly this reason is a "base-merged" retry: it counts for its candidate (one per
 * candidate) but not in the task's lifetime limit of automatic actions; it has its own allowance per task per day (`BASE_MERGED_RETRIES_PER_DAY`).
 */
export declare const BASE_MERGED_RETRY_REASON = "Rovara re-ran the checks by itself after the base branch was merged into the pull request.";
/** How many automatic re-runs after a merge of the base one task gets in 24 hours. */
export declare const BASE_MERGED_RETRIES_PER_DAY = 3;
/** The milestone lines: Rovara is re-checking by itself (information), or the task waits for the owner to re-check (needs you). */
export declare const BASE_MERGED_RECHECKING_MILESTONE = "The base branch was merged into the pull request. Rovara is re-checking the merged code.";
export declare const BASE_MERGED_NEEDS_YOU_MILESTONE = "The base branch was merged into the pull request. The merged code needs its checks again: open the task and choose Retry checks.";
/** The reason stored when a check ran and failed, or its result is unknown. Plain words: a person reads it as it is. Stored before as `CHECKS_NOT_PASSED_PRIOR_REASON`, and before that as `CHECKS_NOT_PASSED_LEGACY_REASON`. */
export declare const CHECKS_NOT_PASSED_REASON = "Some checks failed or couldn't be run.";
/** The wording of `CHECKS_NOT_PASSED_REASON` before it lost the word "candidate"; a task blocked then still holds it. `rovaraWords` reads it as the present wording. */
export declare const CHECKS_NOT_PASSED_PRIOR_REASON = "The candidate checks failed or have unknown results.";
/** The wording before it became a sentence; a task blocked then still holds it. `rovaraWords` reads it as the present wording. */
export declare const CHECKS_NOT_PASSED_LEGACY_REASON = "candidate checks failed or have unknown results";
/** The wording of `WORKFLOW_BLOCK_REASONS.checksBroken` before it became a sentence. */
export declare const CHECKS_BROKEN_LEGACY_REASON = "the checks couldn't run";
export declare const WORKFLOW_BLOCK_REASONS: {
    /** The reviews could not be started (the dispatch of the review step failed on its last attempt: the sweep tries no more). Fixed plain words: the raw cause (a store or machine error) is for the log only and never reaches a person. The standing reads this reason to say so. */
    readonly reviewsCouldNotStart: "Rovara could not start the reviews. Press Retry.";
    readonly checksUnconfirmed: "Rovara couldn't confirm the selected checks ran on the final code. Choose checks and retry.";
    readonly checkRetryStale: "This check run no longer matches the task's current step. Use the latest update in the thread.";
    readonly checkReportUnreadable: "Rovara couldn't read the check results for the final code. Choose checks and retry.";
    /** The task has checks to run (project, proposed or chosen), but the worker reported none ran. */
    readonly noChecksConfigured: "Rovara ran none of this task's checks on the final code. Choose checks and retry, or close the task.";
    /** Every failed check could not run: the check itself is broken, so coding again would not help. */
    readonly checksBroken: "The checks couldn't run.";
    readonly checkRunnerFailed: "Rovara couldn't run the selected checks. Retry once the check runner is working.";
    /** Review only: AgentX's rerun of the agent's own tests found one that passed before and fails now. */
    readonly regressionFound: "A test that passed before this change fails now. Send it back to coding, or close the task.";
    /** The finished change touches existing tests the approved plan did not name (deleted, skipped or changed): Rovara sends it back to coding once with the exact tests (plan-checked test changes). */
    readonly unplannedTestChanges: "The change touches existing tests the plan did not mention. Rovara sends it back to coding once to restore them or say why the request needs the change.";
    /** N4: the finished change adds a way to skip sign-in outside the tests: Rovara sends it back to coding once to remove it, and never opens it as a pull request. */
    readonly loginBypassAdded: "This change adds a way to skip sign-in outside tests. Rovara will not open it. Rovara sends it back to coding once to remove it.";
    /** N4: the one send back did not remove it: nothing is opened, and a person decides. */
    readonly loginBypassStopped: "This change adds a way to skip sign-in outside tests. Rovara will not open it. It was sent back once and still has it. Send it back to coding to remove it, or close the task.";
    /** N4: the change could not be read to check it for a way past sign-in: held for a person (fail closed), never a pass. */
    readonly loginBypassUnchecked: "Rovara couldn't check this change for a way to skip sign-in, so it is held for a person. Send it back to coding for a fresh look, or close the task.";
    readonly repositoriesIncomplete: "Rovara couldn't find every repository in the final code. Retry coding, or close the task.";
    /** The coding run finished, but the code is still what the task started from (WORKFLOW_NO_CODE_CHANGE_MESSAGE). */
    readonly noCodeChanged: "No code changes were needed, so no tests were run and no pull request was opened. Close the task, or ask for a change.";
    /** A review stopped before it started: the base commit's rule files could not be checked against the commit's own ids (WORKFLOW_RULE_FILES_UNVERIFIED_MESSAGE). */
    readonly ruleFilesUnverified: "Rovara couldn't verify the base rule files, so the review did not run. Retry the review, or close the task.";
    /** The same stop for Understand and the plan check (Cloud only), which are not reviews. */
    readonly stepRuleFilesUnverified: "Rovara couldn't verify the base rule files, so this step did not run. Retry it, or close the task.";
    /**
     * Understand or Plan stopped because the owner's live message asked for a change outside what was approved (WORKFLOW_LIVE_STEER_REAPPROVAL_MESSAGE). Retry plans again with the message, and the
     * new plan is what the owner approves before anything is built.
     */
    readonly liveSteerReapproval: "A live message from the owner asks for a change outside what was approved, so this step stopped. Choose Retry: Rovara plans again with that message, and you approve the new plan before anything is built.";
    /**
     * The same stop at Coding for a task whose plan cannot take the change in (a custom sequence, an open pull request or a fix round: `workflowReviseOffered` is false). Retry coding and Send back both keep the
     * approved plan, so the words say what the ways do: the run's changes stay in the workspace unchecked (a stopped coding run keeps its working tree: pinned by tests/integration/worker-cancelled-implement-keeps-work.test.ts), Retry continues the approved plan from the current code without the change, and a new task is how to include it.
     */
    readonly liveSteerReapprovalCoding: "A live message from the owner asks for a change outside the approved plan, so coding stopped. What the run changed so far is still in the workspace but was not checked. Retry coding continues the approved plan from the current code without that change. To include the change, close this task and start a new task that asks for it.";
    /**
     * The same stop at Coding for a task whose plan can take the change in (`workflowReviseOffered`): the card and the page offer Revise the plan, which plans again with the owner's message and asks the
     * owner to approve the revised plan before coding continues; Retry coding still builds the approved plan without it.
     */
    readonly liveSteerReapprovalRevise: "A live message from the owner asks for a change outside the approved plan, so coding stopped. What the run changed so far is still in the workspace but was not checked. Choose Revise the plan (in the task's Slack thread or on the task page): Rovara plans again with that change, and you approve the revised plan before coding continues. Or choose Retry coding to continue the approved plan from the current code without that change.";
    /**
     * A coding run changed no file because Rovara's own sandbox could not start when the agent's edits ran (WORKFLOW_CODING_SANDBOX_NOT_STARTED_ERROR): the infrastructure's, never the code's. Rovara retries coding
     * once by itself (build-step/autofix.ts `retryCodingAfterSandbox`); after that the person decides. The same couldn't-run words a check gets when the sandbox could not start (RUNTIME_UNAVAILABLE_CHECK_REASON).
     */
    readonly codingSandboxNotStarted: "Rovara's sandbox could not start, so coding could not change any file. This is not a problem with the code. Retry coding, or close the task.";
    /** A step that only reads the code could not first stop the programs earlier work left running (WORKFLOW_LEFTOVER_PROCESSES_MESSAGE). */
    readonly leftoverProcesses: "Rovara couldn't stop the programs left running from earlier work, so this step did not run.";
    /** The checks' fresh dev container ran its setup commands and they changed the project's files (WORKFLOW_SETUP_CHANGED_FILES_MESSAGE); the files are left as they are. */
    readonly setupChangedFiles: "The dev container's setup changed the project's files, so the checks did not run. Look at what its setup commands change, then retry, or close the task.";
    /** An approved PR feedback fix left every repository's code as its open pull request holds it: nothing was pushed. */
    readonly fixChangedNothing: "The approved fix didn't change any code, so nothing was pushed.";
    readonly codeChangedAfterChecks: "The code changed after its checks ran. Run the checks again on the latest code.";
    /** The base branch was merged into the pull request's branch: the merged code is a new candidate, so its checks and reviews run again before the task waits for the merge (a merge is not trusted on its parents alone). */
    readonly baseMergedRecheck: "The base branch was merged into this pull request, so the merged code needs its checks and reviews again before it is called ready.";
    /** The company's limit on how far Rovara may act on its own was lowered while the merged code's checks re-ran: the reviews (paid) did not start. */
    readonly recheckAutonomyLowered: "Rovara is no longer set to act on its own here, so it stopped before the reviews of the merged code. Choose Retry reviews to run them.";
    /** A rerun of the checks of code a pull request already holds ran on other code than the code the pull request shows. */
    readonly checkedOtherCode: "The checks ran on other code than the code on the pull request. Send the task back to coding, or close it.";
    readonly startUnrecorded: "Rovara could not record where this change started. Close the task and start a new one.";
    readonly startUnconfirmed: "Rovara could not confirm the task's starting commit on GitHub.";
    readonly startChanged: "The code's starting point changed. Send the task back to coding or close it.";
    readonly noCheckResults: "No required or selected optional checks ran. Configure or select at least one check, then retry.";
    readonly planNotSaved: "The planning run finished without saving a document. Retry planning.";
    /** The saved plan is a structured document that could not be read back. */
    readonly planUnreadable: "The plan couldn't be read.";
    /** Plan 6 Task 8: the plan check's answer had no block Rovara could read. */
    readonly planCheckUnreadable: "Rovara couldn't read the plan check's answer.";
    /** Plan 6 Task 8: the plan check or the revision after it could not be started, however often it was tried. */
    readonly planCheckNotStarted: "Rovara couldn't start the plan check.";
    readonly planRevisionNotStarted: "Rovara couldn't start revising the plan after its check.";
    readonly pullRequestChanged: "The pull request on GitHub no longer holds the checked code, so I won't finish this task from it. Close the task.";
    /** A required pull request was closed on GitHub without merging; reopened, it is followed again. */
    readonly pullRequestClosed: "The pull request was closed on GitHub without merging. Reopen it there, or close this task.";
    /** The pull request's feedback review failed; AgentX still watches the pull request for its merge. */
    readonly feedbackReviewFailed: "I couldn't review the feedback on the pull request, so I have nothing to propose from it.";
    /** The approved fix could not be pushed to the pull request; AgentX still watches the pull request for its merge. */
    readonly pullRequestUpdateFailed: "I couldn't push the fix to the pull request.";
    /** Shown only in a task view, never stored: the document waiting for approval failed its digest check. */
    readonly documentUnverified: "The saved document couldn't be checked, so I stopped. Close this task and start again.";
    /** Plan 3, Task 32: a step ran out of its run's budget and a spend request is open; approving it retries the step. */
    readonly budgetPaused: "Paused: this task needs more AI budget. I've asked for it.";
    /** Rovara Code version 2: Understand's answer could not be read, even after one more try. */
    readonly understandUnreadable: "I couldn't read my own understanding of this task. Retry it.";
    /** Rovara Code version 2: the request needs no code change, and closing a task as answered is not available yet. */
    readonly understandAnswerPending: "I can answer this without changing any code, but I can't close a task as answered yet. Close this task, or ask for a change.";
    /** Rovara Code version 2: Understand never came back in time, so the task was ended. */
    readonly understandTimedOut: "I couldn't finish understanding this task in time, so I stopped it. Start it again.";
    /** Rovara Code version 2: the dispatch could not start Understand, or the plan step after it, within its attempts. */
    readonly understandNotStarted: "I couldn't start reading your request. Retry it.";
    readonly planNotStarted: "I couldn't start the plan. Retry planning.";
    /** Rovara Code version 2: Understand chose the Full path, but a Full start would not be admitted on the budgets that are left. */
    readonly understandFullNotAdmitted: "I chose the Full path for this task, but there isn't enough AI budget left to start a Full plan. Raise the budget, then retry.";
};
/** Whether a block reason says the plan could not be read, in its present wording or the one stored before. */
export declare const isPlanUnreadableBlockReason: (reason: string | undefined) => boolean;
/**
 * Words stored before the product was renamed, as they read now ("AgentX couldn't capture ..." is "Rovara couldn't capture ..."). A reader that matches a stored block reason, or a stored error text, against one
 * of the fixed sentences compares this, so a task that was already blocked when the rename was deployed keeps its actions and still passes validation; no data migration. A text that is not one of those sentences
 * stays different either way, and nothing is shown through this.
 */
export declare function rovaraWords(text: string): string;
export declare function rovaraWords(text: string | undefined): string | undefined;
/**
 * A block reason as a sentence for a person: its first letter a capital and one full stop (or `!` or `?`) at the end. The one formatter every place that shows a reason uses, so a reason stored in
 * lower case before the wording changed (`the checks couldn't run`, `Rovara stopped while planning: <error>`) reads as a sentence too, with no data migration. A reason that is already a sentence comes
 * back unchanged, and a full stop is never doubled. Quotes or brackets closing a sentence (`... "x".`, `... (x).`) count as its end.
 */
export declare function blockReasonSentence(reason: string): string;
/** At most this many regressed tests are kept on a blocked workflow, each cut to WORKFLOW_REGRESSED_CHECK_MAX characters. */
export declare const WORKFLOW_REGRESSED_CHECKS_MAX = 8;
export declare const WORKFLOW_REGRESSED_CHECK_MAX = 120;
export declare const CandidateRepositorySchema: z.ZodObject<{
    repositoryId: z.ZodString;
    commitSha: z.ZodString;
    treeSha: z.ZodString;
    baseCommitSha: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * Whether the candidate holds code for this repository that differs from where the task started. A repository whose candidate commit IS its base commit was left as it was: it has nothing to
 * publish and gets no pull request. A repository with no recorded base cannot be shown unchanged, so it counts as changed.
 */
export declare function candidateRepositoryChanged(repository: {
    commitSha: string;
    baseCommitSha?: string | undefined;
}): boolean;
/**
 * The candidate repositories that get a pull request: the changed ones. When none changed, all of them (nothing is dropped from a candidate that changed nothing, so that case behaves as it
 * always did; the worker refuses such a run before it reaches publication).
 */
export declare function repositoriesNeedingPullRequest<T extends {
    commitSha: string;
    baseCommitSha?: string | undefined;
}>(repositories: readonly T[]): T[];
export declare const CandidateManifestSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    repositories: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        commitSha: z.ZodString;
        treeSha: z.ZodString;
        baseCommitSha: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    digest: z.ZodString;
}, z.core.$strict>;
/** The most test commands one rerun records, and the longest one (the worker's check label is cut the same way). */
export declare const AGENT_RERUN_MAX = 16;
export declare const AGENT_RERUN_COMMAND_MAX = 300;
/**
 * Whether a check result leaves the task free to go on to review and the pull request (owner, 2026-12-06: a check the environment could not run, or one that already failed on the unchanged code, is not a failure of Rovara's
 * work). A pass, a command that could not run (not installed, not runnable), or a failure the unchanged code had too. Every other result (a failure of the change, a check that did not run for want of time, an unknown) still
 * stops the task. The proof still lists each such check as it was: this only decides that it does not block.
 */
export declare function workflowCheckResultCleared(result: {
    status: string;
    broken?: boolean | undefined;
    programNotFound?: boolean | undefined;
    neverStarted?: boolean | undefined;
    alreadyFailing?: boolean | undefined;
}): boolean;
/** The most characters of a failed check's output kept with its result. */
export declare const WORKFLOW_CHECK_OUTPUT_TAIL_MAX = 800;
export declare const VerificationResultsSchema: z.ZodObject<{
    candidateDigest: z.ZodString;
    producer: z.ZodString;
    environmentId: z.ZodString;
    recordedAt: z.ZodString;
    results: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASS: "PASS";
        }>;
        programNotFound: z.ZodOptional<z.ZodLiteral<true>>;
        broken: z.ZodOptional<z.ZodLiteral<true>>;
        neverStarted: z.ZodOptional<z.ZodLiteral<true>>;
        alreadyFailing: z.ZodOptional<z.ZodLiteral<true>>;
        reason: z.ZodOptional<z.ZodString>;
        missingSecrets: z.ZodOptional<z.ZodArray<z.ZodString>>;
        outputTail: z.ZodOptional<z.ZodString>;
        madeByRovara: z.ZodOptional<z.ZodLiteral<true>>;
        proofNote: z.ZodOptional<z.ZodString>;
        docsFake: z.ZodOptional<z.ZodString>;
        testsRan: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    reviewOnly: z.ZodOptional<z.ZodBoolean>;
    agentRerun: z.ZodOptional<z.ZodArray<z.ZodObject<{
        command: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASS: "PASS";
        }>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export declare const WorkflowVerificationRetrySchema: z.ZodObject<{
    requestId: z.ZodString;
    actorId: z.ZodString;
    selectedOptionalCheckIds: z.ZodArray<z.ZodString>;
    selectedProposedCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    at: z.ZodString;
}, z.core.$strict>;
/**
 * One reviewer finding; only findings the change INTRODUCED block, PRE_EXISTING ones are advisory. A finding the reviewer
 * marks `advisory` never blocks and never goes to the coder, whatever its origin (for example a remark about something the
 * approved plan asked for, or about how well the checks cover the change).
 */
export declare const WorkflowReviewFindingSchema: z.ZodObject<{
    text: z.ZodString;
    origin: z.ZodEnum<{
        INTRODUCED: "INTRODUCED";
        PRE_EXISTING: "PRE_EXISTING";
    }>;
    severity: z.ZodOptional<z.ZodEnum<{
        HIGH: "HIGH";
        MEDIUM: "MEDIUM";
        LOW: "LOW";
    }>>;
    file: z.ZodOptional<z.ZodString>;
    line: z.ZodOptional<z.ZodNumber>;
    advisory: z.ZodOptional<z.ZodBoolean>;
    blocking: z.ZodOptional<z.ZodBoolean>;
    scale: z.ZodOptional<z.ZodEnum<{
        must_fix: "must_fix";
        should_fix: "should_fix";
        note: "note";
    }>>;
    kind: z.ZodOptional<z.ZodEnum<{
        security: "security";
        secret: "secret";
        dangerous_file: "dangerous_file";
        robustness: "robustness";
        quality: "quality";
        outside_tier: "outside_tier";
    }>>;
}, z.core.$strict>;
export type WorkflowReviewFinding = z.infer<typeof WorkflowReviewFindingSchema>;
/** Safe machine-readable reasons a review did not qualify; every view of a review (MCP included) uses this list. */
export declare const WORKFLOW_REVIEW_FAILURE_REASONS: readonly ["RESPONSE_MISSING", "RESPONSE_TOO_LARGE", "INVALID_JSON", "INVALID_SHAPE", "TIMEOUT", "INTERRUPTED", "CANDIDATE_CHANGED", "SESSION_FAILED", "USAGE_UNAVAILABLE", "BASE_UNAVAILABLE", "DIFF_UNAVAILABLE"];
/**
 * The sentence a review report carries when its reviewer's model call failed and left it with no answer: the model-call monitor's fixed shape (a failure class, an allow-listed error token, a status, a request id and an
 * attempt number), never the provider's text. The broker reads it with the plan check's rule for a model the account can't use.
 */
export declare const WORKFLOW_REVIEW_MODEL_FAILURE_PATTERN: RegExp;
export declare const WorkflowReviewReportSchema: z.ZodObject<{
    operationId: z.ZodString;
    candidateDigest: z.ZodString;
    role: z.ZodEnum<{
        CRITIC: "CRITIC";
        SECURITY: "SECURITY";
    }>;
    provider: z.ZodString;
    version: z.ZodString;
    status: z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        PASS: "PASS";
        INTERRUPTED: "INTERRUPTED";
        FINDINGS: "FINDINGS";
    }>;
    failureReason: z.ZodOptional<z.ZodEnum<{
        TIMEOUT: "TIMEOUT";
        RESPONSE_MISSING: "RESPONSE_MISSING";
        RESPONSE_TOO_LARGE: "RESPONSE_TOO_LARGE";
        INVALID_JSON: "INVALID_JSON";
        INVALID_SHAPE: "INVALID_SHAPE";
        INTERRUPTED: "INTERRUPTED";
        CANDIDATE_CHANGED: "CANDIDATE_CHANGED";
        SESSION_FAILED: "SESSION_FAILED";
        USAGE_UNAVAILABLE: "USAGE_UNAVAILABLE";
        BASE_UNAVAILABLE: "BASE_UNAVAILABLE";
        DIFF_UNAVAILABLE: "DIFF_UNAVAILABLE";
    }>>;
    findings: z.ZodPreprocess<z.ZodArray<z.ZodPreprocess<z.ZodObject<{
        text: z.ZodString;
        origin: z.ZodEnum<{
            INTRODUCED: "INTRODUCED";
            PRE_EXISTING: "PRE_EXISTING";
        }>;
        severity: z.ZodOptional<z.ZodEnum<{
            HIGH: "HIGH";
            MEDIUM: "MEDIUM";
            LOW: "LOW";
        }>>;
        file: z.ZodOptional<z.ZodString>;
        line: z.ZodOptional<z.ZodNumber>;
        advisory: z.ZodOptional<z.ZodBoolean>;
        blocking: z.ZodOptional<z.ZodBoolean>;
        scale: z.ZodOptional<z.ZodEnum<{
            must_fix: "must_fix";
            should_fix: "should_fix";
            note: "note";
        }>>;
        kind: z.ZodOptional<z.ZodEnum<{
            security: "security";
            secret: "secret";
            dangerous_file: "dangerous_file";
            robustness: "robustness";
            quality: "quality";
            outside_tier: "outside_tier";
        }>>;
    }, z.core.$strict>, unknown>>, unknown>;
    readOnly: z.ZodLiteral<true>;
    recordedAt: z.ZodString;
    usageUnrecorded: z.ZodOptional<z.ZodLiteral<true>>;
    partialDiff: z.ZodOptional<z.ZodLiteral<true>>;
    risk: z.ZodOptional<z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>>;
    earlier: z.ZodOptional<z.ZodArray<z.ZodObject<{
        n: z.ZodNumber;
        status: z.ZodEnum<{
            fixed: "fixed";
            not_fixed: "not_fixed";
        }>;
        evidence: z.ZodString;
    }, z.core.$strict>>>;
    modelFailure: z.ZodOptional<z.ZodString>;
    reviewGate: z.ZodOptional<z.ZodLiteral<"v1">>;
}, z.core.$strict>;
export type WorkflowReviewReport = z.infer<typeof WorkflowReviewReportSchema>;
export declare function findingBlocks(finding: {
    origin?: string;
    advisory?: boolean | undefined;
    blocking?: boolean | undefined;
    severity?: string | undefined;
    kind?: string | undefined;
    text?: string | undefined;
} | string, role: string | undefined): boolean;
/**
 * The stable ID of a review finding: the SHA-256 of its review role, text, file and line. The same finding of the same
 * review role always has the same ID, so the owner's answer for it can be matched again later.
 */
export declare function workflowFindingFingerprint(role: "CRITIC" | "SECURITY", finding: {
    text: string;
    file?: string | undefined;
    line?: number | undefined;
}): string;
/** A blocking review finding the owner accepted, for one candidate: it never blocks that candidate again. */
export declare const WorkflowAcceptedFindingSchema: z.ZodObject<{
    candidateDigest: z.ZodString;
    role: z.ZodEnum<{
        CRITIC: "CRITIC";
        SECURITY: "SECURITY";
    }>;
    fingerprint: z.ZodString;
    text: z.ZodString;
    reason: z.ZodString;
    actorId: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>;
export declare const WORKFLOW_ACCEPTED_FINDINGS_MAX = 100;
export type AcceptedFindingRef = {
    candidateDigest: string;
    role: string;
    fingerprint: string;
};
export declare function findingAccepted(finding: {
    text?: string | undefined;
    file?: string | undefined;
    line?: number | undefined;
} | string, role: string | undefined, candidateDigest: string | undefined, accepted: readonly AcceptedFindingRef[] | undefined): boolean;
/**
 * The findings that block a review: those the change introduced that are not marked advisory (a security finding is
 * never advisory), and, when the owner's accepted findings are given, not accepted for this review's candidate.
 * Pre-existing and advisory findings never block.
 */
export declare function blockingFindings(report: WorkflowReviewReport, accepted?: readonly AcceptedFindingRef[]): WorkflowReviewFinding[];
/**
 * `blockingFindings` without the gate: what the findings of `report` would block on by their own words. For the second review, which is its own check with its own model rules (and its own track record, which must
 * keep counting what a model would have blocked): the gate is NOT applied to it yet.
 */
export declare function ungatedBlockingFindings(report: WorkflowReviewReport, accepted?: readonly AcceptedFindingRef[]): WorkflowReviewFinding[];
/** Whether one finding of `report` blocks: it does by `findingBlocks`, unless the report's model is not rated "full" for its job, when nothing in it blocks. */
export declare function reviewFindingBlocks(finding: Parameters<typeof findingBlocks>[0], report: {
    role?: string | undefined;
    provider?: string | undefined;
    version?: string | undefined;
    status?: string | undefined;
    reviewGate?: string | undefined;
}): boolean;
/**
 * The findings of `report` shown as notes: those the reviewer marked not blocking and `findingBlocks` lets be notes; for a review by a model that is not rated "full" for its job, also every finding that would have
 * blocked. A pre-existing or advisory remark is not a note here, as before.
 */
export declare function reviewNoteFindings(report: Pick<WorkflowReviewReport, "role" | "findings" | "provider" | "version" | "status" | "reviewGate">): WorkflowReviewFinding[];
export declare function reviewCleared(review: WorkflowReviewReport, accepted: readonly AcceptedFindingRef[] | undefined): boolean;
/**
 * SR-1 (switch `cr`, `on` only): the second review's blocking findings for one candidate, kept IN the workflow so that nothing which reads the workflow can clear them by accident: accepting the first review's
 * findings does not clear this block, and each of these findings is accepted (or sent to coding) by the owner the same way a first review's is. Absent unless an `on` second review blocked.
 */
export declare const WORKFLOW_SECOND_REVIEW_LINE_MAX = 10000000;
export declare const WorkflowSecondReviewBlockSchema: z.ZodObject<{
    candidateDigest: z.ZodString;
    findings: z.ZodArray<z.ZodObject<{
        text: z.ZodString;
        file: z.ZodOptional<z.ZodString>;
        line: z.ZodOptional<z.ZodNumber>;
        scale: z.ZodOptional<z.ZodEnum<{
            must_fix: "must_fix";
            should_fix: "should_fix";
            note: "note";
        }>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WorkflowSecondReviewBlock = z.infer<typeof WorkflowSecondReviewBlockSchema>;
/** A review finding as the block keeps it, always within the block's own limits (a model's absurd line number or long path can never make the workflow unreadable): the line is left out when it is over the cap, the path and text are cut. */
export declare function secondReviewBlockFinding(finding: {
    text: string;
    file?: string | undefined;
    line?: number | undefined;
}): {
    text: string;
    file?: string;
    line?: number;
};
/** The second review's findings the owner has not accepted yet, for the code the workflow holds NOW. Role `CRITIC` is the namespace they are accepted under (a second review is a code review). */
export declare function openSecondReviewFindings(workflow: {
    candidate?: {
        digest: string;
    } | undefined;
    acceptedFindings?: readonly AcceptedFindingRef[] | undefined;
    secondReviewBlock?: {
        candidateDigest: string;
        findings: ReadonlyArray<{
            text: string;
            file?: string | undefined;
            line?: number | undefined;
        }>;
    } | undefined;
}): Array<{
    text: string;
    file?: string | undefined;
    line?: number | undefined;
}>;
export declare const WorkflowPullRequestSchema: z.ZodObject<{
    repositoryId: z.ZodString;
    number: z.ZodNumber;
    url: z.ZodString;
    headSha: z.ZodOptional<z.ZodString>;
    headTreeSha: z.ZodOptional<z.ZodString>;
    candidateDigest: z.ZodString;
    required: z.ZodBoolean;
    state: z.ZodEnum<{
        UNKNOWN: "UNKNOWN";
        MERGED: "MERGED";
        OPEN: "OPEN";
        CLOSED: "CLOSED";
    }>;
    observedAt: z.ZodOptional<z.ZodString>;
    syncedFrom: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const FeedbackIdSchema: z.ZodString;
export declare const FeedbackObjectKeySchema: z.ZodString;
export declare const FeedbackCommentRefSchema: z.ZodObject<{
    id: z.ZodString;
    threadId: z.ZodOptional<z.ZodString>;
    kind: z.ZodEnum<{
        REVIEW: "REVIEW";
        REVIEW_COMMENT: "REVIEW_COMMENT";
        DISCUSSION: "DISCUSSION";
    }>;
    url: z.ZodString;
    author: z.ZodString;
    updatedAt: z.ZodString;
    bodyDigest: z.ZodString;
    bodyBytes: z.ZodNumber;
    path: z.ZodOptional<z.ZodString>;
    line: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const WorkflowFeedbackBundleMetadataSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    taskId: z.ZodString;
    repositoryId: z.ZodString;
    number: z.ZodNumber;
    headSha: z.ZodString;
    headTreeSha: z.ZodOptional<z.ZodString>;
    candidateDigest: z.ZodString;
    commentSetDigest: z.ZodString;
    producer: z.ZodString;
    version: z.ZodString;
    recordedAt: z.ZodString;
    comments: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        threadId: z.ZodOptional<z.ZodString>;
        kind: z.ZodEnum<{
            REVIEW: "REVIEW";
            REVIEW_COMMENT: "REVIEW_COMMENT";
            DISCUSSION: "DISCUSSION";
        }>;
        url: z.ZodString;
        author: z.ZodString;
        updatedAt: z.ZodString;
        bodyDigest: z.ZodString;
        bodyBytes: z.ZodNumber;
        path: z.ZodOptional<z.ZodString>;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const WorkflowFeedbackBundleRefSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    taskId: z.ZodString;
    repositoryId: z.ZodString;
    number: z.ZodNumber;
    headSha: z.ZodString;
    headTreeSha: z.ZodOptional<z.ZodString>;
    candidateDigest: z.ZodString;
    commentSetDigest: z.ZodString;
    producer: z.ZodString;
    version: z.ZodString;
    recordedAt: z.ZodString;
    comments: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        threadId: z.ZodOptional<z.ZodString>;
        kind: z.ZodEnum<{
            REVIEW: "REVIEW";
            REVIEW_COMMENT: "REVIEW_COMMENT";
            DISCUSSION: "DISCUSSION";
        }>;
        url: z.ZodString;
        author: z.ZodString;
        updatedAt: z.ZodString;
        bodyDigest: z.ZodString;
        bodyBytes: z.ZodNumber;
        path: z.ZodOptional<z.ZodString>;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    sha256: z.ZodString;
    objectKey: z.ZodString;
}, z.core.$strict>;
export declare const WorkflowFeedbackPrioritySchema: z.ZodEnum<{
    MUST_FIX: "MUST_FIX";
    SHOULD_FIX: "SHOULD_FIX";
    OPTIONAL: "OPTIONAL";
}>;
export declare const WorkflowFeedbackAssessmentSchema: z.ZodEnum<{
    ACTIONABLE: "ACTIONABLE";
    ALREADY_ADDRESSED: "ALREADY_ADDRESSED";
    STALE: "STALE";
    TECHNICALLY_INCORRECT: "TECHNICALLY_INCORRECT";
    OUT_OF_SCOPE: "OUT_OF_SCOPE";
    CONFLICTING: "CONFLICTING";
    NEEDS_OWNER_DECISION: "NEEDS_OWNER_DECISION";
}>;
export declare const WorkflowFeedbackFindingRefSchema: z.ZodObject<{
    id: z.ZodString;
    bundleDigest: z.ZodString;
    commentIds: z.ZodArray<z.ZodString>;
    priority: z.ZodEnum<{
        MUST_FIX: "MUST_FIX";
        SHOULD_FIX: "SHOULD_FIX";
        OPTIONAL: "OPTIONAL";
    }>;
    assessment: z.ZodEnum<{
        ACTIONABLE: "ACTIONABLE";
        ALREADY_ADDRESSED: "ALREADY_ADDRESSED";
        STALE: "STALE";
        TECHNICALLY_INCORRECT: "TECHNICALLY_INCORRECT";
        OUT_OF_SCOPE: "OUT_OF_SCOPE";
        CONFLICTING: "CONFLICTING";
        NEEDS_OWNER_DECISION: "NEEDS_OWNER_DECISION";
    }>;
    recommended: z.ZodBoolean;
}, z.core.$strict>;
export declare const WorkflowFeedbackCandidateBindingSchema: z.ZodObject<{
    repositoryId: z.ZodString;
    number: z.ZodNumber;
    headSha: z.ZodString;
    candidateDigest: z.ZodString;
    commentSetDigest: z.ZodString;
    bundleDigest: z.ZodString;
}, z.core.$strict>;
export declare const WorkflowFeedbackReviewMetadataSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    taskId: z.ZodString;
    workflowRevision: z.ZodNumber;
    operationMode: z.ZodLiteral<"FEEDBACK_REVIEW">;
    qualification: z.ZodLiteral<"AI_GENERATED_ADVISORY">;
    proposalDigest: z.ZodString;
    taskRequirementsDigest: z.ZodString;
    candidateBindings: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        headSha: z.ZodString;
        candidateDigest: z.ZodString;
        commentSetDigest: z.ZodString;
        bundleDigest: z.ZodString;
    }, z.core.$strict>>;
    operationId: z.ZodString;
    provider: z.ZodString;
    version: z.ZodString;
    status: z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        BLOCKED: "BLOCKED";
        INTERRUPTED: "INTERRUPTED";
        COMPLETE: "COMPLETE";
    }>;
    blockReason: z.ZodOptional<z.ZodString>;
    bundleDigests: z.ZodArray<z.ZodString>;
    findingRefs: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        bundleDigest: z.ZodString;
        commentIds: z.ZodArray<z.ZodString>;
        priority: z.ZodEnum<{
            MUST_FIX: "MUST_FIX";
            SHOULD_FIX: "SHOULD_FIX";
            OPTIONAL: "OPTIONAL";
        }>;
        assessment: z.ZodEnum<{
            ACTIONABLE: "ACTIONABLE";
            ALREADY_ADDRESSED: "ALREADY_ADDRESSED";
            STALE: "STALE";
            TECHNICALLY_INCORRECT: "TECHNICALLY_INCORRECT";
            OUT_OF_SCOPE: "OUT_OF_SCOPE";
            CONFLICTING: "CONFLICTING";
            NEEDS_OWNER_DECISION: "NEEDS_OWNER_DECISION";
        }>;
        recommended: z.ZodBoolean;
    }, z.core.$strict>>;
    recordedAt: z.ZodString;
}, z.core.$strict>;
export declare const WorkflowFeedbackReviewRefSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    taskId: z.ZodString;
    workflowRevision: z.ZodNumber;
    operationMode: z.ZodLiteral<"FEEDBACK_REVIEW">;
    qualification: z.ZodLiteral<"AI_GENERATED_ADVISORY">;
    proposalDigest: z.ZodString;
    taskRequirementsDigest: z.ZodString;
    candidateBindings: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        headSha: z.ZodString;
        candidateDigest: z.ZodString;
        commentSetDigest: z.ZodString;
        bundleDigest: z.ZodString;
    }, z.core.$strict>>;
    operationId: z.ZodString;
    provider: z.ZodString;
    version: z.ZodString;
    status: z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        BLOCKED: "BLOCKED";
        INTERRUPTED: "INTERRUPTED";
        COMPLETE: "COMPLETE";
    }>;
    blockReason: z.ZodOptional<z.ZodString>;
    bundleDigests: z.ZodArray<z.ZodString>;
    findingRefs: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        bundleDigest: z.ZodString;
        commentIds: z.ZodArray<z.ZodString>;
        priority: z.ZodEnum<{
            MUST_FIX: "MUST_FIX";
            SHOULD_FIX: "SHOULD_FIX";
            OPTIONAL: "OPTIONAL";
        }>;
        assessment: z.ZodEnum<{
            ACTIONABLE: "ACTIONABLE";
            ALREADY_ADDRESSED: "ALREADY_ADDRESSED";
            STALE: "STALE";
            TECHNICALLY_INCORRECT: "TECHNICALLY_INCORRECT";
            OUT_OF_SCOPE: "OUT_OF_SCOPE";
            CONFLICTING: "CONFLICTING";
            NEEDS_OWNER_DECISION: "NEEDS_OWNER_DECISION";
        }>;
        recommended: z.ZodBoolean;
    }, z.core.$strict>>;
    recordedAt: z.ZodString;
    sha256: z.ZodString;
    objectKey: z.ZodString;
}, z.core.$strict>;
export declare const WorkflowFeedbackNoteSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    requestId: z.ZodString;
    actorId: z.ZodString;
    source: z.ZodEnum<{
        THREAD_REPLY: "THREAD_REPLY";
        REQUEST_CHANGES: "REQUEST_CHANGES";
        DISMISS: "DISMISS";
    }>;
    sourceId: z.ZodString;
    text: z.ZodString;
    at: z.ZodString;
    slack: z.ZodOptional<z.ZodObject<{
        teamId: z.ZodString;
        channelId: z.ZodString;
        threadTs: z.ZodString;
        userId: z.ZodString;
        messageTs: z.ZodString;
        eventId: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const WorkflowFeedbackDecisionSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    requestId: z.ZodString;
    workflowRevision: z.ZodNumber;
    decision: z.ZodEnum<{
        REQUEST_CHANGES: "REQUEST_CHANGES";
        DISMISS: "DISMISS";
        APPROVE: "APPROVE";
    }>;
    actorId: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"rovara">]>;
    actorRole: z.ZodEnum<{
        TASK_OWNER: "TASK_OWNER";
        ROVARA_AUTONOMY: "ROVARA_AUTONOMY";
    }>;
    reviewDigest: z.ZodString;
    proposalDigest: z.ZodString;
    bundleDigests: z.ZodArray<z.ZodString>;
    selectedFindingIds: z.ZodArray<z.ZodString>;
    selectedCommentIds: z.ZodArray<z.ZodString>;
    candidates: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        headSha: z.ZodString;
        candidateDigest: z.ZodString;
        commentSetDigest: z.ZodString;
        bundleDigest: z.ZodString;
    }, z.core.$strict>>;
    ownerNote: z.ZodOptional<z.ZodString>;
    at: z.ZodString;
    autonomy: z.ZodOptional<z.ZodObject<{
        level: z.ZodEnum<{
            prepare: "prepare";
            run: "run";
        }>;
        recipeDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    ciFailures: z.ZodOptional<z.ZodObject<{
        checks: z.ZodArray<z.ZodString>;
        digest: z.ZodString;
        evidenceRevision: z.ZodNumber;
    }, z.core.$strict>>;
    decidedByYou: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
/** Immutable owner approval carried to the worker and checked again at worker start. */
export declare const WorkflowFeedbackApprovalBindingSchema: z.ZodObject<{
    taskId: z.ZodString;
    requestId: z.ZodString;
    ownerId: z.ZodString;
    decisionWorkflowRevision: z.ZodNumber;
    activeWorkflowRevision: z.ZodNumber;
    reviewDigest: z.ZodString;
    proposalDigest: z.ZodString;
    bundleDigests: z.ZodArray<z.ZodString>;
    candidateDigest: z.ZodString;
    selectedFindingIds: z.ZodArray<z.ZodString>;
    selectedCommentIds: z.ZodArray<z.ZodString>;
    autonomy: z.ZodOptional<z.ZodObject<{
        level: z.ZodEnum<{
            prepare: "prepare";
            run: "run";
        }>;
        recipeDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    ciFailuresDigest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const ReviewedWorkflowFeedbackSchema: z.ZodObject<{
    bundleRefs: z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        taskId: z.ZodString;
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        headSha: z.ZodString;
        headTreeSha: z.ZodOptional<z.ZodString>;
        candidateDigest: z.ZodString;
        commentSetDigest: z.ZodString;
        producer: z.ZodString;
        version: z.ZodString;
        recordedAt: z.ZodString;
        comments: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            threadId: z.ZodOptional<z.ZodString>;
            kind: z.ZodEnum<{
                REVIEW: "REVIEW";
                REVIEW_COMMENT: "REVIEW_COMMENT";
                DISCUSSION: "DISCUSSION";
            }>;
            url: z.ZodString;
            author: z.ZodString;
            updatedAt: z.ZodString;
            bodyDigest: z.ZodString;
            bodyBytes: z.ZodNumber;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        sha256: z.ZodString;
        objectKey: z.ZodString;
    }, z.core.$strict>>;
    reviewRef: z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        taskId: z.ZodString;
        workflowRevision: z.ZodNumber;
        operationMode: z.ZodLiteral<"FEEDBACK_REVIEW">;
        qualification: z.ZodLiteral<"AI_GENERATED_ADVISORY">;
        proposalDigest: z.ZodString;
        taskRequirementsDigest: z.ZodString;
        candidateBindings: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            headSha: z.ZodString;
            candidateDigest: z.ZodString;
            commentSetDigest: z.ZodString;
            bundleDigest: z.ZodString;
        }, z.core.$strict>>;
        operationId: z.ZodString;
        provider: z.ZodString;
        version: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            BLOCKED: "BLOCKED";
            INTERRUPTED: "INTERRUPTED";
            COMPLETE: "COMPLETE";
        }>;
        blockReason: z.ZodOptional<z.ZodString>;
        bundleDigests: z.ZodArray<z.ZodString>;
        findingRefs: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            bundleDigest: z.ZodString;
            commentIds: z.ZodArray<z.ZodString>;
            priority: z.ZodEnum<{
                MUST_FIX: "MUST_FIX";
                SHOULD_FIX: "SHOULD_FIX";
                OPTIONAL: "OPTIONAL";
            }>;
            assessment: z.ZodEnum<{
                ACTIONABLE: "ACTIONABLE";
                ALREADY_ADDRESSED: "ALREADY_ADDRESSED";
                STALE: "STALE";
                TECHNICALLY_INCORRECT: "TECHNICALLY_INCORRECT";
                OUT_OF_SCOPE: "OUT_OF_SCOPE";
                CONFLICTING: "CONFLICTING";
                NEEDS_OWNER_DECISION: "NEEDS_OWNER_DECISION";
            }>;
            recommended: z.ZodBoolean;
        }, z.core.$strict>>;
        recordedAt: z.ZodString;
        sha256: z.ZodString;
        objectKey: z.ZodString;
    }, z.core.$strict>;
    status: z.ZodEnum<{
        PENDING: "PENDING";
        APPROVED: "APPROVED";
        CHANGES_REQUESTED: "CHANGES_REQUESTED";
        DISMISSED: "DISMISSED";
    }>;
}, z.core.$strict>;
export declare const WorkflowFeedbackThreadObservationSchema: z.ZodObject<{
    repositoryId: z.ZodString;
    number: z.ZodNumber;
    threadId: z.ZodString;
    resolved: z.ZodBoolean;
    comments: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        updatedAt: z.ZodString;
        bodyDigest: z.ZodString;
    }, z.core.$strict>>;
    eligibleCommentIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export declare const FeedbackThreadObservationsSchema: z.ZodArray<z.ZodObject<{
    repositoryId: z.ZodString;
    number: z.ZodNumber;
    threadId: z.ZodString;
    resolved: z.ZodBoolean;
    comments: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        updatedAt: z.ZodString;
        bodyDigest: z.ZodString;
    }, z.core.$strict>>;
    eligibleCommentIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>>;
/**
 * Which pull request comments the agent was shown, round by round (lessons capture: who steered a task through the pull request feedback flow).
 * A round lists, for each pull request, the ids of EVERY comment collected for the agent: the selected ones and the rest, review bodies, whole threads and replies.
 * `incomplete`: some round could not be recorded (the list is full, or a round was collected before this record existed), so the set cannot be taken as the whole.
 */
export declare const FEEDBACK_SHOWN_MAX_ROUNDS = 100;
export declare const FEEDBACK_SHOWN_MAX_IDS = 800;
export declare const WorkflowFeedbackShownSchema: z.ZodObject<{
    rounds: z.ZodArray<z.ZodObject<{
        at: z.ZodString;
        pulls: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            comments: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                at: z.ZodNumber;
                edited: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    incomplete: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export declare const WorkflowFeedbackReviewSchema: z.ZodUnion<readonly [z.ZodObject<{
    status: z.ZodLiteral<"COLLECTING">;
    bundleRefs: z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        taskId: z.ZodString;
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        headSha: z.ZodString;
        headTreeSha: z.ZodOptional<z.ZodString>;
        candidateDigest: z.ZodString;
        commentSetDigest: z.ZodString;
        producer: z.ZodString;
        version: z.ZodString;
        recordedAt: z.ZodString;
        comments: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            threadId: z.ZodOptional<z.ZodString>;
            kind: z.ZodEnum<{
                REVIEW: "REVIEW";
                REVIEW_COMMENT: "REVIEW_COMMENT";
                DISCUSSION: "DISCUSSION";
            }>;
            url: z.ZodString;
            author: z.ZodString;
            updatedAt: z.ZodString;
            bodyDigest: z.ZodString;
            bodyBytes: z.ZodNumber;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        sha256: z.ZodString;
        objectKey: z.ZodString;
    }, z.core.$strict>>;
    threadObservations: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        threadId: z.ZodString;
        resolved: z.ZodBoolean;
        comments: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            updatedAt: z.ZodString;
            bodyDigest: z.ZodString;
        }, z.core.$strict>>;
        eligibleCommentIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    reviewRef: z.ZodOptional<z.ZodUndefined>;
}, z.core.$strict>, z.ZodObject<{
    bundleRefs: z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        taskId: z.ZodString;
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        headSha: z.ZodString;
        headTreeSha: z.ZodOptional<z.ZodString>;
        candidateDigest: z.ZodString;
        commentSetDigest: z.ZodString;
        producer: z.ZodString;
        version: z.ZodString;
        recordedAt: z.ZodString;
        comments: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            threadId: z.ZodOptional<z.ZodString>;
            kind: z.ZodEnum<{
                REVIEW: "REVIEW";
                REVIEW_COMMENT: "REVIEW_COMMENT";
                DISCUSSION: "DISCUSSION";
            }>;
            url: z.ZodString;
            author: z.ZodString;
            updatedAt: z.ZodString;
            bodyDigest: z.ZodString;
            bodyBytes: z.ZodNumber;
            path: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        sha256: z.ZodString;
        objectKey: z.ZodString;
    }, z.core.$strict>>;
    reviewRef: z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        taskId: z.ZodString;
        workflowRevision: z.ZodNumber;
        operationMode: z.ZodLiteral<"FEEDBACK_REVIEW">;
        qualification: z.ZodLiteral<"AI_GENERATED_ADVISORY">;
        proposalDigest: z.ZodString;
        taskRequirementsDigest: z.ZodString;
        candidateBindings: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            headSha: z.ZodString;
            candidateDigest: z.ZodString;
            commentSetDigest: z.ZodString;
            bundleDigest: z.ZodString;
        }, z.core.$strict>>;
        operationId: z.ZodString;
        provider: z.ZodString;
        version: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            BLOCKED: "BLOCKED";
            INTERRUPTED: "INTERRUPTED";
            COMPLETE: "COMPLETE";
        }>;
        blockReason: z.ZodOptional<z.ZodString>;
        bundleDigests: z.ZodArray<z.ZodString>;
        findingRefs: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            bundleDigest: z.ZodString;
            commentIds: z.ZodArray<z.ZodString>;
            priority: z.ZodEnum<{
                MUST_FIX: "MUST_FIX";
                SHOULD_FIX: "SHOULD_FIX";
                OPTIONAL: "OPTIONAL";
            }>;
            assessment: z.ZodEnum<{
                ACTIONABLE: "ACTIONABLE";
                ALREADY_ADDRESSED: "ALREADY_ADDRESSED";
                STALE: "STALE";
                TECHNICALLY_INCORRECT: "TECHNICALLY_INCORRECT";
                OUT_OF_SCOPE: "OUT_OF_SCOPE";
                CONFLICTING: "CONFLICTING";
                NEEDS_OWNER_DECISION: "NEEDS_OWNER_DECISION";
            }>;
            recommended: z.ZodBoolean;
        }, z.core.$strict>>;
        recordedAt: z.ZodString;
        sha256: z.ZodString;
        objectKey: z.ZodString;
    }, z.core.$strict>;
    status: z.ZodEnum<{
        PENDING: "PENDING";
        APPROVED: "APPROVED";
        CHANGES_REQUESTED: "CHANGES_REQUESTED";
        DISMISSED: "DISMISSED";
    }>;
    threadObservations: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        threadId: z.ZodString;
        resolved: z.ZodBoolean;
        comments: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            updatedAt: z.ZodString;
            bodyDigest: z.ZodString;
        }, z.core.$strict>>;
        eligibleCommentIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>>;
}, z.core.$strict>]>;
export declare const WorkflowStageSchema: z.ZodEnum<{
    IMPLEMENT: "IMPLEMENT";
    MERGED: "MERGED";
    UNDERSTAND: "UNDERSTAND";
    PLAN: "PLAN";
    PLAN_CRITIQUE: "PLAN_CRITIQUE";
    REVIEW: "REVIEW";
    CLOSED: "CLOSED";
    PLAN_REVIEW: "PLAN_REVIEW";
    VERIFY: "VERIFY";
    PULL_REQUEST: "PULL_REQUEST";
    WAIT_FOR_MERGE: "WAIT_FOR_MERGE";
}>;
export declare const WorkflowStateSchema: z.ZodEnum<{
    BLOCKED: "BLOCKED";
    RUNNING: "RUNNING";
    COMPLETE: "COMPLETE";
    READY: "READY";
    WAITING: "WAITING";
}>;
/** One step of a workflow program: the same step kinds a coding recipe has, in the order the engine follows them. */
export declare const WorkflowProgramStepSchema: z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodEnum<{
        check: "check";
        plan: "plan";
        plan_critic: "plan_critic";
        build: "build";
        review: "review";
        pull_request: "pull_request";
    }>;
    reviewers: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        code: "code";
        security: "security";
    }>>>;
    onFindings: z.ZodOptional<z.ZodObject<{
        backTo: z.ZodString;
        maxRounds: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
/**
 * The step order a custom coding recipe hands to the workflow engine. Rovara Code's own order is the engine's built-in
 * path and has no program. A check step is the checks run on the build before it; a check anywhere else was already
 * recorded with its build, so the engine passes over it.
 */
export declare const WorkflowProgramSchema: z.ZodObject<{
    steps: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodEnum<{
            check: "check";
            plan: "plan";
            plan_critic: "plan_critic";
            build: "build";
            review: "review";
            pull_request: "pull_request";
        }>;
        reviewers: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            code: "code";
            security: "security";
        }>>>;
        onFindings: z.ZodOptional<z.ZodObject<{
            backTo: z.ZodString;
            maxRounds: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const WorkflowObjectKeySchema: z.ZodString;
export declare const WorkflowArtifactSchema: z.ZodObject<{
    id: z.ZodString;
    type: z.ZodEnum<{
        plan: "plan";
        answer: "answer";
        design: "design";
        requirements: "requirements";
        test_plan: "test_plan";
        review_report: "review_report";
    }>;
    version: z.ZodNumber;
    sha256: z.ZodString;
    producer: z.ZodString;
    objectKey: z.ZodString;
    createdAt: z.ZodString;
    format: z.ZodOptional<z.ZodEnum<{
        markdown: "markdown";
        structured: "structured";
    }>>;
    evidence: z.ZodOptional<z.ZodObject<{
        objectKey: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strip>;
export declare const WORKFLOW_DECISION_ANSWERS_MAX = 20;
export declare const WORKFLOW_DECISION_COMMENTS_MAX = 25;
export declare const PlanDecisionIdSchema: z.ZodString;
export declare const PlanOptionIdSchema: z.ZodString;
export declare const WorkflowAnswerSchema: z.ZodObject<{
    decisionId: z.ZodString;
    optionId: z.ZodString;
}, z.core.$strict>;
/**
 * The broker's own actor for automatic fixing (AUTOFIX): a fixed identity that is nobody's account. Decisions it records carry `actorRole: "AGENTX"`; such a decision can only be
 * REQUEST_CHANGES with source AUTO_FIX or AUTO_RETRY (see `WorkflowDecisionSchema`), so it can never be an approval, a skip, a rejection or a publication.
 * (Web-safe file: `sha256Hex` gives the same digest as node:crypto's sha256 of the same UTF-8 text.)
 */
export declare const WORKFLOW_AGENTX_ACTOR_ID: string;
/** The stages an automatic action can be recorded for (the same stages the owner's Retry and Send back buttons belong to). */
export declare const WORKFLOW_AUTO_STAGES: readonly ["PLAN", "IMPLEMENT", "VERIFY", "REVIEW"];
/** At most this many automatic send backs to coding per approved plan version (decisions since the plan's last APPROVE). */
export declare const WORKFLOW_AUTO_SEND_BACK_LIMIT = 2;
/** At most this many automatic retries of one stage for one candidate. */
export declare const WORKFLOW_AUTO_RETRY_LIMIT = 1;
/** At most this many automatic actions (send backs and retries together) in one task, however many plan versions it has. */
export declare const WORKFLOW_AUTO_ACTION_LIMIT = 6;
/** What an automatic decision was for: the stage it acted on and, when there was one, the candidate that stage had produced. */
export declare const WorkflowAutoActionSchema: z.ZodObject<{
    stage: z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        PLAN: "PLAN";
        REVIEW: "REVIEW";
        VERIFY: "VERIFY";
    }>;
    candidateDigest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const WorkflowDecisionSchema: z.ZodObject<{
    requestId: z.ZodString;
    workflowRevision: z.ZodNumber;
    decision: z.ZodEnum<{
        REQUEST_CHANGES: "REQUEST_CHANGES";
        APPROVE: "APPROVE";
        REJECT: "REJECT";
        SKIP: "SKIP";
    }>;
    actorId: z.ZodString;
    actorRole: z.ZodEnum<{
        TASK_OWNER: "TASK_OWNER";
        PROJECT_ADMIN: "PROJECT_ADMIN";
        AGENTX: "AGENTX";
    }>;
    reason: z.ZodString;
    artifactDigest: z.ZodOptional<z.ZodString>;
    workBreakdownDigest: z.ZodOptional<z.ZodString>;
    selectedOptionalCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    source: z.ZodOptional<z.ZodEnum<{
        FINDINGS: "FINDINGS";
        GATE: "GATE";
        SEND_BACK: "SEND_BACK";
        AUTO_FIX: "AUTO_FIX";
        AUTO_RETRY: "AUTO_RETRY";
    }>>;
    auto: z.ZodOptional<z.ZodObject<{
        stage: z.ZodEnum<{
            IMPLEMENT: "IMPLEMENT";
            PLAN: "PLAN";
            REVIEW: "REVIEW";
            VERIFY: "VERIFY";
        }>;
        candidateDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    answerOverrides: z.ZodOptional<z.ZodArray<z.ZodObject<{
        decisionId: z.ZodString;
        optionId: z.ZodString;
    }, z.core.$strict>>>;
    commentsIncluded: z.ZodOptional<z.ZodNumber>;
    via: z.ZodOptional<z.ZodLiteral<"PAGE">>;
    trustedCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    closedAs: z.ZodOptional<z.ZodLiteral<"ANSWERED">>;
    at: z.ZodString;
}, z.core.$strict>;
/**
 * A decision as the workflow stores it: the shape above plus the rules for the AGENTX actor. A separate schema because a refined object cannot be `.omit()`ted or `.extend()`ed,
 * and clients and tests derive older shapes from the plain one.
 */
export declare const WorkflowDecisionRecordSchema: z.ZodObject<{
    requestId: z.ZodString;
    workflowRevision: z.ZodNumber;
    decision: z.ZodEnum<{
        REQUEST_CHANGES: "REQUEST_CHANGES";
        APPROVE: "APPROVE";
        REJECT: "REJECT";
        SKIP: "SKIP";
    }>;
    actorId: z.ZodString;
    actorRole: z.ZodEnum<{
        TASK_OWNER: "TASK_OWNER";
        PROJECT_ADMIN: "PROJECT_ADMIN";
        AGENTX: "AGENTX";
    }>;
    reason: z.ZodString;
    artifactDigest: z.ZodOptional<z.ZodString>;
    workBreakdownDigest: z.ZodOptional<z.ZodString>;
    selectedOptionalCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    source: z.ZodOptional<z.ZodEnum<{
        FINDINGS: "FINDINGS";
        GATE: "GATE";
        SEND_BACK: "SEND_BACK";
        AUTO_FIX: "AUTO_FIX";
        AUTO_RETRY: "AUTO_RETRY";
    }>>;
    auto: z.ZodOptional<z.ZodObject<{
        stage: z.ZodEnum<{
            IMPLEMENT: "IMPLEMENT";
            PLAN: "PLAN";
            REVIEW: "REVIEW";
            VERIFY: "VERIFY";
        }>;
        candidateDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    answerOverrides: z.ZodOptional<z.ZodArray<z.ZodObject<{
        decisionId: z.ZodString;
        optionId: z.ZodString;
    }, z.core.$strict>>>;
    commentsIncluded: z.ZodOptional<z.ZodNumber>;
    via: z.ZodOptional<z.ZodLiteral<"PAGE">>;
    trustedCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    closedAs: z.ZodOptional<z.ZodLiteral<"ANSWERED">>;
    at: z.ZodString;
}, z.core.$strict>;
export declare const WorkflowCheckSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    command: z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    kind: z.ZodOptional<z.ZodEnum<{
        other: "other";
        build: "build";
        security: "security";
        test: "test";
        lint: "lint";
        typecheck: "typecheck";
        migration: "migration";
        smoke: "smoke";
    }>>;
}, z.core.$strict>;
export type WorkflowCheck = z.infer<typeof WorkflowCheckSchema>;
export declare const WORKFLOW_PROPOSED_CHECKS_MAX = 8;
/** The checks a coding plan proposed (`parseProposedChecks`), with why it proposed none or why they could not be read. */
export declare const WorkflowCheckProposalSchema: z.ZodObject<{
    proposed: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        kind: z.ZodOptional<z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>>;
    }, z.core.$strict>>;
    proposalNote: z.ZodOptional<z.ZodString>;
    noneReason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * A proposed check the plan check doubted (D3): a blocking point of the plan check named it. The check still runs, and the doubt is shown wherever the plan is shown (web, Slack, Linear); it does not count as proof unless a person
 * trusts it at approval (`trustedDoubtedIds`). `text` is the plan check's own point (redacted, one line, cut); `label` is the check's label, so a surface needs no second lookup.
 */
export declare const WorkflowDoubtedCheckSchema: z.ZodObject<{
    checkId: z.ZodString;
    label: z.ZodString;
    text: z.ZodString;
    claimId: z.ZodOptional<z.ZodString>;
    type: z.ZodOptional<z.ZodEnum<{
        cannot_prove: "cannot_prove";
        broken: "broken";
    }>>;
    claimIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type WorkflowDoubtedCheck = z.infer<typeof WorkflowDoubtedCheckSchema>;
/** The plan-check doubt types a point may carry (P3, owner D1). `convention` is a note only; the other two are stored doubts (`WorkflowDoubtedCheck.type`). */
export declare const PLAN_CHECK_DOUBT_TYPES: readonly ["cannot_prove", "convention", "broken"];
export type PlanCheckDoubtType = (typeof PLAN_CHECK_DOUBT_TYPES)[number];
/** One untrusted doubt as the proof reads it: the check, and the claims it is about (undefined: every claim the check carries). */
export interface UntrustedDoubt {
    checkId: string;
    claimIds?: readonly string[] | undefined;
    text: string;
}
export declare const WorkflowCheckPolicySchema: z.ZodObject<{
    required: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        kind: z.ZodOptional<z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>>;
    }, z.core.$strict>>;
    optional: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        kind: z.ZodOptional<z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>>;
    }, z.core.$strict>>;
    selectedOptionalIds: z.ZodArray<z.ZodString>;
    proposed: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        kind: z.ZodOptional<z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>>;
    }, z.core.$strict>>>;
    selectedProposedIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    proposalNote: z.ZodOptional<z.ZodString>;
    noneReason: z.ZodOptional<z.ZodString>;
    doubted: z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        label: z.ZodString;
        text: z.ZodString;
        claimId: z.ZodOptional<z.ZodString>;
        type: z.ZodOptional<z.ZodEnum<{
            cannot_prove: "cannot_prove";
            broken: "broken";
        }>>;
        claimIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>>;
    disputed: z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>>;
    trustedDoubtedIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type WorkflowCheckPolicy = z.infer<typeof WorkflowCheckPolicySchema>;
/**
 * The checks a task runs, in the worker's `readiness:<index>` order: the project's required checks, then the approved
 * plan's proposed checks the owner kept (all, unless a retry removed some) in proposal order, then the selected
 * optional checks in project order.
 */
export declare function workflowSelectedChecks(policy: WorkflowCheckPolicy | undefined): WorkflowCheck[];
/**
 * The policy without what it says about the given checks: their doubts, their disputes and a person's trust in them go with the checks themselves (the policy's own rule is that these name proposed checks only).
 * A removed check's doubt cannot stay: an approved fix that retires a check must leave a policy that still reads.
 */
export declare function withoutCheckMarks<T extends Pick<WorkflowCheckPolicy, "doubted" | "disputed" | "trustedDoubtedIds">>(policy: T, removed: ReadonlySet<string>): T;
/** The ids of the doubted checks no person trusted: these run and are shown with the doubt, but are not counted as proof. */
/**
 * The doubts no person trusted, each with its scope (P3, owner D1): a typed `cannot_prove` doubt that names claims applies to those claims only; any other doubt (untyped, `broken`, or naming no claim) applies to every claim the
 * check carries. The trust tick still lifts a doubt whole.
 */
export declare function untrustedDoubtsOf(policy: Pick<WorkflowCheckPolicy, "doubted" | "trustedDoubtedIds"> | undefined): UntrustedDoubt[];
export declare function untrustedDoubtedCheckIds(policy: Pick<WorkflowCheckPolicy, "doubted" | "trustedDoubtedIds"> | undefined): string[];
/**
 * The words every surface says of a doubted check (web, Slack, Linear read this one sentence). Fixed frame; the check's label and the plan check's point are cut and on one line.
 * `maxChars` bounds the WHOLE sentence (a plan card's point holds 300 characters): the plan check's point gives up its own characters first, so the frame always reads in full. Without it the sentence is as it always was.
 */
export declare function doubtedCheckSentence(entry: Pick<WorkflowDoubtedCheck, "label" | "text">, trusted: boolean, maxChars?: number): string;
/**
 * Whether a task may be verified as review only: it has a stored check policy and that policy selects no check. A task
 * with no stored policy runs the project's checks, so it is never review only.
 */
export declare function workflowIsReviewOnly(policy: WorkflowCheckPolicy | undefined): boolean;
/**
 * How Rovara's own rerun of the tests the builder found and ran ended, for a task that had no selected checks: `verified` (every command passed), `partly` (some did), `failed` (none did) or `none` (the builder ran
 * no test command Rovara recognised, so the change was reviewed only: the one case a task is "Not verified"). Exit codes only, so it holds for any language.
 */
export type AgentRerunOutcome = "verified" | "partly" | "failed" | "none";
export type AgentRerunVerification = {
    reviewOnly?: boolean | undefined;
    agentRerun?: ReadonlyArray<{
        command: string;
        status: string;
    }> | undefined;
} | undefined;
export declare function agentRerunOutcome(verification: AgentRerunVerification): AgentRerunOutcome;
/**
 * The one sentence that says what Rovara's rerun of the builder's own tests showed, or undefined when it reran none (`none`: the caller says "Not verified"). `inert` makes each command safe for the surface that prints it.
 * "Checked by rerunning the tests Rovara found and ran: <commands>" is the wording the owner chose for a full pass.
 */
export declare function agentRerunSentence(verification: AgentRerunVerification, inert?: (command: string) => string): string | undefined;
export declare const WorkflowPathSchema: z.ZodEnum<{
    QUICK: "QUICK";
    FULL: "FULL";
}>;
/** The definition versions a stored snapshot may have: Rovara Code v1 (today's engine) and v2. */
export declare const WORKFLOW_DEFINITION_VERSIONS: readonly ["1.0.0", "1.1.0"];
export type WorkflowDefinitionVersion = (typeof WORKFLOW_DEFINITION_VERSIONS)[number];
export declare const WorkflowReviewPhaseSchema: z.ZodEnum<{
    REQUIREMENTS: "REQUIREMENTS";
    DESIGN: "DESIGN";
    IMPLEMENTATION_PLAN: "IMPLEMENTATION_PLAN";
}>;
export declare const WorkflowCanvasLineageSchema: z.ZodObject<{
    key: z.ZodString;
    stage: z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        MERGED: "MERGED";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
        REVIEW: "REVIEW";
        CLOSED: "CLOSED";
        PLAN_REVIEW: "PLAN_REVIEW";
        VERIFY: "VERIFY";
        PULL_REQUEST: "PULL_REQUEST";
        WAIT_FOR_MERGE: "WAIT_FOR_MERGE";
    }>;
    workflowRevision: z.ZodNumber;
    artifactId: z.ZodString;
    artifactRef: z.ZodString;
    artifactDigest: z.ZodString;
    state: z.ZodEnum<{
        PREPARED: "PREPARED";
        CREATE_OUTCOME_UNKNOWN: "CREATE_OUTCOME_UNKNOWN";
        CREATE_FAILED: "CREATE_FAILED";
        CREATED: "CREATED";
    }>;
    canvasId: z.ZodOptional<z.ZodString>;
    permalink: z.ZodOptional<z.ZodString>;
    createdAt: z.ZodString;
    errorCategory: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const WorkflowCanvasCloseoutSchema: z.ZodObject<{
    status: z.ZodEnum<{
        COMPLETE: "COMPLETE";
        ARCHIVE_PENDING: "ARCHIVE_PENDING";
    }>;
    terminalState: z.ZodEnum<{
        MERGED: "MERGED";
        CANCELLED: "CANCELLED";
        CLOSED: "CLOSED";
    }>;
    manifestDigest: z.ZodString;
    manifestRef: z.ZodString;
    preparedAt: z.ZodString;
    completedAt: z.ZodOptional<z.ZodString>;
    canvases: z.ZodArray<z.ZodObject<{
        lineageKey: z.ZodString;
        canvasId: z.ZodString;
        status: z.ZodEnum<{
            UNKNOWN: "UNKNOWN";
            DELETED: "DELETED";
            PENDING: "PENDING";
        }>;
        attempts: z.ZodNumber;
        attemptedAt: z.ZodOptional<z.ZodString>;
        errorCategory: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const WorkflowCanvasCloseoutAttemptSchema: z.ZodObject<{
    status: z.ZodLiteral<"ARCHIVE_PENDING">;
    workflowRevision: z.ZodNumber;
    terminalState: z.ZodEnum<{
        MERGED: "MERGED";
        CANCELLED: "CANCELLED";
        CLOSED: "CLOSED";
    }>;
    reason: z.ZodEnum<{
        canvas_artifact_binding_failed: "canvas_artifact_binding_failed";
        canvas_lineage_unresolved: "canvas_lineage_unresolved";
        manifest_binding_changed: "manifest_binding_changed";
        manifest_integrity_failed: "manifest_integrity_failed";
        artifact_unavailable: "artifact_unavailable";
        artifact_digest_mismatch: "artifact_digest_mismatch";
        manifest_write_failed: "manifest_write_failed";
        manifest_pointer_write_failed: "manifest_pointer_write_failed";
        manifest_unavailable: "manifest_unavailable";
        attempt_checkpoint_failed: "attempt_checkpoint_failed";
        outcome_checkpoint_failed: "outcome_checkpoint_failed";
        closeout_attempt_write_failed: "closeout_attempt_write_failed";
        manifest_preparation_pending: "manifest_preparation_pending";
    }>;
    attempts: z.ZodNumber;
    updatedAt: z.ZodString;
    candidateManifestDigest: z.ZodOptional<z.ZodString>;
    candidateManifestRef: z.ZodOptional<z.ZodString>;
    candidatePreparedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** Each repository's base commit: the workflow's pinned reviewBase, a task's prepared base, a worker's workflowBase. */
export declare const WorkflowReviewBaseSchema: z.ZodArray<z.ZodObject<{
    repositoryId: z.ZodString;
    baseCommitSha: z.ZodString;
}, z.core.$strict>>;
export declare const PROGRAM_ROUNDS_MAX = 100;
/** Why pushing a fix to a pull request failed: its head moved on GitHub, GitHub refused it, or the worker cannot push a reviewed fix. */
/** What the worker says when a conflict round's tree would drop what the base branch brought (Plan 6 Task 17): the cause `BASE_CHANGES_DROPPED` is told from it. */
export declare const WORKFLOW_FIX_DROPS_BASE_CHANGES = "the fix would drop changes the base branch made";
export declare const WORKFLOW_PULL_REQUEST_UPDATE_CAUSES: readonly ["HEAD_MOVED", "PUSH_REFUSED", "WORKER_OUTDATED", "BASE_CHANGES_DROPPED"];
export declare const WorkflowPullRequestUpdateFailureSchema: z.ZodObject<{
    numbers: z.ZodArray<z.ZodNumber>;
    cause: z.ZodOptional<z.ZodEnum<{
        HEAD_MOVED: "HEAD_MOVED";
        PUSH_REFUSED: "PUSH_REFUSED";
        WORKER_OUTDATED: "WORKER_OUTDATED";
        BASE_CHANGES_DROPPED: "BASE_CHANGES_DROPPED";
    }>>;
}, z.core.$strict>;
/** The task snapshot's storage budget for its workflow metadata (the feedback, canvas and dependency records), in bytes of JSON. */
export declare const WORKFLOW_METADATA_BUDGET_BYTES = 262144;
/** The bytes of JSON the metadata of a workflow takes against `WORKFLOW_METADATA_BUDGET_BYTES`. One definition, so a writer can measure a record before adding it. */
export declare function workflowMetadataBytes(workflow: {
    [K in "feedbackReview" | "feedbackDecisions" | "feedbackDispatchApproval" | "feedbackNotes" | "feedbackReviewHistory" | "feedbackShown" | "feedbackThreadObservations" | "verificationRetries" | "canvasLineage" | "canvasCloseout" | "canvasCloseoutAttempt" | "workflowDependenciesApproval" | "workflowDependenciesOperationId" | "workflowDependenciesProgress"]?: unknown;
}): number;
export declare const WorkflowSnapshotShapeSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    definitionId: z.ZodLiteral<"agentx-task-to-pr">;
    definitionVersion: z.ZodEnum<{
        "1.0.0": "1.0.0";
        "1.1.0": "1.1.0";
    }>;
    taskId: z.ZodString;
    ownerId: z.ZodString;
    path: z.ZodDefault<z.ZodEnum<{
        QUICK: "QUICK";
        FULL: "FULL";
    }>>;
    reviewPhase: z.ZodOptional<z.ZodEnum<{
        REQUIREMENTS: "REQUIREMENTS";
        DESIGN: "DESIGN";
        IMPLEMENTATION_PLAN: "IMPLEMENTATION_PLAN";
    }>>;
    revision: z.ZodNumber;
    stage: z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        MERGED: "MERGED";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
        REVIEW: "REVIEW";
        CLOSED: "CLOSED";
        PLAN_REVIEW: "PLAN_REVIEW";
        VERIFY: "VERIFY";
        PULL_REQUEST: "PULL_REQUEST";
        WAIT_FOR_MERGE: "WAIT_FOR_MERGE";
    }>;
    state: z.ZodEnum<{
        BLOCKED: "BLOCKED";
        RUNNING: "RUNNING";
        COMPLETE: "COMPLETE";
        READY: "READY";
        WAITING: "WAITING";
    }>;
    blockReason: z.ZodOptional<z.ZodString>;
    stop: z.ZodOptional<z.ZodObject<{
        limit: z.ZodString;
        overMicros: z.ZodOptional<z.ZodNumber>;
        spentMicros: z.ZodOptional<z.ZodNumber>;
        limitMicros: z.ZodOptional<z.ZodNumber>;
        nextMicros: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>;
    blockStop: z.ZodOptional<z.ZodObject<{
        reason: z.ZodString;
        stop: z.ZodType<import("./typed-stop.js").TypedStop, unknown, z.core.$ZodTypeInternals<import("./typed-stop.js").TypedStop, unknown>>;
    }, z.core.$strip>>;
    reviewStarts: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        sameChange: z.ZodNumber;
        total: z.ZodNumber;
    }, z.core.$strict>>;
    regressedChecks: z.ZodOptional<z.ZodArray<z.ZodString>>;
    testChanges: z.ZodOptional<z.ZodObject<{
        turnGiven: z.ZodBoolean;
        turn: z.ZodOptional<z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            change: z.ZodEnum<{
                remove: "remove";
                update: "update";
                skip: "skip";
            }>;
            stated: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        candidateDigest: z.ZodOptional<z.ZodString>;
        basis: z.ZodOptional<z.ZodEnum<{
            plan: "plan";
            request: "request";
        }>>;
        planned: z.ZodOptional<z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            change: z.ZodEnum<{
                remove: "remove";
                update: "update";
                skip: "skip";
            }>;
            reason: z.ZodString;
        }, z.core.$strict>>>;
        asked: z.ZodOptional<z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            change: z.ZodEnum<{
                remove: "remove";
                update: "update";
                skip: "skip";
            }>;
            stated: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        unacceptable: z.ZodOptional<z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            change: z.ZodEnum<{
                remove: "remove";
                update: "update";
                skip: "skip";
            }>;
            stated: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        accepted: z.ZodOptional<z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            change: z.ZodEnum<{
                remove: "remove";
                update: "update";
                skip: "skip";
            }>;
            why: z.ZodString;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    loginBypass: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        files: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            kind: z.ZodEnum<{
                auth_skip_flag: "auth_skip_flag";
                dev_sign_in_route: "dev_sign_in_route";
                session_signing_import: "session_signing_import";
                session_helper_file: "session_helper_file";
                stand_in_switch: "stand_in_switch";
            }>;
        }, z.core.$strict>>;
        turnGiven: z.ZodBoolean;
    }, z.core.$strict>>;
    flakyOnChange: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        count: z.ZodNumber;
        ids: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    testStrength: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        status: z.ZodEnum<{
            skipped: "skipped";
            not_run: "not_run";
            ran: "ran";
        }>;
        sentence: z.ZodString;
        triggers: z.ZodArray<z.ZodEnum<{
            always: "always";
            risky_area: "risky_area";
            rated_high_risk: "rated_high_risk";
            new_logic_few_tests: "new_logic_few_tests";
        }>>;
        caught: z.ZodNumber;
        counted: z.ZodNumber;
        survivors: z.ZodArray<z.ZodString>;
        extraTurn: z.ZodBoolean;
    }, z.core.$strict>>;
    noChangeFindings: z.ZodOptional<z.ZodObject<{
        commands: z.ZodArray<z.ZodObject<{
            command: z.ZodString;
            output: z.ZodOptional<z.ZodString>;
            failed: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strip>>;
        omitted: z.ZodOptional<z.ZodNumber>;
        conclusion: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    outcome: z.ZodOptional<z.ZodEnum<{
        MERGED: "MERGED";
        CLOSED: "CLOSED";
        CHANGES_REQUESTED: "CHANGES_REQUESTED";
        ANSWERED: "ANSWERED";
        PASSED: "PASSED";
        SKIPPED: "SKIPPED";
        REJECTED: "REJECTED";
    }>>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    artifacts: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        type: z.ZodEnum<{
            plan: "plan";
            answer: "answer";
            design: "design";
            requirements: "requirements";
            test_plan: "test_plan";
            review_report: "review_report";
        }>;
        version: z.ZodNumber;
        sha256: z.ZodString;
        producer: z.ZodString;
        objectKey: z.ZodString;
        createdAt: z.ZodString;
        format: z.ZodOptional<z.ZodEnum<{
            markdown: "markdown";
            structured: "structured";
        }>>;
        evidence: z.ZodOptional<z.ZodObject<{
            objectKey: z.ZodString;
            sha256: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strip>>;
    decisions: z.ZodArray<z.ZodObject<{
        requestId: z.ZodString;
        workflowRevision: z.ZodNumber;
        decision: z.ZodEnum<{
            REQUEST_CHANGES: "REQUEST_CHANGES";
            APPROVE: "APPROVE";
            REJECT: "REJECT";
            SKIP: "SKIP";
        }>;
        actorId: z.ZodString;
        actorRole: z.ZodEnum<{
            TASK_OWNER: "TASK_OWNER";
            PROJECT_ADMIN: "PROJECT_ADMIN";
            AGENTX: "AGENTX";
        }>;
        reason: z.ZodString;
        artifactDigest: z.ZodOptional<z.ZodString>;
        workBreakdownDigest: z.ZodOptional<z.ZodString>;
        selectedOptionalCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        source: z.ZodOptional<z.ZodEnum<{
            FINDINGS: "FINDINGS";
            GATE: "GATE";
            SEND_BACK: "SEND_BACK";
            AUTO_FIX: "AUTO_FIX";
            AUTO_RETRY: "AUTO_RETRY";
        }>>;
        auto: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                IMPLEMENT: "IMPLEMENT";
                PLAN: "PLAN";
                REVIEW: "REVIEW";
                VERIFY: "VERIFY";
            }>;
            candidateDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        answerOverrides: z.ZodOptional<z.ZodArray<z.ZodObject<{
            decisionId: z.ZodString;
            optionId: z.ZodString;
        }, z.core.$strict>>>;
        commentsIncluded: z.ZodOptional<z.ZodNumber>;
        via: z.ZodOptional<z.ZodLiteral<"PAGE">>;
        trustedCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        closedAs: z.ZodOptional<z.ZodLiteral<"ANSWERED">>;
        at: z.ZodString;
    }, z.core.$strict>>;
    checkPolicy: z.ZodOptional<z.ZodObject<{
        required: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            kind: z.ZodOptional<z.ZodEnum<{
                other: "other";
                build: "build";
                security: "security";
                test: "test";
                lint: "lint";
                typecheck: "typecheck";
                migration: "migration";
                smoke: "smoke";
            }>>;
        }, z.core.$strict>>;
        optional: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            kind: z.ZodOptional<z.ZodEnum<{
                other: "other";
                build: "build";
                security: "security";
                test: "test";
                lint: "lint";
                typecheck: "typecheck";
                migration: "migration";
                smoke: "smoke";
            }>>;
        }, z.core.$strict>>;
        selectedOptionalIds: z.ZodArray<z.ZodString>;
        proposed: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            kind: z.ZodOptional<z.ZodEnum<{
                other: "other";
                build: "build";
                security: "security";
                test: "test";
                lint: "lint";
                typecheck: "typecheck";
                migration: "migration";
                smoke: "smoke";
            }>>;
        }, z.core.$strict>>>;
        selectedProposedIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        proposalNote: z.ZodOptional<z.ZodString>;
        noneReason: z.ZodOptional<z.ZodString>;
        doubted: z.ZodOptional<z.ZodArray<z.ZodObject<{
            checkId: z.ZodString;
            label: z.ZodString;
            text: z.ZodString;
            claimId: z.ZodOptional<z.ZodString>;
            type: z.ZodOptional<z.ZodEnum<{
                cannot_prove: "cannot_prove";
                broken: "broken";
            }>>;
            claimIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>>;
        disputed: z.ZodOptional<z.ZodArray<z.ZodObject<{
            checkId: z.ZodString;
            reason: z.ZodString;
        }, z.core.$strict>>>;
        trustedDoubtedIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    e2e: z.ZodOptional<z.ZodObject<{
        contractDigest: z.ZodString;
        policyDigest: z.ZodString;
        bundleDigest: z.ZodString;
        executionPlanDigest: z.ZodString;
        required: z.ZodBoolean;
        currentRoundId: z.ZodOptional<z.ZodString>;
        currentGroupRunIds: z.ZodArray<z.ZodString>;
        resultRefs: z.ZodArray<z.ZodString>;
        qualifiedRound: z.ZodOptional<z.ZodObject<{
            candidateDigest: z.ZodString;
            contractDigest: z.ZodString;
            policyDigest: z.ZodString;
            bundleDigest: z.ZodString;
            executionPlanDigest: z.ZodString;
            roundId: z.ZodString;
            groupRunIds: z.ZodArray<z.ZodString>;
            admissionSha256: z.ZodString;
            evidenceSha256: z.ZodString;
        }, z.core.$strict>>;
        failedRound: z.ZodOptional<z.ZodObject<{
            status: z.ZodLiteral<"FAILED">;
            candidateDigest: z.ZodString;
            roundId: z.ZodString;
            groupRunIds: z.ZodArray<z.ZodString>;
            admissionSha256: z.ZodString;
            evidenceSha256: z.ZodString;
        }, z.core.$strict>>;
        displayRef: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            key: z.ZodString;
            sha256: z.ZodString;
            byteLength: z.ZodNumber;
            candidateDigest: z.ZodString;
            roundId: z.ZodString;
            groupRunIds: z.ZodArray<z.ZodString>;
            admissionSha256: z.ZodString;
            evidenceSha256: z.ZodString;
        }, z.core.$strict>>;
        applicationSelection: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodLiteral<"e2e-application-selection/v1">;
            intentDigest: z.ZodString;
            planDigest: z.ZodString;
            semanticApproval: z.ZodObject<{
                artifactId: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>;
            setupApproval: z.ZodObject<{
                artifactId: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>;
            applicationApprovalBindingDigest: z.ZodNullable<z.ZodString>;
            applicationExecutionPlanDigest: z.ZodString;
            applicationBundleDigest: z.ZodString;
            executableTargetIds: z.ZodArray<z.ZodString>;
            unavailableCriteria: z.ZodArray<z.ZodObject<{
                criterionId: z.ZodString;
                reason: z.ZodString;
            }, z.core.$strict>>;
            runtimeRows: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    api: "api";
                    web: "web";
                }>;
                profileId: z.ZodString;
                runtimeCatalogId: z.ZodString;
                catalogRevision: z.ZodNumber;
                generation: z.ZodNumber;
                bindingDigest: z.ZodString;
                capabilityDigest: z.ZodString;
                expiresAt: z.ZodString;
            }, z.core.$strict>>;
            accountRefs: z.ZodDefault<z.ZodArray<z.ZodObject<{
                applicationId: z.ZodString;
                profileId: z.ZodString;
                revision: z.ZodNumber;
                definitionDigest: z.ZodString;
            }, z.core.$strict>>>;
            evaluatedAt: z.ZodString;
        }, z.core.$strict>>;
        applicationReapprovals: z.ZodOptional<z.ZodArray<z.ZodObject<{
            requestId: z.ZodString;
            actorId: z.ZodString;
            reason: z.ZodString;
            at: z.ZodString;
            previous: z.ZodObject<{
                selectionDigest: z.ZodString;
                intentDigest: z.ZodString;
                executableTargetIds: z.ZodArray<z.ZodString>;
                runtimeRowsDigest: z.ZodString;
            }, z.core.$strict>;
            current: z.ZodObject<{
                selectionDigest: z.ZodString;
                intentDigest: z.ZodString;
                executableTargetIds: z.ZodArray<z.ZodString>;
                runtimeRowsDigest: z.ZodString;
            }, z.core.$strict>;
            accounts: z.ZodOptional<z.ZodArray<z.ZodObject<{
                applicationId: z.ZodString;
                profileId: z.ZodString;
                from: z.ZodNullable<z.ZodNumber>;
                to: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>>>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    verificationRetries: z.ZodOptional<z.ZodArray<z.ZodObject<{
        requestId: z.ZodString;
        actorId: z.ZodString;
        selectedOptionalCheckIds: z.ZodArray<z.ZodString>;
        selectedProposedCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        at: z.ZodString;
    }, z.core.$strict>>>;
    candidate: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commitSha: z.ZodString;
            treeSha: z.ZodString;
            baseCommitSha: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        digest: z.ZodString;
    }, z.core.$strict>>;
    reviewBase: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        baseCommitSha: z.ZodString;
    }, z.core.$strict>>>;
    verification: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        producer: z.ZodString;
        environmentId: z.ZodString;
        recordedAt: z.ZodString;
        results: z.ZodArray<z.ZodObject<{
            checkId: z.ZodString;
            status: z.ZodEnum<{
                FAILED: "FAILED";
                UNKNOWN: "UNKNOWN";
                PASS: "PASS";
            }>;
            programNotFound: z.ZodOptional<z.ZodLiteral<true>>;
            broken: z.ZodOptional<z.ZodLiteral<true>>;
            neverStarted: z.ZodOptional<z.ZodLiteral<true>>;
            alreadyFailing: z.ZodOptional<z.ZodLiteral<true>>;
            reason: z.ZodOptional<z.ZodString>;
            missingSecrets: z.ZodOptional<z.ZodArray<z.ZodString>>;
            outputTail: z.ZodOptional<z.ZodString>;
            madeByRovara: z.ZodOptional<z.ZodLiteral<true>>;
            proofNote: z.ZodOptional<z.ZodString>;
            docsFake: z.ZodOptional<z.ZodString>;
            testsRan: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        reviewOnly: z.ZodOptional<z.ZodBoolean>;
        agentRerun: z.ZodOptional<z.ZodArray<z.ZodObject<{
            command: z.ZodString;
            status: z.ZodEnum<{
                FAILED: "FAILED";
                UNKNOWN: "UNKNOWN";
                PASS: "PASS";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    reviews: z.ZodOptional<z.ZodArray<z.ZodObject<{
        operationId: z.ZodString;
        candidateDigest: z.ZodString;
        role: z.ZodEnum<{
            CRITIC: "CRITIC";
            SECURITY: "SECURITY";
        }>;
        provider: z.ZodString;
        version: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASS: "PASS";
            INTERRUPTED: "INTERRUPTED";
            FINDINGS: "FINDINGS";
        }>;
        failureReason: z.ZodOptional<z.ZodEnum<{
            TIMEOUT: "TIMEOUT";
            RESPONSE_MISSING: "RESPONSE_MISSING";
            RESPONSE_TOO_LARGE: "RESPONSE_TOO_LARGE";
            INVALID_JSON: "INVALID_JSON";
            INVALID_SHAPE: "INVALID_SHAPE";
            INTERRUPTED: "INTERRUPTED";
            CANDIDATE_CHANGED: "CANDIDATE_CHANGED";
            SESSION_FAILED: "SESSION_FAILED";
            USAGE_UNAVAILABLE: "USAGE_UNAVAILABLE";
            BASE_UNAVAILABLE: "BASE_UNAVAILABLE";
            DIFF_UNAVAILABLE: "DIFF_UNAVAILABLE";
        }>>;
        findings: z.ZodPreprocess<z.ZodArray<z.ZodPreprocess<z.ZodObject<{
            text: z.ZodString;
            origin: z.ZodEnum<{
                INTRODUCED: "INTRODUCED";
                PRE_EXISTING: "PRE_EXISTING";
            }>;
            severity: z.ZodOptional<z.ZodEnum<{
                HIGH: "HIGH";
                MEDIUM: "MEDIUM";
                LOW: "LOW";
            }>>;
            file: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            advisory: z.ZodOptional<z.ZodBoolean>;
            blocking: z.ZodOptional<z.ZodBoolean>;
            scale: z.ZodOptional<z.ZodEnum<{
                must_fix: "must_fix";
                should_fix: "should_fix";
                note: "note";
            }>>;
            kind: z.ZodOptional<z.ZodEnum<{
                security: "security";
                secret: "secret";
                dangerous_file: "dangerous_file";
                robustness: "robustness";
                quality: "quality";
                outside_tier: "outside_tier";
            }>>;
        }, z.core.$strict>, unknown>>, unknown>;
        readOnly: z.ZodLiteral<true>;
        recordedAt: z.ZodString;
        usageUnrecorded: z.ZodOptional<z.ZodLiteral<true>>;
        partialDiff: z.ZodOptional<z.ZodLiteral<true>>;
        risk: z.ZodOptional<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        earlier: z.ZodOptional<z.ZodArray<z.ZodObject<{
            n: z.ZodNumber;
            status: z.ZodEnum<{
                fixed: "fixed";
                not_fixed: "not_fixed";
            }>;
            evidence: z.ZodString;
        }, z.core.$strict>>>;
        modelFailure: z.ZodOptional<z.ZodString>;
        reviewGate: z.ZodOptional<z.ZodLiteral<"v1">>;
    }, z.core.$strict>>>;
    acceptedFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
        candidateDigest: z.ZodString;
        role: z.ZodEnum<{
            CRITIC: "CRITIC";
            SECURITY: "SECURITY";
        }>;
        fingerprint: z.ZodString;
        text: z.ZodString;
        reason: z.ZodString;
        actorId: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>>;
    pullRequests: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        url: z.ZodString;
        headSha: z.ZodOptional<z.ZodString>;
        headTreeSha: z.ZodOptional<z.ZodString>;
        candidateDigest: z.ZodString;
        required: z.ZodBoolean;
        state: z.ZodEnum<{
            UNKNOWN: "UNKNOWN";
            MERGED: "MERGED";
            OPEN: "OPEN";
            CLOSED: "CLOSED";
        }>;
        observedAt: z.ZodOptional<z.ZodString>;
        syncedFrom: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    pullRequestUpdatedAt: z.ZodOptional<z.ZodString>;
    pullRequestUpdateFailure: z.ZodOptional<z.ZodObject<{
        numbers: z.ZodArray<z.ZodNumber>;
        cause: z.ZodOptional<z.ZodEnum<{
            HEAD_MOVED: "HEAD_MOVED";
            PUSH_REFUSED: "PUSH_REFUSED";
            WORKER_OUTDATED: "WORKER_OUTDATED";
            BASE_CHANGES_DROPPED: "BASE_CHANGES_DROPPED";
        }>>;
    }, z.core.$strict>>;
    feedbackReview: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
        status: z.ZodLiteral<"COLLECTING">;
        bundleRefs: z.ZodArray<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            taskId: z.ZodString;
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            headSha: z.ZodString;
            headTreeSha: z.ZodOptional<z.ZodString>;
            candidateDigest: z.ZodString;
            commentSetDigest: z.ZodString;
            producer: z.ZodString;
            version: z.ZodString;
            recordedAt: z.ZodString;
            comments: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                threadId: z.ZodOptional<z.ZodString>;
                kind: z.ZodEnum<{
                    REVIEW: "REVIEW";
                    REVIEW_COMMENT: "REVIEW_COMMENT";
                    DISCUSSION: "DISCUSSION";
                }>;
                url: z.ZodString;
                author: z.ZodString;
                updatedAt: z.ZodString;
                bodyDigest: z.ZodString;
                bodyBytes: z.ZodNumber;
                path: z.ZodOptional<z.ZodString>;
                line: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            sha256: z.ZodString;
            objectKey: z.ZodString;
        }, z.core.$strict>>;
        threadObservations: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            threadId: z.ZodString;
            resolved: z.ZodBoolean;
            comments: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                updatedAt: z.ZodString;
                bodyDigest: z.ZodString;
            }, z.core.$strict>>;
            eligibleCommentIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        reviewRef: z.ZodOptional<z.ZodUndefined>;
    }, z.core.$strict>, z.ZodObject<{
        bundleRefs: z.ZodArray<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            taskId: z.ZodString;
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            headSha: z.ZodString;
            headTreeSha: z.ZodOptional<z.ZodString>;
            candidateDigest: z.ZodString;
            commentSetDigest: z.ZodString;
            producer: z.ZodString;
            version: z.ZodString;
            recordedAt: z.ZodString;
            comments: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                threadId: z.ZodOptional<z.ZodString>;
                kind: z.ZodEnum<{
                    REVIEW: "REVIEW";
                    REVIEW_COMMENT: "REVIEW_COMMENT";
                    DISCUSSION: "DISCUSSION";
                }>;
                url: z.ZodString;
                author: z.ZodString;
                updatedAt: z.ZodString;
                bodyDigest: z.ZodString;
                bodyBytes: z.ZodNumber;
                path: z.ZodOptional<z.ZodString>;
                line: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            sha256: z.ZodString;
            objectKey: z.ZodString;
        }, z.core.$strict>>;
        reviewRef: z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            taskId: z.ZodString;
            workflowRevision: z.ZodNumber;
            operationMode: z.ZodLiteral<"FEEDBACK_REVIEW">;
            qualification: z.ZodLiteral<"AI_GENERATED_ADVISORY">;
            proposalDigest: z.ZodString;
            taskRequirementsDigest: z.ZodString;
            candidateBindings: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                number: z.ZodNumber;
                headSha: z.ZodString;
                candidateDigest: z.ZodString;
                commentSetDigest: z.ZodString;
                bundleDigest: z.ZodString;
            }, z.core.$strict>>;
            operationId: z.ZodString;
            provider: z.ZodString;
            version: z.ZodString;
            status: z.ZodEnum<{
                FAILED: "FAILED";
                UNKNOWN: "UNKNOWN";
                BLOCKED: "BLOCKED";
                INTERRUPTED: "INTERRUPTED";
                COMPLETE: "COMPLETE";
            }>;
            blockReason: z.ZodOptional<z.ZodString>;
            bundleDigests: z.ZodArray<z.ZodString>;
            findingRefs: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                bundleDigest: z.ZodString;
                commentIds: z.ZodArray<z.ZodString>;
                priority: z.ZodEnum<{
                    MUST_FIX: "MUST_FIX";
                    SHOULD_FIX: "SHOULD_FIX";
                    OPTIONAL: "OPTIONAL";
                }>;
                assessment: z.ZodEnum<{
                    ACTIONABLE: "ACTIONABLE";
                    ALREADY_ADDRESSED: "ALREADY_ADDRESSED";
                    STALE: "STALE";
                    TECHNICALLY_INCORRECT: "TECHNICALLY_INCORRECT";
                    OUT_OF_SCOPE: "OUT_OF_SCOPE";
                    CONFLICTING: "CONFLICTING";
                    NEEDS_OWNER_DECISION: "NEEDS_OWNER_DECISION";
                }>;
                recommended: z.ZodBoolean;
            }, z.core.$strict>>;
            recordedAt: z.ZodString;
            sha256: z.ZodString;
            objectKey: z.ZodString;
        }, z.core.$strict>;
        status: z.ZodEnum<{
            PENDING: "PENDING";
            APPROVED: "APPROVED";
            CHANGES_REQUESTED: "CHANGES_REQUESTED";
            DISMISSED: "DISMISSED";
        }>;
        threadObservations: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            threadId: z.ZodString;
            resolved: z.ZodBoolean;
            comments: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                updatedAt: z.ZodString;
                bodyDigest: z.ZodString;
            }, z.core.$strict>>;
            eligibleCommentIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>>;
    }, z.core.$strict>]>>;
    feedbackThreadObservations: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        threadId: z.ZodString;
        resolved: z.ZodBoolean;
        comments: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            updatedAt: z.ZodString;
            bodyDigest: z.ZodString;
        }, z.core.$strict>>;
        eligibleCommentIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>>;
    feedbackReviewHistory: z.ZodOptional<z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        taskId: z.ZodString;
        workflowRevision: z.ZodNumber;
        operationMode: z.ZodLiteral<"FEEDBACK_REVIEW">;
        qualification: z.ZodLiteral<"AI_GENERATED_ADVISORY">;
        proposalDigest: z.ZodString;
        taskRequirementsDigest: z.ZodString;
        candidateBindings: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            headSha: z.ZodString;
            candidateDigest: z.ZodString;
            commentSetDigest: z.ZodString;
            bundleDigest: z.ZodString;
        }, z.core.$strict>>;
        operationId: z.ZodString;
        provider: z.ZodString;
        version: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            BLOCKED: "BLOCKED";
            INTERRUPTED: "INTERRUPTED";
            COMPLETE: "COMPLETE";
        }>;
        blockReason: z.ZodOptional<z.ZodString>;
        bundleDigests: z.ZodArray<z.ZodString>;
        findingRefs: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            bundleDigest: z.ZodString;
            commentIds: z.ZodArray<z.ZodString>;
            priority: z.ZodEnum<{
                MUST_FIX: "MUST_FIX";
                SHOULD_FIX: "SHOULD_FIX";
                OPTIONAL: "OPTIONAL";
            }>;
            assessment: z.ZodEnum<{
                ACTIONABLE: "ACTIONABLE";
                ALREADY_ADDRESSED: "ALREADY_ADDRESSED";
                STALE: "STALE";
                TECHNICALLY_INCORRECT: "TECHNICALLY_INCORRECT";
                OUT_OF_SCOPE: "OUT_OF_SCOPE";
                CONFLICTING: "CONFLICTING";
                NEEDS_OWNER_DECISION: "NEEDS_OWNER_DECISION";
            }>;
            recommended: z.ZodBoolean;
        }, z.core.$strict>>;
        recordedAt: z.ZodString;
        sha256: z.ZodString;
        objectKey: z.ZodString;
    }, z.core.$strict>>>;
    feedbackDecisions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        requestId: z.ZodString;
        workflowRevision: z.ZodNumber;
        decision: z.ZodEnum<{
            REQUEST_CHANGES: "REQUEST_CHANGES";
            DISMISS: "DISMISS";
            APPROVE: "APPROVE";
        }>;
        actorId: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"rovara">]>;
        actorRole: z.ZodEnum<{
            TASK_OWNER: "TASK_OWNER";
            ROVARA_AUTONOMY: "ROVARA_AUTONOMY";
        }>;
        reviewDigest: z.ZodString;
        proposalDigest: z.ZodString;
        bundleDigests: z.ZodArray<z.ZodString>;
        selectedFindingIds: z.ZodArray<z.ZodString>;
        selectedCommentIds: z.ZodArray<z.ZodString>;
        candidates: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            headSha: z.ZodString;
            candidateDigest: z.ZodString;
            commentSetDigest: z.ZodString;
            bundleDigest: z.ZodString;
        }, z.core.$strict>>;
        ownerNote: z.ZodOptional<z.ZodString>;
        at: z.ZodString;
        autonomy: z.ZodOptional<z.ZodObject<{
            level: z.ZodEnum<{
                prepare: "prepare";
                run: "run";
            }>;
            recipeDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        ciFailures: z.ZodOptional<z.ZodObject<{
            checks: z.ZodArray<z.ZodString>;
            digest: z.ZodString;
            evidenceRevision: z.ZodNumber;
        }, z.core.$strict>>;
        decidedByYou: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>>;
    feedbackDispatchApproval: z.ZodOptional<z.ZodObject<{
        taskId: z.ZodString;
        requestId: z.ZodString;
        ownerId: z.ZodString;
        decisionWorkflowRevision: z.ZodNumber;
        activeWorkflowRevision: z.ZodNumber;
        reviewDigest: z.ZodString;
        proposalDigest: z.ZodString;
        bundleDigests: z.ZodArray<z.ZodString>;
        candidateDigest: z.ZodString;
        selectedFindingIds: z.ZodArray<z.ZodString>;
        selectedCommentIds: z.ZodArray<z.ZodString>;
        autonomy: z.ZodOptional<z.ZodObject<{
            level: z.ZodEnum<{
                prepare: "prepare";
                run: "run";
            }>;
            recipeDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        ciFailuresDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    feedbackCiFailures: z.ZodOptional<z.ZodObject<{
        checks: z.ZodArray<z.ZodString>;
        digest: z.ZodString;
        evidenceRevision: z.ZodNumber;
    }, z.core.$strict>>;
    feedbackNotes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        requestId: z.ZodString;
        actorId: z.ZodString;
        source: z.ZodEnum<{
            THREAD_REPLY: "THREAD_REPLY";
            REQUEST_CHANGES: "REQUEST_CHANGES";
            DISMISS: "DISMISS";
        }>;
        sourceId: z.ZodString;
        text: z.ZodString;
        at: z.ZodString;
        slack: z.ZodOptional<z.ZodObject<{
            teamId: z.ZodString;
            channelId: z.ZodString;
            threadTs: z.ZodString;
            userId: z.ZodString;
            messageTs: z.ZodString;
            eventId: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    feedbackShown: z.ZodOptional<z.ZodObject<{
        rounds: z.ZodArray<z.ZodObject<{
            at: z.ZodString;
            pulls: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                number: z.ZodNumber;
                comments: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    at: z.ZodNumber;
                    edited: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        incomplete: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    canvasLineage: z.ZodOptional<z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        stage: z.ZodEnum<{
            IMPLEMENT: "IMPLEMENT";
            MERGED: "MERGED";
            UNDERSTAND: "UNDERSTAND";
            PLAN: "PLAN";
            PLAN_CRITIQUE: "PLAN_CRITIQUE";
            REVIEW: "REVIEW";
            CLOSED: "CLOSED";
            PLAN_REVIEW: "PLAN_REVIEW";
            VERIFY: "VERIFY";
            PULL_REQUEST: "PULL_REQUEST";
            WAIT_FOR_MERGE: "WAIT_FOR_MERGE";
        }>;
        workflowRevision: z.ZodNumber;
        artifactId: z.ZodString;
        artifactRef: z.ZodString;
        artifactDigest: z.ZodString;
        state: z.ZodEnum<{
            PREPARED: "PREPARED";
            CREATE_OUTCOME_UNKNOWN: "CREATE_OUTCOME_UNKNOWN";
            CREATE_FAILED: "CREATE_FAILED";
            CREATED: "CREATED";
        }>;
        canvasId: z.ZodOptional<z.ZodString>;
        permalink: z.ZodOptional<z.ZodString>;
        createdAt: z.ZodString;
        errorCategory: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    canvasLineageVersion: z.ZodOptional<z.ZodNumber>;
    canvasCloseout: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            COMPLETE: "COMPLETE";
            ARCHIVE_PENDING: "ARCHIVE_PENDING";
        }>;
        terminalState: z.ZodEnum<{
            MERGED: "MERGED";
            CANCELLED: "CANCELLED";
            CLOSED: "CLOSED";
        }>;
        manifestDigest: z.ZodString;
        manifestRef: z.ZodString;
        preparedAt: z.ZodString;
        completedAt: z.ZodOptional<z.ZodString>;
        canvases: z.ZodArray<z.ZodObject<{
            lineageKey: z.ZodString;
            canvasId: z.ZodString;
            status: z.ZodEnum<{
                UNKNOWN: "UNKNOWN";
                DELETED: "DELETED";
                PENDING: "PENDING";
            }>;
            attempts: z.ZodNumber;
            attemptedAt: z.ZodOptional<z.ZodString>;
            errorCategory: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    canvasCloseoutAttempt: z.ZodOptional<z.ZodObject<{
        status: z.ZodLiteral<"ARCHIVE_PENDING">;
        workflowRevision: z.ZodNumber;
        terminalState: z.ZodEnum<{
            MERGED: "MERGED";
            CANCELLED: "CANCELLED";
            CLOSED: "CLOSED";
        }>;
        reason: z.ZodEnum<{
            canvas_artifact_binding_failed: "canvas_artifact_binding_failed";
            canvas_lineage_unresolved: "canvas_lineage_unresolved";
            manifest_binding_changed: "manifest_binding_changed";
            manifest_integrity_failed: "manifest_integrity_failed";
            artifact_unavailable: "artifact_unavailable";
            artifact_digest_mismatch: "artifact_digest_mismatch";
            manifest_write_failed: "manifest_write_failed";
            manifest_pointer_write_failed: "manifest_pointer_write_failed";
            manifest_unavailable: "manifest_unavailable";
            attempt_checkpoint_failed: "attempt_checkpoint_failed";
            outcome_checkpoint_failed: "outcome_checkpoint_failed";
            closeout_attempt_write_failed: "closeout_attempt_write_failed";
            manifest_preparation_pending: "manifest_preparation_pending";
        }>;
        attempts: z.ZodNumber;
        updatedAt: z.ZodString;
        candidateManifestDigest: z.ZodOptional<z.ZodString>;
        candidateManifestRef: z.ZodOptional<z.ZodString>;
        candidatePreparedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    workflowDependenciesApproval: z.ZodOptional<z.ZodObject<{
        artifactDigest: z.ZodString;
        graphDigest: z.ZodString;
        workflowRevision: z.ZodNumber;
        actorId: z.ZodString;
        runId: z.ZodString;
    }, z.core.$strict>>;
    workflowDependenciesOperationId: z.ZodOptional<z.ZodString>;
    workflowDependenciesProgress: z.ZodOptional<z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        graphDigest: z.ZodString;
        runId: z.ZodString;
        itemId: z.ZodString;
        sequence: z.ZodNumber;
        state: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            STARTED: "STARTED";
            IMPLEMENTED: "IMPLEMENTED";
        }>;
        operationId: z.ZodString;
        baseTreeSha: z.ZodString;
        candidateTreeSha: z.ZodOptional<z.ZodString>;
        integratedTreeSha: z.ZodOptional<z.ZodString>;
        at: z.ZodString;
        producer: z.ZodString;
    }, z.core.$strict>>>;
    program: z.ZodOptional<z.ZodObject<{
        steps: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            kind: z.ZodEnum<{
                check: "check";
                plan: "plan";
                plan_critic: "plan_critic";
                build: "build";
                review: "review";
                pull_request: "pull_request";
            }>;
            reviewers: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                code: "code";
                security: "security";
            }>>>;
            onFindings: z.ZodOptional<z.ZodObject<{
                backTo: z.ZodString;
                maxRounds: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    programStepId: z.ZodOptional<z.ZodString>;
    programRounds: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodNumber>>;
    earlierReview: z.ZodOptional<z.ZodObject<{
        findings: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                CRITIC: "CRITIC";
                SECURITY: "SECURITY";
            }>;
            text: z.ZodString;
            file: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    intent: z.ZodOptional<z.ZodObject<{
        rounds: z.ZodNumber;
        pathFrom: z.ZodEnum<{
            request: "request";
            understand: "understand";
            handoff: "handoff";
        }>;
        assessment: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"ready">;
            path: z.ZodEnum<{
                QUICK: "QUICK";
                FULL: "FULL";
            }>;
            restatement: z.ZodString;
            assumptions: z.ZodArray<z.ZodString>;
            design: z.ZodOptional<z.ZodObject<{
                needed: z.ZodBoolean;
                reasons: z.ZodArray<z.ZodEnum<{
                    auth: "auth";
                    money: "money";
                    infrastructure: "infrastructure";
                    new_api: "new_api";
                    api_change: "api_change";
                    data_model: "data_model";
                    cross_repo_or_service: "cross_repo_or_service";
                    new_dependency: "new_dependency";
                    pii: "pii";
                    small_change: "small_change";
                    bug_fix: "bug_fix";
                }>>;
                note: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"questions">;
            restatement: z.ZodString;
            questions: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                text: z.ZodString;
                options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                }, z.core.$strict>>>;
                recommended: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"answer">;
            restatement: z.ZodString;
            answer: z.ZodString;
            sources: z.ZodArray<z.ZodObject<{
                repository: z.ZodString;
                path: z.ZodString;
                line: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
        }, z.core.$strict>], "kind">>;
        answers: z.ZodArray<z.ZodObject<{
            round: z.ZodNumber;
            by: z.ZodObject<{
                actorId: z.ZodString;
                name: z.ZodString;
            }, z.core.$strict>;
            source: z.ZodEnum<{
                slack: "slack";
                linear: "linear";
                mcp: "mcp";
                cli: "cli";
                app: "app";
            }>;
            answers: z.ZodArray<z.ZodObject<{
                questionId: z.ZodString;
                optionId: z.ZodOptional<z.ZodString>;
                text: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                text: z.ZodString;
                options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                }, z.core.$strict>>>;
                recommended: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>>;
            at: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    critique: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            done: "done";
            stopped_at_limit: "stopped_at_limit";
        }>;
        sameModelAsPlanner: z.ZodOptional<z.ZodLiteral<true>>;
        limit: z.ZodOptional<z.ZodEnum<{
            other: "other";
            planning: "planning";
        }>>;
        notRevised: z.ZodOptional<z.ZodLiteral<true>>;
        critiques: z.ZodArray<z.ZodObject<{
            verdict: z.ZodEnum<{
                ok: "ok";
                revise: "revise";
            }>;
            points: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                severity: z.ZodEnum<{
                    blocking: "blocking";
                    note: "note";
                }>;
                text: z.ZodString;
                claimId: z.ZodOptional<z.ZodString>;
                checkId: z.ZodOptional<z.ZodString>;
                scale: z.ZodOptional<z.ZodEnum<{
                    must_fix: "must_fix";
                    should_fix: "should_fix";
                    note: "note";
                }>>;
                doubt: z.ZodOptional<z.ZodEnum<{
                    cannot_prove: "cannot_prove";
                    convention: "convention";
                    broken: "broken";
                }>>;
                claimIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                company: z.ZodPreprocess<z.ZodEnum<{
                    amazon: "amazon";
                    anthropic: "anthropic";
                    openai: "openai";
                    google: "google";
                    meta: "meta";
                    mistral: "mistral";
                    deepseek: "deepseek";
                    qwen: "qwen";
                    cohere: "cohere";
                    other: "other";
                }>, unknown>;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        revisions: z.ZodNumber;
    }, z.core.$strict>>;
    designReview: z.ZodOptional<z.ZodObject<{
        decidedBy: z.ZodEnum<{
            never: "never";
            person: "person";
            auto: "auto";
            always: "always";
            person_skip: "person_skip";
        }>;
        reasons: z.ZodArray<z.ZodEnum<{
            auth: "auth";
            money: "money";
            infrastructure: "infrastructure";
            new_api: "new_api";
            api_change: "api_change";
            data_model: "data_model";
            cross_repo_or_service: "cross_repo_or_service";
            new_dependency: "new_dependency";
            pii: "pii";
            small_change: "small_change";
            bug_fix: "bug_fix";
        }>>;
        note: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            not_run: "not_run";
            done: "done";
            estimating: "estimating";
            waiting_cost: "waiting_cost";
            running: "running";
            resolving: "resolving";
            waiting_answers: "waiting_answers";
            stopped_at_cap: "stopped_at_cap";
        }>;
        tier: z.ZodEnum<{
            light: "light";
            standard: "standard";
            thorough: "thorough";
        }>;
        estimateUsd: z.ZodOptional<z.ZodNumber>;
        spentUsd: z.ZodNumber;
        capUsd: z.ZodOptional<z.ZodNumber>;
        startedBy: z.ZodOptional<z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>>;
        skippedBy: z.ZodOptional<z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>>;
        fromQuick: z.ZodOptional<z.ZodLiteral<true>>;
        approvals: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"spend">;
            by: z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>;
            at: z.ZodString;
            approvedUsd: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"raise_cap">;
            by: z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>;
            at: z.ZodString;
            fromUsd: z.ZodNumber;
            capUsd: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"lower_tier">;
            by: z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>;
            at: z.ZodString;
            from: z.ZodEnum<{
                light: "light";
                standard: "standard";
                thorough: "thorough";
            }>;
            tier: z.ZodEnum<{
                light: "light";
                standard: "standard";
                thorough: "thorough";
            }>;
        }, z.core.$strict>], "kind">>>;
        rearms: z.ZodOptional<z.ZodNumber>;
        retries: z.ZodOptional<z.ZodNumber>;
        earlierReviews: z.ZodOptional<z.ZodArray<z.ZodObject<{
            sentBackBy: z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>;
            sentBackAt: z.ZodString;
            spentUsd: z.ZodNumber;
            rounds: z.ZodArray<z.ZodObject<{
                round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
                designDigest: z.ZodString;
                reviewers: z.ZodArray<z.ZodObject<{
                    role: z.ZodEnum<{
                        comprehension: "comprehension";
                        critic: "critic";
                        codebase: "codebase";
                        zoom_out: "zoom_out";
                        critic_b: "critic_b";
                    }>;
                    model: z.ZodObject<{
                        provider: z.ZodString;
                        modelId: z.ZodString;
                    }, z.core.$strict>;
                    sessionId: z.ZodString;
                    modelKeyId: z.ZodString;
                    packetDigest: z.ZodString;
                    verified: z.ZodBoolean;
                    verifyFailure: z.ZodOptional<z.ZodEnum<{
                        timeout: "timeout";
                        packet_digest_mismatch: "packet_digest_mismatch";
                        session_reused: "session_reused";
                        tool_not_read_only: "tool_not_read_only";
                        model_key_mismatch: "model_key_mismatch";
                        first_call_mismatch: "first_call_mismatch";
                        no_usage_record: "no_usage_record";
                        unreadable_output: "unreadable_output";
                    }>>;
                    tokensIn: z.ZodNumber;
                    tokensOut: z.ZodNumber;
                    costUsd: z.ZodNumber;
                }, z.core.$strict>>;
                findings: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    severity: z.ZodEnum<{
                        blocker: "blocker";
                        major: "major";
                        nit: "nit";
                    }>;
                    section: z.ZodEnum<{
                        "\u00A71": "§1";
                        "\u00A72": "§2";
                        "\u00A73": "§3";
                        "\u00A74": "§4";
                        "\u00A75": "§5";
                        "\u00A76": "§6";
                        "\u00A77": "§7";
                        "\u00A78": "§8";
                    }>;
                    fingerprint: z.ZodString;
                    text: z.ZodString;
                    action: z.ZodOptional<z.ZodEnum<{
                        fixed: "fixed";
                        declined: "declined";
                        asked: "asked";
                        contested: "contested";
                    }>>;
                    settled: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        waiting: z.ZodOptional<z.ZodObject<{
            since: z.ZodString;
            parkedAt: z.ZodOptional<z.ZodString>;
            resumedBy: z.ZodOptional<z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>>;
            closedAt: z.ZodOptional<z.ZodString>;
            revision: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        rounds: z.ZodArray<z.ZodObject<{
            round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
            designDigest: z.ZodString;
            reviewers: z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>;
                promptId: z.ZodString;
                promptVersion: z.ZodNumber;
                promptDigest: z.ZodString;
                model: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
                sourceId: z.ZodString;
                sessionId: z.ZodString;
                modelKeyId: z.ZodString;
                packetDigest: z.ZodString;
                packet: z.ZodArray<z.ZodObject<{
                    kind: z.ZodEnum<{
                        design: "design";
                        requirements: "requirements";
                        repo_file: "repo_file";
                        meta_repo_file: "meta_repo_file";
                        mcp_item: "mcp_item";
                    }>;
                    ref: z.ZodString;
                    commitOrFetchedAt: z.ZodString;
                    digest: z.ZodString;
                    bytes: z.ZodNumber;
                }, z.core.$strict>>;
                filesRead: z.ZodArray<z.ZodString>;
                verified: z.ZodBoolean;
                verifyFailure: z.ZodOptional<z.ZodEnum<{
                    timeout: "timeout";
                    packet_digest_mismatch: "packet_digest_mismatch";
                    session_reused: "session_reused";
                    tool_not_read_only: "tool_not_read_only";
                    model_key_mismatch: "model_key_mismatch";
                    first_call_mismatch: "first_call_mismatch";
                    no_usage_record: "no_usage_record";
                    unreadable_output: "unreadable_output";
                }>>;
                inputProof: z.ZodOptional<z.ZodEnum<{
                    proxy_first_call: "proxy_first_call";
                    digest_only: "digest_only";
                }>>;
                tokensIn: z.ZodNumber;
                tokensOut: z.ZodNumber;
                costUsd: z.ZodNumber;
                startedAt: z.ZodString;
                endedAt: z.ZodString;
                paraphrase: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            findings: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                severity: z.ZodEnum<{
                    blocker: "blocker";
                    major: "major";
                    nit: "nit";
                }>;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
                text: z.ZodString;
                citations: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"design">;
                    section: z.ZodEnum<{
                        "\u00A71": "§1";
                        "\u00A72": "§2";
                        "\u00A73": "§3";
                        "\u00A74": "§4";
                        "\u00A75": "§5";
                        "\u00A76": "§6";
                        "\u00A77": "§7";
                        "\u00A78": "§8";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"code">;
                    repo: z.ZodString;
                    path: z.ZodString;
                    startLine: z.ZodNumber;
                    endLine: z.ZodNumber;
                    anchor: z.ZodString;
                    commit: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"source">;
                    ref: z.ZodString;
                    digest: z.ZodString;
                }, z.core.$strict>]>>;
                origin: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    reviewers: "reviewers";
                }>>;
                scale: z.ZodOptional<z.ZodEnum<{
                    must_fix: "must_fix";
                    should_fix: "should_fix";
                    note: "note";
                }>>;
                fromReviewers: z.ZodArray<z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>>;
                rawIds: z.ZodArray<z.ZodString>;
                rawFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    rawId: z.ZodString;
                    role: z.ZodEnum<{
                        comprehension: "comprehension";
                        critic: "critic";
                        codebase: "codebase";
                        zoom_out: "zoom_out";
                        critic_b: "critic_b";
                    }>;
                    severity: z.ZodEnum<{
                        blocker: "blocker";
                        major: "major";
                        nit: "nit";
                    }>;
                    text: z.ZodString;
                }, z.core.$strict>>>;
                fingerprint: z.ZodString;
            }, z.core.$strict>>;
            resolutions: z.ZodArray<z.ZodObject<{
                findingId: z.ZodString;
                action: z.ZodEnum<{
                    fixed: "fixed";
                    declined: "declined";
                    asked: "asked";
                    contested: "contested";
                }>;
                evidence: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"design">;
                    section: z.ZodEnum<{
                        "\u00A71": "§1";
                        "\u00A72": "§2";
                        "\u00A73": "§3";
                        "\u00A74": "§4";
                        "\u00A75": "§5";
                        "\u00A76": "§6";
                        "\u00A77": "§7";
                        "\u00A78": "§8";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"code">;
                    repo: z.ZodString;
                    path: z.ZodString;
                    startLine: z.ZodNumber;
                    endLine: z.ZodNumber;
                    anchor: z.ZodString;
                    commit: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"source">;
                    ref: z.ZodString;
                    digest: z.ZodString;
                }, z.core.$strict>]>>>;
                note: z.ZodString;
                settled: z.ZodBoolean;
                questionId: z.ZodOptional<z.ZodEnum<{
                    q1: "q1";
                    q2: "q2";
                    q3: "q3";
                }>>;
            }, z.core.$strict>>;
            questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodEnum<{
                    q1: "q1";
                    q2: "q2";
                    q3: "q3";
                }>;
                unclear: z.ZodString;
                evidence: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"design">;
                    section: z.ZodEnum<{
                        "\u00A71": "§1";
                        "\u00A72": "§2";
                        "\u00A73": "§3";
                        "\u00A74": "§4";
                        "\u00A75": "§5";
                        "\u00A76": "§6";
                        "\u00A77": "§7";
                        "\u00A78": "§8";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"code">;
                    repo: z.ZodString;
                    path: z.ZodString;
                    startLine: z.ZodNumber;
                    endLine: z.ZodNumber;
                    anchor: z.ZodString;
                    commit: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"source">;
                    ref: z.ZodString;
                    digest: z.ZodString;
                }, z.core.$strict>]>>;
                options: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    consequence: z.ZodString;
                }, z.core.$strict>>;
                recommended: z.ZodString;
                why: z.ZodString;
            }, z.core.$strict>>>;
            answers: z.ZodOptional<z.ZodObject<{
                by: z.ZodObject<{
                    actorId: z.ZodString;
                }, z.core.$strict>;
                at: z.ZodString;
                answers: z.ZodArray<z.ZodObject<{
                    questionId: z.ZodEnum<{
                        q1: "q1";
                        q2: "q2";
                        q3: "q3";
                    }>;
                    optionId: z.ZodOptional<z.ZodString>;
                    text: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
                surface: z.ZodOptional<z.ZodEnum<{
                    slack: "slack";
                    github: "github";
                    jira: "jira";
                    linear: "linear";
                    mcp: "mcp";
                    web: "web";
                    cli: "cli";
                }>>;
            }, z.core.$strict>>;
            oscillation: z.ZodOptional<z.ZodArray<z.ZodString>>;
            mergeModel: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            droppedFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>;
                severity: z.ZodEnum<{
                    blocker: "blocker";
                    major: "major";
                    nit: "nit";
                }>;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
            }, z.core.$strict>>>;
            unreadableFindings: z.ZodOptional<z.ZodNumber>;
            estimateUsd: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        notRunReason: z.ZodOptional<z.ZodEnum<{
            skipped: "skipped";
            timeout: "timeout";
            cancelled: "cancelled";
            no_model_source: "no_model_source";
            no_verified_model: "no_verified_model";
            cost_declined: "cost_declined";
            worker_failed: "worker_failed";
            inputs_unverified: "inputs_unverified";
            rearm_limit: "rearm_limit";
            task_limit: "task_limit";
            switched_off: "switched_off";
        }>>;
    }, z.core.$strict>>;
    risk: z.ZodOptional<z.ZodObject<{
        level: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        reasons: z.ZodArray<z.ZodString>;
        candidateDigest: z.ZodString;
    }, z.core.$strict>>;
    flow: z.ZodOptional<z.ZodObject<{
        rulesVersion: z.ZodNumber;
        tier: z.ZodOptional<z.ZodObject<{
            level: z.ZodEnum<{
                small: "small";
                standard: "standard";
                risky: "risky";
            }>;
            kinds: z.ZodArray<z.ZodEnum<{
                docs: "docs";
                code_config: "code_config";
                dependency: "dependency";
                install_link: "install_link";
                ci_file: "ci_file";
            }>>;
            source: z.ZodEnum<{
                estimate: "estimate";
                diff: "diff";
                merge: "merge";
            }>;
            reasons: z.ZodArray<z.ZodObject<{
                code: z.ZodString;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            headSha: z.ZodOptional<z.ZodString>;
            mergeBase: z.ZodOptional<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strict>>;
        tierHistory: z.ZodOptional<z.ZodArray<z.ZodObject<{
            level: z.ZodEnum<{
                small: "small";
                standard: "standard";
                risky: "risky";
            }>;
            kinds: z.ZodArray<z.ZodEnum<{
                docs: "docs";
                code_config: "code_config";
                dependency: "dependency";
                install_link: "install_link";
                ci_file: "ci_file";
            }>>;
            source: z.ZodEnum<{
                estimate: "estimate";
                diff: "diff";
                merge: "merge";
            }>;
            reasons: z.ZodArray<z.ZodObject<{
                code: z.ZodString;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            headSha: z.ZodOptional<z.ZodString>;
            mergeBase: z.ZodOptional<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strict>>>;
        skippedSteps: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            plan_check: "plan_check";
            design_review: "design_review";
            requirements_approval: "requirements_approval";
            design_approval: "design_approval";
            plan_approval: "plan_approval";
        }>>>;
        quickChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                docs: "docs";
                code_config: "code_config";
                dependency: "dependency";
                install_link: "install_link";
                ci_file: "ci_file";
            }>;
            outcome: z.ZodEnum<{
                failed: "failed";
                passed: "passed";
                not_run: "not_run";
            }>;
            detail: z.ZodOptional<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strict>>>;
        grewAfterBuild: z.ZodOptional<z.ZodObject<{
            from: z.ZodEnum<{
                small: "small";
                standard: "standard";
                risky: "risky";
            }>;
            to: z.ZodEnum<{
                small: "small";
                standard: "standard";
                risky: "risky";
            }>;
            at: z.ZodString;
        }, z.core.$strict>>;
        reviewDoubt: z.ZodOptional<z.ZodObject<{
            open: z.ZodNumber;
        }, z.core.$strict>>;
        moments: z.ZodOptional<z.ZodObject<{
            used: z.ZodNumber;
            budget: z.ZodNumber;
        }, z.core.$strict>>;
        catchCounters: z.ZodOptional<z.ZodArray<z.ZodObject<{
            step: z.ZodString;
            findings: z.ZodNumber;
            mustFix: z.ZodNumber;
            changedCode: z.ZodNumber;
            rounds: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>>;
        outsidePlanFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
        securityReview: z.ZodOptional<z.ZodObject<{
            level: z.ZodEnum<{
                light: "light";
                normal: "normal";
                full: "full";
            }>;
            code: z.ZodString;
            reason: z.ZodString;
            candidateDigest: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    fixRounds: z.ZodOptional<z.ZodObject<{
        ci: z.ZodNumber;
        conflict: z.ZodNumber;
        feedbackAuto: z.ZodNumber;
        tests: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    secondReviewBlock: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        findings: z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            file: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            scale: z.ZodOptional<z.ZodEnum<{
                must_fix: "must_fix";
                should_fix: "should_fix";
                note: "note";
            }>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    fixSource: z.ZodOptional<z.ZodEnum<{
        conflict: "conflict";
        tests: "tests";
        ci: "ci";
        feedback: "feedback";
    }>>;
    fixProblems: z.ZodOptional<z.ZodArray<z.ZodString>>;
    ciFixApproved: z.ZodOptional<z.ZodArray<z.ZodString>>;
    branchSync: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        expectedHeadCommit: z.ZodString;
        reason: z.ZodEnum<{
            conflict: "conflict";
            behind: "behind";
        }>;
        approved: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    accessCheckWaitSince: z.ZodOptional<z.ZodObject<{
        revision: z.ZodNumber;
        since: z.ZodString;
    }, z.core.$strict>>;
    conflictBase: z.ZodOptional<z.ZodString>;
    conflictApproved: z.ZodOptional<z.ZodArray<z.ZodString>>;
    syncFailures: z.ZodOptional<z.ZodObject<{
        headSha: z.ZodString;
        count: z.ZodNumber;
        transient: z.ZodOptional<z.ZodNumber>;
        retryAfter: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strip>;
/**
 * A workflow as a task view shows it. Besides every stored shape, a view may show an approval as blocked when its
 * saved document failed its digest check (`WORKFLOW_BLOCK_REASONS.documentUnverified`); that state is never stored.
 */
export declare const WorkflowSnapshotViewSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    definitionId: z.ZodLiteral<"agentx-task-to-pr">;
    definitionVersion: z.ZodEnum<{
        "1.0.0": "1.0.0";
        "1.1.0": "1.1.0";
    }>;
    taskId: z.ZodString;
    ownerId: z.ZodString;
    path: z.ZodDefault<z.ZodEnum<{
        QUICK: "QUICK";
        FULL: "FULL";
    }>>;
    reviewPhase: z.ZodOptional<z.ZodEnum<{
        REQUIREMENTS: "REQUIREMENTS";
        DESIGN: "DESIGN";
        IMPLEMENTATION_PLAN: "IMPLEMENTATION_PLAN";
    }>>;
    revision: z.ZodNumber;
    stage: z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        MERGED: "MERGED";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
        REVIEW: "REVIEW";
        CLOSED: "CLOSED";
        PLAN_REVIEW: "PLAN_REVIEW";
        VERIFY: "VERIFY";
        PULL_REQUEST: "PULL_REQUEST";
        WAIT_FOR_MERGE: "WAIT_FOR_MERGE";
    }>;
    state: z.ZodEnum<{
        BLOCKED: "BLOCKED";
        RUNNING: "RUNNING";
        COMPLETE: "COMPLETE";
        READY: "READY";
        WAITING: "WAITING";
    }>;
    blockReason: z.ZodOptional<z.ZodString>;
    stop: z.ZodOptional<z.ZodObject<{
        limit: z.ZodString;
        overMicros: z.ZodOptional<z.ZodNumber>;
        spentMicros: z.ZodOptional<z.ZodNumber>;
        limitMicros: z.ZodOptional<z.ZodNumber>;
        nextMicros: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>;
    blockStop: z.ZodOptional<z.ZodObject<{
        reason: z.ZodString;
        stop: z.ZodType<import("./typed-stop.js").TypedStop, unknown, z.core.$ZodTypeInternals<import("./typed-stop.js").TypedStop, unknown>>;
    }, z.core.$strip>>;
    reviewStarts: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        sameChange: z.ZodNumber;
        total: z.ZodNumber;
    }, z.core.$strict>>;
    regressedChecks: z.ZodOptional<z.ZodArray<z.ZodString>>;
    testChanges: z.ZodOptional<z.ZodObject<{
        turnGiven: z.ZodBoolean;
        turn: z.ZodOptional<z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            change: z.ZodEnum<{
                remove: "remove";
                update: "update";
                skip: "skip";
            }>;
            stated: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        candidateDigest: z.ZodOptional<z.ZodString>;
        basis: z.ZodOptional<z.ZodEnum<{
            plan: "plan";
            request: "request";
        }>>;
        planned: z.ZodOptional<z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            change: z.ZodEnum<{
                remove: "remove";
                update: "update";
                skip: "skip";
            }>;
            reason: z.ZodString;
        }, z.core.$strict>>>;
        asked: z.ZodOptional<z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            change: z.ZodEnum<{
                remove: "remove";
                update: "update";
                skip: "skip";
            }>;
            stated: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        unacceptable: z.ZodOptional<z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            change: z.ZodEnum<{
                remove: "remove";
                update: "update";
                skip: "skip";
            }>;
            stated: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
        accepted: z.ZodOptional<z.ZodArray<z.ZodObject<{
            test: z.ZodString;
            change: z.ZodEnum<{
                remove: "remove";
                update: "update";
                skip: "skip";
            }>;
            why: z.ZodString;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    loginBypass: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        files: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            kind: z.ZodEnum<{
                auth_skip_flag: "auth_skip_flag";
                dev_sign_in_route: "dev_sign_in_route";
                session_signing_import: "session_signing_import";
                session_helper_file: "session_helper_file";
                stand_in_switch: "stand_in_switch";
            }>;
        }, z.core.$strict>>;
        turnGiven: z.ZodBoolean;
    }, z.core.$strict>>;
    flakyOnChange: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        count: z.ZodNumber;
        ids: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    testStrength: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        status: z.ZodEnum<{
            skipped: "skipped";
            not_run: "not_run";
            ran: "ran";
        }>;
        sentence: z.ZodString;
        triggers: z.ZodArray<z.ZodEnum<{
            always: "always";
            risky_area: "risky_area";
            rated_high_risk: "rated_high_risk";
            new_logic_few_tests: "new_logic_few_tests";
        }>>;
        caught: z.ZodNumber;
        counted: z.ZodNumber;
        survivors: z.ZodArray<z.ZodString>;
        extraTurn: z.ZodBoolean;
    }, z.core.$strict>>;
    noChangeFindings: z.ZodOptional<z.ZodObject<{
        commands: z.ZodArray<z.ZodObject<{
            command: z.ZodString;
            output: z.ZodOptional<z.ZodString>;
            failed: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strip>>;
        omitted: z.ZodOptional<z.ZodNumber>;
        conclusion: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
    outcome: z.ZodOptional<z.ZodEnum<{
        MERGED: "MERGED";
        CLOSED: "CLOSED";
        CHANGES_REQUESTED: "CHANGES_REQUESTED";
        ANSWERED: "ANSWERED";
        PASSED: "PASSED";
        SKIPPED: "SKIPPED";
        REJECTED: "REJECTED";
    }>>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    artifacts: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        type: z.ZodEnum<{
            plan: "plan";
            answer: "answer";
            design: "design";
            requirements: "requirements";
            test_plan: "test_plan";
            review_report: "review_report";
        }>;
        version: z.ZodNumber;
        sha256: z.ZodString;
        producer: z.ZodString;
        objectKey: z.ZodString;
        createdAt: z.ZodString;
        format: z.ZodOptional<z.ZodEnum<{
            markdown: "markdown";
            structured: "structured";
        }>>;
        evidence: z.ZodOptional<z.ZodObject<{
            objectKey: z.ZodString;
            sha256: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strip>>;
    decisions: z.ZodArray<z.ZodObject<{
        requestId: z.ZodString;
        workflowRevision: z.ZodNumber;
        decision: z.ZodEnum<{
            REQUEST_CHANGES: "REQUEST_CHANGES";
            APPROVE: "APPROVE";
            REJECT: "REJECT";
            SKIP: "SKIP";
        }>;
        actorId: z.ZodString;
        actorRole: z.ZodEnum<{
            TASK_OWNER: "TASK_OWNER";
            PROJECT_ADMIN: "PROJECT_ADMIN";
            AGENTX: "AGENTX";
        }>;
        reason: z.ZodString;
        artifactDigest: z.ZodOptional<z.ZodString>;
        workBreakdownDigest: z.ZodOptional<z.ZodString>;
        selectedOptionalCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        source: z.ZodOptional<z.ZodEnum<{
            FINDINGS: "FINDINGS";
            GATE: "GATE";
            SEND_BACK: "SEND_BACK";
            AUTO_FIX: "AUTO_FIX";
            AUTO_RETRY: "AUTO_RETRY";
        }>>;
        auto: z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                IMPLEMENT: "IMPLEMENT";
                PLAN: "PLAN";
                REVIEW: "REVIEW";
                VERIFY: "VERIFY";
            }>;
            candidateDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        answerOverrides: z.ZodOptional<z.ZodArray<z.ZodObject<{
            decisionId: z.ZodString;
            optionId: z.ZodString;
        }, z.core.$strict>>>;
        commentsIncluded: z.ZodOptional<z.ZodNumber>;
        via: z.ZodOptional<z.ZodLiteral<"PAGE">>;
        trustedCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        closedAs: z.ZodOptional<z.ZodLiteral<"ANSWERED">>;
        at: z.ZodString;
    }, z.core.$strict>>;
    checkPolicy: z.ZodOptional<z.ZodObject<{
        required: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            kind: z.ZodOptional<z.ZodEnum<{
                other: "other";
                build: "build";
                security: "security";
                test: "test";
                lint: "lint";
                typecheck: "typecheck";
                migration: "migration";
                smoke: "smoke";
            }>>;
        }, z.core.$strict>>;
        optional: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            kind: z.ZodOptional<z.ZodEnum<{
                other: "other";
                build: "build";
                security: "security";
                test: "test";
                lint: "lint";
                typecheck: "typecheck";
                migration: "migration";
                smoke: "smoke";
            }>>;
        }, z.core.$strict>>;
        selectedOptionalIds: z.ZodArray<z.ZodString>;
        proposed: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            kind: z.ZodOptional<z.ZodEnum<{
                other: "other";
                build: "build";
                security: "security";
                test: "test";
                lint: "lint";
                typecheck: "typecheck";
                migration: "migration";
                smoke: "smoke";
            }>>;
        }, z.core.$strict>>>;
        selectedProposedIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        proposalNote: z.ZodOptional<z.ZodString>;
        noneReason: z.ZodOptional<z.ZodString>;
        doubted: z.ZodOptional<z.ZodArray<z.ZodObject<{
            checkId: z.ZodString;
            label: z.ZodString;
            text: z.ZodString;
            claimId: z.ZodOptional<z.ZodString>;
            type: z.ZodOptional<z.ZodEnum<{
                cannot_prove: "cannot_prove";
                broken: "broken";
            }>>;
            claimIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>>;
        disputed: z.ZodOptional<z.ZodArray<z.ZodObject<{
            checkId: z.ZodString;
            reason: z.ZodString;
        }, z.core.$strict>>>;
        trustedDoubtedIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    e2e: z.ZodOptional<z.ZodObject<{
        contractDigest: z.ZodString;
        policyDigest: z.ZodString;
        bundleDigest: z.ZodString;
        executionPlanDigest: z.ZodString;
        required: z.ZodBoolean;
        currentRoundId: z.ZodOptional<z.ZodString>;
        currentGroupRunIds: z.ZodArray<z.ZodString>;
        resultRefs: z.ZodArray<z.ZodString>;
        qualifiedRound: z.ZodOptional<z.ZodObject<{
            candidateDigest: z.ZodString;
            contractDigest: z.ZodString;
            policyDigest: z.ZodString;
            bundleDigest: z.ZodString;
            executionPlanDigest: z.ZodString;
            roundId: z.ZodString;
            groupRunIds: z.ZodArray<z.ZodString>;
            admissionSha256: z.ZodString;
            evidenceSha256: z.ZodString;
        }, z.core.$strict>>;
        failedRound: z.ZodOptional<z.ZodObject<{
            status: z.ZodLiteral<"FAILED">;
            candidateDigest: z.ZodString;
            roundId: z.ZodString;
            groupRunIds: z.ZodArray<z.ZodString>;
            admissionSha256: z.ZodString;
            evidenceSha256: z.ZodString;
        }, z.core.$strict>>;
        displayRef: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            key: z.ZodString;
            sha256: z.ZodString;
            byteLength: z.ZodNumber;
            candidateDigest: z.ZodString;
            roundId: z.ZodString;
            groupRunIds: z.ZodArray<z.ZodString>;
            admissionSha256: z.ZodString;
            evidenceSha256: z.ZodString;
        }, z.core.$strict>>;
        applicationSelection: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodLiteral<"e2e-application-selection/v1">;
            intentDigest: z.ZodString;
            planDigest: z.ZodString;
            semanticApproval: z.ZodObject<{
                artifactId: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>;
            setupApproval: z.ZodObject<{
                artifactId: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>;
            applicationApprovalBindingDigest: z.ZodNullable<z.ZodString>;
            applicationExecutionPlanDigest: z.ZodString;
            applicationBundleDigest: z.ZodString;
            executableTargetIds: z.ZodArray<z.ZodString>;
            unavailableCriteria: z.ZodArray<z.ZodObject<{
                criterionId: z.ZodString;
                reason: z.ZodString;
            }, z.core.$strict>>;
            runtimeRows: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    api: "api";
                    web: "web";
                }>;
                profileId: z.ZodString;
                runtimeCatalogId: z.ZodString;
                catalogRevision: z.ZodNumber;
                generation: z.ZodNumber;
                bindingDigest: z.ZodString;
                capabilityDigest: z.ZodString;
                expiresAt: z.ZodString;
            }, z.core.$strict>>;
            accountRefs: z.ZodDefault<z.ZodArray<z.ZodObject<{
                applicationId: z.ZodString;
                profileId: z.ZodString;
                revision: z.ZodNumber;
                definitionDigest: z.ZodString;
            }, z.core.$strict>>>;
            evaluatedAt: z.ZodString;
        }, z.core.$strict>>;
        applicationReapprovals: z.ZodOptional<z.ZodArray<z.ZodObject<{
            requestId: z.ZodString;
            actorId: z.ZodString;
            reason: z.ZodString;
            at: z.ZodString;
            previous: z.ZodObject<{
                selectionDigest: z.ZodString;
                intentDigest: z.ZodString;
                executableTargetIds: z.ZodArray<z.ZodString>;
                runtimeRowsDigest: z.ZodString;
            }, z.core.$strict>;
            current: z.ZodObject<{
                selectionDigest: z.ZodString;
                intentDigest: z.ZodString;
                executableTargetIds: z.ZodArray<z.ZodString>;
                runtimeRowsDigest: z.ZodString;
            }, z.core.$strict>;
            accounts: z.ZodOptional<z.ZodArray<z.ZodObject<{
                applicationId: z.ZodString;
                profileId: z.ZodString;
                from: z.ZodNullable<z.ZodNumber>;
                to: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>>>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    verificationRetries: z.ZodOptional<z.ZodArray<z.ZodObject<{
        requestId: z.ZodString;
        actorId: z.ZodString;
        selectedOptionalCheckIds: z.ZodArray<z.ZodString>;
        selectedProposedCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        at: z.ZodString;
    }, z.core.$strict>>>;
    candidate: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commitSha: z.ZodString;
            treeSha: z.ZodString;
            baseCommitSha: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        digest: z.ZodString;
    }, z.core.$strict>>;
    reviewBase: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        baseCommitSha: z.ZodString;
    }, z.core.$strict>>>;
    verification: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        producer: z.ZodString;
        environmentId: z.ZodString;
        recordedAt: z.ZodString;
        results: z.ZodArray<z.ZodObject<{
            checkId: z.ZodString;
            status: z.ZodEnum<{
                FAILED: "FAILED";
                UNKNOWN: "UNKNOWN";
                PASS: "PASS";
            }>;
            programNotFound: z.ZodOptional<z.ZodLiteral<true>>;
            broken: z.ZodOptional<z.ZodLiteral<true>>;
            neverStarted: z.ZodOptional<z.ZodLiteral<true>>;
            alreadyFailing: z.ZodOptional<z.ZodLiteral<true>>;
            reason: z.ZodOptional<z.ZodString>;
            missingSecrets: z.ZodOptional<z.ZodArray<z.ZodString>>;
            outputTail: z.ZodOptional<z.ZodString>;
            madeByRovara: z.ZodOptional<z.ZodLiteral<true>>;
            proofNote: z.ZodOptional<z.ZodString>;
            docsFake: z.ZodOptional<z.ZodString>;
            testsRan: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        reviewOnly: z.ZodOptional<z.ZodBoolean>;
        agentRerun: z.ZodOptional<z.ZodArray<z.ZodObject<{
            command: z.ZodString;
            status: z.ZodEnum<{
                FAILED: "FAILED";
                UNKNOWN: "UNKNOWN";
                PASS: "PASS";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    reviews: z.ZodOptional<z.ZodArray<z.ZodObject<{
        operationId: z.ZodString;
        candidateDigest: z.ZodString;
        role: z.ZodEnum<{
            CRITIC: "CRITIC";
            SECURITY: "SECURITY";
        }>;
        provider: z.ZodString;
        version: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASS: "PASS";
            INTERRUPTED: "INTERRUPTED";
            FINDINGS: "FINDINGS";
        }>;
        failureReason: z.ZodOptional<z.ZodEnum<{
            TIMEOUT: "TIMEOUT";
            RESPONSE_MISSING: "RESPONSE_MISSING";
            RESPONSE_TOO_LARGE: "RESPONSE_TOO_LARGE";
            INVALID_JSON: "INVALID_JSON";
            INVALID_SHAPE: "INVALID_SHAPE";
            INTERRUPTED: "INTERRUPTED";
            CANDIDATE_CHANGED: "CANDIDATE_CHANGED";
            SESSION_FAILED: "SESSION_FAILED";
            USAGE_UNAVAILABLE: "USAGE_UNAVAILABLE";
            BASE_UNAVAILABLE: "BASE_UNAVAILABLE";
            DIFF_UNAVAILABLE: "DIFF_UNAVAILABLE";
        }>>;
        findings: z.ZodPreprocess<z.ZodArray<z.ZodPreprocess<z.ZodObject<{
            text: z.ZodString;
            origin: z.ZodEnum<{
                INTRODUCED: "INTRODUCED";
                PRE_EXISTING: "PRE_EXISTING";
            }>;
            severity: z.ZodOptional<z.ZodEnum<{
                HIGH: "HIGH";
                MEDIUM: "MEDIUM";
                LOW: "LOW";
            }>>;
            file: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            advisory: z.ZodOptional<z.ZodBoolean>;
            blocking: z.ZodOptional<z.ZodBoolean>;
            scale: z.ZodOptional<z.ZodEnum<{
                must_fix: "must_fix";
                should_fix: "should_fix";
                note: "note";
            }>>;
            kind: z.ZodOptional<z.ZodEnum<{
                security: "security";
                secret: "secret";
                dangerous_file: "dangerous_file";
                robustness: "robustness";
                quality: "quality";
                outside_tier: "outside_tier";
            }>>;
        }, z.core.$strict>, unknown>>, unknown>;
        readOnly: z.ZodLiteral<true>;
        recordedAt: z.ZodString;
        usageUnrecorded: z.ZodOptional<z.ZodLiteral<true>>;
        partialDiff: z.ZodOptional<z.ZodLiteral<true>>;
        risk: z.ZodOptional<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        earlier: z.ZodOptional<z.ZodArray<z.ZodObject<{
            n: z.ZodNumber;
            status: z.ZodEnum<{
                fixed: "fixed";
                not_fixed: "not_fixed";
            }>;
            evidence: z.ZodString;
        }, z.core.$strict>>>;
        modelFailure: z.ZodOptional<z.ZodString>;
        reviewGate: z.ZodOptional<z.ZodLiteral<"v1">>;
    }, z.core.$strict>>>;
    acceptedFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
        candidateDigest: z.ZodString;
        role: z.ZodEnum<{
            CRITIC: "CRITIC";
            SECURITY: "SECURITY";
        }>;
        fingerprint: z.ZodString;
        text: z.ZodString;
        reason: z.ZodString;
        actorId: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>>;
    pullRequests: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        url: z.ZodString;
        headSha: z.ZodOptional<z.ZodString>;
        headTreeSha: z.ZodOptional<z.ZodString>;
        candidateDigest: z.ZodString;
        required: z.ZodBoolean;
        state: z.ZodEnum<{
            UNKNOWN: "UNKNOWN";
            MERGED: "MERGED";
            OPEN: "OPEN";
            CLOSED: "CLOSED";
        }>;
        observedAt: z.ZodOptional<z.ZodString>;
        syncedFrom: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    pullRequestUpdatedAt: z.ZodOptional<z.ZodString>;
    pullRequestUpdateFailure: z.ZodOptional<z.ZodObject<{
        numbers: z.ZodArray<z.ZodNumber>;
        cause: z.ZodOptional<z.ZodEnum<{
            HEAD_MOVED: "HEAD_MOVED";
            PUSH_REFUSED: "PUSH_REFUSED";
            WORKER_OUTDATED: "WORKER_OUTDATED";
            BASE_CHANGES_DROPPED: "BASE_CHANGES_DROPPED";
        }>>;
    }, z.core.$strict>>;
    feedbackReview: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
        status: z.ZodLiteral<"COLLECTING">;
        bundleRefs: z.ZodArray<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            taskId: z.ZodString;
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            headSha: z.ZodString;
            headTreeSha: z.ZodOptional<z.ZodString>;
            candidateDigest: z.ZodString;
            commentSetDigest: z.ZodString;
            producer: z.ZodString;
            version: z.ZodString;
            recordedAt: z.ZodString;
            comments: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                threadId: z.ZodOptional<z.ZodString>;
                kind: z.ZodEnum<{
                    REVIEW: "REVIEW";
                    REVIEW_COMMENT: "REVIEW_COMMENT";
                    DISCUSSION: "DISCUSSION";
                }>;
                url: z.ZodString;
                author: z.ZodString;
                updatedAt: z.ZodString;
                bodyDigest: z.ZodString;
                bodyBytes: z.ZodNumber;
                path: z.ZodOptional<z.ZodString>;
                line: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            sha256: z.ZodString;
            objectKey: z.ZodString;
        }, z.core.$strict>>;
        threadObservations: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            threadId: z.ZodString;
            resolved: z.ZodBoolean;
            comments: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                updatedAt: z.ZodString;
                bodyDigest: z.ZodString;
            }, z.core.$strict>>;
            eligibleCommentIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        reviewRef: z.ZodOptional<z.ZodUndefined>;
    }, z.core.$strict>, z.ZodObject<{
        bundleRefs: z.ZodArray<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            taskId: z.ZodString;
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            headSha: z.ZodString;
            headTreeSha: z.ZodOptional<z.ZodString>;
            candidateDigest: z.ZodString;
            commentSetDigest: z.ZodString;
            producer: z.ZodString;
            version: z.ZodString;
            recordedAt: z.ZodString;
            comments: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                threadId: z.ZodOptional<z.ZodString>;
                kind: z.ZodEnum<{
                    REVIEW: "REVIEW";
                    REVIEW_COMMENT: "REVIEW_COMMENT";
                    DISCUSSION: "DISCUSSION";
                }>;
                url: z.ZodString;
                author: z.ZodString;
                updatedAt: z.ZodString;
                bodyDigest: z.ZodString;
                bodyBytes: z.ZodNumber;
                path: z.ZodOptional<z.ZodString>;
                line: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            sha256: z.ZodString;
            objectKey: z.ZodString;
        }, z.core.$strict>>;
        reviewRef: z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            taskId: z.ZodString;
            workflowRevision: z.ZodNumber;
            operationMode: z.ZodLiteral<"FEEDBACK_REVIEW">;
            qualification: z.ZodLiteral<"AI_GENERATED_ADVISORY">;
            proposalDigest: z.ZodString;
            taskRequirementsDigest: z.ZodString;
            candidateBindings: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                number: z.ZodNumber;
                headSha: z.ZodString;
                candidateDigest: z.ZodString;
                commentSetDigest: z.ZodString;
                bundleDigest: z.ZodString;
            }, z.core.$strict>>;
            operationId: z.ZodString;
            provider: z.ZodString;
            version: z.ZodString;
            status: z.ZodEnum<{
                FAILED: "FAILED";
                UNKNOWN: "UNKNOWN";
                BLOCKED: "BLOCKED";
                INTERRUPTED: "INTERRUPTED";
                COMPLETE: "COMPLETE";
            }>;
            blockReason: z.ZodOptional<z.ZodString>;
            bundleDigests: z.ZodArray<z.ZodString>;
            findingRefs: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                bundleDigest: z.ZodString;
                commentIds: z.ZodArray<z.ZodString>;
                priority: z.ZodEnum<{
                    MUST_FIX: "MUST_FIX";
                    SHOULD_FIX: "SHOULD_FIX";
                    OPTIONAL: "OPTIONAL";
                }>;
                assessment: z.ZodEnum<{
                    ACTIONABLE: "ACTIONABLE";
                    ALREADY_ADDRESSED: "ALREADY_ADDRESSED";
                    STALE: "STALE";
                    TECHNICALLY_INCORRECT: "TECHNICALLY_INCORRECT";
                    OUT_OF_SCOPE: "OUT_OF_SCOPE";
                    CONFLICTING: "CONFLICTING";
                    NEEDS_OWNER_DECISION: "NEEDS_OWNER_DECISION";
                }>;
                recommended: z.ZodBoolean;
            }, z.core.$strict>>;
            recordedAt: z.ZodString;
            sha256: z.ZodString;
            objectKey: z.ZodString;
        }, z.core.$strict>;
        status: z.ZodEnum<{
            PENDING: "PENDING";
            APPROVED: "APPROVED";
            CHANGES_REQUESTED: "CHANGES_REQUESTED";
            DISMISSED: "DISMISSED";
        }>;
        threadObservations: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            threadId: z.ZodString;
            resolved: z.ZodBoolean;
            comments: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                updatedAt: z.ZodString;
                bodyDigest: z.ZodString;
            }, z.core.$strict>>;
            eligibleCommentIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>>;
    }, z.core.$strict>]>>;
    feedbackThreadObservations: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        threadId: z.ZodString;
        resolved: z.ZodBoolean;
        comments: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            updatedAt: z.ZodString;
            bodyDigest: z.ZodString;
        }, z.core.$strict>>;
        eligibleCommentIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>>;
    feedbackReviewHistory: z.ZodOptional<z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        taskId: z.ZodString;
        workflowRevision: z.ZodNumber;
        operationMode: z.ZodLiteral<"FEEDBACK_REVIEW">;
        qualification: z.ZodLiteral<"AI_GENERATED_ADVISORY">;
        proposalDigest: z.ZodString;
        taskRequirementsDigest: z.ZodString;
        candidateBindings: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            headSha: z.ZodString;
            candidateDigest: z.ZodString;
            commentSetDigest: z.ZodString;
            bundleDigest: z.ZodString;
        }, z.core.$strict>>;
        operationId: z.ZodString;
        provider: z.ZodString;
        version: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            BLOCKED: "BLOCKED";
            INTERRUPTED: "INTERRUPTED";
            COMPLETE: "COMPLETE";
        }>;
        blockReason: z.ZodOptional<z.ZodString>;
        bundleDigests: z.ZodArray<z.ZodString>;
        findingRefs: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            bundleDigest: z.ZodString;
            commentIds: z.ZodArray<z.ZodString>;
            priority: z.ZodEnum<{
                MUST_FIX: "MUST_FIX";
                SHOULD_FIX: "SHOULD_FIX";
                OPTIONAL: "OPTIONAL";
            }>;
            assessment: z.ZodEnum<{
                ACTIONABLE: "ACTIONABLE";
                ALREADY_ADDRESSED: "ALREADY_ADDRESSED";
                STALE: "STALE";
                TECHNICALLY_INCORRECT: "TECHNICALLY_INCORRECT";
                OUT_OF_SCOPE: "OUT_OF_SCOPE";
                CONFLICTING: "CONFLICTING";
                NEEDS_OWNER_DECISION: "NEEDS_OWNER_DECISION";
            }>;
            recommended: z.ZodBoolean;
        }, z.core.$strict>>;
        recordedAt: z.ZodString;
        sha256: z.ZodString;
        objectKey: z.ZodString;
    }, z.core.$strict>>>;
    feedbackDecisions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        requestId: z.ZodString;
        workflowRevision: z.ZodNumber;
        decision: z.ZodEnum<{
            REQUEST_CHANGES: "REQUEST_CHANGES";
            DISMISS: "DISMISS";
            APPROVE: "APPROVE";
        }>;
        actorId: z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"rovara">]>;
        actorRole: z.ZodEnum<{
            TASK_OWNER: "TASK_OWNER";
            ROVARA_AUTONOMY: "ROVARA_AUTONOMY";
        }>;
        reviewDigest: z.ZodString;
        proposalDigest: z.ZodString;
        bundleDigests: z.ZodArray<z.ZodString>;
        selectedFindingIds: z.ZodArray<z.ZodString>;
        selectedCommentIds: z.ZodArray<z.ZodString>;
        candidates: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            number: z.ZodNumber;
            headSha: z.ZodString;
            candidateDigest: z.ZodString;
            commentSetDigest: z.ZodString;
            bundleDigest: z.ZodString;
        }, z.core.$strict>>;
        ownerNote: z.ZodOptional<z.ZodString>;
        at: z.ZodString;
        autonomy: z.ZodOptional<z.ZodObject<{
            level: z.ZodEnum<{
                prepare: "prepare";
                run: "run";
            }>;
            recipeDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        ciFailures: z.ZodOptional<z.ZodObject<{
            checks: z.ZodArray<z.ZodString>;
            digest: z.ZodString;
            evidenceRevision: z.ZodNumber;
        }, z.core.$strict>>;
        decidedByYou: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>>;
    feedbackDispatchApproval: z.ZodOptional<z.ZodObject<{
        taskId: z.ZodString;
        requestId: z.ZodString;
        ownerId: z.ZodString;
        decisionWorkflowRevision: z.ZodNumber;
        activeWorkflowRevision: z.ZodNumber;
        reviewDigest: z.ZodString;
        proposalDigest: z.ZodString;
        bundleDigests: z.ZodArray<z.ZodString>;
        candidateDigest: z.ZodString;
        selectedFindingIds: z.ZodArray<z.ZodString>;
        selectedCommentIds: z.ZodArray<z.ZodString>;
        autonomy: z.ZodOptional<z.ZodObject<{
            level: z.ZodEnum<{
                prepare: "prepare";
                run: "run";
            }>;
            recipeDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        ciFailuresDigest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    feedbackCiFailures: z.ZodOptional<z.ZodObject<{
        checks: z.ZodArray<z.ZodString>;
        digest: z.ZodString;
        evidenceRevision: z.ZodNumber;
    }, z.core.$strict>>;
    feedbackNotes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        requestId: z.ZodString;
        actorId: z.ZodString;
        source: z.ZodEnum<{
            THREAD_REPLY: "THREAD_REPLY";
            REQUEST_CHANGES: "REQUEST_CHANGES";
            DISMISS: "DISMISS";
        }>;
        sourceId: z.ZodString;
        text: z.ZodString;
        at: z.ZodString;
        slack: z.ZodOptional<z.ZodObject<{
            teamId: z.ZodString;
            channelId: z.ZodString;
            threadTs: z.ZodString;
            userId: z.ZodString;
            messageTs: z.ZodString;
            eventId: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    feedbackShown: z.ZodOptional<z.ZodObject<{
        rounds: z.ZodArray<z.ZodObject<{
            at: z.ZodString;
            pulls: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                number: z.ZodNumber;
                comments: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    at: z.ZodNumber;
                    edited: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        incomplete: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    canvasLineage: z.ZodOptional<z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        stage: z.ZodEnum<{
            IMPLEMENT: "IMPLEMENT";
            MERGED: "MERGED";
            UNDERSTAND: "UNDERSTAND";
            PLAN: "PLAN";
            PLAN_CRITIQUE: "PLAN_CRITIQUE";
            REVIEW: "REVIEW";
            CLOSED: "CLOSED";
            PLAN_REVIEW: "PLAN_REVIEW";
            VERIFY: "VERIFY";
            PULL_REQUEST: "PULL_REQUEST";
            WAIT_FOR_MERGE: "WAIT_FOR_MERGE";
        }>;
        workflowRevision: z.ZodNumber;
        artifactId: z.ZodString;
        artifactRef: z.ZodString;
        artifactDigest: z.ZodString;
        state: z.ZodEnum<{
            PREPARED: "PREPARED";
            CREATE_OUTCOME_UNKNOWN: "CREATE_OUTCOME_UNKNOWN";
            CREATE_FAILED: "CREATE_FAILED";
            CREATED: "CREATED";
        }>;
        canvasId: z.ZodOptional<z.ZodString>;
        permalink: z.ZodOptional<z.ZodString>;
        createdAt: z.ZodString;
        errorCategory: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    canvasLineageVersion: z.ZodOptional<z.ZodNumber>;
    canvasCloseout: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            COMPLETE: "COMPLETE";
            ARCHIVE_PENDING: "ARCHIVE_PENDING";
        }>;
        terminalState: z.ZodEnum<{
            MERGED: "MERGED";
            CANCELLED: "CANCELLED";
            CLOSED: "CLOSED";
        }>;
        manifestDigest: z.ZodString;
        manifestRef: z.ZodString;
        preparedAt: z.ZodString;
        completedAt: z.ZodOptional<z.ZodString>;
        canvases: z.ZodArray<z.ZodObject<{
            lineageKey: z.ZodString;
            canvasId: z.ZodString;
            status: z.ZodEnum<{
                UNKNOWN: "UNKNOWN";
                DELETED: "DELETED";
                PENDING: "PENDING";
            }>;
            attempts: z.ZodNumber;
            attemptedAt: z.ZodOptional<z.ZodString>;
            errorCategory: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    canvasCloseoutAttempt: z.ZodOptional<z.ZodObject<{
        status: z.ZodLiteral<"ARCHIVE_PENDING">;
        workflowRevision: z.ZodNumber;
        terminalState: z.ZodEnum<{
            MERGED: "MERGED";
            CANCELLED: "CANCELLED";
            CLOSED: "CLOSED";
        }>;
        reason: z.ZodEnum<{
            canvas_artifact_binding_failed: "canvas_artifact_binding_failed";
            canvas_lineage_unresolved: "canvas_lineage_unresolved";
            manifest_binding_changed: "manifest_binding_changed";
            manifest_integrity_failed: "manifest_integrity_failed";
            artifact_unavailable: "artifact_unavailable";
            artifact_digest_mismatch: "artifact_digest_mismatch";
            manifest_write_failed: "manifest_write_failed";
            manifest_pointer_write_failed: "manifest_pointer_write_failed";
            manifest_unavailable: "manifest_unavailable";
            attempt_checkpoint_failed: "attempt_checkpoint_failed";
            outcome_checkpoint_failed: "outcome_checkpoint_failed";
            closeout_attempt_write_failed: "closeout_attempt_write_failed";
            manifest_preparation_pending: "manifest_preparation_pending";
        }>;
        attempts: z.ZodNumber;
        updatedAt: z.ZodString;
        candidateManifestDigest: z.ZodOptional<z.ZodString>;
        candidateManifestRef: z.ZodOptional<z.ZodString>;
        candidatePreparedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    workflowDependenciesApproval: z.ZodOptional<z.ZodObject<{
        artifactDigest: z.ZodString;
        graphDigest: z.ZodString;
        workflowRevision: z.ZodNumber;
        actorId: z.ZodString;
        runId: z.ZodString;
    }, z.core.$strict>>;
    workflowDependenciesOperationId: z.ZodOptional<z.ZodString>;
    workflowDependenciesProgress: z.ZodOptional<z.ZodArray<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        graphDigest: z.ZodString;
        runId: z.ZodString;
        itemId: z.ZodString;
        sequence: z.ZodNumber;
        state: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            STARTED: "STARTED";
            IMPLEMENTED: "IMPLEMENTED";
        }>;
        operationId: z.ZodString;
        baseTreeSha: z.ZodString;
        candidateTreeSha: z.ZodOptional<z.ZodString>;
        integratedTreeSha: z.ZodOptional<z.ZodString>;
        at: z.ZodString;
        producer: z.ZodString;
    }, z.core.$strict>>>;
    program: z.ZodOptional<z.ZodObject<{
        steps: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            kind: z.ZodEnum<{
                check: "check";
                plan: "plan";
                plan_critic: "plan_critic";
                build: "build";
                review: "review";
                pull_request: "pull_request";
            }>;
            reviewers: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                code: "code";
                security: "security";
            }>>>;
            onFindings: z.ZodOptional<z.ZodObject<{
                backTo: z.ZodString;
                maxRounds: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    programStepId: z.ZodOptional<z.ZodString>;
    programRounds: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodNumber>>;
    earlierReview: z.ZodOptional<z.ZodObject<{
        findings: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                CRITIC: "CRITIC";
                SECURITY: "SECURITY";
            }>;
            text: z.ZodString;
            file: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    intent: z.ZodOptional<z.ZodObject<{
        rounds: z.ZodNumber;
        pathFrom: z.ZodEnum<{
            request: "request";
            understand: "understand";
            handoff: "handoff";
        }>;
        assessment: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"ready">;
            path: z.ZodEnum<{
                QUICK: "QUICK";
                FULL: "FULL";
            }>;
            restatement: z.ZodString;
            assumptions: z.ZodArray<z.ZodString>;
            design: z.ZodOptional<z.ZodObject<{
                needed: z.ZodBoolean;
                reasons: z.ZodArray<z.ZodEnum<{
                    auth: "auth";
                    money: "money";
                    infrastructure: "infrastructure";
                    new_api: "new_api";
                    api_change: "api_change";
                    data_model: "data_model";
                    cross_repo_or_service: "cross_repo_or_service";
                    new_dependency: "new_dependency";
                    pii: "pii";
                    small_change: "small_change";
                    bug_fix: "bug_fix";
                }>>;
                note: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"questions">;
            restatement: z.ZodString;
            questions: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                text: z.ZodString;
                options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                }, z.core.$strict>>>;
                recommended: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"answer">;
            restatement: z.ZodString;
            answer: z.ZodString;
            sources: z.ZodArray<z.ZodObject<{
                repository: z.ZodString;
                path: z.ZodString;
                line: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
        }, z.core.$strict>], "kind">>;
        answers: z.ZodArray<z.ZodObject<{
            round: z.ZodNumber;
            by: z.ZodObject<{
                actorId: z.ZodString;
                name: z.ZodString;
            }, z.core.$strict>;
            source: z.ZodEnum<{
                slack: "slack";
                linear: "linear";
                mcp: "mcp";
                cli: "cli";
                app: "app";
            }>;
            answers: z.ZodArray<z.ZodObject<{
                questionId: z.ZodString;
                optionId: z.ZodOptional<z.ZodString>;
                text: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                text: z.ZodString;
                options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                }, z.core.$strict>>>;
                recommended: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>>;
            at: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    critique: z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            done: "done";
            stopped_at_limit: "stopped_at_limit";
        }>;
        sameModelAsPlanner: z.ZodOptional<z.ZodLiteral<true>>;
        limit: z.ZodOptional<z.ZodEnum<{
            other: "other";
            planning: "planning";
        }>>;
        notRevised: z.ZodOptional<z.ZodLiteral<true>>;
        critiques: z.ZodArray<z.ZodObject<{
            verdict: z.ZodEnum<{
                ok: "ok";
                revise: "revise";
            }>;
            points: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                severity: z.ZodEnum<{
                    blocking: "blocking";
                    note: "note";
                }>;
                text: z.ZodString;
                claimId: z.ZodOptional<z.ZodString>;
                checkId: z.ZodOptional<z.ZodString>;
                scale: z.ZodOptional<z.ZodEnum<{
                    must_fix: "must_fix";
                    should_fix: "should_fix";
                    note: "note";
                }>>;
                doubt: z.ZodOptional<z.ZodEnum<{
                    cannot_prove: "cannot_prove";
                    convention: "convention";
                    broken: "broken";
                }>>;
                claimIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
                company: z.ZodPreprocess<z.ZodEnum<{
                    amazon: "amazon";
                    anthropic: "anthropic";
                    openai: "openai";
                    google: "google";
                    meta: "meta";
                    mistral: "mistral";
                    deepseek: "deepseek";
                    qwen: "qwen";
                    cohere: "cohere";
                    other: "other";
                }>, unknown>;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        revisions: z.ZodNumber;
    }, z.core.$strict>>;
    designReview: z.ZodOptional<z.ZodObject<{
        decidedBy: z.ZodEnum<{
            never: "never";
            person: "person";
            auto: "auto";
            always: "always";
            person_skip: "person_skip";
        }>;
        reasons: z.ZodArray<z.ZodEnum<{
            auth: "auth";
            money: "money";
            infrastructure: "infrastructure";
            new_api: "new_api";
            api_change: "api_change";
            data_model: "data_model";
            cross_repo_or_service: "cross_repo_or_service";
            new_dependency: "new_dependency";
            pii: "pii";
            small_change: "small_change";
            bug_fix: "bug_fix";
        }>>;
        note: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            not_run: "not_run";
            done: "done";
            estimating: "estimating";
            waiting_cost: "waiting_cost";
            running: "running";
            resolving: "resolving";
            waiting_answers: "waiting_answers";
            stopped_at_cap: "stopped_at_cap";
        }>;
        tier: z.ZodEnum<{
            light: "light";
            standard: "standard";
            thorough: "thorough";
        }>;
        estimateUsd: z.ZodOptional<z.ZodNumber>;
        spentUsd: z.ZodNumber;
        capUsd: z.ZodOptional<z.ZodNumber>;
        startedBy: z.ZodOptional<z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>>;
        skippedBy: z.ZodOptional<z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>>;
        fromQuick: z.ZodOptional<z.ZodLiteral<true>>;
        approvals: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"spend">;
            by: z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>;
            at: z.ZodString;
            approvedUsd: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"raise_cap">;
            by: z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>;
            at: z.ZodString;
            fromUsd: z.ZodNumber;
            capUsd: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"lower_tier">;
            by: z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>;
            at: z.ZodString;
            from: z.ZodEnum<{
                light: "light";
                standard: "standard";
                thorough: "thorough";
            }>;
            tier: z.ZodEnum<{
                light: "light";
                standard: "standard";
                thorough: "thorough";
            }>;
        }, z.core.$strict>], "kind">>>;
        rearms: z.ZodOptional<z.ZodNumber>;
        retries: z.ZodOptional<z.ZodNumber>;
        earlierReviews: z.ZodOptional<z.ZodArray<z.ZodObject<{
            sentBackBy: z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>;
            sentBackAt: z.ZodString;
            spentUsd: z.ZodNumber;
            rounds: z.ZodArray<z.ZodObject<{
                round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
                designDigest: z.ZodString;
                reviewers: z.ZodArray<z.ZodObject<{
                    role: z.ZodEnum<{
                        comprehension: "comprehension";
                        critic: "critic";
                        codebase: "codebase";
                        zoom_out: "zoom_out";
                        critic_b: "critic_b";
                    }>;
                    model: z.ZodObject<{
                        provider: z.ZodString;
                        modelId: z.ZodString;
                    }, z.core.$strict>;
                    sessionId: z.ZodString;
                    modelKeyId: z.ZodString;
                    packetDigest: z.ZodString;
                    verified: z.ZodBoolean;
                    verifyFailure: z.ZodOptional<z.ZodEnum<{
                        timeout: "timeout";
                        packet_digest_mismatch: "packet_digest_mismatch";
                        session_reused: "session_reused";
                        tool_not_read_only: "tool_not_read_only";
                        model_key_mismatch: "model_key_mismatch";
                        first_call_mismatch: "first_call_mismatch";
                        no_usage_record: "no_usage_record";
                        unreadable_output: "unreadable_output";
                    }>>;
                    tokensIn: z.ZodNumber;
                    tokensOut: z.ZodNumber;
                    costUsd: z.ZodNumber;
                }, z.core.$strict>>;
                findings: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    severity: z.ZodEnum<{
                        blocker: "blocker";
                        major: "major";
                        nit: "nit";
                    }>;
                    section: z.ZodEnum<{
                        "\u00A71": "§1";
                        "\u00A72": "§2";
                        "\u00A73": "§3";
                        "\u00A74": "§4";
                        "\u00A75": "§5";
                        "\u00A76": "§6";
                        "\u00A77": "§7";
                        "\u00A78": "§8";
                    }>;
                    fingerprint: z.ZodString;
                    text: z.ZodString;
                    action: z.ZodOptional<z.ZodEnum<{
                        fixed: "fixed";
                        declined: "declined";
                        asked: "asked";
                        contested: "contested";
                    }>>;
                    settled: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        waiting: z.ZodOptional<z.ZodObject<{
            since: z.ZodString;
            parkedAt: z.ZodOptional<z.ZodString>;
            resumedBy: z.ZodOptional<z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>>;
            closedAt: z.ZodOptional<z.ZodString>;
            revision: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        rounds: z.ZodArray<z.ZodObject<{
            round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
            designDigest: z.ZodString;
            reviewers: z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>;
                promptId: z.ZodString;
                promptVersion: z.ZodNumber;
                promptDigest: z.ZodString;
                model: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
                sourceId: z.ZodString;
                sessionId: z.ZodString;
                modelKeyId: z.ZodString;
                packetDigest: z.ZodString;
                packet: z.ZodArray<z.ZodObject<{
                    kind: z.ZodEnum<{
                        design: "design";
                        requirements: "requirements";
                        repo_file: "repo_file";
                        meta_repo_file: "meta_repo_file";
                        mcp_item: "mcp_item";
                    }>;
                    ref: z.ZodString;
                    commitOrFetchedAt: z.ZodString;
                    digest: z.ZodString;
                    bytes: z.ZodNumber;
                }, z.core.$strict>>;
                filesRead: z.ZodArray<z.ZodString>;
                verified: z.ZodBoolean;
                verifyFailure: z.ZodOptional<z.ZodEnum<{
                    timeout: "timeout";
                    packet_digest_mismatch: "packet_digest_mismatch";
                    session_reused: "session_reused";
                    tool_not_read_only: "tool_not_read_only";
                    model_key_mismatch: "model_key_mismatch";
                    first_call_mismatch: "first_call_mismatch";
                    no_usage_record: "no_usage_record";
                    unreadable_output: "unreadable_output";
                }>>;
                inputProof: z.ZodOptional<z.ZodEnum<{
                    proxy_first_call: "proxy_first_call";
                    digest_only: "digest_only";
                }>>;
                tokensIn: z.ZodNumber;
                tokensOut: z.ZodNumber;
                costUsd: z.ZodNumber;
                startedAt: z.ZodString;
                endedAt: z.ZodString;
                paraphrase: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            findings: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                severity: z.ZodEnum<{
                    blocker: "blocker";
                    major: "major";
                    nit: "nit";
                }>;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
                text: z.ZodString;
                citations: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"design">;
                    section: z.ZodEnum<{
                        "\u00A71": "§1";
                        "\u00A72": "§2";
                        "\u00A73": "§3";
                        "\u00A74": "§4";
                        "\u00A75": "§5";
                        "\u00A76": "§6";
                        "\u00A77": "§7";
                        "\u00A78": "§8";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"code">;
                    repo: z.ZodString;
                    path: z.ZodString;
                    startLine: z.ZodNumber;
                    endLine: z.ZodNumber;
                    anchor: z.ZodString;
                    commit: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"source">;
                    ref: z.ZodString;
                    digest: z.ZodString;
                }, z.core.$strict>]>>;
                origin: z.ZodOptional<z.ZodEnum<{
                    rovara: "rovara";
                    reviewers: "reviewers";
                }>>;
                scale: z.ZodOptional<z.ZodEnum<{
                    must_fix: "must_fix";
                    should_fix: "should_fix";
                    note: "note";
                }>>;
                fromReviewers: z.ZodArray<z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>>;
                rawIds: z.ZodArray<z.ZodString>;
                rawFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    rawId: z.ZodString;
                    role: z.ZodEnum<{
                        comprehension: "comprehension";
                        critic: "critic";
                        codebase: "codebase";
                        zoom_out: "zoom_out";
                        critic_b: "critic_b";
                    }>;
                    severity: z.ZodEnum<{
                        blocker: "blocker";
                        major: "major";
                        nit: "nit";
                    }>;
                    text: z.ZodString;
                }, z.core.$strict>>>;
                fingerprint: z.ZodString;
            }, z.core.$strict>>;
            resolutions: z.ZodArray<z.ZodObject<{
                findingId: z.ZodString;
                action: z.ZodEnum<{
                    fixed: "fixed";
                    declined: "declined";
                    asked: "asked";
                    contested: "contested";
                }>;
                evidence: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"design">;
                    section: z.ZodEnum<{
                        "\u00A71": "§1";
                        "\u00A72": "§2";
                        "\u00A73": "§3";
                        "\u00A74": "§4";
                        "\u00A75": "§5";
                        "\u00A76": "§6";
                        "\u00A77": "§7";
                        "\u00A78": "§8";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"code">;
                    repo: z.ZodString;
                    path: z.ZodString;
                    startLine: z.ZodNumber;
                    endLine: z.ZodNumber;
                    anchor: z.ZodString;
                    commit: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"source">;
                    ref: z.ZodString;
                    digest: z.ZodString;
                }, z.core.$strict>]>>>;
                note: z.ZodString;
                settled: z.ZodBoolean;
                questionId: z.ZodOptional<z.ZodEnum<{
                    q1: "q1";
                    q2: "q2";
                    q3: "q3";
                }>>;
            }, z.core.$strict>>;
            questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodEnum<{
                    q1: "q1";
                    q2: "q2";
                    q3: "q3";
                }>;
                unclear: z.ZodString;
                evidence: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"design">;
                    section: z.ZodEnum<{
                        "\u00A71": "§1";
                        "\u00A72": "§2";
                        "\u00A73": "§3";
                        "\u00A74": "§4";
                        "\u00A75": "§5";
                        "\u00A76": "§6";
                        "\u00A77": "§7";
                        "\u00A78": "§8";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"code">;
                    repo: z.ZodString;
                    path: z.ZodString;
                    startLine: z.ZodNumber;
                    endLine: z.ZodNumber;
                    anchor: z.ZodString;
                    commit: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"source">;
                    ref: z.ZodString;
                    digest: z.ZodString;
                }, z.core.$strict>]>>;
                options: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    consequence: z.ZodString;
                }, z.core.$strict>>;
                recommended: z.ZodString;
                why: z.ZodString;
            }, z.core.$strict>>>;
            answers: z.ZodOptional<z.ZodObject<{
                by: z.ZodObject<{
                    actorId: z.ZodString;
                }, z.core.$strict>;
                at: z.ZodString;
                answers: z.ZodArray<z.ZodObject<{
                    questionId: z.ZodEnum<{
                        q1: "q1";
                        q2: "q2";
                        q3: "q3";
                    }>;
                    optionId: z.ZodOptional<z.ZodString>;
                    text: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
                surface: z.ZodOptional<z.ZodEnum<{
                    slack: "slack";
                    github: "github";
                    jira: "jira";
                    linear: "linear";
                    mcp: "mcp";
                    web: "web";
                    cli: "cli";
                }>>;
            }, z.core.$strict>>;
            oscillation: z.ZodOptional<z.ZodArray<z.ZodString>>;
            mergeModel: z.ZodOptional<z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>>;
            droppedFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>;
                severity: z.ZodEnum<{
                    blocker: "blocker";
                    major: "major";
                    nit: "nit";
                }>;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
            }, z.core.$strict>>>;
            unreadableFindings: z.ZodOptional<z.ZodNumber>;
            estimateUsd: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        notRunReason: z.ZodOptional<z.ZodEnum<{
            skipped: "skipped";
            timeout: "timeout";
            cancelled: "cancelled";
            no_model_source: "no_model_source";
            no_verified_model: "no_verified_model";
            cost_declined: "cost_declined";
            worker_failed: "worker_failed";
            inputs_unverified: "inputs_unverified";
            rearm_limit: "rearm_limit";
            task_limit: "task_limit";
            switched_off: "switched_off";
        }>>;
    }, z.core.$strict>>;
    risk: z.ZodOptional<z.ZodObject<{
        level: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        reasons: z.ZodArray<z.ZodString>;
        candidateDigest: z.ZodString;
    }, z.core.$strict>>;
    flow: z.ZodOptional<z.ZodObject<{
        rulesVersion: z.ZodNumber;
        tier: z.ZodOptional<z.ZodObject<{
            level: z.ZodEnum<{
                small: "small";
                standard: "standard";
                risky: "risky";
            }>;
            kinds: z.ZodArray<z.ZodEnum<{
                docs: "docs";
                code_config: "code_config";
                dependency: "dependency";
                install_link: "install_link";
                ci_file: "ci_file";
            }>>;
            source: z.ZodEnum<{
                estimate: "estimate";
                diff: "diff";
                merge: "merge";
            }>;
            reasons: z.ZodArray<z.ZodObject<{
                code: z.ZodString;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            headSha: z.ZodOptional<z.ZodString>;
            mergeBase: z.ZodOptional<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strict>>;
        tierHistory: z.ZodOptional<z.ZodArray<z.ZodObject<{
            level: z.ZodEnum<{
                small: "small";
                standard: "standard";
                risky: "risky";
            }>;
            kinds: z.ZodArray<z.ZodEnum<{
                docs: "docs";
                code_config: "code_config";
                dependency: "dependency";
                install_link: "install_link";
                ci_file: "ci_file";
            }>>;
            source: z.ZodEnum<{
                estimate: "estimate";
                diff: "diff";
                merge: "merge";
            }>;
            reasons: z.ZodArray<z.ZodObject<{
                code: z.ZodString;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            headSha: z.ZodOptional<z.ZodString>;
            mergeBase: z.ZodOptional<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strict>>>;
        skippedSteps: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            plan_check: "plan_check";
            design_review: "design_review";
            requirements_approval: "requirements_approval";
            design_approval: "design_approval";
            plan_approval: "plan_approval";
        }>>>;
        quickChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                docs: "docs";
                code_config: "code_config";
                dependency: "dependency";
                install_link: "install_link";
                ci_file: "ci_file";
            }>;
            outcome: z.ZodEnum<{
                failed: "failed";
                passed: "passed";
                not_run: "not_run";
            }>;
            detail: z.ZodOptional<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strict>>>;
        grewAfterBuild: z.ZodOptional<z.ZodObject<{
            from: z.ZodEnum<{
                small: "small";
                standard: "standard";
                risky: "risky";
            }>;
            to: z.ZodEnum<{
                small: "small";
                standard: "standard";
                risky: "risky";
            }>;
            at: z.ZodString;
        }, z.core.$strict>>;
        reviewDoubt: z.ZodOptional<z.ZodObject<{
            open: z.ZodNumber;
        }, z.core.$strict>>;
        moments: z.ZodOptional<z.ZodObject<{
            used: z.ZodNumber;
            budget: z.ZodNumber;
        }, z.core.$strict>>;
        catchCounters: z.ZodOptional<z.ZodArray<z.ZodObject<{
            step: z.ZodString;
            findings: z.ZodNumber;
            mustFix: z.ZodNumber;
            changedCode: z.ZodNumber;
            rounds: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>>;
        outsidePlanFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
        securityReview: z.ZodOptional<z.ZodObject<{
            level: z.ZodEnum<{
                light: "light";
                normal: "normal";
                full: "full";
            }>;
            code: z.ZodString;
            reason: z.ZodString;
            candidateDigest: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    fixRounds: z.ZodOptional<z.ZodObject<{
        ci: z.ZodNumber;
        conflict: z.ZodNumber;
        feedbackAuto: z.ZodNumber;
        tests: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    secondReviewBlock: z.ZodOptional<z.ZodObject<{
        candidateDigest: z.ZodString;
        findings: z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            file: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            scale: z.ZodOptional<z.ZodEnum<{
                must_fix: "must_fix";
                should_fix: "should_fix";
                note: "note";
            }>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    fixSource: z.ZodOptional<z.ZodEnum<{
        conflict: "conflict";
        tests: "tests";
        ci: "ci";
        feedback: "feedback";
    }>>;
    fixProblems: z.ZodOptional<z.ZodArray<z.ZodString>>;
    ciFixApproved: z.ZodOptional<z.ZodArray<z.ZodString>>;
    branchSync: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        number: z.ZodNumber;
        expectedHeadCommit: z.ZodString;
        reason: z.ZodEnum<{
            conflict: "conflict";
            behind: "behind";
        }>;
        approved: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
    accessCheckWaitSince: z.ZodOptional<z.ZodObject<{
        revision: z.ZodNumber;
        since: z.ZodString;
    }, z.core.$strict>>;
    conflictBase: z.ZodOptional<z.ZodString>;
    conflictApproved: z.ZodOptional<z.ZodArray<z.ZodString>>;
    syncFailures: z.ZodOptional<z.ZodObject<{
        headSha: z.ZodString;
        count: z.ZodNumber;
        transient: z.ZodOptional<z.ZodNumber>;
        retryAfter: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strip>;
/**
 * A workflow as a client that sends `x-agentx-task-view: 2` reads it, tolerant of a newer server. A stage or outcome it does not know reads as
 * "unknown" (a missing one is still an error), `definitionVersion` is any string, and fields it does not know are kept. Derived from the strict
 * shape, so the two cannot drift apart. `WorkflowSnapshotReaderShape` is for a view that adds fields of its own.
 */
export declare const WorkflowSnapshotReaderShape: {
    definitionVersion: z.ZodString;
    definitionId: z.ZodPipe<z.ZodString, z.ZodTransform<"unknown" | "agentx-task-to-pr", string>>;
    path: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<"unknown" | "QUICK" | "FULL", string | undefined>>;
};
export type WorkflowSnapshotReader = ForwardReader<Omit<z.output<typeof WorkflowSnapshotShapeSchema>, "definitionVersion"> & {
    definitionVersion: string;
}>;
export declare const WorkflowSnapshotReaderSchema: z.ZodType<WorkflowSnapshotReader>;
