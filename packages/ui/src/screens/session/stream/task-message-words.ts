import type { ReadTask } from "../workspace-types.js";
import { clockTime } from "../task-time.js";

/** A message as the task read gives it: a source or state this build does not know reads as "unknown" and is shown plainly (no source label, "Sent"). */
export type ShownMessage = NonNullable<ReadTask["messages"]>[number];

/** Batch 1204AE: the words of a message to Rovara during a build. Fixed here; the person's own text is shown as they wrote it. */
export const MESSAGE_PLACEHOLDER = "Tell Rovara something. It reads this at its next step.";
export const MESSAGE_LABEL = "Message Rovara";
/** The same box under the plan card, where Ask for changes opens it: it carries the button's own words, so the box and the button say one thing (owner pick 12, row 100). */
export const ASK_FOR_CHANGES_LABEL = "Ask for changes";
export const MESSAGE_SEND = "Send message";
/** A message cut from a step's prompt for size: the step started without it. */
export const MESSAGE_WAITING_WORDS = "Waiting: Rovara reads it at the next step";
export const MESSAGE_SENT_WORDS = "Sent";
export const MESSAGE_FAILED_WORDS = "Couldn't send this message. Your text is still here. Try again.";
/** Said, quietly, under the messages to a person who can read the task but may not message Rovara (a viewer or commenter). */
export const MESSAGE_READ_ONLY_WORDS = "Only the task owner and People owners can message Rovara.";
/** Said under the box: it is a message, never a stop. */
export const MESSAGE_NOTE = "Rovara keeps working. To end the work, use Stop.";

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
