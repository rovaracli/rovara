import { z } from "zod";
/** An event id: the key a collector drops duplicates by, so a retry of the same event is harmless. Letters, digits and `_ . : -`. */
export declare const EventIdSchema: z.ZodString;
/** A company id as the log carries it (a deployment's own id; never a display name). */
export declare const EventCompanySchema: z.ZodString;
/** The time of an event: UTC with milliseconds, written exactly as `Date.prototype.toISOString` writes it, so two writers never spell one moment two ways. */
export declare const EventTimeSchema: z.ZodString;
/** A dotted name (an action, a setting key): lower-case words joined by `.`, `-` or `:`. */
export declare const DOTTED_NAME: RegExp;
/** A reason code: lower-case words and `_`. A code, never a sentence. */
export declare const REASON_CODE: RegExp;
/** A fingerprint: a SHA-256 digest as 64 lower-case hex characters. */
export declare const FingerprintSchema: z.ZodString;
/** A name of something an event is about (a task, a project): a short id, not text. */
export declare const SubjectIdSchema: z.ZodString;
/** The readable name of a person or thing, kept beside its id. Erasable by design (the chained record keeps only a fingerprint). */
export declare const DisplayNameSchema: z.ZodString;
/**
 * What a READER holds the same members to: far looser than the writer's patterns, because a reader that refuses a row for a longer id, a company id of another shape or a time without milliseconds leaves a hole
 * in the trail. An id and a company are non-empty text up to a size; a time is any text that reads as a date (`Date.parse`).
 */
export declare const ReaderEventIdSchema: z.ZodString;
export declare const ReaderCompanySchema: z.ZodString;
export declare const ReaderTimeSchema: z.ZodString;
/** What a list reader returns: the entries that read, and how many it could not read (so a screen can say "N entries could not be read" instead of showing a trail with holes). */
export interface ReadList<T> {
    events: T[];
    skipped: number;
}
/** The most entries a list on an event may hold. */
export declare const EVENT_LIST_MAX = 8;
