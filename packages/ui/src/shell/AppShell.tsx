import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useMatches } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { AppNavReaderSchema } from "@agentx/contracts/web";
import { createApiClient } from "../api/client.js";
import { useAppHost, type AppHost } from "../host.js";
import { Button } from "../design/Button.js";
import { Dialog } from "../design/Dialog.js";
import { Skeleton } from "../design/Skeleton.js";
import { VisibleText } from "../design/VisibleText.js";
const Sidebar = lazy(async () => ({ default: (await import("./Sidebar.js")).Sidebar }));
import { TrialBanner } from "./TrialBanner.js";
import { NamePrompt } from "./NamePrompt.js";
// Guided onboarding PR 13: the admins' "connection needs attention" banner, its own chunk. Web app only (Connections lives in the web admin area), and not inside
// the admin area, where Company settings, Connections already shows the same state.
const IntegrationBanner = lazy(async () => ({ default: (await import("../screens/connect/integration-notices.js")).IntegrationBanner }));
import { PageError } from "./ErrorBoundary.js";
/** This browser remembers whether the person collapsed the sidebar. */
export const SIDEBAR_STORAGE_KEY = "rovara.sidebar";
function storedCollapsed(host: AppHost): boolean { try { return host.storage.get(SIDEBAR_STORAGE_KEY) === "collapsed"; } catch { return false; } }
function PanelIcon() { return <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="2" y="3" width="12" height="10" rx="2" /><path d="M6 3v10" /></svg>; }
export function AppShell() {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]), location = useLocation(), main = useRef<HTMLElement>(null);
 const [menu, setMenu] = useState(false), bleed = useMatches().some(match => (match.handle as { bleed?: boolean } | undefined)?.bleed === true);
 const [collapsed, setCollapsedState] = useState(() => storedCollapsed(host)), toggle = useRef<HTMLButtonElement>(null);
 const nav = useQuery({ queryKey: ["nav"], queryFn: () => api.get("/v1/app/nav", AppNavReaderSchema) });
 const ready = nav.data !== undefined;
 const sheet = location.pathname === "/app/design-system";
 useEffect(() => { main.current?.querySelector<HTMLElement>("h1")?.focus(); }, [location.pathname, ready]);
 function setCollapsed(next: boolean) {
  setCollapsedState(next);try { host.storage.set(SIDEBAR_STORAGE_KEY, next ? "collapsed" : "open"); } catch { /* A blocked store does not prevent collapsing the sidebar. */ }
  // The button that was pressed goes away with the sidebar (or comes back with it); focus follows to its twin.
  requestAnimationFrame(() => toggle.current?.focus());
 }
 if (nav.isPending) return <Skeleton label="Loading workspace" />;
 if (nav.data === undefined) return <PageError error={nav.error} reload={() => host.navigate(host.currentPath())} />;
 return <div className={`rv-app-shell${sheet ? " rv-shell-sheet" : ""}`} data-sidebar={collapsed ? "collapsed" : "open"}><a className="rv-skip-link" href="#main">Skip to main content</a>
  {/* Phones and narrow windows: a slim bar with the workspace menu. Wide screens have no top bar; the sidebar carries the name and the account. */}
  <header className="rv-shell-header"><span className="rv-wordmark"><i aria-hidden="true" />Rovara</span><Dialog title="Workspace" className="rv-workspace-menu" open={menu} onOpenChange={setMenu} trigger={<Button className="rv-mobile-menu" aria-label="Open workspace menu">Menu</Button>}>{menu && <Suspense fallback={<Skeleton label="Loading workspace menu" />}><Sidebar nav={nav.data} onNavigate={() => setMenu(false)} /></Suspense>}</Dialog></header>
  {!collapsed && <aside className="rv-shell-sidebar"><div className="rv-sidebar-top"><span className="rv-wordmark"><i aria-hidden="true" />Rovara</span><button type="button" ref={toggle} className="rv-sidebar-toggle" aria-label="Collapse sidebar" title="Collapse sidebar" aria-expanded="true" onClick={() => setCollapsed(true)}><PanelIcon /></button></div><p className="rv-sidebar-org"><VisibleText text={nav.data.org.name} /></p><Suspense fallback={null}><Sidebar nav={nav.data} /></Suspense></aside>}
  {collapsed && <aside className="rv-shell-sidebar rv-shell-rail"><button type="button" ref={toggle} className="rv-sidebar-toggle" aria-label="Expand sidebar" title="Expand sidebar" aria-expanded="false" onClick={() => setCollapsed(false)}><PanelIcon /></button><Suspense fallback={null}><Sidebar nav={nav.data} collapsed /></Suspense></aside>}
  <main id="main" ref={main} tabIndex={-1} className="rv-shell-main" {...(bleed ? { "data-bleed": "true" } : {})}><NamePrompt me={nav.data.me} /><TrialBanner state={nav.data.org.trial?.state} /><Suspense fallback={null}><IntegrationBanner admin={host.kind === "web" && !location.pathname.startsWith("/app/admin") && (nav.data.me.orgRole === "owner" || nav.data.me.orgRole === "admin")} /></Suspense><Outlet /></main></div>;
}
