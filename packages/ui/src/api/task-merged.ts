/** What the work list, the sidebar, the session page and the row chip all read to say a task's change is merged. One copy, so a list row and the page it opens never disagree. */

/** Every pull request of the task is merged (a task has one per repository, up to 32): one merged beside an open or a closed-unmerged one is a change only partly landed. */
export const allPullsMerged = (pulls: ReadonlyArray<{ state?: unknown }> | undefined): boolean => pulls !== undefined && pulls.length > 0 && pulls.every(pull => pull.state === "merged");

/**
 * Whether the task's change is merged: the workflow reached MERGED, either outcome word says MERGED, or EVERY pull request is merged (a task, or a list row, that leaves a field out reads as not merged on it).
 * A task Code closes by itself once its pull requests merge reads CLOSED (its stage no longer says MERGED), and it is still a merged task: "Merged", not "Stopped". A task with some pull requests merged and others open, or closed without merging, is not merged, and a stopped task stays stopped.
 */
export const taskMerged = (task: { workflow?: { stage?: unknown; outcome?: unknown } | undefined; outcome?: unknown; pullRequests?: ReadonlyArray<{ state?: unknown }> | undefined }): boolean =>
 task.workflow?.stage === "MERGED" || task.workflow?.outcome === "MERGED" || task.outcome === "MERGED" || allPullsMerged(task.pullRequests);
