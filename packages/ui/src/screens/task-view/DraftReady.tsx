// G1204-168 (row 9): why a pull request is still a draft, and "Mark ready for review" beside it. Rovara Code says both (the readiness read's `draft` lines: its own words, the head each reason was read for, and whether the
// press is offered to this person or why not); this draws them. The button is shown only for a draft the view lists and Code offers; a press names the head the person was shown and never merges. Code decides who may.
import { useState } from "react";
import { Stack, Text } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { OneTaskView } from "@agentx/contracts/web";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { ApiError } from "../../api/errors.js";
import { createSessionActions, type DraftLineView } from "../../api/session-actions.js";
import { taskViewKey } from "../../api/task-view.js";
import { useAppHost } from "../../host.js";

export const MARK_READY_LABEL = "Mark ready for review";
const MARK_READY_DONE = "Marked ready for review. The page updates in a moment.";
const MARK_READY_UNCONFIRMED = "Rovara couldn't confirm that. Reload this page and check before trying again.";

/** The draft pull requests of a view (the only ones a draft reason can be about). */
export const draftsOf = (view: Pick<OneTaskView, "prs">): OneTaskView["prs"] => view.prs.filter(pr => pr.state === "draft");

/** One draft's reason, and its button when Code offers it (else the reason it does not, in Code's words). */
function DraftRow({ sessionId, line, several, onDone }: { sessionId: string; line: DraftLineView; several: boolean; onDone: () => void }) {
 const host = useAppHost(), [busy, setBusy] = useState(false), [note, setNote] = useState<string>(), [failed, setFailed] = useState(false);
 async function press() {
  if (busy) return;
  setBusy(true);setNote(undefined);setFailed(false);
  try {
   await createSessionActions(host).markReady(sessionId, [{ repositoryId: line.repositoryId, number: line.number, headSha: line.headSha }]);
   setNote(MARK_READY_DONE);
   onDone();
  } catch (failure) {
   // A refusal is Code's own words; anything else (a lost answer, a timeout) may have been stored, so it is never said to have changed nothing.
   setFailed(true);setNote(failure instanceof ApiError && failure.status !== 0 && failure.status !== 502 && failure.message !== "" ? failure.message : MARK_READY_UNCONFIRMED);
  } finally { setBusy(false); }
 }
 return <Stack gap={8} align="flex-start" data-testid="task-view-draft" data-code={line.code}>
  <Text inherit component="p" c="dimmed">{several && <strong>#{String(line.number)} </strong>}<VisibleText text={line.words} /></Text>
  {line.canMarkReady
   ? <Button variant="quiet" pending={busy} pendingLabel={MARK_READY_LABEL + "…"} onClick={() => { void press(); }} data-testid="task-view-mark-ready">{several ? `${MARK_READY_LABEL} (#${String(line.number)})` : MARK_READY_LABEL}</Button>
   : line.whyNot !== undefined && <Text inherit component="p" c="dimmed" data-testid="task-view-mark-ready-why"><VisibleText text={line.whyNot} /></Text>}
  {note !== undefined && <Text component="p" size={failed ? "xs" : "sm"} c={failed ? "var(--rv-danger)" : "dimmed"} role={failed ? "alert" : "status"} data-testid="task-view-mark-ready-note"><VisibleText text={note} /></Text>}
 </Stack>;
}

/**
 * The reasons a task's pull requests are drafts, with "Mark ready for review" for the ones Code offers it for. Nothing is asked unless the view lists a draft; a person Code does not let merge gets no lines and sees nothing.
 * A read that fails shows nothing (the action box's own words stand).
 */
export function DraftReady({ view, sessionId }: { view: OneTaskView; sessionId: string }) {
 const host = useAppHost(), client = useQueryClient(), drafts = draftsOf(view);
 const key = ["task-view", sessionId, "drafts", drafts.map(pr => pr.repo + "#" + String(pr.number)).join(",")] as const;
 const read = useQuery({ queryKey: key, enabled: drafts.length > 0, retry: false, refetchOnWindowFocus: false, staleTime: 20_000, queryFn: () => createSessionActions(host).mergeReadiness(sessionId) });
 return <DraftLines sessionId={sessionId} lines={drafts.length === 0 ? [] : read.data?.draft ?? []} onDone={() => { void client.invalidateQueries({ queryKey: taskViewKey(sessionId), exact: true });void client.invalidateQueries({ queryKey: ["task-view", sessionId, "drafts"] }); }} />;
}

/** Code's draft lines, each with its button when Code offers it: the one way any page shows a draft's reason, so the sentence ("you can mark it ready yourself") and the button always come together (W1211-15). */
export function DraftLines({ sessionId, lines, onDone }: { sessionId: string; lines: readonly DraftLineView[]; onDone: () => void }) {
 if (lines.length === 0) return null;
 return <Stack component="section" gap={8} my={12} aria-label="Draft pull requests" data-testid="task-view-drafts">
  {lines.map(line => <DraftRow key={line.repositoryId + "#" + String(line.number) + "@" + line.headSha} sessionId={sessionId} line={line} several={lines.length > 1} onDone={onDone} />)}
 </Stack>;
}
