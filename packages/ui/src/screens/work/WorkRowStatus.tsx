import { endedWords, type WorkRow } from "../../api/work-read.js";
import { HeldState } from "../../design/HeldState.js";
import { taskMerged } from "../../api/task-merged.js";
import { StatusChip } from "../../design/StatusChip.js";

/**
 * One plain status per row, the same word the row's line uses. Failed, Blocked and Stopped are three different things (see `endedWords`); a row that is asking for the person says "Needs you"; a row
 * that ended or finished says so. "Unknown" is only for a row whose own view could not be read.
 */
export function WorkRowStatus({ row }: { row: WorkRow }) {
 const task = row.task;
 if (task.detailUnread === true) return <HeldState />;
 if (taskMerged(task)) return <StatusChip state="merged" />;
 if (task.status === "FAILED" || task.workflow?.state === "BLOCKED" || task.status === "INTERRUPTED") return <StatusChip state={endedWords(task).word === "Failed" ? "failed" : endedWords(task).word === "Blocked" ? "blocked" : "stopped"} />;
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
