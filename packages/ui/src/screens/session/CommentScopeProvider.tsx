import { useMemo, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createApiClient } from "../../api/client.js";
import { useCommentReaderRole, type ReadPlan } from "../../api/work.js";
import { useAppHost } from "../../host.js";
import { CommentScopeContext, commentStanding, useCommentsUnavailable, type CommentDocument, type CommentScope } from "./plan-comment.js";

/**
 * Tells the comment boxes under one document who the reader is: whether a new comment goes to Rovara on Request changes (the review is waiting and they are the owner or on People), whether they may comment or only
 * read, and whether they may Resolve. `waiting` is the task's own word that its review is waiting, when the page has it; the document not being approved yet is the other half. Resolve posts as the person and reads the
 * thread again; Code decides who may.
 */
export function CommentScopeProvider({ taskId, plan, waiting, children }: { taskId: string; document?: CommentDocument; plan?: Pick<ReadPlan, "approved" | "version"> | undefined; waiting?: boolean | undefined; children: ReactNode }) {
 const host = useAppHost(), query = useQueryClient(), role = useCommentReaderRole(taskId).data, unavailable = useCommentsUnavailable(taskId);
 const approved = plan?.approved, version = plan?.version;
 const value = useMemo<CommentScope>(() => ({
  standing: commentStanding({ role, approved, waiting, unavailable, version }),
  resolve: async (commentId, resolved) => {
   await createApiClient(host).sendAnswer("POST", "/v1/app/tasks/" + encodeURIComponent(taskId) + "/comments/" + encodeURIComponent(commentId) + "/resolve", { requestId: crypto.randomUUID(), resolved }, { parse: (body: unknown) => body }, { retry: "never" });
   await query.invalidateQueries({ queryKey: ["work", "comments", taskId] });
  },
 }), [host, query, role, approved, waiting, unavailable, version, taskId]);
 return <CommentScopeContext.Provider value={value}>{children}</CommentScopeContext.Provider>;
}
