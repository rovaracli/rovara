import type { WorkEventKind } from "./work-event.js";
/**
 * The id of a work event, derived from the source change: the same kind, task and `source` (a short text that names the change inside the task: a request id, a milestone number, `<repository>#<number>`, an
 * operation id) is always the same id. A repeat of a change (a retry, a replayed webhook) therefore names the event it already wrote, and a store that writes an id once keeps one event.
 */
export declare function workEventId(parts: {
    kind: WorkEventKind;
    taskId: string;
    source: string;
}): string;
