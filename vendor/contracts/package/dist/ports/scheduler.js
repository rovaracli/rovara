/** The most schedules one company may hold through this port per kind (an adapter may hold fewer). A guard against a loop, not a product limit. */
export const SCHEDULER_MAX_PER_COMPANY = 10_000;
export class SchedulerError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = "SchedulerError";
    }
    get retryable() {
        return this.code === "unavailable";
    }
}
const SCHEDULE_ID = /^[A-Za-z0-9_-]{1,64}$/u;
/** Whether an id is one a scheduler may be given. */
export const isScheduleId = (value) => SCHEDULE_ID.test(value);
