import { z } from "zod";
import { type PersonRef, type TaskViewAction } from "./task-view-action.js";
/** The closed list of stop codes, by group (Appendix A.2). */
export declare const STOP_CODE_GROUPS: {
    readonly setup: readonly ["SECRET_MISSING", "SERVICE_MISSING", "INSTALL_FAILED", "REPO_ACCESS_LOST", "NETWORK_BLOCKED", "PRIVATE_NETWORK_NEEDED"];
    readonly money: readonly ["COMPANY_LIMIT_REACHED", "AI_NOT_SET_UP"];
    readonly model: readonly ["MODEL_UNAVAILABLE", "MODEL_BAD_ANSWER", "PROVIDER_ERROR", "RATE_LIMITED"];
    readonly checks: readonly ["CHECK_FAILING_NEW", "REVIEW_COULD_NOT_RUN", "CHECKS_COULD_NOT_RUN"];
    readonly pull_request: readonly ["CI_FAILING_AFTER_FIXES", "MERGE_CONFLICT", "BRANCH_PROTECTED", "CI_AWAITING_APPROVAL"];
    readonly people: readonly ["ACCOUNT_NOT_LINKED", "NOT_ALLOWED"];
    readonly time: readonly ["NO_PROGRESS"];
    readonly last_resort: readonly ["PLATFORM_ERROR"];
};
export type StopGroup = keyof typeof STOP_CODE_GROUPS;
export type StopCode = (typeof STOP_CODE_GROUPS)[StopGroup][number];
export declare const STOP_CODES: [StopCode, ...StopCode[]];
export declare const StopCodeSchema: z.ZodEnum<{
    RATE_LIMITED: "RATE_LIMITED";
    SECRET_MISSING: "SECRET_MISSING";
    SERVICE_MISSING: "SERVICE_MISSING";
    INSTALL_FAILED: "INSTALL_FAILED";
    REPO_ACCESS_LOST: "REPO_ACCESS_LOST";
    NETWORK_BLOCKED: "NETWORK_BLOCKED";
    PRIVATE_NETWORK_NEEDED: "PRIVATE_NETWORK_NEEDED";
    COMPANY_LIMIT_REACHED: "COMPANY_LIMIT_REACHED";
    AI_NOT_SET_UP: "AI_NOT_SET_UP";
    MODEL_UNAVAILABLE: "MODEL_UNAVAILABLE";
    MODEL_BAD_ANSWER: "MODEL_BAD_ANSWER";
    PROVIDER_ERROR: "PROVIDER_ERROR";
    CHECK_FAILING_NEW: "CHECK_FAILING_NEW";
    REVIEW_COULD_NOT_RUN: "REVIEW_COULD_NOT_RUN";
    CHECKS_COULD_NOT_RUN: "CHECKS_COULD_NOT_RUN";
    CI_FAILING_AFTER_FIXES: "CI_FAILING_AFTER_FIXES";
    MERGE_CONFLICT: "MERGE_CONFLICT";
    BRANCH_PROTECTED: "BRANCH_PROTECTED";
    CI_AWAITING_APPROVAL: "CI_AWAITING_APPROVAL";
    ACCOUNT_NOT_LINKED: "ACCOUNT_NOT_LINKED";
    NOT_ALLOWED: "NOT_ALLOWED";
    NO_PROGRESS: "NO_PROGRESS";
    PLATFORM_ERROR: "PLATFORM_ERROR";
}>;
/**
 * Who can fix a stop, as a role (the view turns it into "you" for the reader who holds it): the person who asked (`requester`), a company `admin`, the company `owner`, Rovara itself
 * (`rovara`: retries first) or someone outside Rovara (`outside`: GitHub, a CI owner).
 */
export declare const STOP_FIXERS: readonly ["requester", "admin", "owner", "rovara", "outside"];
export type StopFixer = (typeof STOP_FIXERS)[number];
export declare const StopFixerSchema: z.ZodEnum<{
    rovara: "rovara";
    owner: "owner";
    admin: "admin";
    requester: "requester";
    outside: "outside";
}>;
/** Who fixes each group, first to act first (Appendix A.2's Fixer column). */
export declare const STOP_GROUP_FIXERS: Readonly<Record<StopGroup, readonly [StopFixer, ...StopFixer[]]>>;
/** The group a stop code belongs to. */
export declare function stopGroupOf(code: StopCode): StopGroup;
/** Parameters a stop is raised with (the words table renders the cause from the code and these). Flat values only. */
export type StopParams = Record<string, string | number | boolean>;
export declare const StopParamsSchema: z.ZodType<StopParams, unknown>;
/** A typed stop as a view carries it. `action` is always present (P2: the action never dies with its decoration). */
export type TypedStop = {
    code: StopCode;
    params: StopParams;
    cause: string;
    fixer: StopFixer;
    action: TaskViewAction;
    evidence?: string | undefined;
    attempts?: number | undefined;
    /** Only on `PLATFORM_ERROR`: the ref support looks up. */
    incidentRef?: string | undefined;
    /** The stop in a few words for a pill or a list row ("a check still fails"): Code's fixed phrase for the code (`stopShortWords`), beside the long `cause`. */
    short?: string | undefined;
    /** What Rovara tried before it stopped, one fixed line each ("Rovara tried 3 times."): only where the record holds the attempts. Absent otherwise: never a made-up line. */
    tried?: string[] | undefined;
};
/** Tolerant: a code this reader does not know reads as `PLATFORM_ERROR` (the cause and the action, written by Code, are kept); malformed parameters read as none. */
export declare const TypedStopSchema: z.ZodType<TypedStop, unknown>;
/** Raised at the source by the worker, the gateway and the broker. The code is fixed at construction; nothing downstream rewrites it. */
export declare class StopError extends Error {
    readonly code: StopCode;
    readonly params: StopParams;
    constructor(code: StopCode, params?: StopParams, options?: {
        cause?: unknown;
    });
}
/** The planned gates (Appendix A.3). */
export declare const WAIT_CODES: readonly ["PLAN_APPROVAL", "QUESTION", "REVIEW_FINDINGS", "RISK_ACCEPT", "TASK_LIMIT_REACHED", "READY_TO_MERGE", "TEAMMATE_REVIEW", "CI_RUNNING", "QUEUED_CAPACITY"];
export type WaitCode = (typeof WAIT_CODES)[number];
export declare const WaitCodeSchema: z.ZodEnum<{
    PLAN_APPROVAL: "PLAN_APPROVAL";
    QUESTION: "QUESTION";
    REVIEW_FINDINGS: "REVIEW_FINDINGS";
    RISK_ACCEPT: "RISK_ACCEPT";
    TASK_LIMIT_REACHED: "TASK_LIMIT_REACHED";
    READY_TO_MERGE: "READY_TO_MERGE";
    TEAMMATE_REVIEW: "TEAMMATE_REVIEW";
    CI_RUNNING: "CI_RUNNING";
    QUEUED_CAPACITY: "QUEUED_CAPACITY";
}>;
/** One question a person is asked at a QUESTION gate: its words, the options to pick from (two to four) and the one Rovara recommends. */
export type TaskWaitQuestion = {
    id: string;
    text: string;
    options?: Array<{
        id: string;
        label: string;
    }> | undefined;
    recommended?: string | undefined;
};
/** A planned gate and whose it is: a person, or a role ("an admin", "GitHub reviewers", "CI"). */
export type TaskWait = {
    code: WaitCode;
    who?: PersonRef | undefined;
    role?: string | undefined;
    since?: string | undefined; /** Only at the QUESTION gate: the open questions, with their options. */
    questions?: TaskWaitQuestion[] | undefined;
};
export declare const TaskWaitSchema: z.ZodType<TaskWait, unknown>;
