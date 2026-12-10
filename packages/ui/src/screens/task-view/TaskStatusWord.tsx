// ONE-PLAN 1210 (PLAN.md 5.3, 7.4): a task's status as a list row says it: one of the six words from Code's task view (with "Done · Merged" and "Waiting on an admin"), the same as the task page's pill.
import type { OneTaskView } from "@agentx/contracts/web";
import { statusLine, statusTone } from "./words.js";
import "./task-view.css";

export function TaskStatusWord({ view }: { view: Pick<OneTaskView, "status" | "outcome" | "move"> }) {
 return <span className="rv-tv-pill rv-tv-pill-small" data-tone={statusTone(view)} data-status={view.status} data-testid="task-status-word"><span className="rv-tv-dot" aria-hidden="true" />{statusLine(view)}</span>;
}
