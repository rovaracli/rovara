import { useState } from "react";
import { Stack, Text } from "@mantine/core";
import { Button } from "../../../design/Button.js";
import { useTaskComments, useTaskDocument } from "../../../api/work.js";
import { CriterionRow } from "../CriterionRow.js";
import { COMMENTS_WHO_READS, commentCount, commentsOn, usePlanCommenter, type CommentDocument } from "../plan-comment.js";

const WORDS = { requirements: "requirement", design: "part of the design", plan: "step of the plan" } as const;

/**
 * "Comment" on an approval card (G1204-146): one quiet button with the comment count that opens every requirement (or claim) of the document being approved, each with its own comment box. It reads the same document and
 * comments as the Plan panel and posts through the same route, and says plainly who reads a comment. The card stays short until the button is pressed.
 */
export function CardComments({ taskId, document, taskHref }: { taskId: string; document: CommentDocument; taskHref: string }) {
 const [open, setOpen] = useState(false), read = useTaskDocument(taskId, document), comments = useTaskComments(taskId), commenter = usePlanCommenter(taskId, document, taskHref);
 if (read.data === undefined || read.data.requirements.length === 0) return null;
 const count = commentCount(comments.data ?? [], document);
 return <Stack gap={4} data-testid="card-comments">
  <div><Button variant="quiet" aria-expanded={open} aria-controls={"card-comments-" + document} onClick={() => { setOpen(value => !value); }}>{count === 0 ? "Comment" : "Comment · " + String(count)}</Button></div>
  {open && <Stack gap={4} id={"card-comments-" + document}>
   {commenter.notice}
   <Text size="xs" c="dimmed">{"Comment on any " + WORDS[document] + ". " + COMMENTS_WHO_READS}</Text>
   {read.data.requirements.map(requirement => <CriterionRow key={requirement.id} criterion={{ id: requirement.id, when: "", then: requirement.title, taskIds: [] }} comments={commentsOn(comments.data ?? [], document, requirement.id)} onComment={commenter.comment} />)}
  </Stack>}
 </Stack>;
}
