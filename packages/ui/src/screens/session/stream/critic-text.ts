import type { SessionActivityItem } from "@agentx/contracts/web";

// The plan check (Rovara's "plan_critic" step) reads the plan in a sandbox and writes its reasoning for engineers: file lookups, paths inside the machine ("Path not found: /mnt/workspace/..."), raw notes.
// The feed shows one plain line for each such item and keeps the text behind "Technical detail".

/** The label of the folded text. */
export const TECHNICAL_DETAIL = "Technical detail";
/** A path inside the agent's machine, or a file lookup that failed there: words for engineers, never for the person. */
export const INTERNAL_PATH = /\/mnt\/workspace\b|\bPath not found:|\bFile not found:/u;
const PLAN_CHECK_STEP = "plan_critic";
const FILE_WORDS = "A file the agent looked for wasn't found.";

/** The operations of the plan check: the ones whose step line is `plan_critic`. */
export function criticOperations(items: readonly SessionActivityItem[]): ReadonlySet<string> {
 return new Set(items.flatMap(item => (item.kind === "step" && item.label.trim().toLowerCase() === PLAN_CHECK_STEP ? [item.operationId] : [])));
}

const LOOKUP_TOOLS: ReadonlySet<string> = new Set(["read", "ls", "find", "grep"]);
const MISSING = /\b(?:not found|no such file|ENOENT|does not exist|cannot find)\b/iu;
/** A failed look-up that only found nothing there (a file or folder that is not in the project, a path inside the agent's machine): an exploration miss, not a task error. */
export const isNotFoundMiss = (tool: string, result: string): boolean => INTERNAL_PATH.test(result) || (LOOKUP_TOOLS.has(tool.trim().toLowerCase()) && MISSING.test(result));
/**
 * The failed tool calls that the agent later repeated successfully (the same tool, later in the same step, ended done): a first try that missed and a retry that worked, which is how
 * agents normally work and not a problem with the task. Keyed like an activity item: operation, sequence, kind.
 */
export function retriedFailures(items: readonly SessionActivityItem[]): ReadonlySet<string> {
 const retried = new Set<string>(), worked = new Set<string>();
 for (let index = items.length - 1; index >= 0; index -= 1) {
  const item = items[index]!;
  if (item.kind !== "tool") continue;
  const key = item.operationId + "\u0000" + item.name.trim().toLowerCase();
  if (item.status === "done") worked.add(key);
  else if (item.status === "failed" && worked.has(key)) retried.add(item.operationId + ":" + String(item.sequence) + ":" + item.kind);
 }
 return retried;
}

/** What a tool's failed result says in one line when its text is internal (a path in the machine), else undefined: the raw text stays behind Details. */
export const internalFailureWords = (result: string): string | undefined => (INTERNAL_PATH.test(result) ? FILE_WORDS : undefined);

/**
 * The one plain line and the folded text for an item that is the plan check's own reasoning (an assistant message, a note or an error from its operation) or any note or message that carries an internal path;
 * undefined for every other item, which is drawn as it was.
 */
export function foldedText(item: SessionActivityItem, critic: boolean): { summary: string; detail: string } | undefined {
 if (item.kind === "message" && item.role === "assistant") {
  const detail = [item.thinking, item.text].filter((part): part is string => part !== undefined && part !== "").join("\n\n");
  if (critic) return { summary: "The plan check reviewed the plan.", detail };
  return INTERNAL_PATH.test(detail) ? { summary: FILE_WORDS, detail } : undefined;
 }
 if (item.kind === "note" || item.kind === "error") {
  if (critic) return { summary: item.kind === "error" ? "The plan check ran into a problem." : "A note from the plan check.", detail: item.text };
  return INTERNAL_PATH.test(item.text) ? { summary: FILE_WORDS, detail: item.text } : undefined;
 }
 return undefined;
}
