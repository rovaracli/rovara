// The task pipeline of the project's How we work page, as plain data. The page reads three things (the project's process, the model each step uses, the environment each repository saved) and this file
// puts them in the seven steps a task goes through. Nothing here invents a value: a step with no served answer says so, and the page labels what it could not place.
import type { AgentModelsRead } from "../../api/agent-models.js";
import { friendlyModelName } from "../../api/model-names.js";
import { EffectiveStageModelSchema, type EnvironmentView, type HowWeWorkViewRead, type StageModelsResponseReaderSchema } from "@agentx/contracts/web";
import type { z } from "zod";

type StageModelsResponse = z.output<typeof StageModelsResponseReaderSchema>;

export const STEP_IDS = ["understand", "plan", "plan_check", "build", "check", "review", "pull_request"] as const;
export type StepId = (typeof STEP_IDS)[number];
export const isStepId = (value: unknown): value is StepId => typeof value === "string" && (STEP_IDS as readonly string[]).includes(value);
/** The step a page opens on when its address names none. */
export const DEFAULT_STEP: StepId = "plan";

type Described = { name: string; line: string; viewIds: readonly string[]; modelStages: readonly string[] };
/** Fixed words of each step. `viewIds`: the ids the project's process uses for it; `modelStages`: the ids the model read uses (Check runs no model). */
export const STEPS: Readonly<Record<StepId, Described>> = {
 understand: { name: "Understand", line: "Rovara reads the request and the code it touches, and asks what it cannot work out.", viewIds: ["understand"], modelStages: ["understand"] },
 plan: { name: "Plan", line: "Rovara writes what it will change, the tests and the checks, before touching code.", viewIds: ["plan"], modelStages: ["plan"] },
 plan_check: { name: "Plan check", line: "A second AI reads the plan and sends it back when it is not ready.", viewIds: ["plan_critic", "plan_check"], modelStages: ["plan_check"] },
 build: { name: "Build", line: "Rovara writes the code and tests in a private workspace, one repo branch each.", viewIds: ["build"], modelStages: ["build"] },
 check: { name: "Check", line: "Rovara runs each repo's own commands. A task only moves on when every required check of every repo it changed passes.", viewIds: ["check", "checks"], modelStages: [] },
 review: { name: "Review", line: "Other AIs read the change for mistakes and for security problems.", viewIds: ["review"], modelStages: ["code_review", "security_review"] },
 pull_request: { name: "Pull request", line: "Rovara opens the pull request and keeps the evidence with it.", viewIds: ["pull_request"], modelStages: ["pull_request"] },
};
export const stepName = (id: StepId) => STEPS[id].name;

export type Tag = { text: string; tone: "company" | "project" | "default" | "file"; title?: string };
type Marked = { value: string; source: string; locked: boolean; lockedBy?: string | undefined; repo?: string | undefined; id?: string | undefined; from?: string | undefined };
/** The words of a project rule's two homes: the repository's own file, and the rules kept in Rovara (never written to the repository). */
export const FROM_REPO_FILE = "Repo file", REPO_FILE_PATH = "From the repo file (.rovara/playbook.yaml)", KEPT_IN_ROVARA = "Kept in Rovara";
/** Who set a rule, as the tag on its row. A company rule is locked: a project cannot loosen it. A project rule on a hosted project says where it is from: the repository's file or Rovara. A source this page does not know that names a file reads "Project rule"; anything else it does not know says so. */
export function sourceTag(entry: Pick<Marked, "source" | "locked" | "lockedBy"> & { from?: string | undefined }): Tag {
 if (entry.source === "project" || /file|playbook/iu.test(entry.source)) {
  if (entry.from === "repo") return { text: FROM_REPO_FILE, tone: "file", title: REPO_FILE_PATH };
  if (entry.from === "app") return { text: KEPT_IN_ROVARA, tone: "project" };
 }
 if (entry.source === "company") return { text: entry.locked ? "Company · locked" : "Company", tone: "company" };
 if (entry.source === "project") return { text: "Project", tone: "project" };
 if (entry.source === "rovara") return { text: "Rovara default", tone: "default" };
 if (/file|playbook/iu.test(entry.source)) return { text: "Project rule", tone: "project" };
 return { text: "Source: can’t tell yet", tone: "default" };
}
const ORDER: Record<string, number> = { company: 0, project: 1, "project rule": 1, rovara: 2 };
const rank = (entry: Marked) => ORDER[entry.source] ?? 3;

/** `key`: the rule's own place on the page (its row's address). `overlap`: this rule shares its place with a rule from the other home; `to` is that rule's key. */
export type RuleEntry = { text: string; tag: Tag; source: string; key: string; from?: "repo" | "app" | undefined; repo?: string | undefined; id?: string | undefined; overlap?: { text: string; to: string; link: string } | undefined };
export type CheckedLine = { text: string; repo?: string | undefined };
export type ModelFact = { label: string; thinking: string | null; by: string; locked: boolean; stage: string };
export type CheckGroup = { repo: string; state: "checks" | "none" | "not_set_up"; checks: { label: string; file: string | undefined }[]; words: string | undefined };
export type Step = {
 id: StepId; number: number; name: string; line: string;
 /** Rules in force, company first, then project, then Rovara's own. */
 rules: RuleEntry[];
 /** The model(s) this step runs, or none (Check runs commands, and a read this install does not serve says nothing). `undefined`: the model read has no answer for it. */
 models: ModelFact[] | undefined; noModel: boolean;
 /** The served note about what the project's rules do not reach. */
 reachNote: boolean;
  evidence: string[]; approves: string[]; checked: CheckedLine[];
 coverage?: { runnable: boolean | undefined; unread: string[] };
 /** The served note for a place where the repository's file and Rovara both give instructions (Code's own words), when this step is one. */
 overlapNote?: string | undefined;
};

const decided: Record<string, string> = { rovara: "Rovara default", company: "Company default", project: "This project’s rule", person: "A person’s choice" };
/** "claude-opus-5-5" as "Claude Opus 5.5" when the read names no label for the model. */
export function plainModel(modelId: string): string {
 const parts = modelId.split(/[-_.]/).filter(Boolean), numbers = parts.filter(part => /^\d+$/.test(part) && part.length < 3), words = parts.filter(part => !numbers.includes(part) && !/^\d{6,}$/.test(part));
 const name = words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
 return numbers.length === 0 ? name : name + " " + numbers.join(".");
}
const knownFrom = (value: string | undefined): "repo" | "app" | undefined => (value === "repo" || value === "app" ? value : undefined);
/** One rule as a row. `key` places it on the page; `from`, `repo` and `id` are the served ones (absent: the rule is not a hosted project rule). */
export function ruleEntry(entry: Marked, key: string): RuleEntry {
 const from = knownFrom(entry.from);
 return { text: entry.value, tag: sourceTag(entry), source: entry.source, key, ...(from === undefined ? {} : { from }), ...(entry.repo === undefined ? {} : { repo: entry.repo }), ...(entry.id === undefined ? {} : { id: entry.id }) };
}
export const SEE_REPO_RULE = "See the repo-file rule", SEE_ROVARA_RULE = "See the Rovara rule";
const OVERLAP_WITH_REPO = "Overlaps with a rule from the repo file", OVERLAP_WITH_APP = "Overlaps with a rule kept in Rovara";
/** Where the repository's file and Rovara both give instructions (the view's `overlaps` names the place), each rule of one home points at the first rule of the other. Nothing is dropped. */
export function withOverlaps(rules: readonly RuleEntry[], overlapped: boolean): RuleEntry[] {
 if (!overlapped) return [...rules];
 const repo = rules.find(rule => rule.from === "repo"), app = rules.find(rule => rule.from === "app");
 if (repo === undefined || app === undefined) return [...rules];
 return rules.map(rule => rule.from === "app" ? { ...rule, overlap: { text: OVERLAP_WITH_REPO, to: repo.key, link: SEE_REPO_RULE } } : rule.from === "repo" ? { ...rule, overlap: { text: OVERLAP_WITH_APP, to: app.key, link: SEE_ROVARA_RULE } } : rule);
}
/** The overlap the view served for one place ("project" for the whole project, else a stage id), or undefined. */
export const overlapAt = (how: Pick<HowWeWorkViewRead, "overlaps">, scope: string | readonly string[]) => (how.overlaps ?? []).find(one => typeof scope === "string" ? one.scope === scope : scope.includes(one.scope));
const dedupeLines = (lines: readonly string[]) => { const seen = new Set<string>();return lines.filter(line => { const key = line.trim().toLowerCase().replace(/\s+/gu, " ");if (key === "" || seen.has(key)) return false;seen.add(key);return true; }); };
/** A check named once for each repository it is for (the same words for two repositories are two lines). */
const dedupeChecked = (items: readonly CheckedLine[]) => { const seen = new Set<string>();return items.filter(item => { const key = (item.repo ?? "") + "\u0000" + item.text.trim().toLowerCase().replace(/\s+/gu, " ");if (item.text.trim() === "" || seen.has(key)) return false;seen.add(key);return true; }); };

function modelFacts(models: StageModelsResponse | undefined, ids: readonly string[]): ModelFact[] | undefined {
 if (models === undefined) return undefined;
 const facts: ModelFact[] = [];
 for (const id of ids) {
  const row = models.stages.find(one => one.stage === id);
  if (row === undefined) continue;
  const effective = EffectiveStageModelSchema.safeParse((row as { effective?: unknown }).effective);
  if (!effective.success) continue;
  const model = effective.data.model, found = row.candidates.find(candidate => candidate.model.provider === model.provider && candidate.model.modelId === model.modelId);
  facts.push({ stage: id, label: found?.label ?? friendlyModelName(model.modelId) ?? plainModel(model.modelId), thinking: effective.data.thinkingLevel, by: effective.data.locked && effective.data.decidedBy === "company" ? "Company · locked" : decided[effective.data.decidedBy] ?? "Can’t tell yet", locked: effective.data.locked });
 }
 return facts;
}
/**
 * The company's own step models (Cloud's `GET /org/agent-models`, which Code answers with the model each step runs on NOW, with or without a company choice):
 * the project page's source when Code serves no per-project model read. A step the company set shows "Company"; every other step runs Rovara's default for the company's AI source.
 */
function companyFacts(company: AgentModelsRead | undefined, ids: readonly string[]): ModelFact[] {
 const facts: ModelFact[] = [];
 for (const id of ids) {
  // The pull request step runs no model of the five this page names (its model answers pull request feedback); its card stays quiet, as in the approved mock.
  const step = id === "pull_request" ? undefined : company?.steps.find(one => one.stage === id);
  if (step?.effective === undefined || step.effective === null) continue;
  const model = step.effective.model;
  facts.push({ stage: id, label: step.effective.displayName ?? friendlyModelName(model) ?? (model.startsWith("claude-") ? plainModel(model) : model), thinking: null, by: step.setting === null ? "Rovara default" : "Company", locked: false });
 }
 return facts;
}
/** The seven steps of a task, from the served process, project model and company model reads. Any read may be missing (`undefined`). */
export function buildSteps(how: HowWeWorkViewRead, models: StageModelsResponse | undefined, company?: AgentModelsRead): Step[] {
 return STEP_IDS.map((id, index) => {
  const meta = STEPS[id], stage = how.stages.find(one => meta.viewIds.includes(one.id)), served = modelFacts(models, meta.modelStages);
  const fromProcess = stage?.who.model.value ?? null;
  const own = fromProcess !== null && meta.modelStages.length > 0 ? [{ stage: id, label: plainModel(fromProcess.slice(fromProcess.lastIndexOf("/") + 1)), thinking: stage?.who.thinking.value ?? null, by: sourceTag(stage!.who.model).text, locked: stage!.who.model.locked }] : undefined;
  const fromCompany = companyFacts(company, meta.modelStages);
  const facts = served !== undefined && served.length > 0 ? served : own ?? (fromCompany.length > 0 ? fromCompany : served);
  return {
   id, number: index + 1, name: meta.name, line: meta.line,
   rules: (() => {
    const entries = (stage?.knows.instructions ?? []).map((entry, at) => ({ entry, at })), overlap = stage === undefined ? undefined : overlapAt(how, stage.id);
    return withOverlaps(entries.sort((a, b) => rank(a.entry) - rank(b.entry)).map(({ entry, at }) => ruleEntry(entry, id + "-" + String(at))), overlap !== undefined);
   })(),
   ...(stage === undefined || overlapAt(how, stage.id) === undefined ? {} : { overlapNote: overlapAt(how, stage.id)!.note }),
   models: meta.modelStages.length === 0 ? undefined : facts, noModel: meta.modelStages.length === 0,
   reachNote: stage?.knows.note !== undefined,
   evidence: dedupeLines(stage?.evidence.items.map(item => item.value) ?? []), approves: dedupeLines(stage?.approves.items.map(item => item.value) ?? []), checked: dedupeChecked(stage?.checked.items.map(item => ({ text: item.value, repo: item.repo })) ?? []),
   ...(id === "check" && stage?.checkCoverage !== undefined ? { coverage: { runnable: stage.checkCoverage.runnable, unread: dedupeLines(stage.checkCoverage.unread) } } : {}),
  };
 });
}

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
   checks.push({ label, file: typeof file === "string" && file !== "" ? file : undefined });
  }
  return { repo: repo.repo, state: repo.current === undefined ? "not_set_up" : checks.length === 0 ? "none" : "checks", checks, words: repo.words };
 });
}
export const checkTotal = (groups: readonly CheckGroup[]) => groups.reduce((sum, group) => sum + group.checks.length, 0);
