import { VisuallyHidden } from "@mantine/core";
import type { RailPanel } from "./SessionRail.js";
import { STAGE_LABEL, stateWords, type StageId, type StageState } from "./stages.js";

/** A stage's mark: not started, working, needs you, done, stopped. The shape and colour are for everyone who sees it; the words (after the stage's name) are for screen readers. */
const StageMark = ({ state }: { state: StageState }) => <i data-stage-mark="" data-state={state} aria-hidden="true" />;

/**
 * The stage row (Batch 1204Y): the task's progress and its menu in one row. Every stage shows its mark, and pressing one opens what it made in the side panel. It sticks to the top of the page while the story scrolls.
 * People and Activity sit at the end of the row, apart from the stages: they are about the task, not steps of it.
 */
export function StageRow({ stages, states, unserved, selected, onSelect }: { stages: readonly StageId[]; states: Readonly<Record<StageId, StageState>>; unserved: ReadonlySet<RailPanel>; selected: RailPanel | undefined; onSelect: (panel: RailPanel) => void }) {
 return <div data-stage-row="" data-testid="stage-row">
  <div role="tablist" aria-label="Stages of this task" data-stage-list="">
   {stages.map(id => <button key={id} type="button" role="tab" data-rail-item={id} data-state={states[id]} aria-selected={selected === id} aria-controls={selected === id ? "rv-rail-panel" : undefined}
    data-stage="" {...(unserved.has(id) ? { "data-unserved": "" } : {})} title={STAGE_LABEL[id] + (unserved.has(id) ? ", none" : "")} onClick={() => { onSelect(id); }}>
    <StageMark state={states[id]} />{STAGE_LABEL[id]}<VisuallyHidden component="span">{": " + stateWords(states[id])}</VisuallyHidden></button>)}
  </div>
  <div data-stage-extras="">
   {(["people", "activity"] as const).map(id => <button key={id} type="button" data-rail-item={id} aria-pressed={selected === id} aria-controls={selected === id ? "rv-rail-panel" : undefined} data-stage-extra="" onClick={() => { onSelect(id); }}>{id === "people" ? "People" : "Activity"}</button>)}
  </div>
 </div>;
}
