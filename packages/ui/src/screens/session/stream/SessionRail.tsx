import type { SteerLookup } from "./steer-lines.js";
import { ActionIcon, NavLink, Paper, Stack, Text } from "@mantine/core";
import { Activity, ArrowUpRight, CircleCheck, Files, FileText, GitPullRequest, ListChecks, Pencil, Users, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { VisibleText, visibleText } from "../../../design/VisibleText.js";
import type { ReadSession } from "../SessionHeader.js";
import { SESSION_TABS } from "../Workspace.js";
import { DesignTab } from "../DesignTab.js";
import { PullRequestTab } from "../PullRequestTab.js";
import type { useSessionActivity } from "../ActivityPanel.js";
import { readTask } from "../../../api/work.js";
import type { ReadTask } from "../workspace-types.js";
import { madeChangesProofOrPullRequest } from "./made-anything.js";
import { RailActivity, RailChanges, RailChecks, RailDocument, RailPeople, RailPlan } from "./RailPanels.js";

type View = { session: ReadSession; task: ReadTask | undefined };
type TabValue = (typeof SESSION_TABS)[number]["value"];
const served = (value: TabValue, view: View) => SESSION_TABS.find(tab => tab.value === value)?.available(view) ?? false;
/**
 * A task that ended without making anything (a limit stopped it before it wrote a line): its Plan, Changes and Checks have nothing behind them, so they are greyed with "none", like Pull request, by the same test that
 * decides whether the dock links to "the changes, proof and pull request".
 */
const ENDED_WITHOUT_ANSWER = new Set(["stopped", "cancelled", "failed"]);
const madeNothing = (view: View): boolean => view.task !== undefined && ENDED_WITHOUT_ANSWER.has(view.session.status) && !madeChangesProofOrPullRequest(view.task);
const icons = { requirements: ListChecks, plan: FileText, design: Pencil, changes: Files, checks: CircleCheck, "pull-request": GitPullRequest, activity: Activity, people: Users } as const;
/** A task that waits in its person's line (Code 1.21), or was stopped before it started, has made nothing: no plan, changes or checks, like no pull request. */
const waitingInLine = (view: View): boolean => (view.session.status === "waiting" && view.task?.queue !== undefined) || view.task?.queueStopped !== undefined;
/** Whether Code's workflow holds this document (a Full task keeps its requirements and design after they are approved). */
const hasDocument = (view: View, name: "requirements" | "design"): boolean => view.task?.workflow?.artifacts.some(artifact => artifact.type === name) === true;
const NOTHING_YET_WHILE_WAITING = "None yet. This task has not started.";
const iconProps = { size: 16, strokeWidth: 1.7, "aria-hidden": true } as const;

/**
 * What the session page keeps beside the stream, Cursor style: a short list (Plan, Changes, Checks, Pull request, Activity, People) whose items open their
 * panel next to the agent's work, and the full task page one link away. Plan, Checks and People read the same documents the full task page reads (the session read of a
 * task does not carry them); a part with nothing yet says so in its panel.
 */
export const RAIL_PANELS = [
 { id: "requirements", label: "Requirements", served: (view: View) => hasDocument(view, "requirements"), empty: "", hiddenUntilServed: true },
 { id: "design", label: "Design", served: (view: View) => served("design", view) || hasDocument(view, "design"), empty: "", hiddenUntilServed: true },
 { id: "plan", label: "Plan", served: (view: View) => !waitingInLine(view) && (!madeNothing(view) || view.task?.workflow?.planContent !== undefined), empty: "Nothing was made before the task stopped." },
 { id: "changes", label: "Changes", served: (view: View) => !waitingInLine(view) && !madeNothing(view), empty: "Nothing was made before the task stopped." },
 { id: "checks", label: "Checks", served: (view: View) => !waitingInLine(view) && !madeNothing(view), empty: "Nothing was made before the task stopped." },
 { id: "pull-request", label: "Pull request", served: (view: View) => !waitingInLine(view) && served("pull-request", view), empty: "No pull request yet. Rovara opens one once the checks pass." },
 { id: "activity", label: "Activity", served: () => true, empty: "" },
 { id: "people", label: "People", served: () => true, empty: "" },
] as const;
export type RailPanel = (typeof RAIL_PANELS)[number]["id"];

/** The open panel is the address's hash (`#changes`), so the back button closes it and a link can open it. */
export function useRailPanel(): [RailPanel | undefined, (next: RailPanel | undefined) => void] {
 const location = useLocation(), navigate = useNavigate();
 const open = RAIL_PANELS.find(panel => "#" + panel.id === location.hash)?.id;
 const set = (next: RailPanel | undefined) => { void navigate({ pathname: location.pathname, search: location.search, hash: next === undefined ? "" : "#" + next }, { preventScrollReset: true }); };
 return [open, set];
}

export function SessionRail({ session, task, activity, detailsHref, open, onOpen, steers }: { steers?: SteerLookup | undefined; session: ReadSession; task: ReadTask | undefined; activity: ReturnType<typeof useSessionActivity>; detailsHref: string; open: RailPanel | undefined; onOpen: (panel: RailPanel | undefined) => void }) {
 const view = { session, task }, heading = useRef<HTMLHeadingElement>(null), last = useRef<RailPanel | undefined>(undefined);
 const panels = RAIL_PANELS.filter(panel => !("hiddenUntilServed" in panel) || panel.served(view));
 useEffect(() => {
  if (open !== undefined) heading.current?.focus();
  else if (last.current !== undefined) document.querySelector<HTMLElement>(`[data-rail-item="${last.current}"]`)?.focus();
  last.current = open;
 }, [open]);
 const where = session.project === undefined || session.project === "" ? undefined : "On " + session.project;
 const current = panels.find(panel => panel.id === open);
 return <Paper component="aside" withBorder className="rv-stream-rail" aria-label="About this session" data-open={current?.id}>
  {where !== undefined && <p className="rv-rail-where" title={visibleText(where)}><VisibleText text={where} /></p>}
  <ul className="rv-rail-list">
   {panels.map(panel => {
    const Icon = icons[panel.id], active = current?.id === panel.id;
    return <li key={panel.id}><NavLink component="button" type="button" data-rail-item={panel.id} active={active} title={panel.label + (panel.served(view) ? "" : ", none")}
     aria-expanded={active} aria-controls={active ? "rv-rail-panel" : undefined}
     className={panel.served(view) ? "" : "rv-rail-unserved"} label={panel.label} leftSection={<Icon {...iconProps} />} {...(panel.served(view) ? {} : { rightSection: <Text size="xs" c="dimmed" data-testid="rail-none">none</Text> })}
     onClick={() => onOpen(active ? undefined : panel.id)} /></li>;
   })}
   <li><NavLink component={Link} to={detailsHref} data-testid="session-details-link" label="Full task page" leftSection={<ArrowUpRight {...iconProps} />} /></li>
  </ul>
  {current !== undefined && <section className="rv-rail-panel" id="rv-rail-panel" aria-labelledby="rv-rail-panel-heading">
   <header>
    <h2 id="rv-rail-panel-heading" ref={heading} tabIndex={-1}>{current.label}</h2>
    <ActionIcon type="button" size="sm" variant="subtle" aria-label={"Close " + current.label} onClick={() => onOpen(undefined)}><X {...iconProps} /></ActionIcon>
   </header>
   <div className="rv-rail-panel-body">{panelBody(current.id, session, task, activity, steers, current.served(view) ? undefined : waitingInLine(view) ? NOTHING_YET_WHILE_WAITING : current.empty, detailsHref)}</div>
  </section>}
 </Paper>;
}

function panelBody(id: RailPanel, session: ReadSession, task: ReadTask | undefined, activity: ReturnType<typeof useSessionActivity>, steers: SteerLookup | undefined, empty: string | undefined, taskHref: string): ReactNode {
 if (id === "activity") return <RailActivity activity={activity} steers={steers} />;
 if (id === "people") return <RailPeople key={session.sessionId} session={session} />;
 // The task's id, from the strict reader or, when that one refuses the task, from the tolerant one the full task page uses.
 const taskId = task?.taskId ?? (session.body.kind === "task" ? readTask(session.body.task)?.taskId : undefined);
 if (id === "changes") return <RailChanges session={session} task={task} activity={activity.items} />;
 if (empty !== undefined) return <Text size="sm" c="dimmed">{empty}</Text>;
 if (taskId === undefined) return <Text size="sm" c="dimmed">Nothing to show yet.</Text>;
 const canComment = session.you.actions.includes("comment");
 if (id === "plan") return <RailPlan taskId={taskId} stage={task?.workflow?.stage} items={activity.items} canComment={canComment} taskHref={taskHref} />;
 if (id === "requirements") return <RailDocument taskId={taskId} name="requirements" canComment={canComment} taskHref={taskHref} />;
 // The approved design, then the reviewers' read of it when the task has one.
 if (id === "design") return <Stack gap="md"><RailDocument taskId={taskId} name="design" canComment={canComment} taskHref={taskHref} />{task?.workflow?.designReview !== undefined && <section aria-label="Design review"><Text size="sm" fw={600}>Design review</Text><DesignTab task={task} /></section>}</Stack>;
 if (id === "checks") return <RailChecks taskId={taskId} />;
 if (task === undefined) return <Text size="sm" c="dimmed">Nothing to show yet.</Text>;
 return <PullRequestTab task={task} />;
}
