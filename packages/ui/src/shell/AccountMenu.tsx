import { useMemo, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router";
import type { ReadAppNav } from "@agentx/contracts/web";
import { useAppHost } from "../host.js";
import { paths } from "../paths.js";
import { Menu, type MenuItem } from "../design/Menu.js";
import { VisibleText } from "../design/VisibleText.js";
import { ApiError } from "../api/errors.js";
import { AGENT_DIRECTORY_OFFERED } from "./agent-directory-gate.js";
/** Two letters for the avatar: the first letters of the first two words of the name, or its first two letters. */
export function initialsOf(name: string): string {
 const words = name.trim().split(/\s+/u).filter(Boolean);
 const letters = words.length > 1 ? [...words[0]!].slice(0, 1).concat([...words[1]!].slice(0, 1)) : [...(words[0] ?? "")].slice(0, 2);
 return letters.join("").toUpperCase();
}
/**
 * Who is signed in, at the foot of the sidebar. Its menu: Settings (the account page: name, appearance, sign-ins), the company pages this person may open, and Log out.
 * DEC 254zzz84 (2): there is no "Leave company" here. People don't leave on their own; a company owner or admin removes them (with a hand-over).
 */
export function AccountMenu({ nav, onNavigate, agentDirectoryOffered = AGENT_DIRECTORY_OFFERED }: { nav: ReadAppNav; onNavigate?: (() => void) | undefined; agentDirectoryOffered?: boolean }) {
 const host = useAppHost(), navigate = useNavigate(), [error, setError] = useState<string>();
 // Lane C: don't offer the desktop queue on an unsupported viewport.
 const viewport = useMemo(() => ({ subscribe: (listener: () => void) => host.viewport?.subscribe(listener) ?? (() => undefined), snapshot: () => (host.viewport?.width() ?? 0) >= 1024 }), [host]);
 const largeScreen = useSyncExternalStore(viewport.subscribe, viewport.snapshot, () => false);
 const manager = nav.me.orgRole === "owner" || nav.me.orgRole === "admin";
 const go = (to: string) => () => { onNavigate?.();void navigate(to); };
 async function signOut() { setError(undefined);try { await host.signOut(); } catch (error) { setError(error instanceof ApiError ? error.message : "Couldn't log out. Try again."); } }
 const items: MenuItem[] = [
  { label: "Settings", onSelect: go(paths.account) },
  ...(nav.features.admin && manager ? [{ label: "Admin", onSelect: go(paths.admin.home) }] : []),
  // Owner decision 2026-11-17: the company-wide agent directory is for a company owner or administrator only.
  ...(agentDirectoryOffered && manager ? [{ label: "Agent directory", onSelect: go(paths.directory) }] : []),
  // Lane C: this read-only queue adds no content authority.
  ...(host.kind === "web" && host.features.admin && largeScreen ? [{ label: "Waiting for people", onSelect: go("/app/admin/waiting") }] : []),
  ...(nav.features.usage ? [{ label: "Usage", onSelect: go(paths.usage) }] : []),
  { label: "Log out", onSelect: () => { void signOut(); }, separatorBefore: true },
 ];
 return <div className="rv-sidebar-account">
  <Menu align="start" className="rv-account-menu" items={items} trigger={<button type="button" className="rv-account-trigger" aria-label="Open account menu" data-testid="account-menu" data-initials={initialsOf(nav.me.name)}><VisibleText text={nav.me.name} /></button>} />
  {error !== undefined && <p role="alert" className="rv-nav-hint"><VisibleText text={error} /></p>}
 </div>;
}
