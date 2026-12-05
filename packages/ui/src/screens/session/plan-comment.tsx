import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createApiClient } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { useTaskAction } from "../../api/task-action.js";
import { UNKNOWN_EXIT_MS } from "../../safe-action.js";
import { useTaskComments, useWorkApi, type CommentReaderRole, type ReadComment, type ReadCommentHandled } from "../../api/work.js";
import { useAppHost, type AppHost } from "../../host.js";
import { TaskActionNotice } from "./TaskActionNotice.js";

/** The documents a comment can be pinned to (Code's `CreateCommentRequest.document`). */
export type CommentDocument = "requirements" | "design" | "plan";
export type PostComment = (anchor: string, text: string, replyTo?: string) => Promise<void>;

/** What a person reads over a comment box while the review is waiting and they are the owner or on People: the comment is sent to Rovara with Request changes. */
export const COMMENTS_GO_TO_ROVARA = "Comments here go to Rovara when you press Request changes.";
/** What every other reader sees (a viewer, a comment after approval, an old version): people read these, Rovara does not. */
export const COMMENTS_ARE_NOTES = "Comments here are notes for people.";
/** Over the conversation's own comment box (messages between the people on a task, not comments on a document): Rovara does not read these; its review reads the comments on the documents. */
export const TALK_COMMENTS_ARE_NOTES = "Messages here are notes for the people on this task. To have Rovara change something, comment on the plan, design or requirements, then press Request changes.";
/** The small label on each comment, from the kind Code decided when it was posted. */
export const COMMENT_KIND_WORDS = { review: "Rovara reads this when you request changes", note: "Note for people" } as const;
/** A person who can read comments here but not write them (a People viewer). */
export const COMMENTS_READ_ONLY = "You can read the comments here. You can't add any.";

/**
 * Where a person stands on this document's comments. `goesToRovara`: the document's review is waiting and the reader is the owner or on People, so a new comment is a review (Code decides again). `mayResolve`: only the owner
 * and People members resolve. A viewer comments (as a note) but never resolves; a People viewer cannot comment at all. A reader the page cannot place (`role` unknown) claims nothing: notes, no Resolve.
 */
export interface CommentStanding { role: CommentReaderRole | undefined; goesToRovara: boolean; mayComment: boolean; mayResolve: boolean; /** The comments of this installation cannot be read or posted (an older Code). */ unavailable: boolean; /** The document's current version: a comment from another version says which. */ version: number | undefined }
export function commentStanding(input: { role: CommentReaderRole | undefined; approved: boolean | undefined; waiting?: boolean | undefined; unavailable?: boolean; version?: number | undefined }): CommentStanding {
 const reviewer = input.role === "owner" || input.role === "commenter", unavailable = input.unavailable === true;
 return { role: input.role, goesToRovara: reviewer && input.approved === false && input.waiting !== false, mayComment: input.role !== "viewer" && !unavailable, mayResolve: reviewer && !unavailable, unavailable, version: input.version };
}
/**
 * Whether the task's review is waiting on a document right now: Code's own condition for a comment being sent to Rovara (its stage is the review and its state is waiting). `undefined` when the page has no workflow to read.
 * A task that is waiting for something else (a question, a build step) is not a review waiting, so the words over a comment box never promise Rovara reads it.
 */
export const reviewWaiting = (workflow: { stage?: string | undefined; state?: string | undefined } | undefined): boolean | undefined => workflow === undefined ? undefined : workflow.stage === "PLAN_REVIEW" && workflow.state === "WAITING";
/** The small label under a comment, from the kind Code decided. A review that is resolved (a person resolved it, it was sent with a decision, or Rovara handled it) is no longer waiting to be read, so it carries no label. */
export const commentKindLabel = (comment: Pick<ReadComment, "kind" | "resolved">): string | undefined => comment.kind === undefined || (comment.kind === "review" && comment.resolved) ? undefined : COMMENT_KIND_WORDS[comment.kind];
export const commentHeader = (standing: CommentStanding): string => standing.goesToRovara ? COMMENTS_GO_TO_ROVARA : COMMENTS_ARE_NOTES;
/** Rovara's answer to a review comment, in the next version: "Changed in v2", "Not changed: <why>" or "Not answered". */
export function handledWords(handled: ReadCommentHandled): string {
 if (handled.outcome === "changed") return "Changed in v" + String(handled.version);
 if (handled.outcome === "not_answered") return "Not answered";
 return handled.reason.trim() === "" ? "Not changed" : "Not changed: " + handled.reason.trim();
}
/** What the comment boxes under a document know: who the reader is and what a press does. Without a provider (an earlier version, shown read-only) nothing is offered. */
export interface CommentScope { standing: CommentStanding; resolve: ((commentId: string, resolved: boolean) => Promise<void>) | undefined }
const NO_SCOPE: CommentScope = { standing: commentStanding({ role: undefined, approved: undefined }), resolve: undefined };
export const CommentScopeContext = createContext<CommentScope>(NO_SCOPE);
export const useCommentScope = (): CommentScope => useContext(CommentScopeContext);

/** A claim id as Code numbers them: 1, 1.2 or 1.2.3. */
const CLAIM_ID = /^[1-9][0-9]{0,2}(\.[1-9][0-9]{0,2}){0,2}$/u;
/**
 * The anchor Code takes for a passage: `claim:<id>` for a numbered claim (Code refuses a bare "1"; its anchors are `claim:<id>`, `decision:<id>`, `check:<id>` and `document`), anything already named (`claim:1`,
 * `document`) as it is. Code's list names the same anchor back, so a passage's thread is found by either form (`commentsOn`).
 */
export const anchorFor = (id: string): string => CLAIM_ID.test(id) ? "claim:" + id : id;
/** The `document` anchor: a comment on the whole document (Code names it by leaving the anchor out when it lists it, so a thread on it is found by that too). */
export const WHOLE_DOCUMENT = "document";

/** The comments pinned to one passage of one document. A comment from a Code that names no document is the plan's (the only document that took comments before). */
export function commentsOn(comments: readonly ReadComment[], document: CommentDocument, anchor: string): ReadComment[] {
 return comments.filter(entry => (entry.anchor === anchor || entry.anchor === anchorFor(anchor) || (anchor === WHOLE_DOCUMENT && entry.anchor === undefined)) && (entry.document ?? "plan") === document);
}
/** How many comments sit on a document, replies included. */
export const commentCount = (comments: readonly ReadComment[], document: CommentDocument): number => comments.filter(entry => (entry.document ?? "plan") === document).length;

/** What a person reads when the comments of a task cannot be read here at all (the route is not connected on this installation, or not allowed): nothing was saved, so nothing is unconfirmed. */
export const COMMENTS_NOT_AVAILABLE = "Comments aren't available on this installation yet.";
// Tasks whose comments this page found refused (one record release says so for the task's three panels and its full page, which each hold their own copy of the hook).
const refused = new WeakMap<AppHost, Set<string>>(), refusedListeners = new Set<() => void>();
export const markRefused = (host: AppHost, subject: string) => { let held = refused.get(host);if (held === undefined) { held = new Set();refused.set(host, held); }held.add(subject);for (const listener of refusedListeners) listener(); };
/**
 * Whether an answer says the comment routes are not on this Code: Cloud's 501 NOT_ON_CODE_YET, or a 404 on the route itself ("route not found"). Any other 404 (Code's NOT_FOUND for a comment that is not there, no such task) is
 * about that comment or task, never "not on Code": it hides no box.
 */
export const commentRouteMissing = (failure: unknown): boolean => failure instanceof ApiError && (failure.status === 501 || (failure.status === 404 && failure.code === "NOT_FOUND" && failure.message === "route not found"));
/** Whether this installation cannot take comments on the task: its comments read or a post was answered 501 or 404 (an older Code without the routes). Nothing was saved, so there is nothing to confirm. */
export function useCommentsUnavailable(subject: string | undefined): boolean {
 const host = useAppHost(), read = useTaskComments(subject);
 const refusedHere = useSyncExternalStore(listener => { refusedListeners.add(listener);return () => { refusedListeners.delete(listener); }; }, () => subject !== undefined && refused.get(host)?.has(subject) === true, () => false);
 return refusedHere || commentRouteMissing(read.error);
}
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
  const body = { requestId: crypto.randomUUID(), document, text, anchor: anchorFor(anchor), ...(replyTo === undefined ? {} : { replyTo }) };
  // A Code with no comment routes answers 501 or 404: nothing was saved (the record is released), and this task's comment boxes go away for the rest of the visit.
  const result = await action.run("comment", body, frozen => createApiClient(host).send("POST", "/v1/app/tasks/" + encodeURIComponent(taskId) + "/comments", frozen, { parse: (value: unknown) => value }, { retry: "never", pendingIsUnknown: true })).catch((failure: unknown) => {
   if (commentRouteMissing(failure)) markRefused(host, taskId);
   throw failure;
  });
  if (result.kind !== "done") throw new ApiError(409, "PENDING", "Your comment is waiting for confirmation.");
  await query.invalidateQueries({ queryKey: ["work", "comments", taskId] });
 };
 const { settle, unavailable } = useCommentRecordRelease(action, taskId ?? "", taskId === undefined ? undefined : () => work.comments(taskId), () => query.invalidateQueries({ queryKey: ["work", "comments", taskId] }));
 const gone = useCommentsUnavailable(taskId);
 const notice = taskId === undefined ? null : <TaskActionNotice key={action.pendingKey} pending={action.unconfirmed} recovery={action.recovery} taskHref={taskHref} check={settle} unavailable={gone ? COMMENTS_NOT_AVAILABLE : unavailable} />;
 return { comment, notice };
}
