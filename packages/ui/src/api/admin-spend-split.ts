// Spending, mocks 12-11 frame 09: the parts of Cloud's `GET /v1/app/org/spend` that Rovara Code lane M adds. Every field name below is PROVISIONAL (one place to change when Code ships its names):
//   bySource[]: { source, spentUsd, estimated?, note? }   spending grouped by AI source; `estimated` is "Rovara worked the amount out from usage" and draws "about"
//   byStep[]:   { step, spentUsd }                          spending grouped by step; `step` is Code's stage id, drawn as Plan, Build, Check or Review
//   byProject[].taskCount                                   tasks that began in the month
//   provisionalMicros: null                                 the part still being counted could not be read
// A part that is absent is not drawn. Nothing here makes up an amount.
import { STEP_NAMES, stepOfStage, type StepName } from "../text/step-names.js";

export interface SourceSpend { source: string; spentUsd: number; estimated: boolean; note?: string }
export interface StepSpend { step: StepName; spentUsd: number }
type Rec = Record<string, unknown>;
const rec = (value: unknown): value is Rec => typeof value === "object" && value !== null && !Array.isArray(value);
const usd = (value: unknown): number | undefined => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;

/** The sources the body names, in the order sent; `undefined` when it names none (the part is then not drawn). */
export function readSourceSpend(raw: unknown): SourceSpend[] | undefined {
 if (!Array.isArray(raw)) return undefined;
 const lines = raw.flatMap(item => {
  if (!rec(item) || typeof item["source"] !== "string" || item["source"] === "") return [];
  const spent = usd(item["spentUsd"]);
  if (spent === undefined) return [];
  return [{ source: item["source"], spentUsd: spent, estimated: item["estimated"] === true, ...(typeof item["note"] === "string" && item["note"] !== "" ? { note: item["note"] } : {}) } satisfies SourceSpend];
 });
 return lines.length === 0 ? undefined : lines;
}

/** The four steps, in order, each with what it spent; Code's finer stage ids add up under their step (Understand under Plan, the security review under Review). `undefined` when the body names no step. */
export function readStepSpend(raw: unknown): StepSpend[] | undefined {
 if (!Array.isArray(raw)) return undefined;
 const totals = new Map<StepName, number>();
 for (const item of raw) {
  if (!rec(item) || typeof item["step"] !== "string") continue;
  const step = stepOfStage(item["step"]), spent = usd(item["spentUsd"]);
  if (step === undefined || spent === undefined) continue;
  totals.set(step, (totals.get(step) ?? 0) + spent);
 }
 return totals.size === 0 ? undefined : STEP_NAMES.map(step => ({ step, spentUsd: totals.get(step) ?? 0 }));
}

/** Who sends the bill for each source, as a plain phrase (a fact about the source, not a number). */
const BILLS: Readonly<Record<string, string>> = { rovara: "Rovara, on your invoice", anthropic_key: "Anthropic, directly", bedrock_byo: "AWS, directly", openai_key: "OpenAI, directly", openrouter_key: "OpenRouter, directly", custom_endpoint: "Your own endpoint, directly" };
export const whoBills = (source: string): string => BILLS[source] ?? "The provider, directly";
/** Short form for the phone rows: "Billed by Rovara". */
export const billedBy = (source: string): string => "Billed by " + whoBills(source).replace(/, (on your invoice|directly)$/u, "");
/** The sentence under the meter: how much of the month's total is still being counted. `unread` is the field present but not readable. */
export function stillCounting(provisionalMicros: number | undefined, unread: boolean): { kind: "counting"; usd: number } | { kind: "unread" } | undefined {
 if (unread) return { kind: "unread" };
 return provisionalMicros !== undefined && provisionalMicros > 0 ? { kind: "counting", usd: provisionalMicros / 1_000_000 } : undefined;
}
