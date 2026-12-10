// What the sidebar draws while its own code loads (the Sidebar is its own chunk): the same daily places and the person's projects, from the nav already read, so the page never
// shows an empty column. Plain links only; counts, the Inbox badge and the account menu arrive with the full sidebar.
import { NavLink } from "react-router";
import { NavLink as MantineNavLink, Stack } from "@mantine/core";
import { FolderGit2, House, ListTodo } from "lucide-react";
import type { ReadAppNav } from "@agentx/contracts/web";
import { paths } from "../paths.js";
import { VisibleText } from "../design/VisibleText.js";

const iconProps = { size: 16, strokeWidth: 1.7, "aria-hidden": true } as const;

export function SidebarFallback({ nav, collapsed = false }: { nav: ReadAppNav; collapsed?: boolean }) {
 const primary = [{ name: "Today", to: paths.home, icon: House }, { name: "Tasks", to: paths.live, icon: ListTodo }];
 return <Stack component="nav" aria-label={collapsed ? "Workspace shortcuts, loading" : "Workspace, loading"} aria-busy="true" gap={3} data-testid="sidebar-fallback" p={collapsed ? 0 : "xs"}>
  {primary.map(item => <MantineNavLink key={item.to} component={NavLink} to={item.to} end={item.to === paths.home} label={collapsed ? undefined : item.name} aria-label={item.name} leftSection={<item.icon {...iconProps} />} />)}
  {!collapsed && nav.projects.map(project => <MantineNavLink key={project.name} component={NavLink} to={paths.project(project.name)} leftSection={<FolderGit2 {...iconProps} />} label={<VisibleText text={project.name} />} />)}
 </Stack>;
}
