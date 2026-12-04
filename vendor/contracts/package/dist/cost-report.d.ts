import { z } from "zod";
export declare const COMPANY_REPORT_TASKS_PATH = "/v1/app/org/report/tasks";
export declare const COMPANY_REPORT_FEATURES_PATH = "/v1/app/org/report/features";
/** `POST /v1/app/tasks/{taskId}/feature`. */
export declare const TASK_FEATURE_PATH_PATTERN: RegExp;
export declare const REPORT_PAGE_DEFAULT = 100;
export declare const REPORT_PAGE_MAX = 200;
/** The most task rows one call looks at (rows past this wait for the next call). */
export declare const REPORT_SCAN_MAX = 1000;
/** The most features a company holds (merged ones included): one read of them is one page. */
export declare const REPORT_FEATURES_MAX = 500;
export declare const FEATURE_NAME_MAX = 80;
export declare const REPORT_TITLE_MAX = 120;
export declare const REPORT_PR_LINKS_MAX = 32;
export declare const FeatureIdSchema: z.ZodString;
export type FeatureId = z.infer<typeof FeatureIdSchema>;
/** How a task got its feature, highest rule first: a person moved it, chose it, or confirmed the tracker's suggestion at plan review, then the tracker parent, then inheritance. */
export declare const FEATURE_SOURCES: readonly ["moved", "chosen", "confirmed_at_plan", "tracker", "inherited"];
export declare const FeatureSourceSchema: z.ZodEnum<{
    moved: "moved";
    chosen: "chosen";
    confirmed_at_plan: "confirmed_at_plan";
    tracker: "tracker";
    inherited: "inherited";
}>;
export type FeatureSource = z.infer<typeof FeatureSourceSchema>;
/** Higher wins: a lower rule never replaces a higher one. */
export declare const FEATURE_SOURCE_RANK: Readonly<Record<FeatureSource, number>>;
/** The sources a person's own act makes: only these may replace a source of the same rank. */
export declare const PERSON_FEATURE_SOURCES: readonly FeatureSource[];
/** A feature's name: one line, no control characters, at most `FEATURE_NAME_MAX` characters (checked again, and cleaned, where it is stored). */
export declare const FeatureNameInputSchema: z.ZodString;
export declare const FeatureTrackerLinkSchema: z.ZodObject<{
    tracker: z.ZodString;
    id: z.ZodString;
    url: z.ZodString;
}, z.core.$strict>;
export type FeatureTrackerLink = z.infer<typeof FeatureTrackerLinkSchema>;
/** `open` and `done` are what people set; a feature merged into another is not listed (its tasks read as the other's). */
export declare const FeatureStateSchema: z.ZodEnum<{
    open: "open";
    done: "done";
}>;
export type FeatureState = z.infer<typeof FeatureStateSchema>;
export declare const FeatureViewSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    state: z.ZodEnum<{
        open: "open";
        done: "done";
    }>;
    trackerLink: z.ZodOptional<z.ZodObject<{
        tracker: z.ZodString;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strict>;
export type FeatureView = z.infer<typeof FeatureViewSchema>;
export declare const FeaturesResponseSchema: z.ZodObject<{
    features: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        state: z.ZodEnum<{
            open: "open";
            done: "done";
        }>;
        trackerLink: z.ZodOptional<z.ZodObject<{
            tracker: z.ZodString;
            id: z.ZodString;
            url: z.ZodString;
        }, z.core.$strict>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type FeaturesResponse = z.infer<typeof FeaturesResponseSchema>;
export declare const FeatureResponseSchema: z.ZodObject<{
    feature: z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        state: z.ZodEnum<{
            open: "open";
            done: "done";
        }>;
        trackerLink: z.ZodOptional<z.ZodObject<{
            tracker: z.ZodString;
            id: z.ZodString;
            url: z.ZodString;
        }, z.core.$strict>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type FeatureResponse = z.infer<typeof FeatureResponseSchema>;
export declare const CreateFeatureBodySchema: z.ZodObject<{
    name: z.ZodString;
    trackerLink: z.ZodOptional<z.ZodObject<{
        tracker: z.ZodString;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const RenameFeatureBodySchema: z.ZodObject<{
    name: z.ZodString;
}, z.core.$strict>;
export declare const MergeFeatureBodySchema: z.ZodObject<{
    into: z.ZodString;
}, z.core.$strict>;
export declare const FeatureStateBodySchema: z.ZodObject<{
    state: z.ZodEnum<{
        open: "open";
        done: "done";
    }>;
}, z.core.$strict>;
/** `feature: null` files the task under "No feature" on purpose (no lower rule may then file it elsewhere). */
export declare const TaskFeatureBodySchema: z.ZodObject<{
    feature: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
export type TaskFeatureBody = z.infer<typeof TaskFeatureBodySchema>;
export declare const TaskFeatureResponseSchema: z.ZodObject<{
    task: z.ZodObject<{
        taskId: z.ZodString;
        feature: z.ZodNullable<z.ZodObject<{
            id: z.ZodString;
            source: z.ZodEnum<{
                moved: "moved";
                chosen: "chosen";
                confirmed_at_plan: "confirmed_at_plan";
                tracker: "tracker";
                inherited: "inherited";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TaskFeatureResponse = z.infer<typeof TaskFeatureResponseSchema>;
/** `GET /v1/app/tasks/{taskId}/feature-choices`: the features a plan approver may pick from. The same people may file the task (`POST .../feature`). */
export declare const TASK_FEATURE_CHOICES_PATH_PATTERN: RegExp;
/** The most features one picker lists (open ones, by name). A company with more types the name of the one it wants in the report instead. */
export declare const PLAN_FEATURE_CHOICES_MAX = 50;
export declare const FeatureChoicesResponseSchema: z.ZodObject<{
    features: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>>;
    canCreate: z.ZodBoolean;
}, z.core.$strict>;
export type FeatureChoicesResponse = z.infer<typeof FeatureChoicesResponseSchema>;
/** Where a task started: Linear, Jira, Slack, the web app, an AI tool or the CLI (`tool`), or anything else (an automation, a schedule, a GitHub issue). */
export declare const REPORT_ORIGINS: readonly ["linear", "jira", "slack", "web", "tool", "other"];
export declare const ReportOriginSchema: z.ZodEnum<{
    slack: "slack";
    other: "other";
    tool: "tool";
    jira: "jira";
    linear: "linear";
    web: "web";
}>;
export type ReportOrigin = z.infer<typeof ReportOriginSchema>;
export declare const REPORT_PATHS: readonly ["quick", "full"];
export declare const ReportPathSchema: z.ZodEnum<{
    full: "full";
    quick: "quick";
}>;
/** `failed` is part of the vocabulary for slice A4; version 0 reports open, merged and closed. */
export declare const REPORT_STATES: readonly ["open", "merged", "closed", "failed"];
export declare const ReportStateSchema: z.ZodEnum<{
    failed: "failed";
    open: "open";
    merged: "merged";
    closed: "closed";
}>;
export type ReportState = z.infer<typeof ReportStateSchema>;
/**
 * Code's own task page for one task: `/review/<taskId>/task`. A REFERENCE to follow, not access: the page asks the reader to sign in and checks their access to the task itself, so a row's reference
 * never lets anyone see a task they could not already open. Always the path of the row's own task (no host, query or other page), so a reader can follow it as it stands.
 */
export declare const TASK_PAGE_PATH_PATTERN: RegExp;
export declare const taskPagePath: (taskId: string) => string;
export declare const ReportTaskRowSchema: z.ZodObject<{
    taskId: z.ZodString;
    project: z.ZodString;
    title: z.ZodString;
    origin: z.ZodEnum<{
        slack: "slack";
        other: "other";
        tool: "tool";
        jira: "jira";
        linear: "linear";
        web: "web";
    }>;
    path: z.ZodOptional<z.ZodEnum<{
        full: "full";
        quick: "quick";
    }>>;
    state: z.ZodEnum<{
        failed: "failed";
        open: "open";
        merged: "merged";
        closed: "closed";
    }>;
    taskPage: z.ZodOptional<z.ZodString>;
    feature: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        source: z.ZodEnum<{
            moved: "moved";
            chosen: "chosen";
            confirmed_at_plan: "confirmed_at_plan";
            tracker: "tracker";
            inherited: "inherited";
        }>;
    }, z.core.$strict>>;
    startedAt: z.ZodString;
    firstPrAt: z.ZodOptional<z.ZodString>;
    endedAt: z.ZodOptional<z.ZodString>;
    prsOpened: z.ZodNumber;
    prsMerged: z.ZodNumber;
    prLinks: z.ZodArray<z.ZodString>;
    costMicros: z.ZodNumber;
    currency: z.ZodOptional<z.ZodString>;
    unpricedCalls: z.ZodNumber;
    workingMs: z.ZodOptional<z.ZodNumber>;
    waitingPeopleMs: z.ZodOptional<z.ZodObject<{
        decisionsMs: z.ZodNumber;
        prReviewMs: z.ZodNumber;
    }, z.core.$strict>>;
    waitingSystemMs: z.ZodOptional<z.ZodNumber>;
    sendBacksRovara: z.ZodOptional<z.ZodNumber>;
    sendBacksPeople: z.ZodOptional<z.ZodNumber>;
    timesComplete: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type ReportTaskRow = z.infer<typeof ReportTaskRowSchema>;
export declare const ReportTasksQuerySchema: z.ZodObject<{
    from: z.ZodOptional<z.ZodString>;
    to: z.ZodOptional<z.ZodString>;
    project: z.ZodOptional<z.ZodString>;
    origin: z.ZodOptional<z.ZodEnum<{
        slack: "slack";
        other: "other";
        tool: "tool";
        jira: "jira";
        linear: "linear";
        web: "web";
    }>>;
    state: z.ZodOptional<z.ZodEnum<{
        failed: "failed";
        open: "open";
        merged: "merged";
        closed: "closed";
    }>>;
    path: z.ZodOptional<z.ZodEnum<{
        full: "full";
        quick: "quick";
    }>>;
    limit: z.ZodOptional<z.ZodNumber>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ReportTasksQuery = z.infer<typeof ReportTasksQuerySchema>;
export declare const ReportTasksResponseSchema: z.ZodObject<{
    tasks: z.ZodArray<z.ZodObject<{
        taskId: z.ZodString;
        project: z.ZodString;
        title: z.ZodString;
        origin: z.ZodEnum<{
            slack: "slack";
            other: "other";
            tool: "tool";
            jira: "jira";
            linear: "linear";
            web: "web";
        }>;
        path: z.ZodOptional<z.ZodEnum<{
            full: "full";
            quick: "quick";
        }>>;
        state: z.ZodEnum<{
            failed: "failed";
            open: "open";
            merged: "merged";
            closed: "closed";
        }>;
        taskPage: z.ZodOptional<z.ZodString>;
        feature: z.ZodOptional<z.ZodObject<{
            id: z.ZodString;
            source: z.ZodEnum<{
                moved: "moved";
                chosen: "chosen";
                confirmed_at_plan: "confirmed_at_plan";
                tracker: "tracker";
                inherited: "inherited";
            }>;
        }, z.core.$strict>>;
        startedAt: z.ZodString;
        firstPrAt: z.ZodOptional<z.ZodString>;
        endedAt: z.ZodOptional<z.ZodString>;
        prsOpened: z.ZodNumber;
        prsMerged: z.ZodNumber;
        prLinks: z.ZodArray<z.ZodString>;
        costMicros: z.ZodNumber;
        currency: z.ZodOptional<z.ZodString>;
        unpricedCalls: z.ZodNumber;
        workingMs: z.ZodOptional<z.ZodNumber>;
        waitingPeopleMs: z.ZodOptional<z.ZodObject<{
            decisionsMs: z.ZodNumber;
            prReviewMs: z.ZodNumber;
        }, z.core.$strict>>;
        waitingSystemMs: z.ZodOptional<z.ZodNumber>;
        sendBacksRovara: z.ZodOptional<z.ZodNumber>;
        sendBacksPeople: z.ZodOptional<z.ZodNumber>;
        timesComplete: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    next: z.ZodString;
    hasMore: z.ZodBoolean;
    skipped: z.ZodNumber;
    unreadable: z.ZodNumber;
}, z.core.$strict>;
export type ReportTasksResponse = z.infer<typeof ReportTasksResponseSchema>;
export declare const REPORT_ADMIN_ONLY = "Only an owner or admin of the company can read the cost and time report.";
export declare const FEATURE_ADMIN_ONLY = "Only an owner or admin of the company can change features.";
export declare const FEATURE_NOT_FOUND = "That feature does not exist.";
export declare const FEATURE_NAME_TAKEN = "A feature with that name already exists.";
export declare const FEATURE_LIMIT = "The company has as many features as it can hold. Merge or reuse one.";
export declare const FEATURE_IS_DONE = "That feature is done. Reopen it first.";
export declare const FEATURE_CANNOT_MERGE = "A feature cannot be merged into itself or into one already merged away.";
export declare const FEATURE_CONFLICT = "The feature changed while you were saving. Try again.";
export declare const TASK_FEATURE_NOT_FOUND = "task not found";
export declare const TASK_FEATURE_NEEDS_MAINTAINER = "Only a project maintainer, owner or admin can move a task that already has a feature.";
export declare const REPORT_UNAVAILABLE = "Rovara can't read the report right now. Try again.";
export declare const REPORT_QUERY_REFUSED = "the report query is not valid";
