import { useId } from "react";
import { NavLink } from "react-router";
import type { ReadAppNav } from "@agentx/contracts/web";
import { paths } from "../paths.js";
import { VisibleText } from "../design/VisibleText.js";
import { StatusDot, ToneDot } from "../design/StatusDot.js";
import { useInboxBadge } from "../api/inbox.js";
import { useWorkTasks, workRow } from "../api/work-read.js";
import { AGENT_DIRECTORY_OFFERED } from "./agent-directory-gate.js";
import { AccountMenu } from "./AccountMenu.js";
/**
 * The workspace sidebar, top to bottom: Home, Work and Inbox; the person's projects (about five rows tall, the rest scroll); their active work, newest first; anything shared
 * with them (only when there is some); and who they are, whose menu holds Settings, the company pages and Log out.
 */
export function Sidebar({ nav, onNavigate, agentDirectoryOffered = AGENT_DIRECTORY_OFFERED }: { nav: ReadAppNav; onNavigate?: () => void; agentDirectoryOffered?: boolean }) {
 const projectsHeading = useId(), workHeading = useId(), sharedHeading = useId(), inbox = useInboxBadge();
 // The inbox link and its count show only when Code has an inbox on this install and has answered; a failed or missing answer is no badge.
 const inboxOn = inbox.data?.available === true, unread = inbox.data?.unread ?? 0;
 const shared = nav.shared.agents.length + nav.shared.sessions.length > 0;
 return <nav aria-label="Workspace" className="rv-sidebar-nav">
  <div className="rv-sidebar-primary"><NavLink to={paths.home} end aria-label={`Home, ${nav.homeCount} waiting`} onClick={onNavigate}>Home<span className="rv-nav-count" aria-hidden="true">{nav.homeCount > 0 ? nav.homeCount : ""}</span></NavLink><NavLink to={paths.live} onClick={onNavigate}>Work</NavLink>{inboxOn && <NavLink to={paths.inbox} aria-label={`Inbox, ${unread} unread`} onClick={onNavigate}>Inbox<span className="rv-nav-count" aria-hidden="true" data-testid="inbox-badge">{unread > 0 ? unread : ""}</span></NavLink>}</div>
  <section aria-labelledby={projectsHeading} className="rv-sidebar-projects"><div className="rv-sidebar-heading"><h2 id={projectsHeading}>Projects</h2><NavLink to={paths.onboard} onClick={onNavigate} className="rv-sidebar-add" aria-label="Onboard a project" title="Onboard a project"><svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg></NavLink></div>
   <div className="rv-sidebar-scroll rv-sidebar-projects-list">{nav.projects.map(project => <div key={project.name} className="rv-nav-project"><NavLink to={paths.project(project.name)} onClick={onNavigate}><VisibleText text={project.name} /></NavLink>{project.agents.map(agent => <NavLink key={agent.agentId} to={paths.agent(agent.agentId)} className="rv-nav-agent" onClick={onNavigate}><span><VisibleText text={agent.name} /></span><span className="rv-nav-agent-status">{agent.running > 0 && <StatusDot status="running" words={`${agent.running} running`} />}{agent.needsYou > 0 && <StatusDot status="needs_person" words={`${agent.needsYou} needs you`} />}</span></NavLink>)}</div>)}{nav.projects.length === 0 && <p className="rv-nav-hint">No projects yet.</p>}</div></section>
  <section aria-labelledby={workHeading} className="rv-sidebar-work"><div className="rv-sidebar-heading"><h2 id={workHeading}>Workspace</h2></div><ActiveWork onNavigate={onNavigate} /></section>
  {shared && <section aria-labelledby={sharedHeading} className="rv-sidebar-shared"><div className="rv-sidebar-heading"><h2 id={sharedHeading}>Shared with me</h2></div><div className="rv-sidebar-scroll">{nav.shared.agents.map(agent => <NavLink key={agent.agentId} to={paths.agent(agent.agentId)} onClick={onNavigate}><VisibleText text={agent.name} /></NavLink>)}{nav.shared.sessions.map(session => <NavLink key={session.sessionId} to={paths.session(session.sessionId)} onClick={onNavigate}><VisibleText text={session.title} /></NavLink>)}</div></section>}
  <AccountMenu nav={nav} onNavigate={onNavigate} agentDirectoryOffered={agentDirectoryOffered} />
 </nav>;
}
/** The person's work that is still going (running, waiting or asking for them), most recently updated first. Finished and long-stopped tasks stay on Work. */
function ActiveWork({ onNavigate }: { onNavigate: (() => void) | undefined }) {
 const tasks = useWorkTasks();
 // Loading, or a Code that does not serve the list: the section stays quiet rather than show a spinner or an error in the sidebar.
 if (tasks.data === undefined) return null;
 const now = new Date(), rows = tasks.data.map(task => workRow(task, undefined, now)).filter(row => row.group !== "done" && row.group !== "stopped").sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
 if (rows.length === 0) return <p className="rv-nav-hint">Nothing active.</p>;
 return <div className="rv-sidebar-scroll rv-sidebar-work-list">{rows.map(row => <NavLink key={row.id} to={paths.session(row.task.sessionId ?? row.id)} onClick={onNavigate} className="rv-nav-task"><ToneDot tone={row.tone} words={row.line} /><span className="rv-nav-task-title"><VisibleText text={row.title} /></span><span className="rv-nav-task-age" aria-hidden="true">{row.age}</span></NavLink>)}</div>;
}
