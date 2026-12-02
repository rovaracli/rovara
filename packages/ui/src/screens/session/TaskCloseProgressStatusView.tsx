import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";

const STATUS_COPY = {
 // A close bound to a preview that Code accepted: it says so, and it is still running until a read shows the task closed. The window reads the task again by itself every few seconds.
 closing: "Rovara accepted the close and is deleting this task's machine. This window checks every few seconds and will say when it is done. Leaving this window does not stop it.",
 slow: "Closing is taking longer than usual. It may still be running. This window keeps checking, and leaving it does not stop the close.",
 pending: "Closing is in progress and Rovara has not confirmed it yet. This window checks every few seconds and will say when it is done.",
 unconfirmed: "Closing this task was not confirmed. Its workspace may still be held. Check the task's close status.",
 closed: "This task is closed and its machine is deleted.",
} as const;

export type TaskCloseProgressStatus = keyof typeof STATUS_COPY;

/** A status-only close notice. The owner supplies its existing read-only task check. */
export function TaskCloseProgressStatusView({ taskId, state, onCheck }: {
 taskId: string;
 state: TaskCloseProgressStatus;
 onCheck: () => void | Promise<void>;
}) {
 return <div className="rv-banner rv-banner-warning" role="status" data-task-id={taskId}>
  <VisibleText text={STATUS_COPY[state]} />
  {state !== "closed" && <Button variant="quiet" onClick={() => { void onCheck(); }}>Check</Button>}
 </div>;
}
