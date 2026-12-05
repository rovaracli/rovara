import { ApiError } from "../../api/errors.js";
import { VisibleText } from "../../design/VisibleText.js";

/** Inline criterion notice for the one explicit Code response that says comments are not served (an older Code): nothing was saved. */
export function PlanCriterionCommentAvailabilityView({ error, conversationHref }: {
 error: unknown;
 /** The caller supplies only the existing, authorized task-conversation destination. */
 conversationHref?: string | undefined;
}) {
 if (!(error instanceof ApiError) || error.status !== 501 || error.code !== "NOT_ON_CODE_YET") return null;
 return <p className="rv-muted" role="status" data-testid="criterion-comment-unavailable">
  <VisibleText text="Comments aren't available on this installation yet." />{" "}
  {conversationHref !== undefined && <a href={conversationHref}>Open the task conversation</a>}
 </p>;
}
