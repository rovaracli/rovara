import { useRef, type KeyboardEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { VisibleText } from "../../design/VisibleText.js";
import { stageDomId } from "../project/stage-dom-id.js";
import { checkTotal, STEPS, type CheckGroup, type Step, type StepId } from "./pipeline-model.js";

const plural = (count: number, one: string, many = one + "s") => `${count} ${count === 1 ? one : many}`;
/** What a card says under the step's name: counts only, and only the ones that are not zero (a step with nothing says "no rules"). */
function counts(step: Step, groups: readonly CheckGroup[] | undefined, reviews: number): string[] {
 if (step.id === "check") {
  if (groups !== undefined && checkTotal(groups) > 0) return [`${plural(checkTotal(groups), "check")} · ${plural(groups.filter(group => group.checks.length > 0).length, "repo")}`];
  return step.checked.length > 0 ? [plural(step.checked.length, "check")] : [];
 }
 const out: string[] = [];
 if (step.id === "review" && reviews > 0) out.push(plural(reviews, "review"));
 if (step.id === "pull_request" && step.evidence.length > 0) out.push(plural(step.evidence.length, "evidence item"));
 if (step.rules.length > 0) out.push(plural(step.rules.length, "rule"));
 return out;
}
/** The model line of a card: the one model, or "N models" when a step runs several that differ. */
export function modelLine(step: Step): string | undefined {
 if (step.noModel) return "Your commands, no AI";
 if (step.models === undefined || step.models.length === 0) return undefined;
 const labels = [...new Set(step.models.map(model => model.label))];
 return labels.length === 1 ? labels[0] : `${labels.length} models`;
}
/**
 * The seven steps of a task, left to right, as a real list: each step is a heading with a link inside it, so a keyboard reaches every step with Tab, moves along the rail with the arrow keys and opens one with Enter.
 * The chosen step is in the address (`?step=`), so a step can be linked.
 */
export function PipelineRail({ steps, current, groups, reviews }: { steps: readonly Step[]; current: StepId; groups: readonly CheckGroup[] | undefined; reviews: number }) {
 const [params] = useSearchParams(), list = useRef<HTMLOListElement>(null);
 const to = (id: StepId) => { const next = new URLSearchParams(params);next.set("tab", "how-we-work");next.delete("view");next.set("step", id);return { search: "?" + next.toString() }; };
 function onKey(event: KeyboardEvent<HTMLOListElement>) {
  const move = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : event.key === "Home" ? "first" : event.key === "End" ? "last" : 0;
  if (move === 0 || event.altKey || event.ctrlKey || event.metaKey) return;
  const links = [...(list.current?.querySelectorAll<HTMLAnchorElement>("a[data-step]") ?? [])], at = links.indexOf(document.activeElement as HTMLAnchorElement);
  if (at < 0) return;
  event.preventDefault();
  links[move === "first" ? 0 : move === "last" ? links.length - 1 : Math.max(0, Math.min(links.length - 1, at + move))]?.focus();
 }
 return <nav aria-label="Steps of a task" className="hww-rail-nav"><ol className="hww-rail" ref={list} onKeyDown={onKey}>{steps.map(step => {
  const model = modelLine(step), tags = counts(step, groups, reviews), on = step.id === current;
  return <li key={step.id} className={on ? "hww-step hww-step-on" : "hww-step"}>
   <span className="hww-step-no" aria-hidden="true">{step.number}</span>
   <h3><Link to={to(step.id)} replace data-step={step.id} id={stageDomId(STEPS[step.id].viewIds[0]!) + "-title"} {...(on ? { "aria-current": "step" as const } : {})}>{step.name}</Link></h3>
   {model !== undefined && <span className="hww-step-model" title={model}><VisibleText text={model} /></span>}
   <span className="hww-step-tags">{tags.length === 0 ? <span className="hww-tag hww-tag-line">{step.id === "check" ? "no checks" : "no rules"}</span> : tags.map(tag => <span key={tag} className="hww-tag">{tag}</span>)}</span>
  </li>;
 })}</ol></nav>;
}
