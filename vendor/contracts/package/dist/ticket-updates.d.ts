import { z } from "zod";
/** The moments a ticket hears about: the task started, its plan is ready for review, its pull request opened, and it merged or closed. */
export declare const TICKET_UPDATE_MOMENTS: readonly ["started", "plan_ready", "pr_opened", "merged", "closed"];
export type TicketUpdateMoment = (typeof TICKET_UPDATE_MOMENTS)[number];
/** The trackers Rovara writes back to. */
export declare const TICKET_TRACKERS: readonly ["linear", "jira", "github"];
export type TicketTracker = (typeof TICKET_TRACKERS)[number];
/** A status name as the tracker spells it (`In Progress`, `In Review`, `Done`). Matched without regard to case. */
export declare const TicketStatusNameSchema: z.ZodString;
export declare const TicketStatusMapSchema: z.ZodObject<{
    started: z.ZodOptional<z.ZodString>;
    plan_ready: z.ZodOptional<z.ZodString>;
    pr_opened: z.ZodOptional<z.ZodString>;
    merged: z.ZodOptional<z.ZodString>;
    closed: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type TicketStatusMap = z.infer<typeof TicketStatusMapSchema>;
/**
 * How much Rovara writes on a ticket (owner decision 254z d, design B5), widest last. Everyone who can see the ticket sees it, so it is a project setting and nothing gets wider by itself:
 *   status_only     today's five fixed comments (the task's title, the moment and the pull request's link), nothing else. Kept for a project that saved it on purpose; no longer the default;
 *   decisions       the status, plus one thread on the ticket (a root comment edited in place) that records each question with its answer and each approval: what, who, where. No plan summary;
 *   plan_decisions  that, plus the plan's summary (the lines of the decision card) with its risk and estimate in the root;
 *   full            that, plus replies in the thread when a person must act (a question, the plan ready) and when the pull request opens. The default for every project (owner, 2026-12-11): one root comment edited in place.
 * "Off" is `comments: false`, as before.
 */
export declare const TICKET_UPDATE_LEVELS: readonly ["status_only", "decisions", "plan_decisions", "full"];
export declare const TicketUpdateLevelSchema: z.ZodEnum<{
    full: "full";
    decisions: "decisions";
    status_only: "status_only";
    plan_decisions: "plan_decisions";
}>;
export type TicketUpdateLevel = z.infer<typeof TicketUpdateLevelSchema>;
export declare const DEFAULT_TICKET_UPDATE_LEVEL: TicketUpdateLevel;
/**
 * A project's ticket updates.
 *   comments        post a comment at each moment (on by default: the ticket asked for the work);
 *   changeStatus    "Also change the ticket's status" (OFF by default), to the names in `statuses`;
 *   level           how much goes on the ticket (`TICKET_UPDATE_LEVELS`). Absent: `full` (owner, 2026-12-11: every project's ticket shows the plan card); a project that saved `status_only` on purpose keeps it.
 * A task only its owner (or a named few) can see NEVER writes to a public tracker (a GitHub issue in a repository that is not private): an owner rule, with no project switch.
 */
export declare const TicketUpdatesSettingsSchema: z.ZodObject<{
    comments: z.ZodBoolean;
    changeStatus: z.ZodBoolean;
    statuses: z.ZodObject<{
        started: z.ZodOptional<z.ZodString>;
        plan_ready: z.ZodOptional<z.ZodString>;
        pr_opened: z.ZodOptional<z.ZodString>;
        merged: z.ZodOptional<z.ZodString>;
        closed: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    level: z.ZodOptional<z.ZodEnum<{
        full: "full";
        decisions: "decisions";
        status_only: "status_only";
        plan_decisions: "plan_decisions";
    }>>;
}, z.core.$strict>;
export type TicketUpdatesSettings = z.infer<typeof TicketUpdatesSettingsSchema>;
/** The statuses a ticket moves to when the switch is on and the project named none (a common Linear and Jira workflow). A moment with no name moves nothing. */
export declare const DEFAULT_TICKET_STATUSES: Readonly<TicketStatusMap>;
export declare const DEFAULT_TICKET_UPDATES: Readonly<TicketUpdatesSettings>;
/**
 * What a NEW hosted project with Linear or Jira intake starts with (design B5, the recommended default behind the setting): the whole conversation. Whoever creates the project's settings (the connect step, which says in
 * one plain line who will see it) saves this; nothing reads it as the default of a project that has settings already. Existing projects and a laptop stay on `DEFAULT_TICKET_UPDATES`.
 */
export declare const NEW_HOSTED_TICKET_UPDATES: Readonly<TicketUpdatesSettings>;
/** The level a project's settings give: absent is `full`; an explicit level (`status_only` too) is kept. */
export declare function ticketUpdateLevelOf(settings: Pick<TicketUpdatesSettings, "level">): TicketUpdateLevel;
/** The plain line the connect step and the setting show beside the choice: who will see what. */
export declare const TICKET_UPDATE_LEVEL_WORDS: Readonly<Record<TicketUpdateLevel, string>>;
/** `PUT /v1/app/projects/{project}/intake/updates`: a maintainer replaces the project's settings. */
export declare const TicketUpdatesPutBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    settings: z.ZodObject<{
        comments: z.ZodBoolean;
        changeStatus: z.ZodBoolean;
        statuses: z.ZodObject<{
            started: z.ZodOptional<z.ZodString>;
            plan_ready: z.ZodOptional<z.ZodString>;
            pr_opened: z.ZodOptional<z.ZodString>;
            merged: z.ZodOptional<z.ZodString>;
            closed: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        level: z.ZodOptional<z.ZodEnum<{
            full: "full";
            decisions: "decisions";
            status_only: "status_only";
            plan_decisions: "plan_decisions";
        }>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TicketUpdatesPutBody = z.infer<typeof TicketUpdatesPutBodySchema>;
/** Whether Rovara can write to a tracker through the company's connection: `needs_write_access` when the last write was skipped because the connection may only read (or the tracker refused it). */
export declare const TicketWriteAccessViewSchema: z.ZodObject<{
    tracker: z.ZodEnum<{
        github: "github";
        jira: "jira";
        linear: "linear";
    }>;
    state: z.ZodEnum<{
        ok: "ok";
        needs_write_access: "needs_write_access";
    }>;
    at: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type TicketWriteAccessView = z.infer<typeof TicketWriteAccessViewSchema>;
/** `GET /v1/app/projects/{project}/intake/updates`: the settings, whether the caller may change them, and each tracker's write access as last seen. */
export declare const TicketUpdatesViewSchema: z.ZodObject<{
    settings: z.ZodObject<{
        comments: z.ZodBoolean;
        changeStatus: z.ZodBoolean;
        statuses: z.ZodObject<{
            started: z.ZodOptional<z.ZodString>;
            plan_ready: z.ZodOptional<z.ZodString>;
            pr_opened: z.ZodOptional<z.ZodString>;
            merged: z.ZodOptional<z.ZodString>;
            closed: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        level: z.ZodOptional<z.ZodEnum<{
            full: "full";
            decisions: "decisions";
            status_only: "status_only";
            plan_decisions: "plan_decisions";
        }>>;
    }, z.core.$strict>;
    canEdit: z.ZodBoolean;
    access: z.ZodArray<z.ZodObject<{
        tracker: z.ZodEnum<{
            github: "github";
            jira: "jira";
            linear: "linear";
        }>;
        state: z.ZodEnum<{
            ok: "ok";
            needs_write_access: "needs_write_access";
        }>;
        at: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TicketUpdatesView = z.infer<typeof TicketUpdatesViewSchema>;
/** What a person reads about a tracker's write access. */
export declare const TICKET_WRITE_ACCESS_WORDS: Readonly<Record<TicketTracker, string>>;
/** The words of one moment in a comment. */
export declare const TICKET_MOMENT_WORDS: Readonly<Record<TicketUpdateMoment, string>>;
