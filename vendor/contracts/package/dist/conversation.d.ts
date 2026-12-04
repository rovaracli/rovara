import { z } from "zod";
import { type SlackRequestMessage } from "./slack.js";
/**
 * Spec 062: a conversation, a person and a request without Slack's types, so any channel adapter can reach the
 * core. Slack keeps its exact keys: a Slack subject is the three-segment thread subject and its owner issuer is
 * `slack-thread`, so no stored row or workspace owner key moves.
 */
export declare const SLACK_CHANNEL = "slack";
/** A channel adapter's ID, such as `slack` or `whatsapp`. */
export declare const ChannelIdSchema: z.ZodString;
/** An adapter's own ID for a tenant, space, thread, user or event. Never `/`, so a subject splits unambiguously. */
export declare const ChannelOpaqueIdSchema: z.ZodString;
export declare const ConversationRefSchema: z.ZodObject<{
    channel: z.ZodString;
    tenant: z.ZodString;
    space: z.ZodString;
    thread: z.ZodString;
}, z.core.$strict>;
export type ConversationRef = z.infer<typeof ConversationRefSchema>;
export declare const ActorRefSchema: z.ZodObject<{
    channel: z.ZodString;
    tenant: z.ZodString;
    userId: z.ZodString;
}, z.core.$strict>;
export type ActorRef = z.infer<typeof ActorRefSchema>;
/** One message from a channel adapter, as the request queue carries it. `eventId` is what duplicates are dropped by. */
export declare const InboundMessageSchema: z.ZodObject<{
    version: z.ZodLiteral<2>;
    channel: z.ZodString;
    eventId: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    actor: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>;
    text: z.ZodString;
    receivedAt: z.ZodString;
    addressed: z.ZodOptional<z.ZodBoolean>;
    messageId: z.ZodOptional<z.ZodString>;
    viaApp: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type InboundMessage = z.infer<typeof InboundMessageSchema>;
/** `<tenant>/<space>/<thread>` for Slack (today's thread subject), `<channel>/<tenant>/<space>/<thread>` otherwise. */
export declare function conversationSubject(ref: ConversationRef): string;
/** The reference a subject names: three segments are Slack, four are another channel. */
export declare function parseConversationSubject(subject: string): ConversationRef;
/** The issuer a conversation's workspace owner key is hashed with. Never an OIDC issuer, which is an https URL. */
export declare function conversationOwnerIssuer(channel: string): string;
export declare function conversationFromSlackThread(thread: {
    teamId: string;
    channelId: string;
    threadTs: string;
}): ConversationRef;
export declare function slackThreadOf(ref: ConversationRef): {
    teamId: string;
    channelId: string;
    threadTs: string;
};
export declare function actorFromSlackRequester(requester: {
    teamId: string;
    userId: string;
}): ActorRef;
export declare function slackRequesterOf(actor: ActorRef): {
    teamId: string;
    userId: string;
};
export declare function inboundFromSlackRequest(message: SlackRequestMessage): InboundMessage;
/** Throws unless the message is on Slack and every ID, the event ID included, has Slack's form. */
export declare function slackRequestFromInbound(message: InboundMessage): SlackRequestMessage;
/**
 * A queued body as the Slack request the Slack service handles, whichever version ingress wrote; undefined for
 * anything else, including a valid message on another channel. Lets ingress and the service deploy in either order.
 */
export declare function readSlackRequestMessage(value: unknown): SlackRequestMessage | undefined;
