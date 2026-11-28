import { useId } from "react";
import { NavLink } from "react-router";
import { ActionIcon, Badge, Group, NavLink as MantineNavLink, ScrollArea, Stack, Text } from "@mantine/core";
import { FolderGit2, FolderPlus, House, Inbox, ListTodo, Workflow } from "lucide-react";
import type { ReadAppNav } from "@agentx/contracts/web";
import { paths } from "../paths.js";
import { MantineAppearance } from "../design/MantineAppearance.js";
import { VisibleText } from "../design/VisibleText.js";
import { StatusDot, ToneDot } from "../design/StatusDot.js";
import { useInboxBadge } from "../api/inbox.js";
import { useWorkTasks, workRow } from "../api/work-read.js";
import { AGENT_DIRECTORY_OFFERED } from "./agent-directory-gate.js";
import { AccountMenu } from "./AccountMenu.js";
import { NewSessionLink } from "./NewSessionLink.js";

type SidebarProps = { nav: ReadAppNav; onNavigate?: () => void; agentDirectoryOffered?: boolean; collapsed?: boolean; currentProject?: string | undefined };
const iconProps = { size: 16, strokeWidth: 1.7, "aria-hidden": true } as const;

export function Sidebar(props: SidebarProps) {
 return <MantineAppearance><WorkspaceNavigation {...props} /></MantineAppearance>;
}

function WorkspaceNavigation({ nav, onNavigate, agentDirectoryOffered = AGENT_DIRECTORY_OFFERED, collapsed = false, currentProject }: SidebarProps) {
 const projectsHeading = useId(), workHeading = useId(), sharedHeading = useId(), inbox = useInboxBadge();
 const unread = inbox.data?.unread ?? 0;
 const navigateProps = onNavigate === undefined ? {} : { onClick: onNavigate };
 const primary = [
  { name: "Home", label: `Home, ${nav.homeCount} waiting`, to: paths.home, icon: House, count: nav.homeCount },
  { name: "Work", label: "Work", to: paths.live, icon: ListTodo, count: 0 },
  ...(inbox.data?.available === true ? [{ name: "Inbox", label: `Inbox, ${unread} unread`, to: paths.inbox, icon: Inbox, count: unread }] : []),
 ];
 if (collapsed) return <Stack component="nav" aria-label="Workspace shortcuts" gap={4} className="rv-sidebar-shortcuts">
  {primary.map(item => <ActionIcon key={item.to} component={NavLink} to={item.to} end={item.to === paths.home} size={36}
   variant="subtle" aria-label={item.label} title={item.label} {...navigateProps}><item.icon {...iconProps} /></ActionIcon>)}
 </Stack>;
 const shared = nav.shared.agents.length + nav.shared.sessions.length > 0;
 return <Stack component="nav" aria-label="Workspace" className="rv-sidebar-nav" gap="sm" mih={0} flex={1}>
  <ScrollArea type="auto" scrollbars="y" flex="1 1 auto" mih={0} overscrollBehavior="contain">
   <Stack gap="md">
    <Stack gap={3} className="rv-sidebar-primary">
     {primary.map(item => <MantineNavLink key={item.to} component={NavLink} to={item.to} end={item.to === paths.home}
      aria-label={item.label} label={item.name} leftSection={<item.icon {...iconProps} />} {...navigateProps}
      rightSection={item.count > 0 || item.name === "Inbox" ? <Badge className="rv-nav-count" variant="light" size="sm"
       aria-hidden="true" {...(item.name === "Inbox" ? { "data-testid": "inbox-badge" } : {})} hidden={item.count === 0}>{item.count || ""}</Badge> : undefined} />)}
    </Stack>
    <Stack component="section" aria-labelledby={projectsHeading} gap={4}>
     <Group px="xs" mih={26} justify="space-between" wrap="nowrap">
      <Text component="h2" id={projectsHeading} fz="sm" c="var(--rv-text-muted)" fw={600}>Projects</Text>
      <ActionIcon component={NavLink} to={paths.onboard} {...navigateProps} variant="subtle" size={26}
       className="rv-sidebar-add" aria-label="Onboard a project" title="Onboard a project"><FolderPlus {...iconProps} /></ActionIcon>
     </Group>
     <div>
      {nav.projects.map(project => <div key={project.name} className="rv-nav-project">
       <MantineNavLink component={NavLink} to={paths.project(project.name)} {...navigateProps} leftSection={<FolderGit2 {...iconProps} />}
        label={<VisibleText text={project.name} />} />
       {project.agents.map(agent => <MantineNavLink key={agent.agentId} component={NavLink} to={paths.agent(agent.agentId)}
        className="rv-nav-agent" {...navigateProps} label={<VisibleText text={agent.name} />} leftSection={<Workflow {...iconProps} />}
        description={agent.running > 0 || agent.needsYou > 0 ? <span className="rv-nav-agent-status">
         {agent.running > 0 && <StatusDot status="running" words={`${agent.running} running`} />}
         {agent.needsYou > 0 && <StatusDot status="needs_person" words={`${agent.needsYou} needs you`} />}
        </span> : undefined} />)}
      </div>)}
      {nav.projects.length === 0 && <Text size="sm" className="rv-nav-hint">No projects yet.</Text>}
     </div>
    </Stack>
    <Stack component="section" aria-labelledby={workHeading} gap={4}>
     <Group px="xs" justify="space-between" wrap="nowrap">
      <Text component="h2" id={workHeading} fz="sm" c="var(--rv-text-muted)" fw={600}>Workspace</Text>
      {onNavigate === undefined && <NewSessionLink project={currentProject} size={26} />}
     </Group>
     <ActiveWork onNavigate={onNavigate} />
    </Stack>
    {shared && <Stack component="section" aria-labelledby={sharedHeading} gap={4}>
     <Text component="h2" id={sharedHeading} px="xs" fz="sm" c="var(--rv-text-muted)" fw={600}>Shared with me</Text>
     <div>
      {nav.shared.agents.map(agent => <MantineNavLink key={agent.agentId} component={NavLink} to={paths.agent(agent.agentId)}
       {...navigateProps} label={<VisibleText text={agent.name} />} />)}
      {nav.shared.sessions.map(session => <MantineNavLink key={session.sessionId} component={NavLink} to={paths.session(session.sessionId)}
       {...navigateProps} label={<VisibleText text={session.title} />} />)}
     </div>
    </Stack>}
   </Stack>
  </ScrollArea>
  <AccountMenu nav={nav} onNavigate={onNavigate} agentDirectoryOffered={agentDirectoryOffered} />
 </Stack>;
}

function ActiveWork({ onNavigate }: { onNavigate: (() => void) | undefined }) {
 const tasks = useWorkTasks();
 const navigateProps = onNavigate === undefined ? {} : { onClick: onNavigate };
 if (tasks.data === undefined) return null;
 const now = new Date();
 const rows = tasks.data.map(task => workRow(task, undefined, now)).filter(row => row.group !== "done" && row.group !== "stopped")
  .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
 if (rows.length === 0) return <Text size="sm" className="rv-nav-hint">Nothing active.</Text>;
 return <div className="rv-sidebar-work-list">
  {rows.map(row => <MantineNavLink key={row.id} component={NavLink} to={paths.session(row.task.sessionId ?? row.id)}
   {...navigateProps} className="rv-nav-task" leftSection={<ToneDot tone={row.tone} words={row.line} />}
   label={<span className="rv-nav-task-title"><VisibleText text={row.title} /></span>}
   rightSection={<span className="rv-nav-task-age" aria-hidden="true">{row.age}</span>} />)}
 </div>;
}
