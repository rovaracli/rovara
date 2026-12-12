import type { ReactNode } from "react";
import { ApiError } from "../../api/errors.js";
import { endedWords, isOwnRow, waitsInLine, type WorkRow } from "../../api/work-read.js";
import { QueueHolders } from "../session/QueuedTask.js";
import type { ReadTask } from "../../api/work.js";
import { stageLineWords } from "../session/stream/rail-words.js";
import { VisibleText } from "../../design/VisibleText.js";
import { taskWords } from "../../text/task-words.js";
import { MachineStartText } from "../task-view/MachineStartNote.js";
import { GETTING_READY_WORDS } from "../../text/machine-start.js";
import { stopped } from "../task-view/words.js";

/** The engine's own line for an operation that ended badly: "implementation operation ended failed", "the prepare operation ended CANCELLED". */
const ENGINE_LINE = /\boperation ended\b/iu;
/**
 * What a task that FAILED says in the Work list's panel, with the same words as the task page: "Failed", then "Failed at <the step's plain name>" when the task read names the step, and what to do next.
 * A failed task is never "needs you" and never shows the engine's own sentence. Undefined for any other task.
 */
export function failedTaskWords(row: WorkRow): { title: string; next: string; reason?: string } | undefined {
 const task = row.task;
 if (task.detailUnread === true || task.status !== "FAILED" || (task as ReadTask).advisoryPlanFailure !== undefined || endedWords(task).word !== "Failed") return undefined;
 const stage = task.workflow?.stage;
 // Code's own sentence about why is kept when it is a real one ("Choose Revise the plan"); the engine's operation line ("implementation operation ended failed") says nothing a person can use.
 const why = task.workflow?.blockReason?.trim(), reason = why === undefined || why === "" || ENGINE_LINE.test(why) ? undefined : stopped(taskWords(why, task.hasThread));
 return { title: stage === undefined ? endedWords(task).word : stageLineWords("Now at " + stage, "failed"), next: "Open the task to try again or close it.", ...(reason === undefined ? {} : { reason }) };
}

/**
 * What a task that STOPPED (blocked, or interrupted, with no failed status) and waits for a person says in the Work list's panel (G1204-47): "Stopped at <the step's plain name>", Code's own reason when it is a real sentence (never the engine's
 * "operation ended failed" line), and what to do next. Never "this needs you, but its decision isn't available". Undefined for any other task.
 */
export function stoppedTaskWords(row: WorkRow): { title: string; next: string; reason?: string } | undefined {
 const task = row.task;
 if (row.group !== "you" || row.tone !== "bad" || row.need !== "Stopped" || task.detailUnread === true || (task as ReadTask).advisoryPlanFailure !== undefined) return undefined;
 const stage = task.workflow?.stage, why = task.workflow?.blockReason?.trim(), reason = why === undefined || why === "" || ENGINE_LINE.test(why) ? undefined : stopped(taskWords(why, task.hasThread));
 return { title: stage === undefined ? "Stopped" : stageLineWords("Now at " + stage, "stopped"), next: "Open the task to try again or close it.", ...(reason === undefined ? {} : { reason }) };
}

/** The quiet step of the peek: a task that asks nothing of the person says why, in fixed words. */
export function QuietCard({ row, decisionsError }: { row: WorkRow; decisionsError: unknown }) {
 let title: string, body: ReactNode, extra: ReactNode;
 const failed = failedTaskWords(row) ?? stoppedTaskWords(row);
 if (failed !== undefined) { title = failed.title; body = <>{failed.reason !== undefined && <><VisibleText text={failed.reason} /> </>}{failed.next}</>; }
 else if (row.task.detailUnread === true) { title = "Task details aren't available"; body = <>Rovara can't tell yet which step this task is in. Open the task to check.</>; }
 else if (row.group === "you") {
  title = row.need ?? "Needs you";
  // Understand's questions (Code #1057's round on the row) are answered on the task's page: no decision card is coming for them.
  if (row.need === "Answer questions") body = <>Rovara has questions before it plans this. Open the task to answer them.</>;
  else body = decisionsError === undefined ? <>This needs you, but its decision isn't available to show yet. {row.task.workflow?.blockReason !== undefined && <VisibleText text={taskWords(row.task.workflow.blockReason, row.task.hasThread)} />}</> : <>{decisionsError instanceof ApiError ? <VisibleText text={decisionsError.message} /> : "Decisions couldn't be loaded."}</>;
 } else if (row.group === "involved") { title = "You're involved in this task"; body = <>Someone added you to it. Its owner answers the agent's questions and decides. You can follow it here.</>; }
 else if (row.group === "others") { title = "Waiting"; body = <>{row.line}. Rovara can't tell yet who will make the next move.</>; }
 else if (row.group === "done") { title = row.line; body = <>The latest task read reports this outcome.</>; }
 else if (row.group === "stopped") { title = "Stopped"; body = <>The latest task read reports that it stopped. Open the task to close it, or continue it in your tool.</>; }
 // A task Code's queue block says waits for a place: Code's own sentence (the place in line, why, what to do) and the tasks that hold the person's places. An older Code sends no block: the old fixed line.
 else if (waitsInLine(row.task) && row.task.queuePosition !== undefined && row.task.queueLine !== undefined) { title = "Queued"; body = <><VisibleText text={row.task.queueLine} /> Nothing is spent while it waits. Open the task to cancel it.</>; extra = <QueueHolders holders={row.task.queueHolders} mine={isOwnRow(row)} />; }
 else if (row.task.queueLine !== undefined && row.line === row.task.queueLine) { title = "Queued"; body = <>Rovara starts it by itself when one of your tasks finishes. Nothing is spent while it waits. Open the task to cancel it.</>; }
 else if (row.line === GETTING_READY_WORDS) { title = GETTING_READY_WORDS; body = <MachineStartText startedAt={row.task.createdAt} />; }
 else if (row.line === "In the queue") { title = "In the queue"; body = <>The task read shows it is queued. Rovara can't tell yet when it will start.</>; }
 else { title = "Rovara is working"; body = <>{row.line}. Rovara shows no decision waiting on you for this task.</>; }
 return <section className="rv-qp-step" aria-label="Decision" data-testid="decision-quiet"><h3>{title}</h3><p>{body}</p>{extra}</section>;
}
