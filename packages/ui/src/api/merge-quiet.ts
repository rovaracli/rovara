// Batch C, C1: the merge ask is Code's (`mergeAsk`, with the action's `kind`); two small rules keep a Merge that is not one press from ever drawing as the primary button. The page decides nothing else about the merge.
import type { OneTaskView, TaskViewAction } from "@agentx/contracts/web";

/**
 * The card says Rovara is still checking the pull request and Code still offers Merge (`keepMerge` in Code's `withMergeAsk`): Rovara has not judged the head yet, so a person who merges on purpose may.
 * The Merge is Code's, drawn quiet; the page adds no block of its own and no louder look. Code offers no Merge at all while a test review is pending (the action is absent), and an older Code never sends this pair.
 */
export const quietMergeWhileChecking = (view: Pick<OneTaskView, "mergeAsk" | "action" | "stop">): boolean =>
  view.mergeAsk?.state === "checking" && view.mergeAsk.oneTap !== true && view.action?.id === "task.merge" && view.stop === undefined;

/** A Merge that its own ask says is not one press is never the primary button, whatever `kind` came with it (the ask is the table's, the kind rides beside it). Anything else is returned as it is. */
export const quietMergeOf = <T extends Pick<TaskViewAction, "id" | "kind">>(action: T, ask: Pick<NonNullable<OneTaskView["mergeAsk"]>, "oneTap"> | undefined): T =>
  action.id === "task.merge" && ask !== undefined && !ask.oneTap && action.kind === "primary" ? { ...action, kind: "secondary" as const } : action;
