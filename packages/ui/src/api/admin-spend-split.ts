// Spending, the split of the month (Code API 1.47, `report.spend.read`): Cloud's `GET /v1/app/org/report/spend` passes Code's answer on, rebuilt (cloud-server spend-split-routes.ts).
//   bySource[]:  { source, spentUsd, estimated?, note? }   `<kind>:<provider>`, kind `rovara_ai` (Rovara's AI, billed by Rovara) or `company_key` (the company's own key), or `other` (what Code did not record)
//   byStep[]:    { step, spentUsd, estimated?, note? }     the step of the task that made the call: plan, plan_check, build, review, pr, `other`, or a company's own step name
//   byProject[]: { project, taskCount }                    tasks that began in the month; the money by project is the page's own per-project figure
// `estimated` is "Rovara worked the amount out from usage" and draws "about". Code's `note` is drawn as given. A part that does not read makes the whole split unreadable; nothing here makes up an amount.
import { stepOfStage, type StepName } from "../text/step-names.js";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
export interface SplitPart { name: string; spentUsd: number; estimated: boolean; note?: string }
export interface SpendSplit { month: string; spentUsd: number; bySource: SplitPart[]; byStep: SplitPart[]; taskCounts: ReadonlyMap<string, number> }
export const SPEND_SPLIT_PATH = "/v1/app/org/report/spend";

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/u;
const usd = (value: unknown): number | undefined => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
function readParts(raw: unknown, key: "source" | "step"): SplitPart[] {
 if (!Array.isArray(raw)) throw new Error("not a split");
 return raw.map(item => {
  const name = isRecord(item) ? item[key] : undefined, spent = isRecord(item) ? usd(item["spentUsd"]) : undefined;
  if (!isRecord(item) || typeof name !== "string" || name === "" || spent === undefined || (item["estimated"] !== undefined && typeof item["estimated"] !== "boolean") || (item["note"] !== undefined && typeof item["note"] !== "string")) throw new Error("not a split");
  return { name, spentUsd: spent, estimated: item["estimated"] === true, ...(typeof item["note"] === "string" && item["note"] !== "" ? { note: item["note"] } : {}) };
 });
}
/** The split as Cloud sends it. Throws for anything that is not the shape ("couldn't be read"); a list that is empty is a month with nothing in it. */
export function readSpendSplit(body: unknown): SpendSplit {
 if (!isRecord(body) || typeof body["month"] !== "string" || !MONTH.test(body["month"]) || usd(body["spentUsd"]) === undefined || !Array.isArray(body["byProject"])) throw new Error("not a split");
 const taskCounts = new Map<string, number>();
 for (const row of body["byProject"] as unknown[]) {
  if (!isRecord(row) || typeof row["project"] !== "string" || typeof row["taskCount"] !== "number" || !Number.isSafeInteger(row["taskCount"]) || row["taskCount"] < 0) throw new Error("not a split");
  taskCounts.set(row["project"], row["taskCount"]);
 }
 return { month: body["month"], spentUsd: body["spentUsd"] as number, bySource: readParts(body["bySource"], "source"), byStep: readParts(body["byStep"], "step"), taskCounts };
}

// ---- Sources: who the call was paid to ----
const PROVIDERS: Readonly<Record<string, string>> = { anthropic: "Anthropic", bedrock: "Amazon Bedrock", "amazon-bedrock": "Amazon Bedrock", openai: "OpenAI", openrouter: "OpenRouter", custom: "Your own endpoint" };
const providerName = (id: string | undefined): string => (id !== undefined && Object.hasOwn(PROVIDERS, id) ? PROVIDERS[id]! : "Another provider");
const splitSource = (source: string): { kind: string; provider: string | undefined } => { const at = source.indexOf(":"); return at < 0 ? { kind: source, provider: undefined } : { kind: source.slice(0, at), provider: source.slice(at + 1) }; };
/** A split source as a plain name: "Rovara's AI (Anthropic)", "Your OpenRouter key", "Not recorded". Never the raw text. */
export function splitSourceLabel(source: string): string {
 const { kind, provider } = splitSource(source);
 if (source === "other") return "Not recorded";
 if (kind === "rovara_ai") return `Rovara's AI (${providerName(provider)})`;
 if (kind === "company_key") return provider === "bedrock" || provider === "amazon-bedrock" ? "Your Bedrock" : provider === "custom" ? "Your own endpoint" : `Your ${providerName(provider)} key`;
 return "Another source";
}
/** The steps of a split, as the four step names every page uses; Code's `plan_check` and `review` land under Plan and Review. A step with no name here (`pr`, `other`, a company's own) keeps its own row, after the four. */
export function splitStepRows(parts: readonly SplitPart[]): Array<{ step: string; spentUsd: number; estimated: boolean; note?: string }> {
 const named = new Map<StepName, { spentUsd: number; estimated: boolean }>(), rest: Array<{ step: string; spentUsd: number; estimated: boolean; note?: string }> = [];
 for (const part of parts) {
  const step = stepOfStage(part.name);
  if (step === undefined) { rest.push({ step: part.name === "pr" ? "Pull request" : part.name === "other" ? "Not recorded" : part.name, spentUsd: part.spentUsd, estimated: part.estimated, ...(part.note === undefined ? {} : { note: part.note }) }); continue; }
  const kept = named.get(step);
  named.set(step, { spentUsd: (kept?.spentUsd ?? 0) + part.spentUsd, estimated: (kept?.estimated ?? false) || part.estimated });
 }
 return [...(["Plan", "Build", "Check", "Review"] as const).flatMap(step => named.has(step) ? [{ step, ...named.get(step)! }] : []), ...rest];
}

/** Who sends the bill for each source, as a plain phrase (a fact about the source, not a number). Takes the company's AI source ids (`rovara`, `anthropic_key`) and the split's `<kind>:<provider>` ids. */
const BILLS: Readonly<Record<string, string>> = { rovara: "Rovara, on your invoice", anthropic_key: "Anthropic, directly", bedrock_byo: "AWS, directly", openai_key: "OpenAI, directly", openrouter_key: "OpenRouter, directly", custom_endpoint: "Your own endpoint, directly" };
export function whoBills(source: string): string {
 if (Object.hasOwn(BILLS, source)) return BILLS[source]!;
 const { kind, provider } = splitSource(source);
 if (source === "other") return "Not known";
 if (kind === "rovara_ai") return BILLS["rovara"]!;
 if (kind === "company_key") return provider === "bedrock" || provider === "amazon-bedrock" ? BILLS["bedrock_byo"]! : provider === "custom" ? BILLS["custom_endpoint"]! : `${providerName(provider)}, directly`;
 return "The provider, directly";
}
/** The sentence under the meter: how much of the month's total is still being counted. `unread` is the field present but not readable. */
export function stillCounting(provisionalMicros: number | undefined, unread: boolean): { kind: "counting"; usd: number } | { kind: "unread" } | undefined {
 if (unread) return { kind: "unread" };
 return provisionalMicros !== undefined && provisionalMicros > 0 ? { kind: "counting", usd: provisionalMicros / 1_000_000 } : undefined;
}
