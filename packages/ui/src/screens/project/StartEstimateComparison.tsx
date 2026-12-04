import { PLANNING_REST_LINE, estimateWords, limitWords, planningEstimateWords, plannedOnly, type PathQuote, type PreviewV2, type QuoteField, type QuoteRange, type RestrictedPathQuote } from "@agentx/contracts/web";
import { usuallyUpToWords } from "../session/stream/StreamCostLine.js";
const amount = (f: QuoteField<number>) => f.state === "available" ? limitWords(f.value) : "unavailable";
const range = (f: QuoteField<QuoteRange>) => f.state === "available" ? usuallyUpToWords(f.value.lowMicros, f.value.highMicros) : "whole-task estimate unavailable";
/** The most the chosen path should cost, as "$9.86" (for the Start button); undefined when the quote has no whole-task estimate. */
export function startUpTo(quote: PreviewV2, path: "quick" | "full"): string | undefined {
 const option = quote.options[path === "full" ? 1 : 0], one = option.range;
 // A Full quote that prices only planning has no whole-task figure: the button says only "Start".
 if (plannedOnly(option)) return undefined;
 return one.state === "available" ? estimateWords(one.value.highMicros, one.value.highMicros).replace(/^about /u, "") : undefined;
}
const name = (path: PathQuote["path"]) => path === "QUICK" ? "Quick" : "Full";
const scopes: Record<string, string> = { engine_task: "Task limit on this install", project_task: "Project task limit", engine_day: "Daily limit on this install", gateway_task: "AI task limit", project_month: "Project monthly limit", person_month: "Your monthly limit", company_month: "Company monthly limit", purpose_month: "Monthly limit for this kind of work" };
const stages: Record<string, string> = { legacy_aggregate: "Base work", designReview: "Design review", secondReview: "Second review", eval: "Evaluation", plan: "Planning", build: "Building", review: "Review", test: "Testing" };
const scopeWords = (scope: string | undefined) => scope === undefined ? "a spending limit" : (scopes[scope] ?? "Spending limit").replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
/** Why Start must wait: the quote says a limit blocks this path ("Blocked by company monthly limit"), or undefined when it does not (or is not known yet). */
export function startBlock(q: PathQuote | RestrictedPathQuote): string | undefined {
 const first = q.firstBindingLimit.state === "available" ? q.firstBindingLimit.value : null;
 if (first === null || first.blocked !== true) return undefined;
 return "Blocked by " + scopeWords(first.scope === "RESTRICTED" ? first.bindingScope : first.scope);
}
/** Whether Start is held back for the path that will run (undefined: Quick, the default, or the one the person chose). With no path chosen yet, only when both paths are blocked. */
export function startHeldBack(quote: PreviewV2, path: "quick" | "full" | undefined): string | undefined {
 const [quick, full] = quote.options, one = path === undefined ? undefined : path === "full" ? full : quick;
 return one !== undefined ? startBlock(one) : startBlock(quick) !== undefined && startBlock(full) !== undefined ? startBlock(quick) : undefined;
}
/** What one path's estimate says: the whole-task range, or for a Full quote that prices only planning, "Planning: up to about $0.60" (the rest is priced from the plan; a member's copy has no figure, only "priced from the plan"). */
const pathWords = (q: PathQuote | RestrictedPathQuote): string => !plannedOnly(q) ? range(q.range) : q.range.state === "available" ? planningEstimateWords(q.range.value.highMicros / 1_000_000) : "priced from the plan";
export const quoteCostSummary = (quote: PreviewV2): string => quote.options.map(q => `${name(q.path)}: ${pathWords(q)}`).join("; ");
/** The one sentence about the limit a task starts with, from the same quote as the estimate lines: a Quick task starts with a limit for the whole run, a Full task with one for planning (the rest is set from the plan). */
export const startingLimitWords = (q: PathQuote): string => name(q.path) + ": the task starts with a limit of " + amount(q.planningAllowanceMicros) + (q.path === "QUICK" ? " for the whole run." : " for planning. Once you approve the plan, its limit is set from the plan.");
/** Advisory estimates; all supporting figures stay together in the explanation. */
export function StartEstimateComparison({ quote }: { quote: PreviewV2 }) {
 return <section aria-label="Quick and Full cost estimates" className="rv-muted">
  {quote.options.map(q => plannedOnly(q)
   ? <div key={q.path} data-testid="start-planning-only"><p>{name(q.path)}: {pathWords(q)}.</p>{q.range.state === "available" && <p>{PLANNING_REST_LINE}</p>}</div>
   : <p key={q.path}>{name(q.path)}: {range(q.range)}.</p>)}
  <p>An estimate, not a charge.</p>
  <details><summary>How this is worked out</summary>
   <p>No money is reserved. Spending is checked when work starts. Estimates may change; Quick may need Full. Computer costs are excluded.</p>
   {quote.options.map(q => "taskMaximumMicros" in q ? <div key={q.path}>
    {q.taskMaximumMicros.state === "available" && <p>Task limit: {amount(q.taskMaximumMicros)}.</p>}
    <p>{startBlock(q) ?? (q.firstBindingLimit.state !== "available" || q.firstBindingLimit.value.blocked === null ? "We'll check the budget when the task runs" : "Fits the budget")}</p>
   </div> : <div key={q.path}>
    <p>{name(q.path)}: {q.basis.kind === "default" ? "Default estimate" : "Based on past tasks"}; {q.basis.samples} past tasks; {q.basis.modelPriced ? "uses model prices" : "not model-priced"}.</p>
    {q.planningAllowanceMicros.state === "available" && <p data-testid="start-limit">{startingLimitWords(q)}</p>}
    <p>{q.firstBindingLimit.state === "available" && q.firstBindingLimit.value?.scope === "RESTRICTED" ? (startBlock(q) ?? (q.firstBindingLimit.value.blocked === null ? "We'll check the budget when the task runs" : "Fits the budget")) : <>{q.limitCoverage === "partial" ? "Some limits can only be checked when the task runs. " : "Known limits have been checked. "}{q.firstBindingLimit.state === "available" && q.firstBindingLimit.value !== null && q.firstBindingLimit.value.scope !== "RESTRICTED" ? `${scopes[q.firstBindingLimit.value.scope] ?? "Spending limit"}: ${limitWords(q.firstBindingLimit.value.availableMicros)} available; ${q.firstBindingLimit.value.appliesAt === "start" ? "checked when work starts" : q.firstBindingLimit.value.appliesAt === "task_total" ? "applies to the whole task" : "checked when the task runs"}${q.firstBindingLimit.value.blocked === true ? "; blocked" : q.firstBindingLimit.value.blocked === null ? "; amount needed is not known yet" : ""}.` : "The first limit that may stop work is unavailable."}</>}</p>
    <ul aria-label={`${name(q.path)} stages`}>{q.stages.map(s => <li key={s.stage}>{stages[s.stage] ?? "Work stage"}: {s.optional ? (s.included ? "optional, included" : "optional, excluded") : s.included ? "included" : "priced from the plan"}; {s.included || s.range.state === "available" ? range(s.range) : "priced once the plan exists"}. Model: {s.model.state === "available" ? s.model.value.modelId : "unavailable"}. Source: {s.source.state === "available" ? s.source.value.name : "unavailable"}. Price basis: {s.price.state === "available" ? s.price.value.version : "unavailable"}.</li>)}</ul>
   </div>)}
  </details>
 </section>;
}
