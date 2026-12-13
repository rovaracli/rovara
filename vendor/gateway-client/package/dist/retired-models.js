const DAY = /^(\d{4})-(\d{2})-(\d{2})$/u;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** The first moment (ms, UTC) of a `YYYY-MM-DD` day, or undefined when it is not a real day. */
export function retirementDayMs(day) {
    const m = DAY.exec(day);
    if (m === null)
        return undefined;
    const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return new Date(ms).toISOString().slice(0, 10) === day ? ms : undefined;
}
/** "11 December 2026" for `2026-12-11`; the day text itself when it is not a real day. */
export function retirementDayWords(day) {
    const ms = retirementDayMs(day);
    if (ms === undefined)
        return day;
    const d = new Date(ms);
    return `${String(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear())}`;
}
/** Whole days from `nowMs` to the day, rounded up; 0 on and after it. Undefined for a day that is not real. */
export function daysUntilRetirement(day, nowMs) {
    const ms = retirementDayMs(day);
    return ms === undefined ? undefined : Math.max(0, Math.ceil((ms - nowMs) / 86_400_000));
}
/** Whether the provider has switched the model off by `nowMs` (a retiring model is still served until its day). */
export function modelShutDown(row, nowMs) {
    const ms = retirementDayMs(row.on);
    return ms !== undefined && nowMs >= ms;
}
/** The row of a model name among the retired rows an offered-models answer carried (never a prototype key). */
export function retiredRowOf(rows, name) {
    return rows?.find((row) => row.model === name);
}
/** The words for a saved model that is retired or retiring: what happened or will, and the one switch to make. */
export function retiredModelWords(row, nowMs) {
    const when = modelShutDown(row, nowMs) ? `was shut down by its maker on ${retirementDayWords(row.on)}` : `will be shut down by its maker on ${retirementDayWords(row.on)}`;
    return `${row.model} ${when}. Switch to ${row.replacement ?? "another model"} in Company settings, AI and spending.`;
}
