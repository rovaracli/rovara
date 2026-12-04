import { z } from "zod";
import { signWebhook, type WebhookVerification } from "../channel-adapter.js";
import { type CodeMilestoneKind } from "../rovara-code.js";
export declare const OUTBOUND_EVENT_VERSION = 1;
/** The most JSON bytes of an event's `data`. Events carry facts and references, not documents. */
export declare const OUTBOUND_EVENT_DATA_MAX_BYTES: number;
export declare const OUTBOUND_EVENT_ARTIFACTS_MAX = 50;
/** An event type: the same shape as any open event type (dotted lower-case words). Milestones are `task.<milestone>`. */
export declare const OutboundEventTypeSchema: z.ZodString;
/** The event type for a task milestone (`plan_ready` is `task.plan_ready`). */
export declare function outboundEventTypeOfMilestone(kind: CodeMilestoneKind): string;
/** The event types the task milestones give, in the milestones' order. */
export declare const OUTBOUND_MILESTONE_EVENT_TYPES: readonly string[];
/**
 * A reference to an artifact (a plan, a check report, review findings, a pull request), never its content. A receiver that may see it reads it from Rovara with its own access (the `url`, when there is one,
 * is a page that checks who is asking); the `digest` says which exact version the event is about.
 */
export declare const OutboundArtifactRefSchema: z.ZodObject<{
    kind: z.ZodString;
    id: z.ZodString;
    digest: z.ZodOptional<z.ZodString>;
    url: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type OutboundArtifactRef = z.infer<typeof OutboundArtifactRefSchema>;
export declare const OutboundEventSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    type: z.ZodString;
    company: z.ZodString;
    project: z.ZodOptional<z.ZodString>;
    subject: z.ZodOptional<z.ZodObject<{
        kind: z.ZodString;
        id: z.ZodString;
    }, z.core.$strict>>;
    createdAt: z.ZodString;
    data: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>>;
    artifacts: z.ZodDefault<z.ZodArray<z.ZodObject<{
        kind: z.ZodString;
        id: z.ZodString;
        digest: z.ZodOptional<z.ZodString>;
        url: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type OutboundEvent = z.infer<typeof OutboundEventSchema>;
export type OutboundEventInput = z.input<typeof OutboundEventSchema>;
/** A new event id, in the shape channel events use. */
export declare function outboundEventId(): string;
/** The signed message for an event: the exact body, and the three Standard Webhooks headers (`webhook-id`, `webhook-timestamp`, `webhook-signature`), as for a channel event. Throws for an event that is not valid. */
export declare function signOutboundEvent(input: {
    secret: string;
    event: OutboundEventInput;
    timestamp: number;
}): {
    body: string;
    headers: Record<string, string>;
};
export type OutboundVerification = {
    ok: true;
    event: OutboundEvent;
} | Exclude<WebhookVerification, {
    ok: true;
}> | {
    ok: false;
    reason: "bad_event";
} | {
    ok: false;
    reason: "id_mismatch";
};
/** What a receiver does: checks the signature and the time, then the event, and that the `webhook-id` header is the event's `id`. The same check as for a channel event, then the event's own shape. */
export declare function verifyOutboundEvent(input: {
    secret: string;
    headers: Record<string, string | undefined>;
    body: string;
    nowSeconds: number;
    toleranceSeconds?: number;
}): OutboundVerification;
/** The signature of an outbound event body, for a receiver that wants to compare it itself. The same function a channel event is signed with. */
export declare const signOutboundBody: typeof signWebhook;
/** What an `outbound-events` adapter is: it sends events somewhere (a webhook, a bus, a file) and nothing else. */
export interface OutboundEventsAdapter {
    /** Which event types it wants; absent: every type. Rovara does not call `deliver` for a type it does not accept. */
    accepts?(type: string): boolean;
    /**
     * Sends one event. AT LEAST ONCE: the same `event.id` may arrive again after a failure, so a receiver (and the adapter) drops a repeat. A rejection means "not delivered; try again". The event is
     * already a valid `OutboundEvent`, built by Rovara; the adapter signs it with its own secret (`signOutboundEvent`) when it sends over HTTP.
     */
    deliver(event: OutboundEvent): Promise<void>;
}
