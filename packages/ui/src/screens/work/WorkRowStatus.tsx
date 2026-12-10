import { endedWords, type WorkRow } from "../../api/work-read.js";
import { HeldState } from "../../design/HeldState.js";
import { taskMerged } from "../../api/task-merged.js";
import { StatusChip } from "../../design/StatusChip.js";
import { TaskStatusWord } from "../task-view/TaskStatusWord.js";

/**
 * One plain status per row, the same word the row's line uses. Failed and Stopped are two different things (see `endedWords`); a row that is asking for the person says "Needs you"; a row
 * that ended or finished says so. "Unknown" is only for a row whose own view could not be read.
 */
export function WorkRowStatus({ row }: { row: WorkRow }) {
 const task = row.task;
 // ONE-PLAN 1210 (P1): a row with Code's task view says the view's status word, nothing worked out here.
 if (task.view !== undefined) return <TaskStatusWord view={task.view} />;
 if (task.detailUnread === true) return <HeldState />;
 if (taskMerged(task)) return <StatusChip state="merged" />;
 if (task.status === "FAILED" || task.workflow?.state === "BLOCKED" || task.status === "INTERRUPTED") return <StatusChip state={endedWords(task).word === "Failed" ? "failed" : "stopped"} />;
 if (task.status === "CLOSED") return <StatusChip state="closed" />;
 if (task.status === "CANCELLED") return <StatusChip state="stopped" />;
 if (row.group === "you") return <StatusChip state="needs_you" />;
 if (task.status === "STARTING") return <StatusChip state="queued" />;
 if (task.outcome === "ANSWERED" || task.workflow?.outcome === "ANSWERED") return <StatusChip state="done" />;
 if (row.group === "done") return <StatusChip state="done" />;
 if (row.group === "others") return <StatusChip state="waiting" />;
 if (row.tone === "run") return <StatusChip state={task.workflow?.stage === "VERIFY" || task.workflow?.stage === "REVIEW" ? "checking" : "running"} />;
 return <HeldState />;
}
