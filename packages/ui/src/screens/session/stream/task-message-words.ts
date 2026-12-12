import type { ReadTask } from "../workspace-types.js";
import { clockTime } from "../task-time.js";

/** A message as the task read gives it: a source or state this build does not know reads as "unknown" and is shown plainly (no source label, "Sent"). */
export type ShownMessage = NonNullable<ReadTask["messages"]>[number];

/** Batch 1204AE: the words of a message to Rovara during a build. Fixed here; the person's own text is shown as they wrote it. */
export const MESSAGE_PLACEHOLDER = "Tell Rovara something. It reads this at its next step.";
export const MESSAGE_LABEL = "Message Rovara";
export const MESSAGE_SEND = "Send message";
/** A message cut from a step's prompt for size: the step started without it. */
export const MESSAGE_WAITING_WORDS = "Waiting: Rovara reads it at the next step";
export const MESSAGE_SENT_WORDS = "Sent";
export const MESSAGE_FAILED_WORDS = "Couldn't send this message. Your text is still here. Try again.";
/** What the box says once a message is taken: the person sees it was kept, and what happens to it (a message never just disappears). */
export const MESSAGE_TAKEN_WORDS = "Sent. Rovara reads it at its next step.";
export const MESSAGE_READ_WORDS = "Sent. Rovara has read it.";
/** What the task page says where a pull request is open and this person may not ask for changes in the app (Code: `canMessage` false): how to ask for changes. */
export const ASK_CHANGES_WORDS = "To ask for changes, comment on the pull request on GitHub. Rovara reads the comments and asks the task's owner which ones to fix.";
/** A message Code answers with words of its own (`detail`: it asks for changes on the pull request, or waits for a later step) is echoed with them. */
export const messageEchoWords = (message: { state?: string | undefined; detail?: string | undefined } | undefined): string =>
 message?.state === "seen" || message?.state === "answered" ? MESSAGE_READ_WORDS : message?.detail !== undefined ? "Sent. " + message.detail : MESSAGE_TAKEN_WORDS;
/** Said under the box: it is a message, never a stop. */
export const MESSAGE_NOTE = "Rovara keeps working. To end the work, use Stop.";
/** The box on a pull request that waits (nothing is running): the words ask for changes on the pull request, and say what Rovara does with them (the same round a comment on the pull request starts). */
export const MESSAGE_PR_PLACEHOLDER = "Say what to change on the pull request.";
export const MESSAGE_PR_NOTE = "Rovara reads your request, then asks you to confirm what to change.";

/** Where a message came from, as the line says it. */
export function sourceWords(source: ShownMessage["source"]): string {
 return source === "slack" ? "from Slack" : source === "linear" ? "from Linear" : source === "web" ? "from the web" : "";
}

/** Where a message stands: "Sent", "Seen 21:14" (the time Rovara read it) or, when its step started without it, the waiting words. */
export function stateWords(message: Pick<ShownMessage, "state" | "seenAt" | "answeredAt" | "detail">): string {
 if (message.state !== "seen" && message.state !== "answered") return message.detail !== undefined ? MESSAGE_WAITING_WORDS : MESSAGE_SENT_WORDS;
 const time = clockTime(message.seenAt ?? message.answeredAt);
 return time === undefined ? "Seen" : "Seen " + time;
}

/** The size counter under the box ("120 / 2,000"). */
export const sizeWords = (used: number, max: number): string => used.toLocaleString("en-US") + " / " + max.toLocaleString("en-US");
