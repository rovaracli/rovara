// The task pipeline of the project's How we work page, as plain data. The page reads three things (the project's process, the model each step uses, the environment each repository saved) and this file
// puts them in the seven steps a task goes through. Nothing here invents a value: a step with no served answer says so, and the page labels what it could not place.
import type { AgentModelsRead } from "../../api/agent-models.js";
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

export type Tag = { text: string; tone: "company" | "project" | "default" };
type Marked = { value: string; source: string; locked: boolean; lockedBy?: string | undefined };
/** Who set a rule, as the tag on its row. A company rule is locked: a project cannot loosen it. A source this page does not know that names a file reads "Project rule"; anything else it does not know says so. */
export function sourceTag(entry: Pick<Marked, "source" | "locked" | "lockedBy">): Tag {
 if (entry.source === "company") return { text: entry.locked ? "Company · locked" : "Company", tone: "company" };
 if (entry.source === "project") return { text: "Project", tone: "project" };
 if (entry.source === "rovara") return { text: "Rovara default", tone: "default" };
 if (/file|playbook/iu.test(entry.source)) return { text: "Project rule", tone: "project" };
 return { text: "Source: can’t tell yet", tone: "default" };
}
const ORDER: Record<string, number> = { company: 0, project: 1, "project rule": 1, rovara: 2 };
const rank = (entry: Marked) => ORDER[entry.source] ?? 3;

export type RuleEntry = { text: string; tag: Tag; source: string };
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
 evidence: string[]; approves: string[]; checked: string[];
 /** The Check step only: whether Rovara can run any test or check for the project (`false`: it cannot; `undefined`: it could not tell), and the CI steps it could not read. Absent when the served process says nothing. */
 coverage?: { runnable: boolean | undefined; unread: string[] };
};

const decided: Record<string, string> = { rovara: "Rovara default", company: "Company default", project: "This project’s rule", person: "A person’s choice" };
/** "claude-opus-5-5" as "Claude Opus 5.5" when the read names no label for the model. */
export function plainModel(modelId: string): string {
 const parts = modelId.split(/[-_.]/).filter(Boolean), numbers = parts.filter(part => /^\d+$/.test(part) && part.length < 3), words = parts.filter(part => !numbers.includes(part) && !/^\d{6,}$/.test(part));
 const name = words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
 return numbers.length === 0 ? name : name + " " + numbers.join(".");
}
const dedupeLines = (lines: readonly string[]) => { const seen = new Set<string>();return lines.filter(line => { const key = line.trim().toLowerCase().replace(/\s+/gu, " ");if (key === "" || seen.has(key)) return false;seen.add(key);return true; }); };

function modelFacts(models: StageModelsResponse | undefined, ids: readonly string[]): ModelFact[] | undefined {
 if (models === undefined) return undefined;
 const facts: ModelFact[] = [];
 for (const id of ids) {
  const row = models.stages.find(one => one.stage === id);
  if (row === undefined) continue;
  const effective = EffectiveStageModelSchema.safeParse((row as { effective?: unknown }).effective);
  if (!effective.success) continue;
  const model = effective.data.model, found = row.candidates.find(candidate => candidate.model.provider === model.provider && candidate.model.modelId === model.modelId);
  facts.push({ stage: id, label: found?.label ?? plainModel(model.modelId), thinking: effective.data.thinkingLevel, by: effective.data.locked && effective.data.decidedBy === "company" ? "Company · locked" : decided[effective.data.decidedBy] ?? "Can’t tell yet", locked: effective.data.locked });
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
  facts.push({ stage: id, label: model.startsWith("claude-") ? plainModel(model) : model, thinking: null, by: step.setting === null ? "Rovara default" : "Company", locked: false });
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
   rules: [...(stage?.knows.instructions ?? [])].sort((a, b) => rank(a) - rank(b)).map(entry => ({ text: entry.value, tag: sourceTag(entry), source: entry.source })),
   models: meta.modelStages.length === 0 ? undefined : facts, noModel: meta.modelStages.length === 0,
   reachNote: stage?.knows.note !== undefined,
   evidence: dedupeLines(stage?.evidence.items.map(item => item.value) ?? []), approves: dedupeLines(stage?.approves.items.map(item => item.value) ?? []), checked: dedupeLines(stage?.checked.items.map(item => item.value) ?? []),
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
