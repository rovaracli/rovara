import { z } from "zod";
/** The pill keys Code serves today (a newer Code may add one: read `pill.key` as a string). */
export declare const STANDING_PILL_KEYS: readonly ["needs_you", "needs_role", "working", "fixing", "waiting", "in_review", "stopped", "merged", "closed"];
export declare const STANDING_PILL_TONES: readonly ["attention", "running", "ok", "idle"];
/** The words, tone and icon key of each pill (the `needs_role` pill's words are in `STANDING_NEEDS_ROLE_WORDS`). A client draws the words Code serves; this table is for a client that wants to recognise them. */
export declare const STANDING_PILLS: Readonly<Record<(typeof STANDING_PILL_KEYS)[number], {
    words: string;
    tone: (typeof STANDING_PILL_TONES)[number];
    icon: string;
}>>;
export declare const STANDING_NEEDS_ROLE_WORDS: Readonly<Record<string, string>>;
export declare const STANDING_ROLE_WORDS: Readonly<Record<string, string>>;
/** The action ids Code offers today. An offer whose id is not in the reader's list is skipped, never a failure. */
export declare const STANDING_ACTION_IDS: readonly string[];
/** One offer as a client reads it: ids and risks are plain strings, unknown keys pass through. */
export declare const LooseActionOfferSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    risk: z.ZodString;
    needsDialog: z.ZodBoolean;
    binding: z.ZodObject<{
        revision: z.ZodNumber;
        digest: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>;
}, z.core.$loose>;
export type LooseActionOffer = z.infer<typeof LooseActionOfferSchema>;
/**
 * The offers a client can use: every entry that reads as an offer AND names an action the client knows (`known`, the client's own pinned list: by default this package's ids). An entry it does not know, or that does not read, is skipped,
 * never a failure. A value that is not a list reads as no offers.
 */
export declare function readLooseOffers(value: unknown, known?: readonly string[]): LooseActionOffer[];
/** The tolerant reader of `standing` (a client that cannot be sure of its Code's version). A standing with no `actions` member reads as no offers; the offers it keeps are `readLooseOffers`'. */
export declare const TaskStandingSchema: z.ZodObject<{
    actions: z.ZodPipe<z.ZodOptional<z.ZodUnknown>, z.ZodTransform<{
        [x: string]: unknown;
        id: string;
        label: string;
        risk: string;
        needsDialog: boolean;
        binding: {
            [x: string]: unknown;
            revision: number;
            digest?: string | undefined;
        };
    }[], unknown>>;
    phase: z.ZodOptional<z.ZodObject<{
        key: z.ZodString;
        words: z.ZodString;
    }, z.core.$loose>>;
    step: z.ZodOptional<z.ZodObject<{
        key: z.ZodString;
        title: z.ZodString;
        state: z.ZodString;
        phase: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
    steps: z.ZodOptional<z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        title: z.ZodString;
        state: z.ZodString;
        phase: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
    pill: z.ZodObject<{
        key: z.ZodString;
        words: z.ZodString;
        tone: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>;
    waitingOn: z.ZodOptional<z.ZodObject<{
        role: z.ZodString;
        words: z.ZodString;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type TaskStanding = z.infer<typeof TaskStandingSchema>;
/** The same shape as the route table names it (`tasks.read`): the offers are an untyped list here (a schema with a transform has no JSON Schema), and a client reads them with `TaskStandingSchema`. */
export declare const TaskStandingWireSchema: z.ZodObject<{
    actions: z.ZodOptional<z.ZodArray<z.ZodUnknown>>;
    phase: z.ZodOptional<z.ZodObject<{
        key: z.ZodString;
        words: z.ZodString;
    }, z.core.$loose>>;
    step: z.ZodOptional<z.ZodObject<{
        key: z.ZodString;
        title: z.ZodString;
        state: z.ZodString;
        phase: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
    steps: z.ZodOptional<z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        title: z.ZodString;
        state: z.ZodString;
        phase: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
    pill: z.ZodObject<{
        key: z.ZodString;
        words: z.ZodString;
        tone: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>;
    waitingOn: z.ZodOptional<z.ZodObject<{
        role: z.ZodString;
        words: z.ZodString;
    }, z.core.$loose>>;
}, z.core.$loose>;
/**
 * Where a task stands as a WORK-LIST ROW says it (`GET /v1/dev/tasks?detail=1` and `?involved=1`, member `standing`): the pill, phase, step and who it waits on for the person reading, from the same rule as the task read's `standing`. A row
 * carries neither the offers (`actions`) nor the strip (`steps`): those are the task read's. Tolerant like `TaskStandingSchema`: unknown members pass through, keys are plain strings, and the pill carries its own words and tone.
 */
export declare const TaskRowStandingSchema: z.ZodObject<{
    phase: z.ZodOptional<z.ZodObject<{
        key: z.ZodString;
        words: z.ZodString;
    }, z.core.$loose>>;
    step: z.ZodOptional<z.ZodObject<{
        key: z.ZodString;
        title: z.ZodString;
        state: z.ZodString;
        phase: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
    pill: z.ZodObject<{
        key: z.ZodString;
        words: z.ZodString;
        tone: z.ZodString;
        icon: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>;
    waitingOn: z.ZodOptional<z.ZodObject<{
        role: z.ZodString;
        words: z.ZodString;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type TaskRowStanding = z.infer<typeof TaskRowStandingSchema>;
/**
 * What a client reads off a work-list row (or an involved-list row) for its status: `standing` (this reader's pill) and `statusView` (the person-free status line, `taskStatusText`). A member a Code without it does not serve, or one that does
 * not read, is absent (never a parse failure): the client then falls back or says "Status unavailable". Every other member of the row passes through.
 */
export declare const TaskListRowStatusSchema: z.ZodObject<{
    standing: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        phase: z.ZodOptional<z.ZodObject<{
            key: z.ZodString;
            words: z.ZodString;
        }, z.core.$loose>>;
        step: z.ZodOptional<z.ZodObject<{
            key: z.ZodString;
            title: z.ZodString;
            state: z.ZodString;
            phase: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
        pill: z.ZodObject<{
            key: z.ZodString;
            words: z.ZodString;
            tone: z.ZodString;
            icon: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>;
        waitingOn: z.ZodOptional<z.ZodObject<{
            role: z.ZodString;
            words: z.ZodString;
        }, z.core.$loose>>;
    }, z.core.$loose>>>;
    statusView: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        state: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
        next: z.ZodOptional<z.ZodString>;
        nextOthers: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
    view: z.ZodCatch<z.ZodOptional<z.ZodObject<{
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
        }, z.core.$loose>>>;
        secondary: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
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
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type TaskListRowStatus = z.infer<typeof TaskListRowStatusSchema>;
/**
 * The limit a spending stop stopped a task at, as the task read says it (`GET /v1/dev/tasks/{taskId}`), beside the words that are unchanged: `workflow.stop` (the blocked step's limit, present only while the step is blocked by that stop) and,
 * on each `operations` entry the answer carries, `stopLimit` (the limit that stopped that run). `limit` is a plain string a client reads against the limits it knows (`task`, `project_task`, `company_day`, `org`, `member`, `project`, `upkeep`, `other`):
 * a limit a newer Code adds still reads. Tolerant like the rest of the read: a value that does not read is absent, never a parse failure, and every other member passes through.
 */
export declare const TaskStopReadSchema: z.ZodObject<{
    workflow: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        stop: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            limit: z.ZodString;
        }, z.core.$loose>>>;
    }, z.core.$loose>>>;
    operations: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        stopLimit: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, z.core.$loose>, z.ZodUnknown]>>>>;
}, z.core.$loose>;
export type TaskStopRead = z.infer<typeof TaskStopReadSchema>;
/** ONE-PLAN 1210 (M3): the task read's `view`, the full task view for the person reading (read tolerantly: a view that does not read is absent, never a failure). */
export declare const TaskReadViewMemberSchema: z.ZodCatch<z.ZodOptional<z.ZodObject<{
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
    }, z.core.$loose>>>;
    secondary: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        allowed: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        whyNot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        confirm: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        href: z.ZodOptional<z.ZodNullable<z.ZodString>>;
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
