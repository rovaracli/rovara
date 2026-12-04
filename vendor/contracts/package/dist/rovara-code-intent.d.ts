import { z } from "zod";
import { type SessionBinding } from "./browser-ids.js";
/** Where an intent came from. The first three are a person's own client; the rest are Plan 9's surfaces. `jira`, `github_issue` and `tracker` are a ticket in an outside tracker (meta repo lane F). */
export declare const CODE_INTENT_SOURCES: readonly ["app", "cli", "mcp", "slack", "linear", "jira", "github_issue", "tracker", "offer"];
export type CodeIntentSource = (typeof CODE_INTENT_SOURCES)[number];
/**
 * Plug-in foundations P9: the sources that are a ticket in an outside tracker. `tracker` is the one neutral source (its binding names the tracker and the item); `linear`, `jira` and
 * `github_issue` are older spellings that stay valid (dual read, no migration): a stored intent, session or task that says `linear` is read as the `linear` tracker's.
 */
export declare const TRACKER_INTENT_SOURCES: readonly ["tracker", "linear", "jira", "github_issue"];
export declare const isTrackerIntentSource: (source: string) => boolean;
/** The tracker (a plug-in kind) and the item a session binding follows, whichever spelling it came in; undefined for a Slack thread. */
export declare function trackerItemOfBinding(binding: SessionBinding): {
    tracker: string;
    id: string;
    url: string;
} | undefined;
/** The kind of outside place each source may bind its session to. */
export declare const CODE_INTENT_BINDING_OF_SOURCE: {
    readonly slack: "slack_thread";
    readonly linear: "linear_issue";
    readonly jira: "tracker_item";
    readonly github_issue: "tracker_item";
    readonly tracker: "tracker_item";
};
export declare const CodeIntentRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    project: z.ZodString;
    input: z.ZodObject<{
        text: z.ZodString;
        context: z.ZodOptional<z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                text: "text";
                pull_request: "pull_request";
                report: "report";
                deploy: "deploy";
                ticket: "ticket";
                alert: "alert";
            }>;
            ref: z.ZodString;
            title: z.ZodOptional<z.ZodString>;
            body: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
    }, z.core.$strict>;
    path: z.ZodOptional<z.ZodEnum<{
        QUICK: "QUICK";
        FULL: "FULL";
    }>>;
    source: z.ZodEnum<{
        slack: "slack";
        jira: "jira";
        linear: "linear";
        mcp: "mcp";
        tracker: "tracker";
        cli: "cli";
        github_issue: "github_issue";
        offer: "offer";
        app: "app";
    }>;
    binding: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"slack_thread">;
        teamId: z.ZodString;
        channelId: z.ZodString;
        threadTs: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"linear_issue">;
        issueId: z.ZodString;
        url: z.ZodString;
        workspace: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"tracker_item">;
        system: z.ZodString;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>], "kind">>;
    assignedBy: z.ZodOptional<z.ZodObject<{
        developerId: z.ZodOptional<z.ZodString>;
        bot: z.ZodBoolean;
    }, z.core.$strict>>;
    offerId: z.ZodOptional<z.ZodString>;
    retryOf: z.ZodOptional<z.ZodString>;
    designFirst: z.ZodOptional<z.ZodLiteral<true>>;
    startAt: z.ZodOptional<z.ZodObject<{
        repository: z.ZodString;
        commit: z.ZodString;
        summary: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type CodeIntentRequest = z.infer<typeof CodeIntentRequestSchema>;
/**
 * P9: the tracker an intent is for and the item in it, read the same from the neutral spelling (`tracker`, its binding names the tracker) and from the older ones (`linear` is the
 * `linear` tracker's, `jira` and `github_issue` are fixed systems). Undefined for a source that is not a ticket, or for a ticket intent with no binding (the schema refuses that one).
 */
export declare function trackerOfCodeIntent(request: Pick<CodeIntentRequest, "source" | "binding">): {
    tracker: string;
    id: string;
} | undefined;
/**
 * `POST /v1/app/projects/{project}/code`: the person's request, and nothing that names a source, a payer or a binding. `designFirst` is the start box's "Design first" option: the person asks for the design to be reviewed
 * before code on this one task (the same ask as a leading `design first:`). The broker honours it only while design review is available for the company, and refuses it otherwise.
 */
export declare const CodeIntentBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    input: z.ZodObject<{
        text: z.ZodString;
        context: z.ZodOptional<z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                text: "text";
                pull_request: "pull_request";
                report: "report";
                deploy: "deploy";
                ticket: "ticket";
                alert: "alert";
            }>;
            ref: z.ZodString;
            title: z.ZodOptional<z.ZodString>;
            body: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>>;
    }, z.core.$strict>;
    path: z.ZodOptional<z.ZodEnum<{
        QUICK: "QUICK";
        FULL: "FULL";
    }>>;
    designFirst: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type CodeIntentBody = z.infer<typeof CodeIntentBodySchema>;
/** What starting work answers. A deployment where agents are not set up has no sessions, so it answers the task alone (only the broker's own Slack start can then be here). */
export interface CodeIntentResult<Task = unknown> {
    task: Task;
    sessionId?: string;
    sessionUrl?: string;
}
