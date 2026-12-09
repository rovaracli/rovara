// The admin area's navigation: nine sections, each with in-page tabs (setup redesign, mock "Admin"). One table drives the side menu, the tab bar and who sees what.
// A tab points at a page that already exists, or at a "coming in a later update" page where the mock has a tab with no page yet.
export interface AdminTab {
 id: string; label: string; to: string;
 /** Hidden from members. Only the waiting queue is open to every member (the page and its routes refuse others too). */
 members?: true;
}
export interface AdminSection { id: string; label: string; /** One line under the section title, drawn above the tabs of a section that has them. */ blurb: string; tabs: readonly AdminTab[] }
const A = "/app/admin";
export const ADMIN_SECTIONS: readonly AdminSection[] = [
 { id: "overview", label: "Overview", blurb: "What needs an admin, and how money, people and rules stand today.", tabs: [{ id: "overview", label: "Overview", to: A }] },
 { id: "spending", label: "Spending", blurb: "Money in one place: what was spent, the limits, and requests waiting on someone.", tabs: [
  { id: "overview", label: "Overview", to: `${A}/money/budgets` },
  { id: "limits", label: "Limits", to: `${A}/money/limits` },
  { id: "people-limits", label: "People and limits", to: `${A}/money/people` },
  { id: "requests", label: "Requests", to: `${A}/waiting`, members: true },
  { id: "reports", label: "Reports", to: `${A}/money/report` },
  { id: "alerts", label: "Alerts", to: `${A}/money/alerts` },
 ] },
 { id: "people", label: "People and access", blurb: "Who can sign in, how, and what each role can do.", tabs: [
  { id: "members", label: "Members", to: `${A}/people` },
  { id: "invites", label: "Invites", to: `${A}/invites` },
  { id: "joining", label: "Joining", to: `${A}/people/joining` },
  { id: "teams", label: "Teams", to: `${A}/people/teams` },
  { id: "roles", label: "Roles", to: `${A}/people/roles` },
  { id: "sign-in", label: "Sign-in", to: `${A}/people/sign-in` },
 ] },
 { id: "rules", label: "Rules", blurb: "How work is done everywhere.", tabs: [
  { id: "how-we-work", label: "How we work", to: `${A}/how-we-work` },
  { id: "recipes", label: "Setup recipes", to: `${A}/how-we-work/recipes` },
  { id: "projects", label: "Projects", to: `${A}/projects` },
 ] },
 { id: "settings", label: "Company settings", blurb: "Company rules, who may start work and nightly upkeep.", tabs: [{ id: "settings", label: "Company settings", to: `${A}/settings` }] },
 { id: "connections", label: "Connections", blurb: "Where Rovara reads code, talks to your team and gets AI.", tabs: [
  { id: "connections", label: "Connections", to: `${A}/connections` },
  { id: "ai", label: "AI and spending", to: `${A}/ai-spending` },
 ] },
 { id: "product-ai", label: "Your app's AI", blurb: "The AI your apps call while Rovara runs or tests them, one project at a time.", tabs: [{ id: "product-ai", label: "Your app's AI", to: `${A}/product-ai` }] },
 { id: "audit", label: "Audit log", blurb: "Who did what, and when.", tabs: [
  { id: "events", label: "Events", to: `${A}/audit` },
  { id: "agent-runs", label: "Agent runs", to: `${A}/audit/agent-runs` },
  { id: "export", label: "Export and retention", to: `${A}/audit/export` },
 ] },
 { id: "data", label: "Data and privacy", blurb: "What Rovara keeps, for how long, and who at Rovara can see it.", tabs: [{ id: "data", label: "Data and privacy", to: `${A}/data` }] },
];
type Role = "owner" | "admin" | "member";
/** The sections a person sees, each with the tabs they may open; a section with none is left out. A member sees only the waiting queue. */
export function visibleAdminSections(role: Role): AdminSection[] {
 return ADMIN_SECTIONS.map(section => ({ ...section, tabs: section.tabs.filter(tab => role !== "member" || tab.members === true) })).filter(section => section.tabs.length > 0);
}
/** The tab an address belongs to: the most specific one whose address is the path or a parent of it (`/people/roles` is Roles, not Members). */
export function activeAdminTab(sections: readonly AdminSection[], pathname: string): { section: AdminSection; tab: AdminTab } | undefined {
 const path = pathname.replace(/\/+$/u, "");
 let best: { section: AdminSection; tab: AdminTab } | undefined;
 for (const section of sections) for (const tab of section.tabs) {
  if (path !== tab.to && !(tab.to !== A && path.startsWith(`${tab.to}/`))) continue;
  if (best === undefined || tab.to.length > best.tab.to.length) best = { section, tab };
 }
 return best;
}
