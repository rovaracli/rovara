import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTaskDocument, useTaskPlan, readTask } from "../../../api/work.js";
import type { ReadDecision } from "../../../api/decisions.js";
import type { useSessionActivity } from "../ActivityPanel.js";
import type { ReadSession } from "../SessionHeader.js";
import type { ReadTask } from "../workspace-types.js";
import { isAnswered } from "../AnsweredSection.js";
import { RAIL_PANELS, StagePanel, isStage, useRailPanel, type RailPanel } from "./SessionRail.js";
import { StageRow } from "./StageRow.js";
import { defaultStage, mergeStageOf, stageStates, stagesOf, type StageFacts } from "./stages.js";
import { useMergeAsk } from "./MergeAsk.js";
import type { SteerLookup } from "./steer-lines.js";

/**
 * The stage row and what sits under it (Batch 1204Y): the story (`children`, the wide column) and the side panel of the selected stage. The page opens on the stage that matters now (the one that needs the person, else the one
 * being worked on) until a person picks one (the address's hash, so back and a link work). The marks come from the workflow's stage, the waiting card and each document's own approved flag.
 */
export function StageNav({ bar, session, task, card, cardsRead, activity, steers, taskHref, children }: { /** The Now bar: it and the stage row stay together at the top of the screen while the story scrolls. */ bar: ReactNode; session: ReadSession; task: ReadTask | undefined; card: ReadDecision | undefined; /** The cards have been read (or failed), so the stage that needs the person is known. */ cardsRead: boolean; activity: ReturnType<typeof useSessionActivity>; steers?: SteerLookup | undefined; taskHref: string; children: ReactNode }) {
 const [picked, pick] = useRailPanel(), view = { session, task };
 // The panel can be closed so the story has the whole width; picking a stage in the row opens it again.
 const [closed, setClosed] = useState(false);
 const setPicked = (next: RailPanel | undefined) => { setClosed(false); pick(next); };
 // The side panel sticks under the bar and the row, whatever height they have (the row's own height is part of it).
 const top = useRef<HTMLDivElement | null>(null);
 useEffect(() => {
  const element = top.current;
  if (element === null || typeof ResizeObserver === "undefined") return undefined;
  const set = () => { element.parentElement?.style.setProperty("--rv-stream-top", String(element.offsetHeight) + "px"); };
  set();
  const watch = new ResizeObserver(set);
  watch.observe(element);
  return () => { watch.disconnect(); };
 }, []);
 const taskId = task?.taskId ?? (session.body.kind === "task" ? readTask(session.body.task)?.taskId : undefined);
 // A task Rovara answered without changing code has no requirements, plan, changes, proof or pull request: the row shows none of them, and the page opens on Activity.
 const answered = isAnswered(task) && session.status === "succeeded";
 const stages = answered ? [] : stagesOf(task?.workflow), has = (name: string) => task?.workflow?.artifacts.some(artifact => artifact.type === name) === true;
 // Each document's own read says whether it is approved; a document the workflow does not hold is not read.
 const requirements = useTaskDocument(stages.includes("requirements") && has("requirements") ? taskId : undefined, "requirements");
 const design = useTaskDocument(stages.includes("design") && has("design") ? taskId : undefined, "design");
 const plan = useTaskPlan(has("plan") ? taskId : undefined);
 const reading = [requirements, design, plan].some(read => read.fetchStatus !== "idle" && read.isPending);
 // The Pull request stage reads the same merge facts as the Now bar, so its mark and badge never disagree with the bar.
 const mergeKind = useMergeAsk(task, session.sessionId, card?.card.kind === "merge" ? card.card : undefined).kind;
 const facts: StageFacts = { merge: mergeKind, workflow: task?.workflow, card: card === undefined ? undefined : { kind: card.card.kind, openTabs: card.tabs?.filter(tab => !tab.approved).map(tab => tab.id) }, approved: { requirements: requirements.data?.approved, design: design.data?.approved, plan: plan.data?.approved } };
 const states = useMemo(() => stageStates(facts, stages), [task?.workflow, card, mergeKind, requirements.data?.approved, design.data?.approved, plan.data?.approved]); // eslint-disable-line react-hooks/exhaustive-deps
 const mergeWords = mergeStageOf(facts)?.words;
 const unserved = new Set<RailPanel>(RAIL_PANELS.filter(panel => !panel.served(view)).map(panel => panel.id));
 const onRow = (panel: RailPanel | undefined): panel is RailPanel => panel !== undefined && (!isStage(panel) || stages.includes(panel));
 // Until the cards and the documents are read the stage that matters is not known, so the panel waits rather than open on one and move.
 const selected = onRow(picked) ? picked : answered ? "activity" as const : cardsRead && !reading ? defaultStage(stages, states) : undefined;
 return <>
  <div data-stream-top="" ref={top}>
   {bar}
   <StageRow words={mergeWords === undefined ? {} : { "pull-request": mergeWords }} stages={stages} states={states} unserved={unserved} selected={closed ? undefined : selected} onSelect={setPicked} />
  </div>
  <div data-stream-cols="" data-panel={closed ? undefined : selected} data-panel-closed={closed || undefined}>
   {!closed && <StagePanel onClose={() => { setClosed(true); }} session={session} task={task} activity={activity} taskHref={taskHref} panel={selected} state={selected !== undefined && isStage(selected) ? states[selected] : undefined} stateWords={selected === "pull-request" ? mergeWords : undefined} steers={steers} />}
   {children}
  </div>
 </>;
}
