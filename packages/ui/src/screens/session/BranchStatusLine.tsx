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
export function BranchStatusLine({ sessionId, line, drift = false, onDone }: { sessionId: string; line: BranchLineView; /** The page shows a different head than the one the line was read for. */ drift?: boolean; onDone?: () => void }) {
 const host = useAppHost(), queries = useQueryClient();
 const [busy, setBusy] = useState(false), [note, setNote] = useState<string>(), [failed, setFailed] = useState(false);
 // The head is the one Code read the line for: the press names exactly it, so the person presses on what they read.
 const head = line.headSha;
 async function press() {
  if (busy || head === undefined) return;
  setBusy(true);setNote(undefined);setFailed(false);
  try {
   await createSessionActions(host).mergeUpdate(sessionId, [{ repositoryId: line.repositoryId, number: line.number, headSha: head }]);
   setNote("Asked Rovara to update it at " + (clockTime(Date.now()) ?? "just now") + ". It starts on its next pass.");
   void queries.invalidateQueries({ queryKey: ["session", sessionId] });
   onDone?.();
  } catch (failure) {
   // A refusal is Code's own words; anything else (a lost answer, a timeout) may have been stored, so it is never said to have changed nothing.
   setFailed(true);setNote(failure instanceof ApiError && failure.status !== 0 ? failure.message : "Rovara couldn't confirm that. Reload this page and check before trying again.");
  } finally { setBusy(false); }
 }
 return <div data-testid="pr-sync" data-kind={line.kind}>
  <p><VisibleText text={line.text} /></p>
  {line.updateNow && head !== undefined && !drift && <Button busy={busy} onClick={() => { void press(); }}>Update now</Button>}
  {/* Never hidden without a word: the button is offered but cannot be pressed from what this page was shown. */}
  {line.updateNow && (head === undefined || drift) && <p role="status"><VisibleText text={drift ? "The pull request has a new head since this line was read. Reload the page to update it." : "Update now can't be sent from this page. Reload it."} /></p>}
  {note !== undefined && <p role={failed ? "alert" : "status"}><VisibleText text={note} /></p>}
 </div>;
}
