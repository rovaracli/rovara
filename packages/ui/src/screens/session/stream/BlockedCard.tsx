import { Code } from "@mantine/core";
import { Button } from "../../../design/Button.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { useTaskCloseEntry, useTaskRetryEntry } from "../task-slots.js";
import { retryLabelFor, type StopRecord } from "../stop-record.js";
import { RetryButton, RetryNote } from "../RetryProgress.js";

/** Who answers "Keep going", in words: no figure, only whose answer it takes. An admin who is not on the task answers neither Keep going nor Close. */
export const KEEP_GOING_TASK_OWNER_WORDS = "Who can answer: the task's owner or a co-owner.";

/**
 * The Now bar's card for a blocked task that has no decision card: why it stopped (Code's own sentence), what to do next, and its moves as buttons, the main one first. The same record the notice at the top reads
 * (stop-record.ts), so the card the person looks at never says only "Needs a person." The page's own Retry and Close do the work; a move the page cannot make here (Keep going, whose card lives with the other cards) has no button, and
 * the next step says where it is.
 */
export function BlockedCard({ stop, stage, you, onCheck, sentenceAbove = false }: { stop: StopRecord; stage: string | undefined; you: readonly string[]; onCheck: () => void; /** The notice at the top of the page already says why a paused task is paused and what to do: the bar does not say it a second time. */ sentenceAbove?: boolean }) {
 const retry = useTaskRetryEntry(), close = useTaskCloseEntry();
 const moves = stop.actions.flatMap(id => {
  if (id === "step.retry" && retry !== undefined && you.includes("retry") && !stop.paused) return [{ id, label: retryLabelFor(stage), entry: retry }];
  if (id === "task.close" && close !== undefined && you.includes("close")) return [{ id, label: "Close task", entry: close }];
  // Code's own "check again" (a limit Rovara could not read): only a fresh read of the task, nothing is sent. The notice at the top already offers it as its main button, so the bar offers it once, not twice.
  if (id === "check_again" && !(stop.paused && sentenceAbove)) return [{ id, label: "Check again", entry: { disabled: false, why: undefined, onSelect: onCheck } }];
  return [];
 });
 const saidAbove = stop.paused && sentenceAbove;
 // A paused task that waits for Keep going (or whose record names no move at all, an older Code) can be read again; one at the company's limit has nothing a re-read would change.
 const quietCheck = stop.paused && (stop.actions.length === 0 || stop.actions.includes("keep_going"));
 return <div data-prompt="blocked" data-testid="now-blocked" role="status">
  <p data-now-title="">{stop.paused ? "Paused at its limit" : "This task is blocked"}</p>
  {!saidAbove && <p data-testid="now-blocked-reason"><VisibleText text={stop.reason} /></p>}
  {!saidAbove && stop.next !== undefined && <p data-testid="now-blocked-next"><VisibleText text={stop.next} /></p>}
  {stop.paused && stop.answerer === "task_owner" && <p data-testid="now-blocked-answerer">{KEEP_GOING_TASK_OWNER_WORDS}</p>}
  {(moves.length > 0 || quietCheck) && <div data-testid="now-blocked-actions" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
   {moves.map((move, index) => move.id === "step.retry" ? <RetryButton key={move.id} entry={move.entry} label={move.label} variant={index === 0 ? "primary" : "secondary"} /> : <Button key={move.id} variant={index === 0 ? "primary" : "secondary"} disabled={move.entry.disabled} {...(move.entry.disabled && move.entry.why !== undefined ? { lockedReason: move.entry.why } : {})} onClick={move.entry.onSelect}>{move.label}</Button>)}
   {quietCheck && <Button variant="quiet" onClick={onCheck}>Check again</Button>}
  </div>}
  {retry !== undefined && moves.some(move => move.id === "step.retry") && <RetryNote entry={retry} />}
  {stop.detail.map((item, index) => item.output === undefined ? null : <details key={index} data-testid="now-blocked-output"><summary>{item.label === undefined ? "Last output of the check" : "Last output of " + item.label}</summary><Code block style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}><VisibleText text={item.output} /></Code></details>)}
 </div>;
}
