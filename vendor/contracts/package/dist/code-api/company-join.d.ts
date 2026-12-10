import { z } from "zod";
/** The three answers to "Who can join". Auto-join only ever makes a plain member. */
export declare const JOIN_POLICIES: readonly ["invite_only", "request", "auto_join"];
export declare const JoinPolicySchema: z.ZodEnum<{
    request: "request";
    invite_only: "invite_only";
    auto_join: "auto_join";
}>;
export type JoinPolicy = z.infer<typeof JoinPolicySchema>;
/**
 * What a company has until an owner or admin chooses: people in its Slack workspace may ask to join once the Slack app is connected, and no one may before that (invite only).
 * Auto-join is never a default; an admin turns it on.
 */
export declare const defaultJoinPolicy: (slackConnected: boolean) => JoinPolicy;
/**
 * How long a request waits for an answer: 14 days. Long enough to outlast a holiday week or an admin who is away for a while; short enough that a request from someone who has since left
 * the Slack workspace does not wait for months. The approval checks the person's Slack standing again at the moment of approval, so an old request is never trusted on its age.
 */
export declare const JOIN_REQUEST_DAYS = 14;
/** After a decline, the person may ask the same company again after this many days (design C6). */
export declare const JOIN_DECLINE_COOLDOWN_DAYS = 7;
/** After the person cancels their own request, they may ask the same company again after this many minutes (stops a loop of ask, cancel, ask). */
export declare const JOIN_CANCEL_COOLDOWN_MINUTES = 60;
/** The most requests one person may have waiting at once (design C6). */
export declare const JOIN_OPEN_REQUESTS_MAX = 3;
/** Asks (and cancels) one person may make in a clock hour, over every company; counted before anything else is read. */
export declare const JOIN_ASK_TRIES_PER_HOUR = 10;
/** Looks for "found for you" one person may make in a clock hour; each look asks Slack, so it is counted too. */
export declare const JOIN_FOUND_TRIES_PER_HOUR = 30;
/** At most this many owners and admins are told about one new request by Slack. */
export declare const JOIN_NOTIFY_ADMINS_MAX = 10;
/** One company a person with no company may ask to join, or join. Only the company's name: no people, no counts, no workspace details. */
export declare const JoinFoundCompanySchema: z.ZodObject<{
    companyId: z.ZodString;
    companyName: z.ZodString;
    status: z.ZodEnum<{
        pending: "pending";
        can_request: "can_request";
        can_join: "can_join";
        wait: "wait";
    }>;
    askAgainAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type JoinFoundCompany = z.infer<typeof JoinFoundCompanySchema>;
/** `GET /v1/dev/join/found`: the companies this person's own Slack sign-in (a full member of a workspace a company connected) lets them see. Empty is an answer. */
export declare const JoinFoundSchema: z.ZodObject<{
    companies: z.ZodArray<z.ZodObject<{
        companyId: z.ZodString;
        companyName: z.ZodString;
        status: z.ZodEnum<{
            pending: "pending";
            can_request: "can_request";
            can_join: "can_join";
            wait: "wait";
        }>;
        askAgainAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type JoinFound = z.infer<typeof JoinFoundSchema>;
/** `POST /v1/dev/join`: the company the person chose. It is checked again against their own sign-in; nothing else in the body counts. */
export declare const JoinBodySchema: z.ZodObject<{
    companyId: z.ZodString;
}, z.core.$strict>;
export type JoinBody = z.infer<typeof JoinBodySchema>;
/** A request, as its own person sees it (the "Request sent" screen). `adminCount` is how many owners and admins were asked: by role only, never by name. */
export declare const JoinOwnRequestSchema: z.ZodObject<{
    companyId: z.ZodString;
    companyName: z.ZodString;
    status: z.ZodEnum<{
        expired: "expired";
        approved: "approved";
        pending: "pending";
        declined: "declined";
        cancelled: "cancelled";
    }>;
    requestedAt: z.ZodString;
    expiresAt: z.ZodString;
    askAgainAt: z.ZodOptional<z.ZodString>;
    adminCount: z.ZodNumber;
}, z.core.$strict>;
export type JoinOwnRequest = z.infer<typeof JoinOwnRequestSchema>;
/** `GET /v1/dev/join/requests`: this person's requests, newest first (at most the last few, including a fresh answer). */
export declare const JoinOwnRequestsSchema: z.ZodObject<{
    requests: z.ZodArray<z.ZodObject<{
        companyId: z.ZodString;
        companyName: z.ZodString;
        status: z.ZodEnum<{
            expired: "expired";
            approved: "approved";
            pending: "pending";
            declined: "declined";
            cancelled: "cancelled";
        }>;
        requestedAt: z.ZodString;
        expiresAt: z.ZodString;
        askAgainAt: z.ZodOptional<z.ZodString>;
        adminCount: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type JoinOwnRequests = z.infer<typeof JoinOwnRequestsSchema>;
/**
 * What `POST /v1/dev/join` answers. `requested`: the request is waiting (the "Request sent" screen). `joined`: the company has auto-join on and the person is now a plain member; the web app
 * signs them in again so the session names the company.
 */
export declare const JoinOutcomeSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    outcome: z.ZodLiteral<"requested">;
    request: z.ZodObject<{
        companyId: z.ZodString;
        companyName: z.ZodString;
        status: z.ZodEnum<{
            expired: "expired";
            approved: "approved";
            pending: "pending";
            declined: "declined";
            cancelled: "cancelled";
        }>;
        requestedAt: z.ZodString;
        expiresAt: z.ZodString;
        askAgainAt: z.ZodOptional<z.ZodString>;
        adminCount: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    outcome: z.ZodLiteral<"joined">;
    companyId: z.ZodString;
    companyName: z.ZodString;
    role: z.ZodLiteral<"member">;
}, z.core.$strict>], "outcome">;
export type JoinOutcome = z.infer<typeof JoinOutcomeSchema>;
/** One request, as a company owner or admin sees it. The signal says why this person may ask; the email is shown only when the sign-in provider verified it. */
export declare const JoinAdminRequestSchema: z.ZodObject<{
    personId: z.ZodString;
    name: z.ZodString;
    email: z.ZodOptional<z.ZodString>;
    method: z.ZodLiteral<"Slack">;
    signal: z.ZodLiteral<"In your Slack workspace">;
    requestedAt: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strict>;
export type JoinAdminRequest = z.infer<typeof JoinAdminRequestSchema>;
/** `GET /v1/dev/company/join` (a live company owner or admin only): the setting, whether the Slack app is connected, and the requests waiting. `pendingCount` is the number for the People badge. */
export declare const JoinAdminViewSchema: z.ZodObject<{
    policy: z.ZodEnum<{
        request: "request";
        invite_only: "invite_only";
        auto_join: "auto_join";
    }>;
    policyIsDefault: z.ZodBoolean;
    discoverable: z.ZodBoolean;
    slackConnected: z.ZodBoolean;
    pendingCount: z.ZodNumber;
    requests: z.ZodArray<z.ZodObject<{
        personId: z.ZodString;
        name: z.ZodString;
        email: z.ZodOptional<z.ZodString>;
        method: z.ZodLiteral<"Slack">;
        signal: z.ZodLiteral<"In your Slack workspace">;
        requestedAt: z.ZodString;
        expiresAt: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type JoinAdminView = z.infer<typeof JoinAdminViewSchema>;
/** `PUT /v1/dev/company/join/policy`: change either or both. There is no role anywhere in it: a request or auto-join never makes an admin. */
export declare const JoinPolicySaveSchema: z.ZodObject<{
    policy: z.ZodOptional<z.ZodEnum<{
        request: "request";
        invite_only: "invite_only";
        auto_join: "auto_join";
    }>>;
    discoverable: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type JoinPolicySave = z.infer<typeof JoinPolicySaveSchema>;
/** The answer to an approve or decline. */
export declare const JoinDecisionSchema: z.ZodObject<{
    decided: z.ZodEnum<{
        approved: "approved";
        declined: "declined";
    }>;
}, z.core.$strict>;
export type JoinDecision = z.infer<typeof JoinDecisionSchema>;
/** The words of the screens (design S3, S7, S14) and the fixed refusals of the routes. Nothing a caller sent is echoed. */
export declare const JOIN_WORDS: {
    readonly found: (company: string) => string;
    readonly policyLabels: {
        readonly invite_only: "Invite only";
        readonly request: "People in our Slack workspace can ask to join";
        readonly auto_join: "People in our Slack workspace join as members";
    };
    readonly discoverableLabel: "Suggest us to people in our Slack workspace";
    readonly autoJoinNote: "People who join this way are always plain members. Only an owner or admin can make someone an admin.";
    readonly webOnly: "Asking to join is done in the Rovara web app.";
    readonly notAllowed: "Only a company owner or admin can see or decide who may join.";
    readonly notFound: "We couldn't find that company for you.";
    readonly notFoundRequest: "That request isn't there any more.";
    readonly alreadyInCompany: "You're already in a company. For now a person can be in one company. Ask an admin to remove you before joining another.";
    readonly endedMembership: "Your access to a company was ended by an admin. For now a person can be in one company, so this account can't join another. Ask Rovara to help.";
    readonly tooManyOpen: "You already have 3 requests waiting. Cancel one, or wait for an answer, before you ask again.";
    readonly tooFast: "You're asking too quickly. Try again in a little while.";
    readonly askAgainLater: "You asked this company recently. You can ask again later.";
    readonly invalid: "The request wasn't in the shape Rovara expects.";
    readonly ownRequest: "You can't approve or decline your own request.";
    readonly alreadyDecided: "Someone already answered this request.";
    readonly requesterGone: "This person's Rovara sign-in is no longer active, so they can't be added. The request has been closed.";
    readonly expired: "This request has expired. Ask the person to ask again.";
    readonly noLongerInSlack: "This person is no longer a full member of your Slack workspace, so they can't be added this way. Invite them by email instead.";
    readonly slackUnreachable: "Rovara couldn't check this person's Slack membership just now. Nothing was changed. Try again in a moment.";
    readonly joinOff: "This company isn't taking requests to join right now.";
    readonly unavailable: "Rovara couldn't read or save that just now. Nothing was changed. Try again in a moment.";
    readonly adminDm: (person: string, company: string, link: string | undefined) => string;
    readonly approvedDm: (company: string) => string;
    readonly declinedDm: (company: string) => string;
};
