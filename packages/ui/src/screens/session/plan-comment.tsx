import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createApiClient } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { useTaskAction } from "../../api/task-action.js";
import { useWorkApi, type ReadComment } from "../../api/work.js";
import { useAppHost } from "../../host.js";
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
 // A comment is one line that can be sent again, so a read of the task's comments that succeeds settles an unconfirmed press (the saved record is released) and the person sees the comments as they are. Check does it on
 // demand; it also happens once by itself when the panel opens, so a record left by an older version (a comment refused plainly used to be kept as "unknown" for good) never greets a person who did nothing.
 const settle = async () => {
  if (taskId === undefined) return;
  const released = await action.release(() => work.comments(taskId));
  await query.invalidateQueries({ queryKey: ["work", "comments", taskId] });
  if (!released) throw new ApiError(0, "CHECK_NOT_SETTLED", "Couldn't check this task's comments.");
 };
 const stale = action.unconfirmed ? action.recovery.entry?.requestId : undefined;
 useEffect(() => { if (stale !== undefined) void settle().catch(() => undefined); }, [stale, taskId]); // eslint-disable-line react-hooks/exhaustive-deps
 const notice = taskId === undefined ? null : <TaskActionNotice key={action.pendingKey} pending={action.unconfirmed} recovery={action.recovery} taskHref={taskHref} check={settle} />;
 return { comment, notice };
}
