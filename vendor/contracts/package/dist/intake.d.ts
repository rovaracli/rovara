import { z } from "zod";
export declare const INTAKE_CHANNELS: readonly ["web", "cli", "slack", "linear", "jira", "github_issue", "tracker", "session", "offer"];
export declare const IntakeChannelSchema: z.ZodEnum<{
    slack: "slack";
    jira: "jira";
    linear: "linear";
    session: "session";
    tracker: "tracker";
    web: "web";
    cli: "cli";
    github_issue: "github_issue";
    offer: "offer";
}>;
export type IntakeChannel = z.infer<typeof IntakeChannelSchema>;
/** The channels that carry a ticket from an outside tracker. Each needs an `externalRef`, and each can have a source that is polled or listened to. */
export declare const INTAKE_TRACKER_CHANNELS: readonly ["jira", "github_issue", "tracker"];
export type IntakeTrackerChannel = (typeof INTAKE_TRACKER_CHANNELS)[number];
export declare const INTAKE_STANDINGS: readonly ["member", "outsider", "bot"];
export declare const IntakeStandingSchema: z.ZodEnum<{
    member: "member";
    outsider: "outsider";
    bot: "bot";
}>;
export type IntakeStanding = z.infer<typeof IntakeStandingSchema>;
/** The system names the built-in channels use for `externalRef.system`. A `tracker` channel names its own system (any other value). */
export declare const INTAKE_JIRA_SYSTEM = "jira";
export declare const INTAKE_GITHUB_SYSTEM = "github";
/** A tracker's short, lower-case name: `jira`, `github`, `sim`. */
export declare const IntakeSystemSchema: z.ZodString;
/** A ticket's id inside its system: a Jira key (`PAY-12`), a GitHub issue (`owner/repo/123`, lower-case). No `#` (it separates parts of a stored key) and no spaces. */
export declare const IntakeItemIdSchema: z.ZodString;
export declare const IntakeExternalRefSchema: z.ZodObject<{
    system: z.ZodString;
    id: z.ZodString;
    url: z.ZodString;
}, z.core.$strict>;
export type IntakeExternalRef = z.infer<typeof IntakeExternalRefSchema>;
export declare const INTAKE_TITLE_MAX = 300;
export declare const INTAKE_DISPLAY_MAX = 200;
export declare const IntakeItemSchema: z.ZodObject<{
    channel: z.ZodEnum<{
        slack: "slack";
        jira: "jira";
        linear: "linear";
        session: "session";
        tracker: "tracker";
        web: "web";
        cli: "cli";
        github_issue: "github_issue";
        offer: "offer";
    }>;
    externalRef: z.ZodOptional<z.ZodObject<{
        system: z.ZodString;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>>;
    requester: z.ZodObject<{
        developerId: z.ZodOptional<z.ZodString>;
        display: z.ZodString;
        standing: z.ZodEnum<{
            member: "member";
            outsider: "outsider";
            bot: "bot";
        }>;
    }, z.core.$strict>;
    startedBy: z.ZodOptional<z.ZodObject<{
        developerId: z.ZodString;
    }, z.core.$strict>>;
    title: z.ZodString;
    fetchedAt: z.ZodString;
}, z.core.$strict>;
export type IntakeItem = z.infer<typeof IntakeItemSchema>;
/** A source that is read on a timer: how often, and the most reads it may make an hour (design Q13). Both are settings; these are the defaults and the limits. */
export declare const INTAKE_POLL_DEFAULT_MINUTES = 2;
export declare const INTAKE_POLL_MIN_MINUTES = 1;
export declare const INTAKE_POLL_MAX_MINUTES = 60;
export declare const INTAKE_DEFAULT_MAX_CALLS_PER_HOUR = 60;
export declare const INTAKE_MAX_CALLS_PER_HOUR_CEILING = 600;
/** The most items one read may hand over; more is cut and noted, never trusted. */
export declare const INTAKE_MAX_ITEMS_PER_POLL = 50;
export declare const IntakePollSettingsSchema: z.ZodObject<{
    everyMinutes: z.ZodOptional<z.ZodNumber>;
    maxCallsPerHour: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type IntakePollSettings = z.infer<typeof IntakePollSettingsSchema>;
/** The settings of a source with its defaults filled in. */
export declare function intakePollSettingsOf(settings: IntakePollSettings | undefined): {
    everyMinutes: number;
    maxCallsPerHour: number;
};
/**
 * One place a project's work is asked for. `when` says what asks: a label someone puts on a ticket, or the ticket being assigned to Rovara's own account on that tracker.
 * It is only a routing hint: whether work STARTS depends on who did it (a member), never on the label. `connection` names an org connection (a name or id, never an address
 * or a secret) that a poll reads through. A tracker is always read on a timer; Jira and GitHub Issues are listened to (webhooks) unless `poll` is named (see `intakeSourceIsPolled`).
 */
export declare const IntakeChannelRefSchema: z.ZodObject<{
    channel: z.ZodEnum<{
        jira: "jira";
        tracker: "tracker";
        github_issue: "github_issue";
    }>;
    system: z.ZodOptional<z.ZodString>;
    connection: z.ZodOptional<z.ZodString>;
    when: z.ZodObject<{
        label: z.ZodOptional<z.ZodString>;
        assignedToRovara: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>;
    poll: z.ZodOptional<z.ZodObject<{
        everyMinutes: z.ZodOptional<z.ZodNumber>;
        maxCallsPerHour: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type IntakeChannelRef = z.infer<typeof IntakeChannelRefSchema>;
/**
 * Whether a source is read on a timer. A `tracker` (a team's own, which has no webhook of ours) always is; Jira and GitHub Issues are listened to for their events unless the source
 * names `poll`, which reads them on a timer as well (an install that cannot receive webhooks).
 */
export declare const intakeSourceIsPolled: (ref: Pick<IntakeChannelRef, "channel" | "poll">) => boolean;
/** The system a channel reads, with the built-in channels' fixed names filled in. */
export declare function intakeSystemOf(ref: Pick<IntakeChannelRef, "channel" | "system">): string;
export declare const INTAKE_ITEM_STATES: readonly ["waiting", "starting", "started"];
export type IntakeItemState = (typeof INTAKE_ITEM_STATES)[number];
/**
 * Why an item waits instead of starting. Fixed codes; the words are the client's.
 *   outsider: the person who asked is not a member Rovara can tell (outside the company, or an account no member is linked to);
 *   bot: an automation asked; no_authority: a member asked but cannot start work on the project;
 *   unverified: the act looks like a member's, but Rovara itself had just changed the ticket (or the tracker could not confirm who did it), so it is not taken for theirs;
 *   start_refused: a member's act tried to start it and the start was refused (the budget, the project); `lastRefusal` says the code;
 *   unlinked (slice 5): a person on the tracker asked, but no member of the company is linked to that tracker account (a verified email or a link an admin made). Rovara never guesses.
 */
export declare const INTAKE_WAIT_REASONS: readonly ["outsider", "bot", "no_authority", "start_refused", "unverified", "unlinked"];
export type IntakeWaitReason = (typeof INTAKE_WAIT_REASONS)[number];
/** Why a ticket waits, in the words a person reads (Home and the project's settings). Fixed words: never the tracker's. */
export declare const INTAKE_WAIT_REASON_WORDS: Readonly<Record<IntakeWaitReason, string>>;
/** One item that waits for a member to say "Start". The title is the ticket's own words (untrusted, shown as text only). */
export declare const IntakeWaitingItemSchema: z.ZodObject<{
    itemId: z.ZodString;
    channel: z.ZodEnum<{
        jira: "jira";
        tracker: "tracker";
        github_issue: "github_issue";
    }>;
    system: z.ZodString;
    id: z.ZodString;
    url: z.ZodString;
    title: z.ZodString;
    requester: z.ZodObject<{
        display: z.ZodString;
        standing: z.ZodEnum<{
            member: "member";
            outsider: "outsider";
            bot: "bot";
        }>;
    }, z.core.$strict>;
    reason: z.ZodEnum<{
        unverified: "unverified";
        outsider: "outsider";
        bot: "bot";
        no_authority: "no_authority";
        start_refused: "start_refused";
        unlinked: "unlinked";
    }>;
    lastRefusal: z.ZodOptional<z.ZodString>;
    waitingSince: z.ZodString;
    reasonWords: z.ZodOptional<z.ZodString>;
    canStart: z.ZodOptional<z.ZodBoolean>;
    canDismiss: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type IntakeWaitingItem = z.infer<typeof IntakeWaitingItemSchema>;
/** The most waiting tickets a project holds (more are not stored, and the list never holds more). */
export declare const INTAKE_MAX_WAITING_PER_PROJECT = 200;
/** The fixed codes a failing source's last read is recorded under (never the tracker's words). */
export declare const IntakeSourceErrorSchema: z.ZodString;
/**
 * One source as a maintainer sees it: its id, the settings it was given, and whether the poll is failing on it now. Slice 5: a failing source also says since when and the code of its last failure,
 * so a source never fails silently.
 */
export declare const IntakeSourceViewSchema: z.ZodObject<{
    sourceId: z.ZodString;
    ref: z.ZodObject<{
        channel: z.ZodEnum<{
            jira: "jira";
            tracker: "tracker";
            github_issue: "github_issue";
        }>;
        system: z.ZodOptional<z.ZodString>;
        connection: z.ZodOptional<z.ZodString>;
        when: z.ZodObject<{
            label: z.ZodOptional<z.ZodString>;
            assignedToRovara: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>;
        poll: z.ZodOptional<z.ZodObject<{
            everyMinutes: z.ZodOptional<z.ZodNumber>;
            maxCallsPerHour: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    failing: z.ZodBoolean;
    failingSince: z.ZodOptional<z.ZodString>;
    lastError: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** What a failing source's code means, in a person's words. An unknown code reads as the last line. */
export declare const INTAKE_SOURCE_ERROR_WORDS: Readonly<Record<string, string>>;
export type IntakeSourceView = z.infer<typeof IntakeSourceViewSchema>;
export declare const IntakeWaitingListSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        itemId: z.ZodString;
        channel: z.ZodEnum<{
            jira: "jira";
            tracker: "tracker";
            github_issue: "github_issue";
        }>;
        system: z.ZodString;
        id: z.ZodString;
        url: z.ZodString;
        title: z.ZodString;
        requester: z.ZodObject<{
            display: z.ZodString;
            standing: z.ZodEnum<{
                member: "member";
                outsider: "outsider";
                bot: "bot";
            }>;
        }, z.core.$strict>;
        reason: z.ZodEnum<{
            unverified: "unverified";
            outsider: "outsider";
            bot: "bot";
            no_authority: "no_authority";
            start_refused: "start_refused";
            unlinked: "unlinked";
        }>;
        lastRefusal: z.ZodOptional<z.ZodString>;
        waitingSince: z.ZodString;
        reasonWords: z.ZodOptional<z.ZodString>;
        canStart: z.ZodOptional<z.ZodBoolean>;
        canDismiss: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    sources: z.ZodArray<z.ZodObject<{
        sourceId: z.ZodString;
        ref: z.ZodObject<{
            channel: z.ZodEnum<{
                jira: "jira";
                tracker: "tracker";
                github_issue: "github_issue";
            }>;
            system: z.ZodOptional<z.ZodString>;
            connection: z.ZodOptional<z.ZodString>;
            when: z.ZodObject<{
                label: z.ZodOptional<z.ZodString>;
                assignedToRovara: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>;
            poll: z.ZodOptional<z.ZodObject<{
                everyMinutes: z.ZodOptional<z.ZodNumber>;
                maxCallsPerHour: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        failing: z.ZodBoolean;
        failingSince: z.ZodOptional<z.ZodString>;
        lastError: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type IntakeWaitingList = z.infer<typeof IntakeWaitingListSchema>;
/**
 * `POST /v1/app/projects/{project}/intake/{itemId}/start`: a member says "Start". The body only has to be a request (a UUID, as every start sends); a repeat is made the same start by the
 * SERVER's id for that ticket and member (`intakeRequestId`), not by this one, so a client that retries with a new id still cannot start a ticket twice.
 */
export declare const IntakeStartBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export type IntakeStartBody = z.infer<typeof IntakeStartBodySchema>;
/** `POST /v1/app/projects/{project}/intake/{itemId}/dismiss`: a member says "Not this one". The ticket stops waiting and is not asked about again until its item expires. */
export declare const IntakeDismissBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export type IntakeDismissBody = z.infer<typeof IntakeDismissBodySchema>;
