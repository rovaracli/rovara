import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useMatch, useMatches } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { AppNavReaderSchema } from "@agentx/contracts/web";
import { ActionIcon, Box, Container, Flex, Group, Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { createApiClient } from "../api/client.js";
import { useAppHost, type AppHost } from "../host.js";
import { Button } from "../design/Button.js";
import { Dialog } from "../design/Dialog.js";
import { MantineDesktopArea } from "../design/MantineDesktopArea.js";
import { Skeleton } from "../design/Skeleton.js";
import { VisibleText } from "../design/VisibleText.js";
const Sidebar = lazy(async () => ({ default: (await import("./Sidebar.js")).Sidebar }));
import { NewSessionLink } from "./NewSessionLink.js";
import { SidebarFallback } from "./SidebarFallback.js";
import { TodayAttentionEffects } from "./TodayAttentionEffects.js";
import { TrialBanner } from "./TrialBanner.js";
import { AllowanceBanner } from "./AllowanceBanner.js";
import { NamePrompt } from "./NamePrompt.js";
import { EnvironmentPill } from "./EnvironmentPill.js";
import { SCROLL_STORAGE_KEY, SessionEnded } from "./SessionEnded.js";
// Guided onboarding PR 13: the admins' "connections need your action" banner, its own chunk, on every page (the admin area too: the owner should not have to find it). Web app only (Connections lives in
// the web admin area). It reads the same connection state as Company settings, Connections.
const IntegrationBanner = lazy(async () => ({ default: (await import("../screens/connect/integration-notices.js")).IntegrationBanner }));
// Batch 1205E: the short notice after coming back from Slack or Linear (re-approved, reconnected, or why not), on whatever page the person was on. Its own chunk.
const ConnectReturnNotice = lazy(async () => ({ default: (await import("../screens/connect/return-notice.js")).ConnectReturnNotice }));
import { ErrorBoundary, PageError } from "./ErrorBoundary.js";
/** This browser remembers whether the person collapsed the sidebar. */
export const SIDEBAR_STORAGE_KEY = "rovara.sidebar";
function storedCollapsed(host: AppHost): boolean { try { return host.storage.get(SIDEBAR_STORAGE_KEY) === "collapsed"; } catch { return false; } }
export function AppShell() {
 const location = useLocation();
 // The sign-in ended bar sits above the whole shell (sidebar included); the page address tells it whether the page shows money or secrets.
 return <MantineDesktopArea><SessionEnded path={location.pathname + location.search}><WorkspaceShell /></SessionEnded></MantineDesktopArea>;
}

function WorkspaceShell() {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]), location = useLocation(), main = useRef<HTMLElement>(null);
 const project = useMatch("/app/projects/:name/*")?.params.name;
 const [menu, setMenu] = useState(false), bleed = useMatches().some(match => (match.handle as { bleed?: boolean } | undefined)?.bleed === true);
 const [collapsed, setCollapsedState] = useState(() => storedCollapsed(host)), toggle = useRef<HTMLButtonElement>(null);
 const nav = useQuery({ queryKey: ["nav"], queryFn: () => api.get("/v1/app/nav", AppNavReaderSchema) });
 const ready = nav.data !== undefined;
 const wide = useMediaQuery("(min-width: 1024px)", true, { getInitialValueInEffect: false });
 const desktop = wide;
 useEffect(() => {
  const target = main.current?.querySelector<HTMLElement>("[data-page-focus]") ?? main.current?.querySelector<HTMLElement>("h1");
  target?.focus();
 }, [location.pathname, ready]);
 // Back from "Sign in on this page" (the sign-in ended): the page is where it was, scrolled to the same place, once.
 useEffect(() => {
  if (!ready) return;
  try {
   const kept = host.storage.get(SCROLL_STORAGE_KEY);
   if (kept === undefined || kept === "") return;
   host.storage.set(SCROLL_STORAGE_KEY, "");
   const place = JSON.parse(kept) as { path?: unknown; top?: unknown };
   if (place.path === host.currentPath() && typeof place.top === "number") window.scrollTo(0, place.top);
  } catch { /* A blocked store or a garbled value only loses the scroll place. */ }
 }, [host, ready]);
 function setCollapsed(next: boolean) {
  setCollapsedState(next);try { host.storage.set(SIDEBAR_STORAGE_KEY, next ? "collapsed" : "open"); } catch { /* A blocked store does not prevent collapsing the sidebar. */ }
  // The button that was pressed goes away with the sidebar (or comes back with it); focus follows to its twin.
  requestAnimationFrame(() => toggle.current?.focus());
 }
 if (nav.isPending) return <Skeleton label="Loading workspace" />;
 if (nav.data === undefined) return <PageError error={nav.error} reload={() => host.navigate(host.currentPath())} />;
 const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";
 return <Flex direction={desktop ? "row" : "column"} mih="100dvh" bg="var(--rv-bg)" c="var(--rv-text)" className="rv-app-shell"
  data-sidebar={collapsed ? "collapsed" : "open"} data-mobile={!desktop}>
  <a className="rv-skip-link" href="#main">Skip to main content</a>
  <Group component="header" className="rv-shell-header" display={desktop ? "none" : undefined} h={52} px="md" justify="space-between" bg="var(--rv-bg-raised)">
   <Group gap="xs" wrap="nowrap"><span className="rv-wordmark"><i aria-hidden="true" />Rovara</span><EnvironmentPill /></Group>
   {!desktop && <Group gap="xs" wrap="nowrap">
    <NewSessionLink project={project} />
    <Dialog title="Workspace" className="rv-workspace-menu" open={menu} onOpenChange={setMenu} trigger={<Button aria-label="Open workspace menu" data-sign-in-ended="allow">Menu</Button>}>
     {menu && <Suspense fallback={<Skeleton label="Loading workspace menu" />}><Sidebar nav={nav.data} onNavigate={() => setMenu(false)} /></Suspense>}
    </Dialog>
   </Group>}
  </Group>
  {desktop && <Stack component="aside" className="rv-shell-sidebar" pos="sticky" top={0} h="100dvh" w={collapsed ? 56 : 240}
   gap={collapsed ? "md" : "sm"} px={collapsed ? 0 : "sm"} py="md" flex="0 0 auto" align={collapsed ? "center" : "stretch"} bg="var(--rv-bg-raised)">
   <Group wrap="nowrap" justify={collapsed ? "center" : "space-between"} px={collapsed ? 0 : "xs"}>
    {!collapsed && <Group gap="xs" wrap="nowrap"><span className="rv-wordmark"><i aria-hidden="true" />Rovara</span><EnvironmentPill /></Group>}
    <ActionIcon ref={toggle} variant="subtle" color="gray" size={32} aria-label={toggleLabel} title={toggleLabel}
     aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen size={17} aria-hidden="true" /> : <PanelLeftClose size={17} aria-hidden="true" />}</ActionIcon>
   </Group>
   {collapsed && <EnvironmentPill compact />}
   {collapsed && <NewSessionLink project={project} />}
   {!collapsed && <Text size="sm" c="var(--rv-text-muted)" truncate px="xs" mb="sm"><VisibleText text={nav.data.org.name} /></Text>}
   <Suspense fallback={<SidebarFallback nav={nav.data} collapsed={collapsed} />}><Sidebar nav={nav.data} collapsed={collapsed} currentProject={project} /></Suspense>
  </Stack>}
  {host.kind === "web" && <TodayAttentionEffects nav={nav.data} />}
  <Box component="main" id="main" ref={main} tabIndex={-1} className="rv-shell-main" miw={0} flex={1} data-bleed={bleed || undefined}>
   <Container size={1360} fluid={bleed} px={bleed ? 0 : desktop ? "var(--rv-page-gutter)" : "md"} py={bleed ? 0 : desktop ? "xl" : "lg"}>
    <NamePrompt me={nav.data.me} /><TrialBanner state={nav.data.org.trial?.state} />
    {host.kind === "web" && <AllowanceBanner get={(path, reader) => api.get(path, reader)} admin={nav.data.me.orgRole === "owner" || nav.data.me.orgRole === "admin"} />}
    <Suspense fallback={null}><ConnectReturnNotice admin={host.kind === "web" && (nav.data.me.orgRole === "owner" || nav.data.me.orgRole === "admin")} /></Suspense>
    <Suspense fallback={null}><IntegrationBanner admin={host.kind === "web" && (nav.data.me.orgRole === "owner" || nav.data.me.orgRole === "admin")} /></Suspense>
    {/* A page that cannot be drawn keeps the bar and the sidebar: the sign-in ended bar must be on every page, also one whose read just failed. */}
    <ErrorBoundary resetKey={location.pathname} reload={() => host.navigate(host.currentPath())}><Outlet /></ErrorBoundary>
   </Container>
  </Box>
 </Flex>;
}
