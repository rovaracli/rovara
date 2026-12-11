// How we work, one connected page (mocks 12-11 frame 06): the four parts (Rules, Checks, Lessons, Skills) as plain data, from what the page already reads.
// Nothing here invents a value. Fields Rovara Code has not shipped yet (the languages it found, the file or playbook repo a rule is from, a rule made from a lesson, when a check runs,
// which rule or check uses a skill) are read through the ONE adapter below, from keys the server may add to the loose views; a part with no field simply is not drawn.
import type { HowWeWorkViewRead } from "@agentx/contracts/web";
import { ruleLines } from "./RuleText.js";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown): string | undefined => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined);
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.flatMap(one => { const line = text(one);return line === undefined ? [] : [line]; }) : []);
const count = (value: unknown): number | undefined => (typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : undefined);

/** The provisional names of the new fields (Code lane M), all in one place. */
export const CODE_FIELDS = Object.freeze({
 /** On the how-we-work view: what Rovara found in the repos ("Python 3.12", "pytest", "ruff"). */
 languages: "languagesFound",
 /** On the view: the languages whose Rovara defaults are not used here, because none was found. */
 defaultsUnused: "defaultsNotUsed",
 /** On the view: the name of the company's playbook repo. */
 playbookRepo: "playbookRepo",
 /** On a rule: the repo file it was read from, and the lesson it was made from (an object with a title and a time). */
 ruleFile: "file",
 ruleLesson: "fromLesson",
 /** On a saved check: when it runs ("every task", "when db/ changes"). */
 checkWhen: "when",
 /** On a skill: how many rules, checks and tasks use it. */
 skillUsedBy: "usedBy",
});

type Extras = Readonly<Record<string, unknown>>;
const extras = (value: unknown): Extras => (isRecord(value) ? value : {});

export const languagesFound = (how: unknown): string[] => strings(extras(how)[CODE_FIELDS.languages]);
export const defaultsNotUsed = (how: unknown): string[] => strings(extras(how)[CODE_FIELDS.defaultsUnused]);
export const playbookRepo = (how: unknown): string | undefined => text(extras(how)[CODE_FIELDS.playbookRepo]);
export const checkWhen = (check: unknown): string | undefined => text(extras(check)[CODE_FIELDS.checkWhen]);
export type SkillUse = { rules: number; checks: number; tasks: number };
/** How a skill is used, when the server says: "used by 1 rule · 6 tasks". */
export function skillUse(skill: unknown): SkillUse | undefined {
 const used = extras(skill)[CODE_FIELDS.skillUsedBy];
 if (!isRecord(used)) return undefined;
 const rules = count(used["rules"]), checks = count(used["checks"]), tasks = count(used["tasks"]);
 return rules === undefined && checks === undefined && tasks === undefined ? undefined : { rules: rules ?? 0, checks: checks ?? 0, tasks: tasks ?? 0 };
}
const plural = (n: number, one: string, many = one + "s") => `${String(n)} ${n === 1 ? one : many}`;
export function skillUseWords(use: SkillUse | undefined): string | undefined {
 if (use === undefined) return undefined;
 const by = use.rules > 0 ? `used by ${plural(use.rules, "rule")}` : use.checks > 0 ? `used by ${plural(use.checks, "check")}` : undefined;
 const tasks = use.tasks > 0 ? plural(use.tasks, "task") : undefined;
 return by === undefined && tasks === undefined ? "not used yet" : [by, tasks].filter(part => part !== undefined).join(" · ");
}

export type RuleOrigin = "repo" | "company" | "defaults" | "app" | "lesson";
/** Where each group of rules comes from, in the order the page lists them. */
export const ORIGINS: readonly RuleOrigin[] = ["repo", "company", "defaults", "app", "lesson"];
export type RuleLine = { text: string; id?: string | undefined };
export type RuleGroup = { origin: RuleOrigin; title: string; where: string | undefined; hint: string | undefined; who: string; rules: RuleLine[]; /** The lesson's title and day, for a rule made from a lesson. */ madeFrom?: string | undefined };

const WHO: Readonly<Record<RuleOrigin, string>> = { repo: "Anyone, in the repo", company: "Company admins", defaults: "Maintainers, here", app: "Maintainers, here", lesson: "Maintainers, here" };

function originOf(entry: { source: string; from?: string | undefined } & Extras): RuleOrigin {
 if (isRecord(entry[CODE_FIELDS.ruleLesson])) return "lesson";
 if (entry.source === "company") return "company";
 if (entry.source === "rovara") return "defaults";
 return entry.from === "app" ? "app" : "repo";
}
/** The rule's first sentence, for the one line a group shows; the whole rule is under "See all". */
export function firstLine(rule: string, max = 96): string {
 const first = ruleLines(rule)[0]?.text ?? rule, sentence = first.split(/(?<=[.!?])\s/u)[0] ?? first;
 return sentence.length <= max ? sentence : sentence.slice(0, max - 1).trimEnd() + "…";
}
type Marked = { value: string; source: string; locked: boolean; from?: string | undefined; repo?: string | undefined; id?: string | undefined };
/** Every rule the project follows, once, in groups by where it comes from: the whole-project rules and the rules of each step. A rule is the same rule however many steps carry it. */
export function ruleGroups(how: HowWeWorkViewRead): RuleGroup[] {
 const seen = new Set<string>(), entries: Marked[] = [];
 for (const entry of [...how.rules, ...how.stages.flatMap(stage => stage.knows.instructions)] as Marked[]) {
  const key = entry.source + "\u0000" + (entry.repo ?? "") + "\u0000" + entry.value.trim().replace(/\s+/gu, " ").toLowerCase();
  if (entry.value.trim() === "" || seen.has(key)) continue;
  seen.add(key);entries.push(entry);
 }
 const groups = new Map<RuleOrigin, Marked[]>();
 for (const entry of entries) { const origin = originOf(entry);groups.set(origin, [...(groups.get(origin) ?? []), entry]); }
 const languages = languagesFound(how);
 return ORIGINS.flatMap((origin): RuleGroup[] => {
  const rules = groups.get(origin);
  if (rules === undefined) return [];
  const files = [...new Set(rules.flatMap(rule => text((rule as Extras)[CODE_FIELDS.ruleFile]) ?? []))], repos = [...new Set(rules.flatMap(rule => rule.repo ?? []))];
  const lesson = origin === "lesson" ? extras((rules[0] as Extras)[CODE_FIELDS.ruleLesson]) : {};
  const lessonDay = text(lesson["day"]);
  const base = { origin, who: WHO[origin], rules: rules.map(rule => ({ text: rule.value, id: rule.id })) };
  switch (origin) {
   case "repo": return [{ ...base, title: "Your repo", where: files.length > 0 ? `${repos.length === 1 ? repos[0] + ": " : ""}${files.join(", ")}` : repos.length > 0 ? repos.join(", ") : undefined, hint: undefined }];
   case "company": { const repo = playbookRepo(how);return [{ ...base, title: "Your company", where: repo === undefined ? undefined : `Playbook repo: ${repo}`, hint: repo === undefined ? "Set for the whole company" : undefined }]; }
   case "defaults": return [{ ...base, title: languages.length > 0 ? `Rovara defaults for ${languages[0]!.split(/\s+/u)[0]!}` : "Rovara defaults", where: undefined, hint: "Used only where your repo and company say nothing" }];
   case "app": return [{ ...base, title: "Kept in Rovara", where: undefined, hint: "Added here by a maintainer" }];
   case "lesson": return [{ ...base, title: "Made from a lesson", where: undefined, hint: "Approved here by a maintainer", madeFrom: [text(lesson["title"]), lessonDay].filter(part => part !== undefined).join(", ") || undefined }];
  }
 });
}
export const ruleTotal = (groups: readonly RuleGroup[]) => groups.reduce((sum, group) => sum + group.rules.length, 0);
