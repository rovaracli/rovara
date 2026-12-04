import type { AuditEvent } from "./audit-sink.js";
/** Text a store keeps as given: no unpaired surrogate (SQLite turns one into U+FFFD) and no NUL character (it cuts the text short when read back). */
export declare function storableText(value: string): boolean;
/** The most bytes of an event's details. A record is facts for a reader, not a document store. */
export declare const AUDIT_DETAILS_MAX_BYTES: number;
/** The trail could not take the event (a bad event, a write that failed, or an event id reused for other facts). The change it was to record must not be made. */
export declare class AuditLogError extends Error {
    constructor(message: string, options?: {
        cause?: unknown;
    });
}
/** Throws `AuditLogError` for an event the trail will not hold. */
export declare function checkAuditEvent(event: AuditEvent): void;
