// ONE-PLAN 1210 (PLAN.md sections 5.3 and 5.4, Appendix A.2 and A.3): the typed stop and the planned wait.
// A STOP is an unplanned failure: a code from a closed list, its parameters, a plain cause, who can fix it and an action that is always present. It is typed where it happens
// (`throw new StopError(code, params)`) and never rewritten: a later layer may add evidence, never change the code. `PLATFORM_ERROR` is the only catch-all and carries an incident ref.
// A WAIT is a planned gate (approve a plan, answer a question, keep going at the limit, merge, ...): it is never a stop. The same gate is "Needs you" for the person who can act and
// "Waiting on someone" for everyone else. Display contracts, read TOLERANTLY (P4). Pure zod, browser-safe.
import { z } from "zod";
import { PersonRefSchema, TaskViewActionSchema } from "./task-view-action.js";
import { listOf, maybe, shortText } from "./tolerant-read.js";
/** The closed list of stop codes, by group (Appendix A.2). */
export const STOP_CODE_GROUPS = {
    setup: ["SECRET_MISSING", "SERVICE_MISSING", "INSTALL_FAILED", "REPO_ACCESS_LOST", "NETWORK_BLOCKED", "PRIVATE_NETWORK_NEEDED"],
    money: ["COMPANY_LIMIT_REACHED", "AI_NOT_SET_UP"],
    model: ["MODEL_UNAVAILABLE", "MODEL_BAD_ANSWER", "PROVIDER_ERROR", "RATE_LIMITED"],
    checks: ["CHECK_FAILING_NEW", "REVIEW_COULD_NOT_RUN", "CHECKS_COULD_NOT_RUN"],
    pull_request: ["CI_FAILING_AFTER_FIXES", "MERGE_CONFLICT", "BRANCH_PROTECTED", "CI_AWAITING_APPROVAL"],
    people: ["ACCOUNT_NOT_LINKED", "NOT_ALLOWED"],
    time: ["NO_PROGRESS"],
    last_resort: ["PLATFORM_ERROR"],
};
export const STOP_CODES = Object.values(STOP_CODE_GROUPS).flat();
export const StopCodeSchema = z.enum(STOP_CODES);
/**
 * Who can fix a stop, as a role (the view turns it into "you" for the reader who holds it): the person who asked (`requester`), a company `admin`, the company `owner`, Rovara itself
 * (`rovara`: retries first) or someone outside Rovara (`outside`: GitHub, a CI owner).
 */
export const STOP_FIXERS = ["requester", "admin", "owner", "rovara", "outside"];
export const StopFixerSchema = z.enum(STOP_FIXERS);
/** Who fixes each group, first to act first (Appendix A.2's Fixer column). */
export const STOP_GROUP_FIXERS = {
    setup: ["requester", "admin"], money: ["owner", "admin"], model: ["rovara", "admin"], checks: ["rovara", "requester"],
    pull_request: ["requester", "outside"], people: ["requester", "admin"], time: ["rovara"], last_resort: ["rovara"],
};
/** The group a stop code belongs to. */
export function stopGroupOf(code) {
    for (const [group, codes] of Object.entries(STOP_CODE_GROUPS))
        if (codes.includes(code))
            return group;
    return "last_resort";
}
export const StopParamsSchema = z.record(z.string().max(64), z.union([z.string().max(500), z.number(), z.boolean()]));
/** Tolerant: a code this reader does not know reads as `PLATFORM_ERROR` (the cause and the action, written by Code, are kept); malformed parameters read as none. */
export const TypedStopSchema = z.looseObject({
    code: StopCodeSchema.catch("PLATFORM_ERROR"),
    params: StopParamsSchema.catch({}),
    cause: shortText(300),
    fixer: StopFixerSchema.catch("rovara"),
    action: TaskViewActionSchema,
    evidence: maybe(z.string().max(2048)),
    attempts: maybe(z.number().int().nonnegative()),
    incidentRef: maybe(z.string().max(128)),
    short: maybe(shortText(80)),
    tried: listOrAbsent(shortText(160), 6),
});
/** Raised at the source by the worker, the gateway and the broker. The code is fixed at construction; nothing downstream rewrites it. */
export class StopError extends Error {
    code;
    params;
    constructor(code, params = {}, options) {
        super(code, options);
        this.name = "StopError";
        this.code = code;
        this.params = Object.freeze({ ...params });
    }
}
/** The planned gates (Appendix A.3). */
export const WAIT_CODES = ["PLAN_APPROVAL", "QUESTION", "REVIEW_FINDINGS", "RISK_ACCEPT", "TASK_LIMIT_REACHED", "READY_TO_MERGE", "TEAMMATE_REVIEW", "CI_RUNNING", "QUEUED_CAPACITY"];
export const WaitCodeSchema = z.enum(WAIT_CODES);
/** A list that reads as absent (not empty) when it is not there or nothing in it reads: a wait with no questions stays as it was. */
function listOrAbsent(item, max) {
    return z.array(z.unknown()).optional().catch(undefined).transform((values) => {
        if (values === undefined)
            return undefined;
        const kept = listOf(item, max).parse(values);
        return kept.length === 0 ? undefined : kept;
    });
}
const TaskWaitQuestionSchema = z.looseObject({
    id: z.string().min(1).max(128), text: shortText(300),
    options: listOrAbsent(z.looseObject({ id: z.string().min(1).max(128), label: shortText(80) }), 8), recommended: maybe(z.string().max(128)),
});
export const TaskWaitSchema = z.looseObject({
    code: WaitCodeSchema,
    who: maybe(PersonRefSchema),
    role: maybe(shortText(80)),
    since: maybe(z.string().max(64)),
    questions: listOrAbsent(TaskWaitQuestionSchema, 10),
});
