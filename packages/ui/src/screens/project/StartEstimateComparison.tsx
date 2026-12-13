import { Alert, Text } from "@mantine/core";
import { Link } from "react-router";
import { PLANNING_REST_LINE, estimateWords, limitWords, planningEstimateWords, plannedOnly, type PathQuote, type PreviewV2, type QuoteField, type QuoteRange, type RestrictedPathQuote } from "@agentx/contracts/web";
import { paths } from "../../paths.js";
import { rangeWords } from "../session/stream/StreamCostLine.js";
const amount = (f: QuoteField<number>) => f.state === "available" ? limitWords(f.value) : "unavailable";
const range = (f: QuoteField<QuoteRange>) => f.state === "available" ? rangeWords(f.value.lowMicros, f.value.highMicros) : "whole-task estimate unavailable";
/** The chosen path's whole-task estimate in Code's one form, "about $4.00 to $9.86" (for the Start button); undefined when the quote has no whole-task estimate. */
export function startRange(quote: PreviewV2, path: "quick" | "full"): string | undefined {
 const option = quote.options[path === "full" ? 1 : 0], one = option.range;
 // A Full quote that prices only planning has no whole-task figure: the button says only "Start".
 if (plannedOnly(option)) return undefined;
 return one.state === "available" ? estimateWords(one.value.lowMicros, one.value.highMicros) : undefined;
}
/** A Full quote prices only its planning: the figure Start shows for it, as "$0.60" (the button says "Start, planning up to $0.60", so Full names a cost as Quick does, G1204-83). Undefined when the path has no planning-only figure. */
export function startPlanningUpTo(quote: PreviewV2, path: "quick" | "full"): string | undefined {
 const option = quote.options[path === "full" ? 1 : 0];
 return plannedOnly(option) && option.range.state === "available" ? planningEstimateWords(option.range.value.highMicros / 1_000_000).replace(/^Planning: up to (?:about )?/u, "") : undefined;
}
// One-plan D5: the person sees Rovara's two ways to start by what they do, never as "Quick" or "Full" (the engine's names).
const name = (path: PathQuote["path"]) => path === "QUICK" ? "Just do it" : "Plan first";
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
export const startingLimitWords = (q: PathQuote): string => name(q.path) + ": the task starts with a limit of " + amount(q.planningAllowanceMicros) + (q.path === "QUICK" ? " for the whole run. This is the project's task limit, not worked out from the estimate, so the task has room if it runs long, and the task page shows this figure as its limit." : " for planning. Once you approve the plan, its limit is set from the plan.");
/**
 * W1211-28: a default estimate says so beside its figure. Until a project has finished enough tasks, the estimate is the same starting figure for every small request (it reads only the file paths a request names), so
 * two very different requests showed the same range with nothing saying why.
 */
export const DEFAULT_ESTIMATE_WORDS = "This is a typical range for a small change, not an estimate for this request. It is the same for every request until this project has finished a few tasks; only the file paths a request names change it.";
const isDefault = (q: PathQuote | RestrictedPathQuote): boolean => "basis" in q && q.basis.kind === "default";
/**
 * Whether the chosen path's range is the starting one (a project with too few finished tasks): the same typical range for every request (Code reads only how many files the request names). The Start button and the lines then call it
 * "typically", never an estimate for this request (beta 2026-12-13: "Start, about $1.07 to $3.41" for a one-line README change and for a feature alike).
 */
export const startRangeIsTypical = (quote: PreviewV2, path: "quick" | "full"): boolean => isDefault(quote.options[path === "full" ? 1 : 0]);
/** A task limit and the path's up-to estimate, when the limit is the smaller (and is not $0, which blocks Start outright and says so itself). */
export interface LimitBelowEstimate { limitMicros: number; upToMicros: number }
/**
 * Whether the project's per-task limit is below this path's whole estimate. The quote only clamps the initial hold to the limit, so it can never say so itself: the limit is read beside the up-to figure here. A member's restricted
 * quote carries the one per-task maximum; a full quote carries the project's own limit.
 */
export function limitBelowEstimate(quote: PreviewV2, path: "quick" | "full"): LimitBelowEstimate | undefined {
 const option: PathQuote | RestrictedPathQuote = quote.options[path === "full" ? 1 : 0];
 if (option.range.state !== "available") return undefined;
 const field = "taskMaximumMicros" in option ? option.taskMaximumMicros : "limits" in option ? option.limits.find(l => l.scope === "project_task")?.maximumMicros : undefined;
 if (field === undefined || field.state !== "available") return undefined;
 const limitMicros = field.value, upToMicros = option.range.value.highMicros;
 return limitMicros > 0 && limitMicros < upToMicros ? { limitMicros, upToMicros } : undefined;
}
/** The warning's pieces, so the box can show the limit and the estimate in bold: "This project's per-task limit is [limit], below this task's estimate (up to [up to]). The task will likely stop early. ... Settings." */
const limitBelowPieces = (below: LimitBelowEstimate) => ({
 limit: limitWords(below.limitMicros), upTo: estimateWords(below.upToMicros, below.upToMicros).replace(/^about /u, ""),
 head: "This project's per-task limit is ", middle: ", below this task's estimate (up to ", tail: "). The task will likely stop early. A project admin, or a company owner or admin, can raise it in ",
});
/** The warning in the start box words, before Start: the limit, the estimate, what will probably happen, and who can change it. */
export const limitBelowEstimateWords = (below: LimitBelowEstimate): string => {
 const piece = limitBelowPieces(below);
 return piece.head + piece.limit + piece.middle + piece.upTo + piece.tail + "Settings.";
};
export const START_ANYWAY_WORDS = "Start anyway";
/**
 * The warning, drawn inside the start box directly above Start as an amber notice, the limit and the estimate in bold. "Settings" is a link for a person who can edit the project's settings (anyone else reads the same
 * words, without the link).
 */
export function LimitBelowEstimateNotice({ below, project, canEdit }: { below: LimitBelowEstimate; project: string; canEdit: boolean }) {
 const piece = limitBelowPieces(below);
 return <Alert color="yellow" variant="light" role="status" p="xs" data-testid="start-limit-warning">
  <Text size="sm">{piece.head}<b>{piece.limit}</b>{piece.middle}<b>{piece.upTo}</b>{piece.tail}{canEdit ? <Link to={paths.project(project) + "?tab=settings"}>Settings</Link> : "Settings"}.</Text>
 </Alert>;
}
/** What the quote says of the budget when no limit blocks Start: it fits only when the task's limit is not below its estimate (the quote's own `blocked: false` says only that the first hold fits). */
const budgetWords = (q: PathQuote | RestrictedPathQuote): string => {
 const first = q.firstBindingLimit.state === "available" ? q.firstBindingLimit.value : null;
 if (first === null || first.blocked === null) return "We'll check the budget when the task runs";
 const field = "taskMaximumMicros" in q ? q.taskMaximumMicros : "limits" in q ? q.limits.find(l => l.scope === "project_task")?.maximumMicros : undefined;
 return field?.state === "available" && q.range.state === "available" && field.value > 0 && field.value < q.range.value.highMicros ? "The task limit is below the estimate, so the task may stop early" : "Fits the budget";
};
/** Advisory estimates; all supporting figures stay together in the explanation. */
export function StartEstimateComparison({ quote }: { quote: PreviewV2 }) {
 return <section aria-label="Cost estimates" className="rv-muted">
  {quote.options.map(q => plannedOnly(q)
   ? <div key={q.path} data-testid="start-planning-only"><p>{name(q.path)}: {pathWords(q)}.</p>{q.range.state === "available" && <p>{PLANNING_REST_LINE}</p>}</div>
   : <p key={q.path}>{name(q.path)}: {isDefault(q) && q.range.state === "available" ? "typically " : ""}{range(q.range)}.</p>)}
  <p>An estimate, not a charge.</p>
  {quote.options.some(isDefault) && <p data-testid="start-default-estimate">{DEFAULT_ESTIMATE_WORDS}</p>}
  {quote.options.map(q => !("taskMaximumMicros" in q) && q.planningAllowanceMicros.state === "available" && <p key={q.path} data-testid="start-limit">{startingLimitWords(q)}</p>)}
  <details><summary>How this is worked out</summary>
   <p>No money is reserved. Spending is checked when work starts. Estimates may change; work started with Just do it may need a plan first. Computer costs are excluded.</p>
   {quote.options.map(q => "taskMaximumMicros" in q ? <div key={q.path}>
    {q.taskMaximumMicros.state === "available" && <p>Task limit: {amount(q.taskMaximumMicros)}.</p>}
    <p>{startBlock(q) ?? budgetWords(q)}</p>
   </div> : <div key={q.path}>
    <p>{name(q.path)}: {q.basis.kind === "default" ? "Default estimate" : "Based on past tasks"}; {q.basis.samples} past tasks; {q.basis.modelPriced ? "uses model prices" : "not model-priced"}.</p>
    <p>{q.firstBindingLimit.state === "available" && q.firstBindingLimit.value?.scope === "RESTRICTED" ? (startBlock(q) ?? budgetWords(q)) : <>{q.limitCoverage === "partial" ? "Some limits can only be checked when the task runs. " : "Known limits have been checked. "}{q.firstBindingLimit.state === "available" && q.firstBindingLimit.value !== null && q.firstBindingLimit.value.scope !== "RESTRICTED" ? `${scopes[q.firstBindingLimit.value.scope] ?? "Spending limit"}: ${limitWords(q.firstBindingLimit.value.availableMicros)} available; ${q.firstBindingLimit.value.appliesAt === "start" ? "checked when work starts" : q.firstBindingLimit.value.appliesAt === "task_total" ? "applies to the whole task" : "checked when the task runs"}${q.firstBindingLimit.value.blocked === true ? "; blocked" : q.firstBindingLimit.value.blocked === null ? "; amount needed is not known yet" : ""}.` : "The first limit that may stop work is unavailable."}</>}</p>
    <ul aria-label={`${name(q.path)} stages`}>{q.stages.map(s => <li key={s.stage}>{stages[s.stage] ?? "Work stage"}: {s.optional ? (s.included ? "optional, included" : "optional, excluded") : s.included ? "included" : "priced from the plan"}; {s.included || s.range.state === "available" ? range(s.range) : "priced once the plan exists"}. Model: {s.model.state === "available" ? s.model.value.modelId : "unavailable"}. Source: {s.source.state === "available" ? s.source.value.name : "unavailable"}. Price basis: {s.price.state === "available" ? s.price.value.version : "unavailable"}.</li>)}</ul>
   </div>)}
  </details>
 </section>;
}
