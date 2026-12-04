/**
 * The one plain word for a task that ended without finishing, and what the person can do. Three states, three meanings: Failed (its own work failed, for example a test), Blocked (it cannot continue until
 * something changes) and Stopped (it was stopped or interrupted before it finished). The same word is the row's status chip, so a row never says one thing in its line and another in its chip.
 */
export function endedWords(task: { status?: string | undefined; workflow?: { state?: string | undefined } | undefined }): { word: "Failed" | "Blocked" | "Stopped"; line: string } {
 if (task.status === "FAILED") return { word: "Failed", line: "Open it to see what failed" };
 if (task.workflow?.state === "BLOCKED") return { word: "Blocked", line: "Can't continue until something changes. Open it to see what" };
 return { word: "Stopped", line: "Open it to continue or close it" };
}
