import { z } from "zod";
export declare const CHAIN_SESSION_CONTRACT_VERSION: 1;
/** The most events one page of a run's event log holds. */
export declare const CHAIN_RUN_EVENTS_PAGE_MAX = 200;
/** The most runs one page of a list holds. */
export declare const CHAIN_RUN_LIST_PAGE_MAX = 50;
/** The longest an event's text may be, in characters. */
export declare const CHAIN_RUN_EVENT_TEXT_MAX = 500;
export declare const CHAIN_RUN_EVENT_TYPES: readonly ["started", "step_started", "step_ended", "branch", "gate_waiting", "gate_decided", "retrying", "paused", "resumed", "ended"];
export type ChainRunEventType = (typeof CHAIN_RUN_EVENT_TYPES)[number];
export declare const CHAIN_SECTION_KINDS: readonly ["agent", "gate"];
export declare const CHAIN_GATE_STATUSES: readonly ["PENDING", "APPROVED", "DECLINED", "EXPIRED"];
export declare const ChainRunSectionSchema: z.ZodObject<{
    seq: z.ZodNumber;
    stepId: z.ZodString;
    name: z.ZodString;
    kind: z.ZodEnum<{
        agent: "agent";
        gate: "gate";
    }>;
    status: z.ZodEnum<{
        failed: "failed";
        timed_out: "timed_out";
        waiting: "waiting";
        starting: "starting";
        paused: "paused";
        cancelled: "cancelled";
        running: "running";
        succeeded: "succeeded";
    }>;
    attempt: z.ZodNumber;
    startedAt: z.ZodString;
    endedAt: z.ZodOptional<z.ZodString>;
    agent: z.ZodOptional<z.ZodObject<{
        agentId: z.ZodUnion<readonly [z.ZodEnum<{
            "rovara-code": "rovara-code";
            "ticket-triage": "ticket-triage";
            "root-cause-analyst": "root-cause-analyst";
            "code-reviewer": "code-reviewer";
            "deploy-reviewer": "deploy-reviewer";
            "service-reviewer": "service-reviewer";
        }>, z.ZodString]>;
        name: z.ZodString;
        version: z.ZodNumber;
    }, z.core.$strict>>;
    costUsd: z.ZodOptional<z.ZodNumber>;
    stopAtUsd: z.ZodOptional<z.ZodNumber>;
    report: z.ZodOptional<z.ZodString>;
    links: z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>>>;
    pendingApprovals: z.ZodOptional<z.ZodNumber>;
    branchTaken: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        description: z.ZodString;
        fellBack: z.ZodBoolean;
    }, z.core.$strict>>;
    gate: z.ZodOptional<z.ZodObject<{
        prompt: z.ZodString;
        status: z.ZodEnum<{
            PENDING: "PENDING";
            APPROVED: "APPROVED";
            EXPIRED: "EXPIRED";
            DECLINED: "DECLINED";
        }>;
        approvers: z.ZodString;
        confirmUrl: z.ZodOptional<z.ZodString>;
        decidedBy: z.ZodOptional<z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strict>>;
        decidedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    detail: z.ZodOptional<z.ZodObject<{
        kind: z.ZodLiteral<"task">;
        taskId: z.ZodString;
        rovaraCode: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ChainRunSection = z.infer<typeof ChainRunSectionSchema>;
export declare const ChainRunViewSchema: z.ZodObject<{
    contractVersion: z.ZodLiteral<1>;
    sessionId: z.ZodString;
    kind: z.ZodLiteral<"chain">;
    chain: z.ZodObject<{
        chainId: z.ZodString;
        name: z.ZodString;
        version: z.ZodNumber;
    }, z.core.$strict>;
    project: z.ZodString;
    chainOwner: z.ZodObject<{
        kind: z.ZodEnum<{
            member: "member";
            project: "project";
        }>;
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>;
    owner: z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>;
    startedBy: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"member">;
        developerId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"event">;
        triggerId: z.ZodString;
        source: z.ZodString;
        type: z.ZodString;
        title: z.ZodString;
        url: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"schedule">;
        triggerId: z.ZodString;
        scheduledAt: z.ZodString;
    }, z.core.$strict>], "kind">;
    status: z.ZodEnum<{
        failed: "failed";
        timed_out: "timed_out";
        waiting: "waiting";
        paused: "paused";
        cancelled: "cancelled";
        running: "running";
        succeeded: "succeeded";
    }>;
    currentSeq: z.ZodNumber;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    endedAt: z.ZodOptional<z.ZodString>;
    failure: z.ZodOptional<z.ZodObject<{
        reason: z.ZodString;
        message: z.ZodString;
    }, z.core.$strict>>;
    cost: z.ZodObject<{
        spentUsd: z.ZodNumber;
        runLimitUsd: z.ZodNumber;
    }, z.core.$strict>;
    sections: z.ZodArray<z.ZodObject<{
        seq: z.ZodNumber;
        stepId: z.ZodString;
        name: z.ZodString;
        kind: z.ZodEnum<{
            agent: "agent";
            gate: "gate";
        }>;
        status: z.ZodEnum<{
            failed: "failed";
            timed_out: "timed_out";
            waiting: "waiting";
            starting: "starting";
            paused: "paused";
            cancelled: "cancelled";
            running: "running";
            succeeded: "succeeded";
        }>;
        attempt: z.ZodNumber;
        startedAt: z.ZodString;
        endedAt: z.ZodOptional<z.ZodString>;
        agent: z.ZodOptional<z.ZodObject<{
            agentId: z.ZodUnion<readonly [z.ZodEnum<{
                "rovara-code": "rovara-code";
                "ticket-triage": "ticket-triage";
                "root-cause-analyst": "root-cause-analyst";
                "code-reviewer": "code-reviewer";
                "deploy-reviewer": "deploy-reviewer";
                "service-reviewer": "service-reviewer";
            }>, z.ZodString]>;
            name: z.ZodString;
            version: z.ZodNumber;
        }, z.core.$strict>>;
        costUsd: z.ZodOptional<z.ZodNumber>;
        stopAtUsd: z.ZodOptional<z.ZodNumber>;
        report: z.ZodOptional<z.ZodString>;
        links: z.ZodOptional<z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            url: z.ZodString;
        }, z.core.$strict>>>;
        pendingApprovals: z.ZodOptional<z.ZodNumber>;
        branchTaken: z.ZodOptional<z.ZodObject<{
            id: z.ZodString;
            description: z.ZodString;
            fellBack: z.ZodBoolean;
        }, z.core.$strict>>;
        gate: z.ZodOptional<z.ZodObject<{
            prompt: z.ZodString;
            status: z.ZodEnum<{
                PENDING: "PENDING";
                APPROVED: "APPROVED";
                EXPIRED: "EXPIRED";
                DECLINED: "DECLINED";
            }>;
            approvers: z.ZodString;
            confirmUrl: z.ZodOptional<z.ZodString>;
            decidedBy: z.ZodOptional<z.ZodObject<{
                developerId: z.ZodString;
                name: z.ZodString;
            }, z.core.$strict>>;
            decidedAt: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        detail: z.ZodOptional<z.ZodObject<{
            kind: z.ZodLiteral<"task">;
            taskId: z.ZodString;
            rovaraCode: z.ZodBoolean;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ChainRunView = z.infer<typeof ChainRunViewSchema>;
export declare const ChainRunEventSchema: z.ZodObject<{
    seq: z.ZodNumber;
    at: z.ZodString;
    type: z.ZodEnum<{
        branch: "branch";
        started: "started";
        resumed: "resumed";
        paused: "paused";
        ended: "ended";
        step_started: "step_started";
        step_ended: "step_ended";
        gate_waiting: "gate_waiting";
        gate_decided: "gate_decided";
        retrying: "retrying";
    }>;
    stepSeq: z.ZodOptional<z.ZodNumber>;
    text: z.ZodString;
}, z.core.$strict>;
export type ChainRunEvent = z.infer<typeof ChainRunEventSchema>;
/** `GET /v1/app/chain-runs/{id}/events`: a page of the log; `next` is the last `seq` of the page when more follow (pass it back as `after`). */
export declare const ChainRunEventPageSchema: z.ZodObject<{
    events: z.ZodArray<z.ZodObject<{
        seq: z.ZodNumber;
        at: z.ZodString;
        type: z.ZodEnum<{
            branch: "branch";
            started: "started";
            resumed: "resumed";
            paused: "paused";
            ended: "ended";
            step_started: "step_started";
            step_ended: "step_ended";
            gate_waiting: "gate_waiting";
            gate_decided: "gate_decided";
            retrying: "retrying";
        }>;
        stepSeq: z.ZodOptional<z.ZodNumber>;
        text: z.ZodString;
    }, z.core.$strict>>;
    next: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type ChainRunEventPage = z.infer<typeof ChainRunEventPageSchema>;
/** `GET /v1/app/chain-runs/{id}/sections/{seq}/task`: a step's task as Plan 3's task view shows it, read for a reader of the run. */
export declare const ChainStepTaskViewSchema: z.ZodObject<{
    seq: z.ZodNumber;
    taskId: z.ZodString;
    rovaraCode: z.ZodBoolean;
    task: z.ZodObject<{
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
        taskId: z.ZodString;
        money: z.ZodOptional<z.ZodCustom<import("./task-money.js").TaskMoneyV1, import("./task-money.js").TaskMoneyV1>>;
        estimatePending: z.ZodOptional<z.ZodObject<{
            usd: z.ZodNumber;
        }, z.core.$strict>>;
        feature: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            source: z.ZodEnum<{
                tracker: "tracker";
                chosen: "chosen";
                moved: "moved";
                inherited: "inherited";
                confirmed_at_plan: "confirmed_at_plan";
            }>;
        }, z.core.$strict>>>;
        title: z.ZodString;
        project: z.ZodString;
        status: z.ZodEnum<{
            SUCCEEDED: "SUCCEEDED";
            FAILED: "FAILED";
            INTERRUPTED: "INTERRUPTED";
            RUNNING: "RUNNING";
            CANCELLED: "CANCELLED";
            CLOSED: "CLOSED";
            STARTING: "STARTING";
        }>;
        startupReason: z.ZodOptional<z.ZodEnum<{
            unknown: "unknown";
            "own-machine-starting": "own-machine-starting";
        }>>;
        owner: z.ZodOptional<z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strict>>;
        statusView: z.ZodOptional<z.ZodObject<{
            state: z.ZodEnum<{
                failed: "failed";
                queued: "queued";
                checking: "checking";
                merged: "merged";
                planning: "planning";
                closed: "closed";
                needs_you: "needs_you";
                building: "building";
                understanding: "understanding";
                reviewing_design: "reviewing_design";
                paused_budget: "paused_budget";
                ready_to_merge: "ready_to_merge";
                finished_run: "finished_run";
            }>;
            reason: z.ZodOptional<z.ZodString>;
            next: z.ZodOptional<z.ZodString>;
            nextOthers: z.ZodOptional<z.ZodString>;
            retryable: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        standing: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            actions: z.ZodPipe<z.ZodOptional<z.ZodUnknown>, z.ZodTransform<{
                [x: string]: unknown;
                id: string;
                label: string;
                risk: string;
                needsDialog: boolean;
                binding: {
                    [x: string]: unknown;
                    revision: number;
                    digest?: string | undefined;
                };
            }[], unknown>>;
            phase: z.ZodOptional<z.ZodObject<{
                key: z.ZodString;
                words: z.ZodString;
            }, z.core.$loose>>;
            step: z.ZodOptional<z.ZodObject<{
                key: z.ZodString;
                title: z.ZodString;
                state: z.ZodString;
                phase: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>>;
            steps: z.ZodOptional<z.ZodArray<z.ZodObject<{
                key: z.ZodString;
                title: z.ZodString;
                state: z.ZodString;
                phase: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>>>;
            pill: z.ZodObject<{
                key: z.ZodString;
                words: z.ZodString;
                tone: z.ZodString;
                icon: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>;
            waitingOn: z.ZodOptional<z.ZodObject<{
                role: z.ZodString;
                words: z.ZodString;
            }, z.core.$loose>>;
        }, z.core.$loose>>>;
        view: z.ZodCatch<z.ZodOptional<z.ZodType<import("./task-view.js").TaskView, unknown, z.core.$ZodTypeInternals<import("./task-view.js").TaskView, unknown>>>>;
        messages: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
            messageId: z.ZodString;
            source: z.ZodEnum<{
                slack: "slack";
                linear: "linear";
                web: "web";
            }>;
            author: z.ZodObject<{
                developerId: z.ZodString;
                name: z.ZodString;
            }, z.core.$strict>;
            text: z.ZodString;
            at: z.ZodString;
            state: z.ZodEnum<{
                seen: "seen";
                sent: "sent";
                answered: "answered";
            }>;
            seenAt: z.ZodOptional<z.ZodString>;
            answeredAt: z.ZodOptional<z.ZodString>;
            detail: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>>;
        canMessage: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        canRetryFeedback: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        canAnswerQuestions: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        reviewFindings: z.ZodOptional<z.ZodObject<{
            findings: z.ZodArray<z.ZodObject<{
                findingId: z.ZodString;
                role: z.ZodEnum<{
                    CRITIC: "CRITIC";
                    SECURITY: "SECURITY";
                }>;
                text: z.ZodString;
                file: z.ZodOptional<z.ZodString>;
                line: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            resolve: z.ZodBoolean;
            sendBack: z.ZodBoolean;
        }, z.core.$strict>>;
        workflow: z.ZodOptional<z.ZodObject<{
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
            planContent: z.ZodOptional<z.ZodString>;
            workBreakdownDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>;
        e2ePresentation: z.ZodOptional<z.ZodObject<{
            shared: z.ZodObject<{
                schemaVersion: z.ZodLiteral<1>;
                setup: z.ZodObject<{
                    status: z.ZodEnum<{
                        unavailable: "unavailable";
                        proposed: "proposed";
                        "needs-input": "needs-input";
                        "mock-ready": "mock-ready";
                        mixed: "mixed";
                        "runtime-ready": "runtime-ready";
                    }>;
                    selectedTargetIds: z.ZodArray<z.ZodString>;
                    executionPlanDigest: z.ZodNullable<z.ZodString>;
                    blockingInputIds: z.ZodArray<z.ZodString>;
                    mockSubstitutableInputIds: z.ZodArray<z.ZodString>;
                }, z.core.$strict>;
                e2e: z.ZodObject<{
                    status: z.ZodEnum<{
                        FAILED: "FAILED";
                        UNKNOWN: "UNKNOWN";
                        PASS: "PASS";
                    }>;
                    label: z.ZodString;
                    executionPlanDigest: z.ZodNullable<z.ZodString>;
                    expectedGroups: z.ZodNumber;
                    receivedGroups: z.ZodNumber;
                    executedCases: z.ZodNumber;
                    qualifiedCriteria: z.ZodNumber;
                    requiredCriteria: z.ZodNumber;
                    unavailableCriteria: z.ZodNumber;
                    optionalUnavailableCriteria: z.ZodNumber;
                    mockedComponentIds: z.ZodArray<z.ZodString>;
                    observedMockedComponentIds: z.ZodArray<z.ZodString>;
                    unexercisedBehaviors: z.ZodArray<z.ZodString>;
                    policyPresence: z.ZodEnum<{
                        present: "present";
                        absent: "absent";
                    }>;
                    workflowPhase: z.ZodNullable<z.ZodString>;
                    requiredUnexercisedCriteriaIds: z.ZodArray<z.ZodString>;
                }, z.core.$strict>;
                actions: z.ZodArray<z.ZodEnum<{
                    "review-setup": "review-setup";
                    "retry-run": "retry-run";
                    "connect-runtime": "connect-runtime";
                }>>;
            }, z.core.$strict>;
            slackBlocks: z.ZodArray<z.ZodUnknown>;
            pageHtml: z.ZodString;
            mcp: z.ZodObject<{
                scope: z.ZodString;
                view: z.ZodObject<{
                    schemaVersion: z.ZodLiteral<1>;
                    setup: z.ZodObject<{
                        status: z.ZodEnum<{
                            unavailable: "unavailable";
                            proposed: "proposed";
                            "needs-input": "needs-input";
                            "mock-ready": "mock-ready";
                            mixed: "mixed";
                            "runtime-ready": "runtime-ready";
                        }>;
                        selectedTargetIds: z.ZodArray<z.ZodString>;
                        executionPlanDigest: z.ZodNullable<z.ZodString>;
                        blockingInputIds: z.ZodArray<z.ZodString>;
                        mockSubstitutableInputIds: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>;
                    e2e: z.ZodObject<{
                        status: z.ZodEnum<{
                            FAILED: "FAILED";
                            UNKNOWN: "UNKNOWN";
                            PASS: "PASS";
                        }>;
                        label: z.ZodString;
                        executionPlanDigest: z.ZodNullable<z.ZodString>;
                        expectedGroups: z.ZodNumber;
                        receivedGroups: z.ZodNumber;
                        executedCases: z.ZodNumber;
                        qualifiedCriteria: z.ZodNumber;
                        requiredCriteria: z.ZodNumber;
                        unavailableCriteria: z.ZodNumber;
                        optionalUnavailableCriteria: z.ZodNumber;
                        mockedComponentIds: z.ZodArray<z.ZodString>;
                        observedMockedComponentIds: z.ZodArray<z.ZodString>;
                        unexercisedBehaviors: z.ZodArray<z.ZodString>;
                        policyPresence: z.ZodEnum<{
                            present: "present";
                            absent: "absent";
                        }>;
                        workflowPhase: z.ZodNullable<z.ZodString>;
                        requiredUnexercisedCriteriaIds: z.ZodArray<z.ZodString>;
                    }, z.core.$strict>;
                    actions: z.ZodArray<z.ZodEnum<{
                        "review-setup": "review-setup";
                        "retry-run": "retry-run";
                        "connect-runtime": "connect-runtime";
                    }>>;
                }, z.core.$strict>;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        failure: z.ZodOptional<z.ZodObject<{
            category: z.ZodEnum<{
                timed_out: "timed_out";
                setup_failed: "setup_failed";
                interrupted: "interrupted";
                worker_unavailable: "worker_unavailable";
                task_failed: "task_failed";
                publication_failed: "publication_failed";
                budget_exhausted: "budget_exhausted";
            }>;
            stage: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
                setup: "setup";
            }>>>;
            message: z.ZodString;
        }, z.core.$strip>>;
        errorRef: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                workflow_block: "workflow_block";
                operation_failed: "operation_failed";
                setup_check: "setup_check";
                connector_health: "connector_health";
                model_access: "model_access";
                intake_failure: "intake_failure";
            }>;
            code: z.ZodString;
            subject: z.ZodUnion<readonly [z.ZodObject<{
                taskId: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
            }, z.core.$strict>, z.ZodObject<{
                project: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                connectorId: z.ZodString;
            }, z.core.$strict>]>;
            operationId: z.ZodOptional<z.ZodString>;
            at: z.ZodString;
        }, z.core.$strict>>;
        outcome: z.ZodOptional<z.ZodLiteral<"creator_removed">>;
        outcomeReason: z.ZodOptional<z.ZodString>;
        startingRevision: z.ZodNumber;
        client: z.ZodString;
        startedFrom: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        shared: z.ZodBoolean;
        closing: z.ZodOptional<z.ZodBoolean>;
        queue: z.ZodOptional<z.ZodObject<{
            position: z.ZodNumber;
            words: z.ZodOptional<z.ZodString>;
            aheadOf: z.ZodArray<z.ZodString>;
            holding: z.ZodOptional<z.ZodArray<z.ZodObject<{
                taskId: z.ZodString;
                title: z.ZodString;
                needsPerson: z.ZodBoolean;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        queueReason: z.ZodOptional<z.ZodEnum<{
            waiting: "waiting";
            all_need_you: "all_need_you";
            some_running: "some_running";
            company_full: "company_full";
        }>>;
        queueHolders: z.ZodOptional<z.ZodArray<z.ZodObject<{
            taskId: z.ZodString;
            sessionId: z.ZodOptional<z.ZodString>;
            title: z.ZodString;
            needsPerson: z.ZodBoolean;
        }, z.core.$strict>>>;
        queuedStart: z.ZodOptional<z.ZodObject<{
            queuedAt: z.ZodString;
        }, z.core.$strict>>;
        queueStopped: z.ZodOptional<z.ZodString>;
        limitLoweredWhileQueued: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            limitMicros: z.ZodOptional<z.ZodNumber>;
            words: z.ZodString;
            cardWords: z.ZodString;
        }, z.core.$strict>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        events: z.ZodArray<z.ZodObject<{
            at: z.ZodString;
            kind: z.ZodEnum<{
                error: "error";
                message: "message";
                tool: "tool";
                status: "status";
                progress: "progress";
            }>;
            text: z.ZodString;
        }, z.core.$strip>>;
        summary: z.ZodOptional<z.ZodString>;
        changedFiles: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            path: z.ZodString;
            added: z.ZodNumber;
            removed: z.ZodNumber;
        }, z.core.$strip>>>;
        artifacts: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            size: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strip>>>;
        pullRequests: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            number: z.ZodNumber;
            url: z.ZodString;
            state: z.ZodEnum<{
                open: "open";
                merged: "merged";
                closed: "closed";
            }>;
        }, z.core.$strip>>>;
        unpublished: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            reasons: z.ZodArray<z.ZodString>;
        }, z.core.$strip>>>;
        share: z.ZodOptional<z.ZodObject<{
            mode: z.ZodEnum<{
                view: "view";
                continue: "continue";
            }>;
            channelId: z.ZodString;
            channelName: z.ZodOptional<z.ZodString>;
            sharedReason: z.ZodEnum<{
                required: "required";
                requested: "requested";
            }>;
            modeReason: z.ZodOptional<z.ZodLiteral<"continue_not_allowed">>;
            threadUrl: z.ZodOptional<z.ZodString>;
            postFailed: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strip>>;
        channelTurns: z.ZodOptional<z.ZodArray<z.ZodObject<{
            author: z.ZodObject<{
                slackUserId: z.ZodString;
                name: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            at: z.ZodString;
            request: z.ZodString;
            outcome: z.ZodString;
        }, z.core.$strip>>>;
        agent: z.ZodOptional<z.ZodObject<{
            agentId: z.ZodUnion<readonly [z.ZodEnum<{
                "rovara-code": "rovara-code";
                "ticket-triage": "ticket-triage";
                "root-cause-analyst": "root-cause-analyst";
                "code-reviewer": "code-reviewer";
                "deploy-reviewer": "deploy-reviewer";
                "service-reviewer": "service-reviewer";
            }>, z.ZodString]>;
            name: z.ZodString;
            version: z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"draft">]>;
            builtin: z.ZodBoolean;
        }, z.core.$strict>>;
        run: z.ZodOptional<z.ZodObject<{
            state: z.ZodEnum<{
                FAILED: "FAILED";
                RUNNING: "RUNNING";
                WAITING_FOR_APPROVAL: "WAITING_FOR_APPROVAL";
                PAUSED_BUDGET: "PAUSED_BUDGET";
                COMPLETE: "COMPLETE";
                CANCELLED: "CANCELLED";
            }>;
            currentStep: z.ZodOptional<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
            }, z.core.$strict>>;
            steps: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                status: z.ZodEnum<{
                    failed: "failed";
                    pending: "pending";
                    done: "done";
                    waiting: "waiting";
                    running: "running";
                }>;
                report: z.ZodOptional<z.ZodString>;
                tools: z.ZodOptional<z.ZodObject<{
                    failures: z.ZodArray<z.ZodObject<{
                        tool: z.ZodString;
                        message: z.ZodString;
                    }, z.core.$strict>>;
                    calls: z.ZodNumber;
                    failed: z.ZodNumber;
                }, z.core.$strict>>;
                unverified: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strip>>;
            pendingApprovals: z.ZodArray<z.ZodObject<{
                approvalId: z.ZodString;
                kind: z.ZodEnum<{
                    step: "step";
                    write: "write";
                }>;
                text: z.ZodString;
                confirmUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            finalReport: z.ZodOptional<z.ZodString>;
            branch: z.ZodOptional<z.ZodString>;
            endReason: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        paused: z.ZodOptional<z.ZodObject<{
            reason: z.ZodLiteral<"budget">;
            spendRequestId: z.ZodOptional<z.ZodString>;
            scope: z.ZodRecord<z.ZodString, z.ZodString>;
            message: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        planningSoFar: z.ZodOptional<z.ZodString>;
        testOffer: z.ZodOptional<z.ZodObject<{
            capUsd: z.ZodNumber;
        }, z.core.$strict>>;
        runEstimate: z.ZodOptional<z.ZodObject<{
            lowUsd: z.ZodNumber;
            highUsd: z.ZodNumber;
            runLimitUsd: z.ZodNumber;
            stopAtUsd: z.ZodNumber;
            basis: z.ZodEnum<{
                default: "default";
                history: "history";
            }>;
            samples: z.ZodNumber;
            minutes: z.ZodOptional<z.ZodObject<{
                low: z.ZodNumber;
                high: z.ZodNumber;
                basis: z.ZodEnum<{
                    default: "default";
                    history: "history";
                }>;
                samples: z.ZodNumber;
            }, z.core.$strict>>;
            updatedAfterPlanning: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        spent: z.ZodOptional<z.ZodObject<{
            usd: z.ZodNumber;
            inputTokens: z.ZodNumber;
            outputTokens: z.ZodNumber;
            runs: z.ZodNumber;
            unpricedRuns: z.ZodNumber;
            updatedAt: z.ZodString;
        }, z.core.$strict>>;
        planRunLimit: z.ZodOptional<z.ZodObject<{
            currentUsd: z.ZodNumber;
            proposedUsd: z.ZodNumber;
            raises: z.ZodBoolean;
        }, z.core.$strict>>;
        sessionId: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodString]>>;
        sessionUrl: z.ZodOptional<z.ZodString>;
        testingNotice: z.ZodOptional<z.ZodObject<{
            state: z.ZodLiteral<"needs_repair">;
            text: z.ZodString;
        }, z.core.$strict>>;
        runLimit: z.ZodOptional<z.ZodObject<{
            limitUsd: z.ZodNumber;
            spendRequestId: z.ZodOptional<z.ZodString>;
            canAskAgain: z.ZodBoolean;
            askAgainAfter: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        verificationReport: z.ZodOptional<z.ZodObject<{
            reviewOnly: z.ZodBoolean;
            ciBasis: z.ZodOptional<z.ZodEnum<{
                required: "required";
                all_checks: "all_checks";
            }>>;
            passed: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
            }, z.core.$strict>>;
            failed: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                summary: z.ZodString;
            }, z.core.$strict>>;
            notChecked: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                reason: z.ZodString;
            }, z.core.$strict>>;
            testsAdded: z.ZodArray<z.ZodObject<{
                repository: z.ZodString;
                path: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        proofTable: z.ZodOptional<z.ZodObject<{
            rows: z.ZodArray<z.ZodObject<{
                claimId: z.ZodString;
                requirement: z.ZodString;
                evidence: z.ZodArray<z.ZodObject<{
                    kind: z.ZodEnum<{
                        check: "check";
                        scenario: "scenario";
                    }>;
                    label: z.ZodString;
                    state: z.ZodEnum<{
                        failed: "failed";
                        passed: "passed";
                        proven: "proven";
                        not_checked: "not_checked";
                    }>;
                    detail: z.ZodOptional<z.ZodEnum<{
                        "fails on old code": "fails on old code";
                        "passes on old code too": "passes on old code too";
                        "not run on old code": "not run on old code";
                        "no API diff": "no API diff";
                        "API fields changed": "API fields changed";
                        "no baseline to compare": "no baseline to compare";
                        "before and after screenshots": "before and after screenshots";
                    }>>;
                }, z.core.$strict>>;
                result: z.ZodEnum<{
                    failed: "failed";
                    passed: "passed";
                    proven: "proven";
                    partly_tested: "partly_tested";
                    not_tested: "not_tested";
                }>;
            }, z.core.$strict>>;
            notTested: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    check: "check";
                    environment: "environment";
                    claim: "claim";
                    scenario: "scenario";
                    mocked_service: "mocked_service";
                    not_selected: "not_selected";
                }>;
                id: z.ZodString;
                text: z.ZodString;
                reason: z.ZodString;
            }, z.core.$strict>>;
            testProofLines: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
        evidence: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            candidateDigest: z.ZodString;
            environment: z.ZodObject<{
                tier: z.ZodEnum<{
                    sandbox: "sandbox";
                    preview: "preview";
                    shared: "shared";
                }>;
                envRevision: z.ZodNumber;
                services: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    mode: z.ZodEnum<{
                        preprod: "preprod";
                        mocked: "mocked";
                        "live-forbidden": "live-forbidden";
                    }>;
                    fixtureRevision: z.ZodOptional<z.ZodNumber>;
                    schemaVersion: z.ZodOptional<z.ZodNumber>;
                    recordedAt: z.ZodOptional<z.ZodString>;
                    unrecordedAnswered: z.ZodOptional<z.ZodNumber>;
                    newAnswers: z.ZodOptional<z.ZodNumber>;
                    newAnswersDigest: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
                dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    backing: z.ZodEnum<{
                        none: "none";
                        local: "local";
                        project_image: "project_image";
                        emulated: "emulated";
                        test_account: "test_account";
                        vendor_test: "vendor_test";
                        fake: "fake";
                    }>;
                    label: z.ZodEnum<{
                        real: "real";
                        not_available: "not_available";
                        test_account: "test_account";
                        vendor_test: "vendor_test";
                        real_project_image: "real_project_image";
                        company_approved: "company_approved";
                        rovara_local_aws: "rovara_local_aws";
                        recorded_fake: "recorded_fake";
                        hand_written_fake: "hand_written_fake";
                        rovara_made_fake: "rovara_made_fake";
                        faked_by_tests: "faked_by_tests";
                    }>;
                    imageDigest: z.ZodOptional<z.ZodString>;
                    fixtureRevision: z.ZodOptional<z.ZodNumber>;
                    recordedAt: z.ZodOptional<z.ZodString>;
                    approvedAt: z.ZodOptional<z.ZodString>;
                    mockSpecResult: z.ZodOptional<z.ZodEnum<{
                        matches: "matches";
                        mismatch: "mismatch";
                        no_spec: "no_spec";
                    }>>;
                    mockSpecVendor: z.ZodOptional<z.ZodEnum<{
                        github: "github";
                        stripe: "stripe";
                    }>>;
                    madeUpAnswers: z.ZodOptional<z.ZodNumber>;
                    testsNotRun: z.ZodOptional<z.ZodNumber>;
                    fellBack: z.ZodOptional<z.ZodObject<{
                        from: z.ZodEnum<{
                            local: "local";
                            project_image: "project_image";
                            emulated: "emulated";
                            test_account: "test_account";
                            vendor_test: "vendor_test";
                        }>;
                        reason: z.ZodEnum<{
                            test_account_unreachable: "test_account_unreachable";
                            test_account_expired: "test_account_expired";
                            test_account_busy: "test_account_busy";
                            did_not_start: "did_not_start";
                        }>;
                    }, z.core.$strict>>;
                    startedMs: z.ZodOptional<z.ZodNumber>;
                    usage: z.ZodOptional<z.ZodObject<{
                        requests: z.ZodNumber;
                        unmatched: z.ZodNumber;
                        faults: z.ZodNumber;
                    }, z.core.$strict>>;
                }, z.core.$strict>>>;
                data: z.ZodLiteral<"synthetic">;
                accounts: z.ZodArray<z.ZodObject<{
                    profileId: z.ZodString;
                    kind: z.ZodEnum<{
                        run_scoped: "run_scoped";
                        registered: "registered";
                    }>;
                }, z.core.$strict>>;
            }, z.core.$strict>;
            checks: z.ZodArray<z.ZodObject<{
                checkId: z.ZodString;
                kind: z.ZodEnum<{
                    other: "other";
                    build: "build";
                    security: "security";
                    test: "test";
                    lint: "lint";
                    typecheck: "typecheck";
                    migration: "migration";
                    smoke: "smoke";
                }>;
                label: z.ZodString;
                before: z.ZodEnum<{
                    unknown: "unknown";
                    failed: "failed";
                    passed: "passed";
                    not_run: "not_run";
                    timed_out: "timed_out";
                }>;
                after: z.ZodEnum<{
                    unknown: "unknown";
                    failed: "failed";
                    passed: "passed";
                    not_run: "not_run";
                    timed_out: "timed_out";
                }>;
                class: z.ZodEnum<{
                    fixed: "fixed";
                    passing: "passing";
                    regression: "regression";
                    already_failing: "already_failing";
                    failing_no_before: "failing_no_before";
                    not_rerun: "not_rerun";
                }>;
                durationMs: z.ZodNumber;
                exitCode: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                tests: z.ZodOptional<z.ZodObject<{
                    total: z.ZodNumber;
                    passed: z.ZodNumber;
                    failed: z.ZodNumber;
                    skipped: z.ZodNumber;
                    errored: z.ZodNumber;
                    skippedBefore: z.ZodOptional<z.ZodNumber>;
                    skippedAfter: z.ZodOptional<z.ZodNumber>;
                    absentOnNew: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    absentOnNewCount: z.ZodOptional<z.ZodNumber>;
                    flakyOnRerun: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    flakyOnRerunCount: z.ZodOptional<z.ZodNumber>;
                    names: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        unlisted: z.ZodOptional<z.ZodLiteral<true>>;
                        status: z.ZodEnum<{
                            skipped: "skipped";
                            failed: "failed";
                            passed: "passed";
                            errored: "errored";
                        }>;
                        proof: z.ZodOptional<z.ZodEnum<{
                            proves_change: "proves_change";
                            could_not_run_on_old: "could_not_run_on_old";
                            does_not_prove: "does_not_prove";
                            not_checked: "not_checked";
                            not_applicable: "not_applicable";
                        }>>;
                        durationMs: z.ZodOptional<z.ZodNumber>;
                    }, z.core.$strict>>;
                    newTests: z.ZodArray<z.ZodString>;
                    failureCauses: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        testId: z.ZodString;
                        cause: z.ZodDiscriminatedUnion<[z.ZodObject<{
                            kind: z.ZodLiteral<"change">;
                            paths: z.ZodArray<z.ZodString>;
                            pathsCount: z.ZodNumber;
                            commit: z.ZodOptional<z.ZodString>;
                            basis: z.ZodArray<z.ZodEnum<{
                                named_in_failure: "named_in_failure";
                                own_test_file: "own_test_file";
                            }>>;
                        }, z.core.$strict>, z.ZodObject<{
                            kind: z.ZodLiteral<"unknown">;
                            reason: z.ZodEnum<{
                                no_failure_details: "no_failure_details";
                                no_changed_file_named: "no_changed_file_named";
                                weak_evidence: "weak_evidence";
                                several_changes: "several_changes";
                            }>;
                        }, z.core.$strict>], "kind">;
                    }, z.core.$strict>>>;
                }, z.core.$strict>>;
                coverage: z.ZodOptional<z.ZodObject<{
                    linesChanged: z.ZodNumber;
                    linesCovered: z.ZodNumber;
                    files: z.ZodArray<z.ZodObject<{
                        path: z.ZodString;
                        uncovered: z.ZodArray<z.ZodNumber>;
                    }, z.core.$strict>>;
                    unlistedFiles: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>>;
                findings: z.ZodOptional<z.ZodObject<{
                    tool: z.ZodString;
                    newCount: z.ZodNumber;
                    bySeverity: z.ZodObject<{
                        critical: z.ZodNumber;
                        high: z.ZodNumber;
                        medium: z.ZodNumber;
                        low: z.ZodNumber;
                        info: z.ZodNumber;
                    }, z.core.$strict>;
                    items: z.ZodArray<z.ZodObject<{
                        ruleId: z.ZodString;
                        severity: z.ZodEnum<{
                            low: "low";
                            medium: "medium";
                            high: "high";
                            critical: "critical";
                            info: "info";
                        }>;
                        path: z.ZodString;
                        line: z.ZodNumber;
                        message: z.ZodString;
                    }, z.core.$strict>>;
                    unverified: z.ZodOptional<z.ZodNumber>;
                }, z.core.$strict>>;
                migrations: z.ZodOptional<z.ZodObject<{
                    applied: z.ZodArray<z.ZodString>;
                    rolledBack: z.ZodNullable<z.ZodBoolean>;
                    schemaChanges: z.ZodArray<z.ZodString>;
                }, z.core.$strict>>;
                outputTailRef: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodEnum<{
                        jpeg: "jpeg";
                        webm: "webm";
                        trace_zip: "trace_zip";
                        api_sample_json: "api_sample_json";
                        log_txt: "log_txt";
                    }>;
                    sha256: z.ZodString;
                    bytes: z.ZodNumber;
                    retentionClass: z.ZodEnum<{
                        "evidence-short": "evidence-short";
                        "evidence-std": "evidence-std";
                        "evidence-record": "evidence-record";
                    }>;
                    state: z.ZodEnum<{
                        expired: "expired";
                        withheld: "withheld";
                        available: "available";
                    }>;
                    href: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            selection: z.ZodObject<{
                method: z.ZodEnum<{
                    full: "full";
                    coverage_map: "coverage_map";
                    import_graph: "import_graph";
                    declared: "declared";
                }>;
                selected: z.ZodNumber;
                total: z.ZodNumber;
                mapAgeHours: z.ZodOptional<z.ZodNumber>;
                fallbackReason: z.ZodOptional<z.ZodEnum<{
                    full_suite_on_path: "full_suite_on_path";
                    map_missing: "map_missing";
                    map_stale: "map_stale";
                    unknown_file: "unknown_file";
                    over_selected: "over_selected";
                    no_template: "no_template";
                }>>;
                lastFullRun: z.ZodOptional<z.ZodObject<{
                    at: z.ZodString;
                    status: z.ZodEnum<{
                        failed: "failed";
                        passed: "passed";
                    }>;
                    passed: z.ZodNumber;
                    total: z.ZodNumber;
                    flaky: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>;
            api: z.ZodArray<z.ZodObject<{
                scenarioId: z.ZodString;
                samples: z.ZodArray<z.ZodObject<{
                    kind: z.ZodEnum<{
                        jpeg: "jpeg";
                        webm: "webm";
                        trace_zip: "trace_zip";
                        api_sample_json: "api_sample_json";
                        log_txt: "log_txt";
                    }>;
                    sha256: z.ZodString;
                    bytes: z.ZodNumber;
                    retentionClass: z.ZodEnum<{
                        "evidence-short": "evidence-short";
                        "evidence-std": "evidence-std";
                        "evidence-record": "evidence-record";
                    }>;
                    state: z.ZodEnum<{
                        expired: "expired";
                        withheld: "withheld";
                        available: "available";
                    }>;
                    href: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
                diff: z.ZodEnum<{
                    none: "none";
                    changed: "changed";
                    no_baseline: "no_baseline";
                }>;
                changedPaths: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
            browser: z.ZodArray<z.ZodObject<{
                scenarioId: z.ZodString;
                strip: z.ZodObject<{
                    before: z.ZodArray<z.ZodObject<{
                        kind: z.ZodEnum<{
                            jpeg: "jpeg";
                            webm: "webm";
                            trace_zip: "trace_zip";
                            api_sample_json: "api_sample_json";
                            log_txt: "log_txt";
                        }>;
                        sha256: z.ZodString;
                        bytes: z.ZodNumber;
                        retentionClass: z.ZodEnum<{
                            "evidence-short": "evidence-short";
                            "evidence-std": "evidence-std";
                            "evidence-record": "evidence-record";
                        }>;
                        state: z.ZodEnum<{
                            expired: "expired";
                            withheld: "withheld";
                            available: "available";
                        }>;
                        href: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                    after: z.ZodArray<z.ZodObject<{
                        kind: z.ZodEnum<{
                            jpeg: "jpeg";
                            webm: "webm";
                            trace_zip: "trace_zip";
                            api_sample_json: "api_sample_json";
                            log_txt: "log_txt";
                        }>;
                        sha256: z.ZodString;
                        bytes: z.ZodNumber;
                        retentionClass: z.ZodEnum<{
                            "evidence-short": "evidence-short";
                            "evidence-std": "evidence-std";
                            "evidence-record": "evidence-record";
                        }>;
                        state: z.ZodEnum<{
                            expired: "expired";
                            withheld: "withheld";
                            available: "available";
                        }>;
                        href: z.ZodOptional<z.ZodString>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
                video: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodEnum<{
                        jpeg: "jpeg";
                        webm: "webm";
                        trace_zip: "trace_zip";
                        api_sample_json: "api_sample_json";
                        log_txt: "log_txt";
                    }>;
                    sha256: z.ZodString;
                    bytes: z.ZodNumber;
                    retentionClass: z.ZodEnum<{
                        "evidence-short": "evidence-short";
                        "evidence-std": "evidence-std";
                        "evidence-record": "evidence-record";
                    }>;
                    state: z.ZodEnum<{
                        expired: "expired";
                        withheld: "withheld";
                        available: "available";
                    }>;
                    href: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
                trace: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodEnum<{
                        jpeg: "jpeg";
                        webm: "webm";
                        trace_zip: "trace_zip";
                        api_sample_json: "api_sample_json";
                        log_txt: "log_txt";
                    }>;
                    sha256: z.ZodString;
                    bytes: z.ZodNumber;
                    retentionClass: z.ZodEnum<{
                        "evidence-short": "evidence-short";
                        "evidence-std": "evidence-std";
                        "evidence-record": "evidence-record";
                    }>;
                    state: z.ZodEnum<{
                        expired: "expired";
                        withheld: "withheld";
                        available: "available";
                    }>;
                    href: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>;
                consoleErrors: z.ZodOptional<z.ZodNumber>;
                withheld: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    artifact: z.ZodEnum<{
                        trace: "trace";
                        video: "video";
                    }>;
                    reason: z.ZodEnum<{
                        account_not_run_scoped: "account_not_run_scoped";
                        tier_not_allowed: "tier_not_allowed";
                        data_not_synthetic: "data_not_synthetic";
                        company_setting_off: "company_setting_off";
                        revocation_not_confirmed: "revocation_not_confirmed";
                        size_over_cap: "size_over_cap";
                        upload_failed: "upload_failed";
                    }>;
                }, z.core.$strict>>>;
            }, z.core.$strict>>;
            notTested: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    check: "check";
                    environment: "environment";
                    claim: "claim";
                    scenario: "scenario";
                    mocked_service: "mocked_service";
                    not_selected: "not_selected";
                }>;
                id: z.ZodString;
                text: z.ZodString;
                reason: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        testing: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            result: z.ZodEnum<{
                verified: "verified";
                code_failed: "code_failed";
                partially_verified: "partially_verified";
                blocked_by_environment: "blocked_by_environment";
            }>;
            reasons: z.ZodArray<z.ZodEnum<{
                provider_outage: "provider_outage";
                timed_out: "timed_out";
                check_failed: "check_failed";
                host_blocked: "host_blocked";
                regression_found: "regression_found";
                new_failing_test: "new_failing_test";
                e2e_assertion_failed: "e2e_assertion_failed";
                app_failed: "app_failed";
                round_refused: "round_refused";
                check_could_not_start: "check_could_not_start";
                check_runner_failed: "check_runner_failed";
                check_command_broken: "check_command_broken";
                executor_failed: "executor_failed";
                mock_unavailable: "mock_unavailable";
                runner_busy: "runner_busy";
                test_machine_renewed: "test_machine_renewed";
                test_machine_expired: "test_machine_expired";
                test_machine_unusable: "test_machine_unusable";
                test_machine_drifted: "test_machine_drifted";
                login_failed: "login_failed";
                setup_changed_files: "setup_changed_files";
                leftover_processes: "leftover_processes";
                fails_on_original_code: "fails_on_original_code";
                setup_failed_in_task: "setup_failed_in_task";
                build_host_offline: "build_host_offline";
                browser_runner_missing: "browser_runner_missing";
                full_suite_pending: "full_suite_pending";
                full_suite_not_run: "full_suite_not_run";
                claim_not_tested: "claim_not_tested";
                scenario_not_tested: "scenario_not_tested";
                check_not_run: "check_not_run";
                real_service_not_tested: "real_service_not_tested";
                no_checks_ran: "no_checks_ran";
                evidence_missing: "evidence_missing";
                evidence_unreadable: "evidence_unreadable";
                known_failing_only: "known_failing_only";
            }>>;
            rows: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                command: z.ZodString;
                what: z.ZodOptional<z.ZodString>;
                status: z.ZodEnum<{
                    failed: "failed";
                    passed: "passed";
                    not_run: "not_run";
                    blocked: "blocked";
                    pending: "pending";
                    known_failing: "known_failing";
                }>;
                reason: z.ZodOptional<z.ZodEnum<{
                    provider_outage: "provider_outage";
                    timed_out: "timed_out";
                    check_failed: "check_failed";
                    host_blocked: "host_blocked";
                    regression_found: "regression_found";
                    new_failing_test: "new_failing_test";
                    e2e_assertion_failed: "e2e_assertion_failed";
                    app_failed: "app_failed";
                    round_refused: "round_refused";
                    check_could_not_start: "check_could_not_start";
                    check_runner_failed: "check_runner_failed";
                    check_command_broken: "check_command_broken";
                    executor_failed: "executor_failed";
                    mock_unavailable: "mock_unavailable";
                    runner_busy: "runner_busy";
                    test_machine_renewed: "test_machine_renewed";
                    test_machine_expired: "test_machine_expired";
                    test_machine_unusable: "test_machine_unusable";
                    test_machine_drifted: "test_machine_drifted";
                    login_failed: "login_failed";
                    setup_changed_files: "setup_changed_files";
                    leftover_processes: "leftover_processes";
                    fails_on_original_code: "fails_on_original_code";
                    setup_failed_in_task: "setup_failed_in_task";
                    build_host_offline: "build_host_offline";
                    browser_runner_missing: "browser_runner_missing";
                    full_suite_pending: "full_suite_pending";
                    full_suite_not_run: "full_suite_not_run";
                    claim_not_tested: "claim_not_tested";
                    scenario_not_tested: "scenario_not_tested";
                    check_not_run: "check_not_run";
                    real_service_not_tested: "real_service_not_tested";
                    no_checks_ran: "no_checks_ran";
                    evidence_missing: "evidence_missing";
                    evidence_unreadable: "evidence_unreadable";
                    known_failing_only: "known_failing_only";
                }>>;
                passedTests: z.ZodOptional<z.ZodNumber>;
                madeByRovara: z.ZodOptional<z.ZodLiteral<true>>;
                proofNote: z.ZodOptional<z.ZodString>;
                docsFake: z.ZodOptional<z.ZodString>;
                detail: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        designActions: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            designFirst: z.ZodBoolean;
            skip: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                allowed: z.ZodLiteral<true>;
            }, z.core.$strict>, z.ZodObject<{
                allowed: z.ZodLiteral<false>;
                because: z.ZodEnum<{
                    skip_off: "skip_off";
                    needs_high_risk_approver: "needs_high_risk_approver";
                }>;
                approverName: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>], "allowed">>;
            hint: z.ZodOptional<z.ZodBoolean>;
            retry: z.ZodOptional<z.ZodObject<{
                allowed: z.ZodBoolean;
                retriesLeft: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        pageActions: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            checksRetry: z.ZodOptional<z.ZodObject<{
                canRetry: z.ZodBoolean;
            }, z.core.$strict>>;
            revisePlan: z.ZodOptional<z.ZodObject<{
                canRevise: z.ZodBoolean;
            }, z.core.$strict>>;
            specHold: z.ZodOptional<z.ZodObject<{
                title: z.ZodString;
                message: z.ZodString;
                choices: z.ZodArray<z.ZodEnum<{
                    continue: "continue";
                    retry: "retry";
                    keep: "keep";
                    replan: "replan";
                }>>;
                canChoose: z.ZodBoolean;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        planOneScreen: z.ZodOptional<z.ZodObject<{
            kind: z.ZodEnum<{
                plan: "plan";
                design: "design";
                requirements: "requirements";
            }>;
            label: z.ZodString;
            title: z.ZodString;
            asked: z.ZodString;
            willDo: z.ZodString;
            requirements: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                text: z.ZodString;
                subs: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    text: z.ZodString;
                }, z.core.$strict>>>;
                proof: z.ZodEnum<{
                    check: "check";
                    api: "api";
                    test: "test";
                    browser: "browser";
                    not_planned: "not_planned";
                }>;
                how: z.ZodString;
                baseExpectation: z.ZodEnum<{
                    none: "none";
                    fails_today: "fails_today";
                    keeps_passing: "keeps_passing";
                }>;
                countsWith: z.ZodOptional<z.ZodString>;
                noCheck: z.ZodOptional<z.ZodEnum<{
                    other: "other";
                    appearance: "appearance";
                    hosted_auth: "hosted_auth";
                }>>;
                signedIn: z.ZodOptional<z.ZodLiteral<true>>;
                permission: z.ZodOptional<z.ZodEnum<{
                    refused: "refused";
                    not_visible: "not_visible";
                }>>;
            }, z.core.$strict>>;
            requirementsMore: z.ZodNumber;
            requirementsTotal: z.ZodNumber;
            files: z.ZodArray<z.ZodString>;
            filesMore: z.ZodNumber;
            wontTouch: z.ZodArray<z.ZodString>;
            notInPlan: z.ZodOptional<z.ZodArray<z.ZodString>>;
            risk: z.ZodObject<{
                word: z.ZodEnum<{
                    Low: "Low";
                    Medium: "Medium";
                    High: "High";
                }>;
                reason: z.ZodString;
            }, z.core.$strict>;
            limitUsd: z.ZodOptional<z.ZodNumber>;
            cost: z.ZodOptional<z.ZodObject<{
                lowUsd: z.ZodNumber;
                highUsd: z.ZodNumber;
            }, z.core.$strict>>;
            minutes: z.ZodOptional<z.ZodObject<{
                low: z.ZodNumber;
                high: z.ZodNumber;
            }, z.core.$strict>>;
            rows: z.ZodObject<{
                changes: z.ZodString;
                wontTouch: z.ZodOptional<z.ZodString>;
                risk: z.ZodString;
                cost: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
            problems: z.ZodOptional<z.ZodArray<z.ZodString>>;
            planCheck: z.ZodOptional<z.ZodObject<{
                lines: z.ZodArray<z.ZodObject<{
                    text: z.ZodString;
                    blocking: z.ZodBoolean;
                }, z.core.$strict>>;
                ranAt: z.ZodOptional<z.ZodString>;
                verdict: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            alsoApproving: z.ZodOptional<z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    fakes: "fakes";
                    setup_change: "setup_change";
                    sign_up_setup: "sign_up_setup";
                    test_services: "test_services";
                    prompt_checks: "prompt_checks";
                }>;
                title: z.ZodString;
                lines: z.ZodArray<z.ZodString>;
                after: z.ZodOptional<z.ZodString>;
                actions: z.ZodOptional<z.ZodArray<z.ZodType<import("./task-view-action.js").TaskViewAction, unknown, z.core.$ZodTypeInternals<import("./task-view-action.js").TaskViewAction, unknown>>>>;
            }, z.core.$strict>>>;
            nextStep: z.ZodString;
            characters: z.ZodNumber;
            fullCharacters: z.ZodNumber;
            tooBig: z.ZodBoolean;
        }, z.core.$strict>>;
        reviewModelLines: z.ZodOptional<z.ZodArray<z.ZodString>>;
        modelPicks: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
            job: z.ZodEnum<{
                plan: "plan";
                build: "build";
                plan_check: "plan_check";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            source: z.ZodString;
            rule: z.ZodEnum<{
                PINNED: "PINNED";
                KEPT_FROM_BEFORE: "KEPT_FROM_BEFORE";
                CHANGED_FOR_TASK: "CHANGED_FOR_TASK";
                SETUP: "SETUP";
                STEP_UP_FAILED_CHECKS: "STEP_UP_FAILED_CHECKS";
                STEP_UP_FORMAT: "STEP_UP_FORMAT";
                STEP_UP_HIGH_RISK: "STEP_UP_HIGH_RISK";
                REPLACED_RETIRED: "REPLACED_RETIRED";
            }>;
            by: z.ZodEnum<{
                setup: "setup";
                pin: "pin";
                task_override: "task_override";
                step_up: "step_up";
            }>;
            who: z.ZodOptional<z.ZodObject<{
                by: z.ZodString;
                at: z.ZodString;
            }, z.core.$strict>>;
            setup: z.ZodOptional<z.ZodObject<{
                pattern: z.ZodEnum<{
                    balanced: "balanced";
                    lowest_cost: "lowest_cost";
                    highest_assurance: "highest_assurance";
                    customize: "customize";
                }>;
                slot: z.ZodEnum<{
                    strong: "strong";
                    fast: "fast";
                }>;
                highRisk: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>>;
            ruleVersion: z.ZodNumber;
        }, z.core.$strict>>>>;
        modelLines: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
        modelChange: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            mode: z.ZodEnum<{
                one_job: "one_job";
            }>;
            job: z.ZodEnum<{
                plan: "plan";
                build: "build";
                plan_check: "plan_check";
                code_review: "code_review";
                security_review: "security_review";
            }>;
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            by: z.ZodString;
            at: z.ZodString;
        }, z.core.$strict>>>;
        secondReview: z.ZodOptional<z.ZodObject<{
            lines: z.ZodArray<z.ZodString>;
            needsAcknowledgement: z.ZodBoolean;
            acknowledged: z.ZodBoolean;
            canAcknowledge: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        setupRecheck: z.ZodOptional<z.ZodString>;
        setupFailure: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            stage: z.ZodEnum<{
                setup: "setup";
                readiness: "readiness";
            }>;
            step: z.ZodNumber;
            reason: z.ZodEnum<{
                timed_out: "timed_out";
                exited: "exited";
                killed: "killed";
                could_not_run: "could_not_run";
            }>;
            exitCode: z.ZodOptional<z.ZodNumber>;
            command: z.ZodOptional<z.ZodString>;
            outputTail: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>>;
        environment: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            state: z.ZodString;
            revision: z.ZodOptional<z.ZodNumber>;
        }, z.core.$loose>>>;
        reviewRound: z.ZodOptional<z.ZodObject<{
            round: z.ZodNumber;
            max: z.ZodNumber;
            message: z.ZodString;
        }, z.core.$strict>>;
        mergeTracking: z.ZodOptional<z.ZodArray<z.ZodObject<{
            number: z.ZodNumber;
            repositoryId: z.ZodString;
            version: z.ZodNumber;
            orgId: z.ZodString;
            baseBranch: z.ZodString;
            branch: z.ZodEnum<{
                unknown: "unknown";
                behind: "behind";
                up_to_date: "up_to_date";
                conflicted: "conflicted";
            }>;
            review: z.ZodEnum<{
                approved: "approved";
                not_requested: "not_requested";
                requested: "requested";
                changes_requested: "changes_requested";
            }>;
            approval: z.ZodOptional<z.ZodObject<{
                hostUserId: z.ZodString;
                login: z.ZodString;
                commitId: z.ZodString;
            }, z.core.$strict>>;
            draft: z.ZodBoolean;
            headSha: z.ZodString;
            taskId: z.ZodString;
            state: z.ZodEnum<{
                open: "open";
                merged: "merged";
                closed: "closed";
            }>;
            ci: z.ZodEnum<{
                none: "none";
                unreadable: "unreadable";
                pending: "pending";
                passing: "passing";
                failing: "failing";
                required_missing: "required_missing";
            }>;
            decisionDigest: z.ZodString;
            observedAt: z.ZodString;
            ciBasis: z.ZodEnum<{
                required: "required";
                all_checks: "all_checks";
            }>;
            checksEverSeen: z.ZodBoolean;
            ciUnreadableSince: z.ZodOptional<z.ZodString>;
            ciMissingSince: z.ZodOptional<z.ZodString>;
            ciMissingChecks: z.ZodOptional<z.ZodArray<z.ZodString>>;
            ciMarked: z.ZodOptional<z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                source: z.ZodOptional<z.ZodString>;
                state: z.ZodEnum<{
                    failed: "failed";
                    passed: "passed";
                    not_run: "not_run";
                    waiting: "waiting";
                }>;
                reason: z.ZodOptional<z.ZodEnum<{
                    skipped: "skipped";
                    timed_out: "timed_out";
                    neutral: "neutral";
                }>>;
                until: z.ZodOptional<z.ZodString>;
                expectedMs: z.ZodOptional<z.ZodNumber>;
                afterMs: z.ZodOptional<z.ZodNumber>;
                runId: z.ZodOptional<z.ZodString>;
                attempt: z.ZodOptional<z.ZodNumber>;
                startedAt: z.ZodOptional<z.ZodString>;
                completedAt: z.ZodOptional<z.ZodString>;
                url: z.ZodOptional<z.ZodString>;
                announced: z.ZodOptional<z.ZodLiteral<true>>;
                workflowRunId: z.ZodOptional<z.ZodString>;
                report: z.ZodOptional<z.ZodEnum<{
                    none: "none";
                    read: "read";
                    unreadable: "unreadable";
                    ambiguous: "ambiguous";
                }>>;
                reportTries: z.ZodOptional<z.ZodNumber>;
                counts: z.ZodOptional<z.ZodObject<{
                    passed: z.ZodNumber;
                    failed: z.ZodNumber;
                    skipped: z.ZodNumber;
                }, z.core.$strict>>;
                proven: z.ZodOptional<z.ZodNumber>;
                added: z.ZodOptional<z.ZodNumber>;
                flaky: z.ZodOptional<z.ZodArray<z.ZodString>>;
                failedTests: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    text: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>>;
            }, z.core.$strict>>>;
            ciMarkedSince: z.ZodOptional<z.ZodString>;
            ciEval: z.ZodOptional<z.ZodObject<{
                name: z.ZodString;
                source: z.ZodOptional<z.ZodString>;
                state: z.ZodEnum<{
                    failed: "failed";
                    passed: "passed";
                    not_run: "not_run";
                    waiting: "waiting";
                }>;
                reason: z.ZodOptional<z.ZodEnum<{
                    skipped: "skipped";
                    timed_out: "timed_out";
                    neutral: "neutral";
                }>>;
                until: z.ZodOptional<z.ZodString>;
                expectedMs: z.ZodOptional<z.ZodNumber>;
                afterMs: z.ZodOptional<z.ZodNumber>;
                runId: z.ZodOptional<z.ZodString>;
                attempt: z.ZodOptional<z.ZodNumber>;
                startedAt: z.ZodOptional<z.ZodString>;
                completedAt: z.ZodOptional<z.ZodString>;
                url: z.ZodOptional<z.ZodString>;
                announced: z.ZodOptional<z.ZodLiteral<true>>;
                workflowRunId: z.ZodOptional<z.ZodString>;
                report: z.ZodOptional<z.ZodEnum<{
                    none: "none";
                    read: "read";
                    unreadable: "unreadable";
                    ambiguous: "ambiguous";
                }>>;
                reportTries: z.ZodOptional<z.ZodNumber>;
                counts: z.ZodOptional<z.ZodObject<{
                    passed: z.ZodNumber;
                    failed: z.ZodNumber;
                    skipped: z.ZodNumber;
                }, z.core.$strict>>;
                proven: z.ZodOptional<z.ZodNumber>;
                added: z.ZodOptional<z.ZodNumber>;
                flaky: z.ZodOptional<z.ZodArray<z.ZodString>>;
                failedTests: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    text: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>>>;
            }, z.core.$strict>>;
            ciEvalSince: z.ZodOptional<z.ZodString>;
            failingChecks: z.ZodArray<z.ZodString>;
            headByRovara: z.ZodBoolean;
            lastRovaraPushAt: z.ZodOptional<z.ZodString>;
            readyAt: z.ZodOptional<z.ZodString>;
            reviewersRequestedAt: z.ZodOptional<z.ZodString>;
            nudges: z.ZodObject<{
                count: z.ZodNumber;
                lastAt: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
            syncs: z.ZodObject<{
                day: z.ZodString;
                count: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>>>;
        merge: z.ZodOptional<z.ZodObject<{
            ready: z.ZodBoolean;
            message: z.ZodOptional<z.ZodString>;
            risk: z.ZodOptional<z.ZodObject<{
                level: z.ZodEnum<{
                    low: "low";
                    medium: "medium";
                    high: "high";
                }>;
                reasons: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
            order: z.ZodOptional<z.ZodObject<{
                lines: z.ZodArray<z.ZodString>;
                needsOverride: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        earlyRiskSignal: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodTransform<{
            held: number;
            notHeld: number;
            closedUnmerged: number;
            noOutcome: number;
            unreviewedMerges: number;
            windowDays: number;
            capped: boolean;
            enough: boolean;
        } | undefined, unknown>>>;
    }, z.core.$strip>;
}, z.core.$strict>;
export type ChainStepTaskView = z.infer<typeof ChainStepTaskViewSchema>;
/** One run in a list: the header of the view, without its sections. */
export declare const ChainRunSummarySchema: z.ZodObject<{
    contractVersion: z.ZodLiteral<1>;
    sessionId: z.ZodString;
    kind: z.ZodLiteral<"chain">;
    chain: z.ZodObject<{
        chainId: z.ZodString;
        name: z.ZodString;
        version: z.ZodNumber;
    }, z.core.$strict>;
    project: z.ZodString;
    owner: z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>;
    status: z.ZodEnum<{
        failed: "failed";
        timed_out: "timed_out";
        waiting: "waiting";
        paused: "paused";
        cancelled: "cancelled";
        running: "running";
        succeeded: "succeeded";
    }>;
    currentSeq: z.ZodNumber;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    endedAt: z.ZodOptional<z.ZodString>;
    cost: z.ZodObject<{
        spentUsd: z.ZodNumber;
        runLimitUsd: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type ChainRunSummary = z.infer<typeof ChainRunSummarySchema>;
/** `GET /v1/app/chain-runs`: newest first; `next` is opaque, passed back as `cursor`. */
export declare const ChainRunListSchema: z.ZodObject<{
    runs: z.ZodArray<z.ZodObject<{
        contractVersion: z.ZodLiteral<1>;
        sessionId: z.ZodString;
        kind: z.ZodLiteral<"chain">;
        chain: z.ZodObject<{
            chainId: z.ZodString;
            name: z.ZodString;
            version: z.ZodNumber;
        }, z.core.$strict>;
        project: z.ZodString;
        owner: z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strict>;
        status: z.ZodEnum<{
            failed: "failed";
            timed_out: "timed_out";
            waiting: "waiting";
            paused: "paused";
            cancelled: "cancelled";
            running: "running";
            succeeded: "succeeded";
        }>;
        currentSeq: z.ZodNumber;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        endedAt: z.ZodOptional<z.ZodString>;
        cost: z.ZodObject<{
            spentUsd: z.ZodNumber;
            runLimitUsd: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    next: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ChainRunList = z.infer<typeof ChainRunListSchema>;
export declare const ChainRunViewReaderSchema: z.ZodType<{
    contractVersion: 1;
    sessionId: string;
    kind: "unknown" | "chain";
    chain: {
        chainId: string;
        name: string;
        version: number;
    } & {
        [other: string]: unknown;
    };
    project: string;
    chainOwner: {
        kind: "unknown" | "member" | "project";
        id: string;
        name: string;
    } & {
        [other: string]: unknown;
    };
    owner: {
        developerId: string;
        name: string;
    } & {
        [other: string]: unknown;
    };
    startedBy: ({
        kind: "unknown" | "member";
        developerId: string;
        name: string;
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "event";
        triggerId: string;
        source: string;
        type: string;
        title: string;
        url?: string | undefined;
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "schedule";
        triggerId: string;
        scheduledAt: string;
    } & {
        [other: string]: unknown;
    });
    status: "unknown" | "failed" | "timed_out" | "waiting" | "paused" | "cancelled" | "running" | "succeeded";
    currentSeq: number;
    createdAt: string;
    updatedAt: string;
    cost: {
        spentUsd: number;
        runLimitUsd: number;
    } & {
        [other: string]: unknown;
    };
    sections: ({
        seq: number;
        stepId: string;
        name: string;
        kind: "unknown" | "agent" | "gate";
        status: "unknown" | "failed" | "timed_out" | "waiting" | "starting" | "paused" | "cancelled" | "running" | "succeeded";
        attempt: number;
        startedAt: string;
        endedAt?: string | undefined;
        agent?: ({
            agentId: string;
            name: string;
            version: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        costUsd?: number | undefined;
        stopAtUsd?: number | undefined;
        report?: string | undefined;
        links?: ({
            label: string;
            url: string;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        pendingApprovals?: number | undefined;
        branchTaken?: ({
            id: string;
            description: string;
            fellBack: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        gate?: ({
            prompt: string;
            status: "unknown" | "PENDING" | "APPROVED" | "EXPIRED" | "DECLINED";
            approvers: string;
            confirmUrl?: string | undefined;
            decidedBy?: ({
                developerId: string;
                name: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            decidedAt?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        detail?: ({
            kind: "unknown" | "task";
            taskId: string;
            rovaraCode: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    })[];
    endedAt?: string | undefined;
    failure?: ({
        reason: string;
        message: string;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    contractVersion: 1;
    sessionId: string;
    kind: "unknown" | "chain";
    chain: {
        chainId: string;
        name: string;
        version: number;
    } & {
        [other: string]: unknown;
    };
    project: string;
    chainOwner: {
        kind: "unknown" | "member" | "project";
        id: string;
        name: string;
    } & {
        [other: string]: unknown;
    };
    owner: {
        developerId: string;
        name: string;
    } & {
        [other: string]: unknown;
    };
    startedBy: ({
        kind: "unknown" | "member";
        developerId: string;
        name: string;
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "event";
        triggerId: string;
        source: string;
        type: string;
        title: string;
        url?: string | undefined;
    } & {
        [other: string]: unknown;
    }) | ({
        kind: "unknown" | "schedule";
        triggerId: string;
        scheduledAt: string;
    } & {
        [other: string]: unknown;
    });
    status: "unknown" | "failed" | "timed_out" | "waiting" | "paused" | "cancelled" | "running" | "succeeded";
    currentSeq: number;
    createdAt: string;
    updatedAt: string;
    cost: {
        spentUsd: number;
        runLimitUsd: number;
    } & {
        [other: string]: unknown;
    };
    sections: ({
        seq: number;
        stepId: string;
        name: string;
        kind: "unknown" | "agent" | "gate";
        status: "unknown" | "failed" | "timed_out" | "waiting" | "starting" | "paused" | "cancelled" | "running" | "succeeded";
        attempt: number;
        startedAt: string;
        endedAt?: string | undefined;
        agent?: ({
            agentId: string;
            name: string;
            version: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        costUsd?: number | undefined;
        stopAtUsd?: number | undefined;
        report?: string | undefined;
        links?: ({
            label: string;
            url: string;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        pendingApprovals?: number | undefined;
        branchTaken?: ({
            id: string;
            description: string;
            fellBack: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        gate?: ({
            prompt: string;
            status: "unknown" | "PENDING" | "APPROVED" | "EXPIRED" | "DECLINED";
            approvers: string;
            confirmUrl?: string | undefined;
            decidedBy?: ({
                developerId: string;
                name: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            decidedAt?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        detail?: ({
            kind: "unknown" | "task";
            taskId: string;
            rovaraCode: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    })[];
    endedAt?: string | undefined;
    failure?: ({
        reason: string;
        message: string;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const ChainRunSectionReaderSchema: z.ZodType<{
    seq: number;
    stepId: string;
    name: string;
    kind: "unknown" | "agent" | "gate";
    status: "unknown" | "failed" | "timed_out" | "waiting" | "starting" | "paused" | "cancelled" | "running" | "succeeded";
    attempt: number;
    startedAt: string;
    endedAt?: string | undefined;
    agent?: ({
        agentId: string;
        name: string;
        version: number;
    } & {
        [other: string]: unknown;
    }) | undefined;
    costUsd?: number | undefined;
    stopAtUsd?: number | undefined;
    report?: string | undefined;
    links?: ({
        label: string;
        url: string;
    } & {
        [other: string]: unknown;
    })[] | undefined;
    pendingApprovals?: number | undefined;
    branchTaken?: ({
        id: string;
        description: string;
        fellBack: boolean;
    } & {
        [other: string]: unknown;
    }) | undefined;
    gate?: ({
        prompt: string;
        status: "unknown" | "PENDING" | "APPROVED" | "EXPIRED" | "DECLINED";
        approvers: string;
        confirmUrl?: string | undefined;
        decidedBy?: ({
            developerId: string;
            name: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        decidedAt?: string | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
    detail?: ({
        kind: "unknown" | "task";
        taskId: string;
        rovaraCode: boolean;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    seq: number;
    stepId: string;
    name: string;
    kind: "unknown" | "agent" | "gate";
    status: "unknown" | "failed" | "timed_out" | "waiting" | "starting" | "paused" | "cancelled" | "running" | "succeeded";
    attempt: number;
    startedAt: string;
    endedAt?: string | undefined;
    agent?: ({
        agentId: string;
        name: string;
        version: number;
    } & {
        [other: string]: unknown;
    }) | undefined;
    costUsd?: number | undefined;
    stopAtUsd?: number | undefined;
    report?: string | undefined;
    links?: ({
        label: string;
        url: string;
    } & {
        [other: string]: unknown;
    })[] | undefined;
    pendingApprovals?: number | undefined;
    branchTaken?: ({
        id: string;
        description: string;
        fellBack: boolean;
    } & {
        [other: string]: unknown;
    }) | undefined;
    gate?: ({
        prompt: string;
        status: "unknown" | "PENDING" | "APPROVED" | "EXPIRED" | "DECLINED";
        approvers: string;
        confirmUrl?: string | undefined;
        decidedBy?: ({
            developerId: string;
            name: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        decidedAt?: string | undefined;
    } & {
        [other: string]: unknown;
    }) | undefined;
    detail?: ({
        kind: "unknown" | "task";
        taskId: string;
        rovaraCode: boolean;
    } & {
        [other: string]: unknown;
    }) | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const ChainRunEventReaderSchema: z.ZodType<{
    seq: number;
    at: string;
    type: "unknown" | "branch" | "started" | "resumed" | "paused" | "ended" | "step_started" | "step_ended" | "gate_waiting" | "gate_decided" | "retrying";
    text: string;
    stepSeq?: number | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    seq: number;
    at: string;
    type: "unknown" | "branch" | "started" | "resumed" | "paused" | "ended" | "step_started" | "step_ended" | "gate_waiting" | "gate_decided" | "retrying";
    text: string;
    stepSeq?: number | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const ChainRunEventPageReaderSchema: z.ZodType<{
    events: ({
        seq: number;
        at: string;
        type: "unknown" | "branch" | "started" | "resumed" | "paused" | "ended" | "step_started" | "step_ended" | "gate_waiting" | "gate_decided" | "retrying";
        text: string;
        stepSeq?: number | undefined;
    } & {
        [other: string]: unknown;
    })[];
    next?: number | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    events: ({
        seq: number;
        at: string;
        type: "unknown" | "branch" | "started" | "resumed" | "paused" | "ended" | "step_started" | "step_ended" | "gate_waiting" | "gate_decided" | "retrying";
        text: string;
        stepSeq?: number | undefined;
    } & {
        [other: string]: unknown;
    })[];
    next?: number | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const ChainStepTaskViewReaderSchema: z.ZodType<{
    seq: number;
    taskId: string;
    rovaraCode: boolean;
    task: {
        taskId: string;
        title: string;
        project: string;
        status: "unknown" | "SUCCEEDED" | "FAILED" | "INTERRUPTED" | "RUNNING" | "CANCELLED" | "CLOSED" | "STARTING";
        startingRevision: number;
        client: string;
        shared: boolean;
        createdAt: string;
        updatedAt: string;
        events: ({
            at: string;
            kind: "error" | "message" | "unknown" | "tool" | "status" | "progress";
            text: string;
        } & {
            [other: string]: unknown;
        })[];
        modelFallbacks?: ({
            stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
            used: string;
            wanted: string | null;
            reasonCode: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | "DEFAULT_MODEL_UNAVAILABLE" | "CHATGPT_PLAN_UNAVAILABLE" | "MODEL_CALL_REFUSED" | "CONFIGURED_FALLBACK";
        } & {
            [other: string]: unknown;
        })[] | undefined;
        money?: ({
            version: 1;
            taskId: string;
            currency: "unknown" | "USD";
            revision: number;
            asOf: string;
            state: "unknown" | "unavailable" | "current" | "partial";
            spentMicros: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            finalMicros: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            estimatedMicros: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            heldMicros: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            unpricedCalls: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            awaitingUsageCalls: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            awaitingUsageMicros: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            payer: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: ({
                    kind: "unknown" | "member" | "project" | "agent" | "chain";
                    id: string;
                    name: string;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "mixed";
                    name: string;
                } & {
                    [other: string]: unknown;
                });
            } & {
                [other: string]: unknown;
            });
            allocations: ({
                payer: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: ({
                        kind: "unknown" | "member" | "project" | "agent" | "chain";
                        id: string;
                        name: string;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "mixed";
                        name: string;
                    } & {
                        [other: string]: unknown;
                    });
                } & {
                    [other: string]: unknown;
                });
                usageValueMicros: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: number;
                } & {
                    [other: string]: unknown;
                });
                rovaraChargeMicros: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: number;
                } & {
                    [other: string]: unknown;
                });
                billing: "unknown" | "unavailable" | "customer" | "exempt" | "external_provider";
            } & {
                [other: string]: unknown;
            })[];
            coverage: {
                expectedCalls: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: number;
                } & {
                    [other: string]: unknown;
                });
                finalCalls: number;
                estimatedCalls: number;
                awaitingUsageCalls: number;
                incompatibleCurrencyCalls: number;
            } & {
                [other: string]: unknown;
            };
            stop: {
                taskMaximumMicros: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: number;
                } & {
                    [other: string]: unknown;
                });
                nextCallAvailableMicros: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: number;
                } & {
                    [other: string]: unknown;
                });
                limits: ({
                    scope: "unknown" | "project_task" | "engine_task" | "engine_day" | "gateway_task" | "project_month" | "person_month" | "company_month" | "purpose_month";
                    maximumMicros: ({
                        state: "unknown" | "unavailable";
                        reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        state: "unknown" | "available";
                        value: number;
                    } & {
                        [other: string]: unknown;
                    });
                    availableMicros: ({
                        state: "unknown" | "unavailable";
                        reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        state: "unknown" | "available";
                        value: number;
                    } & {
                        [other: string]: unknown;
                    });
                    heldMicros: ({
                        state: "unknown" | "unavailable";
                        reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        state: "unknown" | "available";
                        value: number;
                    } & {
                        [other: string]: unknown;
                    });
                    resetAt: ({
                        state: "unknown" | "unavailable";
                        reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        state: "unknown" | "available";
                        value: string;
                    } & {
                        [other: string]: unknown;
                    });
                } & {
                    [other: string]: unknown;
                })[];
                coverage: "unknown" | "complete" | "partial";
                bindingScope: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: "unknown" | "project_task" | "engine_task" | "engine_day" | "gateway_task" | "project_month" | "person_month" | "company_month" | "purpose_month" | null;
                } & {
                    [other: string]: unknown;
                });
            } & {
                [other: string]: unknown;
            };
            terminal: boolean;
            finality: "unknown" | "unavailable" | "provisional" | "final";
        } & {
            [other: string]: unknown;
        }) | undefined;
        estimatePending?: ({
            usd: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        feature?: ({
            id: string;
            name: string;
            source: "unknown" | "tracker" | "chosen" | "moved" | "inherited" | "confirmed_at_plan";
        } & {
            [other: string]: unknown;
        }) | null | undefined;
        startupReason?: "unknown" | "own-machine-starting" | undefined;
        owner?: ({
            developerId: string;
            name: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        statusView?: ({
            state: "unknown" | "failed" | "queued" | "checking" | "merged" | "planning" | "closed" | "needs_you" | "building" | "understanding" | "reviewing_design" | "paused_budget" | "ready_to_merge" | "finished_run";
            reason?: string | undefined;
            next?: string | undefined;
            nextOthers?: string | undefined;
            retryable?: true | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        standing?: ({
            [x: string]: unknown;
            actions: ({
                [x: string]: unknown;
                id: string;
                label: string;
                risk: string;
                needsDialog: boolean;
                binding: {
                    [x: string]: unknown;
                    revision: number;
                    digest?: string | undefined;
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            })[];
            pill: {
                [x: string]: unknown;
                key: string;
                words: string;
                tone: string;
                icon?: string | undefined;
            } & {
                [other: string]: unknown;
            };
            phase?: ({
                [x: string]: unknown;
                key: string;
                words: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            step?: ({
                [x: string]: unknown;
                key: string;
                title: string;
                state: string;
                phase?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            steps?: ({
                [x: string]: unknown;
                key: string;
                title: string;
                state: string;
                phase?: string | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            waitingOn?: ({
                [x: string]: unknown;
                role: string;
                words: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        view?: ({
            id: string;
            version: number;
            project: {
                id: string;
                name: string;
            } & {
                [other: string]: unknown;
            };
            source: {
                kind: import("./task-view.js").TaskSourceKind | typeof import("./forward-reader.js").UNKNOWN;
                connector?: string | undefined | undefined;
                label?: string | undefined | undefined;
                requestedBy: {
                    id: string;
                    name: string;
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            };
            asked: string;
            title: string;
            stage: "unknown" | "plan" | "build" | "pull_request" | "done" | "proof";
            status: "unknown" | "queued" | "done" | "stopped" | "waiting" | "working" | "needs_you";
            outcome?: "unknown" | "merged" | "closed" | "answered" | undefined;
            answer?: ({
                text: string;
                sources: ({
                    repository: string;
                    path: string;
                    line?: number | undefined | undefined;
                } & {
                    [other: string]: unknown;
                })[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            reached?: "unknown" | "plan" | "build" | "pull_request" | "done" | "proof" | undefined;
            headline: string;
            move: {
                who: "unknown" | "rovara" | "person" | "role" | "you" | "nobody";
                person?: ({
                    id: string;
                    name: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                role?: string | undefined | undefined;
            } & {
                [other: string]: unknown;
            };
            action?: ({
                id: import("./task-view-action.js").TaskViewActionId;
                label: string;
                allowed: boolean;
                whyNot?: string | undefined | undefined;
                confirm?: string | undefined | undefined;
                href?: string | undefined | undefined;
                binding?: ({
                    revision: number;
                    digest?: string | undefined | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                needsDialog?: boolean | undefined | undefined;
                fields?: (({
                    kind: "unknown" | "text";
                    id: string;
                    label: string;
                    required: boolean;
                    max: number;
                    min?: number | undefined;
                    multiline?: boolean | undefined;
                    initial?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "choice";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    required: boolean;
                    initial?: string | undefined;
                    heading?: string | undefined;
                    lines?: string[] | undefined;
                    checkbox?: true | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "pick-many";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    min: number;
                    max: number;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "per-item";
                    id: string;
                    label: string;
                    items: ({
                        id: string;
                        text: string;
                        role?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    choices: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    noteMax: number;
                    noteRequiredFor?: string | undefined;
                } & {
                    [other: string]: unknown;
                }))[] | undefined;
                title?: string | undefined | undefined;
                kind?: "unknown" | "primary" | "secondary" | undefined;
                opensBox?: boolean | undefined | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            secondary: ({
                id: import("./task-view-action.js").TaskViewActionId;
                label: string;
                allowed: boolean;
                whyNot?: string | undefined | undefined;
                confirm?: string | undefined | undefined;
                href?: string | undefined | undefined;
                binding?: ({
                    revision: number;
                    digest?: string | undefined | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                needsDialog?: boolean | undefined | undefined;
                fields?: (({
                    kind: "unknown" | "text";
                    id: string;
                    label: string;
                    required: boolean;
                    max: number;
                    min?: number | undefined;
                    multiline?: boolean | undefined;
                    initial?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "choice";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    required: boolean;
                    initial?: string | undefined;
                    heading?: string | undefined;
                    lines?: string[] | undefined;
                    checkbox?: true | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "pick-many";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    min: number;
                    max: number;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "per-item";
                    id: string;
                    label: string;
                    items: ({
                        id: string;
                        text: string;
                        role?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    choices: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    noteMax: number;
                    noteRequiredFor?: string | undefined;
                } & {
                    [other: string]: unknown;
                }))[] | undefined;
                title?: string | undefined | undefined;
                kind?: "unknown" | "primary" | "secondary" | undefined;
                opensBox?: boolean | undefined | undefined;
            } & {
                [other: string]: unknown;
            })[];
            stop?: ({
                code: "unknown" | "RATE_LIMITED" | "SECRET_MISSING" | "INSTALL_FAILED" | "COMPANY_LIMIT_REACHED" | "AI_NOT_SET_UP" | "MODEL_UNAVAILABLE" | "MODEL_BAD_ANSWER" | "PROVIDER_ERROR" | "CHECK_FAILING_NEW" | "REVIEW_COULD_NOT_RUN" | "CHECKS_COULD_NOT_RUN" | "CI_FAILING_AFTER_FIXES" | "MERGE_CONFLICT" | "BRANCH_PROTECTED" | "CI_AWAITING_APPROVAL" | "ACCOUNT_NOT_LINKED" | "NOT_ALLOWED" | "NO_PROGRESS" | "PLATFORM_ERROR";
                params: {
                    [x: string]: string | number | boolean;
                } & {
                    [other: string]: unknown;
                };
                cause: string;
                fixer: "unknown" | "rovara" | "owner" | "admin" | "requester" | "outside";
                action: {
                    id: import("./task-view-action.js").TaskViewActionId;
                    label: string;
                    allowed: boolean;
                    whyNot?: string | undefined | undefined;
                    confirm?: string | undefined | undefined;
                    href?: string | undefined | undefined;
                    binding?: ({
                        revision: number;
                        digest?: string | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    needsDialog?: boolean | undefined | undefined;
                    fields?: (({
                        kind: "unknown" | "text";
                        id: string;
                        label: string;
                        required: boolean;
                        max: number;
                        min?: number | undefined;
                        multiline?: boolean | undefined;
                        initial?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "choice";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        required: boolean;
                        initial?: string | undefined;
                        heading?: string | undefined;
                        lines?: string[] | undefined;
                        checkbox?: true | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "pick-many";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        min: number;
                        max: number;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "per-item";
                        id: string;
                        label: string;
                        items: ({
                            id: string;
                            text: string;
                            role?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        choices: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        noteMax: number;
                        noteRequiredFor?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }))[] | undefined;
                    title?: string | undefined | undefined;
                    kind?: "unknown" | "primary" | "secondary" | undefined;
                    opensBox?: boolean | undefined | undefined;
                } & {
                    [other: string]: unknown;
                };
                evidence?: string | undefined | undefined;
                attempts?: number | undefined | undefined;
                incidentRef?: string | undefined | undefined;
                short?: string | undefined | undefined;
                tried?: string[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            mergeAsk?: ({
                state: "unknown" | "none" | "failed" | "proven" | "checking" | "partly" | "could_not_check" | "host_blocked";
                ask: string;
                oneTap: boolean;
                openLabel: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            wait?: ({
                code: "unknown" | "PLAN_APPROVAL" | "QUESTION" | "REVIEW_FINDINGS" | "RISK_ACCEPT" | "TASK_LIMIT_REACHED" | "READY_TO_MERGE" | "TEAMMATE_REVIEW" | "CI_RUNNING" | "CHECKS_FAILING" | "QUEUED_CAPACITY";
                who?: ({
                    id: string;
                    name: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                role?: string | undefined | undefined;
                since?: string | undefined | undefined;
                questions?: ({
                    id: string;
                    text: string;
                    options?: ({
                        id: string;
                        label: string;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    recommended?: string | undefined | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            proof: {
                level: "unknown" | "proven" | "could_not_run" | "partly_proven" | "not_proven";
                requirements: ({
                    id: string;
                    text: string;
                    status: "unknown" | "proven" | "not_checked" | "not_proven";
                    evidence: ({
                        kind: "check" | "unknown" | "file" | "link" | "browser" | "log" | "picture";
                        label: string;
                        link: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    provenBy?: "unknown" | "test" | "browser-signed-in" | "browser-signed-in-standin" | "browser-signed-out" | "test-simulated-sign-in" | "prompt-check" | "run-record" | "change-files" | "file-read" | undefined;
                    placedPaths?: string[] | undefined;
                    placedEdited?: true | undefined | undefined;
                    signIn?: ({
                        by: "unknown" | "app" | "standin";
                        provider?: "unknown" | "supabase" | "firebase" | "auth0" | "clerk" | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    testReview?: ({
                        ran: true;
                        verdict: {
                            checks: {
                                pass: boolean;
                                reason: string;
                                gap?: "unknown" | "condition_not_created" | "dependency_not_changed" | "startup_not_run" | undefined;
                            } & {
                                [other: string]: unknown;
                            };
                            failsForRightReason: {
                                pass: boolean;
                                reason: string;
                            } & {
                                [other: string]: unknown;
                            };
                            real: {
                                pass: boolean;
                                reason: string;
                            } & {
                                [other: string]: unknown;
                            };
                            kind?: "unknown" | "detail" | "behaviour" | "keep" | "file-text" | "run-inclusion" | "placement" | undefined;
                            doubt?: ({
                                pass: boolean;
                                reason: string;
                            } & {
                                [other: string]: unknown;
                            }) | undefined;
                        } & {
                            [other: string]: unknown;
                        };
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        ran: false;
                        failure: string;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    state?: "unknown" | "failed" | "proven" | "checking" | "not_proven" | "could_not_check" | undefined;
                    reason?: string | undefined | undefined;
                    reviewerWords?: string | undefined | undefined;
                    notes?: string[] | undefined;
                    reviewPending?: true | undefined | undefined;
                    picturePending?: true | undefined | undefined;
                    measurePending?: true | undefined | undefined;
                    implementationDetail?: true | undefined | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                checks: ({
                    name: string;
                    command?: string | undefined | undefined;
                    result: "unknown" | "pass" | "fail" | "could_not_run" | "failing_before";
                    reason?: string | undefined | undefined;
                    link: string;
                    coversNoRequirement?: true | undefined | undefined;
                    notes?: string[] | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                pictures: ({
                    page: string;
                    before?: string | undefined | undefined;
                    after: string;
                    consoleErrors: {
                        before: number;
                        after: number;
                    } & {
                        [other: string]: unknown;
                    };
                    failedRequests: {
                        before: number;
                        after: number;
                    } & {
                        [other: string]: unknown;
                    };
                    signedInAs?: string | undefined | undefined;
                    bytes?: ({
                        before: number;
                        after: number;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    capturedAt?: string | undefined | undefined;
                    trace?: ({
                        before: {
                            consoleLines: ({
                                level: "error" | "unknown" | "warning";
                                text: string;
                                count: number;
                            } & {
                                [other: string]: unknown;
                            })[];
                            requests: ({
                                method: string;
                                path: string;
                                status: number;
                                count: number;
                            } & {
                                [other: string]: unknown;
                            })[];
                            consoleErrors: number;
                            consoleWarnings: number;
                            failedRequests: number;
                            truncated: boolean;
                        } & {
                            [other: string]: unknown;
                        };
                        after: {
                            consoleLines: ({
                                level: "error" | "unknown" | "warning";
                                text: string;
                                count: number;
                            } & {
                                [other: string]: unknown;
                            })[];
                            requests: ({
                                method: string;
                                path: string;
                                status: number;
                                count: number;
                            } & {
                                [other: string]: unknown;
                            })[];
                            consoleErrors: number;
                            consoleWarnings: number;
                            failedRequests: number;
                            truncated: boolean;
                        } & {
                            [other: string]: unknown;
                        };
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                notChecked: ({
                    what: string;
                    why: string;
                    fix?: ({
                        id: import("./task-view-action.js").TaskViewActionId;
                        label: string;
                        allowed: boolean;
                        whyNot?: string | undefined | undefined;
                        confirm?: string | undefined | undefined;
                        href?: string | undefined | undefined;
                        binding?: ({
                            revision: number;
                            digest?: string | undefined | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        needsDialog?: boolean | undefined | undefined;
                        fields?: (({
                            kind: "unknown" | "text";
                            id: string;
                            label: string;
                            required: boolean;
                            max: number;
                            min?: number | undefined;
                            multiline?: boolean | undefined;
                            initial?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "choice";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            required: boolean;
                            initial?: string | undefined;
                            heading?: string | undefined;
                            lines?: string[] | undefined;
                            checkbox?: true | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "pick-many";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            min: number;
                            max: number;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "per-item";
                            id: string;
                            label: string;
                            items: ({
                                id: string;
                                text: string;
                                role?: string | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            choices: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            noteMax: number;
                            noteRequiredFor?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }))[] | undefined;
                        title?: string | undefined | undefined;
                        kind?: "unknown" | "primary" | "secondary" | undefined;
                        opensBox?: boolean | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                candidate?: ({
                    repos: string[];
                    files: number;
                    plus: number;
                    minus: number;
                    setupFilesExcluded: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                summary?: ({
                    counts: {
                        total: number;
                        proven: number;
                        notProven: number;
                        couldNotCheck: number;
                        failed: number;
                        checking?: number | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    changed?: string | undefined | undefined;
                    safe: string;
                    tone: "check" | "unknown" | "blocked" | "safe";
                } & {
                    [other: string]: unknown;
                }) | undefined;
                aiBehaviour?: string | undefined | undefined;
                testProof?: string[] | undefined;
                promptChecks?: ({
                    readonly [x: string]: unknown;
                    readonly state: "unknown" | "not_run" | "done" | "unplanned";
                    readonly withAnswers: boolean;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                earlierVersion?: true | undefined | undefined;
            } & {
                [other: string]: unknown;
            };
            cost?: ({
                spentUsd: number;
                limitUsd: number;
                estimate?: ({
                    lowUsd: number;
                    highUsd: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                bySource?: ({
                    source: string;
                    usd: number;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            prs: ({
                repo: string;
                url: string;
                number: number;
                state: "unknown" | "draft" | "open" | "merged" | "closed";
                checks: "unknown" | "none" | "pass" | "fail" | "pending";
            } & {
                [other: string]: unknown;
            })[];
            proofHere: string;
            updatedAt: string;
            canMessage?: boolean | undefined | undefined;
            firstStepStarted?: boolean | undefined | undefined;
            card?: ({
                approval: {
                    state: "unknown" | "needs_you" | "waiting_on";
                    waitingOn?: string | undefined;
                    fields?: ({
                        id: "checks" | "unknown" | "reason" | "left_out_ack" | "limit_ack" | "trust_checks" | "accept_unchecked" | "failed_reason" | "override_reason" | "problems_seen";
                        kind: "unknown" | "text" | "tick" | "pick_many";
                        label: string;
                        required: boolean;
                        value?: string | undefined;
                        lines?: string[] | undefined;
                        min?: number | undefined;
                        options?: ({
                            value: string;
                            label: string;
                            selected: boolean;
                        } & {
                            [other: string]: unknown;
                        })[] | undefined;
                        max?: number | undefined;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    form?: (({
                        kind: "unknown" | "text";
                        id: string;
                        label: string;
                        required: boolean;
                        max: number;
                        min?: number | undefined;
                        multiline?: boolean | undefined;
                        initial?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "choice";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        required: boolean;
                        initial?: string | undefined;
                        heading?: string | undefined;
                        lines?: string[] | undefined;
                        checkbox?: true | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "pick-many";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        min: number;
                        max: number;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "per-item";
                        id: string;
                        label: string;
                        items: ({
                            id: string;
                            text: string;
                            role?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        choices: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        noteMax: number;
                        noteRequiredFor?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }))[] | undefined;
                    canApprove?: string | undefined;
                    approveOffered?: boolean | undefined;
                } & {
                    [other: string]: unknown;
                };
                kind: "unknown" | "plan" | "design" | "requirements";
                label: string;
                title: string;
                asked: string;
                willDo: string;
                requirements: ({
                    id: string;
                    text: string;
                    proof: "check" | "unknown" | "api" | "test" | "browser" | "not_planned";
                    how: string;
                    baseExpectation: "unknown" | "none" | "fails_today" | "keeps_passing";
                    subs?: ({
                        id: string;
                        text: string;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    countsWith?: string | undefined;
                    noCheck?: "unknown" | "other" | "appearance" | "hosted_auth" | undefined;
                    signedIn?: true | undefined;
                    permission?: "unknown" | "refused" | "not_visible" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                requirementsMore: number;
                requirementsTotal: number;
                files: string[];
                filesMore: number;
                wontTouch: string[];
                risk: {
                    word: "unknown" | "Low" | "Medium" | "High";
                    reason: string;
                } & {
                    [other: string]: unknown;
                };
                rows: {
                    changes: string;
                    risk: string;
                    wontTouch?: string | undefined;
                    cost?: string | undefined;
                } & {
                    [other: string]: unknown;
                };
                nextStep: string;
                characters: number;
                fullCharacters: number;
                tooBig: boolean;
                notInPlan?: string[] | undefined;
                limitUsd?: number | undefined;
                cost?: ({
                    lowUsd: number;
                    highUsd: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                minutes?: ({
                    low: number;
                    high: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                problems?: string[] | undefined;
                planCheck?: ({
                    lines: ({
                        text: string;
                        blocking: boolean;
                    } & {
                        [other: string]: unknown;
                    })[];
                    ranAt?: string | undefined;
                    verdict?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                alsoApproving?: ({
                    kind: "unknown" | "fakes" | "setup_change" | "sign_up_setup" | "test_services" | "prompt_checks";
                    title: string;
                    lines: string[];
                    after?: string | undefined;
                    actions?: ({
                        id: import("./task-view-action.js").TaskViewActionId;
                        label: string;
                        allowed: boolean;
                        whyNot?: string | undefined | undefined;
                        confirm?: string | undefined | undefined;
                        href?: string | undefined | undefined;
                        binding?: ({
                            revision: number;
                            digest?: string | undefined | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        needsDialog?: boolean | undefined | undefined;
                        fields?: (({
                            kind: "unknown" | "text";
                            id: string;
                            label: string;
                            required: boolean;
                            max: number;
                            min?: number | undefined;
                            multiline?: boolean | undefined;
                            initial?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "choice";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            required: boolean;
                            initial?: string | undefined;
                            heading?: string | undefined;
                            lines?: string[] | undefined;
                            checkbox?: true | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "pick-many";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            min: number;
                            max: number;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "per-item";
                            id: string;
                            label: string;
                            items: ({
                                id: string;
                                text: string;
                                role?: string | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            choices: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            noteMax: number;
                            noteRequiredFor?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }))[] | undefined;
                        title?: string | undefined | undefined;
                        kind?: "unknown" | "primary" | "secondary" | undefined;
                        opensBox?: boolean | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            cardUnavailable?: string | undefined | undefined;
            approvedBy?: ({
                by: {
                    id: string;
                    name: string;
                } & {
                    [other: string]: unknown;
                };
                at?: string | undefined | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            deciders?: string | undefined | undefined;
            queue?: ({
                place: number;
                words?: string | undefined | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            starting?: boolean | undefined | undefined;
            pullRequestOpen?: "unknown" | "draft" | "open" | undefined;
            mergeApproval?: ({
                couldNotCheck: number;
                notProvenCount?: number | undefined | undefined;
                failed: number;
                fields: ({
                    id: "checks" | "unknown" | "reason" | "left_out_ack" | "limit_ack" | "trust_checks" | "accept_unchecked" | "failed_reason" | "override_reason" | "problems_seen";
                    kind: "unknown" | "text" | "tick" | "pick_many";
                    label: string;
                    required: boolean;
                    value?: string | undefined;
                    lines?: string[] | undefined;
                    min?: number | undefined;
                    options?: ({
                        value: string;
                        label: string;
                        selected: boolean;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    max?: number | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                form?: (({
                    kind: "unknown" | "text";
                    id: string;
                    label: string;
                    required: boolean;
                    max: number;
                    min?: number | undefined;
                    multiline?: boolean | undefined;
                    initial?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "choice";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    required: boolean;
                    initial?: string | undefined;
                    heading?: string | undefined;
                    lines?: string[] | undefined;
                    checkbox?: true | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "pick-many";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    min: number;
                    max: number;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "per-item";
                    id: string;
                    label: string;
                    items: ({
                        id: string;
                        text: string;
                        role?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    choices: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    noteMax: number;
                    noteRequiredFor?: string | undefined;
                } & {
                    [other: string]: unknown;
                }))[] | undefined;
                askToFix?: ({
                    id: import("./task-view-action.js").TaskViewActionId;
                    label: string;
                    allowed: boolean;
                    whyNot?: string | undefined | undefined;
                    confirm?: string | undefined | undefined;
                    href?: string | undefined | undefined;
                    binding?: ({
                        revision: number;
                        digest?: string | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    needsDialog?: boolean | undefined | undefined;
                    fields?: (({
                        kind: "unknown" | "text";
                        id: string;
                        label: string;
                        required: boolean;
                        max: number;
                        min?: number | undefined;
                        multiline?: boolean | undefined;
                        initial?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "choice";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        required: boolean;
                        initial?: string | undefined;
                        heading?: string | undefined;
                        lines?: string[] | undefined;
                        checkbox?: true | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "pick-many";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        min: number;
                        max: number;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "per-item";
                        id: string;
                        label: string;
                        items: ({
                            id: string;
                            text: string;
                            role?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        choices: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        noteMax: number;
                        noteRequiredFor?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }))[] | undefined;
                    title?: string | undefined | undefined;
                    kind?: "unknown" | "primary" | "secondary" | undefined;
                    opensBox?: boolean | undefined | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                summary?: ({
                    counts: {
                        total: number;
                        proven: number;
                        notProven: number;
                        couldNotCheck: number;
                        failed: number;
                        checking?: number | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    changed?: string | undefined | undefined;
                    safe: string;
                    tone: "check" | "unknown" | "blocked" | "safe";
                } & {
                    [other: string]: unknown;
                }) | undefined;
                notProven?: ({
                    id: string;
                    text: string;
                    state: "unknown" | "failed" | "proven" | "checking" | "not_proven" | "could_not_check";
                    reason?: string | undefined | undefined;
                    reviewerWords?: string | undefined | undefined;
                    checking?: true | undefined | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                acceptedFindings?: ({
                    count: number;
                    security: number;
                    by: string[];
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            needs?: ({
                reason: string;
                actionId?: string | undefined | undefined;
                actionLabel?: string | undefined | undefined;
                href?: string | undefined | undefined;
                options?: ({
                    id: string;
                    label: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                questionId?: string | undefined | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            adminWait?: ({
                words: string;
                admins: string[];
                moreAdmins?: number | undefined | undefined;
                adminsLine?: string | undefined | undefined;
                taskLink?: string | undefined | undefined;
                lastRemindedAt?: string | undefined | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            overrides?: ({
                kind: "unknown" | "plan_check" | "login_bypass" | "finding_accept" | "security_finding_accept";
                by: string;
                at: string;
                reason: string;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            steps?: ({
                job: string;
                label: string;
                model: string;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            canAsk?: boolean | undefined | undefined;
            growthFindings?: ({
                level: string;
                mustFix: number;
                items: ({
                    review: "code" | "unknown" | "security";
                    text: string;
                } & {
                    [other: string]: unknown;
                })[];
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        messages?: ({
            messageId: string;
            source: "slack" | "unknown" | "linear" | "web";
            author: {
                developerId: string;
                name: string;
            } & {
                [other: string]: unknown;
            };
            text: string;
            at: string;
            state: "unknown" | "seen" | "sent" | "answered";
            seenAt?: string | undefined;
            answeredAt?: string | undefined;
            detail?: string | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        canMessage?: boolean | undefined;
        canRetryFeedback?: boolean | undefined;
        canAnswerQuestions?: boolean | undefined;
        reviewFindings?: ({
            findings: ({
                findingId: string;
                role: "unknown" | "CRITIC" | "SECURITY";
                text: string;
                file?: string | undefined;
                line?: number | undefined;
            } & {
                [other: string]: unknown;
            })[];
            resolve: boolean;
            sendBack: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        workflow?: ({
            schemaVersion: 1;
            definitionId: "unknown" | "agentx-task-to-pr";
            definitionVersion: "unknown" | "1.0.0" | "1.1.0";
            taskId: string;
            ownerId: string;
            path: "unknown" | "QUICK" | "FULL";
            revision: number;
            stage: "unknown" | "IMPLEMENT" | "MERGED" | "UNDERSTAND" | "PLAN" | "PLAN_CRITIQUE" | "REVIEW" | "CLOSED" | "PLAN_REVIEW" | "VERIFY" | "PULL_REQUEST" | "WAIT_FOR_MERGE";
            state: "unknown" | "BLOCKED" | "RUNNING" | "COMPLETE" | "READY" | "WAITING";
            createdAt: string;
            updatedAt: string;
            artifacts: ({
                id: string;
                type: "unknown" | "plan" | "answer" | "design" | "requirements" | "test_plan" | "review_report";
                version: number;
                sha256: string;
                producer: string;
                objectKey: string;
                createdAt: string;
                format?: "unknown" | "markdown" | "structured" | undefined;
                evidence?: ({
                    objectKey: string;
                    sha256: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            })[];
            decisions: ({
                requestId: string;
                workflowRevision: number;
                decision: "unknown" | "REQUEST_CHANGES" | "APPROVE" | "REJECT" | "SKIP";
                actorId: string;
                actorRole: "unknown" | "TASK_OWNER" | "PROJECT_ADMIN" | "AGENTX";
                reason: string;
                at: string;
                artifactDigest?: string | undefined;
                workBreakdownDigest?: string | undefined;
                selectedOptionalCheckIds?: string[] | undefined;
                source?: "unknown" | "FINDINGS" | "GATE" | "SEND_BACK" | "AUTO_FIX" | "AUTO_RETRY" | undefined;
                auto?: ({
                    stage: "unknown" | "IMPLEMENT" | "PLAN" | "REVIEW" | "VERIFY";
                    candidateDigest?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                answerOverrides?: ({
                    decisionId: string;
                    optionId: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                commentsIncluded?: number | undefined;
                via?: "unknown" | "PAGE" | undefined;
                trustedCheckIds?: string[] | undefined;
                closedAs?: "unknown" | "ANSWERED" | undefined;
            } & {
                [other: string]: unknown;
            })[];
            reviewPhase?: "unknown" | "REQUIREMENTS" | "DESIGN" | "IMPLEMENTATION_PLAN" | undefined;
            blockReason?: string | undefined;
            stop?: ({
                limit: string;
                overMicros?: number | undefined;
                spentMicros?: number | undefined;
                limitMicros?: number | undefined;
                nextMicros?: number | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            blockStop?: ({
                reason: string;
                stop: {
                    code: "unknown" | "RATE_LIMITED" | "SECRET_MISSING" | "INSTALL_FAILED" | "COMPANY_LIMIT_REACHED" | "AI_NOT_SET_UP" | "MODEL_UNAVAILABLE" | "MODEL_BAD_ANSWER" | "PROVIDER_ERROR" | "CHECK_FAILING_NEW" | "REVIEW_COULD_NOT_RUN" | "CHECKS_COULD_NOT_RUN" | "CI_FAILING_AFTER_FIXES" | "MERGE_CONFLICT" | "BRANCH_PROTECTED" | "CI_AWAITING_APPROVAL" | "ACCOUNT_NOT_LINKED" | "NOT_ALLOWED" | "NO_PROGRESS" | "PLATFORM_ERROR";
                    params: {
                        [x: string]: string | number | boolean;
                    } & {
                        [other: string]: unknown;
                    };
                    cause: string;
                    fixer: "unknown" | "rovara" | "owner" | "admin" | "requester" | "outside";
                    action: {
                        id: import("./task-view-action.js").TaskViewActionId;
                        label: string;
                        allowed: boolean;
                        whyNot?: string | undefined | undefined;
                        confirm?: string | undefined | undefined;
                        href?: string | undefined | undefined;
                        binding?: ({
                            revision: number;
                            digest?: string | undefined | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        needsDialog?: boolean | undefined | undefined;
                        fields?: (({
                            kind: "unknown" | "text";
                            id: string;
                            label: string;
                            required: boolean;
                            max: number;
                            min?: number | undefined;
                            multiline?: boolean | undefined;
                            initial?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "choice";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            required: boolean;
                            initial?: string | undefined;
                            heading?: string | undefined;
                            lines?: string[] | undefined;
                            checkbox?: true | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "pick-many";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            min: number;
                            max: number;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "per-item";
                            id: string;
                            label: string;
                            items: ({
                                id: string;
                                text: string;
                                role?: string | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            choices: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            noteMax: number;
                            noteRequiredFor?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }))[] | undefined;
                        title?: string | undefined | undefined;
                        kind?: "unknown" | "primary" | "secondary" | undefined;
                        opensBox?: boolean | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    evidence?: string | undefined | undefined;
                    attempts?: number | undefined | undefined;
                    incidentRef?: string | undefined | undefined;
                    short?: string | undefined | undefined;
                    tried?: string[] | undefined;
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            }) | undefined;
            reviewStarts?: ({
                candidateDigest: string;
                sameChange: number;
                total: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            regressedChecks?: string[] | undefined;
            testChanges?: ({
                turnGiven: boolean;
                turn?: ({
                    test: string;
                    change: "unknown" | "remove" | "update" | "skip";
                    stated?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                candidateDigest?: string | undefined;
                basis?: "unknown" | "plan" | "request" | undefined;
                planned?: ({
                    test: string;
                    change: "unknown" | "remove" | "update" | "skip";
                    reason: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                asked?: ({
                    test: string;
                    change: "unknown" | "remove" | "update" | "skip";
                    stated?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                unacceptable?: ({
                    test: string;
                    change: "unknown" | "remove" | "update" | "skip";
                    stated?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                accepted?: ({
                    test: string;
                    change: "unknown" | "remove" | "update" | "skip";
                    why: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            loginBypass?: ({
                candidateDigest: string;
                files: ({
                    path: string;
                    kind: "unknown" | "auth_skip_flag" | "dev_sign_in_route" | "session_signing_import" | "session_helper_file" | "stand_in_switch";
                } & {
                    [other: string]: unknown;
                })[];
                turnGiven: boolean;
            } & {
                [other: string]: unknown;
            }) | undefined;
            flakyOnChange?: ({
                candidateDigest: string;
                count: number;
                ids: string[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            testStrength?: ({
                candidateDigest: string;
                status: "unknown" | "skipped" | "not_run" | "ran";
                sentence: string;
                triggers: ("unknown" | "always" | "risky_area" | "rated_high_risk" | "new_logic_few_tests")[];
                caught: number;
                counted: number;
                survivors: string[];
                extraTurn: boolean;
            } & {
                [other: string]: unknown;
            }) | undefined;
            noChangeFindings?: ({
                commands: ({
                    command: string;
                    output?: string | undefined;
                    failed?: boolean | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                omitted?: number | undefined;
                conclusion?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            outcome?: "unknown" | "MERGED" | "CLOSED" | "CHANGES_REQUESTED" | "ANSWERED" | "PASSED" | "SKIPPED" | "REJECTED" | undefined;
            checkPolicy?: ({
                required: ({
                    id: string;
                    label: string;
                    command: {
                        cwd: string;
                        executable: string;
                        args: string[];
                        timeoutSeconds: number;
                        env?: ({
                            [x: string]: string;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        secretNames?: string[] | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    kind?: "unknown" | "other" | "build" | "security" | "test" | "lint" | "typecheck" | "migration" | "smoke" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                optional: ({
                    id: string;
                    label: string;
                    command: {
                        cwd: string;
                        executable: string;
                        args: string[];
                        timeoutSeconds: number;
                        env?: ({
                            [x: string]: string;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        secretNames?: string[] | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    kind?: "unknown" | "other" | "build" | "security" | "test" | "lint" | "typecheck" | "migration" | "smoke" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                selectedOptionalIds: string[];
                proposed: ({
                    id: string;
                    label: string;
                    command: {
                        cwd: string;
                        executable: string;
                        args: string[];
                        timeoutSeconds: number;
                        env?: ({
                            [x: string]: string;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        secretNames?: string[] | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    kind?: "unknown" | "other" | "build" | "security" | "test" | "lint" | "typecheck" | "migration" | "smoke" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                selectedProposedIds?: string[] | undefined;
                proposalNote?: string | undefined;
                noneReason?: string | undefined;
                doubted?: ({
                    checkId: string;
                    label: string;
                    text: string;
                    claimId?: string | undefined;
                    type?: "unknown" | "cannot_prove" | "broken" | undefined;
                    claimIds?: string[] | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                disputed?: ({
                    checkId: string;
                    reason: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                trustedDoubtedIds?: string[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            e2e?: ({
                contractDigest: string;
                policyDigest: string;
                bundleDigest: string;
                executionPlanDigest: string;
                required: boolean;
                currentGroupRunIds: string[];
                resultRefs: string[];
                currentRoundId?: string | undefined;
                qualifiedRound?: ({
                    candidateDigest: string;
                    contractDigest: string;
                    policyDigest: string;
                    bundleDigest: string;
                    executionPlanDigest: string;
                    roundId: string;
                    groupRunIds: string[];
                    admissionSha256: string;
                    evidenceSha256: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                failedRound?: ({
                    status: "unknown" | "FAILED";
                    candidateDigest: string;
                    roundId: string;
                    groupRunIds: string[];
                    admissionSha256: string;
                    evidenceSha256: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                displayRef?: ({
                    schemaVersion: 1;
                    key: string;
                    sha256: string;
                    byteLength: number;
                    candidateDigest: string;
                    roundId: string;
                    groupRunIds: string[];
                    admissionSha256: string;
                    evidenceSha256: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                applicationSelection?: ({
                    schemaVersion: "unknown" | "e2e-application-selection/v1";
                    intentDigest: string;
                    planDigest: string;
                    semanticApproval: {
                        artifactId: string;
                        digest: string;
                    } & {
                        [other: string]: unknown;
                    };
                    setupApproval: {
                        artifactId: string;
                        digest: string;
                    } & {
                        [other: string]: unknown;
                    };
                    applicationApprovalBindingDigest: string | null;
                    applicationExecutionPlanDigest: string;
                    applicationBundleDigest: string;
                    executableTargetIds: string[];
                    unavailableCriteria: ({
                        criterionId: string;
                        reason: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    runtimeRows: ({
                        kind: "unknown" | "api" | "web";
                        profileId: string;
                        runtimeCatalogId: string;
                        catalogRevision: number;
                        generation: number;
                        bindingDigest: string;
                        capabilityDigest: string;
                        expiresAt: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    accountRefs: ({
                        applicationId: string;
                        profileId: string;
                        revision: number;
                        definitionDigest: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    evaluatedAt: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                applicationReapprovals?: ({
                    requestId: string;
                    actorId: string;
                    reason: string;
                    at: string;
                    previous: {
                        selectionDigest: string;
                        intentDigest: string;
                        executableTargetIds: string[];
                        runtimeRowsDigest: string;
                    } & {
                        [other: string]: unknown;
                    };
                    current: {
                        selectionDigest: string;
                        intentDigest: string;
                        executableTargetIds: string[];
                        runtimeRowsDigest: string;
                    } & {
                        [other: string]: unknown;
                    };
                    accounts?: ({
                        applicationId: string;
                        profileId: string;
                        from: number | null;
                        to: number | null;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            verificationRetries?: ({
                requestId: string;
                actorId: string;
                selectedOptionalCheckIds: string[];
                at: string;
                selectedProposedCheckIds?: string[] | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            candidate?: ({
                schemaVersion: 1;
                repositories: ({
                    repositoryId: string;
                    commitSha: string;
                    treeSha: string;
                    baseCommitSha?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                digest: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            reviewBase?: ({
                repositoryId: string;
                baseCommitSha: string;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            verification?: ({
                candidateDigest: string;
                producer: string;
                environmentId: string;
                recordedAt: string;
                results: ({
                    checkId: string;
                    status: "unknown" | "FAILED" | "UNKNOWN" | "PASS";
                    programNotFound?: true | undefined;
                    broken?: true | undefined;
                    neverStarted?: true | undefined;
                    alreadyFailing?: true | undefined;
                    reason?: string | undefined;
                    missingSecrets?: string[] | undefined;
                    outputTail?: string | undefined;
                    madeByRovara?: true | undefined;
                    proofNote?: string | undefined;
                    docsFake?: string | undefined;
                    testsRan?: number | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                reviewOnly?: boolean | undefined;
                agentRerun?: ({
                    command: string;
                    status: "unknown" | "FAILED" | "UNKNOWN" | "PASS";
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            reviews?: ({
                operationId: string;
                candidateDigest: string;
                role: "unknown" | "CRITIC" | "SECURITY";
                provider: string;
                version: string;
                status: "unknown" | "FAILED" | "UNKNOWN" | "PASS" | "INTERRUPTED" | "FINDINGS";
                findings: ({
                    text: string;
                    origin: "unknown" | "INTRODUCED" | "PRE_EXISTING";
                    severity?: "unknown" | "HIGH" | "MEDIUM" | "LOW" | undefined;
                    file?: string | undefined;
                    line?: number | undefined;
                    advisory?: boolean | undefined;
                    blocking?: boolean | undefined;
                    scale?: "unknown" | "must_fix" | "should_fix" | "note" | undefined;
                    kind?: "unknown" | "security" | "secret" | "dangerous_file" | "robustness" | "quality" | "outside_tier" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                readOnly: true;
                recordedAt: string;
                failureReason?: "unknown" | "TIMEOUT" | "RESPONSE_MISSING" | "RESPONSE_TOO_LARGE" | "INVALID_JSON" | "INVALID_SHAPE" | "INTERRUPTED" | "CANDIDATE_CHANGED" | "SESSION_FAILED" | "USAGE_UNAVAILABLE" | "BASE_UNAVAILABLE" | "DIFF_UNAVAILABLE" | undefined;
                usageUnrecorded?: true | undefined;
                partialDiff?: true | undefined;
                risk?: "unknown" | "low" | "medium" | "high" | undefined;
                earlier?: ({
                    n: number;
                    status: "unknown" | "fixed" | "not_fixed";
                    evidence: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                modelFailure?: string | undefined;
                reviewGate?: "unknown" | "v1" | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            acceptedFindings?: ({
                candidateDigest: string;
                role: "unknown" | "CRITIC" | "SECURITY";
                fingerprint: string;
                text: string;
                reason: string;
                actorId: string;
                at: string;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            pullRequests?: ({
                repositoryId: string;
                number: number;
                url: string;
                candidateDigest: string;
                required: boolean;
                state: "unknown" | "UNKNOWN" | "MERGED" | "OPEN" | "CLOSED";
                headSha?: string | undefined;
                headTreeSha?: string | undefined;
                observedAt?: string | undefined;
                syncedFrom?: string | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            pullRequestUpdatedAt?: string | undefined;
            pullRequestUpdateFailure?: ({
                numbers: number[];
                cause?: "unknown" | "HEAD_MOVED" | "PUSH_REFUSED" | "WORKER_OUTDATED" | "BASE_CHANGES_DROPPED" | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            feedbackReview?: ({
                status: "unknown" | "COLLECTING";
                bundleRefs: ({
                    schemaVersion: 1;
                    taskId: string;
                    repositoryId: string;
                    number: number;
                    headSha: string;
                    candidateDigest: string;
                    commentSetDigest: string;
                    producer: string;
                    version: string;
                    recordedAt: string;
                    comments: ({
                        id: string;
                        kind: "unknown" | "REVIEW" | "REVIEW_COMMENT" | "DISCUSSION";
                        url: string;
                        author: string;
                        updatedAt: string;
                        bodyDigest: string;
                        bodyBytes: number;
                        threadId?: string | undefined;
                        path?: string | undefined;
                        line?: number | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    sha256: string;
                    objectKey: string;
                    headTreeSha?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                threadObservations: ({
                    repositoryId: string;
                    number: number;
                    threadId: string;
                    resolved: boolean;
                    comments: ({
                        id: string;
                        updatedAt: string;
                        bodyDigest: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    eligibleCommentIds: string[];
                } & {
                    [other: string]: unknown;
                })[];
                reviewRef?: undefined;
            } & {
                [other: string]: unknown;
            }) | ({
                bundleRefs: ({
                    schemaVersion: 1;
                    taskId: string;
                    repositoryId: string;
                    number: number;
                    headSha: string;
                    candidateDigest: string;
                    commentSetDigest: string;
                    producer: string;
                    version: string;
                    recordedAt: string;
                    comments: ({
                        id: string;
                        kind: "unknown" | "REVIEW" | "REVIEW_COMMENT" | "DISCUSSION";
                        url: string;
                        author: string;
                        updatedAt: string;
                        bodyDigest: string;
                        bodyBytes: number;
                        threadId?: string | undefined;
                        path?: string | undefined;
                        line?: number | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    sha256: string;
                    objectKey: string;
                    headTreeSha?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                reviewRef: {
                    schemaVersion: 1;
                    taskId: string;
                    workflowRevision: number;
                    operationMode: "unknown" | "FEEDBACK_REVIEW";
                    qualification: "unknown" | "AI_GENERATED_ADVISORY";
                    proposalDigest: string;
                    taskRequirementsDigest: string;
                    candidateBindings: ({
                        repositoryId: string;
                        number: number;
                        headSha: string;
                        candidateDigest: string;
                        commentSetDigest: string;
                        bundleDigest: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    operationId: string;
                    provider: string;
                    version: string;
                    status: "unknown" | "FAILED" | "UNKNOWN" | "BLOCKED" | "INTERRUPTED" | "COMPLETE";
                    bundleDigests: string[];
                    findingRefs: ({
                        id: string;
                        bundleDigest: string;
                        commentIds: string[];
                        priority: "unknown" | "MUST_FIX" | "SHOULD_FIX" | "OPTIONAL";
                        assessment: "unknown" | "ACTIONABLE" | "ALREADY_ADDRESSED" | "STALE" | "TECHNICALLY_INCORRECT" | "OUT_OF_SCOPE" | "CONFLICTING" | "NEEDS_OWNER_DECISION";
                        recommended: boolean;
                    } & {
                        [other: string]: unknown;
                    })[];
                    recordedAt: string;
                    sha256: string;
                    objectKey: string;
                    blockReason?: string | undefined;
                } & {
                    [other: string]: unknown;
                };
                status: "unknown" | "PENDING" | "APPROVED" | "CHANGES_REQUESTED" | "DISMISSED";
                threadObservations?: ({
                    repositoryId: string;
                    number: number;
                    threadId: string;
                    resolved: boolean;
                    comments: ({
                        id: string;
                        updatedAt: string;
                        bodyDigest: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    eligibleCommentIds: string[];
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            feedbackThreadObservations?: ({
                repositoryId: string;
                number: number;
                threadId: string;
                resolved: boolean;
                comments: ({
                    id: string;
                    updatedAt: string;
                    bodyDigest: string;
                } & {
                    [other: string]: unknown;
                })[];
                eligibleCommentIds: string[];
            } & {
                [other: string]: unknown;
            })[] | undefined;
            feedbackReviewHistory?: ({
                schemaVersion: 1;
                taskId: string;
                workflowRevision: number;
                operationMode: "unknown" | "FEEDBACK_REVIEW";
                qualification: "unknown" | "AI_GENERATED_ADVISORY";
                proposalDigest: string;
                taskRequirementsDigest: string;
                candidateBindings: ({
                    repositoryId: string;
                    number: number;
                    headSha: string;
                    candidateDigest: string;
                    commentSetDigest: string;
                    bundleDigest: string;
                } & {
                    [other: string]: unknown;
                })[];
                operationId: string;
                provider: string;
                version: string;
                status: "unknown" | "FAILED" | "UNKNOWN" | "BLOCKED" | "INTERRUPTED" | "COMPLETE";
                bundleDigests: string[];
                findingRefs: ({
                    id: string;
                    bundleDigest: string;
                    commentIds: string[];
                    priority: "unknown" | "MUST_FIX" | "SHOULD_FIX" | "OPTIONAL";
                    assessment: "unknown" | "ACTIONABLE" | "ALREADY_ADDRESSED" | "STALE" | "TECHNICALLY_INCORRECT" | "OUT_OF_SCOPE" | "CONFLICTING" | "NEEDS_OWNER_DECISION";
                    recommended: boolean;
                } & {
                    [other: string]: unknown;
                })[];
                recordedAt: string;
                sha256: string;
                objectKey: string;
                blockReason?: string | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            feedbackDecisions?: ({
                schemaVersion: 1;
                requestId: string;
                workflowRevision: number;
                decision: "unknown" | "REQUEST_CHANGES" | "DISMISS" | "APPROVE";
                actorId: string;
                actorRole: "unknown" | "TASK_OWNER" | "ROVARA_AUTONOMY";
                reviewDigest: string;
                proposalDigest: string;
                bundleDigests: string[];
                selectedFindingIds: string[];
                selectedCommentIds: string[];
                candidates: ({
                    repositoryId: string;
                    number: number;
                    headSha: string;
                    candidateDigest: string;
                    commentSetDigest: string;
                    bundleDigest: string;
                } & {
                    [other: string]: unknown;
                })[];
                at: string;
                ownerNote?: string | undefined;
                autonomy?: ({
                    level: "unknown" | "prepare" | "run";
                    recipeDigest?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                ciFailures?: ({
                    checks: string[];
                    digest: string;
                    evidenceRevision: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                decidedByYou?: boolean | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            feedbackDispatchApproval?: ({
                taskId: string;
                requestId: string;
                ownerId: string;
                decisionWorkflowRevision: number;
                activeWorkflowRevision: number;
                reviewDigest: string;
                proposalDigest: string;
                bundleDigests: string[];
                candidateDigest: string;
                selectedFindingIds: string[];
                selectedCommentIds: string[];
                autonomy?: ({
                    level: "unknown" | "prepare" | "run";
                    recipeDigest?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                ciFailuresDigest?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            feedbackCiFailures?: ({
                checks: string[];
                digest: string;
                evidenceRevision: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            feedbackNotes?: ({
                schemaVersion: 1;
                requestId: string;
                actorId: string;
                source: "unknown" | "THREAD_REPLY" | "REQUEST_CHANGES" | "DISMISS";
                sourceId: string;
                text: string;
                at: string;
                slack?: ({
                    teamId: string;
                    channelId: string;
                    threadTs: string;
                    userId: string;
                    messageTs: string;
                    eventId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            feedbackShown?: ({
                rounds: ({
                    at: string;
                    pulls: ({
                        repositoryId: string;
                        number: number;
                        comments: ({
                            id: string;
                            at: number;
                            edited?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                    } & {
                        [other: string]: unknown;
                    })[];
                } & {
                    [other: string]: unknown;
                })[];
                incomplete?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            canvasLineage?: ({
                key: string;
                stage: "unknown" | "IMPLEMENT" | "MERGED" | "UNDERSTAND" | "PLAN" | "PLAN_CRITIQUE" | "REVIEW" | "CLOSED" | "PLAN_REVIEW" | "VERIFY" | "PULL_REQUEST" | "WAIT_FOR_MERGE";
                workflowRevision: number;
                artifactId: string;
                artifactRef: string;
                artifactDigest: string;
                state: "unknown" | "PREPARED" | "CREATE_OUTCOME_UNKNOWN" | "CREATE_FAILED" | "CREATED";
                createdAt: string;
                canvasId?: string | undefined;
                permalink?: string | undefined;
                errorCategory?: string | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            canvasLineageVersion?: number | undefined;
            canvasCloseout?: ({
                status: "unknown" | "COMPLETE" | "ARCHIVE_PENDING";
                terminalState: "unknown" | "MERGED" | "CANCELLED" | "CLOSED";
                manifestDigest: string;
                manifestRef: string;
                preparedAt: string;
                canvases: ({
                    lineageKey: string;
                    canvasId: string;
                    status: "unknown" | "UNKNOWN" | "DELETED" | "PENDING";
                    attempts: number;
                    attemptedAt?: string | undefined;
                    errorCategory?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                completedAt?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            canvasCloseoutAttempt?: ({
                status: "unknown" | "ARCHIVE_PENDING";
                workflowRevision: number;
                terminalState: "unknown" | "MERGED" | "CANCELLED" | "CLOSED";
                reason: "unknown" | "canvas_artifact_binding_failed" | "canvas_lineage_unresolved" | "manifest_binding_changed" | "manifest_integrity_failed" | "artifact_unavailable" | "artifact_digest_mismatch" | "manifest_write_failed" | "manifest_pointer_write_failed" | "manifest_unavailable" | "attempt_checkpoint_failed" | "outcome_checkpoint_failed" | "closeout_attempt_write_failed" | "manifest_preparation_pending";
                attempts: number;
                updatedAt: string;
                candidateManifestDigest?: string | undefined;
                candidateManifestRef?: string | undefined;
                candidatePreparedAt?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            workflowDependenciesApproval?: ({
                artifactDigest: string;
                graphDigest: string;
                workflowRevision: number;
                actorId: string;
                runId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            workflowDependenciesOperationId?: string | undefined;
            workflowDependenciesProgress?: ({
                schemaVersion: 1;
                graphDigest: string;
                runId: string;
                itemId: string;
                sequence: number;
                state: "unknown" | "FAILED" | "UNKNOWN" | "STARTED" | "IMPLEMENTED";
                operationId: string;
                baseTreeSha: string;
                at: string;
                producer: string;
                candidateTreeSha?: string | undefined;
                integratedTreeSha?: string | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            program?: ({
                steps: ({
                    id: string;
                    kind: "check" | "unknown" | "plan" | "plan_critic" | "build" | "review" | "pull_request";
                    reviewers?: ("code" | "unknown" | "security")[] | undefined;
                    onFindings?: ({
                        backTo: string;
                        maxRounds: number;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                } & {
                    [other: string]: unknown;
                })[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            programStepId?: string | undefined;
            programRounds?: ({
                [x: string]: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            earlierReview?: ({
                findings: ({
                    role: "unknown" | "CRITIC" | "SECURITY";
                    text: string;
                    file?: string | undefined;
                    line?: number | undefined;
                } & {
                    [other: string]: unknown;
                })[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            intent?: ({
                rounds: number;
                pathFrom: "unknown" | "request" | "understand" | "handoff";
                answers: ({
                    round: number;
                    by: {
                        actorId: string;
                        name: string;
                    } & {
                        [other: string]: unknown;
                    };
                    source: "slack" | "unknown" | "linear" | "mcp" | "cli" | "app";
                    answers: ({
                        questionId: string;
                        optionId?: string | undefined;
                        text?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    at: string;
                    questions?: ({
                        id: string;
                        text: string;
                        options?: ({
                            id: string;
                            label: string;
                        } & {
                            [other: string]: unknown;
                        })[] | undefined;
                        recommended?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                assessment?: ({
                    kind: "unknown" | "ready";
                    path: "unknown" | "QUICK" | "FULL";
                    restatement: string;
                    assumptions: string[];
                    design?: ({
                        needed: boolean;
                        reasons: ("unknown" | "auth" | "money" | "infrastructure" | "new_api" | "api_change" | "data_model" | "cross_repo_or_service" | "new_dependency" | "pii" | "small_change" | "bug_fix")[];
                        note: string;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "questions";
                    restatement: string;
                    questions: ({
                        id: string;
                        text: string;
                        options?: ({
                            id: string;
                            label: string;
                        } & {
                            [other: string]: unknown;
                        })[] | undefined;
                        recommended?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "answer";
                    restatement: string;
                    answer: string;
                    sources: ({
                        repository: string;
                        path: string;
                        line?: number | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            critique?: ({
                status: "unknown" | "done" | "stopped_at_limit";
                critiques: ({
                    verdict: "unknown" | "ok" | "revise";
                    points: ({
                        id: string;
                        severity: "unknown" | "blocking" | "note";
                        text: string;
                        claimId?: string | undefined;
                        checkId?: string | undefined;
                        scale?: "unknown" | "must_fix" | "should_fix" | "note" | undefined;
                        doubt?: "unknown" | "cannot_prove" | "convention" | "broken" | undefined;
                        claimIds?: string[] | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    model: {
                        provider: string;
                        modelId: string;
                        company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
                    } & {
                        [other: string]: unknown;
                    };
                } & {
                    [other: string]: unknown;
                })[];
                revisions: number;
                sameModelAsPlanner?: true | undefined;
                limit?: "unknown" | "other" | "planning" | undefined;
                notRevised?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            designReview?: ({
                decidedBy: "never" | "unknown" | "person" | "auto" | "always" | "person_skip";
                reasons: ("unknown" | "auth" | "money" | "infrastructure" | "new_api" | "api_change" | "data_model" | "cross_repo_or_service" | "new_dependency" | "pii" | "small_change" | "bug_fix")[];
                status: "unknown" | "not_run" | "done" | "estimating" | "waiting_cost" | "running" | "resolving" | "waiting_answers" | "stopped_at_cap";
                tier: "unknown" | "light" | "standard" | "thorough";
                spentUsd: number;
                rounds: ({
                    round: 1 | 2;
                    designDigest: string;
                    reviewers: ({
                        role: "unknown" | "comprehension" | "critic" | "codebase" | "zoom_out" | "critic_b";
                        promptId: string;
                        promptVersion: number;
                        promptDigest: string;
                        model: {
                            provider: string;
                            modelId: string;
                        } & {
                            [other: string]: unknown;
                        };
                        sourceId: string;
                        sessionId: string;
                        modelKeyId: string;
                        packetDigest: string;
                        packet: ({
                            kind: "unknown" | "design" | "requirements" | "repo_file" | "meta_repo_file" | "mcp_item";
                            ref: string;
                            commitOrFetchedAt: string;
                            digest: string;
                            bytes: number;
                        } & {
                            [other: string]: unknown;
                        })[];
                        filesRead: string[];
                        verified: boolean;
                        tokensIn: number;
                        tokensOut: number;
                        costUsd: number;
                        startedAt: string;
                        endedAt: string;
                        verifyFailure?: "unknown" | "timeout" | "packet_digest_mismatch" | "session_reused" | "tool_not_read_only" | "model_key_mismatch" | "first_call_mismatch" | "no_usage_record" | "unreadable_output" | undefined;
                        inputProof?: "unknown" | "proxy_first_call" | "digest_only" | undefined;
                        paraphrase?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    findings: ({
                        id: string;
                        severity: "unknown" | "blocker" | "major" | "nit";
                        section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                        text: string;
                        citations: (({
                            kind: "code" | "unknown";
                            repo: string;
                            path: string;
                            startLine: number;
                            endLine: number;
                            anchor: string;
                            commit: string;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "design";
                            section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "source";
                            ref: string;
                            digest: string;
                        } & {
                            [other: string]: unknown;
                        }))[];
                        fromReviewers: ("unknown" | "comprehension" | "critic" | "codebase" | "zoom_out" | "critic_b")[];
                        rawIds: string[];
                        fingerprint: string;
                        origin?: "unknown" | "rovara" | "reviewers" | undefined;
                        scale?: "unknown" | "must_fix" | "should_fix" | "note" | undefined;
                        rawFindings?: ({
                            rawId: string;
                            role: "unknown" | "comprehension" | "critic" | "codebase" | "zoom_out" | "critic_b";
                            severity: "unknown" | "blocker" | "major" | "nit";
                            text: string;
                        } & {
                            [other: string]: unknown;
                        })[] | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    resolutions: ({
                        findingId: string;
                        action: "unknown" | "fixed" | "declined" | "asked" | "contested";
                        note: string;
                        settled: boolean;
                        evidence?: (({
                            kind: "code" | "unknown";
                            repo: string;
                            path: string;
                            startLine: number;
                            endLine: number;
                            anchor: string;
                            commit: string;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "design";
                            section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "source";
                            ref: string;
                            digest: string;
                        } & {
                            [other: string]: unknown;
                        }))[] | undefined;
                        questionId?: "unknown" | "q1" | "q2" | "q3" | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    questions?: ({
                        id: "unknown" | "q1" | "q2" | "q3";
                        unclear: string;
                        evidence: (({
                            kind: "code" | "unknown";
                            repo: string;
                            path: string;
                            startLine: number;
                            endLine: number;
                            anchor: string;
                            commit: string;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "design";
                            section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "source";
                            ref: string;
                            digest: string;
                        } & {
                            [other: string]: unknown;
                        }))[];
                        options: ({
                            id: string;
                            label: string;
                            consequence: string;
                        } & {
                            [other: string]: unknown;
                        })[];
                        recommended: string;
                        why: string;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    answers?: ({
                        by: {
                            actorId: string;
                        } & {
                            [other: string]: unknown;
                        };
                        at: string;
                        answers: ({
                            questionId: "unknown" | "q1" | "q2" | "q3";
                            optionId?: string | undefined;
                            text?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        surface?: "slack" | "unknown" | "github" | "jira" | "linear" | "mcp" | "web" | "cli" | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    oscillation?: string[] | undefined;
                    mergeModel?: ({
                        provider: string;
                        modelId: string;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    droppedFindings?: ({
                        role: "unknown" | "comprehension" | "critic" | "codebase" | "zoom_out" | "critic_b";
                        severity: "unknown" | "blocker" | "major" | "nit";
                        section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    unreadableFindings?: number | undefined;
                    estimateUsd?: number | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                note?: string | undefined;
                estimateUsd?: number | undefined;
                capUsd?: number | undefined;
                startedBy?: ({
                    actorId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                skippedBy?: ({
                    actorId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                fromQuick?: true | undefined;
                approvals?: (({
                    kind: "unknown" | "spend";
                    by: {
                        actorId: string;
                    } & {
                        [other: string]: unknown;
                    };
                    at: string;
                    approvedUsd?: number | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "raise_cap";
                    by: {
                        actorId: string;
                    } & {
                        [other: string]: unknown;
                    };
                    at: string;
                    fromUsd: number;
                    capUsd: number;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "lower_tier";
                    by: {
                        actorId: string;
                    } & {
                        [other: string]: unknown;
                    };
                    at: string;
                    from: "unknown" | "light" | "standard" | "thorough";
                    tier: "unknown" | "light" | "standard" | "thorough";
                } & {
                    [other: string]: unknown;
                }))[] | undefined;
                rearms?: number | undefined;
                retries?: number | undefined;
                earlierReviews?: ({
                    sentBackBy: {
                        actorId: string;
                    } & {
                        [other: string]: unknown;
                    };
                    sentBackAt: string;
                    spentUsd: number;
                    rounds: ({
                        round: 1 | 2;
                        designDigest: string;
                        reviewers: ({
                            role: "unknown" | "comprehension" | "critic" | "codebase" | "zoom_out" | "critic_b";
                            model: {
                                provider: string;
                                modelId: string;
                            } & {
                                [other: string]: unknown;
                            };
                            sessionId: string;
                            modelKeyId: string;
                            packetDigest: string;
                            verified: boolean;
                            tokensIn: number;
                            tokensOut: number;
                            costUsd: number;
                            verifyFailure?: "unknown" | "timeout" | "packet_digest_mismatch" | "session_reused" | "tool_not_read_only" | "model_key_mismatch" | "first_call_mismatch" | "no_usage_record" | "unreadable_output" | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        findings: ({
                            id: string;
                            severity: "unknown" | "blocker" | "major" | "nit";
                            section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                            fingerprint: string;
                            text: string;
                            action?: "unknown" | "fixed" | "declined" | "asked" | "contested" | undefined;
                            settled?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                    } & {
                        [other: string]: unknown;
                    })[];
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                waiting?: ({
                    since: string;
                    parkedAt?: string | undefined;
                    resumedBy?: ({
                        actorId: string;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    closedAt?: string | undefined;
                    revision?: number | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                notRunReason?: "unknown" | "skipped" | "timeout" | "cancelled" | "no_model_source" | "no_verified_model" | "cost_declined" | "worker_failed" | "inputs_unverified" | "rearm_limit" | "task_limit" | "switched_off" | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            risk?: ({
                level: "unknown" | "low" | "medium" | "high";
                reasons: string[];
                candidateDigest: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            flow?: ({
                rulesVersion: number;
                tier?: ({
                    level: "unknown" | "small" | "standard" | "risky";
                    kinds: ("unknown" | "docs" | "code_config" | "dependency" | "install_link" | "ci_file")[];
                    source: "unknown" | "estimate" | "diff" | "merge";
                    reasons: ({
                        code: string;
                        path?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    at: string;
                    headSha?: string | undefined;
                    mergeBase?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                tierHistory?: ({
                    level: "unknown" | "small" | "standard" | "risky";
                    kinds: ("unknown" | "docs" | "code_config" | "dependency" | "install_link" | "ci_file")[];
                    source: "unknown" | "estimate" | "diff" | "merge";
                    reasons: ({
                        code: string;
                        path?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    at: string;
                    headSha?: string | undefined;
                    mergeBase?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                skippedSteps?: ("unknown" | "plan_check" | "design_review" | "requirements_approval" | "design_approval" | "plan_approval")[] | undefined;
                quickChecks?: ({
                    kind: "unknown" | "docs" | "code_config" | "dependency" | "install_link" | "ci_file";
                    outcome: "unknown" | "failed" | "passed" | "not_run";
                    at: string;
                    detail?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                grewAfterBuild?: ({
                    from: "unknown" | "small" | "standard" | "risky";
                    to: "unknown" | "small" | "standard" | "risky";
                    at: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                reviewDoubt?: ({
                    open: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                moments?: ({
                    used: number;
                    budget: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                catchCounters?: ({
                    step: string;
                    findings: number;
                    mustFix: number;
                    changedCode: number;
                    rounds?: number | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                outsidePlanFiles?: string[] | undefined;
                securityReview?: ({
                    level: "unknown" | "light" | "normal" | "full";
                    code: string;
                    reason: string;
                    candidateDigest: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            fixRounds?: ({
                ci: number;
                conflict: number;
                feedbackAuto: number;
                tests?: number | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            secondReviewBlock?: ({
                candidateDigest: string;
                findings: ({
                    text: string;
                    file?: string | undefined;
                    line?: number | undefined;
                    scale?: "unknown" | "must_fix" | "should_fix" | "note" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            fixSource?: "unknown" | "conflict" | "tests" | "ci" | "feedback" | undefined;
            fixProblems?: string[] | undefined;
            ciFixApproved?: string[] | undefined;
            branchSync?: ({
                repositoryId: string;
                number: number;
                expectedHeadCommit: string;
                reason: "unknown" | "conflict" | "behind";
                approved?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            accessCheckWaitSince?: ({
                revision: number;
                since: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            conflictBase?: string | undefined;
            conflictApproved?: string[] | undefined;
            syncFailures?: ({
                headSha: string;
                count: number;
                transient?: number | undefined;
                retryAfter?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            planContent?: string | undefined;
            workBreakdownDigest?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        e2ePresentation?: ({
            shared: {
                schemaVersion: 1;
                setup: {
                    status: "unknown" | "unavailable" | "proposed" | "needs-input" | "mock-ready" | "mixed" | "runtime-ready";
                    selectedTargetIds: string[];
                    executionPlanDigest: string | null;
                    blockingInputIds: string[];
                    mockSubstitutableInputIds: string[];
                } & {
                    [other: string]: unknown;
                };
                e2e: {
                    status: "unknown" | "FAILED" | "UNKNOWN" | "PASS";
                    label: string;
                    executionPlanDigest: string | null;
                    expectedGroups: number;
                    receivedGroups: number;
                    executedCases: number;
                    qualifiedCriteria: number;
                    requiredCriteria: number;
                    unavailableCriteria: number;
                    optionalUnavailableCriteria: number;
                    mockedComponentIds: string[];
                    observedMockedComponentIds: string[];
                    unexercisedBehaviors: string[];
                    policyPresence: "unknown" | "present" | "absent";
                    workflowPhase: string | null;
                    requiredUnexercisedCriteriaIds: string[];
                } & {
                    [other: string]: unknown;
                };
                actions: ("unknown" | "review-setup" | "retry-run" | "connect-runtime")[];
            } & {
                [other: string]: unknown;
            };
            slackBlocks: unknown[];
            pageHtml: string;
            mcp: {
                scope: string;
                view: {
                    schemaVersion: 1;
                    setup: {
                        status: "unknown" | "unavailable" | "proposed" | "needs-input" | "mock-ready" | "mixed" | "runtime-ready";
                        selectedTargetIds: string[];
                        executionPlanDigest: string | null;
                        blockingInputIds: string[];
                        mockSubstitutableInputIds: string[];
                    } & {
                        [other: string]: unknown;
                    };
                    e2e: {
                        status: "unknown" | "FAILED" | "UNKNOWN" | "PASS";
                        label: string;
                        executionPlanDigest: string | null;
                        expectedGroups: number;
                        receivedGroups: number;
                        executedCases: number;
                        qualifiedCriteria: number;
                        requiredCriteria: number;
                        unavailableCriteria: number;
                        optionalUnavailableCriteria: number;
                        mockedComponentIds: string[];
                        observedMockedComponentIds: string[];
                        unexercisedBehaviors: string[];
                        policyPresence: "unknown" | "present" | "absent";
                        workflowPhase: string | null;
                        requiredUnexercisedCriteriaIds: string[];
                    } & {
                        [other: string]: unknown;
                    };
                    actions: ("unknown" | "review-setup" | "retry-run" | "connect-runtime")[];
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            };
        } & {
            [other: string]: unknown;
        }) | undefined;
        failure?: ({
            category: "unknown" | "timed_out" | "setup_failed" | "interrupted" | "worker_unavailable" | "task_failed" | "publication_failed" | "budget_exhausted";
            message: string;
            stage?: "unknown" | "setup" | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        errorRef?: ({
            kind: "unknown" | "workflow_block" | "operation_failed" | "setup_check" | "connector_health" | "model_access" | "intake_failure";
            code: string;
            subject: ({
                taskId: string;
            } & {
                [other: string]: unknown;
            }) | ({
                sessionId: string;
            } & {
                [other: string]: unknown;
            }) | ({
                project: string;
            } & {
                [other: string]: unknown;
            }) | ({
                connectorId: string;
            } & {
                [other: string]: unknown;
            });
            at: string;
            operationId?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        outcome?: "unknown" | "creator_removed" | undefined;
        outcomeReason?: string | undefined;
        startedFrom?: string | undefined;
        closing?: boolean | undefined;
        queue?: ({
            position: number;
            aheadOf: string[];
            words?: string | undefined;
            holding?: ({
                taskId: string;
                title: string;
                needsPerson: boolean;
            } & {
                [other: string]: unknown;
            })[] | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        queueReason?: "unknown" | "waiting" | "all_need_you" | "some_running" | "company_full" | undefined;
        queueHolders?: ({
            taskId: string;
            title: string;
            needsPerson: boolean;
            sessionId?: string | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        queuedStart?: ({
            queuedAt: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        queueStopped?: string | undefined;
        limitLoweredWhileQueued?: ({
            at: string;
            words: string;
            cardWords: string;
            limitMicros?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        summary?: string | undefined;
        changedFiles?: ({
            repository: string;
            path: string;
            added: number;
            removed: number;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        artifacts?: ({
            name: string;
            size?: number | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        pullRequests?: ({
            repository: string;
            number: number;
            url: string;
            state: "unknown" | "open" | "merged" | "closed";
        } & {
            [other: string]: unknown;
        })[] | undefined;
        unpublished?: ({
            repository: string;
            reasons: string[];
        } & {
            [other: string]: unknown;
        })[] | undefined;
        share?: ({
            mode: "unknown" | "view" | "continue";
            channelId: string;
            sharedReason: "unknown" | "required" | "requested";
            channelName?: string | undefined;
            modeReason?: "unknown" | "continue_not_allowed" | undefined;
            threadUrl?: string | undefined;
            postFailed?: boolean | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        channelTurns?: ({
            author: {
                slackUserId: string;
                name?: string | undefined;
            } & {
                [other: string]: unknown;
            };
            at: string;
            request: string;
            outcome: string;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        agent?: ({
            agentId: string;
            name: string;
            version: number | "unknown" | "draft";
            builtin: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        run?: ({
            state: "unknown" | "FAILED" | "RUNNING" | "WAITING_FOR_APPROVAL" | "PAUSED_BUDGET" | "COMPLETE" | "CANCELLED";
            steps: ({
                id: string;
                name: string;
                status: "unknown" | "failed" | "pending" | "done" | "waiting" | "running";
                report?: string | undefined;
                tools?: ({
                    failures: ({
                        tool: string;
                        message: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    calls: number;
                    failed: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                unverified?: string[] | undefined;
            } & {
                [other: string]: unknown;
            })[];
            pendingApprovals: ({
                approvalId: string;
                kind: "unknown" | "step" | "write";
                text: string;
                confirmUrl?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
            currentStep?: ({
                id: string;
                name: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            finalReport?: string | undefined;
            branch?: string | undefined;
            endReason?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        paused?: ({
            reason: "unknown" | "budget";
            scope: {
                [x: string]: string;
            } & {
                [other: string]: unknown;
            };
            spendRequestId?: string | undefined;
            message?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        planningSoFar?: string | undefined;
        testOffer?: ({
            capUsd: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        runEstimate?: ({
            lowUsd: number;
            highUsd: number;
            runLimitUsd: number;
            stopAtUsd: number;
            basis: "unknown" | "default" | "history";
            samples: number;
            minutes?: ({
                low: number;
                high: number;
                basis: "unknown" | "default" | "history";
                samples: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            updatedAfterPlanning?: true | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        spent?: ({
            usd: number;
            inputTokens: number;
            outputTokens: number;
            runs: number;
            unpricedRuns: number;
            updatedAt: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        planRunLimit?: ({
            currentUsd: number;
            proposedUsd: number;
            raises: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        sessionId?: string | undefined;
        sessionUrl?: string | undefined;
        testingNotice?: ({
            state: "unknown" | "needs_repair";
            text: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        runLimit?: ({
            limitUsd: number;
            canAskAgain: boolean;
            spendRequestId?: string | undefined;
            askAgainAfter?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        verificationReport?: ({
            reviewOnly: boolean;
            passed: ({
                label: string;
            } & {
                [other: string]: unknown;
            })[];
            failed: ({
                label: string;
                summary: string;
            } & {
                [other: string]: unknown;
            })[];
            notChecked: ({
                label: string;
                reason: string;
            } & {
                [other: string]: unknown;
            })[];
            testsAdded: ({
                repository: string;
                path: string;
            } & {
                [other: string]: unknown;
            })[];
            ciBasis?: "unknown" | "required" | "all_checks" | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        proofTable?: ({
            rows: ({
                claimId: string;
                requirement: string;
                evidence: ({
                    kind: "check" | "unknown" | "scenario";
                    label: string;
                    state: "unknown" | "failed" | "passed" | "proven" | "not_checked";
                    detail?: "unknown" | "fails on old code" | "passes on old code too" | "not run on old code" | "no API diff" | "API fields changed" | "no baseline to compare" | "before and after screenshots" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                result: "unknown" | "failed" | "passed" | "proven" | "partly_tested" | "not_tested";
            } & {
                [other: string]: unknown;
            })[];
            notTested: ({
                kind: "check" | "unknown" | "environment" | "claim" | "scenario" | "mocked_service" | "not_selected";
                id: string;
                text: string;
                reason: string;
            } & {
                [other: string]: unknown;
            })[];
            testProofLines: string[];
        } & {
            [other: string]: unknown;
        }) | undefined;
        evidence?: ({
            schemaVersion: 1;
            candidateDigest: string;
            environment: {
                tier: "unknown" | "sandbox" | "preview" | "shared";
                envRevision: number;
                services: ({
                    name: string;
                    mode: "unknown" | "preprod" | "mocked" | "live-forbidden";
                    fixtureRevision?: number | undefined;
                    schemaVersion?: number | undefined;
                    recordedAt?: string | undefined;
                    unrecordedAnswered?: number | undefined;
                    newAnswers?: number | undefined;
                    newAnswersDigest?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                data: "unknown" | "synthetic";
                accounts: ({
                    profileId: string;
                    kind: "unknown" | "run_scoped" | "registered";
                } & {
                    [other: string]: unknown;
                })[];
                dependencies?: ({
                    name: string;
                    backing: "unknown" | "none" | "local" | "project_image" | "emulated" | "test_account" | "vendor_test" | "fake";
                    label: "unknown" | "real" | "not_available" | "test_account" | "vendor_test" | "real_project_image" | "company_approved" | "rovara_local_aws" | "recorded_fake" | "hand_written_fake" | "rovara_made_fake" | "faked_by_tests";
                    imageDigest?: string | undefined;
                    fixtureRevision?: number | undefined;
                    recordedAt?: string | undefined;
                    approvedAt?: string | undefined;
                    mockSpecResult?: "unknown" | "matches" | "mismatch" | "no_spec" | undefined;
                    mockSpecVendor?: "unknown" | "github" | "stripe" | undefined;
                    madeUpAnswers?: number | undefined;
                    testsNotRun?: number | undefined;
                    fellBack?: ({
                        from: "unknown" | "local" | "project_image" | "emulated" | "test_account" | "vendor_test";
                        reason: "unknown" | "test_account_unreachable" | "test_account_expired" | "test_account_busy" | "did_not_start";
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    startedMs?: number | undefined;
                    usage?: ({
                        requests: number;
                        unmatched: number;
                        faults: number;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            };
            checks: ({
                checkId: string;
                kind: "unknown" | "other" | "build" | "security" | "test" | "lint" | "typecheck" | "migration" | "smoke";
                label: string;
                before: "unknown" | "failed" | "passed" | "not_run" | "timed_out";
                after: "unknown" | "failed" | "passed" | "not_run" | "timed_out";
                class: "unknown" | "fixed" | "passing" | "regression" | "already_failing" | "failing_no_before" | "not_rerun";
                durationMs: number;
                exitCode?: number | null | undefined;
                tests?: ({
                    total: number;
                    passed: number;
                    failed: number;
                    skipped: number;
                    errored: number;
                    names: ({
                        name: string;
                        status: "unknown" | "skipped" | "failed" | "passed" | "errored";
                        unlisted?: true | undefined;
                        proof?: "unknown" | "proves_change" | "could_not_run_on_old" | "does_not_prove" | "not_checked" | "not_applicable" | undefined;
                        durationMs?: number | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    newTests: string[];
                    skippedBefore?: number | undefined;
                    skippedAfter?: number | undefined;
                    absentOnNew?: string[] | undefined;
                    absentOnNewCount?: number | undefined;
                    flakyOnRerun?: string[] | undefined;
                    flakyOnRerunCount?: number | undefined;
                    failureCauses?: ({
                        testId: string;
                        cause: ({
                            kind: "unknown" | "change";
                            paths: string[];
                            pathsCount: number;
                            basis: ("unknown" | "named_in_failure" | "own_test_file")[];
                            commit?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown";
                            reason: "unknown" | "no_failure_details" | "no_changed_file_named" | "weak_evidence" | "several_changes";
                        } & {
                            [other: string]: unknown;
                        });
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                coverage?: ({
                    linesChanged: number;
                    linesCovered: number;
                    files: ({
                        path: string;
                        uncovered: number[];
                    } & {
                        [other: string]: unknown;
                    })[];
                    unlistedFiles?: number | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                findings?: ({
                    tool: string;
                    newCount: number;
                    bySeverity: {
                        critical: number;
                        high: number;
                        medium: number;
                        low: number;
                        info: number;
                    } & {
                        [other: string]: unknown;
                    };
                    items: ({
                        ruleId: string;
                        severity: "unknown" | "low" | "medium" | "high" | "critical" | "info";
                        path: string;
                        line: number;
                        message: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    unverified?: number | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                migrations?: ({
                    applied: string[];
                    rolledBack: boolean | null;
                    schemaChanges: string[];
                } & {
                    [other: string]: unknown;
                }) | undefined;
                outputTailRef?: ({
                    kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                    sha256: string;
                    bytes: number;
                    retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                    state: "unknown" | "expired" | "withheld" | "available";
                    href?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            })[];
            selection: {
                method: "unknown" | "full" | "coverage_map" | "import_graph" | "declared";
                selected: number;
                total: number;
                mapAgeHours?: number | undefined;
                fallbackReason?: "unknown" | "full_suite_on_path" | "map_missing" | "map_stale" | "unknown_file" | "over_selected" | "no_template" | undefined;
                lastFullRun?: ({
                    at: string;
                    status: "unknown" | "failed" | "passed";
                    passed: number;
                    total: number;
                    flaky: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            };
            api: ({
                scenarioId: string;
                samples: ({
                    kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                    sha256: string;
                    bytes: number;
                    retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                    state: "unknown" | "expired" | "withheld" | "available";
                    href?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                diff: "unknown" | "none" | "changed" | "no_baseline";
                changedPaths: string[];
            } & {
                [other: string]: unknown;
            })[];
            browser: ({
                scenarioId: string;
                strip: {
                    before: ({
                        kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                        sha256: string;
                        bytes: number;
                        retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                        state: "unknown" | "expired" | "withheld" | "available";
                        href?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    after: ({
                        kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                        sha256: string;
                        bytes: number;
                        retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                        state: "unknown" | "expired" | "withheld" | "available";
                        href?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                } & {
                    [other: string]: unknown;
                };
                video?: ({
                    kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                    sha256: string;
                    bytes: number;
                    retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                    state: "unknown" | "expired" | "withheld" | "available";
                    href?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                trace?: ({
                    kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                    sha256: string;
                    bytes: number;
                    retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                    state: "unknown" | "expired" | "withheld" | "available";
                    href?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                consoleErrors?: number | undefined;
                withheld?: ({
                    artifact: "unknown" | "trace" | "video";
                    reason: "unknown" | "account_not_run_scoped" | "tier_not_allowed" | "data_not_synthetic" | "company_setting_off" | "revocation_not_confirmed" | "size_over_cap" | "upload_failed";
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            })[];
            notTested: ({
                kind: "check" | "unknown" | "environment" | "claim" | "scenario" | "mocked_service" | "not_selected";
                id: string;
                text: string;
                reason: string;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        }) | undefined;
        testing?: ({
            schemaVersion: 1;
            result: "unknown" | "verified" | "code_failed" | "partially_verified" | "blocked_by_environment";
            reasons: ("unknown" | "provider_outage" | "timed_out" | "check_failed" | "host_blocked" | "regression_found" | "new_failing_test" | "e2e_assertion_failed" | "app_failed" | "round_refused" | "check_could_not_start" | "check_runner_failed" | "check_command_broken" | "executor_failed" | "mock_unavailable" | "runner_busy" | "test_machine_renewed" | "test_machine_expired" | "test_machine_unusable" | "test_machine_drifted" | "login_failed" | "setup_changed_files" | "leftover_processes" | "fails_on_original_code" | "setup_failed_in_task" | "build_host_offline" | "browser_runner_missing" | "full_suite_pending" | "full_suite_not_run" | "claim_not_tested" | "scenario_not_tested" | "check_not_run" | "real_service_not_tested" | "no_checks_ran" | "evidence_missing" | "evidence_unreadable" | "known_failing_only")[];
            rows: ({
                label: string;
                command: string;
                status: "unknown" | "failed" | "passed" | "not_run" | "blocked" | "pending" | "known_failing";
                what?: string | undefined;
                reason?: "unknown" | "provider_outage" | "timed_out" | "check_failed" | "host_blocked" | "regression_found" | "new_failing_test" | "e2e_assertion_failed" | "app_failed" | "round_refused" | "check_could_not_start" | "check_runner_failed" | "check_command_broken" | "executor_failed" | "mock_unavailable" | "runner_busy" | "test_machine_renewed" | "test_machine_expired" | "test_machine_unusable" | "test_machine_drifted" | "login_failed" | "setup_changed_files" | "leftover_processes" | "fails_on_original_code" | "setup_failed_in_task" | "build_host_offline" | "browser_runner_missing" | "full_suite_pending" | "full_suite_not_run" | "claim_not_tested" | "scenario_not_tested" | "check_not_run" | "real_service_not_tested" | "no_checks_ran" | "evidence_missing" | "evidence_unreadable" | "known_failing_only" | undefined;
                passedTests?: number | undefined;
                madeByRovara?: true | undefined;
                proofNote?: string | undefined;
                docsFake?: string | undefined;
                detail?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        }) | undefined;
        designActions?: ({
            designFirst: boolean;
            skip?: ({
                allowed: true;
            } & {
                [other: string]: unknown;
            }) | ({
                allowed: false;
                because: "unknown" | "skip_off" | "needs_high_risk_approver";
                approverName?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            hint?: boolean | undefined;
            retry?: ({
                allowed: boolean;
                retriesLeft: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        pageActions?: ({
            checksRetry?: ({
                canRetry: boolean;
            } & {
                [other: string]: unknown;
            }) | undefined;
            revisePlan?: ({
                canRevise: boolean;
            } & {
                [other: string]: unknown;
            }) | undefined;
            specHold?: ({
                title: string;
                message: string;
                choices: ("unknown" | "continue" | "retry" | "keep" | "replan")[];
                canChoose: boolean;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        planOneScreen?: ({
            kind: "unknown" | "plan" | "design" | "requirements";
            label: string;
            title: string;
            asked: string;
            willDo: string;
            requirements: ({
                id: string;
                text: string;
                proof: "check" | "unknown" | "api" | "test" | "browser" | "not_planned";
                how: string;
                baseExpectation: "unknown" | "none" | "fails_today" | "keeps_passing";
                subs?: ({
                    id: string;
                    text: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                countsWith?: string | undefined;
                noCheck?: "unknown" | "other" | "appearance" | "hosted_auth" | undefined;
                signedIn?: true | undefined;
                permission?: "unknown" | "refused" | "not_visible" | undefined;
            } & {
                [other: string]: unknown;
            })[];
            requirementsMore: number;
            requirementsTotal: number;
            files: string[];
            filesMore: number;
            wontTouch: string[];
            risk: {
                word: "unknown" | "Low" | "Medium" | "High";
                reason: string;
            } & {
                [other: string]: unknown;
            };
            rows: {
                changes: string;
                risk: string;
                wontTouch?: string | undefined;
                cost?: string | undefined;
            } & {
                [other: string]: unknown;
            };
            nextStep: string;
            characters: number;
            fullCharacters: number;
            tooBig: boolean;
            notInPlan?: string[] | undefined;
            limitUsd?: number | undefined;
            cost?: ({
                lowUsd: number;
                highUsd: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            minutes?: ({
                low: number;
                high: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            problems?: string[] | undefined;
            planCheck?: ({
                lines: ({
                    text: string;
                    blocking: boolean;
                } & {
                    [other: string]: unknown;
                })[];
                ranAt?: string | undefined;
                verdict?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            alsoApproving?: ({
                kind: "unknown" | "fakes" | "setup_change" | "sign_up_setup" | "test_services" | "prompt_checks";
                title: string;
                lines: string[];
                after?: string | undefined;
                actions?: ({
                    id: import("./task-view-action.js").TaskViewActionId;
                    label: string;
                    allowed: boolean;
                    whyNot?: string | undefined | undefined;
                    confirm?: string | undefined | undefined;
                    href?: string | undefined | undefined;
                    binding?: ({
                        revision: number;
                        digest?: string | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    needsDialog?: boolean | undefined | undefined;
                    fields?: (({
                        kind: "unknown" | "text";
                        id: string;
                        label: string;
                        required: boolean;
                        max: number;
                        min?: number | undefined;
                        multiline?: boolean | undefined;
                        initial?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "choice";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        required: boolean;
                        initial?: string | undefined;
                        heading?: string | undefined;
                        lines?: string[] | undefined;
                        checkbox?: true | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "pick-many";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        min: number;
                        max: number;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "per-item";
                        id: string;
                        label: string;
                        items: ({
                            id: string;
                            text: string;
                            role?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        choices: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        noteMax: number;
                        noteRequiredFor?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }))[] | undefined;
                    title?: string | undefined | undefined;
                    kind?: "unknown" | "primary" | "secondary" | undefined;
                    opensBox?: boolean | undefined | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        reviewModelLines?: string[] | undefined;
        modelPicks?: ({
            job: "unknown" | "plan" | "build" | "plan_check" | "code_review" | "security_review";
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            source: string;
            rule: "unknown" | "PINNED" | "KEPT_FROM_BEFORE" | "CHANGED_FOR_TASK" | "SETUP" | "STEP_UP_FAILED_CHECKS" | "STEP_UP_FORMAT" | "STEP_UP_HIGH_RISK" | "REPLACED_RETIRED";
            by: "unknown" | "setup" | "pin" | "task_override" | "step_up";
            ruleVersion: number;
            who?: ({
                by: string;
                at: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            setup?: ({
                pattern: "unknown" | "balanced" | "lowest_cost" | "highest_assurance" | "customize";
                slot: "unknown" | "strong" | "fast";
                highRisk?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        modelLines?: string[] | undefined;
        modelChange?: ({
            mode: "unknown" | "one_job";
            job: "unknown" | "plan" | "build" | "plan_check" | "code_review" | "security_review";
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            by: string;
            at: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        secondReview?: ({
            lines: string[];
            needsAcknowledgement: boolean;
            acknowledged: boolean;
            canAcknowledge?: boolean | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        setupRecheck?: string | undefined;
        setupFailure?: ({
            stage: "unknown" | "setup" | "readiness";
            step: number;
            reason: "unknown" | "timed_out" | "exited" | "killed" | "could_not_run";
            exitCode?: number | undefined;
            command?: string | undefined;
            outputTail?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        environment?: ({
            [x: string]: unknown;
            repo: string;
            state: string;
            revision?: number | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        reviewRound?: ({
            round: number;
            max: number;
            message: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        mergeTracking?: ({
            number: number;
            repositoryId: string;
            version: number;
            orgId: string;
            baseBranch: string;
            branch: "unknown" | "behind" | "up_to_date" | "conflicted";
            review: "unknown" | "approved" | "not_requested" | "requested" | "changes_requested";
            draft: boolean;
            headSha: string;
            taskId: string;
            state: "unknown" | "open" | "merged" | "closed";
            ci: "unknown" | "none" | "unreadable" | "pending" | "passing" | "failing" | "required_missing";
            decisionDigest: string;
            observedAt: string;
            ciBasis: "unknown" | "required" | "all_checks";
            checksEverSeen: boolean;
            failingChecks: string[];
            headByRovara: boolean;
            nudges: {
                count: number;
                lastAt?: string | undefined;
            } & {
                [other: string]: unknown;
            };
            syncs: {
                day: string;
                count: number;
            } & {
                [other: string]: unknown;
            };
            approval?: ({
                hostUserId: string;
                login: string;
                commitId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            ciUnreadableSince?: string | undefined;
            ciMissingSince?: string | undefined;
            ciMissingChecks?: string[] | undefined;
            ciMarked?: ({
                name: string;
                state: "unknown" | "failed" | "passed" | "not_run" | "waiting";
                source?: string | undefined;
                reason?: "unknown" | "skipped" | "timed_out" | "neutral" | undefined;
                until?: string | undefined;
                expectedMs?: number | undefined;
                afterMs?: number | undefined;
                runId?: string | undefined;
                attempt?: number | undefined;
                startedAt?: string | undefined;
                completedAt?: string | undefined;
                url?: string | undefined;
                announced?: true | undefined;
                workflowRunId?: string | undefined;
                report?: "unknown" | "none" | "read" | "unreadable" | "ambiguous" | undefined;
                reportTries?: number | undefined;
                counts?: ({
                    passed: number;
                    failed: number;
                    skipped: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                proven?: number | undefined;
                added?: number | undefined;
                flaky?: string[] | undefined;
                failedTests?: ({
                    id: string;
                    text?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            ciMarkedSince?: string | undefined;
            ciEval?: ({
                name: string;
                state: "unknown" | "failed" | "passed" | "not_run" | "waiting";
                source?: string | undefined;
                reason?: "unknown" | "skipped" | "timed_out" | "neutral" | undefined;
                until?: string | undefined;
                expectedMs?: number | undefined;
                afterMs?: number | undefined;
                runId?: string | undefined;
                attempt?: number | undefined;
                startedAt?: string | undefined;
                completedAt?: string | undefined;
                url?: string | undefined;
                announced?: true | undefined;
                workflowRunId?: string | undefined;
                report?: "unknown" | "none" | "read" | "unreadable" | "ambiguous" | undefined;
                reportTries?: number | undefined;
                counts?: ({
                    passed: number;
                    failed: number;
                    skipped: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                proven?: number | undefined;
                added?: number | undefined;
                flaky?: string[] | undefined;
                failedTests?: ({
                    id: string;
                    text?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            ciEvalSince?: string | undefined;
            lastRovaraPushAt?: string | undefined;
            readyAt?: string | undefined;
            reviewersRequestedAt?: string | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        merge?: ({
            ready: boolean;
            message?: string | undefined;
            risk?: ({
                level: "unknown" | "low" | "medium" | "high";
                reasons: string[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            order?: ({
                lines: string[];
                needsOverride?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        earlyRiskSignal?: ({
            held: number;
            notHeld: number;
            closedUnmerged: number;
            noOutcome: number;
            unreviewedMerges: number;
            windowDays: number;
            capped: boolean;
            enough: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    seq: number;
    taskId: string;
    rovaraCode: boolean;
    task: {
        taskId: string;
        title: string;
        project: string;
        status: "unknown" | "SUCCEEDED" | "FAILED" | "INTERRUPTED" | "RUNNING" | "CANCELLED" | "CLOSED" | "STARTING";
        startingRevision: number;
        client: string;
        shared: boolean;
        createdAt: string;
        updatedAt: string;
        events: ({
            at: string;
            kind: "error" | "message" | "unknown" | "tool" | "status" | "progress";
            text: string;
        } & {
            [other: string]: unknown;
        })[];
        modelFallbacks?: ({
            stage: "unknown" | "plan" | "build" | "pull_request" | "plan_check" | "understand" | "code_review" | "security_review";
            used: string;
            wanted: string | null;
            reasonCode: "unknown" | "POLICY_STALE" | "DRAFT_STALE" | "MODEL_NOT_VERIFIED" | "MODEL_STALE" | "MODEL_FORBIDDEN" | "MODEL_NOT_ALLOWED_IN_PROJECT" | "STAGE_LOCKED" | "DIFFERENT_FROM_UNSATISFIABLE" | "LOCK_UNSATISFIABLE" | "NO_VERIFIED_CANDIDATE" | "NEEDS_CONFIRMATION" | "DEFAULT_MODEL_UNAVAILABLE" | "CHATGPT_PLAN_UNAVAILABLE" | "MODEL_CALL_REFUSED" | "CONFIGURED_FALLBACK";
        } & {
            [other: string]: unknown;
        })[] | undefined;
        money?: ({
            version: 1;
            taskId: string;
            currency: "unknown" | "USD";
            revision: number;
            asOf: string;
            state: "unknown" | "unavailable" | "current" | "partial";
            spentMicros: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            finalMicros: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            estimatedMicros: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            heldMicros: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            unpricedCalls: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            awaitingUsageCalls: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            awaitingUsageMicros: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: number;
            } & {
                [other: string]: unknown;
            });
            payer: ({
                state: "unknown" | "unavailable";
                reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
            } & {
                [other: string]: unknown;
            }) | ({
                state: "unknown" | "available";
                value: ({
                    kind: "unknown" | "member" | "project" | "agent" | "chain";
                    id: string;
                    name: string;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "mixed";
                    name: string;
                } & {
                    [other: string]: unknown;
                });
            } & {
                [other: string]: unknown;
            });
            allocations: ({
                payer: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: ({
                        kind: "unknown" | "member" | "project" | "agent" | "chain";
                        id: string;
                        name: string;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "mixed";
                        name: string;
                    } & {
                        [other: string]: unknown;
                    });
                } & {
                    [other: string]: unknown;
                });
                usageValueMicros: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: number;
                } & {
                    [other: string]: unknown;
                });
                rovaraChargeMicros: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: number;
                } & {
                    [other: string]: unknown;
                });
                billing: "unknown" | "unavailable" | "customer" | "exempt" | "external_provider";
            } & {
                [other: string]: unknown;
            })[];
            coverage: {
                expectedCalls: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: number;
                } & {
                    [other: string]: unknown;
                });
                finalCalls: number;
                estimatedCalls: number;
                awaitingUsageCalls: number;
                incompatibleCurrencyCalls: number;
            } & {
                [other: string]: unknown;
            };
            stop: {
                taskMaximumMicros: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: number;
                } & {
                    [other: string]: unknown;
                });
                nextCallAvailableMicros: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: number;
                } & {
                    [other: string]: unknown;
                });
                limits: ({
                    scope: "unknown" | "project_task" | "engine_task" | "engine_day" | "gateway_task" | "project_month" | "person_month" | "company_month" | "purpose_month";
                    maximumMicros: ({
                        state: "unknown" | "unavailable";
                        reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        state: "unknown" | "available";
                        value: number;
                    } & {
                        [other: string]: unknown;
                    });
                    availableMicros: ({
                        state: "unknown" | "unavailable";
                        reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        state: "unknown" | "available";
                        value: number;
                    } & {
                        [other: string]: unknown;
                    });
                    heldMicros: ({
                        state: "unknown" | "unavailable";
                        reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        state: "unknown" | "available";
                        value: number;
                    } & {
                        [other: string]: unknown;
                    });
                    resetAt: ({
                        state: "unknown" | "unavailable";
                        reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        state: "unknown" | "available";
                        value: string;
                    } & {
                        [other: string]: unknown;
                    });
                } & {
                    [other: string]: unknown;
                })[];
                coverage: "unknown" | "complete" | "partial";
                bindingScope: ({
                    state: "unknown" | "unavailable";
                    reason: "unknown" | "unreadable" | "not_applicable" | "restricted" | "not_measured" | "missing_price" | "legacy_data";
                } & {
                    [other: string]: unknown;
                }) | ({
                    state: "unknown" | "available";
                    value: "unknown" | "project_task" | "engine_task" | "engine_day" | "gateway_task" | "project_month" | "person_month" | "company_month" | "purpose_month" | null;
                } & {
                    [other: string]: unknown;
                });
            } & {
                [other: string]: unknown;
            };
            terminal: boolean;
            finality: "unknown" | "unavailable" | "provisional" | "final";
        } & {
            [other: string]: unknown;
        }) | undefined;
        estimatePending?: ({
            usd: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        feature?: ({
            id: string;
            name: string;
            source: "unknown" | "tracker" | "chosen" | "moved" | "inherited" | "confirmed_at_plan";
        } & {
            [other: string]: unknown;
        }) | null | undefined;
        startupReason?: "unknown" | "own-machine-starting" | undefined;
        owner?: ({
            developerId: string;
            name: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        statusView?: ({
            state: "unknown" | "failed" | "queued" | "checking" | "merged" | "planning" | "closed" | "needs_you" | "building" | "understanding" | "reviewing_design" | "paused_budget" | "ready_to_merge" | "finished_run";
            reason?: string | undefined;
            next?: string | undefined;
            nextOthers?: string | undefined;
            retryable?: true | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        standing?: ({
            [x: string]: unknown;
            actions: ({
                [x: string]: unknown;
                id: string;
                label: string;
                risk: string;
                needsDialog: boolean;
                binding: {
                    [x: string]: unknown;
                    revision: number;
                    digest?: string | undefined;
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            })[];
            pill: {
                [x: string]: unknown;
                key: string;
                words: string;
                tone: string;
                icon?: string | undefined;
            } & {
                [other: string]: unknown;
            };
            phase?: ({
                [x: string]: unknown;
                key: string;
                words: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            step?: ({
                [x: string]: unknown;
                key: string;
                title: string;
                state: string;
                phase?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            steps?: ({
                [x: string]: unknown;
                key: string;
                title: string;
                state: string;
                phase?: string | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            waitingOn?: ({
                [x: string]: unknown;
                role: string;
                words: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        view?: ({
            id: string;
            version: number;
            project: {
                id: string;
                name: string;
            } & {
                [other: string]: unknown;
            };
            source: {
                kind: import("./task-view.js").TaskSourceKind | typeof import("./forward-reader.js").UNKNOWN;
                connector?: string | undefined | undefined;
                label?: string | undefined | undefined;
                requestedBy: {
                    id: string;
                    name: string;
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            };
            asked: string;
            title: string;
            stage: "unknown" | "plan" | "build" | "pull_request" | "done" | "proof";
            status: "unknown" | "queued" | "done" | "stopped" | "waiting" | "working" | "needs_you";
            outcome?: "unknown" | "merged" | "closed" | "answered" | undefined;
            answer?: ({
                text: string;
                sources: ({
                    repository: string;
                    path: string;
                    line?: number | undefined | undefined;
                } & {
                    [other: string]: unknown;
                })[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            reached?: "unknown" | "plan" | "build" | "pull_request" | "done" | "proof" | undefined;
            headline: string;
            move: {
                who: "unknown" | "rovara" | "person" | "role" | "you" | "nobody";
                person?: ({
                    id: string;
                    name: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                role?: string | undefined | undefined;
            } & {
                [other: string]: unknown;
            };
            action?: ({
                id: import("./task-view-action.js").TaskViewActionId;
                label: string;
                allowed: boolean;
                whyNot?: string | undefined | undefined;
                confirm?: string | undefined | undefined;
                href?: string | undefined | undefined;
                binding?: ({
                    revision: number;
                    digest?: string | undefined | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                needsDialog?: boolean | undefined | undefined;
                fields?: (({
                    kind: "unknown" | "text";
                    id: string;
                    label: string;
                    required: boolean;
                    max: number;
                    min?: number | undefined;
                    multiline?: boolean | undefined;
                    initial?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "choice";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    required: boolean;
                    initial?: string | undefined;
                    heading?: string | undefined;
                    lines?: string[] | undefined;
                    checkbox?: true | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "pick-many";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    min: number;
                    max: number;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "per-item";
                    id: string;
                    label: string;
                    items: ({
                        id: string;
                        text: string;
                        role?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    choices: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    noteMax: number;
                    noteRequiredFor?: string | undefined;
                } & {
                    [other: string]: unknown;
                }))[] | undefined;
                title?: string | undefined | undefined;
                kind?: "unknown" | "primary" | "secondary" | undefined;
                opensBox?: boolean | undefined | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            secondary: ({
                id: import("./task-view-action.js").TaskViewActionId;
                label: string;
                allowed: boolean;
                whyNot?: string | undefined | undefined;
                confirm?: string | undefined | undefined;
                href?: string | undefined | undefined;
                binding?: ({
                    revision: number;
                    digest?: string | undefined | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                needsDialog?: boolean | undefined | undefined;
                fields?: (({
                    kind: "unknown" | "text";
                    id: string;
                    label: string;
                    required: boolean;
                    max: number;
                    min?: number | undefined;
                    multiline?: boolean | undefined;
                    initial?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "choice";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    required: boolean;
                    initial?: string | undefined;
                    heading?: string | undefined;
                    lines?: string[] | undefined;
                    checkbox?: true | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "pick-many";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    min: number;
                    max: number;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "per-item";
                    id: string;
                    label: string;
                    items: ({
                        id: string;
                        text: string;
                        role?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    choices: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    noteMax: number;
                    noteRequiredFor?: string | undefined;
                } & {
                    [other: string]: unknown;
                }))[] | undefined;
                title?: string | undefined | undefined;
                kind?: "unknown" | "primary" | "secondary" | undefined;
                opensBox?: boolean | undefined | undefined;
            } & {
                [other: string]: unknown;
            })[];
            stop?: ({
                code: "unknown" | "RATE_LIMITED" | "SECRET_MISSING" | "INSTALL_FAILED" | "COMPANY_LIMIT_REACHED" | "AI_NOT_SET_UP" | "MODEL_UNAVAILABLE" | "MODEL_BAD_ANSWER" | "PROVIDER_ERROR" | "CHECK_FAILING_NEW" | "REVIEW_COULD_NOT_RUN" | "CHECKS_COULD_NOT_RUN" | "CI_FAILING_AFTER_FIXES" | "MERGE_CONFLICT" | "BRANCH_PROTECTED" | "CI_AWAITING_APPROVAL" | "ACCOUNT_NOT_LINKED" | "NOT_ALLOWED" | "NO_PROGRESS" | "PLATFORM_ERROR";
                params: {
                    [x: string]: string | number | boolean;
                } & {
                    [other: string]: unknown;
                };
                cause: string;
                fixer: "unknown" | "rovara" | "owner" | "admin" | "requester" | "outside";
                action: {
                    id: import("./task-view-action.js").TaskViewActionId;
                    label: string;
                    allowed: boolean;
                    whyNot?: string | undefined | undefined;
                    confirm?: string | undefined | undefined;
                    href?: string | undefined | undefined;
                    binding?: ({
                        revision: number;
                        digest?: string | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    needsDialog?: boolean | undefined | undefined;
                    fields?: (({
                        kind: "unknown" | "text";
                        id: string;
                        label: string;
                        required: boolean;
                        max: number;
                        min?: number | undefined;
                        multiline?: boolean | undefined;
                        initial?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "choice";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        required: boolean;
                        initial?: string | undefined;
                        heading?: string | undefined;
                        lines?: string[] | undefined;
                        checkbox?: true | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "pick-many";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        min: number;
                        max: number;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "per-item";
                        id: string;
                        label: string;
                        items: ({
                            id: string;
                            text: string;
                            role?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        choices: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        noteMax: number;
                        noteRequiredFor?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }))[] | undefined;
                    title?: string | undefined | undefined;
                    kind?: "unknown" | "primary" | "secondary" | undefined;
                    opensBox?: boolean | undefined | undefined;
                } & {
                    [other: string]: unknown;
                };
                evidence?: string | undefined | undefined;
                attempts?: number | undefined | undefined;
                incidentRef?: string | undefined | undefined;
                short?: string | undefined | undefined;
                tried?: string[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            mergeAsk?: ({
                state: "unknown" | "none" | "failed" | "proven" | "checking" | "partly" | "could_not_check" | "host_blocked";
                ask: string;
                oneTap: boolean;
                openLabel: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            wait?: ({
                code: "unknown" | "PLAN_APPROVAL" | "QUESTION" | "REVIEW_FINDINGS" | "RISK_ACCEPT" | "TASK_LIMIT_REACHED" | "READY_TO_MERGE" | "TEAMMATE_REVIEW" | "CI_RUNNING" | "CHECKS_FAILING" | "QUEUED_CAPACITY";
                who?: ({
                    id: string;
                    name: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                role?: string | undefined | undefined;
                since?: string | undefined | undefined;
                questions?: ({
                    id: string;
                    text: string;
                    options?: ({
                        id: string;
                        label: string;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    recommended?: string | undefined | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            proof: {
                level: "unknown" | "proven" | "could_not_run" | "partly_proven" | "not_proven";
                requirements: ({
                    id: string;
                    text: string;
                    status: "unknown" | "proven" | "not_checked" | "not_proven";
                    evidence: ({
                        kind: "check" | "unknown" | "file" | "link" | "browser" | "log" | "picture";
                        label: string;
                        link: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    provenBy?: "unknown" | "test" | "browser-signed-in" | "browser-signed-in-standin" | "browser-signed-out" | "test-simulated-sign-in" | "prompt-check" | "run-record" | "change-files" | "file-read" | undefined;
                    placedPaths?: string[] | undefined;
                    placedEdited?: true | undefined | undefined;
                    signIn?: ({
                        by: "unknown" | "app" | "standin";
                        provider?: "unknown" | "supabase" | "firebase" | "auth0" | "clerk" | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    testReview?: ({
                        ran: true;
                        verdict: {
                            checks: {
                                pass: boolean;
                                reason: string;
                                gap?: "unknown" | "condition_not_created" | "dependency_not_changed" | "startup_not_run" | undefined;
                            } & {
                                [other: string]: unknown;
                            };
                            failsForRightReason: {
                                pass: boolean;
                                reason: string;
                            } & {
                                [other: string]: unknown;
                            };
                            real: {
                                pass: boolean;
                                reason: string;
                            } & {
                                [other: string]: unknown;
                            };
                            kind?: "unknown" | "detail" | "behaviour" | "keep" | "file-text" | "run-inclusion" | "placement" | undefined;
                            doubt?: ({
                                pass: boolean;
                                reason: string;
                            } & {
                                [other: string]: unknown;
                            }) | undefined;
                        } & {
                            [other: string]: unknown;
                        };
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        ran: false;
                        failure: string;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    state?: "unknown" | "failed" | "proven" | "checking" | "not_proven" | "could_not_check" | undefined;
                    reason?: string | undefined | undefined;
                    reviewerWords?: string | undefined | undefined;
                    notes?: string[] | undefined;
                    reviewPending?: true | undefined | undefined;
                    picturePending?: true | undefined | undefined;
                    measurePending?: true | undefined | undefined;
                    implementationDetail?: true | undefined | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                checks: ({
                    name: string;
                    command?: string | undefined | undefined;
                    result: "unknown" | "pass" | "fail" | "could_not_run" | "failing_before";
                    reason?: string | undefined | undefined;
                    link: string;
                    coversNoRequirement?: true | undefined | undefined;
                    notes?: string[] | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                pictures: ({
                    page: string;
                    before?: string | undefined | undefined;
                    after: string;
                    consoleErrors: {
                        before: number;
                        after: number;
                    } & {
                        [other: string]: unknown;
                    };
                    failedRequests: {
                        before: number;
                        after: number;
                    } & {
                        [other: string]: unknown;
                    };
                    signedInAs?: string | undefined | undefined;
                    bytes?: ({
                        before: number;
                        after: number;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    capturedAt?: string | undefined | undefined;
                    trace?: ({
                        before: {
                            consoleLines: ({
                                level: "error" | "unknown" | "warning";
                                text: string;
                                count: number;
                            } & {
                                [other: string]: unknown;
                            })[];
                            requests: ({
                                method: string;
                                path: string;
                                status: number;
                                count: number;
                            } & {
                                [other: string]: unknown;
                            })[];
                            consoleErrors: number;
                            consoleWarnings: number;
                            failedRequests: number;
                            truncated: boolean;
                        } & {
                            [other: string]: unknown;
                        };
                        after: {
                            consoleLines: ({
                                level: "error" | "unknown" | "warning";
                                text: string;
                                count: number;
                            } & {
                                [other: string]: unknown;
                            })[];
                            requests: ({
                                method: string;
                                path: string;
                                status: number;
                                count: number;
                            } & {
                                [other: string]: unknown;
                            })[];
                            consoleErrors: number;
                            consoleWarnings: number;
                            failedRequests: number;
                            truncated: boolean;
                        } & {
                            [other: string]: unknown;
                        };
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                notChecked: ({
                    what: string;
                    why: string;
                    fix?: ({
                        id: import("./task-view-action.js").TaskViewActionId;
                        label: string;
                        allowed: boolean;
                        whyNot?: string | undefined | undefined;
                        confirm?: string | undefined | undefined;
                        href?: string | undefined | undefined;
                        binding?: ({
                            revision: number;
                            digest?: string | undefined | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        needsDialog?: boolean | undefined | undefined;
                        fields?: (({
                            kind: "unknown" | "text";
                            id: string;
                            label: string;
                            required: boolean;
                            max: number;
                            min?: number | undefined;
                            multiline?: boolean | undefined;
                            initial?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "choice";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            required: boolean;
                            initial?: string | undefined;
                            heading?: string | undefined;
                            lines?: string[] | undefined;
                            checkbox?: true | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "pick-many";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            min: number;
                            max: number;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "per-item";
                            id: string;
                            label: string;
                            items: ({
                                id: string;
                                text: string;
                                role?: string | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            choices: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            noteMax: number;
                            noteRequiredFor?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }))[] | undefined;
                        title?: string | undefined | undefined;
                        kind?: "unknown" | "primary" | "secondary" | undefined;
                        opensBox?: boolean | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                candidate?: ({
                    repos: string[];
                    files: number;
                    plus: number;
                    minus: number;
                    setupFilesExcluded: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                summary?: ({
                    counts: {
                        total: number;
                        proven: number;
                        notProven: number;
                        couldNotCheck: number;
                        failed: number;
                        checking?: number | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    changed?: string | undefined | undefined;
                    safe: string;
                    tone: "check" | "unknown" | "blocked" | "safe";
                } & {
                    [other: string]: unknown;
                }) | undefined;
                aiBehaviour?: string | undefined | undefined;
                testProof?: string[] | undefined;
                promptChecks?: ({
                    readonly [x: string]: unknown;
                    readonly state: "unknown" | "not_run" | "done" | "unplanned";
                    readonly withAnswers: boolean;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                earlierVersion?: true | undefined | undefined;
            } & {
                [other: string]: unknown;
            };
            cost?: ({
                spentUsd: number;
                limitUsd: number;
                estimate?: ({
                    lowUsd: number;
                    highUsd: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                bySource?: ({
                    source: string;
                    usd: number;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            prs: ({
                repo: string;
                url: string;
                number: number;
                state: "unknown" | "draft" | "open" | "merged" | "closed";
                checks: "unknown" | "none" | "pass" | "fail" | "pending";
            } & {
                [other: string]: unknown;
            })[];
            proofHere: string;
            updatedAt: string;
            canMessage?: boolean | undefined | undefined;
            firstStepStarted?: boolean | undefined | undefined;
            card?: ({
                approval: {
                    state: "unknown" | "needs_you" | "waiting_on";
                    waitingOn?: string | undefined;
                    fields?: ({
                        id: "checks" | "unknown" | "reason" | "left_out_ack" | "limit_ack" | "trust_checks" | "accept_unchecked" | "failed_reason" | "override_reason" | "problems_seen";
                        kind: "unknown" | "text" | "tick" | "pick_many";
                        label: string;
                        required: boolean;
                        value?: string | undefined;
                        lines?: string[] | undefined;
                        min?: number | undefined;
                        options?: ({
                            value: string;
                            label: string;
                            selected: boolean;
                        } & {
                            [other: string]: unknown;
                        })[] | undefined;
                        max?: number | undefined;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    form?: (({
                        kind: "unknown" | "text";
                        id: string;
                        label: string;
                        required: boolean;
                        max: number;
                        min?: number | undefined;
                        multiline?: boolean | undefined;
                        initial?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "choice";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        required: boolean;
                        initial?: string | undefined;
                        heading?: string | undefined;
                        lines?: string[] | undefined;
                        checkbox?: true | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "pick-many";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        min: number;
                        max: number;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "per-item";
                        id: string;
                        label: string;
                        items: ({
                            id: string;
                            text: string;
                            role?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        choices: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        noteMax: number;
                        noteRequiredFor?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }))[] | undefined;
                    canApprove?: string | undefined;
                    approveOffered?: boolean | undefined;
                } & {
                    [other: string]: unknown;
                };
                kind: "unknown" | "plan" | "design" | "requirements";
                label: string;
                title: string;
                asked: string;
                willDo: string;
                requirements: ({
                    id: string;
                    text: string;
                    proof: "check" | "unknown" | "api" | "test" | "browser" | "not_planned";
                    how: string;
                    baseExpectation: "unknown" | "none" | "fails_today" | "keeps_passing";
                    subs?: ({
                        id: string;
                        text: string;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    countsWith?: string | undefined;
                    noCheck?: "unknown" | "other" | "appearance" | "hosted_auth" | undefined;
                    signedIn?: true | undefined;
                    permission?: "unknown" | "refused" | "not_visible" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                requirementsMore: number;
                requirementsTotal: number;
                files: string[];
                filesMore: number;
                wontTouch: string[];
                risk: {
                    word: "unknown" | "Low" | "Medium" | "High";
                    reason: string;
                } & {
                    [other: string]: unknown;
                };
                rows: {
                    changes: string;
                    risk: string;
                    wontTouch?: string | undefined;
                    cost?: string | undefined;
                } & {
                    [other: string]: unknown;
                };
                nextStep: string;
                characters: number;
                fullCharacters: number;
                tooBig: boolean;
                notInPlan?: string[] | undefined;
                limitUsd?: number | undefined;
                cost?: ({
                    lowUsd: number;
                    highUsd: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                minutes?: ({
                    low: number;
                    high: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                problems?: string[] | undefined;
                planCheck?: ({
                    lines: ({
                        text: string;
                        blocking: boolean;
                    } & {
                        [other: string]: unknown;
                    })[];
                    ranAt?: string | undefined;
                    verdict?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                alsoApproving?: ({
                    kind: "unknown" | "fakes" | "setup_change" | "sign_up_setup" | "test_services" | "prompt_checks";
                    title: string;
                    lines: string[];
                    after?: string | undefined;
                    actions?: ({
                        id: import("./task-view-action.js").TaskViewActionId;
                        label: string;
                        allowed: boolean;
                        whyNot?: string | undefined | undefined;
                        confirm?: string | undefined | undefined;
                        href?: string | undefined | undefined;
                        binding?: ({
                            revision: number;
                            digest?: string | undefined | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        needsDialog?: boolean | undefined | undefined;
                        fields?: (({
                            kind: "unknown" | "text";
                            id: string;
                            label: string;
                            required: boolean;
                            max: number;
                            min?: number | undefined;
                            multiline?: boolean | undefined;
                            initial?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "choice";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            required: boolean;
                            initial?: string | undefined;
                            heading?: string | undefined;
                            lines?: string[] | undefined;
                            checkbox?: true | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "pick-many";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            min: number;
                            max: number;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "per-item";
                            id: string;
                            label: string;
                            items: ({
                                id: string;
                                text: string;
                                role?: string | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            choices: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            noteMax: number;
                            noteRequiredFor?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }))[] | undefined;
                        title?: string | undefined | undefined;
                        kind?: "unknown" | "primary" | "secondary" | undefined;
                        opensBox?: boolean | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            cardUnavailable?: string | undefined | undefined;
            approvedBy?: ({
                by: {
                    id: string;
                    name: string;
                } & {
                    [other: string]: unknown;
                };
                at?: string | undefined | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            deciders?: string | undefined | undefined;
            queue?: ({
                place: number;
                words?: string | undefined | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            starting?: boolean | undefined | undefined;
            pullRequestOpen?: "unknown" | "draft" | "open" | undefined;
            mergeApproval?: ({
                couldNotCheck: number;
                notProvenCount?: number | undefined | undefined;
                failed: number;
                fields: ({
                    id: "checks" | "unknown" | "reason" | "left_out_ack" | "limit_ack" | "trust_checks" | "accept_unchecked" | "failed_reason" | "override_reason" | "problems_seen";
                    kind: "unknown" | "text" | "tick" | "pick_many";
                    label: string;
                    required: boolean;
                    value?: string | undefined;
                    lines?: string[] | undefined;
                    min?: number | undefined;
                    options?: ({
                        value: string;
                        label: string;
                        selected: boolean;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    max?: number | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                form?: (({
                    kind: "unknown" | "text";
                    id: string;
                    label: string;
                    required: boolean;
                    max: number;
                    min?: number | undefined;
                    multiline?: boolean | undefined;
                    initial?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "choice";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    required: boolean;
                    initial?: string | undefined;
                    heading?: string | undefined;
                    lines?: string[] | undefined;
                    checkbox?: true | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "pick-many";
                    id: string;
                    label: string;
                    options: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    min: number;
                    max: number;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "per-item";
                    id: string;
                    label: string;
                    items: ({
                        id: string;
                        text: string;
                        role?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    choices: ({
                        value: string;
                        label: string;
                        selected?: boolean | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    noteMax: number;
                    noteRequiredFor?: string | undefined;
                } & {
                    [other: string]: unknown;
                }))[] | undefined;
                askToFix?: ({
                    id: import("./task-view-action.js").TaskViewActionId;
                    label: string;
                    allowed: boolean;
                    whyNot?: string | undefined | undefined;
                    confirm?: string | undefined | undefined;
                    href?: string | undefined | undefined;
                    binding?: ({
                        revision: number;
                        digest?: string | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    needsDialog?: boolean | undefined | undefined;
                    fields?: (({
                        kind: "unknown" | "text";
                        id: string;
                        label: string;
                        required: boolean;
                        max: number;
                        min?: number | undefined;
                        multiline?: boolean | undefined;
                        initial?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "choice";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        required: boolean;
                        initial?: string | undefined;
                        heading?: string | undefined;
                        lines?: string[] | undefined;
                        checkbox?: true | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "pick-many";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        min: number;
                        max: number;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "per-item";
                        id: string;
                        label: string;
                        items: ({
                            id: string;
                            text: string;
                            role?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        choices: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        noteMax: number;
                        noteRequiredFor?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }))[] | undefined;
                    title?: string | undefined | undefined;
                    kind?: "unknown" | "primary" | "secondary" | undefined;
                    opensBox?: boolean | undefined | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                summary?: ({
                    counts: {
                        total: number;
                        proven: number;
                        notProven: number;
                        couldNotCheck: number;
                        failed: number;
                        checking?: number | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    changed?: string | undefined | undefined;
                    safe: string;
                    tone: "check" | "unknown" | "blocked" | "safe";
                } & {
                    [other: string]: unknown;
                }) | undefined;
                notProven?: ({
                    id: string;
                    text: string;
                    state: "unknown" | "failed" | "proven" | "checking" | "not_proven" | "could_not_check";
                    reason?: string | undefined | undefined;
                    reviewerWords?: string | undefined | undefined;
                    checking?: true | undefined | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                acceptedFindings?: ({
                    count: number;
                    security: number;
                    by: string[];
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            needs?: ({
                reason: string;
                actionId?: string | undefined | undefined;
                actionLabel?: string | undefined | undefined;
                href?: string | undefined | undefined;
                options?: ({
                    id: string;
                    label: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                questionId?: string | undefined | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            adminWait?: ({
                words: string;
                admins: string[];
                moreAdmins?: number | undefined | undefined;
                adminsLine?: string | undefined | undefined;
                taskLink?: string | undefined | undefined;
                lastRemindedAt?: string | undefined | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            overrides?: ({
                kind: "unknown" | "plan_check" | "login_bypass" | "finding_accept" | "security_finding_accept";
                by: string;
                at: string;
                reason: string;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            steps?: ({
                job: string;
                label: string;
                model: string;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            canAsk?: boolean | undefined | undefined;
            growthFindings?: ({
                level: string;
                mustFix: number;
                items: ({
                    review: "code" | "unknown" | "security";
                    text: string;
                } & {
                    [other: string]: unknown;
                })[];
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        messages?: ({
            messageId: string;
            source: "slack" | "unknown" | "linear" | "web";
            author: {
                developerId: string;
                name: string;
            } & {
                [other: string]: unknown;
            };
            text: string;
            at: string;
            state: "unknown" | "seen" | "sent" | "answered";
            seenAt?: string | undefined;
            answeredAt?: string | undefined;
            detail?: string | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        canMessage?: boolean | undefined;
        canRetryFeedback?: boolean | undefined;
        canAnswerQuestions?: boolean | undefined;
        reviewFindings?: ({
            findings: ({
                findingId: string;
                role: "unknown" | "CRITIC" | "SECURITY";
                text: string;
                file?: string | undefined;
                line?: number | undefined;
            } & {
                [other: string]: unknown;
            })[];
            resolve: boolean;
            sendBack: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        workflow?: ({
            schemaVersion: 1;
            definitionId: "unknown" | "agentx-task-to-pr";
            definitionVersion: "unknown" | "1.0.0" | "1.1.0";
            taskId: string;
            ownerId: string;
            path: "unknown" | "QUICK" | "FULL";
            revision: number;
            stage: "unknown" | "IMPLEMENT" | "MERGED" | "UNDERSTAND" | "PLAN" | "PLAN_CRITIQUE" | "REVIEW" | "CLOSED" | "PLAN_REVIEW" | "VERIFY" | "PULL_REQUEST" | "WAIT_FOR_MERGE";
            state: "unknown" | "BLOCKED" | "RUNNING" | "COMPLETE" | "READY" | "WAITING";
            createdAt: string;
            updatedAt: string;
            artifacts: ({
                id: string;
                type: "unknown" | "plan" | "answer" | "design" | "requirements" | "test_plan" | "review_report";
                version: number;
                sha256: string;
                producer: string;
                objectKey: string;
                createdAt: string;
                format?: "unknown" | "markdown" | "structured" | undefined;
                evidence?: ({
                    objectKey: string;
                    sha256: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            })[];
            decisions: ({
                requestId: string;
                workflowRevision: number;
                decision: "unknown" | "REQUEST_CHANGES" | "APPROVE" | "REJECT" | "SKIP";
                actorId: string;
                actorRole: "unknown" | "TASK_OWNER" | "PROJECT_ADMIN" | "AGENTX";
                reason: string;
                at: string;
                artifactDigest?: string | undefined;
                workBreakdownDigest?: string | undefined;
                selectedOptionalCheckIds?: string[] | undefined;
                source?: "unknown" | "FINDINGS" | "GATE" | "SEND_BACK" | "AUTO_FIX" | "AUTO_RETRY" | undefined;
                auto?: ({
                    stage: "unknown" | "IMPLEMENT" | "PLAN" | "REVIEW" | "VERIFY";
                    candidateDigest?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                answerOverrides?: ({
                    decisionId: string;
                    optionId: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                commentsIncluded?: number | undefined;
                via?: "unknown" | "PAGE" | undefined;
                trustedCheckIds?: string[] | undefined;
                closedAs?: "unknown" | "ANSWERED" | undefined;
            } & {
                [other: string]: unknown;
            })[];
            reviewPhase?: "unknown" | "REQUIREMENTS" | "DESIGN" | "IMPLEMENTATION_PLAN" | undefined;
            blockReason?: string | undefined;
            stop?: ({
                limit: string;
                overMicros?: number | undefined;
                spentMicros?: number | undefined;
                limitMicros?: number | undefined;
                nextMicros?: number | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            blockStop?: ({
                reason: string;
                stop: {
                    code: "unknown" | "RATE_LIMITED" | "SECRET_MISSING" | "INSTALL_FAILED" | "COMPANY_LIMIT_REACHED" | "AI_NOT_SET_UP" | "MODEL_UNAVAILABLE" | "MODEL_BAD_ANSWER" | "PROVIDER_ERROR" | "CHECK_FAILING_NEW" | "REVIEW_COULD_NOT_RUN" | "CHECKS_COULD_NOT_RUN" | "CI_FAILING_AFTER_FIXES" | "MERGE_CONFLICT" | "BRANCH_PROTECTED" | "CI_AWAITING_APPROVAL" | "ACCOUNT_NOT_LINKED" | "NOT_ALLOWED" | "NO_PROGRESS" | "PLATFORM_ERROR";
                    params: {
                        [x: string]: string | number | boolean;
                    } & {
                        [other: string]: unknown;
                    };
                    cause: string;
                    fixer: "unknown" | "rovara" | "owner" | "admin" | "requester" | "outside";
                    action: {
                        id: import("./task-view-action.js").TaskViewActionId;
                        label: string;
                        allowed: boolean;
                        whyNot?: string | undefined | undefined;
                        confirm?: string | undefined | undefined;
                        href?: string | undefined | undefined;
                        binding?: ({
                            revision: number;
                            digest?: string | undefined | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        needsDialog?: boolean | undefined | undefined;
                        fields?: (({
                            kind: "unknown" | "text";
                            id: string;
                            label: string;
                            required: boolean;
                            max: number;
                            min?: number | undefined;
                            multiline?: boolean | undefined;
                            initial?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "choice";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            required: boolean;
                            initial?: string | undefined;
                            heading?: string | undefined;
                            lines?: string[] | undefined;
                            checkbox?: true | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "pick-many";
                            id: string;
                            label: string;
                            options: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            min: number;
                            max: number;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "per-item";
                            id: string;
                            label: string;
                            items: ({
                                id: string;
                                text: string;
                                role?: string | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            choices: ({
                                value: string;
                                label: string;
                                selected?: boolean | undefined;
                            } & {
                                [other: string]: unknown;
                            })[];
                            noteMax: number;
                            noteRequiredFor?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }))[] | undefined;
                        title?: string | undefined | undefined;
                        kind?: "unknown" | "primary" | "secondary" | undefined;
                        opensBox?: boolean | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    evidence?: string | undefined | undefined;
                    attempts?: number | undefined | undefined;
                    incidentRef?: string | undefined | undefined;
                    short?: string | undefined | undefined;
                    tried?: string[] | undefined;
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            }) | undefined;
            reviewStarts?: ({
                candidateDigest: string;
                sameChange: number;
                total: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            regressedChecks?: string[] | undefined;
            testChanges?: ({
                turnGiven: boolean;
                turn?: ({
                    test: string;
                    change: "unknown" | "remove" | "update" | "skip";
                    stated?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                candidateDigest?: string | undefined;
                basis?: "unknown" | "plan" | "request" | undefined;
                planned?: ({
                    test: string;
                    change: "unknown" | "remove" | "update" | "skip";
                    reason: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                asked?: ({
                    test: string;
                    change: "unknown" | "remove" | "update" | "skip";
                    stated?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                unacceptable?: ({
                    test: string;
                    change: "unknown" | "remove" | "update" | "skip";
                    stated?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                accepted?: ({
                    test: string;
                    change: "unknown" | "remove" | "update" | "skip";
                    why: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            loginBypass?: ({
                candidateDigest: string;
                files: ({
                    path: string;
                    kind: "unknown" | "auth_skip_flag" | "dev_sign_in_route" | "session_signing_import" | "session_helper_file" | "stand_in_switch";
                } & {
                    [other: string]: unknown;
                })[];
                turnGiven: boolean;
            } & {
                [other: string]: unknown;
            }) | undefined;
            flakyOnChange?: ({
                candidateDigest: string;
                count: number;
                ids: string[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            testStrength?: ({
                candidateDigest: string;
                status: "unknown" | "skipped" | "not_run" | "ran";
                sentence: string;
                triggers: ("unknown" | "always" | "risky_area" | "rated_high_risk" | "new_logic_few_tests")[];
                caught: number;
                counted: number;
                survivors: string[];
                extraTurn: boolean;
            } & {
                [other: string]: unknown;
            }) | undefined;
            noChangeFindings?: ({
                commands: ({
                    command: string;
                    output?: string | undefined;
                    failed?: boolean | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                omitted?: number | undefined;
                conclusion?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            outcome?: "unknown" | "MERGED" | "CLOSED" | "CHANGES_REQUESTED" | "ANSWERED" | "PASSED" | "SKIPPED" | "REJECTED" | undefined;
            checkPolicy?: ({
                required: ({
                    id: string;
                    label: string;
                    command: {
                        cwd: string;
                        executable: string;
                        args: string[];
                        timeoutSeconds: number;
                        env?: ({
                            [x: string]: string;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        secretNames?: string[] | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    kind?: "unknown" | "other" | "build" | "security" | "test" | "lint" | "typecheck" | "migration" | "smoke" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                optional: ({
                    id: string;
                    label: string;
                    command: {
                        cwd: string;
                        executable: string;
                        args: string[];
                        timeoutSeconds: number;
                        env?: ({
                            [x: string]: string;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        secretNames?: string[] | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    kind?: "unknown" | "other" | "build" | "security" | "test" | "lint" | "typecheck" | "migration" | "smoke" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                selectedOptionalIds: string[];
                proposed: ({
                    id: string;
                    label: string;
                    command: {
                        cwd: string;
                        executable: string;
                        args: string[];
                        timeoutSeconds: number;
                        env?: ({
                            [x: string]: string;
                        } & {
                            [other: string]: unknown;
                        }) | undefined;
                        secretNames?: string[] | undefined;
                    } & {
                        [other: string]: unknown;
                    };
                    kind?: "unknown" | "other" | "build" | "security" | "test" | "lint" | "typecheck" | "migration" | "smoke" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                selectedProposedIds?: string[] | undefined;
                proposalNote?: string | undefined;
                noneReason?: string | undefined;
                doubted?: ({
                    checkId: string;
                    label: string;
                    text: string;
                    claimId?: string | undefined;
                    type?: "unknown" | "cannot_prove" | "broken" | undefined;
                    claimIds?: string[] | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                disputed?: ({
                    checkId: string;
                    reason: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                trustedDoubtedIds?: string[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            e2e?: ({
                contractDigest: string;
                policyDigest: string;
                bundleDigest: string;
                executionPlanDigest: string;
                required: boolean;
                currentGroupRunIds: string[];
                resultRefs: string[];
                currentRoundId?: string | undefined;
                qualifiedRound?: ({
                    candidateDigest: string;
                    contractDigest: string;
                    policyDigest: string;
                    bundleDigest: string;
                    executionPlanDigest: string;
                    roundId: string;
                    groupRunIds: string[];
                    admissionSha256: string;
                    evidenceSha256: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                failedRound?: ({
                    status: "unknown" | "FAILED";
                    candidateDigest: string;
                    roundId: string;
                    groupRunIds: string[];
                    admissionSha256: string;
                    evidenceSha256: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                displayRef?: ({
                    schemaVersion: 1;
                    key: string;
                    sha256: string;
                    byteLength: number;
                    candidateDigest: string;
                    roundId: string;
                    groupRunIds: string[];
                    admissionSha256: string;
                    evidenceSha256: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                applicationSelection?: ({
                    schemaVersion: "unknown" | "e2e-application-selection/v1";
                    intentDigest: string;
                    planDigest: string;
                    semanticApproval: {
                        artifactId: string;
                        digest: string;
                    } & {
                        [other: string]: unknown;
                    };
                    setupApproval: {
                        artifactId: string;
                        digest: string;
                    } & {
                        [other: string]: unknown;
                    };
                    applicationApprovalBindingDigest: string | null;
                    applicationExecutionPlanDigest: string;
                    applicationBundleDigest: string;
                    executableTargetIds: string[];
                    unavailableCriteria: ({
                        criterionId: string;
                        reason: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    runtimeRows: ({
                        kind: "unknown" | "api" | "web";
                        profileId: string;
                        runtimeCatalogId: string;
                        catalogRevision: number;
                        generation: number;
                        bindingDigest: string;
                        capabilityDigest: string;
                        expiresAt: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    accountRefs: ({
                        applicationId: string;
                        profileId: string;
                        revision: number;
                        definitionDigest: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    evaluatedAt: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                applicationReapprovals?: ({
                    requestId: string;
                    actorId: string;
                    reason: string;
                    at: string;
                    previous: {
                        selectionDigest: string;
                        intentDigest: string;
                        executableTargetIds: string[];
                        runtimeRowsDigest: string;
                    } & {
                        [other: string]: unknown;
                    };
                    current: {
                        selectionDigest: string;
                        intentDigest: string;
                        executableTargetIds: string[];
                        runtimeRowsDigest: string;
                    } & {
                        [other: string]: unknown;
                    };
                    accounts?: ({
                        applicationId: string;
                        profileId: string;
                        from: number | null;
                        to: number | null;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            verificationRetries?: ({
                requestId: string;
                actorId: string;
                selectedOptionalCheckIds: string[];
                at: string;
                selectedProposedCheckIds?: string[] | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            candidate?: ({
                schemaVersion: 1;
                repositories: ({
                    repositoryId: string;
                    commitSha: string;
                    treeSha: string;
                    baseCommitSha?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                digest: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            reviewBase?: ({
                repositoryId: string;
                baseCommitSha: string;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            verification?: ({
                candidateDigest: string;
                producer: string;
                environmentId: string;
                recordedAt: string;
                results: ({
                    checkId: string;
                    status: "unknown" | "FAILED" | "UNKNOWN" | "PASS";
                    programNotFound?: true | undefined;
                    broken?: true | undefined;
                    neverStarted?: true | undefined;
                    alreadyFailing?: true | undefined;
                    reason?: string | undefined;
                    missingSecrets?: string[] | undefined;
                    outputTail?: string | undefined;
                    madeByRovara?: true | undefined;
                    proofNote?: string | undefined;
                    docsFake?: string | undefined;
                    testsRan?: number | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                reviewOnly?: boolean | undefined;
                agentRerun?: ({
                    command: string;
                    status: "unknown" | "FAILED" | "UNKNOWN" | "PASS";
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            reviews?: ({
                operationId: string;
                candidateDigest: string;
                role: "unknown" | "CRITIC" | "SECURITY";
                provider: string;
                version: string;
                status: "unknown" | "FAILED" | "UNKNOWN" | "PASS" | "INTERRUPTED" | "FINDINGS";
                findings: ({
                    text: string;
                    origin: "unknown" | "INTRODUCED" | "PRE_EXISTING";
                    severity?: "unknown" | "HIGH" | "MEDIUM" | "LOW" | undefined;
                    file?: string | undefined;
                    line?: number | undefined;
                    advisory?: boolean | undefined;
                    blocking?: boolean | undefined;
                    scale?: "unknown" | "must_fix" | "should_fix" | "note" | undefined;
                    kind?: "unknown" | "security" | "secret" | "dangerous_file" | "robustness" | "quality" | "outside_tier" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                readOnly: true;
                recordedAt: string;
                failureReason?: "unknown" | "TIMEOUT" | "RESPONSE_MISSING" | "RESPONSE_TOO_LARGE" | "INVALID_JSON" | "INVALID_SHAPE" | "INTERRUPTED" | "CANDIDATE_CHANGED" | "SESSION_FAILED" | "USAGE_UNAVAILABLE" | "BASE_UNAVAILABLE" | "DIFF_UNAVAILABLE" | undefined;
                usageUnrecorded?: true | undefined;
                partialDiff?: true | undefined;
                risk?: "unknown" | "low" | "medium" | "high" | undefined;
                earlier?: ({
                    n: number;
                    status: "unknown" | "fixed" | "not_fixed";
                    evidence: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                modelFailure?: string | undefined;
                reviewGate?: "unknown" | "v1" | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            acceptedFindings?: ({
                candidateDigest: string;
                role: "unknown" | "CRITIC" | "SECURITY";
                fingerprint: string;
                text: string;
                reason: string;
                actorId: string;
                at: string;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            pullRequests?: ({
                repositoryId: string;
                number: number;
                url: string;
                candidateDigest: string;
                required: boolean;
                state: "unknown" | "UNKNOWN" | "MERGED" | "OPEN" | "CLOSED";
                headSha?: string | undefined;
                headTreeSha?: string | undefined;
                observedAt?: string | undefined;
                syncedFrom?: string | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            pullRequestUpdatedAt?: string | undefined;
            pullRequestUpdateFailure?: ({
                numbers: number[];
                cause?: "unknown" | "HEAD_MOVED" | "PUSH_REFUSED" | "WORKER_OUTDATED" | "BASE_CHANGES_DROPPED" | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            feedbackReview?: ({
                status: "unknown" | "COLLECTING";
                bundleRefs: ({
                    schemaVersion: 1;
                    taskId: string;
                    repositoryId: string;
                    number: number;
                    headSha: string;
                    candidateDigest: string;
                    commentSetDigest: string;
                    producer: string;
                    version: string;
                    recordedAt: string;
                    comments: ({
                        id: string;
                        kind: "unknown" | "REVIEW" | "REVIEW_COMMENT" | "DISCUSSION";
                        url: string;
                        author: string;
                        updatedAt: string;
                        bodyDigest: string;
                        bodyBytes: number;
                        threadId?: string | undefined;
                        path?: string | undefined;
                        line?: number | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    sha256: string;
                    objectKey: string;
                    headTreeSha?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                threadObservations: ({
                    repositoryId: string;
                    number: number;
                    threadId: string;
                    resolved: boolean;
                    comments: ({
                        id: string;
                        updatedAt: string;
                        bodyDigest: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    eligibleCommentIds: string[];
                } & {
                    [other: string]: unknown;
                })[];
                reviewRef?: undefined;
            } & {
                [other: string]: unknown;
            }) | ({
                bundleRefs: ({
                    schemaVersion: 1;
                    taskId: string;
                    repositoryId: string;
                    number: number;
                    headSha: string;
                    candidateDigest: string;
                    commentSetDigest: string;
                    producer: string;
                    version: string;
                    recordedAt: string;
                    comments: ({
                        id: string;
                        kind: "unknown" | "REVIEW" | "REVIEW_COMMENT" | "DISCUSSION";
                        url: string;
                        author: string;
                        updatedAt: string;
                        bodyDigest: string;
                        bodyBytes: number;
                        threadId?: string | undefined;
                        path?: string | undefined;
                        line?: number | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    sha256: string;
                    objectKey: string;
                    headTreeSha?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                reviewRef: {
                    schemaVersion: 1;
                    taskId: string;
                    workflowRevision: number;
                    operationMode: "unknown" | "FEEDBACK_REVIEW";
                    qualification: "unknown" | "AI_GENERATED_ADVISORY";
                    proposalDigest: string;
                    taskRequirementsDigest: string;
                    candidateBindings: ({
                        repositoryId: string;
                        number: number;
                        headSha: string;
                        candidateDigest: string;
                        commentSetDigest: string;
                        bundleDigest: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    operationId: string;
                    provider: string;
                    version: string;
                    status: "unknown" | "FAILED" | "UNKNOWN" | "BLOCKED" | "INTERRUPTED" | "COMPLETE";
                    bundleDigests: string[];
                    findingRefs: ({
                        id: string;
                        bundleDigest: string;
                        commentIds: string[];
                        priority: "unknown" | "MUST_FIX" | "SHOULD_FIX" | "OPTIONAL";
                        assessment: "unknown" | "ACTIONABLE" | "ALREADY_ADDRESSED" | "STALE" | "TECHNICALLY_INCORRECT" | "OUT_OF_SCOPE" | "CONFLICTING" | "NEEDS_OWNER_DECISION";
                        recommended: boolean;
                    } & {
                        [other: string]: unknown;
                    })[];
                    recordedAt: string;
                    sha256: string;
                    objectKey: string;
                    blockReason?: string | undefined;
                } & {
                    [other: string]: unknown;
                };
                status: "unknown" | "PENDING" | "APPROVED" | "CHANGES_REQUESTED" | "DISMISSED";
                threadObservations?: ({
                    repositoryId: string;
                    number: number;
                    threadId: string;
                    resolved: boolean;
                    comments: ({
                        id: string;
                        updatedAt: string;
                        bodyDigest: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    eligibleCommentIds: string[];
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            feedbackThreadObservations?: ({
                repositoryId: string;
                number: number;
                threadId: string;
                resolved: boolean;
                comments: ({
                    id: string;
                    updatedAt: string;
                    bodyDigest: string;
                } & {
                    [other: string]: unknown;
                })[];
                eligibleCommentIds: string[];
            } & {
                [other: string]: unknown;
            })[] | undefined;
            feedbackReviewHistory?: ({
                schemaVersion: 1;
                taskId: string;
                workflowRevision: number;
                operationMode: "unknown" | "FEEDBACK_REVIEW";
                qualification: "unknown" | "AI_GENERATED_ADVISORY";
                proposalDigest: string;
                taskRequirementsDigest: string;
                candidateBindings: ({
                    repositoryId: string;
                    number: number;
                    headSha: string;
                    candidateDigest: string;
                    commentSetDigest: string;
                    bundleDigest: string;
                } & {
                    [other: string]: unknown;
                })[];
                operationId: string;
                provider: string;
                version: string;
                status: "unknown" | "FAILED" | "UNKNOWN" | "BLOCKED" | "INTERRUPTED" | "COMPLETE";
                bundleDigests: string[];
                findingRefs: ({
                    id: string;
                    bundleDigest: string;
                    commentIds: string[];
                    priority: "unknown" | "MUST_FIX" | "SHOULD_FIX" | "OPTIONAL";
                    assessment: "unknown" | "ACTIONABLE" | "ALREADY_ADDRESSED" | "STALE" | "TECHNICALLY_INCORRECT" | "OUT_OF_SCOPE" | "CONFLICTING" | "NEEDS_OWNER_DECISION";
                    recommended: boolean;
                } & {
                    [other: string]: unknown;
                })[];
                recordedAt: string;
                sha256: string;
                objectKey: string;
                blockReason?: string | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            feedbackDecisions?: ({
                schemaVersion: 1;
                requestId: string;
                workflowRevision: number;
                decision: "unknown" | "REQUEST_CHANGES" | "DISMISS" | "APPROVE";
                actorId: string;
                actorRole: "unknown" | "TASK_OWNER" | "ROVARA_AUTONOMY";
                reviewDigest: string;
                proposalDigest: string;
                bundleDigests: string[];
                selectedFindingIds: string[];
                selectedCommentIds: string[];
                candidates: ({
                    repositoryId: string;
                    number: number;
                    headSha: string;
                    candidateDigest: string;
                    commentSetDigest: string;
                    bundleDigest: string;
                } & {
                    [other: string]: unknown;
                })[];
                at: string;
                ownerNote?: string | undefined;
                autonomy?: ({
                    level: "unknown" | "prepare" | "run";
                    recipeDigest?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                ciFailures?: ({
                    checks: string[];
                    digest: string;
                    evidenceRevision: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                decidedByYou?: boolean | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            feedbackDispatchApproval?: ({
                taskId: string;
                requestId: string;
                ownerId: string;
                decisionWorkflowRevision: number;
                activeWorkflowRevision: number;
                reviewDigest: string;
                proposalDigest: string;
                bundleDigests: string[];
                candidateDigest: string;
                selectedFindingIds: string[];
                selectedCommentIds: string[];
                autonomy?: ({
                    level: "unknown" | "prepare" | "run";
                    recipeDigest?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                ciFailuresDigest?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            feedbackCiFailures?: ({
                checks: string[];
                digest: string;
                evidenceRevision: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            feedbackNotes?: ({
                schemaVersion: 1;
                requestId: string;
                actorId: string;
                source: "unknown" | "THREAD_REPLY" | "REQUEST_CHANGES" | "DISMISS";
                sourceId: string;
                text: string;
                at: string;
                slack?: ({
                    teamId: string;
                    channelId: string;
                    threadTs: string;
                    userId: string;
                    messageTs: string;
                    eventId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            feedbackShown?: ({
                rounds: ({
                    at: string;
                    pulls: ({
                        repositoryId: string;
                        number: number;
                        comments: ({
                            id: string;
                            at: number;
                            edited?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                    } & {
                        [other: string]: unknown;
                    })[];
                } & {
                    [other: string]: unknown;
                })[];
                incomplete?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            canvasLineage?: ({
                key: string;
                stage: "unknown" | "IMPLEMENT" | "MERGED" | "UNDERSTAND" | "PLAN" | "PLAN_CRITIQUE" | "REVIEW" | "CLOSED" | "PLAN_REVIEW" | "VERIFY" | "PULL_REQUEST" | "WAIT_FOR_MERGE";
                workflowRevision: number;
                artifactId: string;
                artifactRef: string;
                artifactDigest: string;
                state: "unknown" | "PREPARED" | "CREATE_OUTCOME_UNKNOWN" | "CREATE_FAILED" | "CREATED";
                createdAt: string;
                canvasId?: string | undefined;
                permalink?: string | undefined;
                errorCategory?: string | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            canvasLineageVersion?: number | undefined;
            canvasCloseout?: ({
                status: "unknown" | "COMPLETE" | "ARCHIVE_PENDING";
                terminalState: "unknown" | "MERGED" | "CANCELLED" | "CLOSED";
                manifestDigest: string;
                manifestRef: string;
                preparedAt: string;
                canvases: ({
                    lineageKey: string;
                    canvasId: string;
                    status: "unknown" | "UNKNOWN" | "DELETED" | "PENDING";
                    attempts: number;
                    attemptedAt?: string | undefined;
                    errorCategory?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                completedAt?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            canvasCloseoutAttempt?: ({
                status: "unknown" | "ARCHIVE_PENDING";
                workflowRevision: number;
                terminalState: "unknown" | "MERGED" | "CANCELLED" | "CLOSED";
                reason: "unknown" | "canvas_artifact_binding_failed" | "canvas_lineage_unresolved" | "manifest_binding_changed" | "manifest_integrity_failed" | "artifact_unavailable" | "artifact_digest_mismatch" | "manifest_write_failed" | "manifest_pointer_write_failed" | "manifest_unavailable" | "attempt_checkpoint_failed" | "outcome_checkpoint_failed" | "closeout_attempt_write_failed" | "manifest_preparation_pending";
                attempts: number;
                updatedAt: string;
                candidateManifestDigest?: string | undefined;
                candidateManifestRef?: string | undefined;
                candidatePreparedAt?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            workflowDependenciesApproval?: ({
                artifactDigest: string;
                graphDigest: string;
                workflowRevision: number;
                actorId: string;
                runId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            workflowDependenciesOperationId?: string | undefined;
            workflowDependenciesProgress?: ({
                schemaVersion: 1;
                graphDigest: string;
                runId: string;
                itemId: string;
                sequence: number;
                state: "unknown" | "FAILED" | "UNKNOWN" | "STARTED" | "IMPLEMENTED";
                operationId: string;
                baseTreeSha: string;
                at: string;
                producer: string;
                candidateTreeSha?: string | undefined;
                integratedTreeSha?: string | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            program?: ({
                steps: ({
                    id: string;
                    kind: "check" | "unknown" | "plan" | "plan_critic" | "build" | "review" | "pull_request";
                    reviewers?: ("code" | "unknown" | "security")[] | undefined;
                    onFindings?: ({
                        backTo: string;
                        maxRounds: number;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                } & {
                    [other: string]: unknown;
                })[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            programStepId?: string | undefined;
            programRounds?: ({
                [x: string]: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            earlierReview?: ({
                findings: ({
                    role: "unknown" | "CRITIC" | "SECURITY";
                    text: string;
                    file?: string | undefined;
                    line?: number | undefined;
                } & {
                    [other: string]: unknown;
                })[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            intent?: ({
                rounds: number;
                pathFrom: "unknown" | "request" | "understand" | "handoff";
                answers: ({
                    round: number;
                    by: {
                        actorId: string;
                        name: string;
                    } & {
                        [other: string]: unknown;
                    };
                    source: "slack" | "unknown" | "linear" | "mcp" | "cli" | "app";
                    answers: ({
                        questionId: string;
                        optionId?: string | undefined;
                        text?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    at: string;
                    questions?: ({
                        id: string;
                        text: string;
                        options?: ({
                            id: string;
                            label: string;
                        } & {
                            [other: string]: unknown;
                        })[] | undefined;
                        recommended?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                assessment?: ({
                    kind: "unknown" | "ready";
                    path: "unknown" | "QUICK" | "FULL";
                    restatement: string;
                    assumptions: string[];
                    design?: ({
                        needed: boolean;
                        reasons: ("unknown" | "auth" | "money" | "infrastructure" | "new_api" | "api_change" | "data_model" | "cross_repo_or_service" | "new_dependency" | "pii" | "small_change" | "bug_fix")[];
                        note: string;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "questions";
                    restatement: string;
                    questions: ({
                        id: string;
                        text: string;
                        options?: ({
                            id: string;
                            label: string;
                        } & {
                            [other: string]: unknown;
                        })[] | undefined;
                        recommended?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "answer";
                    restatement: string;
                    answer: string;
                    sources: ({
                        repository: string;
                        path: string;
                        line?: number | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            critique?: ({
                status: "unknown" | "done" | "stopped_at_limit";
                critiques: ({
                    verdict: "unknown" | "ok" | "revise";
                    points: ({
                        id: string;
                        severity: "unknown" | "blocking" | "note";
                        text: string;
                        claimId?: string | undefined;
                        checkId?: string | undefined;
                        scale?: "unknown" | "must_fix" | "should_fix" | "note" | undefined;
                        doubt?: "unknown" | "cannot_prove" | "convention" | "broken" | undefined;
                        claimIds?: string[] | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    model: {
                        provider: string;
                        modelId: string;
                        company: "amazon" | "unknown" | "anthropic" | "openai" | "google" | "meta" | "mistral" | "deepseek" | "qwen" | "cohere" | "other";
                    } & {
                        [other: string]: unknown;
                    };
                } & {
                    [other: string]: unknown;
                })[];
                revisions: number;
                sameModelAsPlanner?: true | undefined;
                limit?: "unknown" | "other" | "planning" | undefined;
                notRevised?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            designReview?: ({
                decidedBy: "never" | "unknown" | "person" | "auto" | "always" | "person_skip";
                reasons: ("unknown" | "auth" | "money" | "infrastructure" | "new_api" | "api_change" | "data_model" | "cross_repo_or_service" | "new_dependency" | "pii" | "small_change" | "bug_fix")[];
                status: "unknown" | "not_run" | "done" | "estimating" | "waiting_cost" | "running" | "resolving" | "waiting_answers" | "stopped_at_cap";
                tier: "unknown" | "light" | "standard" | "thorough";
                spentUsd: number;
                rounds: ({
                    round: 1 | 2;
                    designDigest: string;
                    reviewers: ({
                        role: "unknown" | "comprehension" | "critic" | "codebase" | "zoom_out" | "critic_b";
                        promptId: string;
                        promptVersion: number;
                        promptDigest: string;
                        model: {
                            provider: string;
                            modelId: string;
                        } & {
                            [other: string]: unknown;
                        };
                        sourceId: string;
                        sessionId: string;
                        modelKeyId: string;
                        packetDigest: string;
                        packet: ({
                            kind: "unknown" | "design" | "requirements" | "repo_file" | "meta_repo_file" | "mcp_item";
                            ref: string;
                            commitOrFetchedAt: string;
                            digest: string;
                            bytes: number;
                        } & {
                            [other: string]: unknown;
                        })[];
                        filesRead: string[];
                        verified: boolean;
                        tokensIn: number;
                        tokensOut: number;
                        costUsd: number;
                        startedAt: string;
                        endedAt: string;
                        verifyFailure?: "unknown" | "timeout" | "packet_digest_mismatch" | "session_reused" | "tool_not_read_only" | "model_key_mismatch" | "first_call_mismatch" | "no_usage_record" | "unreadable_output" | undefined;
                        inputProof?: "unknown" | "proxy_first_call" | "digest_only" | undefined;
                        paraphrase?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    findings: ({
                        id: string;
                        severity: "unknown" | "blocker" | "major" | "nit";
                        section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                        text: string;
                        citations: (({
                            kind: "code" | "unknown";
                            repo: string;
                            path: string;
                            startLine: number;
                            endLine: number;
                            anchor: string;
                            commit: string;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "design";
                            section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "source";
                            ref: string;
                            digest: string;
                        } & {
                            [other: string]: unknown;
                        }))[];
                        fromReviewers: ("unknown" | "comprehension" | "critic" | "codebase" | "zoom_out" | "critic_b")[];
                        rawIds: string[];
                        fingerprint: string;
                        origin?: "unknown" | "rovara" | "reviewers" | undefined;
                        scale?: "unknown" | "must_fix" | "should_fix" | "note" | undefined;
                        rawFindings?: ({
                            rawId: string;
                            role: "unknown" | "comprehension" | "critic" | "codebase" | "zoom_out" | "critic_b";
                            severity: "unknown" | "blocker" | "major" | "nit";
                            text: string;
                        } & {
                            [other: string]: unknown;
                        })[] | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    resolutions: ({
                        findingId: string;
                        action: "unknown" | "fixed" | "declined" | "asked" | "contested";
                        note: string;
                        settled: boolean;
                        evidence?: (({
                            kind: "code" | "unknown";
                            repo: string;
                            path: string;
                            startLine: number;
                            endLine: number;
                            anchor: string;
                            commit: string;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "design";
                            section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "source";
                            ref: string;
                            digest: string;
                        } & {
                            [other: string]: unknown;
                        }))[] | undefined;
                        questionId?: "unknown" | "q1" | "q2" | "q3" | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    questions?: ({
                        id: "unknown" | "q1" | "q2" | "q3";
                        unclear: string;
                        evidence: (({
                            kind: "code" | "unknown";
                            repo: string;
                            path: string;
                            startLine: number;
                            endLine: number;
                            anchor: string;
                            commit: string;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "design";
                            section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown" | "source";
                            ref: string;
                            digest: string;
                        } & {
                            [other: string]: unknown;
                        }))[];
                        options: ({
                            id: string;
                            label: string;
                            consequence: string;
                        } & {
                            [other: string]: unknown;
                        })[];
                        recommended: string;
                        why: string;
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    answers?: ({
                        by: {
                            actorId: string;
                        } & {
                            [other: string]: unknown;
                        };
                        at: string;
                        answers: ({
                            questionId: "unknown" | "q1" | "q2" | "q3";
                            optionId?: string | undefined;
                            text?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        surface?: "slack" | "unknown" | "github" | "jira" | "linear" | "mcp" | "web" | "cli" | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    oscillation?: string[] | undefined;
                    mergeModel?: ({
                        provider: string;
                        modelId: string;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    droppedFindings?: ({
                        role: "unknown" | "comprehension" | "critic" | "codebase" | "zoom_out" | "critic_b";
                        severity: "unknown" | "blocker" | "major" | "nit";
                        section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                    unreadableFindings?: number | undefined;
                    estimateUsd?: number | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                note?: string | undefined;
                estimateUsd?: number | undefined;
                capUsd?: number | undefined;
                startedBy?: ({
                    actorId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                skippedBy?: ({
                    actorId: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                fromQuick?: true | undefined;
                approvals?: (({
                    kind: "unknown" | "spend";
                    by: {
                        actorId: string;
                    } & {
                        [other: string]: unknown;
                    };
                    at: string;
                    approvedUsd?: number | undefined;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "raise_cap";
                    by: {
                        actorId: string;
                    } & {
                        [other: string]: unknown;
                    };
                    at: string;
                    fromUsd: number;
                    capUsd: number;
                } & {
                    [other: string]: unknown;
                }) | ({
                    kind: "unknown" | "lower_tier";
                    by: {
                        actorId: string;
                    } & {
                        [other: string]: unknown;
                    };
                    at: string;
                    from: "unknown" | "light" | "standard" | "thorough";
                    tier: "unknown" | "light" | "standard" | "thorough";
                } & {
                    [other: string]: unknown;
                }))[] | undefined;
                rearms?: number | undefined;
                retries?: number | undefined;
                earlierReviews?: ({
                    sentBackBy: {
                        actorId: string;
                    } & {
                        [other: string]: unknown;
                    };
                    sentBackAt: string;
                    spentUsd: number;
                    rounds: ({
                        round: 1 | 2;
                        designDigest: string;
                        reviewers: ({
                            role: "unknown" | "comprehension" | "critic" | "codebase" | "zoom_out" | "critic_b";
                            model: {
                                provider: string;
                                modelId: string;
                            } & {
                                [other: string]: unknown;
                            };
                            sessionId: string;
                            modelKeyId: string;
                            packetDigest: string;
                            verified: boolean;
                            tokensIn: number;
                            tokensOut: number;
                            costUsd: number;
                            verifyFailure?: "unknown" | "timeout" | "packet_digest_mismatch" | "session_reused" | "tool_not_read_only" | "model_key_mismatch" | "first_call_mismatch" | "no_usage_record" | "unreadable_output" | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        findings: ({
                            id: string;
                            severity: "unknown" | "blocker" | "major" | "nit";
                            section: "unknown" | "§1" | "§2" | "§3" | "§4" | "§5" | "§6" | "§7" | "§8";
                            fingerprint: string;
                            text: string;
                            action?: "unknown" | "fixed" | "declined" | "asked" | "contested" | undefined;
                            settled?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                    } & {
                        [other: string]: unknown;
                    })[];
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                waiting?: ({
                    since: string;
                    parkedAt?: string | undefined;
                    resumedBy?: ({
                        actorId: string;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    closedAt?: string | undefined;
                    revision?: number | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                notRunReason?: "unknown" | "skipped" | "timeout" | "cancelled" | "no_model_source" | "no_verified_model" | "cost_declined" | "worker_failed" | "inputs_unverified" | "rearm_limit" | "task_limit" | "switched_off" | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            risk?: ({
                level: "unknown" | "low" | "medium" | "high";
                reasons: string[];
                candidateDigest: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            flow?: ({
                rulesVersion: number;
                tier?: ({
                    level: "unknown" | "small" | "standard" | "risky";
                    kinds: ("unknown" | "docs" | "code_config" | "dependency" | "install_link" | "ci_file")[];
                    source: "unknown" | "estimate" | "diff" | "merge";
                    reasons: ({
                        code: string;
                        path?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    at: string;
                    headSha?: string | undefined;
                    mergeBase?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                tierHistory?: ({
                    level: "unknown" | "small" | "standard" | "risky";
                    kinds: ("unknown" | "docs" | "code_config" | "dependency" | "install_link" | "ci_file")[];
                    source: "unknown" | "estimate" | "diff" | "merge";
                    reasons: ({
                        code: string;
                        path?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    at: string;
                    headSha?: string | undefined;
                    mergeBase?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                skippedSteps?: ("unknown" | "plan_check" | "design_review" | "requirements_approval" | "design_approval" | "plan_approval")[] | undefined;
                quickChecks?: ({
                    kind: "unknown" | "docs" | "code_config" | "dependency" | "install_link" | "ci_file";
                    outcome: "unknown" | "failed" | "passed" | "not_run";
                    at: string;
                    detail?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                grewAfterBuild?: ({
                    from: "unknown" | "small" | "standard" | "risky";
                    to: "unknown" | "small" | "standard" | "risky";
                    at: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                reviewDoubt?: ({
                    open: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                moments?: ({
                    used: number;
                    budget: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                catchCounters?: ({
                    step: string;
                    findings: number;
                    mustFix: number;
                    changedCode: number;
                    rounds?: number | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                outsidePlanFiles?: string[] | undefined;
                securityReview?: ({
                    level: "unknown" | "light" | "normal" | "full";
                    code: string;
                    reason: string;
                    candidateDigest: string;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            fixRounds?: ({
                ci: number;
                conflict: number;
                feedbackAuto: number;
                tests?: number | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            secondReviewBlock?: ({
                candidateDigest: string;
                findings: ({
                    text: string;
                    file?: string | undefined;
                    line?: number | undefined;
                    scale?: "unknown" | "must_fix" | "should_fix" | "note" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            fixSource?: "unknown" | "conflict" | "tests" | "ci" | "feedback" | undefined;
            fixProblems?: string[] | undefined;
            ciFixApproved?: string[] | undefined;
            branchSync?: ({
                repositoryId: string;
                number: number;
                expectedHeadCommit: string;
                reason: "unknown" | "conflict" | "behind";
                approved?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            accessCheckWaitSince?: ({
                revision: number;
                since: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            conflictBase?: string | undefined;
            conflictApproved?: string[] | undefined;
            syncFailures?: ({
                headSha: string;
                count: number;
                transient?: number | undefined;
                retryAfter?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            planContent?: string | undefined;
            workBreakdownDigest?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        e2ePresentation?: ({
            shared: {
                schemaVersion: 1;
                setup: {
                    status: "unknown" | "unavailable" | "proposed" | "needs-input" | "mock-ready" | "mixed" | "runtime-ready";
                    selectedTargetIds: string[];
                    executionPlanDigest: string | null;
                    blockingInputIds: string[];
                    mockSubstitutableInputIds: string[];
                } & {
                    [other: string]: unknown;
                };
                e2e: {
                    status: "unknown" | "FAILED" | "UNKNOWN" | "PASS";
                    label: string;
                    executionPlanDigest: string | null;
                    expectedGroups: number;
                    receivedGroups: number;
                    executedCases: number;
                    qualifiedCriteria: number;
                    requiredCriteria: number;
                    unavailableCriteria: number;
                    optionalUnavailableCriteria: number;
                    mockedComponentIds: string[];
                    observedMockedComponentIds: string[];
                    unexercisedBehaviors: string[];
                    policyPresence: "unknown" | "present" | "absent";
                    workflowPhase: string | null;
                    requiredUnexercisedCriteriaIds: string[];
                } & {
                    [other: string]: unknown;
                };
                actions: ("unknown" | "review-setup" | "retry-run" | "connect-runtime")[];
            } & {
                [other: string]: unknown;
            };
            slackBlocks: unknown[];
            pageHtml: string;
            mcp: {
                scope: string;
                view: {
                    schemaVersion: 1;
                    setup: {
                        status: "unknown" | "unavailable" | "proposed" | "needs-input" | "mock-ready" | "mixed" | "runtime-ready";
                        selectedTargetIds: string[];
                        executionPlanDigest: string | null;
                        blockingInputIds: string[];
                        mockSubstitutableInputIds: string[];
                    } & {
                        [other: string]: unknown;
                    };
                    e2e: {
                        status: "unknown" | "FAILED" | "UNKNOWN" | "PASS";
                        label: string;
                        executionPlanDigest: string | null;
                        expectedGroups: number;
                        receivedGroups: number;
                        executedCases: number;
                        qualifiedCriteria: number;
                        requiredCriteria: number;
                        unavailableCriteria: number;
                        optionalUnavailableCriteria: number;
                        mockedComponentIds: string[];
                        observedMockedComponentIds: string[];
                        unexercisedBehaviors: string[];
                        policyPresence: "unknown" | "present" | "absent";
                        workflowPhase: string | null;
                        requiredUnexercisedCriteriaIds: string[];
                    } & {
                        [other: string]: unknown;
                    };
                    actions: ("unknown" | "review-setup" | "retry-run" | "connect-runtime")[];
                } & {
                    [other: string]: unknown;
                };
            } & {
                [other: string]: unknown;
            };
        } & {
            [other: string]: unknown;
        }) | undefined;
        failure?: ({
            category: "unknown" | "timed_out" | "setup_failed" | "interrupted" | "worker_unavailable" | "task_failed" | "publication_failed" | "budget_exhausted";
            message: string;
            stage?: "unknown" | "setup" | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        errorRef?: ({
            kind: "unknown" | "workflow_block" | "operation_failed" | "setup_check" | "connector_health" | "model_access" | "intake_failure";
            code: string;
            subject: ({
                taskId: string;
            } & {
                [other: string]: unknown;
            }) | ({
                sessionId: string;
            } & {
                [other: string]: unknown;
            }) | ({
                project: string;
            } & {
                [other: string]: unknown;
            }) | ({
                connectorId: string;
            } & {
                [other: string]: unknown;
            });
            at: string;
            operationId?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        outcome?: "unknown" | "creator_removed" | undefined;
        outcomeReason?: string | undefined;
        startedFrom?: string | undefined;
        closing?: boolean | undefined;
        queue?: ({
            position: number;
            aheadOf: string[];
            words?: string | undefined;
            holding?: ({
                taskId: string;
                title: string;
                needsPerson: boolean;
            } & {
                [other: string]: unknown;
            })[] | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        queueReason?: "unknown" | "waiting" | "all_need_you" | "some_running" | "company_full" | undefined;
        queueHolders?: ({
            taskId: string;
            title: string;
            needsPerson: boolean;
            sessionId?: string | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        queuedStart?: ({
            queuedAt: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        queueStopped?: string | undefined;
        limitLoweredWhileQueued?: ({
            at: string;
            words: string;
            cardWords: string;
            limitMicros?: number | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        summary?: string | undefined;
        changedFiles?: ({
            repository: string;
            path: string;
            added: number;
            removed: number;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        artifacts?: ({
            name: string;
            size?: number | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        pullRequests?: ({
            repository: string;
            number: number;
            url: string;
            state: "unknown" | "open" | "merged" | "closed";
        } & {
            [other: string]: unknown;
        })[] | undefined;
        unpublished?: ({
            repository: string;
            reasons: string[];
        } & {
            [other: string]: unknown;
        })[] | undefined;
        share?: ({
            mode: "unknown" | "view" | "continue";
            channelId: string;
            sharedReason: "unknown" | "required" | "requested";
            channelName?: string | undefined;
            modeReason?: "unknown" | "continue_not_allowed" | undefined;
            threadUrl?: string | undefined;
            postFailed?: boolean | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        channelTurns?: ({
            author: {
                slackUserId: string;
                name?: string | undefined;
            } & {
                [other: string]: unknown;
            };
            at: string;
            request: string;
            outcome: string;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        agent?: ({
            agentId: string;
            name: string;
            version: number | "unknown" | "draft";
            builtin: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        run?: ({
            state: "unknown" | "FAILED" | "RUNNING" | "WAITING_FOR_APPROVAL" | "PAUSED_BUDGET" | "COMPLETE" | "CANCELLED";
            steps: ({
                id: string;
                name: string;
                status: "unknown" | "failed" | "pending" | "done" | "waiting" | "running";
                report?: string | undefined;
                tools?: ({
                    failures: ({
                        tool: string;
                        message: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    calls: number;
                    failed: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                unverified?: string[] | undefined;
            } & {
                [other: string]: unknown;
            })[];
            pendingApprovals: ({
                approvalId: string;
                kind: "unknown" | "step" | "write";
                text: string;
                confirmUrl?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
            currentStep?: ({
                id: string;
                name: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            finalReport?: string | undefined;
            branch?: string | undefined;
            endReason?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        paused?: ({
            reason: "unknown" | "budget";
            scope: {
                [x: string]: string;
            } & {
                [other: string]: unknown;
            };
            spendRequestId?: string | undefined;
            message?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        planningSoFar?: string | undefined;
        testOffer?: ({
            capUsd: number;
        } & {
            [other: string]: unknown;
        }) | undefined;
        runEstimate?: ({
            lowUsd: number;
            highUsd: number;
            runLimitUsd: number;
            stopAtUsd: number;
            basis: "unknown" | "default" | "history";
            samples: number;
            minutes?: ({
                low: number;
                high: number;
                basis: "unknown" | "default" | "history";
                samples: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            updatedAfterPlanning?: true | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        spent?: ({
            usd: number;
            inputTokens: number;
            outputTokens: number;
            runs: number;
            unpricedRuns: number;
            updatedAt: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        planRunLimit?: ({
            currentUsd: number;
            proposedUsd: number;
            raises: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
        sessionId?: string | undefined;
        sessionUrl?: string | undefined;
        testingNotice?: ({
            state: "unknown" | "needs_repair";
            text: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        runLimit?: ({
            limitUsd: number;
            canAskAgain: boolean;
            spendRequestId?: string | undefined;
            askAgainAfter?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        verificationReport?: ({
            reviewOnly: boolean;
            passed: ({
                label: string;
            } & {
                [other: string]: unknown;
            })[];
            failed: ({
                label: string;
                summary: string;
            } & {
                [other: string]: unknown;
            })[];
            notChecked: ({
                label: string;
                reason: string;
            } & {
                [other: string]: unknown;
            })[];
            testsAdded: ({
                repository: string;
                path: string;
            } & {
                [other: string]: unknown;
            })[];
            ciBasis?: "unknown" | "required" | "all_checks" | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        proofTable?: ({
            rows: ({
                claimId: string;
                requirement: string;
                evidence: ({
                    kind: "check" | "unknown" | "scenario";
                    label: string;
                    state: "unknown" | "failed" | "passed" | "proven" | "not_checked";
                    detail?: "unknown" | "fails on old code" | "passes on old code too" | "not run on old code" | "no API diff" | "API fields changed" | "no baseline to compare" | "before and after screenshots" | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                result: "unknown" | "failed" | "passed" | "proven" | "partly_tested" | "not_tested";
            } & {
                [other: string]: unknown;
            })[];
            notTested: ({
                kind: "check" | "unknown" | "environment" | "claim" | "scenario" | "mocked_service" | "not_selected";
                id: string;
                text: string;
                reason: string;
            } & {
                [other: string]: unknown;
            })[];
            testProofLines: string[];
        } & {
            [other: string]: unknown;
        }) | undefined;
        evidence?: ({
            schemaVersion: 1;
            candidateDigest: string;
            environment: {
                tier: "unknown" | "sandbox" | "preview" | "shared";
                envRevision: number;
                services: ({
                    name: string;
                    mode: "unknown" | "preprod" | "mocked" | "live-forbidden";
                    fixtureRevision?: number | undefined;
                    schemaVersion?: number | undefined;
                    recordedAt?: string | undefined;
                    unrecordedAnswered?: number | undefined;
                    newAnswers?: number | undefined;
                    newAnswersDigest?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                data: "unknown" | "synthetic";
                accounts: ({
                    profileId: string;
                    kind: "unknown" | "run_scoped" | "registered";
                } & {
                    [other: string]: unknown;
                })[];
                dependencies?: ({
                    name: string;
                    backing: "unknown" | "none" | "local" | "project_image" | "emulated" | "test_account" | "vendor_test" | "fake";
                    label: "unknown" | "real" | "not_available" | "test_account" | "vendor_test" | "real_project_image" | "company_approved" | "rovara_local_aws" | "recorded_fake" | "hand_written_fake" | "rovara_made_fake" | "faked_by_tests";
                    imageDigest?: string | undefined;
                    fixtureRevision?: number | undefined;
                    recordedAt?: string | undefined;
                    approvedAt?: string | undefined;
                    mockSpecResult?: "unknown" | "matches" | "mismatch" | "no_spec" | undefined;
                    mockSpecVendor?: "unknown" | "github" | "stripe" | undefined;
                    madeUpAnswers?: number | undefined;
                    testsNotRun?: number | undefined;
                    fellBack?: ({
                        from: "unknown" | "local" | "project_image" | "emulated" | "test_account" | "vendor_test";
                        reason: "unknown" | "test_account_unreachable" | "test_account_expired" | "test_account_busy" | "did_not_start";
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    startedMs?: number | undefined;
                    usage?: ({
                        requests: number;
                        unmatched: number;
                        faults: number;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            };
            checks: ({
                checkId: string;
                kind: "unknown" | "other" | "build" | "security" | "test" | "lint" | "typecheck" | "migration" | "smoke";
                label: string;
                before: "unknown" | "failed" | "passed" | "not_run" | "timed_out";
                after: "unknown" | "failed" | "passed" | "not_run" | "timed_out";
                class: "unknown" | "fixed" | "passing" | "regression" | "already_failing" | "failing_no_before" | "not_rerun";
                durationMs: number;
                exitCode?: number | null | undefined;
                tests?: ({
                    total: number;
                    passed: number;
                    failed: number;
                    skipped: number;
                    errored: number;
                    names: ({
                        name: string;
                        status: "unknown" | "skipped" | "failed" | "passed" | "errored";
                        unlisted?: true | undefined;
                        proof?: "unknown" | "proves_change" | "could_not_run_on_old" | "does_not_prove" | "not_checked" | "not_applicable" | undefined;
                        durationMs?: number | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    newTests: string[];
                    skippedBefore?: number | undefined;
                    skippedAfter?: number | undefined;
                    absentOnNew?: string[] | undefined;
                    absentOnNewCount?: number | undefined;
                    flakyOnRerun?: string[] | undefined;
                    flakyOnRerunCount?: number | undefined;
                    failureCauses?: ({
                        testId: string;
                        cause: ({
                            kind: "unknown" | "change";
                            paths: string[];
                            pathsCount: number;
                            basis: ("unknown" | "named_in_failure" | "own_test_file")[];
                            commit?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        }) | ({
                            kind: "unknown";
                            reason: "unknown" | "no_failure_details" | "no_changed_file_named" | "weak_evidence" | "several_changes";
                        } & {
                            [other: string]: unknown;
                        });
                    } & {
                        [other: string]: unknown;
                    })[] | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                coverage?: ({
                    linesChanged: number;
                    linesCovered: number;
                    files: ({
                        path: string;
                        uncovered: number[];
                    } & {
                        [other: string]: unknown;
                    })[];
                    unlistedFiles?: number | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                findings?: ({
                    tool: string;
                    newCount: number;
                    bySeverity: {
                        critical: number;
                        high: number;
                        medium: number;
                        low: number;
                        info: number;
                    } & {
                        [other: string]: unknown;
                    };
                    items: ({
                        ruleId: string;
                        severity: "unknown" | "low" | "medium" | "high" | "critical" | "info";
                        path: string;
                        line: number;
                        message: string;
                    } & {
                        [other: string]: unknown;
                    })[];
                    unverified?: number | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                migrations?: ({
                    applied: string[];
                    rolledBack: boolean | null;
                    schemaChanges: string[];
                } & {
                    [other: string]: unknown;
                }) | undefined;
                outputTailRef?: ({
                    kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                    sha256: string;
                    bytes: number;
                    retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                    state: "unknown" | "expired" | "withheld" | "available";
                    href?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            })[];
            selection: {
                method: "unknown" | "full" | "coverage_map" | "import_graph" | "declared";
                selected: number;
                total: number;
                mapAgeHours?: number | undefined;
                fallbackReason?: "unknown" | "full_suite_on_path" | "map_missing" | "map_stale" | "unknown_file" | "over_selected" | "no_template" | undefined;
                lastFullRun?: ({
                    at: string;
                    status: "unknown" | "failed" | "passed";
                    passed: number;
                    total: number;
                    flaky: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
            } & {
                [other: string]: unknown;
            };
            api: ({
                scenarioId: string;
                samples: ({
                    kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                    sha256: string;
                    bytes: number;
                    retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                    state: "unknown" | "expired" | "withheld" | "available";
                    href?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[];
                diff: "unknown" | "none" | "changed" | "no_baseline";
                changedPaths: string[];
            } & {
                [other: string]: unknown;
            })[];
            browser: ({
                scenarioId: string;
                strip: {
                    before: ({
                        kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                        sha256: string;
                        bytes: number;
                        retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                        state: "unknown" | "expired" | "withheld" | "available";
                        href?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                    after: ({
                        kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                        sha256: string;
                        bytes: number;
                        retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                        state: "unknown" | "expired" | "withheld" | "available";
                        href?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    })[];
                } & {
                    [other: string]: unknown;
                };
                video?: ({
                    kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                    sha256: string;
                    bytes: number;
                    retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                    state: "unknown" | "expired" | "withheld" | "available";
                    href?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                trace?: ({
                    kind: "unknown" | "jpeg" | "webm" | "trace_zip" | "api_sample_json" | "log_txt";
                    sha256: string;
                    bytes: number;
                    retentionClass: "unknown" | "evidence-short" | "evidence-std" | "evidence-record";
                    state: "unknown" | "expired" | "withheld" | "available";
                    href?: string | undefined;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                consoleErrors?: number | undefined;
                withheld?: ({
                    artifact: "unknown" | "trace" | "video";
                    reason: "unknown" | "account_not_run_scoped" | "tier_not_allowed" | "data_not_synthetic" | "company_setting_off" | "revocation_not_confirmed" | "size_over_cap" | "upload_failed";
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            })[];
            notTested: ({
                kind: "check" | "unknown" | "environment" | "claim" | "scenario" | "mocked_service" | "not_selected";
                id: string;
                text: string;
                reason: string;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        }) | undefined;
        testing?: ({
            schemaVersion: 1;
            result: "unknown" | "verified" | "code_failed" | "partially_verified" | "blocked_by_environment";
            reasons: ("unknown" | "provider_outage" | "timed_out" | "check_failed" | "host_blocked" | "regression_found" | "new_failing_test" | "e2e_assertion_failed" | "app_failed" | "round_refused" | "check_could_not_start" | "check_runner_failed" | "check_command_broken" | "executor_failed" | "mock_unavailable" | "runner_busy" | "test_machine_renewed" | "test_machine_expired" | "test_machine_unusable" | "test_machine_drifted" | "login_failed" | "setup_changed_files" | "leftover_processes" | "fails_on_original_code" | "setup_failed_in_task" | "build_host_offline" | "browser_runner_missing" | "full_suite_pending" | "full_suite_not_run" | "claim_not_tested" | "scenario_not_tested" | "check_not_run" | "real_service_not_tested" | "no_checks_ran" | "evidence_missing" | "evidence_unreadable" | "known_failing_only")[];
            rows: ({
                label: string;
                command: string;
                status: "unknown" | "failed" | "passed" | "not_run" | "blocked" | "pending" | "known_failing";
                what?: string | undefined;
                reason?: "unknown" | "provider_outage" | "timed_out" | "check_failed" | "host_blocked" | "regression_found" | "new_failing_test" | "e2e_assertion_failed" | "app_failed" | "round_refused" | "check_could_not_start" | "check_runner_failed" | "check_command_broken" | "executor_failed" | "mock_unavailable" | "runner_busy" | "test_machine_renewed" | "test_machine_expired" | "test_machine_unusable" | "test_machine_drifted" | "login_failed" | "setup_changed_files" | "leftover_processes" | "fails_on_original_code" | "setup_failed_in_task" | "build_host_offline" | "browser_runner_missing" | "full_suite_pending" | "full_suite_not_run" | "claim_not_tested" | "scenario_not_tested" | "check_not_run" | "real_service_not_tested" | "no_checks_ran" | "evidence_missing" | "evidence_unreadable" | "known_failing_only" | undefined;
                passedTests?: number | undefined;
                madeByRovara?: true | undefined;
                proofNote?: string | undefined;
                docsFake?: string | undefined;
                detail?: string | undefined;
            } & {
                [other: string]: unknown;
            })[];
        } & {
            [other: string]: unknown;
        }) | undefined;
        designActions?: ({
            designFirst: boolean;
            skip?: ({
                allowed: true;
            } & {
                [other: string]: unknown;
            }) | ({
                allowed: false;
                because: "unknown" | "skip_off" | "needs_high_risk_approver";
                approverName?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            hint?: boolean | undefined;
            retry?: ({
                allowed: boolean;
                retriesLeft: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        pageActions?: ({
            checksRetry?: ({
                canRetry: boolean;
            } & {
                [other: string]: unknown;
            }) | undefined;
            revisePlan?: ({
                canRevise: boolean;
            } & {
                [other: string]: unknown;
            }) | undefined;
            specHold?: ({
                title: string;
                message: string;
                choices: ("unknown" | "continue" | "retry" | "keep" | "replan")[];
                canChoose: boolean;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        planOneScreen?: ({
            kind: "unknown" | "plan" | "design" | "requirements";
            label: string;
            title: string;
            asked: string;
            willDo: string;
            requirements: ({
                id: string;
                text: string;
                proof: "check" | "unknown" | "api" | "test" | "browser" | "not_planned";
                how: string;
                baseExpectation: "unknown" | "none" | "fails_today" | "keeps_passing";
                subs?: ({
                    id: string;
                    text: string;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
                countsWith?: string | undefined;
                noCheck?: "unknown" | "other" | "appearance" | "hosted_auth" | undefined;
                signedIn?: true | undefined;
                permission?: "unknown" | "refused" | "not_visible" | undefined;
            } & {
                [other: string]: unknown;
            })[];
            requirementsMore: number;
            requirementsTotal: number;
            files: string[];
            filesMore: number;
            wontTouch: string[];
            risk: {
                word: "unknown" | "Low" | "Medium" | "High";
                reason: string;
            } & {
                [other: string]: unknown;
            };
            rows: {
                changes: string;
                risk: string;
                wontTouch?: string | undefined;
                cost?: string | undefined;
            } & {
                [other: string]: unknown;
            };
            nextStep: string;
            characters: number;
            fullCharacters: number;
            tooBig: boolean;
            notInPlan?: string[] | undefined;
            limitUsd?: number | undefined;
            cost?: ({
                lowUsd: number;
                highUsd: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            minutes?: ({
                low: number;
                high: number;
            } & {
                [other: string]: unknown;
            }) | undefined;
            problems?: string[] | undefined;
            planCheck?: ({
                lines: ({
                    text: string;
                    blocking: boolean;
                } & {
                    [other: string]: unknown;
                })[];
                ranAt?: string | undefined;
                verdict?: string | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            alsoApproving?: ({
                kind: "unknown" | "fakes" | "setup_change" | "sign_up_setup" | "test_services" | "prompt_checks";
                title: string;
                lines: string[];
                after?: string | undefined;
                actions?: ({
                    id: import("./task-view-action.js").TaskViewActionId;
                    label: string;
                    allowed: boolean;
                    whyNot?: string | undefined | undefined;
                    confirm?: string | undefined | undefined;
                    href?: string | undefined | undefined;
                    binding?: ({
                        revision: number;
                        digest?: string | undefined | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | undefined;
                    needsDialog?: boolean | undefined | undefined;
                    fields?: (({
                        kind: "unknown" | "text";
                        id: string;
                        label: string;
                        required: boolean;
                        max: number;
                        min?: number | undefined;
                        multiline?: boolean | undefined;
                        initial?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "choice";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        required: boolean;
                        initial?: string | undefined;
                        heading?: string | undefined;
                        lines?: string[] | undefined;
                        checkbox?: true | undefined;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "pick-many";
                        id: string;
                        label: string;
                        options: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        min: number;
                        max: number;
                    } & {
                        [other: string]: unknown;
                    }) | ({
                        kind: "unknown" | "per-item";
                        id: string;
                        label: string;
                        items: ({
                            id: string;
                            text: string;
                            role?: string | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        choices: ({
                            value: string;
                            label: string;
                            selected?: boolean | undefined;
                        } & {
                            [other: string]: unknown;
                        })[];
                        noteMax: number;
                        noteRequiredFor?: string | undefined;
                    } & {
                        [other: string]: unknown;
                    }))[] | undefined;
                    title?: string | undefined | undefined;
                    kind?: "unknown" | "primary" | "secondary" | undefined;
                    opensBox?: boolean | undefined | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        reviewModelLines?: string[] | undefined;
        modelPicks?: ({
            job: "unknown" | "plan" | "build" | "plan_check" | "code_review" | "security_review";
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            source: string;
            rule: "unknown" | "PINNED" | "KEPT_FROM_BEFORE" | "CHANGED_FOR_TASK" | "SETUP" | "STEP_UP_FAILED_CHECKS" | "STEP_UP_FORMAT" | "STEP_UP_HIGH_RISK" | "REPLACED_RETIRED";
            by: "unknown" | "setup" | "pin" | "task_override" | "step_up";
            ruleVersion: number;
            who?: ({
                by: string;
                at: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            setup?: ({
                pattern: "unknown" | "balanced" | "lowest_cost" | "highest_assurance" | "customize";
                slot: "unknown" | "strong" | "fast";
                highRisk?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        modelLines?: string[] | undefined;
        modelChange?: ({
            mode: "unknown" | "one_job";
            job: "unknown" | "plan" | "build" | "plan_check" | "code_review" | "security_review";
            model: {
                provider: string;
                modelId: string;
            } & {
                [other: string]: unknown;
            };
            by: string;
            at: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        secondReview?: ({
            lines: string[];
            needsAcknowledgement: boolean;
            acknowledged: boolean;
            canAcknowledge?: boolean | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        setupRecheck?: string | undefined;
        setupFailure?: ({
            stage: "unknown" | "setup" | "readiness";
            step: number;
            reason: "unknown" | "timed_out" | "exited" | "killed" | "could_not_run";
            exitCode?: number | undefined;
            command?: string | undefined;
            outputTail?: string | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        environment?: ({
            [x: string]: unknown;
            repo: string;
            state: string;
            revision?: number | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        reviewRound?: ({
            round: number;
            max: number;
            message: string;
        } & {
            [other: string]: unknown;
        }) | undefined;
        mergeTracking?: ({
            number: number;
            repositoryId: string;
            version: number;
            orgId: string;
            baseBranch: string;
            branch: "unknown" | "behind" | "up_to_date" | "conflicted";
            review: "unknown" | "approved" | "not_requested" | "requested" | "changes_requested";
            draft: boolean;
            headSha: string;
            taskId: string;
            state: "unknown" | "open" | "merged" | "closed";
            ci: "unknown" | "none" | "unreadable" | "pending" | "passing" | "failing" | "required_missing";
            decisionDigest: string;
            observedAt: string;
            ciBasis: "unknown" | "required" | "all_checks";
            checksEverSeen: boolean;
            failingChecks: string[];
            headByRovara: boolean;
            nudges: {
                count: number;
                lastAt?: string | undefined;
            } & {
                [other: string]: unknown;
            };
            syncs: {
                day: string;
                count: number;
            } & {
                [other: string]: unknown;
            };
            approval?: ({
                hostUserId: string;
                login: string;
                commitId: string;
            } & {
                [other: string]: unknown;
            }) | undefined;
            ciUnreadableSince?: string | undefined;
            ciMissingSince?: string | undefined;
            ciMissingChecks?: string[] | undefined;
            ciMarked?: ({
                name: string;
                state: "unknown" | "failed" | "passed" | "not_run" | "waiting";
                source?: string | undefined;
                reason?: "unknown" | "skipped" | "timed_out" | "neutral" | undefined;
                until?: string | undefined;
                expectedMs?: number | undefined;
                afterMs?: number | undefined;
                runId?: string | undefined;
                attempt?: number | undefined;
                startedAt?: string | undefined;
                completedAt?: string | undefined;
                url?: string | undefined;
                announced?: true | undefined;
                workflowRunId?: string | undefined;
                report?: "unknown" | "none" | "read" | "unreadable" | "ambiguous" | undefined;
                reportTries?: number | undefined;
                counts?: ({
                    passed: number;
                    failed: number;
                    skipped: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                proven?: number | undefined;
                added?: number | undefined;
                flaky?: string[] | undefined;
                failedTests?: ({
                    id: string;
                    text?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            })[] | undefined;
            ciMarkedSince?: string | undefined;
            ciEval?: ({
                name: string;
                state: "unknown" | "failed" | "passed" | "not_run" | "waiting";
                source?: string | undefined;
                reason?: "unknown" | "skipped" | "timed_out" | "neutral" | undefined;
                until?: string | undefined;
                expectedMs?: number | undefined;
                afterMs?: number | undefined;
                runId?: string | undefined;
                attempt?: number | undefined;
                startedAt?: string | undefined;
                completedAt?: string | undefined;
                url?: string | undefined;
                announced?: true | undefined;
                workflowRunId?: string | undefined;
                report?: "unknown" | "none" | "read" | "unreadable" | "ambiguous" | undefined;
                reportTries?: number | undefined;
                counts?: ({
                    passed: number;
                    failed: number;
                    skipped: number;
                } & {
                    [other: string]: unknown;
                }) | undefined;
                proven?: number | undefined;
                added?: number | undefined;
                flaky?: string[] | undefined;
                failedTests?: ({
                    id: string;
                    text?: string | undefined;
                } & {
                    [other: string]: unknown;
                })[] | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
            ciEvalSince?: string | undefined;
            lastRovaraPushAt?: string | undefined;
            readyAt?: string | undefined;
            reviewersRequestedAt?: string | undefined;
        } & {
            [other: string]: unknown;
        })[] | undefined;
        merge?: ({
            ready: boolean;
            message?: string | undefined;
            risk?: ({
                level: "unknown" | "low" | "medium" | "high";
                reasons: string[];
            } & {
                [other: string]: unknown;
            }) | undefined;
            order?: ({
                lines: string[];
                needsOverride?: true | undefined;
            } & {
                [other: string]: unknown;
            }) | undefined;
        } & {
            [other: string]: unknown;
        }) | undefined;
        earlyRiskSignal?: ({
            held: number;
            notHeld: number;
            closedUnmerged: number;
            noOutcome: number;
            unreviewedMerges: number;
            windowDays: number;
            capped: boolean;
            enough: boolean;
        } & {
            [other: string]: unknown;
        }) | undefined;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const ChainRunSummaryReaderSchema: z.ZodType<{
    contractVersion: 1;
    sessionId: string;
    kind: "unknown" | "chain";
    chain: {
        chainId: string;
        name: string;
        version: number;
    } & {
        [other: string]: unknown;
    };
    project: string;
    owner: {
        developerId: string;
        name: string;
    } & {
        [other: string]: unknown;
    };
    status: "unknown" | "failed" | "timed_out" | "waiting" | "paused" | "cancelled" | "running" | "succeeded";
    currentSeq: number;
    createdAt: string;
    updatedAt: string;
    cost: {
        spentUsd: number;
        runLimitUsd: number;
    } & {
        [other: string]: unknown;
    };
    endedAt?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    contractVersion: 1;
    sessionId: string;
    kind: "unknown" | "chain";
    chain: {
        chainId: string;
        name: string;
        version: number;
    } & {
        [other: string]: unknown;
    };
    project: string;
    owner: {
        developerId: string;
        name: string;
    } & {
        [other: string]: unknown;
    };
    status: "unknown" | "failed" | "timed_out" | "waiting" | "paused" | "cancelled" | "running" | "succeeded";
    currentSeq: number;
    createdAt: string;
    updatedAt: string;
    cost: {
        spentUsd: number;
        runLimitUsd: number;
    } & {
        [other: string]: unknown;
    };
    endedAt?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const ChainRunListReaderSchema: z.ZodType<{
    runs: ({
        contractVersion: 1;
        sessionId: string;
        kind: "unknown" | "chain";
        chain: {
            chainId: string;
            name: string;
            version: number;
        } & {
            [other: string]: unknown;
        };
        project: string;
        owner: {
            developerId: string;
            name: string;
        } & {
            [other: string]: unknown;
        };
        status: "unknown" | "failed" | "timed_out" | "waiting" | "paused" | "cancelled" | "running" | "succeeded";
        currentSeq: number;
        createdAt: string;
        updatedAt: string;
        cost: {
            spentUsd: number;
            runLimitUsd: number;
        } & {
            [other: string]: unknown;
        };
        endedAt?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    next?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    runs: ({
        contractVersion: 1;
        sessionId: string;
        kind: "unknown" | "chain";
        chain: {
            chainId: string;
            name: string;
            version: number;
        } & {
            [other: string]: unknown;
        };
        project: string;
        owner: {
            developerId: string;
            name: string;
        } & {
            [other: string]: unknown;
        };
        status: "unknown" | "failed" | "timed_out" | "waiting" | "paused" | "cancelled" | "running" | "succeeded";
        currentSeq: number;
        createdAt: string;
        updatedAt: string;
        cost: {
            spentUsd: number;
            runLimitUsd: number;
        } & {
            [other: string]: unknown;
        };
        endedAt?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    next?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export type ChainRunViewReader = z.output<typeof ChainRunViewReaderSchema>;
