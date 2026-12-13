// Beta 2026-12-12: the owner's choice on pull request feedback ("Fix the recommended feedback" / "Dismiss the comments") drew a card with only its headline: nobody could read what the comments asked or what Rovara
// recommends. The card's body shows them now, from the same feedback read and in the same rows as the PR feedback card (`PrFeedbackCard`): each comment's words, who wrote it, Rovara's reason, and which findings the
// Fix button fixes (the recommended ones, ticked and read-only). The buttons stay the view's own: this draws, it never decides.
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Box, Text } from "@mantine/core";
import type { OneTaskView } from "@agentx/contracts/web";
import { useAppHost } from "../../host.js";
import { createPrFeedbackApi, isCompleteReview } from "../../api/pr-feedback.js";
import { FindingRow } from "../session/PrFeedbackCard.js";

const FEEDBACK_CHOICE: ReadonlySet<string> = new Set(["feedback.fix", "feedback.dismiss"]);
/** The view offers this reader the choice on pull request feedback (Code serves the feedback read to exactly the people it offers it to). */
export const asksFeedback = (view: Pick<OneTaskView, "action" | "secondary">): boolean => [view.action, ...view.secondary].some(action => action !== undefined && FEEDBACK_CHOICE.has(action.id));
export const FEEDBACK_ASK_WORDS = { loading: "Reading the comments…", failed: "Rovara couldn't read the comments just now. They are on the pull request." } as const;

export function FeedbackAsk({ sessionId, version }: { sessionId: string; version: number }) {
 const host = useAppHost(), api = useMemo(() => createPrFeedbackApi(host), [host]);
 // Keyed by the view's version: a new review is a new view, never a cached read.
 const read = useQuery({ queryKey: ["session", sessionId, "task-view-feedback", version], queryFn: () => api.readReview(sessionId), retry: false, staleTime: 0 });
 if (read.isError) return <Text inherit component="p" c="dimmed" data-testid="task-view-feedback-failed">{FEEDBACK_ASK_WORDS.failed}</Text>;
 if (read.data === undefined) return <Text inherit component="p" c="dimmed" role="status">{FEEDBACK_ASK_WORDS.loading}</Text>;
 const findings = isCompleteReview(read.data) ? read.data.findings : [];
 if (findings.length === 0) return null;
 return <Box component="ol" aria-label="The comments and what Rovara recommends" data-testid="task-view-feedback" style={{ listStyle: "none", margin: "0 0 var(--rv-space-4)", padding: 0, border: "1px solid var(--rv-border)", borderRadius: "var(--rv-radius-lg)", background: "var(--rv-bg-raised)" }}>
  {findings.map((finding, index) => <FindingRow key={finding.id} finding={finding} n={index + 1} selected={finding.recommended} open={index === 0} readOnly onToggle={() => undefined} />)}
 </Box>;
}
