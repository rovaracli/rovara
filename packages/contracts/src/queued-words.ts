// A task made while every one of its person's open-task places was taken waits in line (Rovara Code 1.22). These are Code's own words for it, as Code says them in its status line
// (`queuedReasonWords`, Code packages/contracts/src/task-words.ts), so the start box, the task page and the task list say what Slack and the CLI say.

/** What a queued task waits for. */
export const QUEUED_REASON = "starts when one of your tasks finishes";

/** "1st", "2nd", "3rd", "11th": a place in line, in words. */
export function placeInLine(position: number): string {
  const rest = position % 100;
  const suffix = rest >= 11 && rest <= 13 ? "th" : (["th", "st", "nd", "rd"][position % 10] ?? "th");
  return `${String(position)}${suffix}`;
}

/** "Queued: starts when one of your tasks finishes (2nd in line)": the task page and the task list. */
export const queuedLine = (position: number): string => `Queued: ${QUEUED_REASON} (${placeInLine(position)} in line)`;

/** "Queued, 2nd in line": the start box once the task is accepted into the line. */
export const queuedConfirmation = (position: number): string => `Queued, ${placeInLine(position)} in line`;

/** What a queued task's list row says before its place is known (a list answer carries Code's own line instead). */
export const QUEUED_PLAIN = `Queued: ${QUEUED_REASON}`;

/** How many tasks one person can have waiting to start (Rovara Code's `QUEUE_PER_PERSON_MAX`; Code refuses the next start in words that name it). */
export const QUEUE_PER_PERSON_MAX = 5;

/** What the start box says when the person's line is already full: the real number, and what to do. */
export const queueFullWords = (max: number): string => `You already have ${String(max)} tasks waiting to start, the most allowed. Cancel one to queue this task.`;
