import { ActionIcon, NavLink, Paper } from "@mantine/core";
import { Activity, ArrowUpRight, CircleCheck, Files, FileText, GitPullRequest, Pencil, Users, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { VisibleText } from "../../../design/VisibleText.js";
import type { ReadSession } from "../SessionHeader.js";
import { SESSION_TABS } from "../Workspace.js";
import { PlanTab } from "../PlanTab.js";
import { DesignTab } from "../DesignTab.js";
import { EvidenceTab } from "../EvidenceTab.js";
import { ChangesTab } from "../ChangesTab.js";
import { PullRequestTab } from "../PullRequestTab.js";
import { ActivityPanel } from "../ActivityPanel.js";
import { PeoplePanel } from "../PeoplePanel.js";
import type { ReadTask } from "../workspace-types.js";

type View = { session: ReadSession; task: ReadTask | undefined };
type TabValue = (typeof SESSION_TABS)[number]["value"];
const served = (value: TabValue, view: View) => SESSION_TABS.find(tab => tab.value === value)?.available(view) ?? false;
const icons = { plan: FileText, design: Pencil, changes: Files, checks: CircleCheck, "pull-request": GitPullRequest, activity: Activity, people: Users } as const;
const iconProps = { size: 16, strokeWidth: 1.7, "aria-hidden": true } as const;

/**
 * What the session page keeps beside the stream, Cursor style: a short list (Plan, Changes, Checks, Pull request, Activity, People) whose items open their
 * panel next to the agent's work, and the full task page one link away. Each panel is the full task page's own reader; a part Code has not served yet says so.
 */
export const RAIL_PANELS = [
 { id: "plan", label: "Plan", served: (view: View) => served("plan", view), empty: "No plan yet. It appears once Rovara writes one." },
 { id: "design", label: "Design", served: (view: View) => served("design", view), empty: "", hiddenUntilServed: true },
 { id: "changes", label: "Changes", served: (view: View) => served("changes", view), empty: "No changes yet." },
 { id: "checks", label: "Checks", served: (view: View) => served("tests", view), empty: "No checks have run yet." },
 { id: "pull-request", label: "Pull request", served: (view: View) => served("pull-request", view), empty: "No pull request yet. Rovara opens one once the checks pass." },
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

export function SessionRail({ session, task, detailsHref, open, onOpen }: { session: ReadSession; task: ReadTask | undefined; detailsHref: string; open: RailPanel | undefined; onOpen: (panel: RailPanel | undefined) => void }) {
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
  {where !== undefined && <p className="rv-rail-where"><VisibleText text={where} /></p>}
  <ul className="rv-rail-list">
   {panels.map(panel => {
    const Icon = icons[panel.id], active = current?.id === panel.id;
    return <li key={panel.id}><NavLink component="button" type="button" data-rail-item={panel.id} active={active}
     aria-expanded={active} aria-controls={active ? "rv-rail-panel" : undefined}
     className={panel.served(view) ? "" : "rv-rail-unserved"} label={panel.label} leftSection={<Icon {...iconProps} />}
     onClick={() => onOpen(active ? undefined : panel.id)} /></li>;
   })}
   <li><NavLink component={Link} to={detailsHref} data-testid="session-details-link" label="Full task page" leftSection={<ArrowUpRight {...iconProps} />} /></li>
  </ul>
  {current !== undefined && <section className="rv-rail-panel" id="rv-rail-panel" aria-labelledby="rv-rail-panel-heading">
   <header>
    <h2 id="rv-rail-panel-heading" ref={heading} tabIndex={-1}>{current.label}</h2>
    <ActionIcon type="button" size="sm" variant="subtle" aria-label={"Close " + current.label} onClick={() => onOpen(undefined)}><X {...iconProps} /></ActionIcon>
   </header>
   <div className="rv-rail-panel-body">{panelBody(current.id, session, task, current.served(view) ? undefined : current.empty)}</div>
  </section>}
 </Paper>;
}

function panelBody(id: RailPanel, session: ReadSession, task: ReadTask | undefined, empty: string | undefined): ReactNode {
 if (id === "activity") return <ActivityPanel key={"activity-" + session.sessionId} id={session.sessionId} />;
 if (id === "people") return <PeoplePanel key={session.sessionId} id={session.sessionId} />;
 if (empty !== undefined || task === undefined) return <p className="rv-muted">{empty ?? "Nothing to show yet."}</p>;
 if (id === "plan") return <PlanTab session={session} task={task} />;
 if (id === "design") return <DesignTab task={task} />;
 if (id === "changes") return <ChangesTab session={session} task={task} />;
 if (id === "checks") return <EvidenceTab task={task} sessionId={session.sessionId} />;
 return <PullRequestTab task={task} />;
}
