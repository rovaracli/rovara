import { endingWord, taskEnding, type EndingFacts, type EndingWord } from "./task-ending.js";

/**
 * The one plain word for a task that ended without finishing, and what the person can do. Two words, two meanings: Failed (its own work failed, for example a test) and Stopped (it is waiting for a person,
 * was stopped, or was interrupted before it finished). The word comes from `taskEnding`, the same rule the task page's notice and header use, so the row's chip, its line, the card, Home, Inbox
 * and the task page never name one ending two ways. A task still BLOCKED waits for a person, so it reads "Stopped" even when its last run failed.
 */
export function endedWords(task: EndingFacts, sessionStatus?: string): { word: EndingWord; line: string } {
 const ending = taskEnding(sessionStatus, task);
 // No ending is read for a task that is not over (a failed advisory plan check on a task still going): the engine's own status decides, as it did before.
 const word: EndingWord = ending === undefined ? (task.status === "FAILED" ? "Failed" : "Stopped") : endingWord(ending);
 if (word === "Failed") return { word, line: "Open it to see what failed" };
 if (task.workflow?.state === "BLOCKED") return { word, line: "Can't continue until something changes. Open it to see what" };
 return { word, line: "Open it to continue or close it" };
}
