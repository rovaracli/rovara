import { z } from "zod";
export declare const TRIGGER_DEFAULT_MAX_RUNS_PER_HOUR = 30;
export declare const TRIGGER_MAX_RUNS_PER_HOUR = 60;
export declare const ORG_MAX_AUTONOMOUS_RUNS_PER_DAY = 500;
export declare const MAX_TRIGGERS_PER_TARGET = 10;
export declare const SCHEDULE_INTERVAL_MINUTES: readonly [15, 30, 60, 120, 240, 360, 720, 1440];
export declare const SCHEDULE_MISSED_GRACE_MINUTES = 30;
export declare const TRIGGER_ACTIVITY_TTL_DAYS = 30;
/** How long after a trigger started a run for a subject an event on the same subject is skipped, as one the run may have caused. */
export declare const TRIGGER_SUBJECT_GUARD_MINUTES = 30;
export declare const TRIGGER_FILTER_VALUES_MAX = 10;
export declare const TRIGGER_FILTER_VALUE_MAX_CHARS = 100;
/** The EventBridge Scheduler group that holds the schedules of an environment's schedule triggers (Task 26). */
export declare function chainScheduleGroupName(env: string): string;
export declare const EVENT_SOURCES: readonly ["github", "linear", "jira", "pagerduty", "sentry", "datadog", "grafana", "vercel", "cloudwatch"];
export declare const EventSourceSchema: z.ZodEnum<{
    cloudwatch: "cloudwatch";
    sentry: "sentry";
    datadog: "datadog";
    grafana: "grafana";
    vercel: "vercel";
    pagerduty: "pagerduty";
    github: "github";
    jira: "jira";
    linear: "linear";
}>;
export type EventSource = z.infer<typeof EventSourceSchema>;
/** The event types each source can start a trigger on, exactly. */
export declare const EVENT_TYPES: {
    readonly github: readonly ["pull_request.opened", "pull_request.ready_for_review", "issues.opened", "issues.labeled", "issues.assigned", "deployment_status.success", "deployment_status.failure", "workflow_run.completed"];
    readonly linear: readonly ["issue.created"];
    readonly jira: readonly ["issue.created", "issue.labeled", "issue.assigned"];
    readonly pagerduty: readonly ["incident.triggered"];
    readonly sentry: readonly ["issue.created", "alert.triggered"];
    readonly datadog: readonly ["monitor.triggered"];
    readonly grafana: readonly ["alert.firing"];
    readonly vercel: readonly ["deployment.succeeded", "deployment.error"];
    readonly cloudwatch: readonly ["alarm.fired"];
};
/**
 * The filter keys of each event type, by `<source>:<type>` (linear's and sentry's `issue.created` differ). A key narrows which events start the trigger: the event's
 * value for that key must be one of the listed ones. `authorAssociation` takes GitHub's values (`OWNER`, `MEMBER`, `COLLABORATOR`, `CONTRIBUTOR`, `NONE`, ...), so a trigger on a
 * public repository can be limited to people who belong to it.
 */
export declare const EVENT_FILTER_KEYS: Readonly<Record<string, readonly string[]>>;
/** The filter keys an event type takes; none for a type the source does not have. */
export declare function eventFilterKeys(source: string, type: string): readonly string[];
export declare const EventTriggerSpecSchema: z.ZodObject<{
    kind: z.ZodLiteral<"event">;
    source: z.ZodEnum<{
        cloudwatch: "cloudwatch";
        sentry: "sentry";
        datadog: "datadog";
        grafana: "grafana";
        vercel: "vercel";
        pagerduty: "pagerduty";
        github: "github";
        jira: "jira";
        linear: "linear";
    }>;
    type: z.ZodString;
    filter: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>;
}, z.core.$strict>;
export type EventTriggerSpec = z.infer<typeof EventTriggerSpecSchema>;
export declare const WEEKDAYS: readonly ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
export declare const WeekdaySchema: z.ZodEnum<{
    MON: "MON";
    TUE: "TUE";
    WED: "WED";
    THU: "THU";
    FRI: "FRI";
    SAT: "SAT";
    SUN: "SUN";
}>;
export type Weekday = z.infer<typeof WeekdaySchema>;
export declare const ScheduleSpecSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"interval">;
    minutes: z.ZodNumber & z.ZodType<30 | 15 | 60 | 120 | 240 | 360 | 720 | 1440, number, z.core.$ZodTypeInternals<30 | 15 | 60 | 120 | 240 | 360 | 720 | 1440, number>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"daily">;
    at: z.ZodString;
    days: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        MON: "MON";
        TUE: "TUE";
        WED: "WED";
        THU: "THU";
        FRI: "FRI";
        SAT: "SAT";
        SUN: "SUN";
    }>>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"weekly">;
    at: z.ZodString;
    day: z.ZodEnum<{
        MON: "MON";
        TUE: "TUE";
        WED: "WED";
        THU: "THU";
        FRI: "FRI";
        SAT: "SAT";
        SUN: "SUN";
    }>;
}, z.core.$strict>], "kind">;
export type ScheduleSpec = z.infer<typeof ScheduleSpecSchema>;
export declare const TimezoneSchema: z.ZodString;
export declare const MISSED_BEHAVIOURS: readonly ["skip", "run_once"];
export declare const MissedSchema: z.ZodEnum<{
    skip: "skip";
    run_once: "run_once";
}>;
export declare const ScheduleTriggerSpecSchema: z.ZodObject<{
    kind: z.ZodLiteral<"schedule">;
    schedule: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"interval">;
        minutes: z.ZodNumber & z.ZodType<30 | 15 | 60 | 120 | 240 | 360 | 720 | 1440, number, z.core.$ZodTypeInternals<30 | 15 | 60 | 120 | 240 | 360 | 720 | 1440, number>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"daily">;
        at: z.ZodString;
        days: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            MON: "MON";
            TUE: "TUE";
            WED: "WED";
            THU: "THU";
            FRI: "FRI";
            SAT: "SAT";
            SUN: "SUN";
        }>>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"weekly">;
        at: z.ZodString;
        day: z.ZodEnum<{
            MON: "MON";
            TUE: "TUE";
            WED: "WED";
            THU: "THU";
            FRI: "FRI";
            SAT: "SAT";
            SUN: "SUN";
        }>;
    }, z.core.$strict>], "kind">;
    timezone: z.ZodString;
    missed: z.ZodDefault<z.ZodEnum<{
        skip: "skip";
        run_once: "run_once";
    }>>;
}, z.core.$strict>;
export type ScheduleTriggerSpec = z.infer<typeof ScheduleTriggerSpecSchema>;
/** Fires per week: the measure of "more often". A person trigger fires never. */
export declare function triggerScheduleRate(spec: {
    kind: string;
} & Partial<Pick<ScheduleTriggerSpec, "schedule">>): number;
type Spec = {
    kind: string;
} & Partial<Pick<EventTriggerSpec, "filter"> & Pick<ScheduleTriggerSpec, "schedule" | "missed">>;
/**
 * Whether changing a trigger's spec from `before` to `after` lets it start work it did not: a wider event filter, a schedule that fires more often (`triggerScheduleRate`),
 * or a missed run that is no longer skipped. The identity of the spec (its kind, source and type) is a different question, which the routes ask themselves.
 */
export declare function triggerSpecWidens(before: Spec, after: Spec): boolean;
/** The event types that ask for work on a ticket: a label put on it, or an assignment. Only Rovara Code's built-in suggestions use them, and they start work through the intake engine, not as a run. */
export declare const INTAKE_EVENT_TYPES: {
    readonly github: readonly ["issues.labeled", "issues.assigned"];
    readonly jira: readonly ["issue.labeled", "issue.assigned"];
};
/** Whether a spec is one of those. */
export declare function isIntakeEventSpec(spec: {
    kind: string;
    source?: string;
    type?: string;
}): boolean;
/** The filter key that must name what asks for work, for a spec that is an intake event (a trigger without it would start on any label or any assignment). */
export declare function intakeEventRequiredFilter(spec: {
    type: string;
}): "label" | "assignee";
export {};
