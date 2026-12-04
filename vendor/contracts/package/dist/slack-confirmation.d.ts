import { z } from "zod";
/** Block Kit action IDs on a confirmation message (feature 014). */
export declare const CONFIRM_APPROVE_ACTION = "agentx_confirm_approve";
export declare const CONFIRM_CANCEL_ACTION = "agentx_confirm_cancel";
/** Spec 062 Phase 7c2: a confirmation's Approve or Cancel, pressed in Slack, as a channel action valued `yes` or `cancel`. */
export declare const SLACK_CONFIRMATION_ACTION_ID = "slack.confirmation";
/** A pending confirmation answers for 24 hours; after that a "yes" hears that it expired. */
export declare const CONFIRMATION_TTL_MS: number;
/** A member's typed answer to a confirmation (feature 014). */
export type ConfirmationReply = "yes" | "yes_to_all" | "cancel";
/**
 * "yes" and plain synonyms, "yes to all in this thread", or "cancel"; anything else is an ordinary
 * request. The Slack ingress and the Slack service both use it, so they agree on what an answer is.
 */
export declare function parseConfirmationReply(text: string): ConfirmationReply | undefined;
export declare const ConfirmationCallSchema: z.ZodObject<{
    tool: z.ZodString;
    argumentsHash: z.ZodString;
    summary: z.ZodString;
    kind: z.ZodEnum<{
        admin: "admin";
        deny: "deny";
        destructive: "destructive";
        unchecked: "unchecked";
        hint: "hint";
        bulk: "bulk";
        classifier: "classifier";
    }>;
}, z.core.$strict>;
/**
 * The calls one turn blocked, waiting for the requester (one per thread; a newer one replaces it).
 * `retiredAt` and `usedBy` mark a tombstone: the confirmation was used, cancelled, superseded or
 * expired, and any later "yes" for it hears that it is no longer pending.
 */
export declare const PendingConfirmationSchema: z.ZodObject<{
    confirmationId: z.ZodUUID;
    requesterId: z.ZodString;
    calls: z.ZodArray<z.ZodObject<{
        tool: z.ZodString;
        argumentsHash: z.ZodString;
        summary: z.ZodString;
        kind: z.ZodEnum<{
            admin: "admin";
            deny: "deny";
            destructive: "destructive";
            unchecked: "unchecked";
            hint: "hint";
            bulk: "bulk";
            classifier: "classifier";
        }>;
    }, z.core.$strict>>;
    postedAt: z.ZodString;
    expiresAt: z.ZodString;
    retiredAt: z.ZodOptional<z.ZodString>;
    usedBy: z.ZodOptional<z.ZodString>;
    replacedRequesterId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ConfirmationCall = z.infer<typeof ConfirmationCallSchema>;
export type PendingConfirmation = z.infer<typeof PendingConfirmationSchema>;
export type ConfirmationClick = "approve" | "cancel";
/** The digest an approval request carries: the confirmation and each call it lists, so a decision binds to exactly those. */
export declare function confirmationDigest(confirmation: Pick<PendingConfirmation, "confirmationId" | "calls">): string;
/** FR-032: a confirmation an administrator's policy asked for is step-up kind `admin`; any other is `other`. */
export declare function confirmationApprovalKind(confirmation: Pick<PendingConfirmation, "calls">): "admin" | "other";
/** The Slack threads table item that holds a thread's confirmation. */
export declare function confirmationKey(subject: string): {
    pk: string;
    sk: string;
};
/** Reads a stored confirmation item; the tombstone fields live beside it. Undefined when absent or unreadable. */
export declare function pendingConfirmationFromItem(item: Record<string, unknown> | undefined): PendingConfirmation | undefined;
/**
 * The Slack event ID of a button click, derived from the confirmation, so the queue message keeps
 * today's strict SlackRequestMessageSchema, a repeated click is dropped as a duplicate event, and
 * the Slack service knows which confirmation the click was for. `postedAt` (the stored
 * confirmation's) is appended as hex epoch milliseconds: a redelivered request re-posts the same
 * confirmation ID with a later postedAt, and its click must not reuse the earlier click's event ID,
 * which the ingress's EVENT# claim, the queue's deduplication and the turn's idempotency keys would
 * all treat as already handled.
 */
export declare function confirmationClickEventId(confirmationId: string, click: ConfirmationClick, postedAt?: string): string;
export declare function parseConfirmationClickEventId(eventId: string): {
    click: ConfirmationClick;
    confirmationId: string;
} | undefined;
/** Slack refuses a section whose text is longer than this. */
export declare const SLACK_SECTION_TEXT_LIMIT = 3000;
/** The confirmation message: its text, then Approve and Cancel buttons whose value is the confirmation ID. */
export declare function confirmationBlocks(text: string, confirmationId: string): unknown[];
/** The same message once answered: the text, and a line saying who answered, with no buttons. */
export declare function answeredConfirmationBlocks(text: string, note: string): unknown[];
