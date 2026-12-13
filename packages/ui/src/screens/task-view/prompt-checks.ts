// PROMPT-CHECKS-CLOUD 1213 (PROMPT-CHECKS-DESIGN-1213 section 4.2; Code's PROMPT-CHECKS-VIEW-CONTRACT-1213): the ONE place the page reads Code's AI behaviour checks for the Proof tab (old and new answers side by side, after the run).
// CLOUD NEVER JUDGES: each input's result words, its pass counts, the judge's reasons, the judge line (with the same-vendor note) and the "Couldn't check" sentence are Code's and are printed as sent; this file reads them tolerantly (an older Code sends
// none and the page shows none: nothing is guessed) and only chooses a colour from Code's outcome code. The plan card's inputs are NOT read here: they are the card's "Also approving" group of kind `prompt_checks`, and their edit, delete and add
// are Code's `prompt_check.*` actions drawn by the page's generic form (`FormFields.tsx`). Answers and reasons are private (`withAnswers`): drawn only in the signed-in Proof tab, as plain escaped text.
import type { TaskViewAction } from "@agentx/contracts/web";

export type CheckRole = "proves" | "guards";
export type OutcomeTone = "ok" | "bad" | "attention" | "idle";

/** The most inputs, runs and characters the page draws, as Code's limits hold them (8 inputs, 5 rules, 3 runs a side). More is cut, never drawn past the layout. */
export const PROMPT_CHECK_SHOWN = { cases: 8, rules: 5, runs: 3, text: 2_000, answer: 8_000, reason: 400, line: 600 } as const;

/** A colour for Code's outcome code (the words are Code's `result`). A code this page does not know is quiet, never green or red. */
const TONE_OF: Readonly<Record<string, OutcomeTone>> = Object.freeze({ changed: "ok", held: "ok", fixed: "ok", already_true: "idle", unsteady_before: "attention", unsteady_after: "attention", failed: "bad", broke: "bad", already_failing: "bad" });
export interface AnswerRun { text: string; printed?: string | undefined; passed: boolean; /** The judge's reason for this answer, as sent. */ reasons: string[] }
export interface SideResult { passes: number; runs: number; /** Only for a reader who may see answers. */ answers: AnswerRun[] }
export interface ProofCheckCase {
 id: string; number: number; role: CheckRole; requirementIds: string[]; /** Code's finished words for the result ("Changed as required", "Broke", "Not compared: ..."). */ result: string; tone: OutcomeTone; compared: boolean;
 /** Private: only when Code sent them (`withAnswers`). */ input?: string | undefined; rules: string[]; old?: SideResult | undefined; new?: SideResult | undefined;
}
export interface ProofChecks {
 state: "done" | "not_run" | "unplanned"; /** Code's sentence for a check that could not run, or the unplanned line. */ why?: string | undefined; actionIds: string[];
 judgeLine?: string | undefined; sameFamily: boolean; runsOn?: string | undefined; cases: ProofCheckCase[]; changed: string[]; sample?: string | undefined; withAnswers: boolean; goldenFile?: string | undefined;
}
/** The fixed sentences the page says itself. */
export const CHECKS_WORDS = {
 heading: "AI behaviour checks", passesWhen: "Passes when", exactRule: "exact rule, no judge", old: "Old", new: "New", changed: "What changed in the model call",
 sample: (count: number) => `These ${String(count)} ${count === 1 ? "input is a sample" : "inputs are a sample"}. They do not measure every case.`,
 privateNote: "Inputs and answers are shown only to people who can read this task's source.",
 goldenFile: { missing: "The golden file the plan asked for is not in the change.", different: "The golden file in the change is not the one the plan asked for." },
} as const;

const words = (value: unknown, max: number): string | undefined => (typeof value === "string" && value.trim() !== "" ? value.trim().slice(0, max) : undefined);
const count = (value: unknown, max: number): number | undefined => (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= max ? value : undefined);
const record = (value: unknown): Record<string, unknown> | undefined => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const strings = (value: unknown, max: number, each: number): string[] => list(value).flatMap(item => { const one = words(item, each); return one === undefined ? [] : [one]; }).slice(0, max);

/** Code's rule words ("contains \"x\"", "does not contain \"x\"", "matches \"x\"", "valid JSON", "at most N characters") are exact rules; every other sentence is a rubric the judge reads. */
export const isExactRule = (rule: string): boolean => /^(?:contains|does not contain|matches) "|^valid JSON$|^at most \d+ characters$/u.test(rule);

function sideOf(value: unknown): SideResult | undefined {
 const raw = record(value);
 if (raw === undefined) return undefined;
 const runs = count(raw["runs"], PROMPT_CHECK_SHOWN.runs), passes = count(raw["passes"], PROMPT_CHECK_SHOWN.runs);
 if (runs === undefined || passes === undefined || passes > runs) return undefined;
 const answers = list(raw["answers"]).flatMap((entry): AnswerRun[] => {
  const one = record(entry);
  if (one === undefined || typeof one["text"] !== "string" || typeof one["passed"] !== "boolean") return [];
  const printed = words(one["printed"], 300);
  return [{ text: one["text"].slice(0, PROMPT_CHECK_SHOWN.answer), ...(printed === undefined ? {} : { printed }), passed: one["passed"], reasons: strings(one["reasons"], 5, PROMPT_CHECK_SHOWN.reason) }];
 }).slice(0, PROMPT_CHECK_SHOWN.runs);
 return { passes, runs, answers };
}

/**
 * The Proof tab's AI behaviour checks, from Code's `proof.promptChecks` (`PromptChecksView`): one row per input with the result words Code gave it, old and new side by side with the answers (only when Code sent them), and, when the whole check could
 * not happen, Code's `why` with the ids of its moves. Nothing when Code sent none, or a state this page does not know.
 */
export function proofChecksOf(proof: object): ProofChecks | undefined {
 const raw = record((proof as { promptChecks?: unknown }).promptChecks), state = raw?.["state"];
 if (raw === undefined || (state !== "done" && state !== "not_run" && state !== "unplanned")) return undefined;
 const cases = list(raw["cases"]).flatMap((entry): ProofCheckCase[] => {
  const one = record(entry), id = words(one?.["id"], 40), role = one?.["role"], result = words(one?.["result"], 160);
  if (one === undefined || id === undefined || (role !== "proves" && role !== "guards") || result === undefined) return [];
  const outcome = words(one["outcome"], 40), input = words(one["input"], PROMPT_CHECK_SHOWN.text), compared = outcome !== undefined && one["notCompared"] === undefined;
  return [{ id, number: 0, role, requirementIds: strings(one["proves"], 10, 60), result, tone: outcome === undefined ? "idle" : TONE_OF[outcome] ?? "idle", compared, ...(input === undefined ? {} : { input }), rules: strings(one["rules"], PROMPT_CHECK_SHOWN.rules, 300), old: sideOf(one["old"]), new: sideOf(one["new"]) }];
 }).slice(0, PROMPT_CHECK_SHOWN.cases).map((one, index) => ({ ...one, number: index + 1 }));
 const why = words(raw["why"], 300), judgeLine = words(raw["judgeLine"], 200), runsOn = words(raw["runsOn"], 160), sample = words(raw["sample"], 160), golden = words(raw["goldenFile"], 20);
 return {
  state, ...(why === undefined ? {} : { why }), actionIds: strings(raw["actionIds"], 3, 64), ...(judgeLine === undefined ? {} : { judgeLine }), sameFamily: raw["sameFamily"] === true, ...(runsOn === undefined ? {} : { runsOn }),
  cases, changed: strings(raw["changed"], 11, 60), ...(sample === undefined ? {} : { sample }), withAnswers: raw["withAnswers"] === true, ...(golden === undefined ? {} : { goldenFile: golden }),
 };
}

/** The words and the address of the one move that is Cloud's own: with no key connected, "Add a key" opens the project's Project AI screen (owner decision 12-13). */
export const ADD_AI_KEY_LABEL = "Add a key";
export const projectAiPath = (project: string): string => `/app/admin/product-ai?project=${encodeURIComponent(project)}&manage=1`;

/**
 * The moves Code named for the block (`actionIds`: "retry", "add_ai_key", "add_prompt_checks"), as buttons. A move the view carries (an action whose id is that word or ends with it after a dot or colon) is drawn as Code sent it, but "add_ai_key" is
 * always the link to the project's AI screen (Code has no address for it). Cloud supplies two itself when the view carries none: "Add a key" (that link) and "Retry" (a press of the registry's `step.retry`; Code's door judges it again and says
 * why not). "add_prompt_checks" is Code's alone: not carried, not drawn (no button that does nothing).
 */
export function checkActionsOf(ids: readonly string[], actions: readonly TaskViewAction[], project?: string): TaskViewAction[] {
 return ids.flatMap(id => {
  const want = id.replace(/-/gu, "_"), found = actions.find(action => { const have = action.id.replace(/-/gu, "_"); return have === want || have.endsWith(`.${want}`) || have.endsWith(`:${want}`); });
  if (want === "add_ai_key") return project === undefined ? (found === undefined ? [] : [found]) : [{ ...found, id: "add_ai_key", label: found?.label ?? ADD_AI_KEY_LABEL, allowed: found?.allowed ?? true, href: projectAiPath(project) }];
  if (found !== undefined) return [found];
  return want === "retry" ? [{ id: "step.retry", label: "Retry", allowed: true }] : [];
 });
}
