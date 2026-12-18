import { type BranchSyncReason, type WorkflowBranchSync, type PlanCritique, type WorkflowCritique, type IntentAssessment, type NoChangeNeeded, type WorkflowIntent, type FixSource, type WorkflowFixRounds, FEEDBACK_AUTONOMY_ACTOR_ID, type FeedbackCiFailures, type WorkflowFeedbackAutonomy } from "./rovara-code.js";
import type { TypedStop } from "./typed-stop.js";
import type { WorkflowFeedbackShownSchema, WorkflowAcceptedFindingSchema, WorkflowFeedbackBundleRefSchema, WorkflowFeedbackReviewRefSchema, WorkflowFeedbackApprovalBindingSchema, WorkflowFeedbackThreadObservationSchema, WorkflowStageSchema, WorkflowStateSchema, WorkflowProgramSchema, WorkflowCheckPolicySchema, WorkflowPathSchema, WorkflowReviewPhaseSchema, WorkflowCanvasLineageSchema, WorkflowCanvasCloseoutSchema, WorkflowCanvasCloseoutAttemptSchema, WORKFLOW_PULL_REQUEST_UPDATE_CAUSES, WorkflowReviewBaseSchema } from "./task-workflow.js";
import { type WORKFLOW_AUTO_STAGES } from "./task-workflow.js";
import { CandidateRepositorySchema, CandidateManifestSchema, VerificationResultsSchema, WorkflowPullRequestSchema, WorkflowFeedbackFindingRefSchema, WorkflowFeedbackNoteSchema, WorkflowFeedbackDecisionSchema, WorkflowArtifactSchema, WorkflowDecisionSchema, WorkflowCheckProposalSchema, type WorkflowCheck, type WorkflowCheckPolicy, type WorkflowDefinitionVersion } from "./task-workflow.js";
import { z } from "zod";
import { type NoChangeFindings } from "./no-change-findings.js";
export interface WorkflowOwnerAuthority {
    actorId: string;
    ownerIds: readonly string[];
}
export declare function workflowOwnerAuthorized(legacyOwnerId: string, actorId: string, authority?: WorkflowOwnerAuthority): boolean;
/** The worker's refusal when a coding run leaves every repository as it was when the task started: nothing to check or publish. */
export declare const WORKFLOW_NO_CODE_CHANGE_MESSAGE = "the coding run left the code as it was when the task started";
/** The worker's one fixed reason when a base commit was sent but its rule files could not be checked against the commit's own object ids. */
export declare const WORKFLOW_RULE_FILES_UNVERIFIED_MESSAGE = "couldn't verify the base rule files";
/**
 * The worker's one fixed reason when a step that only reads the workspace (the reviews, the plan check, Understand, the PR feedback review) could not first stop every program and container the
 * earlier work left running. The step reads nothing over live programs; the reason carries no detail from the failure.
 */
export declare const WORKFLOW_LEFTOVER_PROCESSES_MESSAGE = "couldn't stop the programs left running from earlier work";
/**
 * The worker's one fixed error message when a coding run changed no file and every edit or write it tried failed while Rovara's sandbox could not start (a typed fact of the sandbox,
 * `TaskSandbox.startFailedSinceLastSuccess`, never read from a tool's words). The worker throws it as RUNTIME_UNAVAILABLE and nothing else: no path, no count, no tool text.
 */
export declare const WORKFLOW_CODING_SANDBOX_NOT_STARTED_MESSAGE = "no file changed: Rovara's sandbox could not start, so the agent's file changes did not run";
/** The whole error a run ends with for it (`<code>: <message>`, as every worker error reads). The broker matches it exactly, never by a part of the text: a file name or a tool's output cannot make it. */
export declare const WORKFLOW_CODING_SANDBOX_NOT_STARTED_ERROR = "RUNTIME_UNAVAILABLE: no file changed: Rovara's sandbox could not start, so the agent's file changes did not run";
/** The worker's one fixed reason when the checks' fresh dev container ran its setup and that changed the project's files: the checks are not run on code nobody wrote or reviewed. */
export declare const WORKFLOW_SETUP_CHANGED_FILES_MESSAGE = "the dev container's setup changed the project's files";
/**
 * Why the worker could not take a snapshot of the code a task changed (read it, or commit it), one plain phrase per cause, keyed by the worker's fixed Git cause labels (worker/src/git-failure-cause.ts). The worker
 * appends a phrase to its error message and the broker finds it there; no Git text, path or command is ever carried. A cause with no phrase here (`other`) is not named.
 */
export declare const CANDIDATE_CAPTURE_REASONS: {
    readonly "ignored-path": "a file Git ignores was in the way";
    readonly "beyond-symlink": "a link points outside the workspace";
    readonly "index-lock": "Git's index was locked";
    readonly "pathspec-no-match": "a file Git was asked to read was missing";
    readonly "bad-object": "part of the saved Git history was missing or damaged";
    readonly "no-space": "the disk was full";
    readonly "permission-denied": "Git was not allowed to read or write a file";
    readonly "ignore-check-failed": "Git could not check which files it ignores";
    readonly other: "of a problem Rovara could not name";
};
export type CandidateCaptureCause = keyof typeof CANDIDATE_CAPTURE_REASONS;
/** The phrase of `CANDIDATE_CAPTURE_REASONS` that a worker error text carries, if any. */
export declare function candidateCaptureReasonIn(text: string | undefined): string | undefined;
/** The start of every block reason `candidateCaptureBlockReason` makes. */
export declare const CANDIDATE_CAPTURE_BLOCK_PREFIX = "Rovara couldn't capture the changed code because";
/**
 * What a task page says when the worker could not take a snapshot of the changed code, for a phrase of `CANDIDATE_CAPTURE_REASONS`. The worker has already repaired what it can and tried once more
 * (worker/src/candidate-self-repair.ts), so only a person's Retry, or closing the task, is left.
 */
export declare const candidateCaptureBlockReason: (phrase: string) => string;
/** Whether `reason` is exactly one of the block reasons `candidateCaptureBlockReason` makes (a fixed table sentence; never free text that merely starts the same way). */
export declare function isCandidateCaptureBlockReason(reason: string | undefined): boolean;
/** The block reason for a worker error text that carries one of the phrases; nothing when it carries none. */
export declare function candidateCaptureBlockReasonIn(text: string | undefined): string | undefined;
/** Whether a workflow is blocked at coding because Rovara's sandbox could not start for the agent's edits (`WORKFLOW_BLOCK_REASONS.codingSandboxNotStarted`, the exact stored sentence): retried once by Rovara itself. */
export declare function isCodingSandboxBlock(workflow: {
    stage: string;
    state: string;
    blockReason?: string | undefined;
}): boolean;
/** Shown to the owner when the code no longer descends from the commit the task started from. */
export declare const WORKFLOW_HISTORY_REWRITTEN_MESSAGE = "The change history was rewritten past where this task started, so Rovara can't compare it. Ask for the change again in a new task.";
/** Shown to the owner when AgentX gave up starting the reviews on its own; Retry reviews starts them. */
export declare const WORKFLOW_AUTO_REVIEW_FAILED_MESSAGE = "Rovara couldn't start the reviews automatically. Use Retry reviews to try again.";
/** Shown to the owner when AgentX gave up starting a custom sequence's next coding step on its own; Retry coding starts it. */
export declare const WORKFLOW_AUTO_IMPLEMENT_FAILED_MESSAGE = "Rovara couldn't start the next coding step automatically. Use Retry coding to try again.";
/** Shown to the owner when a review run did not return exactly one code review and one security review. */
export declare const WORKFLOW_REVIEW_RESULT_INCOMPLETE_MESSAGE = "The reviews didn't return one code review and one security review. Use Retry reviews to run them again.";
/**
 * Why the broker stopped a step, written for the task owner: Slack shows these word for word. Any other block reason
 * is internal and is replaced by a plain sentence before it reaches the owner.
 */
/**
 * How the block reason of a CHECKS dispatch that refused an application round begins, so the owner's actions can tell them apart. A refused round (the
 * candidate's build source, its manifest or its runtime inputs are not usable) is fixed by sending the task back to coding. A selection that is no longer
 * the approved one (a runtime row or the approved setup changed) is fixed by approving the plan again against what is ready now, which retrying the checks does.
 */
export declare const WORKFLOW_APPLICATION_ROUND_REFUSED_PREFIX = "The approved browser and API checks could not be started: ";
/**
 * A runtime-state refusal: the registered runtime cannot carry the round now (no READY row of the plan's kind, a row that expires before the round could end, no installed
 * host). Only an administrator qualifying the runtime again fixes it, and then one retry approves the plan again and dispatches. The remedy comes first (the block reason
 * keeps its first 500 characters); send-back to coding is never offered for it.
 */
export declare const WORKFLOW_APPLICATION_RUNTIME_UNUSABLE_PREFIX = "The approved browser and API checks cannot run on the runtime as it is now. An administrator must qualify the runtime again, then retry the checks to approve the plan again. Why: ";
/**
 * The code that opens the reason of a runtime refusal when the runtime's qualification has expired (or would before the round could end): it is `runtime-expired: ...` where the generic
 * reasons say only that no runtime is READY, so an owner and an operator can tell "qualify it again" from "never qualified" (evaluation fix RUN-3).
 */
export declare const E2E_RUNTIME_EXPIRED_CODE: "runtime-expired";
/**
 * The code of a group that did not run (or could not be trusted) because the runner's environment (its kernel release or architecture) is no longer the one the runtime was qualified on
 * (HARDEN-C I-4). The worker ends the group with exactly this code before it builds a host; the broker opens the reason of a group an older worker ran anyway with it. Infrastructure
 * only: send-back to coding is never offered, and an administrator qualifies the runtime again.
 */
export declare const E2E_RUNTIME_ENVIRONMENT_DRIFTED_CODE: "runtime-environment-drifted";
/**
 * How the block reason of a CHECKS round begins when the broker could not confirm every admitted group (`admitted E2E evidence is incomplete or unknown (<group>: <reason>; ...)`).
 * For a group the app host or the worker ended with one of its fixed codes, the reason after the group's id is exactly that code.
 */
export declare const WORKFLOW_APPLICATION_EVIDENCE_INCOMPLETE_PREFIX = "admitted E2E evidence is incomplete or unknown";
/**
 * The codes a group of a browser and API round can end with that the candidate itself causes (RUN-2): the app did not build, stopped right after it started, did not answer its health
 * check, or its seed failed. New code can fix these, so Send back to coding is offered for them. Every other code is Rovara's or the environment's (or says nothing about who is at fault).
 */
export declare const E2E_APPLICATION_SEND_BACK_CODES: readonly ["build-failed", "app-exited", "app-unhealthy", "seed-failed"];
/**
 * The group codes in the block reason of an incomplete round, in group order, or undefined when the reason is not that block or any group's entry is not exactly `group: code`. A group
 * whose reason is anything else (a sentence the collector wrote, text from the worker) makes the whole reason unreadable, so nothing is offered on a guess. A reason the broker cut on
 * whole entries (`cutEvidenceReason`) ends with the marker entry "…": the entries before it are read, the marker is not a code, and only a last entry may be one.
 */
export declare function workflowApplicationEvidenceCodes(blockReason: string | undefined): readonly string[] | undefined;
/**
 * Cuts the reason a block keeps (the groups' `id: code` entries joined with "; ") to at most `max` characters on whole entries, ending with "; …", a marker that is not a code (the parser
 * reads the entries before it, and what Send back depends on is those parsed codes, never the text). A reason that fits is unchanged; one whose first entry alone is over the limit is cut as plain text, as it always was.
 */
export declare function cutEvidenceReason(reason: string, max: number): string;
/**
 * Whether a retry re-admits an approved browser and API round (a required round with an approved selection): it runs no project check of its own, so a task with none can retry it
 * with no check chosen. The retry route and the Slack form both read this.
 */
export declare function workflowReadmitsApplicationRound(workflow: {
    e2e?: {
        required?: boolean | undefined;
        applicationSelection?: unknown;
    } | undefined;
}): boolean;
/** The approved plan itself can no longer be approved (portable criteria, a target with no source-owned identity): the task goes back to plan review, where Request changes is the way on. */
export declare const WORKFLOW_APPLICATION_PLAN_NOT_APPROVABLE_PREFIX = "The approved browser and API plan can no longer run as written. Request changes and submit a corrected plan before coding resumes. Why: ";
/**
 * AUTOREQUALIFY (AR-3): the approved selection differs from the runtime rows READY now only because the test machine was renewed (the same profile, binding and capabilities at a newer
 * generation), with the plan, setup, targets and test accounts unchanged. Unlike the other selection changes, Rovara's own retry (AUTOFIX, once) approves the plan again against the renewed
 * rows; the owner's retry does the same. It is a block reason prefix so that the policy and the page can tell it apart from a change that needs a person.
 */
export declare const WORKFLOW_APPLICATION_RUNTIME_RENEWED_PREFIX = "The test machine was renewed, so the approved browser and API checks need approving again against it. Retry the checks to do that. What changed: ";
export declare const WORKFLOW_APPLICATION_SELECTION_CHANGED_PREFIX = "The approved browser and API checks can no longer run as approved. Retry the checks to approve the plan again against what is ready now. What changed: ";
/**
 * A test account the plan was approved with has a newer registered definition (the setup was approved again, or the definition expired and was written again). The way on is
 * the same re-approval as for a requalified runtime: one retry approves the plan again against the accounts that are registered now.
 */
export declare const WORKFLOW_APPLICATION_ACCOUNTS_CHANGED_PREFIX = "The test accounts changed; approve the checks again. What changed: ";
/** What the coder is told about tests a review-only rerun found regressed (`regressedChecks`). */
export declare const WORKFLOW_REGRESSION_INSTRUCTION = "These tests passed before this change and fail now. If the task intentionally changes this behaviour, update the tests to match it; otherwise fix the code.";
/** The worker's refusal when the workspace no longer holds the tree its checks and reviews passed on. */
export declare const WORKFLOW_PUBLISH_CANDIDATE_CHANGED_MESSAGE = "the code changed after its checks and reviews; Rovara did not publish it";
/** Exact broker-owned reason for a required-E2E candidate blocked only because its source export is absent. */
export declare const WORKFLOW_MISSING_COMMITTED_SOURCE_EXPORT_REASON = "the final candidate has no first-party committed source export";
/** Why an AgentX worker refused, before running, to push a reviewed fix: it is too old to push exactly the reviewed tree. */
export declare const WORKFLOW_PULL_REQUEST_UPDATE_WORKER_OUTDATED = "pushing a reviewed fix needs a worker that pushes exactly the reviewed tree";
/**
 * Whether a blocked verification is the block of an approved browser and API round that a retry can fix: the approved selection changed, the runtime was unusable until
 * an administrator qualified it again, or the round was refused. One retry approves the plan again (Slack and the task page both offer it); a task whose block is
 * anything else is retried through its checks instead.
 */
export declare function workflowApplicationRetryOffered(workflow: {
    stage: string;
    state: string;
    blockReason?: string | undefined;
    e2e?: {
        required?: boolean | undefined;
        applicationSelection?: unknown;
    } | undefined;
}): boolean;
/** Whether the owner may ask AgentX to open the draft pull request again: it is ready, or AgentX gave up on its own. */
export declare function workflowPublicationRetryable(workflow: {
    stage: string;
    state: string;
    blockReason?: string | undefined;
}): boolean;
/**
 * S1: whether the owner may retry the step that stopped (the planning, coding, checks, opening the pull request, or a failed push of a reviewed fix). A review that stopped is retried through `workflowReviewRetryOffered`.
 * A task waiting for more spend to be approved is not sent on by a person's retry, and the merge wait retries only a failed pull request update.
 */
export declare function workflowStepRetryOffered(workflow: {
    stage: string;
    state: string;
    blockReason?: string | undefined;
    revision: number;
}): boolean;
/**
 * MARK-READY round 2: the blocks of the merge wait that a person's press lets Rovara go on from: the conflict ask ("Fix conflict"), a merge of the base that failed twice ("Try again"), and a CI fix that waited for a
 * person ("Fix CI"). `retryBlockedStep` runs the matching `retryWorkflow...` and the next tracking pass starts the round. Every other block of the merge wait is a person's to resolve on the code host.
 */
export declare function workflowMergeWaitRetryOffered(blockReason: string | undefined): boolean;
/** The label of the button for such a block (the conflict ask's is "Fix conflict"). */
export declare function mergeWaitRetryLabel(blockReason: string | undefined): string | undefined;
/**
 * S1: whether the owner may retry the reviews of a task stopped at review: only on the same checked code, so the checks on exactly that code passed (Cloud's `blockedReview().retry`, moved here).
 */
export declare function workflowReviewRetryOffered(workflow: {
    stage: string;
    state: string;
    revision: number;
    candidate?: {
        digest: string;
    } | undefined;
    verification?: {
        candidateDigest?: string | undefined;
        reviewOnly?: boolean | undefined;
        results?: ReadonlyArray<{
            status: string;
            broken?: boolean | undefined;
            programNotFound?: boolean | undefined;
            alreadyFailing?: boolean | undefined;
        }> | undefined;
    } | undefined;
}): boolean;
/** Whether a review of the current code saw only part of the change: its diff was too large to show in full. */
export declare function workflowReviewsSawPartialDiff(workflow: {
    candidate?: {
        digest: string;
    } | undefined;
    reviews?: ReadonlyArray<{
        candidateDigest: string;
        partialDiff?: boolean | undefined;
    }> | undefined;
}): boolean;
/** Sparse due-time index over workflow dispatch rows, oldest due first, so rows not yet due never hide due ones. */
export declare const WORKFLOW_DISPATCH_DUE_INDEX: {
    readonly name: "workflow-dispatch-due";
    readonly partitionKey: "dispatchDuePk";
    readonly sortKey: "dispatchDueSk";
};
/**
 * A request ID derived only from its namespace and parts, so every retry of the same intent (a recovered
 * dispatch, a repeated Slack delivery) reaches the broker's idempotency check with the same key. It is a
 * SHA-256 of the JSON array, laid out as a UUID (version 5 and variant 8 nibbles) so request schemas accept it.
 */
export declare function workflowRequestId(namespace: string, ...parts: ReadonlyArray<string | number>): string;
export type CandidateRepository = z.infer<typeof CandidateRepositorySchema>;
export type CandidateManifest = z.infer<typeof CandidateManifestSchema>;
/** Whether a check result is of a command that could not run. A not-installed program always is, also in results recorded before `broken` existed. */
export declare function workflowCheckResultBroken(result: {
    status: string;
    broken?: boolean | undefined;
    programNotFound?: boolean | undefined;
}): boolean;
export type WorkflowVerificationResults = z.infer<typeof VerificationResultsSchema>;
export type WorkflowAcceptedFinding = z.infer<typeof WorkflowAcceptedFindingSchema>;
/** How many findings one resolution may answer. */
export declare const WORKFLOW_RESOLVE_FINDINGS_MAX = 20;
export type WorkflowPullRequest = z.infer<typeof WorkflowPullRequestSchema>;
export type WorkflowFeedbackBundleRef = z.infer<typeof WorkflowFeedbackBundleRefSchema>;
export declare const WorkflowFeedbackBundleCommentsSchema: z.ZodArray<z.ZodObject<{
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
    body: z.ZodString;
}, z.core.$strict>>;
export declare const WorkflowFeedbackBundleSchema: z.ZodObject<{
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
        body: z.ZodString;
    }, z.core.$strict>>;
    sourceDeliveryIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type WorkflowFeedbackBundle = z.infer<typeof WorkflowFeedbackBundleSchema>;
/** The most checks one feedback finding may mark wrong, and the most corrected checks it may propose. */
export declare const WORKFLOW_FEEDBACK_REPLACEMENT_CHECKS_MAX = 8;
export type WorkflowFeedbackFindingRef = z.infer<typeof WorkflowFeedbackFindingRefSchema>;
export declare const WorkflowFeedbackFindingSchema: z.ZodObject<{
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
    evidence: z.ZodArray<z.ZodObject<{
        source: z.ZodString;
        reference: z.ZodString;
    }, z.core.$strict>>;
    rationale: z.ZodString;
    confidence: z.ZodObject<{
        level: z.ZodEnum<{
            UNKNOWN: "UNKNOWN";
            HIGH: "HIGH";
            MEDIUM: "MEDIUM";
            LOW: "LOW";
        }>;
        reason: z.ZodString;
    }, z.core.$strict>;
    proposedDisposition: z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        SKIP: "SKIP";
        OWNER_DECISION: "OWNER_DECISION";
    }>;
    fixProposal: z.ZodOptional<z.ZodObject<{
        summary: z.ZodString;
        fileChanges: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            path: z.ZodString;
            operation: z.ZodEnum<{
                MODIFY: "MODIFY";
                ADD: "ADD";
            }>;
            change: z.ZodString;
        }, z.core.$strict>>;
        tests: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            path: z.ZodString;
            operation: z.ZodEnum<{
                MODIFY: "MODIFY";
                ADD: "ADD";
            }>;
            behavior: z.ZodString;
        }, z.core.$strict>>;
        obsoleteChecks: z.ZodOptional<z.ZodArray<z.ZodString>>;
        replacementChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WorkflowFeedbackFinding = z.infer<typeof WorkflowFeedbackFindingSchema>;
export type WorkflowFeedbackReviewRef = z.infer<typeof WorkflowFeedbackReviewRefSchema>;
/** The private artifact a feedback review keeps a rejected reviewer answer in, beside its report. */
export declare const WORKFLOW_FEEDBACK_REVIEW_ANSWER_ARTIFACT = "workflow-feedback-review-answer.txt";
export declare const WorkflowFeedbackReviewReportSchema: z.ZodObject<{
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
    findings: z.ZodArray<z.ZodObject<{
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
        evidence: z.ZodArray<z.ZodObject<{
            source: z.ZodString;
            reference: z.ZodString;
        }, z.core.$strict>>;
        rationale: z.ZodString;
        confidence: z.ZodObject<{
            level: z.ZodEnum<{
                UNKNOWN: "UNKNOWN";
                HIGH: "HIGH";
                MEDIUM: "MEDIUM";
                LOW: "LOW";
            }>;
            reason: z.ZodString;
        }, z.core.$strict>;
        proposedDisposition: z.ZodEnum<{
            IMPLEMENT: "IMPLEMENT";
            SKIP: "SKIP";
            OWNER_DECISION: "OWNER_DECISION";
        }>;
        fixProposal: z.ZodOptional<z.ZodObject<{
            summary: z.ZodString;
            fileChanges: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                path: z.ZodString;
                operation: z.ZodEnum<{
                    MODIFY: "MODIFY";
                    ADD: "ADD";
                }>;
                change: z.ZodString;
            }, z.core.$strict>>;
            tests: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                path: z.ZodString;
                operation: z.ZodEnum<{
                    MODIFY: "MODIFY";
                    ADD: "ADD";
                }>;
                behavior: z.ZodString;
            }, z.core.$strict>>;
            obsoleteChecks: z.ZodOptional<z.ZodArray<z.ZodString>>;
            replacementChecks: z.ZodOptional<z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WorkflowFeedbackReviewReport = z.infer<typeof WorkflowFeedbackReviewReportSchema>;
export type WorkflowFeedbackNote = z.infer<typeof WorkflowFeedbackNoteSchema>;
/** A reply longer than this is kept truncated, and marked so. */
export declare const WORKFLOW_THREAD_NOTE_MAX_CHARS = 2000;
/** The most thread replies one task keeps; later ones are refused. */
export declare const WORKFLOW_THREAD_NOTES_MAX = 200;
/**
 * A reply anyone posted in a Slack-started task's thread: input for the task's next step, never a
 * decision. Stored beside the task (`NOTE#<messageTs>`); it never changes the task's workflow.
 */
export declare const SlackNoteSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    source: z.ZodOptional<z.ZodLiteral<"slack">>;
    taskId: z.ZodString;
    slackUserId: z.ZodString;
    isOwner: z.ZodBoolean;
    teamId: z.ZodString;
    channelId: z.ZodString;
    threadTs: z.ZodString;
    messageTs: z.ZodString;
    eventId: z.ZodString;
    text: z.ZodString;
    truncated: z.ZodBoolean;
    receivedAt: z.ZodString;
    workflowRevision: z.ZodNumber;
    answeredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * A message a person sent to the agent from a session (Plan 5 Task 11a), stored beside the task at `NOTE#<messageId>` and read by the same steps as a Slack reply. It is
 * input for the next step, never a decision. `text` is already cleaned and redacted; `settledAt` is set once the session has been told that a step took it.
 */
export declare const AppNoteSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    source: z.ZodEnum<{
        linear: "linear";
        app: "app";
    }>;
    taskId: z.ZodString;
    developerId: z.ZodString;
    name: z.ZodString;
    isOwner: z.ZodBoolean;
    sessionId: z.ZodString;
    messageId: z.ZodString;
    text: z.ZodString;
    truncated: z.ZodBoolean;
    receivedAt: z.ZodString;
    workflowRevision: z.ZodNumber;
    answeredAt: z.ZodOptional<z.ZodString>;
    settledAt: z.ZodOptional<z.ZodString>;
    liveDeliveredAt: z.ZodOptional<z.ZodString>;
    channel: z.ZodOptional<z.ZodEnum<{
        slack: "slack";
        github: "github";
        linear: "linear";
        web: "web";
    }>>;
    replyRef: z.ZodOptional<z.ZodString>;
    seenAt: z.ZodOptional<z.ZodString>;
    liveClaim: z.ZodOptional<z.ZodString>;
    waitingSince: z.ZodOptional<z.ZodString>;
    pullRequestAsk: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type SlackNote = z.infer<typeof SlackNoteSchema>;
export type AppNote = z.infer<typeof AppNoteSchema>;
/** What a task keeps as input for its next step: a Slack thread reply (`source` absent or `"slack"`) or a message from a session; both count toward `WORKFLOW_THREAD_NOTES_MAX`. */
export declare const WorkflowThreadNoteSchema: z.ZodUnion<readonly [z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    source: z.ZodOptional<z.ZodLiteral<"slack">>;
    taskId: z.ZodString;
    slackUserId: z.ZodString;
    isOwner: z.ZodBoolean;
    teamId: z.ZodString;
    channelId: z.ZodString;
    threadTs: z.ZodString;
    messageTs: z.ZodString;
    eventId: z.ZodString;
    text: z.ZodString;
    truncated: z.ZodBoolean;
    receivedAt: z.ZodString;
    workflowRevision: z.ZodNumber;
    answeredAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    source: z.ZodEnum<{
        linear: "linear";
        app: "app";
    }>;
    taskId: z.ZodString;
    developerId: z.ZodString;
    name: z.ZodString;
    isOwner: z.ZodBoolean;
    sessionId: z.ZodString;
    messageId: z.ZodString;
    text: z.ZodString;
    truncated: z.ZodBoolean;
    receivedAt: z.ZodString;
    workflowRevision: z.ZodNumber;
    answeredAt: z.ZodOptional<z.ZodString>;
    settledAt: z.ZodOptional<z.ZodString>;
    liveDeliveredAt: z.ZodOptional<z.ZodString>;
    channel: z.ZodOptional<z.ZodEnum<{
        slack: "slack";
        github: "github";
        linear: "linear";
        web: "web";
    }>>;
    replyRef: z.ZodOptional<z.ZodString>;
    seenAt: z.ZodOptional<z.ZodString>;
    liveClaim: z.ZodOptional<z.ZodString>;
    waitingSince: z.ZodOptional<z.ZodString>;
    pullRequestAsk: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>]>;
export type WorkflowThreadNote = z.infer<typeof WorkflowThreadNoteSchema>;
export type WorkflowFeedbackApprovalBinding = z.infer<typeof WorkflowFeedbackApprovalBindingSchema>;
export type WorkflowFeedbackDecision = z.infer<typeof WorkflowFeedbackDecisionSchema>;
/** Proves a durable worker dispatch is limited to findings and PR snapshots in its approved report. */
export declare function workflowFeedbackApprovalMatchesReview(approval: WorkflowFeedbackApprovalBinding, reviewInput: {
    bundleRefs: WorkflowFeedbackBundleRef[];
    reviewRef: WorkflowFeedbackReviewRef;
}): boolean;
export type WorkflowFeedbackThreadObservation = z.infer<typeof WorkflowFeedbackThreadObservationSchema>;
export type WorkflowFeedbackShown = z.infer<typeof WorkflowFeedbackShownSchema>;
/** Creates AgentX's canonical candidate identity; callers cannot supply or override its digest. */
export declare function createCandidateManifest(input: readonly CandidateRepository[]): CandidateManifest;
export type WorkflowStage = z.infer<typeof WorkflowStageSchema>;
export type WorkflowState = z.infer<typeof WorkflowStateSchema>;
export type WorkflowProgram = z.infer<typeof WorkflowProgramSchema>;
export type WorkflowProgramStep = WorkflowProgram["steps"][number];
/** The reviews a workflow's current step asks for: the review step's reviewers, or both when there is no program. */
export declare function workflowReviewRoles(workflow: {
    program?: WorkflowProgram | undefined;
    programStepId?: string | undefined;
}): Array<"CRITIC" | "SECURITY">;
export type ProgramMove = {
    kind: "step";
    step: WorkflowProgramStep;
} | {
    kind: "end";
} | {
    kind: "blocked";
    reason: string;
};
/**
 * Where a program goes from step `currentId` (undefined: before its first step): the next step when it is `done`, or,
 * after a review that had `findings`, back to `onFindings.backTo` until `round` (the review rounds so far, this one
 * included) reaches `maxRounds`; then the step blocks with the review reason (for `failedRoles`, else the step's reviewers).
 */
export declare function nextProgramStep(program: WorkflowProgram, currentId: string | undefined, outcome: "done" | "findings", round?: number, failedRoles?: ReadonlyArray<"CRITIC" | "SECURITY">): ProgramMove;
/**
 * The stage after the current one: `defaultNext` (the engine's own next stage) without a program; with one, the next
 * program step's stage and id, or `complete` when the program has no step left.
 */
export declare function advanceStage(current: {
    program?: WorkflowProgram | undefined;
    programStepId?: string | undefined;
}, defaultNext: WorkflowStage): {
    stage: WorkflowStage;
    programStepId?: string;
    complete?: true;
};
/** Where a workflow with a program stands while its checks are recorded: the check step after its build, else the build. Nothing without a program. */
export declare function workflowVerificationPosition(workflow: {
    program?: WorkflowProgram | undefined;
    programStepId?: string | undefined;
}): {
    programStepId?: string;
};
export type WorkflowArtifact = z.infer<typeof WorkflowArtifactSchema>;
export type WorkflowDecision = z.infer<typeof WorkflowDecisionSchema>;
export type WorkflowCheckProposal = z.infer<typeof WorkflowCheckProposalSchema>;
/** A check policy as it may be written or stored: `proposed` may be left out. */
export type WorkflowCheckPolicyInput = z.input<typeof WorkflowCheckPolicySchema>;
/**
 * What a PR feedback reviewer is told about the task's checks, so it can list the ones its fix makes wrong: the
 * proposed checks the task runs now (the approved plan's, as earlier approved fixes changed them), the project's
 * required checks (which always run), and the repository folders a corrected check may run in.
 */
export declare const WorkflowFeedbackTaskChecksSchema: z.ZodObject<{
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
    required: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
    }, z.core.$strict>>;
    optional: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
    }, z.core.$strict>>>;
    repositoryPaths: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type WorkflowFeedbackTaskChecks = z.infer<typeof WorkflowFeedbackTaskChecksSchema>;
/**
 * The checks approved PR feedback fixes change: the task's proposed checks they make wrong, the corrected ones they add,
 * the same split by finding (for saying which fix changes what), and, in plain words, what in the proposals AgentX will
 * not apply (an approval with any problem is refused whole).
 */
export interface WorkflowFeedbackCheckChanges {
    obsolete: WorkflowCheck[];
    added: Array<{
        label: string;
        command: WorkflowCheck["command"];
    }>;
    byFinding: Array<{
        obsolete: WorkflowCheck[];
        added: Array<{
            label: string;
            command: WorkflowCheck["command"];
        }>;
    }>;
    problems: string[];
}
/** The most corrected checks, and the most checks to drop, one review's fixes may propose in all. */
export declare const WORKFLOW_FEEDBACK_CHECK_CHANGES_MAX = 5;
type FeedbackFindingCheckInput = {
    proposedDisposition?: string | undefined;
    fixProposal?: {
        obsoleteChecks?: readonly string[] | undefined;
        replacementChecks?: readonly unknown[] | undefined;
    } | undefined;
};
/**
 * The check changes of the given feedback findings' proposals, against the task's check policy: what Approve applies
 * for exactly these findings, so a card and the approval use this one computation. Only a fix to make (IMPLEMENT)
 * changes checks. An obsolete name is a check ID, or a label naming exactly one check; it must be a proposed check:
 * naming a project check (which always runs), a check the task does not have, or a label several checks share is a
 * problem. A proposed check the owner already unticked is not run, so naming it changes nothing. A corrected check must
 * be short and plain and follow the proposed-check rules (and, given `repositoryPaths`, run in one of those folders); it
 * is added once, unless it is the same command as a required check or a proposed check that stays. At most 5 corrected
 * checks and 5 checks to drop in all.
 */
export declare function workflowFeedbackCheckChanges(policy: WorkflowCheckPolicy | undefined, findings: ReadonlyArray<FeedbackFindingCheckInput>, repositoryPaths?: readonly string[]): WorkflowFeedbackCheckChanges;
/**
 * How a proposal card and the review page say approved fixes' check changes, one finding at a time (each finding's
 * obsolete checks pair with its own corrected ones), then every corrected check's exact command and folder, which the
 * owner approves with the fix. Labels, commands and folders come made safe (and styled as code) by the caller.
 */
export declare function describeWorkflowCheckChanges(findings: ReadonlyArray<{
    obsolete: readonly string[];
    added: ReadonlyArray<{
        label: string;
        command: string;
        cwd: string;
    }>;
}>): string[];
/**
 * The workflow with an approved fix's check changes in its check policy, so its checks and every later step (and later
 * feedback rounds) run the updated set: the obsolete proposed checks are removed and the corrected ones added as
 * proposed checks `feedback-<round>-<n>`. The revision is not changed; the caller stores it with the approval.
 */
export declare function applyWorkflowFeedbackCheckChanges(currentInput: unknown, changes: WorkflowFeedbackCheckChanges): WorkflowSnapshot;
export type WorkflowPath = z.infer<typeof WorkflowPathSchema>;
export type WorkflowReviewPhase = z.infer<typeof WorkflowReviewPhaseSchema>;
export type WorkflowCanvasLineage = z.infer<typeof WorkflowCanvasLineageSchema>;
export type WorkflowCanvasCloseout = z.infer<typeof WorkflowCanvasCloseoutSchema>;
export type WorkflowCanvasCloseoutAttempt = z.infer<typeof WorkflowCanvasCloseoutAttemptSchema>;
export type WorkflowPullRequestUpdateCause = typeof WORKFLOW_PULL_REQUEST_UPDATE_CAUSES[number];
/** A workflow as it is stored and transitioned. */
export declare const WorkflowSnapshotSchema: z.ZodObject<{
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
        stop: z.ZodType<TypedStop, unknown, z.core.$ZodTypeInternals<TypedStop, unknown>>;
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
export type WorkflowSnapshot = z.infer<typeof WorkflowSnapshotSchema>;
/** Each repository's pinned base commit, as the workflow stores it and the worker receives it. */
export type WorkflowReviewBase = z.infer<typeof WorkflowReviewBaseSchema>;
export declare const WorkflowDecisionRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    decision: z.ZodEnum<{
        REQUEST_CHANGES: "REQUEST_CHANGES";
        APPROVE: "APPROVE";
        REJECT: "REJECT";
        SKIP: "SKIP";
    }>;
    reason: z.ZodString;
    artifactDigest: z.ZodOptional<z.ZodString>;
    workBreakdownDigest: z.ZodOptional<z.ZodString>;
    selectedOptionalCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    trustedCheckIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    answers: z.ZodOptional<z.ZodArray<z.ZodObject<{
        decisionId: z.ZodString;
        optionId: z.ZodString;
        opened: z.ZodBoolean;
    }, z.core.$strict>>>;
    includedCommentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    closeAsAnswered: z.ZodOptional<z.ZodLiteral<true>>;
    acknowledgedRunLimitUsd: z.ZodOptional<z.ZodNumber>;
    acknowledgedNotInPlan: z.ZodOptional<z.ZodLiteral<true>>;
    overridePlanCheck: z.ZodOptional<z.ZodObject<{
        reason: z.ZodString;
        problemCount: z.ZodNumber;
        problemsDigest: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WorkflowDecisionRequest = z.infer<typeof WorkflowDecisionRequestSchema>;
export declare class WorkflowTransitionError extends Error {
    constructor(message: string);
}
/** The blocking findings (not accepted by the owner) of the reviews of the code the workflow holds, as the next review round is shown them; undefined when there are none. */
export declare function earlierReviewOf(workflow: Pick<WorkflowSnapshot, "candidate" | "reviews" | "acceptedFindings">): WorkflowSnapshot["earlierReview"];
export declare function recordWorkflowVerification(currentInput: unknown, input: {
    candidate: CandidateManifest;
    checks: WorkflowVerificationResults;
    now: string;
    e2eQualification?: unknown;
    flakyOnChange?: {
        count: number;
        ids: readonly string[];
    } | undefined;
}): WorkflowSnapshot;
/**
 * A coding step of a program ends and another coding step follows it, so the code is not checked yet (a first build
 * may leave tests that fail on purpose): the workflow is ready for the next build, with no candidate recorded. A build
 * followed by checks, a review, the pull request or the program's end records its candidate and checks instead
 * (`recordWorkflowVerification`).
 */
export declare function completeWorkflowBuild(currentInput: unknown, now: string): WorkflowSnapshot;
/**
 * Records one review of the current code. `options.secondReviewBlocks` (SR-1, switch `cr`, `on`): a second review by another AI company blocked this code. When every review this step asked for has cleared, that
 * block decides the move instead: without a program the step stays blocked with the second review's reason, and in a program the move is "findings" (back to the step the review sends findings to, the round counted,
 * or blocked when the rounds are spent), exactly as a first review's findings would move it.
 */
export declare function submitWorkflowReview(currentInput: unknown, reportInput: unknown, now: string, options?: {
    secondReviewBlocks?: boolean;
}): WorkflowSnapshot;
export declare function recordExpectedWorkflowPullRequests(currentInput: unknown, pullRequestsInput: readonly Omit<WorkflowPullRequest, "state" | "observedAt">[], now: string): WorkflowSnapshot;
/** Adds each successfully created candidate PR; multi-repository workflows wait until the full candidate set exists. */
export declare function registerWorkflowPullRequest(currentInput: unknown, pullRequestInput: Omit<WorkflowPullRequest, "state" | "observedAt" | "headSha"> & {
    headSha: string;
}, now: string): WorkflowSnapshot;
export declare function observeWorkflowPullRequest(currentInput: unknown, observationInput: unknown, now: string): WorkflowSnapshot;
/**
 * Records the tree GitHub reports for the head of a pull request recorded without one (an earlier release), when that
 * head is the one recorded and its tree is the reviewed code the pull request was opened with. It is a fact about code
 * already recorded, so the revision stays: an owner's pending decision on this revision is still current.
 */
export declare function recordWorkflowPullRequestHeadTrees(currentInput: unknown, trees: ReadonlyArray<{
    repositoryId: string;
    number: number;
    headSha: string;
    headTreeSha: string;
}>, now: string): WorkflowSnapshot;
/** Whether the task follows its pull requests only for their merge: an approved fix is being made or pushed, its push failed, or a person is to retry its CI fix. */
export declare function workflowFollowsOnlyMerge(workflow: Pick<WorkflowSnapshot, "stage" | "state" | "blockReason"> & {
    branchSync?: WorkflowBranchSync | undefined;
}): boolean;
/**
 * GitHub merged a pull request at the approved fix AgentX pushed to it, before AgentX recorded that push (its result was
 * late, lost or failed after the push): the head GitHub merged holds exactly the fix's reviewed tree. The pull request is
 * recorded with that head and the fix's code, merged.
 */
export declare function observeWorkflowPullRequestMergedWithFix(currentInput: unknown, input: {
    repositoryId: string;
    number: number;
    headSha: string;
    headTreeSha: string;
    observedAt: string;
}, now: string): WorkflowSnapshot;
/** Whether a fix whose checks and reviews passed is due on the pull requests already open, instead of opening new ones. */
export declare function workflowPullRequestUpdateDue(workflow: WorkflowSnapshot): boolean;
/** The pull request a fix is pushed to next: the first by repository that still holds earlier code. */
export declare function nextWorkflowPullRequestUpdate(workflow: WorkflowSnapshot): WorkflowPullRequest | undefined;
/** AgentX starts pushing the fix whose checks and reviews passed to the pull requests already open. */
export declare function startWorkflowPullRequestUpdate(currentInput: unknown, now: string): WorkflowSnapshot;
/**
 * Every open pull request already holds the current candidate (its digest and, per repository, its tree): a merge of the base that was checked and reviewed again (decision 67b), or a fix whose push
 * landed before its result. There is nothing to push, so the task waits for the merge, its fix round finished and any publication block lifted. Allowed where a publication step stands: PULL_REQUEST/READY,
 * or the owner's Retry at a publication block. Refused when a merge of the base is marked, when no pull request is open, or when any open one holds other code.
 */
export declare function holdWorkflowCandidateOnPullRequests(currentInput: unknown, now: string): WorkflowSnapshot;
/**
 * The fix was pushed: each updated pull request now holds the current candidate, as GitHub confirmed (its head commit, and
 * that commit's tree, which must be the reviewed tree). Once every open pull request holds it the task waits for the merge
 * again, its feedback round finished (the owner's decisions are kept); until then the next push is due. A task blocked
 * because its push was taken for failed records the push the same way once GitHub shows it landed.
 */
export declare function recordWorkflowPullRequestUpdate(currentInput: unknown, input: {
    updates: ReadonlyArray<{
        repositoryId: string;
        number: number;
        headSha: string;
        headTreeSha: string;
    }>;
    now: string;
}): WorkflowSnapshot;
/**
 * Pushing the fix failed (or could not start): the task waits for the merge, blocked, with the pull requests it was for and
 * a plain cause when known. Each pull request keeps the head and reviewed code it had, which merge tracking matches.
 */
export declare function blockWorkflowPullRequestUpdate(currentInput: unknown, input: {
    numbers: readonly number[];
    cause?: WorkflowPullRequestUpdateCause | undefined;
    now: string;
}): WorkflowSnapshot;
/** How many fix rounds of each kind have run (none when the workflow has never fixed anything). */
export declare function workflowFixRounds(workflow: Pick<WorkflowSnapshot, "fixRounds">): WorkflowFixRounds;
/** How many rounds of this kind are left before the cap. */
export declare function workflowFixRoundsLeft(workflow: Pick<WorkflowSnapshot, "fixRounds">, source: FixSource): number;
/**
 * Rovara Code (Plan 6 Task 15): a fix to the open pull requests starts, with no one deciding it: WAIT_FOR_MERGE/WAITING becomes IMPLEMENT/READY, marked with its source (`ci`, `conflict` or
 * `feedback`) and the names of what is being fixed, and counted in `fixRounds`. The build it goes back to is the program's last build, as for an approved feedback fix, and the review rounds
 * of the earlier code are not counted against this one. A round counts unless `count` is false (a person told Rovara to go on after its rounds ran out). Refused while the owner's card waits,
 * while a fix is already under way, and when the source's rounds are used up. Both definition versions may be fixed.
 */
export declare function startWorkflowFix(currentInput: unknown, input: {
    source: FixSource;
    problems: readonly string[];
    now: string;
    count?: boolean;
}): WorkflowSnapshot;
/** How many fix rounds of every kind have begun: the number a milestone about a round is filed under. */
export declare function workflowFixRoundsBegun(workflow: Pick<WorkflowSnapshot, "fixRounds">): number;
/**
 * A fix that has not started its coding run stops because the pull request is no longer as Rovara left it (a person pushed to it): IMPLEMENT/READY becomes WAIT_FOR_MERGE/WAITING again, the marks
 * of the fix dropped. The round stays counted: it was begun. The code, checks and reviews are those the pull request was opened with, so the task is as it was.
 */
export declare function abandonWorkflowFix(currentInput: unknown, now: string): WorkflowSnapshot;
/**
 * A round Rovara decided itself (Plan 6 Task 16) stops where it is, with `reason`, because the autonomy it ran under was lowered: the workflow is blocked at the step it was at, so nothing more is run,
 * paid for or pushed. Before the push (PULL_REQUEST, which only a ready fix may be at) it waits for the merge, blocked, with the pull requests as they were, the fix's marks gone. The rounds stay counted.
 */
export declare function stopWorkflowFeedbackRound(currentInput: unknown, reason: string, now: string): WorkflowSnapshot;
/**
 * S2: a step Rovara was about to start for the task's owner is refused because that person lost their place in the project (or the project was archived). Nothing is run or paid for, and the
 * task says why. IMPLEMENT/READY of a fix round (CI, conflict or review comments) becomes WAIT_FOR_MERGE/BLOCKED with the fix's marks gone (the round stays counted); IMPLEMENT/READY of a
 * custom sequence's next coding step becomes IMPLEMENT/BLOCKED; any other step that was about to start (a PR-feedback critic, planning, checks, reviews, the pull request) becomes BLOCKED at its own stage. A person takes over.
 */
export declare function stopWorkflowStepNotRun(currentInput: unknown, reason: string, now: string): WorkflowSnapshot;
/**
 * S2 (review H4): the way back from `stopWorkflowStepNotRun` at the merge wait. A person with access presses Retry: WAIT_FOR_MERGE/BLOCKED with a "Rovara didn't start" reason becomes WAITING again, so the next CI,
 * conflict or review-comment event drives Rovara as before (the rounds already used stay counted). Refused for any other block.
 */
export declare function resumeWorkflowAfterNotRun(currentInput: unknown, now: string): WorkflowSnapshot;
/**
 * A CI fix round stops with a plain reason a person has to act on: Rovara was told to wait (suggest), the rounds are used up, or the round changed nothing. WAIT_FOR_MERGE/WAITING (or the fix
 * itself, IMPLEMENT/RUNNING) becomes WAIT_FOR_MERGE/BLOCKED with `reason`, which must be one of the CI fix texts; the fix's marks are dropped. The pull requests stay followed.
 */
export declare function blockWorkflowCiFix(currentInput: unknown, input: {
    reason: string;
    now: string;
}): WorkflowSnapshot;
/** A CI fix round that changed nothing: the failure is not this change's, so a person is asked to look (and the round stays counted). */
export declare function endWorkflowCiFixUnrelated(currentInput: unknown, now: string): WorkflowSnapshot;
/**
 * P6 (C9): a strengthening round (`fixSource: "tests"`) ends where it began, with no one asked. The round is an extra, never a gate: the pull request still holds the code it was opened with, and a round whose
 * checks or reviews did not pass, or that changed nothing, must not leave the task blocked on it. `before` is the workflow as it stood when the round started (WAIT_FOR_MERGE, waiting, nothing being fixed): the
 * result is that snapshot again, on the pull requests as they are now, with the round still counted (`fixRounds.tests`), so a second round is refused. Refused unless a strengthening round is at IMPLEMENT, VERIFY or REVIEW and
 * every open pull request still holds the code `before` held (a push, or a pull request that moved on, is never rewound over).
 */
export declare function endWorkflowTestsRound(currentInput: unknown, input: {
    before: unknown;
    now: string;
}): WorkflowSnapshot;
/**
 * The parts of a workflow a strengthening round changes, from its start (`startWorkflowFix`) through its coding run, checks and reviews: what `endWorkflowTestsRound` puts back from the state before the round. Any part not listed
 * here is never the round's and keeps its current value.
 */
export declare const TESTS_ROUND_KEYS: readonly ["stage", "state", "blockReason", "stop", "blockStop", "reviewStarts", "regressedChecks", "testChanges", "loginBypass", "flakyOnChange", "testStrength", "noChangeFindings", "outcome", "artifacts", "e2e", "verificationRetries", "candidate", "reviewBase", "verification", "reviews", "acceptedFindings", "programStepId", "programRounds", "earlierReview", "risk", "flow", "secondReviewBlock", "fixSource", "fixProblems", "ciFixApproved", "accessCheckWaitSince", "conflictBase"];
/**
 * The owner's Retry of a CI fix that waited for a person (Rovara was told to suggest, the three rounds are used up, or a round changed nothing): WAIT_FOR_MERGE/BLOCKED becomes WAITING with
 * the go-ahead recorded for the heads the open pull requests hold now, so the next CI fix round, for a failure on one of them, starts whatever the autonomy. The rounds already used stay counted:
 * one Retry is one round more (see `startWorkflowFix`'s `count`), never three.
 */
export declare function retryWorkflowCiFix(currentInput: unknown, now: string): WorkflowSnapshot;
/**
 * Rovara decides to merge the base branch into one pull request's branch: WAIT_FOR_MERGE/WAITING becomes WAIT_FOR_MERGE/READY, marked with the pull request, the head the merge is for (the head
 * the workflow recorded) and why. Refused while the owner's card waits, while a fix or another merge is under way, and for a pull request that is not open or has no recorded head.
 */
export declare function startWorkflowBranchSync(currentInput: unknown, input: {
    repositoryId: string;
    number: number;
    reason: BranchSyncReason;
    now: string;
}): WorkflowSnapshot;
/**
 * The owner's Retry of the ask (the branch conflicts and Rovara is set to suggest): WAIT_FOR_MERGE/BLOCKED becomes WAITING with a go-ahead for the heads the open pull requests hold now. The rounds
 * already used stay counted; the next conflict decision for one of those heads starts the merge whatever the autonomy. Also the Retry of a merge that failed for real twice: one more try.
 */
export declare function retryWorkflowBranchSync(currentInput: unknown, now: string): WorkflowSnapshot;
/** The merge of the base branch is accepted by a worker: READY becomes RUNNING. */
export declare function startWorkflowBranchSyncRun(currentInput: unknown, now: string): WorkflowSnapshot;
/** A merge of the base branch that pushed nothing (it did not start, was not needed, failed, or the branch moved): the task waits for the merge again, as it was. */
export declare function endWorkflowBranchSync(currentInput: unknown, now: string, options?: {
    failed?: "real" | "transient";
}): WorkflowSnapshot;
/**
 * Keeping the branch up to date stops with a plain reason for a person to act on (the branch still conflicts after the conflict rounds, or the base changed CI workflow files, which Rovara cannot
 * push): WAIT_FOR_MERGE/BLOCKED with `reason`, which must be one of the two texts. The pull requests stay followed for the merge.
 */
export declare function blockWorkflowBranchSync(currentInput: unknown, input: {
    reason: string;
    now: string;
}): WorkflowSnapshot;
/**
 * The merge of the base branch conflicted (nothing was pushed; the worker left the merge's files in the workspace): a conflict round begins. The task is back to waiting for the merge and a fix of
 * source `conflict` starts, counted, with the first conflicting files by name. Refused when the conflict rounds are used up (the caller stops instead).
 */
export declare function recordWorkflowSyncConflict(currentInput: unknown, input: {
    paths: readonly string[];
    baseCommit: string;
    now: string;
}): WorkflowSnapshot;
/**
 * The base branch is merged into a pull request's branch and the merge is on GitHub. The pull request holds the merge, and the candidate is the same change on the new base: its repository entry has the
 * merge commit, its tree and the new base commit, so the next review and the next fix see only Rovara's change (Finding 8). Everything bound to the old candidate's digest (checks, reviews, accepted
 * findings, risk, the pull requests that held it) is renamed to the new one here; the caller that makes a merge of the base a NEW CANDIDATE (decision 67b) drops the checks, reviews and accepted findings again, so
 * a merge is checked and reviewed before the task waits for it. Two ways to get here:
 * - a clean merge, which the worker pushed (WAIT_FOR_MERGE/RUNNING with the merge marked): `previousHeadSha` is the head before it, and the pull request's `syncedFrom` names the head before the run of
 *   clean merges, so a person's approval of that head can carry (the rule is Task 19's). The reviewed tree is the merge's;
 * - a conflict round's fix, which was pushed as a merge commit and recorded as any fix (`recordWorkflowPullRequestUpdate`): the pull request already holds the head. It was code Rovara wrote, so
 *   nothing carries an approval, and `syncedFrom` is not set.
 */
export declare function recordWorkflowBranchSync(currentInput: unknown, input: {
    repositoryId: string;
    number: number;
    headSha: string;
    headTreeSha: string;
    baseCommitSha: string;
    previousHeadSha?: string;
    unverified?: boolean;
    now: string;
}): WorkflowSnapshot;
/** Saves recoverable review input without inventing an independent report or code authority. */
export declare function collectWorkflowFeedbackBundles(currentInput: unknown, input: {
    bundleRefs: unknown;
    threadObservations: unknown;
    /** Per pull request, which of its comments the host records an edit of (`false` = never edited). Comments not listed are unknown. Lessons capture only; absent or malformed means nothing is known. */
    edits?: ReadonlyArray<{
        repositoryId: string;
        number: number;
        edits: Readonly<Record<string, boolean>>;
    }>;
}, now: string): WorkflowSnapshot;
/** Registers immutable reconciled inputs and a separate AI advisory report; never starts code. */
export declare function requestWorkflowFeedbackReview(currentInput: unknown, input: {
    bundleRefs: unknown;
    reviewRef: unknown;
}, now: string): WorkflowSnapshot;
/** Completes the broker-dispatched critic operation for the exact collecting revision. */
export declare function completeWorkflowFeedbackReview(currentInput: unknown, input: {
    expectedRevision: number;
    taskId: string;
    candidateDigest: string;
    operationId: string;
    bundleRefs: unknown;
    reviewRef: unknown;
}, now: string): WorkflowSnapshot;
/**
 * The owner asks AgentX to review the same PR comments again after the review failed, timed out or was interrupted.
 * Allowed only while the task waits for merge with that report (any report but a complete one) pending: the review goes back to COLLECTING on the same bundles (the failed report
 * is kept in the history), so the feedback dispatcher starts a new read-only review. A complete report, another
 * report, or a task that moved on is refused.
 */
export declare function retryWorkflowFeedbackReview(currentInput: unknown, input: {
    reviewDigest: string;
    actor: {
        actorId: string;
        role: "TASK_OWNER" | "PROJECT_ADMIN";
    };
    now: string;
}, authority?: WorkflowOwnerAuthority): WorkflowSnapshot;
/** DEC 254zzz398 (1): the most review rounds Rovara starts on its own for one task. Past it the card says the review limit is reached; the owner can still Retry a failed review or Keep. */
export declare const WORKFLOW_FEEDBACK_AUTO_REVIEW_ROUNDS_MAX = 3;
/**
 * The review rounds a task has used, counted from the records it already keeps (no counter of its own): one round per DISTINCT set of collected comment bundles that was reviewed or is being reviewed,
 * across the review reports kept in `feedbackReviewHistory` and the current `feedbackReview`. A Retry of a failed review and a Request changes review the same bundles again, so they are the same round;
 * new comments (or a new head after a fix) make new bundles and so a new round.
 */
export declare function workflowFeedbackReviewRounds(workflow: Pick<WorkflowSnapshot, "feedbackReview" | "feedbackReviewHistory">): number;
/** The digest of a set of failing checks' names (sorted, so the order they were seen in does not matter). */
export declare function feedbackCiFailuresDigest(checks: readonly string[]): string;
/** The failing checks the owner's card shows: only while a complete review waits for a decision. */
export declare function feedbackCardCiFailures(workflow: Pick<WorkflowSnapshot, "feedbackReview" | "feedbackCiFailures">): FeedbackCiFailures | undefined;
/**
 * CI fails (or stops failing) while the owner's feedback card waits (Plan 6 Task 16): the failing checks are added to the card, or taken off it. Nothing is fixed by this; it changes what the
 * decision is bound to (the workflow's revision moves, so a decision made against the card as it was is refused), and the decision that follows carries the failures into the same round. Only
 * while the card waits: after a decision nothing is added. No names clears the card's failures. A change that is no change is refused.
 */
export declare function recordWorkflowFeedbackCiFailures(currentInput: unknown, input: {
    checks: readonly string[];
    now: string;
}): WorkflowSnapshot;
/** Who decides a feedback round: the task's owner, or Rovara itself under the autonomy its recipe gives (only its own approval of an actionable round, counted). */
export type WorkflowFeedbackActor = {
    actorId: string;
    role: "TASK_OWNER" | "PROJECT_ADMIN";
} | {
    actorId: typeof FEEDBACK_AUTONOMY_ACTOR_ID;
    role: "ROVARA_AUTONOMY";
    autonomy: WorkflowFeedbackAutonomy;
};
/**
 * Requires fresh bindings supplied by the reconciler; dispatch must independently reconcile again.
 * Rovara's own decision (`ROVARA_AUTONOMY`, Plan 6 Task 16) can only approve, with no note, under `FEEDBACK_AUTO_ROUNDS_MAX`: it counts as a round, marks the fix as a feedback fix, and does not carry
 * the earlier code's review rounds over. A person's decision is never counted.
 */
export declare function decideWorkflowFeedbackFindings(currentInput: unknown, input: {
    requestId: string;
    expectedRevision: number;
    reviewDigest: string;
    proposalDigest: string;
    bundleDigests: string[];
    selectedFindingIds: string[];
    decision: "APPROVE" | "REQUEST_CHANGES" | "DISMISS";
    ownerNote?: string;
}, actor: WorkflowFeedbackActor, now: string, authority?: WorkflowOwnerAuthority): WorkflowSnapshot;
/**
 * A new workflow. A Rovara Code version 2 task (`definitionVersion: "1.1.0"`) passes `understand: true` and starts at UNDERSTAND/READY: Understand reads the
 * intent before any plan is written. `pathFrom` says who chose the path (the request, Understand, or a hand-off) and is kept on `intent`; a version 1 task
 * has neither (its snapshot refuses `intent`).
 */
export declare function createWorkflowSnapshot(input: {
    taskId: string;
    ownerId: string;
    now: string;
    path?: WorkflowPath;
    checkPolicy?: WorkflowCheckPolicyInput;
    program?: WorkflowProgram;
    definitionVersion?: WorkflowDefinitionVersion;
    understand?: boolean;
    pathFrom?: WorkflowIntent["pathFrom"];
}): WorkflowSnapshot;
/**
 * Rovara Code version 2: Understand runs (the first time, again after a person answered, or after a retry): UNDERSTAND/READY or BLOCKED becomes RUNNING. The task must be a 1.1.0 workflow.
 */
export declare function startWorkflowUnderstand(currentInput: unknown, now: string): WorkflowSnapshot;
/** Rovara Code version 2: the plan step runs after Understand: PLAN/READY becomes RUNNING. */
export declare function startWorkflowPlanAfterUnderstand(currentInput: unknown, now: string): WorkflowSnapshot;
/**
 * A version 1.0.0 task (Understand off: the start named the path and the request went straight to planning): the plan step runs again after the owner asked for changes, PLAN/READY becomes RUNNING.
 * There is no assessment to plan from; the planner is given the request and the owner's words instead.
 */
export declare function startWorkflowPlanWithoutUnderstand(currentInput: unknown, now: string): WorkflowSnapshot;
/**
 * What Understand found, recorded (`assessment` is the broker's checked, redacted copy of the model's answer; it is checked here once more):
 * - `ready` goes to PLAN/READY, with the path (a path the request gave wins; a Full path asks for requirements first);
 * - `questions` wait for a person at UNDERSTAND/WAITING while fewer than UNDERSTAND_ROUNDS_MAX rounds were asked; a round after that is treated as `ready`, each question
 *   turned into the assumption it would have been answered with;
 * - `answer` (a question that needs no code change) ends the task Answered: `answerWorkflowIntent`.
 */
export declare function recordIntentAssessment(currentInput: unknown, input: {
    expectedRevision: number;
    assessment: unknown;
    now: string;
}): WorkflowSnapshot;
/** The producer an answer's artifact names: the answer is a model's words, kept as untrusted as a plan is. */
export declare const WORKFLOW_ANSWER_PRODUCER = "agentx-worker-untrusted";
/**
 * Rovara Code version 2: Understand found that the person asked a question that needs no code change. The task ends CLOSED/COMPLETE with the outcome ANSWERED, the answer kept on
 * `intent` and as an `{ type: "answer" }` artifact (`artifact` names the file the answer was read from). `assessment` is the broker's checked copy of the model's answer; it is cleaned
 * and checked here again, and nothing in it can do more than be read: no stage, path or decision comes from it.
 */
export declare function answerWorkflowIntent(currentInput: unknown, input: {
    expectedRevision: number;
    assessment: unknown;
    artifact: {
        id: string;
        objectKey: string;
        createdAt: string;
    };
    now: string;
}): WorkflowSnapshot;
/** The answer a closed task kept, or undefined: only an ANSWERED workflow has one. */
export declare function workflowAnswer(workflow: Pick<WorkflowSnapshot, "outcome" | "intent">): Extract<IntentAssessment, {
    kind: "answer";
}> | undefined;
/** Answers that cannot be taken, with the error code the broker answers them under: `INTENT_NOT_WAITING` (nothing is waiting for them) or `CONFIG_INVALID` (they are not a full, valid set of answers). */
export declare class IntentAnswerRefusal extends WorkflowTransitionError {
    readonly code: "INTENT_NOT_WAITING" | "CONFIG_INVALID";
    constructor(code: "INTENT_NOT_WAITING" | "CONFIG_INVALID", message: string);
}
/**
 * Rovara Code version 2: people answered Understand's questions. Only at UNDERSTAND/WAITING, for the round now asked, at the revision that was read; every open question needs one
 * answer (an option of that question, words, or both), and nothing else is taken. The answers are cleaned (credentials redacted, control characters made spaces) and kept with who
 * gave them, where from, and the questions as they were asked, and Understand runs again (UNDERSTAND/READY; the caller writes the dispatch row in the same transaction).
 * `by` is the person the broker authenticated, never anything from the request's body.
 */
export declare function answerIntentQuestions(currentInput: unknown, input: {
    expectedRevision: number;
    round: number;
    by: {
        actorId: string;
        name: string;
    };
    source: string;
    answers: unknown;
    now: string;
}): WorkflowSnapshot;
/**
 * Understand never came back (or never started) in time: the task ends, closed, with the reason, so it gives its workspace slot back like a task whose plan was rejected.
 * Only an UNDERSTAND step that is READY or RUNNING ends this way.
 */
export declare function endStuckUnderstand(currentInput: unknown, now: string): WorkflowSnapshot;
export declare function submitWorkflowArtifact(currentInput: unknown, input: {
    expectedRevision: number;
    artifact: WorkflowArtifact;
    now: string;
    proposal?: WorkflowCheckProposal;
    noChangeNeeded?: boolean;
}): WorkflowSnapshot;
/**
 * The plan check's result (Rovara Code version 2). The critic's points are advice: they are kept for the person and can neither approve the plan nor move it past
 * PLAN_REVIEW. A `revise` verdict with a blocking point sends the plan back to the planner once (`PLAN_CRITIC_REVISIONS_MAX`), with the points kept; the revised plan is checked
 * again. Every other result, and the second check whatever it says, goes to the person at PLAN_REVIEW with the critiques. `sameModelAsPlanner` notes that the project allows only one model.
 */
export declare function submitPlanCritique(currentInput: unknown, input: {
    expectedRevision: number;
    critique: PlanCritique;
    sameModelAsPlanner?: true;
    now: string;
}): WorkflowSnapshot;
/**
 * The plan check ended with no critique to add: it stopped at a spending limit (`stopped_at_limit`, `limit` says which), or it could not run or give an answer (`done`, so the plan is shown
 * as it was checked so far, which may be not at all). The plan goes to the person; whatever was critiqued before is kept. A check is advice, so it never holds a plan back. It may be closed
 * before it started (`READY`: its start was given up) as well as while it runs.
 */
export declare function closePlanCritique(currentInput: unknown, input: {
    expectedRevision: number;
    status: WorkflowCritique["status"];
    limit?: "planning" | "other";
    sameModelAsPlanner?: true;
    now: string;
}): WorkflowSnapshot;
/**
 * The plan check could not use its model (the account has no access to it): the same check is made again on the next-ranked model. RUNNING goes back to READY at the next revision, so the
 * start of the next attempt has a request ID of its own; the critiques kept so far stay. Bounded by the caller (`CRITIC_MODEL_ATTEMPTS_MAX`): this only moves the workflow.
 */
export declare function retryPlanCritique(currentInput: unknown, input: {
    expectedRevision: number;
    now: string;
}): WorkflowSnapshot;
/**
 * The one revision a blocking point asked for could not be paid for (the planning budget ran out as it ran): the plan goes to the person as it was, with the critic's points and the
 * word that it was not revised. Nothing is paused and no money is asked for, because no person asked for the revision.
 */
export declare function skipPlanRevision(currentInput: unknown, input: {
    expectedRevision: number;
    limit: "planning" | "other";
    now: string;
}): WorkflowSnapshot;
/** Blocks the current step with `reason`; `regressedChecks` names the tests a review-only rerun found regressed. */
export declare function blockWorkflow(currentInput: unknown, reason: string, now: string, detail?: {
    regressedChecks?: readonly string[];
    noChangeFindings?: NoChangeFindings | undefined;
    stop?: {
        limit: string;
        overMicros?: number | undefined;
        spentMicros?: number | undefined;
        limitMicros?: number | undefined;
        nextMicros?: number | undefined;
    } | undefined;
    failedE2ERound?: {
        status: "FAILED";
        candidateDigest: string;
        roundId: string;
        groupRunIds: readonly string[];
        admissionSha256: string;
        evidenceSha256: string;
    };
    /** The typed stop of this block (code, cause, who can fix it, action), kept beside its reason; an earlier block's typed stop never carries over. */
    typedStop?: TypedStop | undefined;
}): WorkflowSnapshot;
/** The owner's retry after AgentX gave up opening the draft pull request: ready to publish again. */
export declare function unblockWorkflowPublication(currentInput: unknown, now: string): WorkflowSnapshot;
/**
 * Whether Slack offers Send back to coding: the reviews found a problem the change introduced, a selected check
 * failed, a review-only task's verification stopped (it has no check to retry), coding itself stopped, or the change is
 * ready to publish (for example, its code changed after its checks).
 */
export declare function workflowSendBackOffered(workflow: {
    stage: string;
    state: string;
    blockReason?: string | undefined;
    pullRequests?: readonly unknown[] | undefined;
    checkPolicy?: WorkflowCheckPolicy | undefined;
    candidate?: {
        digest?: string;
    } | undefined;
    reviews?: ReadonlyArray<{
        candidateDigest?: string;
        role?: string;
        provider?: string;
        version?: string;
        status?: string;
        reviewGate?: string | undefined;
        findings?: ReadonlyArray<{
            text?: string;
            file?: string | undefined;
            line?: number | undefined;
            origin?: string;
            advisory?: boolean | undefined;
            blocking?: boolean | undefined;
            severity?: string | undefined;
        } | string> | undefined;
    }> | undefined;
    acceptedFindings?: ReadonlyArray<{
        candidateDigest: string;
        role: string;
        fingerprint: string;
    }> | undefined;
    verification?: {
        candidateDigest?: string;
        results?: ReadonlyArray<{
            status: string;
            broken?: boolean | undefined;
            programNotFound?: boolean | undefined;
            alreadyFailing?: boolean | undefined;
        }> | undefined;
    } | undefined;
    e2e?: {
        required?: boolean | undefined;
        currentRoundId?: string | undefined;
        currentGroupRunIds?: readonly string[] | undefined;
        failedRound?: {
            status: string;
            candidateDigest: string;
            roundId: string;
            groupRunIds: readonly string[];
            admissionSha256: string;
            evidenceSha256: string;
        } | undefined;
    } | undefined;
}): boolean;
/**
 * The owner sends blocked work (or a change ready to publish) back to coding. Only the task owner may; it records a
 * REQUEST_CHANGES decision with source SEND_BACK. The candidate, its checks and its reviews stay until the next
 * coding run's candidate replaces them. A pull request AgentX already opened for part of the change would be left
 * on old code, so that is refused.
 */
export declare function returnWorkflowToImplementation(currentInput: unknown, input: {
    requestId: string;
    actorId: string;
    reason: string;
    now: string;
    source?: "SEND_BACK" | "FINDINGS";
}, authority?: WorkflowOwnerAuthority): WorkflowSnapshot;
declare const wholeTaskSpendBrand: unique symbol;
/**
 * Model spend, in US dollars, of the WHOLE task so far (planning, every coding run, checks and reviews, from the task's cost records), not of the current plan version or round. The
 * automatic-fixing cap is per task, so a number that counts less lets automatic fixing spend past it. The brand makes a caller say so through `wholeTaskSpendUsd`.
 */
export type WholeTaskSpendUsd = number & {
    readonly [wholeTaskSpendBrand]: true;
};
export declare function wholeTaskSpendUsd(usd: number): WholeTaskSpendUsd;
/** The money inputs of one more automatic round. All three are required by the policy and by the guard functions below. */
export interface WorkflowAutoSpend {
    /** Whole-task spend so far. */
    spentUsd: WholeTaskSpendUsd;
    /** The estimate of one more round. */
    roundEstimateUsd: number;
    /** The most automatic fixing may spend on one task (default 15). */
    capUsd: number;
}
/**
 * Why one more automatic round is not allowed by the money: `inputs-missing` when any number is absent or not a finite, non-negative number (never read as zero), `spend-cap` when
 * spent plus the estimate is over the cap. Undefined when it fits. Used by the policy and held again by the two guard functions.
 */
export declare function workflowAutoSpendRefusal(spend: Partial<WorkflowAutoSpend> | undefined): "inputs-missing" | "spend-cap" | undefined;
/**
 * The request ID of one automatic action on one workflow revision. It depends only on the task, the revision the action was decided on and the kind of action, so a repeated trigger
 * (a recovered dispatch, the reconciler running again) reaches the idempotency check with the same key, and only one of two writers on the same revision can win.
 */
export declare function workflowAutoActionRequestId(taskId: string, revision: number, action: "AUTO_FIX" | "AUTO_RETRY"): string;
/** How many automatic actions a workflow's decisions already hold, for the automatic limits. Derived from the decisions only: nothing else is stored. */
export interface WorkflowAutoFixCounts {
    /** Automatic send backs recorded since the plan's last approval. */
    sendBacksSincePlanApproval: number;
    /** Automatic send backs and retries in the whole task. */
    actions: number;
    /** Automatic retries recorded for this stage and this candidate (undefined: a stage with no candidate yet). */
    retriesFor: (stage: (typeof WORKFLOW_AUTO_STAGES)[number], candidateDigest: string | undefined) => number;
}
/** Whether a decision is an automatic re-run after a merge of the base (decision 70(c)): a retry with exactly that reason. It has its own daily allowance and does not use the task's lifetime automatic actions. */
export declare const isBaseMergedRetry: (decision: WorkflowDecision) => boolean;
/** How many automatic re-runs after a merge of the base the decisions hold that were made in the 24 hours before `nowMs`. */
export declare function baseMergedRetriesToday(decisions: readonly WorkflowDecision[], nowMs: number): number;
export declare function workflowAutoFixCounts(decisions: readonly WorkflowDecision[]): WorkflowAutoFixCounts;
/**
 * The broker, by itself, sends blocked checks or reviews back to coding (automatic fixing). It records a REQUEST_CHANGES decision by the AGENTX actor with source AUTO_FIX and is
 * otherwise the same move as the owner's Send back. It is a different function on purpose: it can only make this one move, from a blocked VERIFY or REVIEW, and never approves, skips,
 * rejects, publishes or acts in a plan review or a pull request. It holds the limits itself (2 per approved plan version, 6 automatic actions in all), so the policy cannot be bypassed,
 * and it refuses a stale revision. It also refuses when the whole-task spend plus one more round is over the cap or any money input is missing (`workflowAutoSpendRefusal`). The request ID is derived (`workflowAutoActionRequestId`): the same call again, on the same revision, returns the workflow as it already is.
 * Whether to call it is the policy's decision (`autoFixDecision`); the owner pressing Send back first makes this one fail with an out-of-date revision.
 */
export declare function returnWorkflowToImplementationAutomatically(currentInput: unknown, input: {
    expectedRevision: number;
    reason: string;
    spend: WorkflowAutoSpend;
    now: string;
}): WorkflowSnapshot;
/**
 * The decision that records one automatic retry of a blocked stage (AUTO_RETRY), for the broker to append in the same write that runs the retry (the existing Retry route for that
 * stage). Refuses a stale revision, a stage that is not the blocked one, and a second automatic retry of the same stage for the same candidate, and holds the 6-action limit. The same
 * call again on the same revision returns the decision already recorded (`current.decisions` holds it): the caller must not append it twice.
 */
export declare function workflowAutomaticRetryDecision(currentInput: unknown, input: {
    expectedRevision: number;
    stage: (typeof WORKFLOW_AUTO_STAGES)[number];
    reason: string;
    spend: WorkflowAutoSpend;
    now: string;
}): WorkflowDecision;
/**
 * The code each repository's pull request holds, by repository, for judging whether an approved fix changed anything:
 * GitHub's tree for its head as recorded, whatever the pull request's state; else, for a pull request recorded without one,
 * the tree of the reviewed code it was opened or last updated with when that is the current candidate (or a collected
 * feedback bundle's). A repository with no pull request keeps the current candidate's tree. Undefined when the task has no
 * open pull request, or an open one's code is not known.
 */
export declare function workflowPullRequestTrees(workflow: WorkflowSnapshot): Map<string, string> | undefined;
/** The note recorded with the owner's "Keep the pull request as it is" (a dismissal of the approved fix that changed nothing). */
export declare const WORKFLOW_KEEP_PULL_REQUESTS_NOTE = "The owner kept the pull request as it is.";
/**
 * Whether Slack offers "Keep the pull request as it is": an approved fix changed nothing, and the code, checks and reviews
 * the pull requests hold are still the task's, so it can simply wait for the merge again.
 */
export declare function workflowKeepPullRequestsOffered(workflow: WorkflowSnapshot): boolean;
/** The owner keeps the pull requests as they are after an approved fix changed nothing: the task waits for the merge again. */
export declare function keepWorkflowPullRequests(currentInput: unknown, input: {
    requestId: string;
    actorId: string;
    now: string;
}, authority?: WorkflowOwnerAuthority): WorkflowSnapshot;
/**
 * One problem a send-back asks the coder to fix. `text` from a review, or naming a regressed test, is untrusted output.
 * `regressed`: a test that passed before this change and fails now (WORKFLOW_REGRESSION_INSTRUCTION says what to do).
 */
export interface WorkflowSendBackProblem {
    source: "code review" | "security review" | "check";
    text: string;
    regressed?: true;
    /** A failed check: the command it ran (as the checks list shows it) and the last lines of its output, so the coder is told what failed, not only which check (2.4). Only the coder's prompt shows them. */
    command?: string;
    outputTail?: string;
}
/** A review finding as a send-back problem: its text, then "(file:line)" when the reviewer named where. */
export declare function workflowFindingProblem(role: "CRITIC" | "SECURITY", finding: {
    text: string;
    file?: string | undefined;
    line?: number | undefined;
}): WorkflowSendBackProblem;
/** How many of the owner's plan-review instructions a coding run is given (the newest). */
export declare const OWNER_PLAN_INSTRUCTIONS_MAX = 5;
/** The longest one of them, in characters. */
export declare const OWNER_PLAN_INSTRUCTION_MAX_CHARS = 500;
/**
 * The owner's own instructions from plan review: the reasons of their Request changes decisions at the plan gate, the newest few, each cut to 500 characters. Only those: not the
 * owner's page comments, thread replies, check or review output, Rovara's own decisions (actor AGENTX) or a decision made another way than the gate (a send-back, a feedback decision).
 * The coding prompt repeats them as the owner's words, and the worker keeps them through conversation compaction (the `workflowApprovedPlan` field), so what counts as one is decided here, once.
 */
export declare function ownerPlanInstructions(workflow: Pick<WorkflowSnapshot, "decisions">): string[];
/**
 * The problems a send-back asks the coder to fix, about the current code only: each review finding the change
 * introduced, as "text (file:line)", each selected check that failed, as "<label> failed", and each test a review-only
 * rerun found regressed, as "<test> passed before this change and fails now". Pre-existing findings, and reviews or
 * checks of older code, are left out.
 */
export declare function sendBackProblems(workflow: WorkflowSnapshot, describeApplicationCode?: (code: string) => string | undefined): WorkflowSendBackProblem[];
/** The problems as plain lines, "- [code review] text (file:line)" and "- check <label> failed", for people to read. */
export declare function sendBackInstructions(workflow: WorkflowSnapshot): string;
/** A blocking review finding as the owner sees it, to accept or send back: `findingId` is its fingerprint. */
export interface WorkflowOpenFinding {
    findingId: string;
    role: "CRITIC" | "SECURITY";
    text: string;
    file?: string;
    line?: number;
}
/**
 * The blocking review findings of the current code the owner has not accepted yet, in review order (code review, then
 * security review), each once. Pre-existing and advisory findings, and those of reviews of older code, are not listed.
 */
export declare function openReviewFindings(workflow: WorkflowSnapshot): WorkflowOpenFinding[];
/** Whether the owner accepted this finding of this review role for the workflow's current candidate. */
export declare function workflowFindingAccepted(workflow: Pick<WorkflowSnapshot, "candidate" | "acceptedFindings">, role: "CRITIC" | "SECURITY", finding: {
    text: string;
    file?: string | undefined;
    line?: number | undefined;
}): boolean;
/** Whether Slack offers Resolve findings: the reviews are blocked and a finding the change introduced is still open. */
export declare function workflowResolveFindingsOffered(workflow: WorkflowSnapshot): boolean;
/** The owner's answer for one finding: accept it with a reason (1 to 500 characters), or send it to coding with optional instructions (up to 1,000). */
export declare const WorkflowFindingResolutionSchema: z.ZodObject<{
    findingId: z.ZodString;
    action: z.ZodEnum<{
        ACCEPT: "ACCEPT";
        FIX: "FIX";
    }>;
    note: z.ZodString;
}, z.core.$strict>;
export type WorkflowFindingResolution = z.infer<typeof WorkflowFindingResolutionSchema>;
/** The resolution of every blocking finding, at the workflow revision and candidate the owner saw. */
export declare const WorkflowResolveFindingsInputSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    candidateDigest: z.ZodString;
    resolutions: z.ZodArray<z.ZodObject<{
        findingId: z.ZodString;
        action: z.ZodEnum<{
            ACCEPT: "ACCEPT";
            FIX: "FIX";
        }>;
        note: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WorkflowResolveFindingsInput = z.infer<typeof WorkflowResolveFindingsInputSchema>;
/**
 * The owner resolves every blocking review finding of the current code: each is accepted with a reason (recorded for
 * this candidate, so it never blocks it again) or sent to coding. Owner only, at the exact revision and candidate. Any
 * fix returns the task to coding (the accepted ones are recorded as well); with every finding accepted and no other
 * review problem the change is ready for its pull request. A repeated request ID changes nothing.
 */
export declare function resolveWorkflowReviewFindings(currentInput: unknown, rawInput: unknown, actor: {
    actorId: string;
}, options: {
    now: string;
}, authority?: WorkflowOwnerAuthority): WorkflowSnapshot;
/**
 * Whether two answer lists choose the same option for the same decisions, whatever their order. Stored decisions come
 * back from DynamoDB with their maps in any order, so answers are never compared as JSON text.
 */
export declare function sameAnswers(a: ReadonlyArray<{
    decisionId: string;
    optionId: string;
}>, b: ReadonlyArray<{
    decisionId: string;
    optionId: string;
}>): boolean;
export declare function decideWorkflow(currentInput: unknown, requestInput: unknown, actor: {
    actorId: string;
    role: "TASK_OWNER" | "PROJECT_ADMIN";
}, options: {
    now: string;
    allowedSkipStages: readonly WorkflowStage[];
    /** The decided plan's decisions; required when the request carries answers. Absent for a Markdown document. */
    decisions?: ReadonlyArray<{
        id: string;
        optionIds: readonly string[];
        recommended: string;
    }>;
    via?: "PAGE";
    authority?: WorkflowOwnerAuthority;
    /** Digest of the graph loaded from the current coding-plan artifact, when present. */
    workBreakdownDigest?: string;
    /** The current plan's `noChangeNeeded`, as the broker read it from the checked document (with the plan's title as the restatement); needed to close the plan as answered. */
    noChangeNeeded?: NoChangeNeeded & {
        restatement: string;
    };
}): WorkflowSnapshot;
export { workflowCheckCommandText } from "./workflow-check-input.js";
export { rovaraWords, BASE_MERGED_RETRIES_PER_DAY, BASE_MERGED_RETRY_REASON, BASE_MERGED_RECHECKING_MILESTONE, BASE_MERGED_NEEDS_YOU_MILESTONE, WORKFLOW_NOT_RUN_PREFIX, isStepNotRunReason, openSecondReviewFindings, secondReviewBlockFinding, WORKFLOW_SECOND_REVIEW_LINE_MAX, WorkflowSecondReviewBlockSchema, type WorkflowSecondReviewBlock, ActorIdSchema, WORKFLOW_PLAN_MAX_BYTES, WORKFLOW_AUTO_PUBLISH_FAILED_MESSAGE, WORKFLOW_AUTO_PUBLISH_FAILED_WORDS, isAutoPublishFailedReason, WORKFLOW_BLOCK_REASONS, CHECKS_NOT_PASSED_REASON, CHECKS_NOT_PASSED_LEGACY_REASON, CHECKS_NOT_PASSED_PRIOR_REASON, CHECKS_BROKEN_LEGACY_REASON, blockReasonSentence, isPlanUnreadableBlockReason, WORKFLOW_REGRESSED_CHECKS_MAX, WORKFLOW_REGRESSED_CHECK_MAX, WORKFLOW_CHECK_OUTPUT_TAIL_MAX, CandidateRepositorySchema, CandidateManifestSchema, candidateRepositoryChanged, repositoriesNeedingPullRequest, VerificationResultsSchema, workflowCheckResultCleared, WorkflowVerificationRetrySchema, WorkflowReviewFindingSchema, type WorkflowReviewFinding, WORKFLOW_REVIEW_FAILURE_REASONS, WORKFLOW_REVIEW_MODEL_FAILURE_PATTERN, WorkflowReviewReportSchema, type WorkflowReviewReport, findingBlocks, reviewFindingBlocks, reviewNoteFindings, workflowFindingFingerprint, WorkflowAcceptedFindingSchema, WORKFLOW_ACCEPTED_FINDINGS_MAX, type AcceptedFindingRef, findingAccepted, blockingFindings, ungatedBlockingFindings, reviewCleared, WorkflowPullRequestSchema, FeedbackIdSchema, FeedbackObjectKeySchema, FeedbackCommentRefSchema, WorkflowFeedbackBundleMetadataSchema, WorkflowFeedbackBundleRefSchema, WorkflowFeedbackPrioritySchema, WorkflowFeedbackAssessmentSchema, WorkflowFeedbackFindingRefSchema, WorkflowFeedbackCandidateBindingSchema, WorkflowFeedbackReviewMetadataSchema, WorkflowFeedbackReviewRefSchema, WorkflowFeedbackNoteSchema, WorkflowFeedbackDecisionSchema, WorkflowFeedbackApprovalBindingSchema, ReviewedWorkflowFeedbackSchema, WorkflowFeedbackThreadObservationSchema, FeedbackThreadObservationsSchema, WorkflowFeedbackReviewSchema, WorkflowFeedbackShownSchema, FEEDBACK_SHOWN_MAX_ROUNDS, FEEDBACK_SHOWN_MAX_IDS, WorkflowStageSchema, WorkflowStateSchema, WorkflowProgramStepSchema, WorkflowProgramSchema, WorkflowObjectKeySchema, WorkflowArtifactSchema, WORKFLOW_DECISION_ANSWERS_MAX, WORKFLOW_DECISION_COMMENTS_MAX, PlanDecisionIdSchema, PlanOptionIdSchema, WorkflowAnswerSchema, WorkflowDecisionSchema, WorkflowDecisionRecordSchema, WORKFLOW_AGENTX_ACTOR_ID, WORKFLOW_AUTO_STAGES, WORKFLOW_AUTO_SEND_BACK_LIMIT, WORKFLOW_AUTO_RETRY_LIMIT, WORKFLOW_AUTO_ACTION_LIMIT, WorkflowAutoActionSchema, WorkflowCheckSchema, type WorkflowCheck, WORKFLOW_PROPOSED_CHECKS_MAX, WorkflowCheckProposalSchema, WorkflowCheckPolicySchema, type WorkflowCheckPolicy, WorkflowDoubtedCheckSchema, type WorkflowDoubtedCheck, untrustedDoubtedCheckIds, untrustedDoubtsOf, type UntrustedDoubt, PLAN_CHECK_DOUBT_TYPES, type PlanCheckDoubtType, doubtedCheckSentence, workflowSelectedChecks, workflowIsReviewOnly, AGENT_RERUN_MAX, AGENT_RERUN_COMMAND_MAX, agentRerunOutcome, agentRerunSentence, type AgentRerunOutcome, type AgentRerunVerification, WorkflowPathSchema, WorkflowReviewPhaseSchema, WorkflowCanvasLineageSchema, WorkflowCanvasCloseoutSchema, WorkflowCanvasCloseoutAttemptSchema, WorkflowReviewBaseSchema, PROGRAM_ROUNDS_MAX, WORKFLOW_PULL_REQUEST_UPDATE_CAUSES, WORKFLOW_FIX_DROPS_BASE_CHANGES, WorkflowPullRequestUpdateFailureSchema, WorkflowSnapshotShapeSchema, WorkflowSnapshotViewSchema } from "./task-workflow.js";
