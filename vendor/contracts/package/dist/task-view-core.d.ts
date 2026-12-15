import { z } from "zod";
import { type TaskView } from "./task-view.js";
import { type ProofLevel, type ProofShownCounts } from "./proof-record.js";
/** What the projector decides: the members of a task view that depend on the reader and the task's standing, and nothing the record alone holds. */
export type TaskViewCore = Pick<TaskView, "stage" | "status" | "outcome" | "headline" | "move" | "action" | "secondary" | "stop" | "mergeAsk" | "wait" | "firstStepStarted" | "starting" | "pullRequestOpen" | "queue" | "adminWait">;
/** W1211 D5: the proof of a row that waits to be merged, as the task page's proof summary counts it. Only on a READY_TO_MERGE row, so a list costs one proof read per merge ask, not per row. */
export type TaskRowProof = {
    level: ProofLevel;
    counts: ProofShownCounts;
};
/** What a work-list row carries of the view: the core with the task's id and version. Cloud and the CLI read the status and headline of a row from here, never from their own rule. */
export type TaskRowView = TaskViewCore & Pick<TaskView, "id" | "version"> & {
    rowProof?: TaskRowProof | undefined;
};
export declare const TaskRowViewSchema: z.ZodType<TaskRowView, unknown>;
/** Reads a row's view; `undefined` when its required core does not read (a row then shows the old status, or "Status unavailable"). */
export declare function parseTaskRowView(input: unknown): TaskRowView | undefined;
