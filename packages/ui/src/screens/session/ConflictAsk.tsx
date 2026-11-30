import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { mergeWaitRetryLabel } from "@agentx/contracts/web";
import { useAppHost } from "../../host.js";
import { createSessionActions } from "../../api/session-actions.js";
import { ApiError } from "../../api/errors.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import type { ReadTask } from "./workspace-types.js";

/**
 * MARK-READY round 2: where Rovara asked before changing the branch (it is set to suggest and the pull request conflicts with its base), or gave up bringing the branch up to date, the Merge card carries the
 * answer as one button ("Fix conflict"). Pressing it is the existing Retry of the task (`POST /sessions/:id/retry`, bound to the revision shown): Code gives the go-ahead for the heads it holds and the next pass starts the
 * conflict resolution. Nothing here decides anything: the button is shown only for the block reasons Code says a person's press lets it go on from (`mergeWaitRetryLabel`), and Code refuses a press that is out of date or not the owner's.
 */
export function ConflictAsk({ sessionId, workflow, onDone }: { sessionId: string; workflow: ReadTask["workflow"]; onDone?: () => void }) {
 const host = useAppHost(), queries = useQueryClient();
 const [busy, setBusy] = useState(false), [note, setNote] = useState<string>();
 const label = workflow?.stage === "WAIT_FOR_MERGE" && workflow.state === "BLOCKED" ? mergeWaitRetryLabel(workflow.blockReason) : undefined;
 const revision = workflow?.revision;
 if (label === undefined || typeof revision !== "number" || !Number.isSafeInteger(revision)) return null;
 async function press() {
  if (busy) return;
  setBusy(true);setNote(undefined);
  try {
   await createSessionActions(host).retry(sessionId, crypto.randomUUID(), { expectedRevision: revision! });
   setNote("Asked Rovara to go ahead. It starts on its next pass.");
   void queries.invalidateQueries({ queryKey: ["session", sessionId] });
   onDone?.();
  } catch (failure) {
   setNote(failure instanceof ApiError ? failure.message : "Rovara couldn't send that. Nothing changed. Try again.");
  } finally { setBusy(false); }
 }
 return <div className="rv-merge-ask" data-testid="merge-ask">
  <Button variant="primary" busy={busy} onClick={() => { void press(); }}>{label}</Button>
  {note !== undefined && <p role="status" className="rv-merge-muted"><VisibleText text={note} /></p>}
 </div>;
}
