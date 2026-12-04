import { TaskMoney } from "../../design/TaskMoney.js";
import type { ReadEvent, ReadPlan, ReadTask } from "../../api/work.js";
import { Money } from "../../design/Money.js";
import { VisibleText } from "../../design/VisibleText.js";
import { viewerTime } from "../../design/viewer-time.js";
import { plainEventText } from "./stream/rail-words.js";
import { stripTerminalEscapes } from "../../text/terminal.js";

export const HISTORY_MAX = 8;

/** The history the Activity section lists: the events that belong to no plan task, the newest few. `total` is how many were recorded, so the section's count says what it shows. */
export function taskHistory(events: readonly ReadEvent[]): { shown: ReadEvent[]; total: number } {
 const own = events.filter(event => event.taskItemId === undefined);
 return { shown: own.slice(-HISTORY_MAX), total: own.length };
}
/**
 * The Activity section's one-line summary. The section lists the task's milestones (the steps and results Rovara recorded), not every line of the agent's work, which is in "What the agent is doing": so it counts milestones, and a
 * count never reads as the number of lines in that stream (G1204-73).
 */
export function activitySummary(events: readonly ReadEvent[]): string {
 const { shown, total } = taskHistory(events);
 return total === 0 ? "Milestones appear here" : shown.length === total ? String(total) + (total === 1 ? " milestone" : " milestones") : "Latest " + String(shown.length) + " of " + String(total) + " milestones";
}

/** The task's cost against its limit, and its history (the events that belong to no plan task). Each says nothing for what Code did not send. */
export function TaskSideCards({ task, events }: { task: ReadTask; plan: ReadPlan | undefined; events: readonly ReadEvent[] }) {
 const limit = task.money?.stop.taskMaximumMicros.state === "available" ? task.money.stop.taskMaximumMicros.value / 1_000_000 : undefined, spent = task.money?.spentMicros.state === "available" ? task.money.spentMicros.value / 1_000_000 : undefined, history = taskHistory(events).shown;
 return <>
  <section className="rv-card" aria-label="Cost"><h4>Cost</h4>
   <div className="rv-cost-row"><TaskMoney money={task.money} />{limit !== undefined && <span className="rv-muted">Task limit <Money usd={limit} /></span>}</div>
   {spent !== undefined && limit !== undefined && limit > 0 && <div className="rv-meter" role="meter" aria-label="Spent against the limit" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(spent, limit)}><i className={spent >= limit ? "bad" : ""} style={{ width: Math.min(100, (spent / limit) * 100) + "%" }} /></div>}
  </section>
  {history.length > 0 && <section className="rv-card" aria-label="History"><h4>History</h4><ol className="rv-history">{history.map(event => <li key={event.seq}><time className="mono rv-muted" dateTime={event.at}>{viewerTime(event.at, { hour: "2-digit", minute: "2-digit", hour12: false })}</time> <VisibleText text={plainEventText(stripTerminalEscapes(event.text ?? event.kind))} /></li>)}</ol></section>}
 </>;
}
