import { Fragment, useMemo, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router";
import { Avatar, Box, Divider, Menu, NavLink, Stack, Text } from "@mantine/core";
import { ChevronsUpDown } from "lucide-react";
import type { ReadAppNav } from "@agentx/contracts/web";
import { useAppHost } from "../host.js";
import { paths } from "../paths.js";
import { VisibleText, visibleText } from "../design/VisibleText.js";
import { ApiError } from "../api/errors.js";
import { AGENT_DIRECTORY_OFFERED } from "./agent-directory-gate.js";
/**
 * Two letters for the avatar: the first letters of the first two words of the name, or its first two letters. The avatar draws them from CSS (shell.css), not as text, so the button's visible text is only the name
 * and its accessible name can contain it (WCAG 2.5.3, axe label-content-name-mismatch).
 */
export function initialsOf(name: string): string {
 const words = name.trim().split(/\s+/u).filter(Boolean);
 const letters = words.length > 1 ? [...words[0]!].slice(0, 1).concat([...words[1]!].slice(0, 1)) : [...(words[0] ?? "")].slice(0, 2);
 return letters.join("").toUpperCase();
}
/**
 * Who is signed in, at the foot of the sidebar. Its menu: Settings (the account page: name, appearance, sign-ins), the company pages this person may open, and Sign out.
 * DEC 254zzz84 (2): there is no "Leave company" here. People don't leave on their own; a company owner or admin removes them (with a hand-over).
 */
export function AccountMenu({ nav, onNavigate, agentDirectoryOffered = AGENT_DIRECTORY_OFFERED }: { nav: ReadAppNav; onNavigate?: (() => void) | undefined; agentDirectoryOffered?: boolean }) {
 const host = useAppHost(), navigate = useNavigate(), [error, setError] = useState<string>();
 // Lane C: don't offer the desktop queue on an unsupported viewport.
 const viewport = useMemo(() => ({ subscribe: (listener: () => void) => host.viewport?.subscribe(listener) ?? (() => undefined), snapshot: () => (host.viewport?.width() ?? 0) >= 1024 }), [host]);
 const largeScreen = useSyncExternalStore(viewport.subscribe, viewport.snapshot, () => false);
 const manager = nav.me.orgRole === "owner" || nav.me.orgRole === "admin";
 const go = (to: string) => () => { onNavigate?.();void navigate(to); };
 async function signOut() { setError(undefined);try { await host.signOut(); } catch (error) { setError(error instanceof ApiError ? error.message : "Couldn't sign out. Try again."); } }
 const items: { label: string; onSelect: () => void; separatorBefore?: boolean }[] = [
  { label: "Settings", onSelect: go(paths.account) },
  ...(nav.features.admin && manager ? [{ label: "Admin", onSelect: go(paths.admin.home) }] : []),
  // Owner decision 2026-11-17: the company-wide agent directory is for a company owner or administrator only.
  ...(agentDirectoryOffered && manager ? [{ label: "Agent directory", onSelect: go(paths.directory) }] : []),
  // Lane C: this read-only queue adds no content authority.
  ...(host.kind === "web" && host.features.admin && largeScreen ? [{ label: "Waiting for people", onSelect: go("/app/admin/waiting") }] : []),
  ...(nav.features.usage ? [{ label: "Usage", onSelect: go(paths.usage) }] : []),
  { label: "Sign out", onSelect: () => { void signOut(); }, separatorBefore: true },
 ];
 return <Stack className="rv-sidebar-account" gap={6} mt="auto">
  <Divider color="var(--rv-border)" />
  <Menu position="top-start" width={220} returnFocus hideDetached={false} withinPortal={onNavigate === undefined} transitionProps={{ duration: 0 }}>
   <Menu.Target>
    <NavLink component="button" type="button" noWrap aria-label={`Open account menu, ${visibleText(nav.me.name)}`} data-testid="account-menu"
     leftSection={<Avatar size={30} radius="xl" color="indigo" aria-hidden="true"><Box component="span" data-avatar-initials={initialsOf(nav.me.name)} /></Avatar>}
     label={<VisibleText text={nav.me.name} />}
     rightSection={<ChevronsUpDown size={14} strokeWidth={1.7} aria-hidden="true" />} />
   </Menu.Target>
   <Menu.Dropdown className="rv-account-menu">
    {items.map(item => <Fragment key={item.label}>
     {item.separatorBefore && <Menu.Divider />}
     <Menu.Item onClick={item.onSelect}>{item.label}</Menu.Item>
    </Fragment>)}
   </Menu.Dropdown>
  </Menu>
  {error !== undefined && <Text role="alert" size="sm" c="red" px="xs"><VisibleText text={error} /></Text>}
 </Stack>;
}
