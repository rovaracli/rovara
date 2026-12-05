import { useEffect, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createApiClient } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { useTaskAction } from "../../api/task-action.js";
import { UNKNOWN_EXIT_MS } from "../../safe-action.js";
import { useWorkApi, type ReadComment } from "../../api/work.js";
import { useAppHost, type AppHost } from "../../host.js";
import { TaskActionNotice } from "./TaskActionNotice.js";

/** The documents a comment can be pinned to (Code's `CreateCommentRequest.document`). */
export type CommentDocument = "requirements" | "design" | "plan";
export type PostComment = (anchor: string, text: string, replyTo?: string) => Promise<void>;

/**
 * The one line that says who reads a comment, drawn beside every comment box (G1204-146). Comments are for the people on the task; Rovara acts only on a decision, so anything it should do goes through Request changes.
 */
export const COMMENTS_WHO_READS = "Comments are for the people on this task. Rovara does not read them. To have Rovara change something, use Request changes.";

/** The comments pinned to one passage of one document. A comment from a Code that names no document is the plan's (the only document that took comments before). */
export function commentsOn(comments: readonly ReadComment[], document: CommentDocument, anchor: string): ReadComment[] {
 return comments.filter(entry => entry.anchor === anchor && (entry.document ?? "plan") === document);
}
/** How many comments sit on a document, replies included. */
export const commentCount = (comments: readonly ReadComment[], document: CommentDocument): number => comments.filter(entry => (entry.document ?? "plan") === document).length;

/** What a person reads when the comments of a task cannot be read here at all (the route is not connected on this installation, or not allowed): nothing was saved, so nothing is unconfirmed. */
export const COMMENTS_NOT_AVAILABLE = "Comments aren't available on this installation yet.";
// Tasks whose comments this page found refused (one record release says so for the task's three panels and its full page, which each hold their own copy of the hook).
const refused = new WeakMap<AppHost, Set<string>>(), refusedListeners = new Set<() => void>();
const markRefused = (host: AppHost, subject: string) => { let held = refused.get(host);if (held === undefined) { held = new Set();refused.set(host, held); }held.add(subject);for (const listener of refusedListeners) listener(); };
/**
 * A comment is one line that can be sent again, so a read of the task's comments settles an unconfirmed press: the saved record is released and the person sees the comments as they are. Check does it on demand. It also
 * happens once by itself when the panel opens, for a record at least ten minutes old (an older version kept a refused comment as "unknown" for good; a person who did nothing must not be greeted by it), while a press that
 * only just lost its answer keeps saying so until Check. A read the server refuses (501 not connected, 403) releases the record at once and says in plain words that comments are not available here.
 */
export function useCommentRecordRelease(action: ReturnType<typeof useTaskAction>, subject: string, read: (() => Promise<unknown>) | undefined, after: () => Promise<unknown>): { settle: () => Promise<void>; unavailable: string | undefined } {
 const host = useAppHost();
 const unavailable = useSyncExternalStore(listener => { refusedListeners.add(listener);return () => { refusedListeners.delete(listener); }; }, () => refused.get(host)?.has(subject) === true ? COMMENTS_NOT_AVAILABLE : undefined, () => undefined);
 const run = async (options: { minAgeMs?: number }) => {
  if (read === undefined) return "kept";
  const result = await action.release(read, options);
  if (result === "refused") markRefused(host, subject);
  await after();
  return result;
 };
 const settle = async () => { if (await run({}) === "kept") throw new ApiError(0, "CHECK_NOT_SETTLED", "Couldn't check this task's comments."); };
 const stale = action.unconfirmed ? action.recovery.entry?.requestId : undefined;
 useEffect(() => { if (stale !== undefined) void run({ minAgeMs: UNKNOWN_EXIT_MS }).catch(() => undefined); }, [stale, read === undefined]); // eslint-disable-line react-hooks/exhaustive-deps
 return { settle, unavailable };
}

/**
 * Posts a comment on a document of the task the way the full task page does (the same route and the same saved-request record, so a press that was not confirmed is shared between the two pages), then reads the
 * task's comments again. `notice` is the page's read-only recovery for a press whose answer did not arrive.
 */
export function usePlanCommenter(taskId: string | undefined, document: CommentDocument, taskHref: string): { comment: PostComment | undefined; notice: React.ReactNode } {
 const host = useAppHost(), query = useQueryClient(), work = useWorkApi(), action = useTaskAction(host, "plan-comment:" + (taskId ?? ""), taskId !== undefined);
 const comment: PostComment | undefined = taskId === undefined ? undefined : async (anchor, text, replyTo) => {
  const body = { requestId: crypto.randomUUID(), document, text, anchor, ...(replyTo === undefined ? {} : { replyTo }) };
  const result = await action.run("comment", body, frozen => createApiClient(host).send("POST", "/v1/app/tasks/" + encodeURIComponent(taskId) + "/comments", frozen, { parse: (value: unknown) => value }, { retry: "never", pendingIsUnknown: true }));
  if (result.kind !== "done") throw new ApiError(409, "PENDING", "Your comment is waiting for confirmation.");
  await query.invalidateQueries({ queryKey: ["work", "comments", taskId] });
 };
 const { settle, unavailable } = useCommentRecordRelease(action, taskId ?? "", taskId === undefined ? undefined : () => work.comments(taskId), () => query.invalidateQueries({ queryKey: ["work", "comments", taskId] }));
 const notice = taskId === undefined ? null : <TaskActionNotice key={action.pendingKey} pending={action.unconfirmed} recovery={action.recovery} taskHref={taskHref} check={settle} unavailable={unavailable} />;
 return { comment, notice };
}
