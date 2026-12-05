import type { SessionActivityItem } from "@agentx/contracts/web";
import { foldedText, TECHNICAL_NOTE } from "./critic-text.js";
import { isTechnicalNote, statusWords, stepWords } from "./rail-words.js";
import type { SteerLookup } from "./steer-lines.js";

/** An instruction given to the agent, or a note written for Rovara's engineers: text a reader scanning the page does not need between every step. */
export type MetaItem = Extract<SessionActivityItem, { text: string }>;
/** One line of the stream's activity: an item as it is, or the meta text of one stage gathered under a single quiet header. */
export type ActivityEntry = { kind: "item"; item: SessionActivityItem } | { kind: "meta"; operationId: string; items: readonly MetaItem[] };

/** Whether an item is meta text (and not the plan check's own folded reasoning, which has its own plain line). */
export function isMetaItem(item: SessionActivityItem, critic: boolean, steers?: SteerLookup): item is MetaItem {
 if (foldedText(item, critic) !== undefined) return false;
 // A person's own message to the agent is their words, not a prompt Rovara wrote: it stays in the open.
 if (item.kind === "message" && item.role === "user" && steers?.(item.text) !== undefined) return false;
 return (item.kind === "message" && item.role === "user") || (item.kind === "note" && isTechnicalNote(item.text));
}
/** What a meta item is called inside its group. */
export const metaLabel = (item: MetaItem): string => (item.kind === "message" ? "Instructions given to the agent" : TECHNICAL_NOTE);
/** The group's one header. */
export const metaHeader = (count: number): string => "Behind the scenes (" + String(count) + ")";

/**
 * The activity with its repeated labels folded: a stage that has two or more meta items (instructions, technical notes) keeps them under one header placed where the first one was, and a step
 * header that says what the one before it said ("Working on the task · done" again) is left out, since it is the same stage going on. A lone meta item stays as it was.
 */
export function groupActivity(items: readonly SessionActivityItem[], critics: ReadonlySet<string>, steers?: SteerLookup, foldMeta = true): ActivityEntry[] {
 const metaOf = new Map<string, MetaItem[]>();
 for (const item of items) if (isMetaItem(item, critics.has(item.operationId), steers)) metaOf.set(item.operationId, [...(metaOf.get(item.operationId) ?? []), item]);
 const entries: ActivityEntry[] = [], placed = new Set<string>(), stale = staleStepItems(items);
 let lastStep: string | undefined, firstPrepare: string | undefined;
 for (const item of items) {
  if (stale.has(item)) continue;
  if (isMetaItem(item, critics.has(item.operationId), steers)) {
   const all = metaOf.get(item.operationId)!;
   if (all.length < 2 || !foldMeta) entries.push({ kind: "item", item });
   else if (!placed.has(item.operationId)) { placed.add(item.operationId);entries.push({ kind: "meta", operationId: item.operationId, items: all }); }
   continue;
  }
  if (item.kind === "step") {
   const shown = laterPrepare(item, firstPrepare);
   firstPrepare ??= shown.first;
   const words = stepWords(shown.item.label) + (shown.item.status === undefined ? "" : " · " + statusWords(shown.item.status));
   if (words === lastStep) continue;
   lastStep = words;
   entries.push({ kind: "item", item: shown.item });
   continue;
  }
  entries.push({ kind: "item", item });
 }
 return entries;
}

/**
 * The step line a person reads: Rovara prepares the project twice, before planning and again after the plan is approved (to build). The second run is a different operation with the same name, so it read as setup repeated
 * ("Getting the project ready · done" twice, G1204-92); it is called what it is, installing the dependencies for the build. `first` is the operation of the first prepare step seen, for the next call.
 */
function laterPrepare(item: Extract<SessionActivityItem, { kind: "step" }>, firstPrepare: string | undefined): { item: Extract<SessionActivityItem, { kind: "step" }>; first: string | undefined } {
 if (item.label.trim().toLowerCase() !== "prepare") return { item, first: undefined };
 return firstPrepare === undefined || firstPrepare === item.operationId ? { item, first: item.operationId } : { item: { ...item, label: "prepare_build" }, first: undefined };
}

const OPEN_STATUS = new Set(["accepted", "queued", "running", "pending", "starting"]);
/** The step headers a later header of the same step has replaced while they still said "waiting to start" or "running": they would read as live beside the step's own "done". */
function staleStepItems(items: readonly SessionActivityItem[]): ReadonlySet<SessionActivityItem> {
 const stale = new Set<SessionActivityItem>(), later = new Set<string>();
 for (let index = items.length - 1; index >= 0; index -= 1) {
  const item = items[index]!;
  if (item.kind !== "step") continue;
  const key = item.operationId + "\u0000" + stepWords(item.label).toLowerCase();
  if (item.status !== undefined && OPEN_STATUS.has(item.status.trim().toLowerCase()) && later.has(key)) stale.add(item);
  later.add(key);
 }
 return stale;
}
