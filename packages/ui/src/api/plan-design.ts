// The design member of a design document (Code API 1.26, `content.design`): how the change works as a whole, what changes where and why, the interfaces that change, the options not chosen, the risks with what limits
// them, and the requirements it covers. Every part is optional on the wire and read leniently: a row without its main words is dropped, a missing second part is left out, never an error, and a design with neither an
// approach nor any change is read as no design at all (a design written before this member renders as it always did).
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const words = (value: unknown): string | undefined => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined);
const rows = (value: unknown): Array<Record<string, unknown>> => (Array.isArray(value) ? value.filter(isRecord) : []);
const some = <T,>(items: T[]): T[] | undefined => (items.length === 0 ? undefined : items);

export interface ReadDesign {
  approach: string | undefined;
  changes: Array<{ area: string; change: string; why: string | undefined }>;
  interfaces?: Array<{ what: string; change: string | undefined }> | undefined;
  alternatives?: Array<{ option: string; whyNot: string | undefined }> | undefined;
  risks?: Array<{ risk: string; mitigation: string | undefined }> | undefined;
  covers: Array<{ requirementId: string; how: string | undefined }>;
}

const WORKSPACE_ROOT = "/mnt/workspace/";
/** A path as a person says it: relative to the repository. The agent's workspace keeps each checkout under `repo/<name>/`, so `repo/shop/src/a.ts` is `src/a.ts` (and `repo/shop/src/a.ts:10-24` is `src/a.ts:10-24`); any other text (an area's name, a path with no such prefix) is kept as written. */
export function repositoryRelative(value: string): string {
  const inside = value.startsWith(WORKSPACE_ROOT) ? value.slice(WORKSPACE_ROOT.length) : value;
  const match = /^repo\/[^/\s]+\/(.+)$/u.exec(inside);
  return match === null ? inside : match[1]!;
}

export function readDesign(value: unknown): ReadDesign | undefined {
  if (!isRecord(value)) return undefined;
  const changes = rows(value["changes"]).flatMap((row) => { const area = words(row["area"]), change = words(row["change"]); return area === undefined || change === undefined ? [] : [{ area, change, why: words(row["why"]) }]; });
  const approach = words(value["approach"]);
  if (approach === undefined && changes.length === 0) return undefined;
  const covers = Array.isArray(value["covers"]) ? value["covers"].flatMap((entry): ReadDesign["covers"] => {
    const id = typeof entry === "string" ? words(entry) : isRecord(entry) ? words(entry["requirementId"]) : undefined;
    return id === undefined ? [] : [{ requirementId: id, how: isRecord(entry) ? words(entry["how"]) : undefined }];
  }) : [];
  return {
    approach, changes, covers,
    interfaces: some(rows(value["interfaces"]).flatMap((row) => { const what = words(row["what"]); return what === undefined ? [] : [{ what, change: words(row["change"]) }]; })),
    alternatives: some(rows(value["alternatives"]).flatMap((row) => { const option = words(row["option"]); return option === undefined ? [] : [{ option, whyNot: words(row["whyNot"]) }]; })),
    risks: some(rows(value["risks"]).flatMap((row) => { const risk = words(row["risk"]); return risk === undefined ? [] : [{ risk, mitigation: words(row["mitigation"]) }]; })),
  };
}
