import { useState } from "react";
import { Stack, Text } from "@mantine/core";
import { Button } from "../../../design/Button.js";
import { useTaskComments, useTaskDocument } from "../../../api/work.js";
import { CriterionRow } from "../CriterionRow.js";
import { CommentScopeProvider } from "../CommentScopeProvider.js";
import { COMMENTS_READ_ONLY, commentCount, commentHeader, commentsOn, usePlanCommenter, useCommentScope, type CommentDocument } from "../plan-comment.js";

const WORDS = { requirements: "requirement", design: "part of the design", plan: "step of the plan" } as const;

/**
 * "Comment" on an approval card (G1204-146): one quiet button with the comment count that opens every requirement (or claim) of the document being approved, each with its own comment box. It reads the same document and
 * comments as the Plan panel and posts through the same route. The card is the review itself, so the words over the boxes say what a comment does for this reader: it goes to Rovara on Request changes (the owner or
 * People), or it is a note for people. A People viewer reads the threads only; a Code without comment routes shows no boxes. The card stays short until the button is pressed.
 */
export function CardComments({ taskId, document, taskHref }: { taskId: string; document: CommentDocument; taskHref: string }) {
 const read = useTaskDocument(taskId, document);
 if (read.data === undefined || read.data.requirements.length === 0) return null;
 return <CommentScopeProvider taskId={taskId} document={document} plan={read.data} waiting><CardCommentsBody taskId={taskId} document={document} taskHref={taskHref} requirements={read.data.requirements} /></CommentScopeProvider>;
}
function CardCommentsBody({ taskId, document, taskHref, requirements }: { taskId: string; document: CommentDocument; taskHref: string; requirements: ReadonlyArray<{ id: string; title: string }> }) {
 const [open, setOpen] = useState(false), comments = useTaskComments(taskId), commenter = usePlanCommenter(taskId, document, taskHref), { standing } = useCommentScope();
 const count = commentCount(comments.data ?? [], document), post = standing.mayComment ? commenter.comment : undefined;
 if (standing.unavailable) return <Stack gap={4} data-testid="card-comments">{commenter.notice}</Stack>;
 return <Stack gap={4} data-testid="card-comments">
  <div><Button variant="quiet" aria-expanded={open} aria-controls={"card-comments-" + document} onClick={() => { setOpen(value => !value); }}>{count === 0 ? "Comment" : "Comment · " + String(count)}</Button></div>
  {open && <Stack gap={4} id={"card-comments-" + document}>
   {commenter.notice}
   <Text size="xs" c="dimmed">{(post === undefined ? "" : "Comment on any " + WORDS[document] + ". ") + (post === undefined ? COMMENTS_READ_ONLY : commentHeader(standing))}</Text>
   {requirements.map(requirement => <CriterionRow key={requirement.id} criterion={{ id: requirement.id, when: "", then: requirement.title, taskIds: [] }} comments={commentsOn(comments.data ?? [], document, requirement.id)} onComment={post} />)}
  </Stack>}
 </Stack>;
}
