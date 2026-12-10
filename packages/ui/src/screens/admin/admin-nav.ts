// The admin area's navigation: five sections (one-plan C.9), each with in-page tabs. One table drives the side menu, the tab bar and who sees what.
// Every tab points at a page that exists; a page that is not built is not listed.
export interface AdminTab {
 id: string; label: string; to: string;
 /** Hidden from members. Only the waiting queue is open to every member (the page and its routes refuse others too). */
 members?: true;
}
export interface AdminSection { id: string; label: string; /** One line under the section title, drawn above the tabs of a section that has them. */ blurb: string; tabs: readonly AdminTab[] }
const A = "/app/admin";
export const ADMIN_SECTIONS: readonly AdminSection[] = [
 // One-plan C.9 / M9: five pages. Every listed tab opens a working page; nothing "coming later" is listed (C.2 rule 8).
 { id: "spending", label: "Models and spending", blurb: "What was spent, the one limit tree, asks for more, and the AI models tasks use.", tabs: [
  { id: "overview", label: "Spending", to: `${A}/money/budgets` },
  { id: "limits", label: "Limits", to: `${A}/money/limits` },
  { id: "people-limits", label: "Limits by person", to: `${A}/money/people` },
  { id: "requests", label: "Asks", to: `${A}/waiting`, members: true },
  { id: "ai", label: "Models", to: `${A}/ai-spending` },
  { id: "reports", label: "Reports", to: `${A}/money/report` },
 ] },
 { id: "policy", label: "Policy", blurb: "Who may start, approve and merge work, the rules tasks follow, and what Rovara keeps.", tabs: [
  { id: "settings", label: "Company policy", to: `${A}/settings` },
  { id: "how-we-work", label: "How we work", to: `${A}/how-we-work` },
  { id: "recipes", label: "Setup recipes", to: `${A}/how-we-work/recipes` },
  { id: "projects", label: "Projects", to: `${A}/projects` },
  { id: "data", label: "Data and privacy", to: `${A}/data` },
 ] },
 { id: "people", label: "People", blurb: "Who is in the company, who is invited or asking to join, and what each role can do.", tabs: [
  { id: "members", label: "Members", to: `${A}/people` },
  { id: "invites", label: "Invites", to: `${A}/invites` },
  { id: "joining", label: "Joining", to: `${A}/people/joining` },
  { id: "roles", label: "Roles", to: `${A}/people/roles` },
 ] },
 { id: "integrations", label: "Integrations", blurb: "GitHub, Slack, Linear and private packages, and the keys your app needs while Rovara tests it.", tabs: [
  { id: "connections", label: "Connections", to: `${A}/connections` },
  { id: "product-ai", label: "Keys your app needs", to: `${A}/product-ai` },
 ] },
 { id: "audit", label: "Audit", blurb: "Who did what, and when.", tabs: [{ id: "events", label: "Events", to: `${A}/audit` }] },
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
