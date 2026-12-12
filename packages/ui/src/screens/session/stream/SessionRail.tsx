import { reviewWaiting } from "../plan-comment.js";
import type { SteerLookup } from "./steer-lines.js";
import { Paper, Stack, Text } from "@mantine/core";
import { Button } from "../../../design/Button.js";
import { type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import type { ReadSession } from "../SessionHeader.js";
import { SESSION_TABS } from "../Workspace.js";
import { DesignTab } from "../DesignTab.js";
import { PullRequestTab } from "../PullRequestTab.js";
import type { useSessionActivity } from "../ActivityPanel.js";
import { readTask } from "../../../api/work.js";
import type { ReadTask } from "../workspace-types.js";
import { madeChangesProofOrPullRequest } from "./made-anything.js";
import { RailActivity, RailChanges, RailChecks, RailDocument, RailPeople, RailPlan } from "./RailPanels.js";
import { STAGE_NOT_YET, STAGE_LABEL, type StageId, type StageState } from "./stages.js";

type View = { session: ReadSession; task: ReadTask | undefined };
type TabValue = (typeof SESSION_TABS)[number]["value"];
const served = (value: TabValue, view: View) => SESSION_TABS.find(tab => tab.value === value)?.available(view) ?? false;
/**
 * A task that ended without making anything (a limit stopped it before it wrote a line): its Plan, Changes and Checks have nothing behind them, so they are greyed with "none", like Pull request, by the same test that
 * decides whether the dock links to "the changes, proof and pull request".
 */
const ENDED_WITHOUT_ANSWER = new Set(["stopped", "cancelled", "failed"]);
const madeNothing = (view: View): boolean => view.task !== undefined && ENDED_WITHOUT_ANSWER.has(view.session.status) && !madeChangesProofOrPullRequest(view.task);
/** A task that waits in its person's line (Code 1.21), or was stopped before it started, has made nothing: no plan, changes or checks, like no pull request. */
const waitingInLine = (view: View): boolean => (view.session.status === "waiting" && view.task?.queue !== undefined) || view.task?.queueStopped !== undefined;
/** Whether Code's workflow holds this document (a Full task keeps its requirements and design after they are approved). */
const hasDocument = (view: View, name: "requirements" | "design"): boolean => view.task?.workflow?.artifacts.some(artifact => artifact.type === name) === true;
const NOTHING_YET_WHILE_WAITING = "None yet. This task has not started.";

/**
 * The panels of the session page: the six stages of the stage row (Requirements and Design only on a Full task) and, beside the row, People and Activity. Each reads the same documents the task page reads (the session read of
 * a task does not carry them); a part with nothing yet says so in its panel.
 */
export const RAIL_PANELS = [
 { id: "requirements", label: STAGE_LABEL.requirements, served: (view: View) => hasDocument(view, "requirements"), empty: "" },
 { id: "design", label: STAGE_LABEL.design, served: (view: View) => served("design", view) || hasDocument(view, "design"), empty: "" },
 { id: "plan", label: STAGE_LABEL.plan, served: (view: View) => !waitingInLine(view) && (!madeNothing(view) || view.task?.workflow?.planContent !== undefined), empty: "Nothing was made before the task stopped." },
 { id: "changes", label: STAGE_LABEL.changes, served: (view: View) => !waitingInLine(view) && !madeNothing(view), empty: "Nothing was made before the task stopped." },
 { id: "checks", label: STAGE_LABEL.checks, served: (view: View) => !waitingInLine(view) && !madeNothing(view), empty: "Nothing was made before the task stopped." },
 { id: "pull-request", label: STAGE_LABEL["pull-request"], served: (view: View) => !waitingInLine(view) && served("pull-request", view), empty: "No pull request yet. Rovara opens one once the checks pass." },
 { id: "activity", label: "Activity", served: () => true, empty: "" },
 { id: "people", label: "People", served: () => true, empty: "" },
] as const;
export type RailPanel = (typeof RAIL_PANELS)[number]["id"];

/** The open panel is the address's hash (`#changes`), so the back button closes it and a link can open it. */
export function useRailPanel(): [RailPanel | undefined, (next: RailPanel | undefined) => void] {
 const location = useLocation(), navigate = useNavigate();
 // `#requirements/2` is the Requirements panel with requirement 2 in view (the chips of a design link to it).
 const open = RAIL_PANELS.find(panel => "#" + panel.id === location.hash.split("/")[0])?.id;
 const set = (next: RailPanel | undefined) => { void navigate({ pathname: location.pathname, search: location.search, hash: next === undefined ? "" : "#" + next }, { preventScrollReset: true }); };
 return [open, set];
}

/** What the open panel says in its head when the stage has a state worth saying (the row shows it as a mark). */
const headWords = (id: RailPanel, state: StageState | undefined): string | undefined => state === undefined || state === "todo" ? undefined : state === "need" ? "Waiting for you" : state === "waiting" ? "Waiting" : state === "working" ? "In progress" : state === "failed" ? "Stopped" : id === "requirements" || id === "design" || id === "plan" ? "Approved" : "Done";

/**
 * The side panel (Batch 1204Y): what the selected stage made (its document, its changes, its proof, its pull request) next to the story. The stage row above picks the stage; the panel reads the same documents the task page
 * reads (the session read of a task does not carry them). A stage with nothing yet says what will be there.
 */
export function StagePanel({ onClose, session, task, activity, taskHref, panel, state, stateWords, steers }: { /** Words for the head that replace the state's own (the merge read's, for the Pull request panel). */ stateWords?: string | undefined; onClose?: (() => void) | undefined; steers?: SteerLookup | undefined; session: ReadSession; task: ReadTask | undefined; activity: ReturnType<typeof useSessionActivity>; taskHref: string; panel: RailPanel | undefined; /** The stage's state, for the head. */ state?: StageState | undefined }) {
 const view = { session, task };
 const current = RAIL_PANELS.find(candidate => candidate.id === panel);
 if (current === undefined) return <Paper component="aside" withBorder className="rv-stream-rail" aria-label="About this session" data-testid="stage-panel-loading"><div className="rv-rail-panel-body"><Text size="sm" c="dimmed" role="status">Opening the stage that matters now…</Text></div></Paper>;
 const served = current.served(view), notYet = isStage(current.id) && !served && (current.id === "requirements" || current.id === "design") ? STAGE_NOT_YET[current.id] : undefined;
 const empty = served ? undefined : waitingInLine(view) ? NOTHING_YET_WHILE_WAITING : notYet ?? current.empty;
 const head = stateWords ?? headWords(current.id, state);
 return <Paper component="aside" withBorder className="rv-stream-rail" aria-label="About this session" data-open={current.id}>
  <section className="rv-rail-panel" id="rv-rail-panel" aria-labelledby="rv-rail-panel-heading">
   <header>
    <h2 id="rv-rail-panel-heading">{isStage(current.id) ? STAGE_LABEL[current.id] : current.label}</h2>
    {head !== undefined && <span className="rv-rail-panel-state" data-state={state}>{head}</span>}
    {onClose !== undefined && <Button variant="quiet" data-panel-close="" aria-label={"Close the " + (isStage(current.id) ? STAGE_LABEL[current.id] : current.label) + " panel"} onClick={onClose}>Close</Button>}
   </header>
   <div className="rv-rail-panel-body">{panelBody(current.id, session, task, activity, steers, empty, taskHref)}</div>
  </section>
 </Paper>;
}
/** Whether a panel is one of the six stages of the row (the other two, People and Activity, sit beside the row). */
export const isStage = (id: RailPanel): id is StageId => id !== "activity" && id !== "people";

function panelBody(id: RailPanel, session: ReadSession, task: ReadTask | undefined, activity: ReturnType<typeof useSessionActivity>, steers: SteerLookup | undefined, empty: string | undefined, taskHref: string): ReactNode {
 if (id === "activity") return <RailActivity activity={activity} steers={steers} />;
 if (id === "people") return <RailPeople key={session.sessionId} session={session} />;
 // The task's id, from the strict reader or, when that one refuses the task, from the tolerant one the full task page uses.
 const taskId = task?.taskId ?? (session.body.kind === "task" ? readTask(session.body.task)?.taskId : undefined);
 if (id === "changes") return <RailChanges session={session} task={task} activity={activity.items} />;
 if (empty !== undefined) return <Text size="sm" c="dimmed">{empty}</Text>;
 if (taskId === undefined) return <Text size="sm" c="dimmed">Nothing to show yet.</Text>;
 const canComment = session.you.actions.includes("comment"), waiting = reviewWaiting(task?.workflow);
 if (id === "plan") return <RailPlan taskId={taskId} stage={task?.workflow?.stage} items={activity.items} canComment={canComment} taskHref={taskHref} waiting={waiting} />;
 if (id === "requirements") return <RailDocument taskId={taskId} name="requirements" canComment={canComment} taskHref={taskHref} waiting={waiting} />;
 // The approved design, then the reviewers' read of it when the task has one.
 if (id === "design") return <Stack gap="md"><RailDocument taskId={taskId} name="design" canComment={canComment} taskHref={taskHref} items={activity.items} waiting={waiting} />{task?.workflow?.designReview !== undefined && <section aria-label="Design review"><Text size="sm" fw={600}>Design review</Text><DesignTab task={task} /></section>}</Stack>;
 if (id === "checks") return <RailChecks taskId={taskId} project={session.project} browser={task?.evidence?.browser} />;
 if (task === undefined) return <Text size="sm" c="dimmed">Nothing to show yet.</Text>;
 return <PullRequestTab task={task} sessionId={session.sessionId} />;
}
