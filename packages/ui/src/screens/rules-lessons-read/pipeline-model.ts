// The checks of the project's How we work page, as plain data: each repository's saved checks, one row per repo. The page reads the environment each repository saved;
// nothing here invents a value, and a repository with nothing saved says so.
import type { EnvironmentView } from "@agentx/contracts/web";
import { checkWhen } from "./how-we-work-v2.js";

/** `command`: what runs, when it is not the label itself; `when`: when it runs, only when Code says (`when` on the saved check). */
export type CheckGroup = { repo: string; state: "checks" | "none" | "not_set_up"; checks: { label: string; file: string | undefined; command: string | undefined; when: string | undefined }[]; words: string | undefined };

/** Each repository's saved checks, one row per repo, a check named once however many times it was saved. A repository with nothing saved says so. */
export function checkGroups(environment: EnvironmentView | undefined): CheckGroup[] | undefined {
 if (environment === undefined) return undefined;
 return environment.repos.map(repo => {
  const seen = new Set<string>(), checks: CheckGroup["checks"] = [];
  for (const check of repo.current?.checks ?? []) {
   const label = check.label.trim() === "" ? check.text : check.label, key = label.trim().toLowerCase();
   if (key === "" || seen.has(key)) continue;
   seen.add(key);
   const file = (check.source as { file?: unknown } | undefined)?.file;
   checks.push({ label, file: typeof file === "string" && file !== "" ? file : undefined, command: check.label.trim() !== "" && check.text.trim() !== "" && check.text !== check.label ? check.text : undefined, when: checkWhen(check) });
  }
  return { repo: repo.repo, state: repo.current === undefined ? "not_set_up" : checks.length === 0 ? "none" : "checks", checks, words: repo.words };
 });
}
export const checkTotal = (groups: readonly CheckGroup[]) => groups.reduce((sum, group) => sum + group.checks.length, 0);
