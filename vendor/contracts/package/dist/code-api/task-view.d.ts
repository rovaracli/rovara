import { z } from "zod";
/** The six status words, in the order of the precedence (first match wins): Done, Stopped, Needs you, Waiting on someone, Queued, Working. */
export declare const TASK_VIEW_STATUS_KEYS: readonly ["queued", "working", "needs_you", "waiting", "done", "stopped"];
/** The five stages a task is at. */
export declare const TASK_VIEW_STAGE_KEYS: readonly ["plan", "build", "proof", "pull_request", "done"];
/** Whose move it is. */
export declare const TASK_VIEW_MOVE_KEYS: readonly ["you", "person", "role", "rovara", "nobody"];
export declare const TASK_VIEW_OUTCOME_KEYS: readonly ["merged", "answered", "closed"];
/** The stop codes Code raises today and the planned gates it waits on (a newer Code may add one: read `stop.code` and `wait.code` as strings). */
export declare const TASK_VIEW_STOP_CODES: readonly ["SECRET_MISSING", "INSTALL_FAILED", "COMPANY_LIMIT_REACHED", "AI_NOT_SET_UP", "MODEL_UNAVAILABLE", "MODEL_BAD_ANSWER", "PROVIDER_ERROR", "RATE_LIMITED", "CHECK_FAILING_NEW", "REVIEW_COULD_NOT_RUN", "CHECKS_COULD_NOT_RUN", "CI_FAILING_AFTER_FIXES", "MERGE_CONFLICT", "BRANCH_PROTECTED", "CI_AWAITING_APPROVAL", "ACCOUNT_NOT_LINKED", "NOT_ALLOWED", "NO_PROGRESS", "PLATFORM_ERROR"];
export declare const TASK_VIEW_WAIT_CODES: readonly ["PLAN_APPROVAL", "QUESTION", "REVIEW_FINDINGS", "RISK_ACCEPT", "TASK_LIMIT_REACHED", "READY_TO_MERGE", "TEAMMATE_REVIEW", "CI_RUNNING", "CHECKS_FAILING", "QUEUED_CAPACITY"];
/** One button: its id (the id the one action door takes: `POST /v1/dev/tasks/{taskId}/actions/{actionId}`), its label, whether THIS reader may press it and why not, and the confirm sentence when the press needs one. */
export declare const TaskViewActionWireSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$loose>;
/** A stop: an unplanned failure, typed where it happened. `action` is always present (it may be turned off, with `whyNot`, for a reader who cannot fix it). */
export declare const TaskViewStopWireSchema: z.ZodObject<{
    code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    params: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
    cause: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    fixer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    action: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    evidence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    attempts: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    incidentRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    short: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    tried: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
}, z.core.$loose>;
/** A planned gate (Needs you for the reader who can act, Waiting on someone for everyone else): never a stop. */
/** One question at a QUESTION gate: its words, the options (two to four) and the recommended option id. */
export declare const TaskViewWaitQuestionWireSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    recommended: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$loose>;
export declare const TaskViewWaitWireSchema: z.ZodObject<{
    code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    who: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    since: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    questions: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        recommended: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
}, z.core.$loose>;
export declare const TaskViewMoveWireSchema: z.ZodObject<{
    who: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    person: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$loose>;
/** What a work-list row carries of the view: the core, with the task's id and version. The row and the task page read the same status and headline. */
export declare const TaskRowViewWireSchema: z.ZodObject<{
    stage: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    outcome: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    headline: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    move: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        who: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        person: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    action: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    secondary: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    stop: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        params: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
        cause: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        fixer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        action: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        evidence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        attempts: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        incidentRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        short: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        tried: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
    }, z.core.$loose>>>;
    wait: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        who: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        since: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        questions: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            recommended: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
    }, z.core.$loose>>>;
    firstStepStarted: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    starting: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    queue: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        place: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        words: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    adminWait: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        words: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        admins: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
        moreAdmins: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        adminsLine: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        taskLink: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        lastRemindedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    version: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
}, z.core.$loose>;
export type TaskRowViewWire = z.infer<typeof TaskRowViewWireSchema>;
/** The full view: the core and what the task record holds. `version` is the workflow's revision; trust the `ETag`, not the number, to know whether anything changed. */
export declare const TaskViewWireSchema: z.ZodObject<{
    proof: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        level: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        requirements: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
        checks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
        pictures: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
        notChecked: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
        candidate: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
        summary: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            counts: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                total: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                proven: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                notProven: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                couldNotCheck: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                failed: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            }, z.core.$loose>>>;
            changed: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            safe: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            tone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
    }, z.core.$loose>>>;
    cost: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        spentUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        limitUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        estimate: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
        bySource: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            source: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            usd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        }, z.core.$loose>>>>;
    }, z.core.$loose>>>;
    needs: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        actionId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        actionLabel: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        questionId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    approvedBy: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        by: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        at: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    deciders: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    mergeApproval: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        couldNotCheck: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        notProvenCount: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        failed: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            required: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            value: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        }, z.core.$loose>>>>;
        askToFix: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
    }, z.core.$loose>>>;
    prs: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        repo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        url: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        number: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        checks: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    proofHere: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    updatedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    canMessage: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canAsk: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    growthFindings: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        level: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        mustFix: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        items: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            review: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
    }, z.core.$loose>>>;
    card: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        asked: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        willDo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        requirements: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            proof: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            how: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            baseExpectation: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            countsWith: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            noCheck: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            subs: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>>;
        requirementsMore: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        requirementsTotal: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        files: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
        filesMore: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        wontTouch: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
        notInPlan: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
        risk: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            word: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        limitUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        cost: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            lowUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            highUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        }, z.core.$loose>>>;
        minutes: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            low: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            high: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        }, z.core.$loose>>>;
        rows: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            changes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            wontTouch: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            risk: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            cost: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        planCheck: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            lines: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                blocking: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            }, z.core.$loose>>>>;
            ranAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        nextStep: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        characters: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        fullCharacters: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        tooBig: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        approval: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            waitingOn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            canApprove: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            approveOffered: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                required: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                value: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                max: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    value: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    selected: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                }, z.core.$loose>>>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>;
    }, z.core.$loose>>>;
    cardUnavailable: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    steps: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        job: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        model: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    stage: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    outcome: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    headline: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    move: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        who: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        person: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    action: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    secondary: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
    stop: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        params: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
        cause: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        fixer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        action: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        evidence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        attempts: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        incidentRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        short: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        tried: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
    }, z.core.$loose>>>;
    wait: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        who: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        since: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        questions: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            recommended: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
    }, z.core.$loose>>>;
    firstStepStarted: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    starting: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    queue: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        place: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        words: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    adminWait: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        words: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        admins: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
        moreAdmins: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        adminsLine: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        taskLink: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        lastRemindedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    version: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    project: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    source: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        link: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        requestedBy: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
    }, z.core.$loose>>>;
    asked: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$loose>;
export type TaskViewWire = z.infer<typeof TaskViewWireSchema>;
/** `GET /v1/dev/tasks/{taskId}/view`: `{ view }`, or a `304` with no body when `If-None-Match` names the view's `ETag`. */
export declare const TaskViewReadSchema: z.ZodObject<{
    view: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        proof: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            level: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            requirements: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
            checks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
            pictures: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
            notChecked: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
            candidate: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
            summary: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                counts: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                    total: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    proven: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    notProven: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    couldNotCheck: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    failed: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                }, z.core.$loose>>>;
                changed: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                safe: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                tone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
        }, z.core.$loose>>>;
        cost: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            spentUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            limitUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            estimate: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
            bySource: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                source: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                usd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>;
        needs: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            actionId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            actionLabel: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            questionId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        approvedBy: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            by: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            at: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        deciders: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        mergeApproval: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            couldNotCheck: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            notProvenCount: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            failed: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                required: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                value: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            }, z.core.$loose>>>>;
            askToFix: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
        }, z.core.$loose>>>;
        prs: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            repo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            url: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            number: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            checks: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        proofHere: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        updatedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        canMessage: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        canAsk: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        growthFindings: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            level: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            mustFix: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            items: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                review: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>;
        card: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            asked: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            willDo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            requirements: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                proof: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                how: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                baseExpectation: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                countsWith: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                noCheck: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                subs: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
            }, z.core.$loose>>>>;
            requirementsMore: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            requirementsTotal: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            files: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            filesMore: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            wontTouch: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            notInPlan: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            risk: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                word: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            limitUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            cost: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                lowUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                highUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            }, z.core.$loose>>>;
            minutes: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                low: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                high: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            }, z.core.$loose>>>;
            rows: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                changes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                wontTouch: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                risk: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                cost: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            planCheck: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                lines: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    blocking: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                }, z.core.$loose>>>>;
                ranAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            nextStep: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            characters: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            fullCharacters: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            tooBig: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            approval: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                waitingOn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                canApprove: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                approveOffered: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    required: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    value: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    max: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                        value: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        selected: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    }, z.core.$loose>>>>;
                }, z.core.$loose>>>>;
            }, z.core.$loose>>>;
        }, z.core.$loose>>>;
        cardUnavailable: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        steps: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            job: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            model: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        stage: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        status: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        outcome: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        headline: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        move: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            who: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            person: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        action: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        secondary: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        stop: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            params: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            cause: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            fixer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            action: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            evidence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            attempts: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            incidentRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            short: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            tried: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
        }, z.core.$loose>>>;
        wait: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            who: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            since: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            questions: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                recommended: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>;
        firstStepStarted: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        starting: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        queue: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            place: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            words: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        adminWait: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            words: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            admins: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            moreAdmins: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            adminsLine: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            taskLink: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            lastRemindedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        version: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        project: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        source: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            link: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            requestedBy: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
        }, z.core.$loose>>>;
        asked: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type TaskViewRead = z.infer<typeof TaskViewReadSchema>;
/** The example answer of the view route (a stopped task whose reader may retry). */
export declare const TASK_VIEW_EXAMPLE: {
    readonly view: {
        readonly id: "11111111-1111-4111-8111-111111111111";
        readonly version: 7;
        readonly project: {
            readonly id: "payments";
            readonly name: "payments";
        };
        readonly source: {
            readonly kind: "web";
            readonly requestedBy: {
                readonly id: "dev-1";
                readonly name: "Ada";
            };
        };
        readonly asked: "Add a retry to the payment webhook";
        readonly title: "Retry the payment webhook";
        readonly stage: "proof";
        readonly status: "stopped";
        readonly headline: "Stopped. The checks couldn't run.";
        readonly move: {
            readonly who: "you";
        };
        readonly action: {
            readonly id: "step.retry";
            readonly label: "Retry";
            readonly allowed: true;
        };
        readonly secondary: readonly [{
            readonly id: "task.close";
            readonly label: "Close the task";
            readonly allowed: true;
        }];
        readonly stop: {
            readonly code: "CHECKS_COULD_NOT_RUN";
            readonly params: {};
            readonly cause: "The checks couldn't run.";
            readonly fixer: "requester";
            readonly action: {
                readonly id: "step.retry";
                readonly label: "Retry";
                readonly allowed: true;
            };
        };
        readonly proof: {
            readonly level: "could_not_run";
            readonly requirements: readonly [];
            readonly checks: readonly [];
            readonly pictures: readonly [];
            readonly notChecked: readonly [];
        };
        readonly prs: readonly [];
        readonly proofHere: "";
        readonly updatedAt: "2026-12-10T12:00:00.000Z";
        readonly canMessage: true;
        readonly firstStepStarted: true;
    };
};
/**
 * ONE-PLAN 1210 (Code API 1.46): `POST /v1/dev/tasks/{taskId}/actions/{actionId}`, the ONE action door: a button of the view, pressed. `actionId` is the id of an action the view offered (the registry's own ids, `task-actions.ts`); a link action
 * (one with an `href`) is opened, never posted. Strict. `requestId` is the press (a double press acts once); `version` is the view's `version` the person saw (a task that has moved on since answers 409 with the current `version`; it is REQUIRED for `plan.approve`, `plan.request-changes`, `plan.reject` and `task.merge`, whose press with none is refused 4xx `TASK_ACTION_NEEDS_INPUT`, reason `needs_input`, nothing done);
 * `confirmed` is the person's yes to a move Code held for a confirmation (Code's first answer to such a press is `{ confirm, confirmDigest }`, with nothing done); the yes counts only with that `confirmDigest`
 * (a press that sends `confirmed` without it is answered with the confirm again). `values` is the move's form.
 */
export declare const TaskActionPressRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    version: z.ZodOptional<z.ZodNumber>;
    confirmed: z.ZodOptional<z.ZodLiteral<true>>;
    confirmDigest: z.ZodOptional<z.ZodString>;
    values: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>>>;
}, z.core.$strict>;
export type TaskActionPressRequest = z.infer<typeof TaskActionPressRequestSchema>;
/** The answer of the action door: the task's view as it is now for this reader, `{ confirm }` (a sentence; nothing was done) for a move that waits for the person's yes, or an empty object. */
export declare const TaskActionPressReadSchema: z.ZodObject<{
    view: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        proof: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            level: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            requirements: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
            checks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
            pictures: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
            notChecked: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodUnknown>>>;
            candidate: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
            summary: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                counts: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                    total: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    proven: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    notProven: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    couldNotCheck: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    failed: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                }, z.core.$loose>>>;
                changed: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                safe: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                tone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
        }, z.core.$loose>>>;
        cost: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            spentUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            limitUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            estimate: z.ZodOptional<z.ZodNullable<z.ZodUnknown>>;
            bySource: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                source: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                usd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>;
        needs: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            actionId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            actionLabel: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            questionId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        approvedBy: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            by: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            at: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        deciders: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        mergeApproval: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            couldNotCheck: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            notProvenCount: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            failed: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                required: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                value: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            }, z.core.$loose>>>>;
            askToFix: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
        }, z.core.$loose>>>;
        prs: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            repo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            url: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            number: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            checks: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        proofHere: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        updatedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        canMessage: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        canAsk: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        growthFindings: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            level: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            mustFix: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            items: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                review: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>;
        card: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            asked: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            willDo: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            requirements: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                proof: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                how: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                baseExpectation: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                countsWith: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                noCheck: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                subs: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
            }, z.core.$loose>>>>;
            requirementsMore: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            requirementsTotal: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            files: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            filesMore: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            wontTouch: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            notInPlan: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            risk: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                word: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            limitUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            cost: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                lowUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                highUsd: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            }, z.core.$loose>>>;
            minutes: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                low: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                high: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            }, z.core.$loose>>>;
            rows: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                changes: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                wontTouch: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                risk: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                cost: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            planCheck: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                lines: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    blocking: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                }, z.core.$loose>>>>;
                ranAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            nextStep: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            characters: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            fullCharacters: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            tooBig: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            approval: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                state: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                waitingOn: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                canApprove: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                approveOffered: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    required: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    value: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    max: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    min: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                        value: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                        selected: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    }, z.core.$loose>>>>;
                }, z.core.$loose>>>>;
            }, z.core.$loose>>>;
        }, z.core.$loose>>>;
        cardUnavailable: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        steps: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            job: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            model: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        stage: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        status: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        outcome: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        headline: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        move: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            who: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            person: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        action: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        secondary: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
            title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>>;
        stop: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            params: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
            cause: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            fixer: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            action: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            evidence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            attempts: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            incidentRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            short: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            tried: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
        }, z.core.$loose>>>;
        wait: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            who: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
            role: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            since: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            questions: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                options: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
                    id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$loose>>>>;
                recommended: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>>;
        firstStepStarted: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        starting: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        queue: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            place: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            words: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        adminWait: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            words: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            admins: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            moreAdmins: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            adminsLine: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            taskLink: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            lastRemindedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        version: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        project: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        source: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            link: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            requestedBy: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                name: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            }, z.core.$loose>>>;
        }, z.core.$loose>>>;
        asked: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    confirmDigest: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    confirmLines: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        lines: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
        button: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        danger: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    }, z.core.$loose>>>;
    fields: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>>;
}, z.core.$loose>;
export type TaskActionPressRead = z.infer<typeof TaskActionPressReadSchema>;
/** The example press of the action door, and its answer (the view of the example, after the retry). */
export declare const TASK_ACTION_PRESS_EXAMPLE: {
    readonly request: {
        readonly requestId: "33333333-3333-4333-8333-333333333333";
        readonly version: 7;
    };
    readonly response: {
        readonly view: {
            readonly version: 8;
            readonly status: "working";
            readonly headline: "Rovara is working on it.";
            readonly move: {
                readonly who: "rovara";
            };
            readonly action: null;
            readonly secondary: readonly [];
            readonly stop: null;
            readonly id: "11111111-1111-4111-8111-111111111111";
            readonly project: {
                readonly id: "payments";
                readonly name: "payments";
            };
            readonly source: {
                readonly kind: "web";
                readonly requestedBy: {
                    readonly id: "dev-1";
                    readonly name: "Ada";
                };
            };
            readonly asked: "Add a retry to the payment webhook";
            readonly title: "Retry the payment webhook";
            readonly stage: "proof";
            readonly proof: {
                readonly level: "could_not_run";
                readonly requirements: readonly [];
                readonly checks: readonly [];
                readonly pictures: readonly [];
                readonly notChecked: readonly [];
            };
            readonly prs: readonly [];
            readonly proofHere: "";
            readonly updatedAt: "2026-12-10T12:00:00.000Z";
            readonly canMessage: true;
            readonly firstStepStarted: true;
        };
    };
    readonly stale: {
        readonly error: {
            readonly code: "TASK_ACTION_STALE";
            readonly message: "This task has moved on. Refresh to see where it stands.";
            readonly reason: "stale";
            readonly writes: "none";
            readonly version: 8;
        };
    };
};
