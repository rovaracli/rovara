import { z } from "zod";
/** Spec 025 FR-022: an operation a developer started from an AI tool. */
export declare const DeveloperRequesterSchema: z.ZodObject<{
    kind: z.ZodLiteral<"developer">;
    developerId: z.ZodString;
    provider: z.ZodEnum<{
        slack: "slack";
        github: "github";
        oidc: "oidc";
        cloud: "cloud";
        saml: "saml";
    }>;
}, z.core.$strict>;
export declare const OperationRequesterSchema: z.ZodUnion<readonly [z.ZodObject<{
    teamId: z.ZodString;
    userId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"developer">;
    developerId: z.ZodString;
    provider: z.ZodEnum<{
        slack: "slack";
        github: "github";
        oidc: "oidc";
        cloud: "cloud";
        saml: "saml";
    }>;
}, z.core.$strict>]>;
export type DeveloperRequester = z.infer<typeof DeveloperRequesterSchema>;
export type OperationRequester = z.infer<typeof OperationRequesterSchema>;
export declare const OperationKindSchema: z.ZodEnum<{
    prepare: "prepare";
    stop: "stop";
    task: "task";
    publish: "publish";
    close: "close";
    cancel: "cancel";
    maintain: "maintain";
    resume: "resume";
}>;
export declare const OperationStatusSchema: z.ZodEnum<{
    SUCCEEDED: "SUCCEEDED";
    FAILED: "FAILED";
    INTERRUPTED: "INTERRUPTED";
    RUNNING: "RUNNING";
    CANCELLED: "CANCELLED";
    ACCEPTED: "ACCEPTED";
    DISPATCHING: "DISPATCHING";
    CANCEL_REQUESTED: "CANCEL_REQUESTED";
}>;
/** A task request's prompt limit, in UTF-8 bytes. */
export declare const OPERATION_PROMPT_MAX_BYTES = 65536;
export declare const OperationRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    conversationId: z.ZodString;
    prompt: z.ZodString;
}, z.core.$strict>;
export declare const PullRequestRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    repository: z.ZodString;
    title: z.ZodString;
    body: z.ZodOptional<z.ZodString>;
    draft: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const PullRequestLifecycleActionSchema: z.ZodEnum<{
    replace: "replace";
    edit: "edit";
    close: "close";
    revert: "revert";
    append: "append";
    sync: "sync";
    reopen: "reopen";
}>;
export declare const PullRequestLifecycleRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    repository: z.ZodString;
    pullRequestNumber: z.ZodNumber;
    action: z.ZodEnum<{
        replace: "replace";
        edit: "edit";
        close: "close";
        revert: "revert";
        append: "append";
        sync: "sync";
        reopen: "reopen";
    }>;
    title: z.ZodOptional<z.ZodString>;
    body: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const PublicationCheckResultSchema: z.ZodObject<{
    index: z.ZodNumber;
    cwd: z.ZodString;
    executable: z.ZodString;
    exitCode: z.ZodNumber;
    stdout: z.ZodString;
    stderr: z.ZodString;
    startedAt: z.ZodString;
    completedAt: z.ZodString;
    outcome: z.ZodEnum<{
        failed: "failed";
        passed: "passed";
        timed_out: "timed_out";
    }>;
}, z.core.$strict>;
export declare const CodeBuildStatusSchema: z.ZodEnum<{
    SUCCEEDED: "SUCCEEDED";
    FAILED: "FAILED";
    IN_PROGRESS: "IN_PROGRESS";
    STOPPED: "STOPPED";
    FAULT: "FAULT";
    TIMED_OUT: "TIMED_OUT";
}>;
export declare const CodeBuildCheckResultSchema: z.ZodObject<{
    gate: z.ZodString;
    projectName: z.ZodString;
    buildId: z.ZodString;
    status: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        IN_PROGRESS: "IN_PROGRESS";
        STOPPED: "STOPPED";
        FAULT: "FAULT";
        TIMED_OUT: "TIMED_OUT";
    }>;
    requestedSourceVersion: z.ZodString;
    resolvedSourceVersion: z.ZodOptional<z.ZodString>;
    currentPhase: z.ZodOptional<z.ZodString>;
    startedAt: z.ZodOptional<z.ZodString>;
    completedAt: z.ZodOptional<z.ZodString>;
    logsUrl: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const PullRequestResultSchema: z.ZodObject<{
    repository: z.ZodString;
    number: z.ZodNumber;
    url: z.ZodString;
    headBranch: z.ZodString;
    baseBranch: z.ZodString;
    commit: z.ZodString;
    checks: z.ZodArray<z.ZodObject<{
        index: z.ZodNumber;
        cwd: z.ZodString;
        executable: z.ZodString;
        exitCode: z.ZodNumber;
        stdout: z.ZodString;
        stderr: z.ZodString;
        startedAt: z.ZodString;
        completedAt: z.ZodString;
        outcome: z.ZodEnum<{
            failed: "failed";
            passed: "passed";
            timed_out: "timed_out";
        }>;
    }, z.core.$strict>>;
    codeBuildChecks: z.ZodDefault<z.ZodArray<z.ZodObject<{
        gate: z.ZodString;
        projectName: z.ZodString;
        buildId: z.ZodString;
        status: z.ZodEnum<{
            SUCCEEDED: "SUCCEEDED";
            FAILED: "FAILED";
            IN_PROGRESS: "IN_PROGRESS";
            STOPPED: "STOPPED";
            FAULT: "FAULT";
            TIMED_OUT: "TIMED_OUT";
        }>;
        requestedSourceVersion: z.ZodString;
        resolvedSourceVersion: z.ZodOptional<z.ZodString>;
        currentPhase: z.ZodOptional<z.ZodString>;
        startedAt: z.ZodOptional<z.ZodString>;
        completedAt: z.ZodOptional<z.ZodString>;
        logsUrl: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    reconciled: z.ZodBoolean;
    draft: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const PullRequestLifecycleResultSchema: z.ZodObject<{
    action: z.ZodEnum<{
        replace: "replace";
        edit: "edit";
        close: "close";
        revert: "revert";
        append: "append";
        sync: "sync";
        reopen: "reopen";
    }>;
    repository: z.ZodString;
    number: z.ZodNumber;
    url: z.ZodString;
    state: z.ZodEnum<{
        open: "open";
        merged: "merged";
        closed: "closed";
    }>;
    headBranch: z.ZodString;
    baseBranch: z.ZodString;
    previousCommit: z.ZodOptional<z.ZodString>;
    commit: z.ZodString;
    treeSha: z.ZodOptional<z.ZodString>;
    conflicts: z.ZodOptional<z.ZodArray<z.ZodString>>;
    checks: z.ZodArray<z.ZodObject<{
        index: z.ZodNumber;
        cwd: z.ZodString;
        executable: z.ZodString;
        exitCode: z.ZodNumber;
        stdout: z.ZodString;
        stderr: z.ZodString;
        startedAt: z.ZodString;
        completedAt: z.ZodString;
        outcome: z.ZodEnum<{
            failed: "failed";
            passed: "passed";
            timed_out: "timed_out";
        }>;
    }, z.core.$strict>>;
    codeBuildChecks: z.ZodDefault<z.ZodArray<z.ZodObject<{
        gate: z.ZodString;
        projectName: z.ZodString;
        buildId: z.ZodString;
        status: z.ZodEnum<{
            SUCCEEDED: "SUCCEEDED";
            FAILED: "FAILED";
            IN_PROGRESS: "IN_PROGRESS";
            STOPPED: "STOPPED";
            FAULT: "FAULT";
            TIMED_OUT: "TIMED_OUT";
        }>;
        requestedSourceVersion: z.ZodString;
        resolvedSourceVersion: z.ZodOptional<z.ZodString>;
        currentPhase: z.ZodOptional<z.ZodString>;
        startedAt: z.ZodOptional<z.ZodString>;
        completedAt: z.ZodOptional<z.ZodString>;
        logsUrl: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    reconciled: z.ZodBoolean;
    replacementFor: z.ZodOptional<z.ZodNumber>;
    replacedBy: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const OperationSchema: z.ZodObject<{
    id: z.ZodString;
    workspaceId: z.ZodString;
    orgId: z.ZodOptional<z.ZodString>;
    conversationId: z.ZodOptional<z.ZodString>;
    kind: z.ZodEnum<{
        prepare: "prepare";
        stop: "stop";
        task: "task";
        publish: "publish";
        close: "close";
        cancel: "cancel";
        maintain: "maintain";
        resume: "resume";
    }>;
    modelFallbacks: z.ZodOptional<z.ZodArray<z.ZodObject<{
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            pull_request: "pull_request";
            plan_check: "plan_check";
            understand: "understand";
            code_review: "code_review";
            security_review: "security_review";
        }>;
        used: z.ZodString;
        wanted: z.ZodNullable<z.ZodString>;
        reasonCode: z.ZodEnum<{
            POLICY_STALE: "POLICY_STALE";
            DRAFT_STALE: "DRAFT_STALE";
            MODEL_NOT_VERIFIED: "MODEL_NOT_VERIFIED";
            MODEL_STALE: "MODEL_STALE";
            MODEL_FORBIDDEN: "MODEL_FORBIDDEN";
            MODEL_NOT_ALLOWED_IN_PROJECT: "MODEL_NOT_ALLOWED_IN_PROJECT";
            STAGE_LOCKED: "STAGE_LOCKED";
            DIFFERENT_FROM_UNSATISFIABLE: "DIFFERENT_FROM_UNSATISFIABLE";
            LOCK_UNSATISFIABLE: "LOCK_UNSATISFIABLE";
            NO_VERIFIED_CANDIDATE: "NO_VERIFIED_CANDIDATE";
            NEEDS_CONFIRMATION: "NEEDS_CONFIRMATION";
            DEFAULT_MODEL_UNAVAILABLE: "DEFAULT_MODEL_UNAVAILABLE";
            CHATGPT_PLAN_UNAVAILABLE: "CHATGPT_PLAN_UNAVAILABLE";
            MODEL_CALL_REFUSED: "MODEL_CALL_REFUSED";
            CONFIGURED_FALLBACK: "CONFIGURED_FALLBACK";
        }>;
    }, z.core.$strict>>>;
    discardUnpublished: z.ZodOptional<z.ZodBoolean>;
    workflowMode: z.ZodOptional<z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        REVIEW: "REVIEW";
        FEEDBACK_REVIEW: "FEEDBACK_REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
        CHECKS: "CHECKS";
        SETUP_DRAFT: "SETUP_DRAFT";
        SETUP_AGENT: "SETUP_AGENT";
        WIKI_BUILD: "WIKI_BUILD";
        SPEC_WRITE: "SPEC_WRITE";
    }>>;
    workflowE2EAdmission: z.ZodOptional<z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        kind: z.ZodOptional<z.ZodLiteral<"application">>;
        agentSteps: z.ZodOptional<z.ZodLiteral<true>>;
        captureExtras: z.ZodOptional<z.ZodLiteral<true>>;
        taskId: z.ZodString;
        workflowRevision: z.ZodNumber;
        candidateDigest: z.ZodString;
        roundId: z.ZodString;
        groupRunIds: z.ZodArray<z.ZodString>;
        admissionRef: z.ZodObject<{
            key: z.ZodString;
            sha256: z.ZodString;
            byteLength: z.ZodNumber;
        }, z.core.$strict>;
        purpose: z.ZodOptional<z.ZodEnum<{
            baseline: "baseline";
            replay: "replay";
            grounding: "grounding";
        }>>;
        baseCommitSha: z.ZodOptional<z.ZodString>;
        attempt: z.ZodOptional<z.ZodNumber>;
        sourceRoundId: z.ZodOptional<z.ZodString>;
        planArtifactSha256: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    workflowE2EEvidenceRef: z.ZodOptional<z.ZodObject<{
        key: z.ZodString;
        sha256: z.ZodString;
        byteLength: z.ZodNumber;
    }, z.core.$strict>>;
    workflowE2EGroupEvidenceRefs: z.ZodOptional<z.ZodArray<z.ZodObject<{
        groupRunId: z.ZodString;
        evidenceRef: z.ZodObject<{
            key: z.ZodString;
            sha256: z.ZodString;
            byteLength: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>>;
    workflowE2EGroupRunIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    workflowFeedbackReview: z.ZodOptional<z.ZodObject<{
        taskId: z.ZodString;
        workflowRevision: z.ZodNumber;
        candidateDigest: z.ZodString;
    }, z.core.$strict>>;
    workflowFeedbackApproval: z.ZodOptional<z.ZodObject<{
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
    workflowDependencies: z.ZodOptional<z.ZodObject<{
        approval: z.ZodObject<{
            artifactDigest: z.ZodString;
            graphDigest: z.ZodString;
            workflowRevision: z.ZodNumber;
            actorId: z.ZodString;
            runId: z.ZodString;
        }, z.core.$strict>;
        graph: z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            taskId: z.ZodString;
            version: z.ZodNumber;
            items: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                title: z.ZodString;
                description: z.ZodString;
                repository: z.ZodString;
                dependsOn: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        parallel: z.ZodOptional<z.ZodObject<{
            max: z.ZodNumber;
        }, z.core.$strict>>;
        resumeTreeSha: z.ZodOptional<z.ZodString>;
        sequenceStart: z.ZodOptional<z.ZodNumber>;
        peopleRevision: z.ZodOptional<z.ZodNumber>;
        resumeProgress: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
    }, z.core.$strict>>;
    programStepId: z.ZodOptional<z.ZodString>;
    requestId: z.ZodString;
    payloadHash: z.ZodString;
    status: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        INTERRUPTED: "INTERRUPTED";
        RUNNING: "RUNNING";
        CANCELLED: "CANCELLED";
        ACCEPTED: "ACCEPTED";
        DISPATCHING: "DISPATCHING";
        CANCEL_REQUESTED: "CANCEL_REQUESTED";
    }>;
    fence: z.ZodNumber;
    heartbeatAt: z.ZodOptional<z.ZodString>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    result: z.ZodOptional<z.ZodUnknown>;
    error: z.ZodOptional<z.ZodString>;
    requestedBy: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
        teamId: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"developer">;
        developerId: z.ZodString;
        provider: z.ZodEnum<{
            slack: "slack";
            github: "github";
            oidc: "oidc";
            cloud: "cloud";
            saml: "saml";
        }>;
    }, z.core.$strict>]>>;
}, z.core.$strict>;
export declare const TERMINAL_OPERATION_STATUSES: Set<"SUCCEEDED" | "FAILED" | "INTERRUPTED" | "CANCELLED">;
export type Operation = z.infer<typeof OperationSchema>;
export type OperationRequest = z.infer<typeof OperationRequestSchema>;
export type OperationStatus = z.infer<typeof OperationStatusSchema>;
export type PullRequestRequest = z.infer<typeof PullRequestRequestSchema>;
export type PullRequestLifecycleAction = z.infer<typeof PullRequestLifecycleActionSchema>;
export type PullRequestLifecycleRequest = z.infer<typeof PullRequestLifecycleRequestSchema>;
export type PullRequestLifecycleResult = z.infer<typeof PullRequestLifecycleResultSchema>;
export type PublicationCheckResult = z.infer<typeof PublicationCheckResultSchema>;
export type CodeBuildStatus = z.infer<typeof CodeBuildStatusSchema>;
export type CodeBuildCheckResult = z.infer<typeof CodeBuildCheckResultSchema>;
export type PullRequestResult = z.infer<typeof PullRequestResultSchema>;
