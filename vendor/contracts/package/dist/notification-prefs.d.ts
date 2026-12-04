import { z } from "zod";
export declare const NOTIFY_CHANNELS: readonly ["slack", "email", "both"];
export type NotifyChannel = (typeof NOTIFY_CHANNELS)[number];
/** At most one message per person per channel in this many minutes: what happens in between is batched into the next one, so a busy task never floods anyone. */
export declare const NOTIFY_BATCH_MINUTES = 15;
/** The most tasks one message lists; more are counted ("and 3 more"). */
export declare const NOTIFY_ITEMS_MAX = 10;
/** The account page's address for the setting (the "change how I'm notified" link). */
export declare const NOTIFY_SETTINGS_PATH = "/app/account#notifications";
/** What the setting says when the install has no email sender. */
export declare const NOTIFY_EMAIL_UNAVAILABLE = "Email isn't set up here; we'll use Slack.";
/** `PUT /v1/app/me/notifications`. Choosing email (or both) again turns email back on after an unsubscribe. `emailUnsubscribed: true` is the email's unsubscribe. */
export declare const NotificationPrefsBodySchema: z.ZodUnion<readonly [z.ZodObject<{
    channel: z.ZodEnum<{
        slack: "slack";
        email: "email";
        both: "both";
    }>;
}, z.core.$strict>, z.ZodObject<{
    emailUnsubscribed: z.ZodLiteral<true>;
}, z.core.$strict>]>;
export type NotificationPrefsBody = z.infer<typeof NotificationPrefsBodySchema>;
/**
 * What the person's setting is and what it means now: `channel` is what they chose (or the default when `chosen` is false); `slackLinked` and `emailAvailable` (the install has an email sender and the
 * person has an address) say whether each channel can reach them; `emailUnsubscribed` is set by the email's unsubscribe link; `effective` is where messages actually go.
 */
export declare const NotificationPrefsViewSchema: z.ZodObject<{
    channel: z.ZodEnum<{
        slack: "slack";
        email: "email";
        both: "both";
    }>;
    chosen: z.ZodBoolean;
    slackLinked: z.ZodBoolean;
    emailAvailable: z.ZodBoolean;
    emailUnsubscribed: z.ZodBoolean;
    effective: z.ZodObject<{
        slack: z.ZodBoolean;
        email: z.ZodBoolean;
    }, z.core.$strict>;
}, z.core.$strict>;
export type NotificationPrefsView = z.infer<typeof NotificationPrefsViewSchema>;
export declare const NotificationPrefsViewReaderSchema: z.ZodType<{
    channel: "slack" | "unknown" | "email" | "both";
    chosen: boolean;
    slackLinked: boolean;
    emailAvailable: boolean;
    emailUnsubscribed: boolean;
    effective: {
        slack: boolean;
        email: boolean;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    channel: "slack" | "unknown" | "email" | "both";
    chosen: boolean;
    slackLinked: boolean;
    emailAvailable: boolean;
    emailUnsubscribed: boolean;
    effective: {
        slack: boolean;
        email: boolean;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown>>;
/** The default channel: Slack when the person's Slack is linked, else email. */
export declare const defaultNotifyChannel: (slackLinked: boolean) => NotifyChannel;
/** Where messages go for a setting: the chosen channels that can reach the person. When email is chosen but can't be sent (no sender here, or the person unsubscribed), Slack is used if linked ("we'll use Slack"). */
export declare function effectiveNotify(input: {
    channel: NotifyChannel;
    slackLinked: boolean;
    emailAvailable: boolean;
    emailUnsubscribed: boolean;
}): {
    slack: boolean;
    email: boolean;
};
