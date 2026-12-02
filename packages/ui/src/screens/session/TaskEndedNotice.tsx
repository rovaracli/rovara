// A task that stopped or failed says so at the top of its page ("This task stopped" / "This task failed"), with the reason in plain words and what to do next,
// so a person does not have to scroll to the bottom to find out. Drawn on both views (the live stream and the full task page) from the same facts.
import { Alert, Code, Group, Text } from "@mantine/core";
import { plainFailure } from "../../text/failure-words.js";
import { Button } from "../../design/Button.js";
import { useTaskRetryEntry } from "./task-slots.js";
import { taskWords } from "../../text/task-words.js";
import { VisibleText } from "../../design/VisibleText.js";

/** What the ending is read from: the task as the page has it (the Work list's row, or the session's own read), which both carry these fields. */
export interface EndingFacts { status?: string | undefined; workflow?: { state?: string | undefined; blockReason?: string | undefined } | undefined; advisoryPlanFailure?: string | undefined; hasThread?: boolean | undefined }
export type TaskEnding = { kind: "failed" | "stopped"; reason: string | undefined };

/**
 * How the task ended, when it ended badly: failed (the session or the task says failed) or stopped (stopped, cancelled, interrupted or blocked on a step).
 * A failed advisory plan check on a task that is still going is not an ending; neither is a finished, merged or closed task. The reason is Code's own, as served.
 */
export function taskEnding(sessionStatus: string | undefined, task: EndingFacts | undefined): TaskEnding | undefined {
 if (task !== undefined && (task.workflow?.state === "COMPLETE" || task.status === "SUCCEEDED" || task.status === "CLOSED")) return undefined;
 const reason = task?.workflow?.blockReason?.trim() || undefined;
 if (sessionStatus === "failed" || (task?.status === "FAILED" && task.advisoryPlanFailure === undefined)) return { kind: "failed", reason };
 if (sessionStatus === "stopped" || sessionStatus === "cancelled" || task?.status === "INTERRUPTED" || task?.status === "CANCELLED" || task?.workflow?.state === "BLOCKED") return { kind: "stopped", reason };
 return undefined;
}

/** What the person can do next, from what the page offers them (never a promise of an action that is not there). */
function nextWords(actions: readonly string[] | undefined, tryAgain: boolean): string {
 if (actions?.includes("retry") === true) return tryAgain ? "You can try this step again, or close the task." : "You can retry it from Task actions, or close the task.";
 if (actions?.includes("close") === true) return "You can close the task, or start a new one.";
 return "Start a new task if you still need this done.";
}

export function TaskEndedNotice({ ending, hasThread, actions }: { ending: TaskEnding; hasThread: boolean; actions: readonly string[] | undefined }) {
 const failed = ending.kind === "failed", retry = useTaskRetryEntry(), tryAgain = retry !== undefined && actions?.includes("retry") === true;
 const why = ending.reason === undefined ? undefined : plainFailure(taskWords(ending.reason, hasThread));
 return <Alert color={failed ? "red" : "orange"} role="status" title={failed ? "This task failed" : "This task stopped"} data-testid="task-ended-notice" my="xs">
  <Text size="sm">{why === undefined ? "Rovara didn't say why." : <VisibleText text={why.words} />} {nextWords(actions, tryAgain)}</Text>
  {tryAgain && <Group mt="xs"><Button variant="primary" disabled={retry.disabled} onClick={retry.onSelect}>Try again</Button></Group>}
  {why?.technical !== undefined && <Text size="xs" c="dimmed" mt="xs" data-testid="task-ended-technical">Technical detail: <Code><VisibleText text={why.technical} /></Code></Text>}
 </Alert>;
}
