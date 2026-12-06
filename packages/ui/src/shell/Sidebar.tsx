import { useEffect, useEffectEvent, useId } from "react";
import { NavLink, useMatch } from "react-router";
import { ActionIcon, Badge, Box, Group, NavLink as MantineNavLink, ScrollArea, Skeleton, Stack, Text } from "@mantine/core";
import { FolderGit2, FolderPlus, House, Inbox, ListTodo, Workflow } from "lucide-react";
import type { ReadAppNav } from "@agentx/contracts/web";
import { paths } from "../paths.js";
import { MantineAppearance } from "../design/MantineAppearance.js";
import { VisibleText, visibleText } from "../design/VisibleText.js";
import { StatusDot, ToneDot } from "../design/StatusDot.js";
import { useHome } from "../api/home.js";
import { useAppHost } from "../host.js";
import { useInboxBadge } from "../api/inbox.js";
import { ApiError } from "../api/errors.js";
import { tasksUnread, useNeedsYou } from "../api/needs-you.js";
import { useWorkTasks, workRow } from "../api/work-read.js";
import { homeCountWords, inboxCountWords } from "./count-words.js";
import { AGENT_DIRECTORY_OFFERED } from "./agent-directory-gate.js";
import { AccountMenu } from "./AccountMenu.js";
import { NewSessionLink } from "./NewSessionLink.js";

type SidebarProps = { nav: ReadAppNav; onNavigate?: () => void; agentDirectoryOffered?: boolean; collapsed?: boolean; currentProject?: string | undefined };
/** How often a failed read of the sidebar (the Workspace list, the Home number) is asked for again. */
export const SIDEBAR_RETRY_MS = 10_000;
const iconProps = { size: 16, strokeWidth: 1.7, "aria-hidden": true } as const;

export function Sidebar(props: SidebarProps) {
 return <MantineAppearance><WorkspaceNavigation {...props} /></MantineAppearance>;
}

function WorkspaceNavigation({ nav, onNavigate, agentDirectoryOffered = AGENT_DIRECTORY_OFFERED, collapsed = false, currentProject }: SidebarProps) {
 const projectsHeading = useId(), workHeading = useId(), sharedHeading = useId(), inbox = useInboxBadge(), host = useAppHost(), home = useHome(nav.homeCount === undefined && host.kind === "web");
 // The same count Home and Inbox say (api/needs-you.ts); until its reads settle, Code's own total.
 const { needs, tasks: needTasks, decisions: needDecisions, home: needHome } = useNeedsYou(host.kind === "web"), web = host.kind === "web";
 // The number is shown only once it is known (G1205): a web page whose "Needs you" reads have not settled has no number yet, never a made-up 0. Another host never reads them, so it keeps Code's own total.
 const homeCount: number | undefined = needs?.count ?? (web ? undefined : home.data?.total ?? nav.homeCount ?? 0), homeKnown = homeCount !== undefined, shownHome = homeCount ?? 0;
 const unchecked = tasksUnread(needTasks) || needDecisions.isError || needHome.isError;
 // A failed read is shown as "?" (never a number, never the loading skeleton) and said once per failure in the console, so it is never silent (G1205).
 const failedReads = [needTasks.isError ? "tasks" : "", needDecisions.isError ? "decisions" : "", needHome.isError ? "home" : ""].filter(name => name !== "").join(",");
 useEffect(() => { if (web && failedReads !== "") console.warn("rovara.home_count_unchecked", { reads: failedReads }); }, [web, failedReads]);
 // A read that failed is asked for again by itself (Batch 1205G, gap 21): the Home number and the Workspace list came back only on a reload before.
 const retryNeeds = useEffectEvent((reads: string) => { if (reads.includes("tasks")) void needTasks.refetch(); if (reads.includes("decisions")) void needDecisions.refetch(); if (reads.includes("home")) void needHome.refetch(); });
 useEffect(() => {
  if (!web || failedReads === "") return undefined;
  const timer = setInterval(() => { retryNeeds(failedReads); }, SIDEBAR_RETRY_MS);
  return () => { clearInterval(timer); };
 }, [web, failedReads]);
 const unread = inbox.data?.unread ?? 0;
 // A refusal (signed out, or access to the inbox ended) is an answer, not a passing failure: it never keeps the link.
 const refusedInbox = inbox.error instanceof ApiError && (inbox.error.status === 401 || inbox.error.status === 403);
 const navigateProps = onNavigate === undefined ? {} : { onClick: onNavigate };
 const primary = [
  // The two numbers count different things, and each badge says which in its accessible name, which the page it opens shows as a visible chip (G1204-78, G1204-114): Home, what is waiting for the person's decision or action; Inbox, the updates they have not read.
  { name: "Home", label: !homeKnown ? "Home" : unchecked && shownHome === 0 ? "Home, couldn't check what needs you" : `Home, ${shownHome} waiting`, hint: homeKnown ? homeCountWords(shownHome) : undefined, to: paths.home, icon: House, count: shownHome },
  { name: "Work", label: "Work", hint: undefined, to: paths.live, icon: ListTodo, count: 0 },
  // The link stays while the badge read is on its way and when it failed for a passing reason (a slow or busy Code, as on a task page): only Code saying it has no inbox, or refusing this person, removes it, so the menu does not change under the person's hand (G1204-77).
 ...(inbox.data?.available === true || (inbox.isError && !refusedInbox) || inbox.isLoading ? [{ name: "Inbox", label: inbox.data?.available === true ? `Inbox, ${unread} unread` : "Inbox", hint: inbox.data?.available === true ? inboxCountWords(unread) : undefined, to: paths.inbox, icon: Inbox, count: unread }] : []),
 ];
 if (collapsed) return <Stack component="nav" aria-label="Workspace shortcuts" gap={4}>
  {primary.map(item => <Shortcut key={item.to} to={item.to} label={item.label} icon={item.icon} {...navigateProps} />)}
 </Stack>;
 const shared = nav.shared.agents.length + nav.shared.sessions.length > 0;
 return <Stack component="nav" aria-label="Workspace" className="rv-sidebar-nav" gap="sm" mih={0} flex={1}>
  <ScrollArea type="auto" scrollbars="y" flex="1 1 auto" mih={0} overscrollBehavior="contain">
   <Stack gap="md">
    <Stack gap={3} className="rv-sidebar-primary">
     {primary.map(item => <MantineNavLink key={item.to} component={NavLink} to={item.to} end={item.to === paths.home}
      aria-label={item.label} label={item.name} leftSection={<item.icon {...iconProps} />} {...navigateProps}
      rightSection={item.name === "Home" && !homeKnown ? <Skeleton h={18} w={18} circle aria-hidden="true" data-testid="home-count-loading" /> : item.name === "Home" && unchecked && item.count === 0 ? <Badge variant="light" color="gray" size="sm" role="img" aria-label="Couldn't check what needs you" title="Couldn't check what needs you">?</Badge> : item.count > 0 || item.name === "Inbox" ? <Badge variant="light" size="sm" display={item.count === 0 ? "none" : undefined}
       {...(item.hint === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": item.hint })} {...(item.name === "Inbox" ? { "data-testid": "inbox-badge" } : {})}>{item.count || ""}</Badge> : undefined} />)}
    </Stack>
    <Stack component="section" aria-labelledby={projectsHeading} gap={4}>
     <Group px="xs" mih={26} justify="space-between" wrap="nowrap">
      <Text component="h2" id={projectsHeading} fz="sm" c="var(--rv-text-muted)" fw={600}>Projects</Text>
      <ActionIcon component={NavLink} to={paths.onboard} {...navigateProps} variant="subtle" size={26}
       color="gray" aria-label="Onboard a project" title="Onboard a project"><FolderPlus {...iconProps} /></ActionIcon>
     </Group>
     <div>
      {nav.projects.map(project => <div key={project.name} className="rv-nav-project">
       <MantineNavLink component={NavLink} to={paths.project(project.name)} {...navigateProps} leftSection={<FolderGit2 {...iconProps} />}
        label={<VisibleText text={project.name} />} />
       {project.agents.map(agent => <MantineNavLink key={agent.agentId} component={NavLink} to={paths.agent(agent.agentId)}
        ps="lg" {...navigateProps} label={<VisibleText text={agent.name} />} leftSection={<Workflow {...iconProps} />}
        description={agent.running > 0 || agent.needsYou > 0 ? <Group component="span" gap={8} mt={2}>
         {agent.running > 0 && <StatusDot status="running" words={`${agent.running} running`} />}
         {agent.needsYou > 0 && <StatusDot status="needs_person" words={`${agent.needsYou} needs you`} />}
        </Group> : undefined} />)}
      </div>)}
      {nav.projects.length === 0 && <Text size="sm" c="dimmed" px="xs">No projects yet.</Text>}
     </div>
    </Stack>
    <Stack component="section" aria-labelledby={workHeading} gap={4}>
     <Group px="xs" justify="space-between" wrap="nowrap">
      <Text component="h2" id={workHeading} fz="sm" c="var(--rv-text-muted)" fw={600}>Workspace</Text>
      {onNavigate === undefined && <NewSessionLink project={currentProject} size={30} />}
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

function Shortcut({ to, label, icon: Icon, onClick }: { to: string; label: string; icon: typeof House; onClick?: () => void }) {
 const end = to === paths.home;
 const active = useMatch({ path: to, end }) !== null;
 return <ActionIcon component={NavLink} to={to} end={end} size={36} variant={active ? "light" : "subtle"}
  color={active ? "indigo" : "gray"} aria-label={label} title={label} {...(onClick === undefined ? {} : { onClick })}>
  <Icon {...iconProps} />
 </ActionIcon>;
}

function ActiveWork({ onNavigate }: { onNavigate: (() => void) | undefined }) {
 const tasks = useWorkTasks();
 const navigateProps = onNavigate === undefined ? {} : { onClick: onNavigate };
 // The rows are not known yet: their place is kept, so the menu does not jump when they arrive.
 const { refetch } = tasks, failed = tasks.isError;
 useEffect(() => {
  if (!failed) return undefined;
  const timer = setInterval(() => { void refetch(); }, SIDEBAR_RETRY_MS);
  return () => { clearInterval(timer); };
 }, [failed, refetch]);
 // A list that could not be read says so and is asked for again (it used to draw nothing, an empty Workspace, until a reload).
 if (tasks.data === undefined) return tasks.isLoading ? <Box mih={24} aria-hidden="true" /> : tasks.isError ? <Text size="sm" c="dimmed" px="xs" data-testid="sidebar-work-failed">Couldn't read your tasks. Trying again.</Text> : null;
 const now = new Date();
 const rows = tasks.data.map(task => workRow(task, undefined, now)).filter(row => row.group !== "done" && row.group !== "stopped")
  .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
 if (rows.length === 0) return <Text size="sm" c="dimmed" px="xs">Nothing active.</Text>;
 return <div className="rv-sidebar-work-list">
  {rows.map(row => <MantineNavLink key={row.id} component={NavLink} to={paths.session(row.task.sessionId ?? row.id)}
   {...navigateProps} title={visibleText(row.title)} leftSection={<ToneDot tone={row.tone} words={row.line} />}
   // Two lines, not one: tasks started from the same words share their first letters, and "Append the line "B…" told them apart no better than a number would. The whole title is on hover.
   label={<Text component="span" size="sm" lineClamp={2} className="rv-nav-task-title" style={{ overflowWrap: "anywhere" }}><VisibleText text={row.title} /></Text>}
   rightSection={<Text component="span" size="xs" c="dimmed" aria-hidden="true">{row.age}</Text>} />)}
 </div>;
}
