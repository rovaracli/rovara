export interface RetiredModelRow {
    readonly model: string;
    /** The first day the provider no longer serves the model (UTC midnight, `YYYY-MM-DD`). */
    readonly on: string;
    /** The replacement the provider (or the operator, from the provider's page) named, a model name the gateway offers. */
    readonly replacement?: string | undefined;
}
/** The first moment (ms, UTC) of a `YYYY-MM-DD` day, or undefined when it is not a real day. */
export declare function retirementDayMs(day: string): number | undefined;
/** "11 December 2026" for `2026-12-11`; the day text itself when it is not a real day. */
export declare function retirementDayWords(day: string): string;
/** Whole days from `nowMs` to the day, rounded up; 0 on and after it. Undefined for a day that is not real. */
export declare function daysUntilRetirement(day: string, nowMs: number): number | undefined;
/** Whether the provider has switched the model off by `nowMs` (a retiring model is still served until its day). */
export declare function modelShutDown(row: Pick<RetiredModelRow, "on">, nowMs: number): boolean;
/** The row of a model name among the retired rows an offered-models answer carried (never a prototype key). */
export declare function retiredRowOf(rows: readonly RetiredModelRow[] | undefined, name: string): RetiredModelRow | undefined;
/** The words for a saved model that is retired or retiring: what happened or will, and the one switch to make. */
export declare function retiredModelWords(row: RetiredModelRow, nowMs: number): string;
