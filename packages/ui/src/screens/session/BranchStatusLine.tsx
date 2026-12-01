import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAppHost } from "../../host.js";
import { createSessionActions, type BranchLineView } from "../../api/session-actions.js";
import { ApiError } from "../../api/errors.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { clockTime } from "./task-time.js";

/**
 * PR-SYNC-2 (owner 2026-11-30): the ONE line a pull request's card says about keeping it up to date with its base, in Code's fixed words ("Up to date with main", "4 commits behind main. Rovara updates it when you merge.",
 * "Paused: no activity for 3 days.", "main is failing its checks. Waiting for it to pass.", ...), and, only where Code says pressing helps (`updateNow`), the one button "Update now". Nothing here decides anything: the words,
 * and whether the button is offered, are Code's. The press names the head this page was shown (Code refuses one that moved) and is a person's own ask: Code takes it through the same paths as the Merge press and the
 * "Fix conflict" Retry, at any autonomy. Asking twice is the same ask, so nothing is kept across a reload. Times are the viewer's own.
 */
export function BranchStatusLine({ sessionId, line, head, onDone }: { sessionId: string; line: BranchLineView; head: string | undefined; onDone?: () => void }) {
 const host = useAppHost(), queries = useQueryClient();
 const [busy, setBusy] = useState(false), [note, setNote] = useState<string>();
 async function press() {
  if (busy || head === undefined) return;
  setBusy(true);setNote(undefined);
  try {
   await createSessionActions(host).mergeUpdate(sessionId, [{ repositoryId: line.repositoryId, number: line.number, headSha: head }]);
   setNote("Asked Rovara to update it at " + (clockTime(Date.now()) ?? "just now") + ". It starts on its next pass.");
   void queries.invalidateQueries({ queryKey: ["session", sessionId] });
   onDone?.();
  } catch (failure) {
   setNote(failure instanceof ApiError ? failure.message : "Rovara couldn't send that. Nothing changed. Try again.");
  } finally { setBusy(false); }
 }
 return <div data-testid="pr-sync" data-kind={line.kind}>
  <p><VisibleText text={line.text} /></p>
  {line.updateNow && head !== undefined && <Button busy={busy} onClick={() => { void press(); }}>Update now</Button>}
  {note !== undefined && <p role="status"><VisibleText text={note} /></p>}
 </div>;
}
