import { z } from "zod";
/** An event source, tracker or intake system id: lower-case words, digits, hyphens and underscores (the shape `IntakeSystemSchema` already uses). */
export declare const OpenSourceIdSchema: z.ZodString;
/** An event type: dotted lower-case words, such as `issue.created` or `item.assigned_to_rovara`. */
export declare const OpenEventTypeSchema: z.ZodString;
/**
 * What an adapter declares about the events it can start work from: for each event type, the keys a trigger may filter on. The source id is the adapter's own kind (a tracker called `examplehost`
 * registers the source `examplehost`).
 */
export declare const EventSourceRegistrationSchema: z.ZodObject<{
    types: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type EventSourceRegistration = z.infer<typeof EventSourceRegistrationSchema>;
/** A source id with its declaration: what a caller holds after reading the registry. */
export interface RegisteredEventSource extends EventSourceRegistration {
    source: string;
}
export declare function isBuiltInEventSource(source: string): boolean;
export interface SkippedEventSource {
    source: string;
    /** `built_in_id`: the id belongs to a built-in source (a Linear or Jira tracker's natural kind), so its registration is not used; `duplicate`: another registration has it; `invalid`: the id or its types are not well formed. */
    reason: "built_in_id" | "duplicate" | "invalid";
}
/**
 * The event sources a trigger may name: the built-in ones and the registered ones. One registration that cannot be used is SKIPPED and reported, it never fails the others (a tracker whose kind is `jira`
 * must not make every trigger check fail): a plug-in adds a source, it cannot take over `github`, and the built-in entry of that name stays the one in force. Returns a map from source id to its event types
 * and their filter keys, and the registrations that were skipped (for a log line or the admin page).
 */
export declare function eventSourceCatalog(registered: readonly RegisteredEventSource[]): {
    sources: ReadonlyMap<string, Readonly<Record<string, readonly string[]>>>;
    skipped: SkippedEventSource[];
};
/**
 * Why a trigger's event spec is not allowed, in plain words; `[]` when it is. An unknown source, an unknown type, a filter key the type does not take and a filter with too many values are refused.
 */
export declare function checkEventTrigger(spec: {
    source: string;
    type: string;
    filter?: Readonly<Record<string, readonly string[]>> | undefined;
}, registered: readonly RegisteredEventSource[]): string[];
