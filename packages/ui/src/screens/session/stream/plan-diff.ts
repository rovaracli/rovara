import type { ReadPlan } from "../../../api/work.js";

const shorter = (text: string): string => (text.length > 120 ? text.slice(0, 117) + "..." : text);

/**
 * What changed between two versions of a plan, one plain sentence each: requirements added, dropped or reworded, checks added or dropped, and files added or dropped. Compared by the ids and words Code served;
 * nothing is guessed. An empty list means the two versions read the same here.
 */
export function planChanges(before: ReadPlan, after: ReadPlan): string[] {
 const out: string[] = [];
 const was = new Map(before.requirements.map(requirement => [requirement.id, requirement]));
 const now = new Map(after.requirements.map(requirement => [requirement.id, requirement]));
 for (const requirement of after.requirements) {
  const old = was.get(requirement.id);
  if (old === undefined) out.push("Added requirement " + requirement.id + ": " + shorter(requirement.title));
  else if (old.title.trim() !== requirement.title.trim()) out.push("Reworded requirement " + requirement.id + ": now \"" + shorter(requirement.title) + "\"");
  else {
   const oldIds = new Set(old.criteria.map(criterion => criterion.id));
   const added = requirement.criteria.filter(criterion => !oldIds.has(criterion.id)).length;
   if (added > 0) out.push("Requirement " + requirement.id + " has " + String(added) + (added === 1 ? " new criterion" : " new criteria"));
  }
 }
 for (const requirement of before.requirements) if (!now.has(requirement.id)) out.push("Dropped requirement " + requirement.id + ": " + shorter(requirement.title));
 const oldChecks = new Set((before.checkPlan ?? []).map(check => check.label)), newChecks = new Set((after.checkPlan ?? []).map(check => check.label));
 for (const label of newChecks) if (!oldChecks.has(label)) out.push("New check: " + shorter(label));
 for (const label of oldChecks) if (!newChecks.has(label)) out.push("Dropped check: " + shorter(label));
 const oldFiles = new Set(before.files ?? []), newFiles = new Set(after.files ?? []);
 for (const file of newFiles) if (!oldFiles.has(file)) out.push("Now also changes " + file);
 for (const file of oldFiles) if (!newFiles.has(file)) out.push("No longer changes " + file);
 return out;
}
