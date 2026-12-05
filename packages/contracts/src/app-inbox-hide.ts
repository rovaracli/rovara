import { z } from "zod";
import { forwardReader } from "./forward-reader.js";
import { INBOX_READ_IDS_MAX, InboxIdSchema, InboxItemSchema } from "./app-inbox.js";

/**
 * Dismiss and snooze (Batch 1204AD): a person hides an inbox item for THEMSELVES. It never changes the task or its pull request, and nobody else's list.
 * Cloud answers `POST /v1/app/inbox/hide`, `POST /v1/app/inbox/unhide` and `GET /v1/app/inbox?view=hidden` from Rovara Code as the signed-in person. All of it is
 * additive and optional: a Code that has none of it answers 404 or 501 (or NOT_ON_CODE_YET) and the app hides the controls.
 */

export const INBOX_HIDE_MODES = ["dismiss", "snooze"] as const;
export type InboxHideMode = (typeof INBOX_HIDE_MODES)[number];

/**
 * The kinds of inbox row a person may hide. A row whose kind still needs them (needs_you, ready: a plan or decision to answer, a pull request to review), is blocking (paused: a limit stop) or failed is never hidden: those
 * stay until the work is dealt with, and Home counts that work. Only a finished-work notice (done) can be dismissed or snoozed.
 */
export const INBOX_HIDEABLE_KINDS = ["done"] as const;

/** The words said once, in the snooze menu or the toast (the item is hidden for this person only). */
export const INBOX_HIDDEN_FOR_YOU_WORDS = "Hidden for you only. The task and pull request don't change.";
/** Shown when Code answers 404 or 501 to a hide, unhide or hidden list: this install's Code does not hide items yet. */
export const INBOX_HIDE_NOT_AVAILABLE_TEXT = "Hiding items isn't available on this install yet.";

/** `POST /v1/app/inbox/hide`: `until` is for a snooze only, and a snooze names it. */
export const InboxHideBodySchema = z.object({
  requestId: z.string().uuid(),
  ids: z.array(InboxIdSchema).min(1).max(INBOX_READ_IDS_MAX),
  mode: z.enum(INBOX_HIDE_MODES),
  until: z.string().datetime().optional(),
}).strict().superRefine((body, context) => {
  if (body.mode === "snooze" && body.until === undefined) context.addIssue({ code: "custom", path: ["until"], message: "a snooze names when it ends" });
  if (body.mode === "dismiss" && body.until !== undefined) context.addIssue({ code: "custom", path: ["until"], message: "a dismiss has no end" });
});
export type InboxHideBody = z.infer<typeof InboxHideBodySchema>;

export const InboxHideResponseSchema = z.object({
  hidden: z.array(z.object({ id: InboxIdSchema, mode: z.enum(INBOX_HIDE_MODES), until: z.string().datetime().optional() }).strict()).max(INBOX_READ_IDS_MAX),
}).strict();
export const InboxHideResponseReaderSchema = forwardReader(InboxHideResponseSchema);

/** `POST /v1/app/inbox/unhide`. */
export const InboxUnhideBodySchema = z.object({ requestId: z.string().uuid(), ids: z.array(InboxIdSchema).min(1).max(INBOX_READ_IDS_MAX) }).strict();
export type InboxUnhideBody = z.infer<typeof InboxUnhideBodySchema>;
export const InboxUnhideResponseSchema = z.object({ restored: z.array(InboxIdSchema).max(INBOX_READ_IDS_MAX) }).strict();
export const InboxUnhideResponseReaderSchema = forwardReader(InboxUnhideResponseSchema);

/** How and since when an item is hidden. `stillBlocking`: the item is a money or safety stop (a spending limit) that keeps blocking after it is hidden, when Code says so. */
export const InboxHiddenSchema = z.object({
  mode: z.enum(INBOX_HIDE_MODES),
  until: z.string().datetime().optional(),
  since: z.string().datetime(),
  stillBlocking: z.boolean().optional(),
}).strict();
export type InboxHidden = z.infer<typeof InboxHiddenSchema>;

/** One row of `GET /v1/app/inbox?view=hidden`: the inbox row and how it is hidden. */
export const InboxHiddenItemSchema = InboxItemSchema.extend({ hidden: InboxHiddenSchema, stillBlocking: z.boolean().optional() }).strict();
export type InboxHiddenItem = z.infer<typeof InboxHiddenItemSchema>;
export const InboxHiddenPageSchema = z.object({
  items: z.array(InboxHiddenItemSchema).max(100),
  nextCursor: z.string().regex(/^[A-Za-z0-9_-]{1,200}$/u).optional(),
}).strict();
export const InboxHiddenPageReaderSchema = forwardReader(InboxHiddenPageSchema);
