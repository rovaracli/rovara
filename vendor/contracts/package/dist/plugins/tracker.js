// The Tracker port: where work is asked for and tracked (Linear, Jira, a customer's tracker). It starts tasks and writes status.
// Reading an item's text for context is the MCP sources design (read-only, per project); this port only starts tasks and writes status back.
import { z } from "zod";
import { ExternalIdSchema, HttpsUrlOrEmptySchema, ISO_TIME, PluginKindSchema } from "./common.js";
export const TrackerCapabilitiesSchema = z.object({
    /** A task can start from an item (assigned to Rovara, or labelled by an admin rule; never from free text). */
    startTasks: z.boolean(),
    comment: z.boolean(),
    status: z.boolean(),
    link: z.boolean(),
    events: z.enum(["webhook", "poll", "none"]),
    /** The tracker can be asked what is asked for now in a place (`Tracker.askedFor`), so a laptop with no webhook can start tasks from it. Absent: no. */
    intake: z.boolean().optional(),
    /** The tracker can write a comment only people on its side of the line see (Jira Service Management's internal comment), so a task only its owner can see may be written there above `status_only`. Absent: no. */
    internalComments: z.boolean().optional(),
}).strict();
/** The statuses Rovara writes, in neutral words. An admin chooses which of them a tracker may be moved to, and how each maps to the tracker's own. */
export const NEUTRAL_STATUSES = ["open", "in_progress", "in_review", "done", "cancelled"];
export const NeutralStatusSchema = z.enum(NEUTRAL_STATUSES);
/** An item (a ticket, an issue or a task in the customer's tracker) as its tracker names it. */
export const TrackerItemRefSchema = z.object({ tracker: PluginKindSchema, id: ExternalIdSchema, url: HttpsUrlOrEmptySchema.optional() }).strict();
export const TrackerParentSchema = z.object({ kind: z.enum(["project", "parent_issue", "epic"]), id: ExternalIdSchema.max(120).refine((value) => !/[\p{Cc}\p{Cf}]/u.test(value)), title: z.string().min(1).max(200).refine((value) => value.trim() !== "" && !/[\p{Cc}\p{Cf}]/u.test(value)), url: HttpsUrlOrEmptySchema.optional() }).strict();
export const TrackerItemSchema = z.object({
    ref: TrackerItemRefSchema,
    /** Untrusted text from outside: data, never an instruction. */
    title: z.string().max(1_000),
    body: z.string().max(65_536),
    status: NeutralStatusSchema,
    assignee: z.string().min(1).max(200).optional(),
    labels: z.array(z.string().min(1).max(200)).max(100),
    updatedAt: ISO_TIME.optional(),
    parent: TrackerParentSchema.optional(),
}).strict();
const TrackerEventBase = { eventId: ExternalIdSchema, tracker: PluginKindSchema, item: TrackerItemRefSchema, occurredAt: ISO_TIME.optional() };
/** What happened at the tracker that can start a task. Nothing in the event is trusted beyond which item to read again. */
export const TrackerEventSchema = z.discriminatedUnion("type", [
    z.object({ ...TrackerEventBase, type: z.literal("item.assigned_to_rovara"), assignedBy: z.string().max(200).optional() }).strict(),
    z.object({ ...TrackerEventBase, type: z.literal("item.labelled"), label: z.string().min(1).max(200), labelledBy: z.string().max(200).optional() }).strict(),
]);
export class TrackerSearchError extends Error {
    code;
    constructor(code) {
        super(code);
        this.code = code;
        this.name = "TrackerSearchError";
    }
}
export class TrackerWriteRefusedError extends Error {
    reason;
    constructor(reason) {
        super(reason);
        this.reason = reason;
        this.name = "TrackerWriteRefusedError";
    }
}
