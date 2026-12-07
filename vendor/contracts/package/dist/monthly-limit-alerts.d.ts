/** The share of the monthly limit at which each alert is written, and the level word the alert's key carries. */
export declare const MONTHLY_ALERT_LEVELS: readonly [Readonly<{
    level: "80";
    ratio: 0.8;
}>, Readonly<{
    level: "100";
    ratio: 1;
}>];
export type MonthlyAlertLevel = (typeof MONTHLY_ALERT_LEVELS)[number]["level"];
/** The month an instant belongs to, in UTC ("2026-12"): the month the gateway's monthly counters turn over on. */
export declare const monthOf: (at: Date) => string;
/** The one-per-month key of an alert: written with a condition that the key is absent, so a second pass over the same crossing writes nothing. */
export declare const monthlyAlertKey: (companyId: string, month: string, level: MonthlyAlertLevel) => string;
/**
 * The alerts a company's spend has earned this month and not yet been told: every level whose share of the limit is reached (at or above it) and whose key is not in `sent`. A limit of nothing or less has no alerts (no limit is
 * no month to run out of). A jump past both levels earns both, each once; a level already sent is never earned again, however many times the spend is read.
 */
export declare function monthlyAlertsDue(input: {
    spentMicros: number;
    limitMicros: number;
    sent: ReadonlySet<MonthlyAlertLevel> | readonly MonthlyAlertLevel[];
}): MonthlyAlertLevel[];
export interface MonthlyForecast {
    /** What is spent each day so far this month, in micro-dollars (the rate the forecast carries forward). */
    dailyRateMicros: number;
    /** The days of the month still to come. */
    daysLeft: number;
    /** Spent so far plus the rate times the days left: where the month ends if nothing changes. */
    projectedMicros: number;
    /** The day the limit is reached at this rate ("2026-12-19"), when that is before the month ends; today when it is already reached; none otherwise. */
    runsOutOn?: string;
}
/**
 * The month's forecast (decision 6): the spend rate (spent over the days of the month gone, at least one day so the first hours of a month do not read as a runaway) times the days left in the month, added to what is spent.
 * `limitMicros` is optional: without it there is no run-out date. Undefined when the spend is not a figure.
 */
export declare function monthlyForecast(input: {
    spentMicros: number;
    now: Date;
    limitMicros?: number | undefined;
}): MonthlyForecast | undefined;
