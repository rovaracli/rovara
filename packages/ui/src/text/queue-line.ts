// A waiting task's row says its place in line in ONE line (mocks 12-11 frame 03, G1203-61): the place first, then why it waits. One line, so a change after a cancel swaps text in place and never adds a second line.
import { placeInLine } from "@agentx/contracts/web";

export interface QueueRowLine { place: string; rest: string }
/** "2nd in line." and "Starts when one of your 2 running tasks finishes." The reason comes from what Code sent (`queueReason`, the tasks that hold the person's places); a task Code gives no reason for says "Starts when a place frees up." */
export function queueRowLine(task: { queuePosition?: number | undefined; queueReason?: string | undefined; queueHolders?: readonly unknown[] | undefined }): QueueRowLine | undefined {
 if (task.queuePosition === undefined) return undefined;
 const holders = task.queueHolders?.length ?? 0;
 const rest = task.queueReason === "company_full" ? "Starts when your company has a free place."
  : holders === 1 ? "Starts when your running task finishes."
  : holders > 1 ? `Starts when one of your ${String(holders)} running tasks finishes.`
  : "Starts when a place frees up.";
 return { place: `${placeInLine(task.queuePosition)} in line.`, rest };
}

/** The same line from the task view's own `queue` (`{ place, words }`, Code's lane M): used when the work list sent no place of its own. Code's `words` is the reason; with none, the place alone shows. */
export function queueNoteLine(note: { place: number; words?: string | undefined } | undefined): QueueRowLine | undefined {
 return note === undefined ? undefined : { place: `${placeInLine(note.place)} in line.`, rest: note.words ?? "" };
}
