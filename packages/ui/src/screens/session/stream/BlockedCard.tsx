import { Code } from "@mantine/core";
import { Button } from "../../../design/Button.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { useTaskCloseEntry, useTaskRetryEntry } from "../task-slots.js";
import { retryLabelFor, type StopRecord } from "../stop-record.js";

/** Who answers "Keep going", in words: no figure, only whose answer it takes. */
export const KEEP_GOING_TASK_OWNER_WORDS = "Who can answer: the task owner.";
export const KEEP_GOING_COMPANY_WORDS = "Who can answer: a company owner or admin, because this would go past your company's maximum for one task.";

/**
 * The Now bar's card for a blocked task that has no decision card: why it stopped (Code's own sentence), what to do next, and its moves as buttons, the main one first. The same record the notice at the top reads
 * (stop-record.ts), so the card the person looks at never says only "Needs a person." The page's own Retry and Close do the work; a move the page cannot make here (Keep going, whose card lives with the other cards) has no button, and
 * the next step says where it is.
 */
export function BlockedCard({ stop, stage, you, onCheck }: { stop: StopRecord; stage: string | undefined; you: readonly string[]; onCheck: () => void }) {
 const retry = useTaskRetryEntry(), close = useTaskCloseEntry();
 const moves = stop.actions.flatMap(id => {
  if (id === "step.retry" && retry !== undefined && you.includes("retry") && !stop.paused) return [{ id, label: retryLabelFor(stage), entry: retry }];
  if (id === "task.close" && close !== undefined && you.includes("close")) return [{ id, label: "Close task", entry: close }];
  return [];
 });
 return <div data-prompt="blocked" data-testid="now-blocked" role="status">
  <p data-now-title="">{stop.paused ? "Paused at its limit" : "This task is blocked"}</p>
  <p data-testid="now-blocked-reason"><VisibleText text={stop.reason} /></p>
  {stop.next !== undefined && <p data-testid="now-blocked-next"><VisibleText text={stop.next} /></p>}
  {stop.paused && stop.answerer !== undefined && <p data-testid="now-blocked-answerer">{stop.answerer === "task_owner" ? KEEP_GOING_TASK_OWNER_WORDS : KEEP_GOING_COMPANY_WORDS}</p>}
  {(moves.length > 0 || stop.paused) && <div data-testid="now-blocked-actions" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
   {moves.map((move, index) => <Button key={move.id} variant={index === 0 ? "primary" : "secondary"} disabled={move.entry.disabled} {...(move.entry.disabled && move.entry.why !== undefined ? { lockedReason: move.entry.why } : {})} onClick={move.entry.onSelect}>{move.label}</Button>)}
   {stop.paused && <Button variant="quiet" onClick={onCheck}>Check again</Button>}
  </div>}
  {stop.detail.map((item, index) => item.output === undefined ? null : <details key={index} data-testid="now-blocked-output"><summary>{item.label === undefined ? "Last output of the check" : "Last output of " + item.label}</summary><Code block style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}><VisibleText text={item.output} /></Code></details>)}
 </div>;
}
