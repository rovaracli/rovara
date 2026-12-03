// A task that stopped or failed says so at the top of its page ("This task stopped" / "This task failed"), with the reason in plain words and what to do next,
// so a person does not have to scroll to the bottom to find out. Drawn on both views (the live stream and the full task page) from the same facts.
import { Alert, Code, Group, Stack, Text } from "@mantine/core";
import { plainFailure } from "../../text/failure-words.js";
import { Button } from "../../design/Button.js";
import { useTaskRetryEntry } from "./task-slots.js";
import { taskWords } from "../../text/task-words.js";
import { VisibleText } from "../../design/VisibleText.js";

/** What the ending is read from: the task as the page has it (the Work list's row, or the session's own read), which both carry these fields. */
export interface EndingFacts {
 status?: string | undefined; workflow?: { state?: string | undefined; blockReason?: string | undefined } | undefined; advisoryPlanFailure?: string | undefined; hasThread?: boolean | undefined;
 /** The checks that failed, as Code serves them (its verification report, else the rows of its Testing view): named at the top of the notice. */
 verificationReport?: { failed: ReadonlyArray<{ label: string; summary: string }> } | undefined;
 testing?: { rows: ReadonlyArray<{ label: string; status: string }> } | undefined;
}
/** A check that failed: its name, and its output summary when Code serves one. */
export type FailedCheck = { label: string; summary: string | undefined };
export type TaskEnding = { kind: "failed" | "stopped"; reason: string | undefined; checks?: readonly FailedCheck[] };

/** The checks Code says failed on this task (the report's failed list first, else the failed rows of the Testing view); empty when none is served. */
export function failedChecksOf(task: EndingFacts | undefined): FailedCheck[] {
 const reported = (task?.verificationReport?.failed ?? []).map(item => ({ label: item.label, summary: item.summary.trim() === "" ? undefined : item.summary.trim() }));
 if (reported.length > 0) return reported;
 return (task?.testing?.rows ?? []).filter(row => row.status === "failed").map(row => ({ label: row.label, summary: undefined }));
}

/**
 * How the task ended, when it ended badly: failed (the session or the task says failed) or stopped (stopped, cancelled, interrupted or blocked on a step).
 * A failed advisory plan check on a task that is still going is not an ending; neither is a finished, merged or closed task. The reason is Code's own, as served.
 */
export function taskEnding(sessionStatus: string | undefined, task: EndingFacts | undefined): TaskEnding | undefined {
 if (task !== undefined && (task.workflow?.state === "COMPLETE" || task.status === "SUCCEEDED" || task.status === "CLOSED")) return undefined;
 const reason = task?.workflow?.blockReason?.trim() || undefined, found = failedChecksOf(task), checks = found.length === 0 ? {} : { checks: found };
 if (sessionStatus === "failed" || (task?.status === "FAILED" && task.advisoryPlanFailure === undefined)) return { kind: "failed", reason, ...checks };
 if (sessionStatus === "stopped" || sessionStatus === "cancelled" || task?.status === "INTERRUPTED" || task?.status === "CANCELLED" || task?.workflow?.state === "BLOCKED") return { kind: "stopped", reason, ...checks };
 return undefined;
}

/** What the person can do next, from what the page offers them (never a promise of an action that is not there). */
function nextWords(actions: readonly string[] | undefined, tryAgain: boolean, checks: boolean): string {
 // With a failed check named, the person's real choices are the page's own: tell the agent what to change (comment or steer), try again, or close.
 const tell = checks && (actions?.includes("steer") === true || actions?.includes("comment") === true) ? "tell the agent what to change, " : "";
 if (actions?.includes("retry") === true) return tryAgain ? `You can ${tell}try this step again, or close the task.` : `You can ${tell}retry it from Task actions, or close the task.`;
 if (actions?.includes("close") === true) return `You can ${tell}close the task, or start a new one.`;
 return "Start a new task if you still need this done.";
}

export function TaskEndedNotice({ ending, hasThread, actions }: { ending: TaskEnding; hasThread: boolean; actions: readonly string[] | undefined }) {
 const failed = ending.kind === "failed", retry = useTaskRetryEntry(), tryAgain = retry !== undefined && actions?.includes("retry") === true;
 const why = ending.reason === undefined ? undefined : plainFailure(taskWords(ending.reason, hasThread));
 return <Alert color={failed ? "red" : "orange"} role="status" title={failed ? "This task failed" : "This task stopped"} data-testid="task-ended-notice" my="xs">
  {ending.checks !== undefined && <Stack gap={2} mb="xs" data-testid="task-ended-checks">
   <Text size="sm" fw={600}>{ending.checks.length === 1 ? "This check failed:" : "These checks failed:"}</Text>
   {ending.checks.slice(0, 5).map((check, index) => <Text key={index} size="sm"><VisibleText text={check.label} />{check.summary === undefined ? null : <>: <VisibleText text={check.summary} /></>}</Text>)}
   {ending.checks.length > 5 && <Text size="sm" c="dimmed">{"and " + String(ending.checks.length - 5) + " more"}</Text>}
  </Stack>}
  <Text size="sm">{why === undefined ? (ending.checks === undefined ? "Rovara didn't say why." : "The task stopped after a check failed.") : <VisibleText text={why.words} />} {nextWords(actions, tryAgain, ending.checks !== undefined)}</Text>
  {tryAgain && <Group mt="xs"><Button variant="primary" disabled={retry.disabled} onClick={retry.onSelect}>Try again</Button></Group>}
  {why?.technical !== undefined && <Text size="xs" c="dimmed" mt="xs" data-testid="task-ended-technical">Technical detail: <Code><VisibleText text={why.technical} /></Code></Text>}
 </Alert>;
}
