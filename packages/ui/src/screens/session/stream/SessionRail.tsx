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
const ICON: Record<string, ReactNode> = {
 plan: <><path d="M4 2h6l3 3v9H4z" /><path d="M10 2v3h3M6 8h5M6 11h5" /></>,
 design: <><path d="M3 13l2.5-.5L13 5l-2-2-7.5 7.5z" /><path d="M9.5 4.5l2 2" /></>,
 changes: <path d="M8 3v6M5 6h6M5 13h6" />,
 checks: <><circle cx="8" cy="8" r="5.5" /><path d="m5.5 8 1.8 1.8L10.8 6.3" /></>,
 "pull-request": <><circle cx="4.5" cy="3.5" r="1.5" /><circle cx="4.5" cy="12.5" r="1.5" /><circle cx="11.5" cy="12.5" r="1.5" /><path d="M4.5 5v6M11.5 11V6.5a2 2 0 0 0-2-2H7" /></>,
 activity: <path d="M2 8h3l1.5-4 3 8L11 8h3" />,
 people: <><circle cx="8" cy="5.5" r="2.5" /><path d="M3 14c.5-3 2.5-4.5 5-4.5s4.5 1.5 5 4.5" /></>,
 details: <path d="M6 3h7v7M13 3 5 11M3 6v7h7" />,
};
function Icon({ name }: { name: string }) {
 return <svg className="rv-rail-icon" aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">{ICON[name]}</svg>;
}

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
 return <aside className="rv-stream-rail" aria-label="About this session" data-open={current === undefined ? undefined : current.id}>
  {where !== undefined && <p className="rv-rail-where"><VisibleText text={where} /></p>}
  <ul className="rv-rail-list">
   {panels.map(panel => <li key={panel.id}><button type="button" data-rail-item={panel.id} aria-expanded={open === panel.id} aria-controls="rv-rail-panel" className={panel.served(view) ? undefined : "rv-rail-unserved"} onClick={() => onOpen(open === panel.id ? undefined : panel.id)}><Icon name={panel.id} />{panel.label}</button></li>)}
   <li><Link to={detailsHref} data-testid="session-details-link"><Icon name="details" />Full task page</Link></li>
  </ul>
  {current !== undefined && <section className="rv-rail-panel" id="rv-rail-panel" aria-labelledby="rv-rail-panel-heading">
   <header><h2 id="rv-rail-panel-heading" ref={heading} tabIndex={-1}>{current.label}</h2><button type="button" className="rv-rail-close" aria-label={"Close " + current.label} onClick={() => onOpen(undefined)}><svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="m4 4 8 8M12 4l-8 8" /></svg></button></header>
   <div className="rv-rail-panel-body">{panelBody(current.id, session, task, current.served(view) ? undefined : current.empty)}</div>
  </section>}
 </aside>;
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
