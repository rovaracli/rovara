/** The longest subject, in characters. One line. */
export declare const EMAIL_SUBJECT_MAX = 200;
/** The most bytes of the text body (and, separately, of the HTML body). */
export declare const EMAIL_BODY_MAX_BYTES: number;
export interface EmailMessage {
    /** The company the email is sent for (an adapter may keep per-company limits). */
    companyId: string;
    /** What kind of email it is (`attention`, `invite`). */
    purpose: string;
    /** One plain address. */
    to: string;
    subject: string;
    text: string;
    html?: string;
    /** An https link that stops this kind of email (the mail client's own unsubscribe offer). */
    unsubscribeUrl?: string;
    /** An absolute time (Date.now milliseconds) by which the send gives up with `unavailable`. Absent: the adapter's own limit. */
    deadline?: number;
}
export interface EmailCapabilities {
    /** Whether this adapter can send at all. The core asks before it offers email or picks it for a notice (a person's choice falls back to another channel when false). */
    available: boolean;
    /** The HTML form is sent beside the text. */
    html: boolean;
    /** The mail client's unsubscribe offer is set from `unsubscribeUrl`. */
    unsubscribeHeader: boolean;
}
export type EmailErrorCode = 
/** A message this adapter will not send. Never retried. */
"refused"
/** The transport could not take it now. Retry later. */
 | "unavailable";
export declare class EmailError extends Error {
    readonly code: EmailErrorCode;
    constructor(code: EmailErrorCode, message: string);
    get retryable(): boolean;
}
export interface EmailSender {
    readonly capabilities: EmailCapabilities;
    /** Throws `EmailError`. */
    send(message: EmailMessage): Promise<void>;
    close?(): Promise<void> | void;
}
/** The unsubscribe link as an adapter sends it: the parsed link's normal form (`URL.href`), never the raw text. `undefined` when it is not a link. */
export declare function emailUnsubscribeHref(value: string): string | undefined;
/** Whether a string is one plain address this port sends to. */
export declare const isPlainEmailAddress: (value: string) => boolean;
/**
 * Why a message must be refused, in a fixed sentence, or `undefined` when it may be sent. Every adapter checks with this before it reaches its transport, so all refuse
 * the same messages the same way. It never quotes the message.
 */
export declare function emailRefusal(message: EmailMessage): string | undefined;
