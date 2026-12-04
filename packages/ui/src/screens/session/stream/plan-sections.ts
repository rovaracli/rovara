import type { ReadPlan } from "../../../api/work.js";

/**
 * A design or a plan as readable sections: what it is called, the claims it makes (each with how it works), the files it changes, what it leaves alone, what could go wrong, the code it points at and the checks planned.
 * It is built from the saved document (`sectionsOfPlan`) or, before anything is saved, from the agent's own draft (`sectionsOfDraft`); the card, the details view and the Plan panel draw the same shape.
 */
export interface PlanSectionsData {
 title: string | undefined;
 claims: Array<{ id: string; text: string; how: string[] }>;
 files: string[];
 notChanging: string[];
 risks: string[];
 cited: string[];
 checks: string[];
}

const clean = (value: unknown): string | undefined => { if (typeof value !== "string") return undefined; const one = value.replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/gu, " ").trim(); return one === "" ? undefined : one; };
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const lines = (value: unknown, max: number): string[] => (Array.isArray(value) ? value.slice(0, max).flatMap(item => { const one = clean(item); return one === undefined ? [] : [one]; }) : []);

/** The saved document, as sections. A claim with no sub-claims has no "how" lines (its own words are the claim). */
export function sectionsOfPlan(plan: ReadPlan): PlanSectionsData {
 return {
  title: clean(plan.headline),
  claims: plan.requirements.map(requirement => ({
   id: requirement.id, text: requirement.title,
   how: requirement.criteria.flatMap(criterion => { const line = (criterion.when.trim() === "" ? criterion.then : "When " + criterion.when.trim() + ", " + criterion.then).trim(); return line === requirement.title.trim() ? [] : [line]; }),
  })),
  files: plan.files ?? [], notChanging: plan.notChanging ?? [], risks: plan.risks ?? [], cited: plan.cited ?? [], checks: plan.checks,
 };
}

/** One claim of a draft, with its sub-claims flattened (a sub-claim's own children are listed after it). */
function draftClaim(claim: Record<string, unknown>, index: number): PlanSectionsData["claims"][number] | undefined {
 const text = clean(claim["text"]);
 if (text === undefined) return undefined;
 const how: string[] = [];
 const walk = (children: unknown): void => { if (!Array.isArray(children)) return; for (const child of children.filter(isRecord)) { const line = clean(child["text"]); if (line !== undefined) how.push(line);walk(child["children"]); } };
 walk(claim["children"]);
 return { id: clean(claim["id"]) ?? String(index + 1), text, how };
}
function draftCited(claims: unknown, found: string[] = []): string[] {
 if (!Array.isArray(claims)) return found;
 for (const claim of claims.filter(isRecord)) {
  if (Array.isArray(claim["evidence"])) for (const item of claim["evidence"].filter(isRecord)) {
   const path = item["kind"] === "code" ? clean(item["path"]) : undefined, start = typeof item["startLine"] === "number" ? item["startLine"] : undefined, end = typeof item["endLine"] === "number" ? item["endLine"] : undefined;
   if (path === undefined || start === undefined) continue;
   const place = path + ":" + String(start) + (end !== undefined && end !== start ? "-" + String(end) : "");
   if (!found.includes(place) && found.length < 30) found.push(place);
  }
  draftCited(claim["children"], found);
 }
 return found;
}

/** The agent's draft (its JSON) as sections, or undefined when it is not a plan the page can read (the data view still has it). */
export function sectionsOfDraft(draft: string): PlanSectionsData | undefined {
 let value: unknown;
 try { value = JSON.parse(draft); } catch { return undefined; }
 if (!isRecord(value) || !Array.isArray(value["claims"])) return undefined;
 const claims = value["claims"].filter(isRecord).flatMap((claim, index) => { const one = draftClaim(claim, index); return one === undefined ? [] : [one]; });
 const data: PlanSectionsData = { title: clean(value["title"]), claims, files: lines(value["filesChanged"], 50), notChanging: lines(value["notChanging"], 20), risks: lines(value["risks"], 10), cited: draftCited(value["claims"]), checks: [] };
 return hasSections(data) ? data : undefined;
}

export const hasSections = (data: PlanSectionsData): boolean => data.title !== undefined || data.claims.length > 0 || data.files.length > 0 || data.notChanging.length > 0 || data.risks.length > 0;
