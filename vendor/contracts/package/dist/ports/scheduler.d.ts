import type { JsonObject } from "./json.js";
/** The most schedules one company may hold through this port per kind (an adapter may hold fewer). A guard against a loop, not a product limit. */
export declare const SCHEDULER_MAX_PER_COMPANY = 10000;
export type ScheduleWhen = {
    kind: "cron";
    cron: string;
    timezone: string;
} | {
    kind: "every";
    minutes: number;
};
export interface ScheduleEntry {
    companyId: string;
    /** Names the schedule within its company: letters, digits, `-` and `_`, 1 to 64 characters. */
    scheduleId: string;
    when: ScheduleWhen;
    enabled: boolean;
    /**
     * What the handler is given back, in the core's words (`nightly`, `chain`). Plain data that names ids only: a schedule is stored by an
     * outside system and listed in its console, so it never holds a secret or a person's text.
     */
    target: {
        kind: string;
        ref: JsonObject;
    };
    /** The most a fire may be late and still be delivered (seconds). Past it the scheduler drops the fire. Default: one hour. */
    maxLateSeconds?: number;
    description?: string;
}
/** One fire. */
export interface DueSchedule {
    companyId: string;
    scheduleId: string;
    /** The time the rule meant (an ISO instant), not the time it was delivered. */
    scheduledAt: string;
    /** The same for every delivery of one fire (a retry, a restart): a hash of the company, the schedule and `scheduledAt`. */
    slotId: string;
    /** 1 for the first delivery of this fire. */
    attempt: number;
    target: ScheduleEntry["target"];
}
export interface SchedulerCapabilities {
    /** Time zones a cron may name (IANA names), or "any" when the adapter converts every zone. */
    timezones: readonly string[] | "any";
    /** The shortest interval, in minutes, that `every` accepts. */
    minEveryMinutes: number;
    /** A fire that was missed (the process was down) is delivered once, late, within `maxLateSeconds` (otherwise it is dropped). */
    deliversMissed: boolean;
}
export type SchedulerErrorCode = 
/** The rule or the id is not one this adapter runs. Never retried. */
"refused"
/** The scheduler could not be reached. Retry later. */
 | "unavailable";
export declare class SchedulerError extends Error {
    readonly code: SchedulerErrorCode;
    constructor(code: SchedulerErrorCode, message: string);
    get retryable(): boolean;
}
export interface ScheduleSubscription {
    stop(): Promise<void>;
}
export interface Scheduler {
    readonly capabilities: SchedulerCapabilities;
    put(spec: ScheduleEntry): Promise<void>;
    remove(companyId: string, scheduleId: string): Promise<boolean>;
    get(companyId: string, scheduleId: string): Promise<ScheduleEntry | undefined>;
    /** One handler per scheduler: a second subscription replaces the first. */
    subscribe(handler: (due: DueSchedule) => Promise<void>): ScheduleSubscription;
    close?(): Promise<void> | void;
}
/** Whether an id is one a scheduler may be given. */
export declare const isScheduleId: (value: string) => boolean;
