import { z } from "zod";
export declare const COMPANY_AUDIT_RECORDS_PATH = "/v1/dev/client/company/audit/records";
export declare const COMPANY_EVENTS_PATH = "/v1/dev/client/company/events";
export declare const COMPANY_AUDIT_PAGE_DEFAULT = 50;
export declare const COMPANY_AUDIT_PAGE_MAX = 200;
/** The most audit rows one call reads. The rows of a company are in the store's key order (not time order), so a filter can only drop rows after they are read. */
export declare const COMPANY_AUDIT_SCAN_MAX = 2000;
export declare const COMPANY_EVENTS_PAGE_DEFAULT = 100;
export declare const COMPANY_EVENTS_PAGE_MAX = 500;
/** The most event rows one call looks at (rows past this wait for the next call). */
export declare const COMPANY_EVENTS_SCAN_MAX = 2000;
/** The most months one call's range may touch: events are kept 13 whole months after their own, so 15 covers everything that can still be there. */
export declare const COMPANY_EVENTS_MONTHS_MAX = 15;
/** The word naming the caller an action came through: `web`, `slack`, `cli`, `client:<sign-in client id>`. A short lower-case word, never text. */
export declare const AUDIT_VIA_PATTERN: RegExp;
export declare const AuditViaSchema: z.ZodString;
/** An action name, as the audit records have it (`task.approved`), or a family of them (`task.*`). */
export declare const AuditActionFilterSchema: z.ZodString;
export declare const CompanyAuditQuerySchema: z.ZodObject<{
    from: z.ZodOptional<z.ZodString>;
    to: z.ZodOptional<z.ZodString>;
    project: z.ZodOptional<z.ZodString>;
    person: z.ZodOptional<z.ZodString>;
    action: z.ZodOptional<z.ZodString>;
    kind: z.ZodOptional<z.ZodEnum<{
        change: "change";
        "sign-in": "sign-in";
    }>>;
    limit: z.ZodOptional<z.ZodNumber>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CompanyAuditQuery = z.infer<typeof CompanyAuditQuerySchema>;
export declare const CompanyEventsQuerySchema: z.ZodObject<{
    from: z.ZodOptional<z.ZodString>;
    to: z.ZodOptional<z.ZodString>;
    kinds: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        task_failed: "task_failed";
        step_started: "step_started";
        step_ended: "step_ended";
        task_started: "task_started";
        plan_approved: "plan_approved";
        decision_asked: "decision_asked";
        decision_answered: "decision_answered";
        pr_opened: "pr_opened";
        pr_merged: "pr_merged";
        pr_closed: "pr_closed";
        review_requested: "review_requested";
        review_approved: "review_approved";
        task_closed: "task_closed";
        waiting_changed: "waiting_changed";
        cost_settled: "cost_settled";
    }>>>;
    project: z.ZodOptional<z.ZodString>;
    taskId: z.ZodOptional<z.ZodString>;
    person: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodNumber>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CompanyEventsQuery = z.infer<typeof CompanyEventsQuerySchema>;
export declare const EngineAuditRecordSchema: z.ZodObject<{
    eventId: z.ZodString;
    at: z.ZodString;
    actor: z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
        type: z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
        }>;
    }, z.core.$strict>;
    action: z.ZodString;
    subject: z.ZodString;
    outcome: z.ZodEnum<{
        ok: "ok";
        refused: "refused";
    }>;
    via: z.ZodOptional<z.ZodString>;
    method: z.ZodOptional<z.ZodEnum<{
        slack: "slack";
        github: "github";
        web: "web";
        invite: "invite";
        cli: "cli";
    }>>;
    cause: z.ZodOptional<z.ZodEnum<{
        sign_in_failed: "sign_in_failed";
        not_invited: "not_invited";
        member_elsewhere: "member_elsewhere";
        member_revoked: "member_revoked";
        person_revoked: "person_revoked";
        company_signin_mismatch: "company_signin_mismatch";
    }>>;
}, z.core.$strict>;
export type EngineAuditRecord = z.infer<typeof EngineAuditRecordSchema>;
export declare const CompanyAuditResponseSchema: z.ZodObject<{
    records: z.ZodArray<z.ZodObject<{
        eventId: z.ZodString;
        at: z.ZodString;
        actor: z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
            type: z.ZodEnum<{
                system: "system";
                agent: "agent";
                person: "person";
            }>;
        }, z.core.$strict>;
        action: z.ZodString;
        subject: z.ZodString;
        outcome: z.ZodEnum<{
            ok: "ok";
            refused: "refused";
        }>;
        via: z.ZodOptional<z.ZodString>;
        method: z.ZodOptional<z.ZodEnum<{
            slack: "slack";
            github: "github";
            web: "web";
            invite: "invite";
            cli: "cli";
        }>>;
        cause: z.ZodOptional<z.ZodEnum<{
            sign_in_failed: "sign_in_failed";
            not_invited: "not_invited";
            member_elsewhere: "member_elsewhere";
            member_revoked: "member_revoked";
            person_revoked: "person_revoked";
            company_signin_mismatch: "company_signin_mismatch";
        }>>;
    }, z.core.$strict>>;
    next: z.ZodOptional<z.ZodString>;
    skipped: z.ZodNumber;
}, z.core.$strict>;
export type CompanyAuditResponse = z.infer<typeof CompanyAuditResponseSchema>;
export declare const CompanyEventsResponseSchema: z.ZodObject<{
    events: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"task_started">;
        path: z.ZodOptional<z.ZodEnum<{
            QUICK: "QUICK";
            FULL: "FULL";
        }>>;
        origin: z.ZodOptional<z.ZodString>;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"plan_approved">;
        risk: z.ZodOptional<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"step_started">;
        step: z.ZodString;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"step_ended">;
        step: z.ZodString;
        outcome: z.ZodEnum<{
            failed: "failed";
            done: "done";
            stopped: "stopped";
        }>;
        cause: z.ZodOptional<z.ZodEnum<{
            other: "other";
            cancelled: "cancelled";
            checks_failed: "checks_failed";
            not_started: "not_started";
            budget_exhausted: "budget_exhausted";
            pr_closed: "pr_closed";
            run_failed: "run_failed";
            no_code_change: "no_code_change";
            plan_failed: "plan_failed";
            review_failed: "review_failed";
            pr_update_failed: "pr_update_failed";
            ci_fix_gave_up: "ci_fix_gave_up";
            branch_sync_failed: "branch_sync_failed";
            budget_paused: "budget_paused";
            waiting_setup: "waiting_setup";
            needs_owner: "needs_owner";
        }>>;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"decision_asked">;
        decisionId: z.ZodString;
        decision: z.ZodString;
        risk: z.ZodOptional<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"decision_answered">;
        decisionId: z.ZodString;
        decision: z.ZodString;
        outcome: z.ZodEnum<{
            expired: "expired";
            approved: "approved";
            rejected: "rejected";
            changes_requested: "changes_requested";
            answered: "answered";
        }>;
        place: z.ZodOptional<z.ZodString>;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"pr_opened">;
        repository: z.ZodString;
        number: z.ZodNumber;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"pr_merged">;
        repository: z.ZodString;
        number: z.ZodNumber;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"pr_closed">;
        repository: z.ZodString;
        number: z.ZodNumber;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"review_requested">;
        repository: z.ZodString;
        number: z.ZodNumber;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"review_approved">;
        repository: z.ZodString;
        number: z.ZodNumber;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"task_failed">;
        cause: z.ZodEnum<{
            other: "other";
            checks_failed: "checks_failed";
            run_failed: "run_failed";
            no_code_change: "no_code_change";
            plan_failed: "plan_failed";
            review_failed: "review_failed";
            pr_update_failed: "pr_update_failed";
            ci_fix_gave_up: "ci_fix_gave_up";
            branch_sync_failed: "branch_sync_failed";
        }>;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"task_closed">;
        outcome: z.ZodEnum<{
            skipped: "skipped";
            passed: "passed";
            merged: "merged";
            changes_requested: "changes_requested";
            answered: "answered";
            closed_unmerged: "closed_unmerged";
            plan_rejected: "plan_rejected";
        }>;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"waiting_changed">;
        waitingOn: z.ZodEnum<{
            none: "none";
            system: "system";
            agent: "agent";
            person: "person";
        }>;
        personIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        reason: z.ZodOptional<z.ZodString>;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"cost_settled">;
        micros: z.ZodNumber;
        currency: z.ZodString;
        source: z.ZodString;
        version: z.ZodLiteral<1>;
        id: z.ZodString;
        at: z.ZodString;
        orgId: z.ZodString;
        project: z.ZodString;
        taskId: z.ZodString;
        actor: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"person">;
            personId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"system">;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>], "kind">>;
    next: z.ZodString;
    hasMore: z.ZodBoolean;
    unreadable: z.ZodNumber;
    skipped: z.ZodNumber;
}, z.core.$strict>;
export type CompanyEventsResponse = z.infer<typeof CompanyEventsResponseSchema>;
