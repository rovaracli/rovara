// The stage an older `?view=details#…` link meant (the task page opens with that stage).

export type StageId = "requirements" | "design" | "plan" | "changes" | "checks" | "pull-request";
/** The stage a `?view=details#…` link meant: the old page's tab names, with or without a step prefix (`#step-2-plan`). */
const DETAILS_TABS: Readonly<Record<string, StageId>> = { plan: "plan", design: "design", requirements: "requirements", tests: "checks", evidence: "checks", checks: "checks", proof: "checks", changes: "changes", "pull-request": "pull-request" };
export function stageOfDetailsHash(hash: string): StageId | undefined {
 const name = hash.replace(/^#/u, "").replace(/^step-\d+-/u, "");
 return Object.hasOwn(DETAILS_TABS, name) ? DETAILS_TABS[name] : undefined;
}
