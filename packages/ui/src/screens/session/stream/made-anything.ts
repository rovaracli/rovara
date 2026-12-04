/** The parts of a task read that say whether it made anything (both task readers carry them). */
export interface MadeFacts { changedFiles?: readonly unknown[] | undefined; pullRequests?: readonly unknown[] | undefined; verificationReport?: unknown; proofTable?: unknown; evidence?: unknown; testing?: { rows: readonly unknown[] } | undefined }

/**
 * Whether the task made anything to look at: changed files, a pull request, or proof (a verification report, the proof table, the evidence or the testing rows). An ended task that made none (one a limit stopped before it
 * wrote anything) is not offered a link to "the changes, proof and pull request": there is nothing behind it.
 */
export function madeChangesProofOrPullRequest(task: MadeFacts | undefined): boolean {
 if (task === undefined) return false;
 return (task.changedFiles?.length ?? 0) > 0 || (task.pullRequests?.length ?? 0) > 0 || task.verificationReport !== undefined || task.proofTable !== undefined || task.evidence !== undefined || (task.testing?.rows.length ?? 0) > 0;
}
