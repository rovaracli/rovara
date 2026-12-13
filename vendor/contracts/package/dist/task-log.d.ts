import { z } from "zod";
/** The kinds of entry, closed: a new kind is a contract change. */
export declare const TASK_LOG_KINDS: readonly ["status", "plan_summary", "question", "answer", "approval", "pr", "reminder", "design_first"];
export type TaskLogKind = (typeof TASK_LOG_KINDS)[number];
/** Where an answer or an approval was given. */
export declare const TASK_LOG_SURFACES: readonly ["web", "slack", "linear", "jira", "github", "cli", "mcp"];
export declare const TaskLogSurfaceSchema: z.ZodEnum<{
    slack: "slack";
    github: "github";
    jira: "jira";
    linear: "linear";
    mcp: "mcp";
    web: "web";
    cli: "cli";
}>;
export type TaskLogSurface = z.infer<typeof TaskLogSurfaceSchema>;
/** How a surface is named in a sentence: "Ana Ruiz, in Slack". */
export declare const TASK_LOG_SURFACE_WORDS: Readonly<Record<TaskLogSurface, string>>;
/** The most entries a task's log holds and a reader reads. */
export declare const TASK_LOG_ENTRIES_MAX = 200;
/** The most characters of a question or an answer in the log (design B2). */
export declare const TASK_LOG_TEXT_MAX = 500;
export declare const TASK_LOG_PLAN_LINES_MAX = 5;
export declare const TASK_LOG_PLAN_LINE_MAX = 200;
export declare const TASK_LOG_PLAN_NEEDED_MAX = 300;
export declare const TASK_LOG_PERSON_MAX = 80;
export declare const TASK_LOG_CHOICES_MAX = 4;
export declare const TASK_LOG_PULL_REQUESTS_MAX = 5;
/** An entry's key: made from what happened (a moment, a question, a request id), so the same event is the same entry. */
export declare const TaskLogEntryKeySchema: z.ZodString;
export declare const TaskLogEntrySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"status">;
    moment: z.ZodEnum<{
        merged: "merged";
        started: "started";
        closed: "closed";
        plan_ready: "plan_ready";
        pr_opened: "pr_opened";
    }>;
    key: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"plan_summary">;
    revision: z.ZodNumber;
    needed: z.ZodString;
    lines: z.ZodArray<z.ZodString>;
    risk: z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>;
    estimate: z.ZodOptional<z.ZodString>;
    card: z.ZodOptional<z.ZodObject<{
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
    adminWait: z.ZodOptional<z.ZodLiteral<true>>;
    key: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"question">;
    questionId: z.ZodString;
    round: z.ZodNumber;
    text: z.ZodString;
    choices: z.ZodOptional<z.ZodArray<z.ZodString>>;
    key: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"answer">;
    questionId: z.ZodString;
    round: z.ZodNumber;
    text: z.ZodString;
    by: z.ZodString;
    surface: z.ZodEnum<{
        slack: "slack";
        github: "github";
        jira: "jira";
        linear: "linear";
        mcp: "mcp";
        web: "web";
        cli: "cli";
    }>;
    key: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"approval">;
    what: z.ZodEnum<{
        plan: "plan";
        pull_request: "pull_request";
        design: "design";
        requirements: "requirements";
    }>;
    outcome: z.ZodEnum<{
        approved: "approved";
        rejected: "rejected";
        changes_requested: "changes_requested";
    }>;
    code: z.ZodOptional<z.ZodString>;
    revision: z.ZodOptional<z.ZodNumber>;
    by: z.ZodString;
    surface: z.ZodEnum<{
        slack: "slack";
        github: "github";
        jira: "jira";
        linear: "linear";
        mcp: "mcp";
        web: "web";
        cli: "cli";
    }>;
    key: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"pr">;
    urls: z.ZodArray<z.ZodString>;
    key: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"reminder">;
    what: z.ZodLiteral<"admins">;
    by: z.ZodString;
    surface: z.ZodEnum<{
        slack: "slack";
        github: "github";
        jira: "jira";
        linear: "linear";
        mcp: "mcp";
        web: "web";
        cli: "cli";
    }>;
    key: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"design_first">;
    by: z.ZodString;
    surface: z.ZodEnum<{
        slack: "slack";
        github: "github";
        jira: "jira";
        linear: "linear";
        mcp: "mcp";
        web: "web";
        cli: "cli";
    }>;
    key: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>], "kind">;
export type TaskLogEntry = z.infer<typeof TaskLogEntrySchema>;
export type TaskLogEntryOf<Kind extends TaskLogKind> = Extract<TaskLogEntry, {
    kind: Kind;
}>;
/** The row of one entry in the task's partition (the same layout as the task's other rows: `DEVTASK#<task>`). */
export declare function taskLogKey(taskId: string, entryKey: string): {
    pk: string;
    sk: string;
};
/** The prefix every entry of the task has under its partition. */
export declare const TASK_LOG_SORT_PREFIX = "TASKLOG#";
/**
 * What a reader gets from `GET /v1/app/sessions/<session>/log` (B5): the task's log, oldest first, at most `TASK_LOG_ENTRIES_MAX` entries, each one as it was written (redacted, bounded, one line) and nothing else of the
 * rows (no company, no task id). Who may read it is who may read the task's session (`core/sessions/access.ts`); anyone else gets the missing session's answer.
 */
export declare const TaskLogViewSchema: z.ZodObject<{
    entries: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"status">;
        moment: z.ZodEnum<{
            merged: "merged";
            started: "started";
            closed: "closed";
            plan_ready: "plan_ready";
            pr_opened: "pr_opened";
        }>;
        key: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"plan_summary">;
        revision: z.ZodNumber;
        needed: z.ZodString;
        lines: z.ZodArray<z.ZodString>;
        risk: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        estimate: z.ZodOptional<z.ZodString>;
        card: z.ZodOptional<z.ZodObject<{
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
        adminWait: z.ZodOptional<z.ZodLiteral<true>>;
        key: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"question">;
        questionId: z.ZodString;
        round: z.ZodNumber;
        text: z.ZodString;
        choices: z.ZodOptional<z.ZodArray<z.ZodString>>;
        key: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"answer">;
        questionId: z.ZodString;
        round: z.ZodNumber;
        text: z.ZodString;
        by: z.ZodString;
        surface: z.ZodEnum<{
            slack: "slack";
            github: "github";
            jira: "jira";
            linear: "linear";
            mcp: "mcp";
            web: "web";
            cli: "cli";
        }>;
        key: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"approval">;
        what: z.ZodEnum<{
            plan: "plan";
            pull_request: "pull_request";
            design: "design";
            requirements: "requirements";
        }>;
        outcome: z.ZodEnum<{
            approved: "approved";
            rejected: "rejected";
            changes_requested: "changes_requested";
        }>;
        code: z.ZodOptional<z.ZodString>;
        revision: z.ZodOptional<z.ZodNumber>;
        by: z.ZodString;
        surface: z.ZodEnum<{
            slack: "slack";
            github: "github";
            jira: "jira";
            linear: "linear";
            mcp: "mcp";
            web: "web";
            cli: "cli";
        }>;
        key: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"pr">;
        urls: z.ZodArray<z.ZodString>;
        key: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"reminder">;
        what: z.ZodLiteral<"admins">;
        by: z.ZodString;
        surface: z.ZodEnum<{
            slack: "slack";
            github: "github";
            jira: "jira";
            linear: "linear";
            mcp: "mcp";
            web: "web";
            cli: "cli";
        }>;
        key: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"design_first">;
        by: z.ZodString;
        surface: z.ZodEnum<{
            slack: "slack";
            github: "github";
            jira: "jira";
            linear: "linear";
            mcp: "mcp";
            web: "web";
            cli: "cli";
        }>;
        key: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>], "kind">>;
}, z.core.$strict>;
export type TaskLogView = z.infer<typeof TaskLogViewSchema>;
