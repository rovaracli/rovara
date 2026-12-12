import type { SessionActivityItem } from "@agentx/contracts/web";
import { withoutPlanFence } from "./rail-words.js";

// The plan check (Rovara's "plan_critic" step) reads the plan in a sandbox and writes its reasoning for engineers: file lookups, paths inside the machine ("Path not found: /mnt/workspace/..."), raw notes.
// The feed shows one plain line for each such item and keeps the text behind "Technical detail".

/** The label of the folded text. */
export const TECHNICAL_DETAIL = "Full text";
/** The label over a note Rovara wrote about what it could and could not read of the project (G1204-126: a plain label, not "Technical note"). */
export const TECHNICAL_NOTE = "What Rovara could read of the project";
/** A path inside the agent's machine, or a file lookup that failed there: words for engineers, never for the person. */
export const INTERNAL_PATH = /\/mnt\/workspace\b|\bPath not found:|\bFile not found:/u;
const PLAN_CHECK_STEP = "plan_critic";
/** One calm line for a look-up that found nothing (the agent often checks a path that is not in the project): not an error. */
export const FILE_WORDS = "The agent checked for a file that isn't in the project.";

/** The operations of the plan check: the ones whose step line is `plan_critic`. */
export function criticOperations(items: readonly SessionActivityItem[]): ReadonlySet<string> {
 return new Set(items.flatMap(item => (item.kind === "step" && item.label.trim().toLowerCase() === PLAN_CHECK_STEP ? [item.operationId] : [])));
}

/**
 * The one plain line and the folded text for an item that is the plan check's own reasoning (an assistant message, a note or an error from its operation) or any note or message that carries an internal path;
 * undefined for every other item, which is drawn as it was.
 */
export function foldedText(item: SessionActivityItem, critic: boolean): { summary: string; detail: string } | undefined {
 if (item.kind === "message" && item.role === "assistant") {
  const detail = withoutPlanFence([item.thinking, item.text].filter((part): part is string => part !== undefined && part !== "").join("\n\n"));
  if (critic) return { summary: "The plan check reviewed the plan.", detail };
  return INTERNAL_PATH.test(detail) ? { summary: FILE_WORDS, detail } : undefined;
 }
 if (item.kind === "note" || item.kind === "error") {
  if (critic) return { summary: item.kind === "error" ? "The plan check ran into a problem." : "A note from the plan check.", detail: item.text };
  return INTERNAL_PATH.test(item.text) ? { summary: FILE_WORDS, detail: item.text } : undefined;
 }
 return undefined;
}
