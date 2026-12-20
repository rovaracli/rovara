// ONE-PLAN 1210 (PLAN.md section 5.2 and 5.7, Appendix A.1): the CORE of the task view, the part Code's projector (`projectTaskViewCore`, broker `core/task-view/view.ts`) works out from the task's standing for ONE reader: the stage,
// the status word, the headline, whose move it is, the ONE action, and the stop or the wait. The full `TaskView` is this plus what the task record holds (the request, the pull requests, the proof, the cost). A work-list row carries
// `TaskRowView` (this plus the id and version), so a list row and the task page read the SAME status and headline, and can never disagree. Display contract, read TOLERANTLY (P4). Pure zod, browser-safe.
import { z } from "zod";
import { PULL_REQUEST_OPEN_KINDS, TaskAdminWaitSchema, TASK_MOVE_WHO, TASK_VIEW_HEADLINE_MAX, TASK_VIEW_OUTCOMES, TASK_VIEW_SECONDARY_MAX, TASK_VIEW_STAGES, TASK_VIEW_STATUSES } from "./task-view.js";
import { MergeAskSchema } from "./merge-ask.js";
import { PersonRefSchema, TaskViewActionSchema } from "./task-view-action.js";
import { listOf, maybe, shortText } from "./tolerant-read.js";
import { TaskWaitSchema, TypedStopSchema } from "./typed-stop.js";
import { PROOF_LEVELS } from "./proof-record.js";
const count = z.number().int().nonnegative();
export const TaskRowViewSchema = z.looseObject({
    id: z.string().min(1).max(256),
    version: z.number().int().nonnegative(),
    stage: z.enum(TASK_VIEW_STAGES),
    status: z.enum(TASK_VIEW_STATUSES),
    outcome: maybe(z.enum(TASK_VIEW_OUTCOMES)),
    headline: shortText(TASK_VIEW_HEADLINE_MAX),
    move: z.looseObject({ who: z.enum(TASK_MOVE_WHO), person: maybe(PersonRefSchema), role: maybe(shortText(80)) }),
    action: maybe(TaskViewActionSchema),
    secondary: listOf(TaskViewActionSchema, TASK_VIEW_SECONDARY_MAX),
    stop: maybe(TypedStopSchema),
    mergeAsk: maybe(MergeAskSchema),
    wait: maybe(TaskWaitSchema),
    firstStepStarted: maybe(z.boolean()),
    starting: maybe(z.boolean()),
    pullRequestOpen: maybe(z.enum(PULL_REQUEST_OPEN_KINDS)),
    queue: maybe(z.looseObject({ place: z.number().int().positive(), words: maybe(shortText(300)) })),
    adminWait: maybe(TaskAdminWaitSchema),
    rowProof: maybe(z.looseObject({ level: z.enum(PROOF_LEVELS), counts: z.looseObject({ total: count, proven: count, notProven: count, couldNotCheck: count, failed: count, checking: maybe(count) }) })),
});
/** Reads a row's view; `undefined` when its required core does not read (a row then shows the old status, or "Status unavailable"). */
export function parseTaskRowView(input) {
    const parsed = TaskRowViewSchema.safeParse(input);
    return parsed.success ? parsed.data : undefined;
}
