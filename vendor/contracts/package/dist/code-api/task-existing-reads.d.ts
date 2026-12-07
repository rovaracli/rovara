import { z } from "zod";
/** `GET /v1/dev/tasks/{taskId}/plan?document=requirements|design|plan&version=n`: one stored version of one plan document. A task with no such document answers `NOT_FOUND`. */
export declare const TaskPlanReadSchema: z.ZodObject<{
    plan: z.ZodOptional<z.ZodObject<{
        taskId: z.ZodOptional<z.ZodString>;
        document: z.ZodOptional<z.ZodString>;
        version: z.ZodOptional<z.ZodNumber>;
        sha256: z.ZodOptional<z.ZodString>;
        approved: z.ZodOptional<z.ZodBoolean>;
        current: z.ZodOptional<z.ZodBoolean>;
        versions: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
        content: z.ZodOptional<z.ZodObject<{
            schemaVersion: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            why: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                author: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            claims: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                evidence: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
                children: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    evidence: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
                    children: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        evidence: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
                    }, z.core.$loose>>>>;
                }, z.core.$loose>>>>;
            }, z.core.$loose>>>>;
            notChanging: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            risks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            decisions: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                claimId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                question: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    consequence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                recommended: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            workBreakdown: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
            checks: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                proposed: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    command: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
                }, z.core.$loose>>>>;
                noneReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                proposalNote: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                proves: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>>;
                alsoRun: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    command: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
                }, z.core.$loose>>>>;
                expectOnBase: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodString>>>;
            }, z.core.$loose>>>;
            e2e: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
            noChangeNeeded: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
            scenarioProves: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>>;
            setupChanges: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
            design: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                approach: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                changes: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    area: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    change: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    why: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                interfaces: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    what: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    change: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                alternatives: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    option: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                risks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    risk: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    mitigation: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                covers: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    requirementId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    how: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
            }, z.core.$loose>>>;
        }, z.core.$loose>>;
        summary: z.ZodOptional<z.ZodObject<{
            scenarios: z.ZodOptional<z.ZodArray<z.ZodUnknown>>;
            checks: z.ZodOptional<z.ZodArray<z.ZodUnknown>>;
            noneReason: z.ZodOptional<z.ZodString>;
            decisions: z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodString>;
                question: z.ZodOptional<z.ZodString>;
                answer: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>>>;
            lines: z.ZodOptional<z.ZodArray<z.ZodString>>;
            findingSentences: z.ZodOptional<z.ZodArray<z.ZodString>>;
            selfCheckLines: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$loose>>;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type TaskPlanRead = z.infer<typeof TaskPlanReadSchema>;
/** `GET /v1/dev/tasks/{taskId}/events?limit=n`: at most 50 lines, oldest first. `kind` is status, progress, tool, message or error today; read it as a string. */
export declare const TaskEventsReadSchema: z.ZodObject<{
    events: z.ZodOptional<z.ZodArray<z.ZodObject<{
        at: z.ZodOptional<z.ZodString>;
        kind: z.ZodOptional<z.ZodString>;
        text: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type TaskEventsRead = z.infer<typeof TaskEventsReadSchema>;
/** `GET /v1/dev/tasks/{taskId}/comments`: the plan comments, oldest first. `anchor` is `claim:<id>`, `decision:<id>`, `check:<id>` or absent (the whole document); `replyTo` names a comment this one answers. */
export declare const TaskCommentsReadSchema: z.ZodObject<{
    comments: z.ZodOptional<z.ZodArray<z.ZodObject<{
        commentId: z.ZodOptional<z.ZodString>;
        document: z.ZodOptional<z.ZodString>;
        author: z.ZodOptional<z.ZodObject<{
            developerId: z.ZodOptional<z.ZodString>;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
        text: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
        rev: z.ZodOptional<z.ZodNumber>;
        resolved: z.ZodOptional<z.ZodBoolean>;
        anchor: z.ZodOptional<z.ZodString>;
        replyTo: z.ZodOptional<z.ZodString>;
        version: z.ZodOptional<z.ZodNumber>;
        kind: z.ZodOptional<z.ZodString>;
        handled: z.ZodOptional<z.ZodObject<{
            outcome: z.ZodOptional<z.ZodString>;
            reason: z.ZodOptional<z.ZodString>;
            version: z.ZodOptional<z.ZodNumber>;
        }, z.core.$loose>>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type TaskCommentsRead = z.infer<typeof TaskCommentsReadSchema>;
/** `POST /v1/dev/tasks/{taskId}/comments` (Code API 1.27): `anchor` is `claim:<id>`, `decision:<id>`, `check:<id>` or absent (the whole document); `replyTo` a comment this one answers; `version` the document version (default: the latest). Strict. */
export declare const TaskCommentCreateRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    document: z.ZodEnum<{
        plan: "plan";
        design: "design";
        requirements: "requirements";
    }>;
    text: z.ZodString;
    anchor: z.ZodOptional<z.ZodString>;
    replyTo: z.ZodOptional<z.ZodString>;
    version: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
/** `POST /v1/dev/tasks/{taskId}/comments/{commentId}/resolve` (Code API 1.27): `resolved: false` opens the comment again. Strict. */
export declare const TaskCommentResolveRequestSchema: z.ZodObject<{
    requestId: z.ZodOptional<z.ZodString>;
    resolved: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
/** `POST /v1/dev/tasks/{taskId}/comments` and `POST .../comments/{commentId}/resolve` (Code API 1.27): the comment as the list shows it. */
export declare const TaskCommentWriteReadSchema: z.ZodObject<{
    comment: z.ZodOptional<z.ZodObject<{
        commentId: z.ZodOptional<z.ZodString>;
        document: z.ZodOptional<z.ZodString>;
        text: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
        resolved: z.ZodOptional<z.ZodBoolean>;
        anchor: z.ZodOptional<z.ZodString>;
        replyTo: z.ZodOptional<z.ZodString>;
        version: z.ZodOptional<z.ZodNumber>;
        kind: z.ZodOptional<z.ZodString>;
        handled: z.ZodOptional<z.ZodObject<{
            outcome: z.ZodOptional<z.ZodString>;
            reason: z.ZodOptional<z.ZodString>;
            version: z.ZodOptional<z.ZodNumber>;
        }, z.core.$loose>>;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type TaskCommentWriteRead = z.infer<typeof TaskCommentWriteReadSchema>;
/** `GET /v1/dev/tasks/{taskId}/diff?repository&number&page`: one page of the files of a pull request the workflow recorded. A file's `patch` is cut at 30,000 characters and absent for a binary file. */
export declare const TaskDiffReadSchema: z.ZodObject<{
    repository: z.ZodOptional<z.ZodString>;
    number: z.ZodOptional<z.ZodNumber>;
    page: z.ZodOptional<z.ZodNumber>;
    files: z.ZodOptional<z.ZodArray<z.ZodObject<{
        path: z.ZodOptional<z.ZodString>;
        additions: z.ZodOptional<z.ZodNumber>;
        deletions: z.ZodOptional<z.ZodNumber>;
        patch: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
    more: z.ZodOptional<z.ZodBoolean>;
}, z.core.$loose>;
export type TaskDiffRead = z.infer<typeof TaskDiffReadSchema>;
/** `GET /v1/dev/tasks/{taskId}/people`: who is on the task and what they may do. `role` and `effectiveRole` are owner, commenter, viewer or denied today; read them as strings. */
export declare const TaskPeopleReadSchema: z.ZodObject<{
    view: z.ZodOptional<z.ZodObject<{
        revision: z.ZodOptional<z.ZodNumber>;
        orphaned: z.ZodOptional<z.ZodBoolean>;
        people: z.ZodOptional<z.ZodArray<z.ZodObject<{
            personId: z.ZodOptional<z.ZodString>;
            name: z.ZodOptional<z.ZodString>;
            role: z.ZodOptional<z.ZodString>;
            you: z.ZodOptional<z.ZodBoolean>;
            effectiveRole: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            method: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>>;
        canManage: z.ZodOptional<z.ZodBoolean>;
        canTakeOwnership: z.ZodOptional<z.ZodBoolean>;
        changesAvailable: z.ZodOptional<z.ZodBoolean>;
        addPeopleUrl: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type TaskPeopleRead = z.infer<typeof TaskPeopleReadSchema>;
/**
 * `GET /v1/dev/tasks/{taskId}/evidence`: the proof index of the task's current code (Cloud's `tasks.evidence.list`): one item per check result, kept-pack check and review, and the failing tests. `kind` is check_result, test_report or
 * review; `verdict` is pass, fail or unknown. `criterionIds` names the claims the approved plan says a check proves, each with its parent claims (and `nc<N>` for a Not changing entry); empty for a project check, a review, or a plan with no `proves`.
 */
export declare const TaskEvidenceListSchema: z.ZodObject<{
    taskId: z.ZodOptional<z.ZodString>;
    items: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodString>;
        sha256: z.ZodOptional<z.ZodString>;
        title: z.ZodOptional<z.ZodString>;
        kind: z.ZodOptional<z.ZodString>;
        verdict: z.ZodOptional<z.ZodString>;
        criterionIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$loose>>>;
    failures: z.ZodOptional<z.ZodArray<z.ZodObject<{
        check: z.ZodOptional<z.ZodString>;
        test: z.ZodOptional<z.ZodString>;
        cause: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
    failuresNotListed: z.ZodOptional<z.ZodNumber>;
    requirements: z.ZodOptional<z.ZodObject<{
        total: z.ZodOptional<z.ZodNumber>;
        proven: z.ZodOptional<z.ZodNumber>;
        results: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodString>;
            result: z.ZodOptional<z.ZodString>;
            basis: z.ZodOptional<z.ZodString>;
            reason: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>>;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type TaskEvidenceList = z.infer<typeof TaskEvidenceListSchema>;
/** One request-free example answer of each (the rows' `example.response`; they parse with the schemas above). */
export declare const TASK_EXISTING_READ_EXAMPLES: {
    readonly plan: {
        readonly plan: {
            readonly taskId: "11111111-1111-4111-8111-111111111111";
            readonly document: "plan";
            readonly version: 2;
            readonly sha256: string;
            readonly approved: false;
            readonly current: true;
            readonly versions: readonly [1, 2];
            readonly content: {
                readonly schemaVersion: 1;
                readonly title: "Add a health check";
                readonly why: readonly [{
                    readonly text: "Operators need to know the service is up.";
                    readonly author: "Rovara";
                }];
                readonly claims: readonly [{
                    readonly id: "1";
                    readonly text: "Add GET /health";
                    readonly children: readonly [{
                        readonly id: "1.1";
                        readonly text: "It answers 200 with the version";
                    }];
                }];
                readonly notChanging: readonly ["The public API"];
                readonly risks: readonly ["A slow check could delay deploys"];
                readonly decisions: readonly [{
                    readonly id: "d1";
                    readonly claimId: "1";
                    readonly question: "Where does it live?";
                    readonly options: readonly [{
                        readonly id: "root";
                        readonly label: "At /health";
                        readonly consequence: "One path";
                    }, {
                        readonly id: "api";
                        readonly label: "At /api/health";
                        readonly consequence: "Behind the API prefix";
                    }];
                    readonly recommended: "root";
                }];
                readonly checks: {
                    readonly proposed: readonly [{
                        readonly id: "unit";
                        readonly label: "Unit tests";
                    }];
                    readonly proves: {
                        readonly unit: readonly ["1", "1.1"];
                    };
                };
            };
            readonly summary: {
                readonly scenarios: readonly [];
                readonly checks: readonly [];
                readonly decisions: readonly [{
                    readonly id: "d1";
                    readonly question: "Where does it live?";
                    readonly answer: "At /health";
                }];
                readonly lines: readonly ["Unit tests"];
                readonly findingSentences: readonly [];
                readonly selfCheckLines: readonly [];
            };
        };
    };
    readonly events: {
        readonly events: readonly [{
            readonly at: "2026-11-15T10:00:00.000Z";
            readonly kind: "status";
            readonly text: "Task started";
        }, {
            readonly at: "2026-11-15T10:04:00.000Z";
            readonly kind: "status";
            readonly text: "Approved: Looks right.";
        }];
    };
    readonly commentWrite: {
        readonly comment: {
            readonly commentId: "22222222-2222-4222-8222-222222222222";
            readonly document: "plan";
            readonly text: "Put the banner above";
            readonly at: "2026-11-15T10:05:00.000Z";
            readonly resolved: false;
            readonly anchor: "claim:1.1";
            readonly version: 1;
            readonly kind: "review";
        };
    };
    readonly comments: {
        readonly comments: readonly [{
            readonly commentId: "22222222-2222-4222-8222-222222222222";
            readonly document: "plan";
            readonly author: {
                readonly developerId: string;
                readonly name: "Maya";
            };
            readonly text: "Put the banner above";
            readonly at: "2026-11-15T10:05:00.000Z";
            readonly rev: 1;
            readonly resolved: false;
            readonly anchor: "claim:1.1";
            readonly version: 1;
            readonly kind: "review";
        }];
    };
    readonly diff: {
        readonly repository: "demo";
        readonly number: 7;
        readonly page: 1;
        readonly files: readonly [{
            readonly path: "src/health.ts";
            readonly additions: 12;
            readonly deletions: 0;
            readonly patch: "@@ -0,0 +1,12 @@\n+export const health = 1;";
        }];
        readonly more: false;
    };
    readonly people: {
        readonly view: {
            readonly revision: 3;
            readonly orphaned: false;
            readonly people: readonly [{
                readonly personId: "33333333-3333-4333-8333-333333333333";
                readonly name: "Maya";
                readonly role: "owner";
                readonly you: true;
                readonly effectiveRole: "owner";
            }];
            readonly canManage: true;
            readonly canTakeOwnership: false;
        };
    };
    readonly evidence: {
        readonly taskId: "11111111-1111-4111-8111-111111111111";
        readonly items: readonly [{
            readonly id: "check:0";
            readonly title: "Unit tests";
            readonly kind: "check_result";
            readonly verdict: "pass";
            readonly criterionIds: readonly [];
        }, {
            readonly id: "review:code";
            readonly title: "Code review";
            readonly kind: "review";
            readonly verdict: "pass";
            readonly criterionIds: readonly [];
        }];
        readonly failures: readonly [];
    };
};
