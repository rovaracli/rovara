import type { SessionActivityItem } from "@agentx/contracts/web";
import { foldedText, isNotFoundMiss, toolMisuse } from "./critic-text.js";
import { activityKey, isTechnicalNote, NO_REPOS, toolSummary, type RepoNames } from "./rail-words.js";
import type { SteerLookup } from "./steer-lines.js";

// What the stream shows in the open and what it keeps one click away. The open lines are a short plain account of each stage (its heading and outcome, the notes Rovara wrote, errors, a failure that is real); the agent's own prose,
// each of its tool calls, the instructions it was given and lines that are only hashes sit behind one "Behind the scenes" header per run, so a person is not asked to read the agent's whole monologue (G1204-69).

/** A line that is a digest for engineers ("Verified candidate digest ad6131c…"): the person gains nothing from reading a hash, so it sits behind the scenes. */
export const isHashLine = (text: string): boolean => /\bdigest\s+[0-9a-f]{6,}/iu.test(text);
/** Rovara's own "Rovara result: done" line: said once, since the stage's own heading already says how it ended. */
export const isResultLine = (text: string): boolean => /^Rovara result:/iu.test(text.trim());

export interface QuietContext {
 /** The operations that are the plan check's. */
 critics: ReadonlySet<string>;
 steers?: SteerLookup | undefined;
 /** Failed tool calls the agent later repeated successfully (keyed by `activityKey`). */
 retried: ReadonlySet<string>;
 /** The operations whose step itself failed. */
 failedOps: ReadonlySet<string>;
}

/**
 * Whether an activity item belongs behind the scenes: the agent's prose, a tool call that worked (or that missed, was misused or was retried: the agent's own slip, not a failure of the task), Rovara's instructions to the agent,
 * a technical note and a hash line. A step heading, a note, an error, a retry, a failure that is real and a person's own message stay in the open.
 */
export function isQuietActivity(item: SessionActivityItem, context: QuietContext): boolean {
 const critic = context.critics.has(item.operationId);
 switch (item.kind) {
  case "message":
   if (item.role === "user") return context.steers?.(item.text) === undefined;
   // The plan check's own message has its one plain line in the open (its text is behind "Technical detail" there).
   return !(critic && foldedText(item, critic) !== undefined);
  case "tool": {
   if (item.status !== "failed") return true;
   const result = item.result ?? "";
   return isNotFoundMiss(item.name, result, item.args) || (!context.failedOps.has(item.operationId) && toolMisuse(result) !== undefined) || context.retried.has(activityKey(item));
  }
  case "note": return isTechnicalNote(item.text) || isHashLine(item.text) || (!critic && foldedText(item, critic) !== undefined);
  default: return false;
 }
}

/**
 * The tool lines with the repeats taken out: two identical lines in a row (the same action on the same target, with the same outcome) show once, and every "tool isn't available" or "call wasn't accepted" slip of one
 * stage shows once, with how many times it happened (a slip of another tool, or a call with other arguments, is its own line, so no tool name or result is lost). A tool call that failed for real is never merged. `times` says how many slips the kept line stands for.
 */
export function withoutRepeatedTools(items: readonly SessionActivityItem[], failedOps: ReadonlySet<string>, repos: RepoNames = NO_REPOS): { items: SessionActivityItem[]; times: ReadonlyMap<string, number> } {
 const kept: SessionActivityItem[] = [], times = new Map<string, number>(), slips = new Map<string, string>();
 let before: { operationId: string; key: string } | undefined;
 for (const item of items) {
  if (item.kind !== "tool") { before = undefined;kept.push(item);continue; }
  const misuse = item.status === "failed" && item.result !== undefined && !failedOps.has(item.operationId) ? toolMisuse(item.result) : undefined;
  if (misuse !== undefined) {
   const slip = item.operationId + "\u0000" + misuse + "\u0000" + item.name + (misuse === "bad_arguments" ? "\u0000" + item.args : ""), first = slips.get(slip);
   if (first !== undefined) { times.set(first, (times.get(first) ?? 1) + 1);continue; }
   slips.set(slip, activityKey(item));times.set(activityKey(item), 1);
   kept.push(item);
   before = undefined;
   continue;
  }
  const key = item.status + "\u0000" + toolSummary(item.name, item.args, repos);
  if (before !== undefined && before.operationId === item.operationId && before.key === key) continue;
  before = { operationId: item.operationId, key };
  kept.push(item);
 }
 return { items: kept, times };
}
