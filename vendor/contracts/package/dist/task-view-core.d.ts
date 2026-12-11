import { z } from "zod";
import { type TaskView } from "./task-view.js";
/** What the projector decides: the members of a task view that depend on the reader and the task's standing, and nothing the record alone holds. */
export type TaskViewCore = Pick<TaskView, "stage" | "status" | "outcome" | "headline" | "move" | "action" | "secondary" | "stop" | "wait" | "firstStepStarted" | "starting" | "queue" | "adminWait">;
/** What a work-list row carries of the view: the core with the task's id and version. Cloud and the CLI read the status and headline of a row from here, never from their own rule. */
export type TaskRowView = TaskViewCore & Pick<TaskView, "id" | "version">;
export declare const TaskRowViewSchema: z.ZodType<TaskRowView, unknown>;
/** Reads a row's view; `undefined` when its required core does not read (a row then shows the old status, or "Status unavailable"). */
export declare function parseTaskRowView(input: unknown): TaskRowView | undefined;
