import { Navigate, useLocation, useParams, type RouteObject } from "react-router";
import { type AppNav } from "@agentx/contracts/web";
import { NotFound } from "./shell/NotFound.js";
import { RouteError } from "./shell/ErrorBoundary.js";
import { companyAdminReadRoute, type CompanyAdminReadPath } from "./routes/company-admin-read-routes.js";
import { accountSetupReadRoutes } from "./routes/account-setup-read-routes.js";
import { companyMoneyAiReadRoute, type CompanyMoneyAiReadPath } from "./routes/company-money-ai-read-routes.js";
const loadShell = async () => ({ Component: (await import("./shell/AppShell.js")).AppShell });
function Page({ title }: { title: string }) { return <section><h1 tabIndex={-1}>{title}</h1></section>; }
// Preserve supported URL context while retiring the competing editors.
function ModelSettingsRedirect({ section }: { section?: string }) {
 const { section: oldSection } = useParams(), location = useLocation();
 const target = section ?? (oldSection === "sources" ? "ai-connections" : "ai-models");
 return <Navigate to={{ pathname: "/app/admin/ai-spending", search: location.search, hash: `#${target}` }} replace />;
}
function TaskPreviewRedirect() {
 const { id } = useParams(), location = useLocation();
 return <Navigate to={{ pathname: "/s/" + encodeURIComponent(id ?? ""), search: location.search, hash: location.hash }} replace />;
}
/** `/app/projects/<p>/setup` (the address Code's website-ask card opens) lands on the project's Environment tab, which replaced the Setup tab it once opened. */
function ProjectSetupRedirect() {
 const { name } = useParams();
 return name === undefined || !/^[a-z][a-z0-9-]{0,62}$/u.test(name) ? <NotFound /> : <Navigate to={{ pathname: "/app/projects/" + encodeURIComponent(name), search: "?tab=setup" }} replace />;
}
function PreviewRedirect({ to }: { to: string }) {
 const location = useLocation();
 return <Navigate to={{ pathname: to, search: location.search, hash: location.hash }} replace />;
}
// G1 (company administration): the rebuilt Overview, Settings and Audit pages, lazy, on their existing addresses.
const g1 = (path: CompanyAdminReadPath): RouteObject => companyAdminReadRoute(path);
// WIRING-1B: the rebuilt company money / AI pages (G2) own the real report, feature, AI and Product AI addresses; each is lazy (its own chunk, outside the initial bundle).
const g2 = (path: CompanyMoneyAiReadPath, at: string): RouteObject => ({ ...companyMoneyAiReadRoute(path), path: at });
export function appRoutes(features: AppNav["features"]): RouteObject[] {
 const children: RouteObject[] = [
 // One-plan 7.4: Today is the home page ("Needs you", Working, Recently done), drawn from Code's task view on one list read. Inbox folds into it.
 { index: true, lazy: async () => ({ Component: (await import("./screens/today/TodayScreen.js")).TodayScreen }) },
 // WIRING-3 (DEC 254zzz386): the rebuilt Work and Inbox own the real routes. Work stays at /app/live; the old split-inbox screens are retired.
 { path: "live", lazy: async () => ({ Component: (await import("./screens/work/WorkPreviewScreen.js")).WorkPreviewScreen }) },
 // Work was once /app/work: a saved or typed address lands on the Work page instead of "Not found".
 { path: "work", element: <PreviewRedirect to="/app/live" /> },
 // "Tasks" is what the app calls this page in words ("See all 37 in Tasks"), so a typed or shared /app/tasks lands on it too.
 { path: "tasks", element: <PreviewRedirect to="/app/live" /> },
 // /app/settings is not a page of its own: company owners and admins (who have the admin area) land on Company settings, everyone else on their Account.
 { path: "settings", element: <PreviewRedirect to={features.admin ? "/app/admin/settings" : "/app/account"} /> },
 { path: "sessions/new", lazy: async () => ({ Component: (await import("./screens/session/NewSessionScreen.js")).NewSessionScreen }) },
 // The Inbox page is deleted (owner 12-13): Today is the one "Needs you" list. A saved link, an email link (`/app/inbox`) and the old preview address land on Today.
 { path: "inbox", element: <PreviewRedirect to="/app" /> },
 // The unlinked preview addresses redirect to the real pages and keep the query and the fragment (a saved ?task= or ?item= link still opens the same item).
 { path: "previews/work", element: <PreviewRedirect to="/app/live" /> },
 { path: "previews/inbox", element: <PreviewRedirect to="/app" /> },
 // There is no project list page: `/app/projects` goes to Home, where the projects are listed.
 { path: "projects", element: <Navigate to="/app" replace /> },
 { path: "projects/:name", lazy: async () => ({ Component: (await import("./screens/project/ProjectScreen.js")).ProjectScreen }) },
 // The project's wiki reader (batch WIKI-CLOUD): page tree, page with numbered sources, contents and history, search, Ask and the settings drawer. Opened from the Wiki link in the project's header.
 { path: "projects/:name/wiki", lazy: async () => ({ Component: (await import("./screens/wiki-reader/WikiReaderRoute.js")).WikiReaderRoute }) },
 // Mocks 12-11: How we work and Lessons are their own project pages (the project's Settings tab no longer folds them in).
 { path: "projects/:name/how-we-work", lazy: async () => ({ Component: (await import("./screens/rules-lessons-read/LazyPages.js")).ProjectHowWeWorkRoute }) },
 { path: "projects/:name/how-we-work/lessons", lazy: async () => ({ Component: (await import("./screens/rules-lessons-read/LazyPages.js")).ProjectLessonsRoute }) },
 // An address ask's card ("Open the setup", from Code) opens `/app/projects/<p>/setup`: the project's Environment tab replaced the Setup tab it opened.
 { path: "projects/:name/setup", element: <ProjectSetupRedirect /> }, { path: "sessions/:id", lazy: async () => ({ Component: (await import("./screens/session/stream/SessionStreamScreen.js")).SessionStreamScreen }) },
 // Retire the preview at the canonical task address.
 { path: "task-preview/:id", element: <TaskPreviewRedirect /> },
 { path: "agents/:id?", lazy: async () => ({ Component: (await import("./screens/agents/DirectoryScreen.js")).DirectoryScreen }) }, { path: "agents/new", element: <ModelSettingsRedirect section="ai-models" /> },
 { path: "agents/:id/edit", element: <ModelSettingsRedirect section="ai-models" /> },
 // G5 ship: Account and Your GitHub account (the rebuilt pages, with the old page's live actions), lazy.
 ...accountSetupReadRoutes(),
 // Auth wave 2 (design 1209): Account, Security and its sign-in alerts (the Slack DM links to /app/account/alerts/<id>); /app/people (the Slack join DM's link) lands on People, Joining.
 { path: "account/security", lazy: async () => ({ Component: (await import("./screens/auth-p2/SecurityScreen.js")).SecurityScreen }) },
 { path: "account/alerts/:id?", lazy: async () => ({ Component: (await import("./screens/auth-p2/SecurityScreen.js")).SecurityScreen }) },
 { path: "people", element: <PreviewRedirect to={features.admin ? "/app/admin/people/joining" : "/app"} /> },
 { path: "onboard", lazy: async () => ({ Component: (await import("./screens/account-setup-read/OnboardPage.js")).OnboardPage }) },
 ];
 // Lane C: waiting is caller-scoped, independent of the company-admin navigation flag.
 children.push({ path: "admin/waiting", handle: { webOnly: true, bleed: true }, lazy: async () => ({ Component: (await import("./screens/admin/AdminLayout.js")).AdminLayout }), children: [{ index: true, lazy: async () => ({ Component: (await import("./screens/admin/waiting/WaitingScreen.js")).WaitingScreen }) }] });
 // The canonical card and its narrow legacy redirects are available without admin navigation.
 children.push({ handle: { webOnly: true, bleed: true }, lazy: async () => ({ Component: (await import("./screens/admin/AdminLayout.js")).AdminLayout }), children: [
  g2("ai-spending", "admin/ai-spending"),
  { path: "admin/models/:section?", element: <ModelSettingsRedirect /> },
  { path: "admin/agent-ai", element: <ModelSettingsRedirect section="ai-connections" /> },
  { path: "admin/learning-ai", element: <ModelSettingsRedirect section="ai-connections" /> },
  { path: "admin/second-review", element: <ModelSettingsRedirect section="ai-models" /> },
 ] });
 // Part B owns these screen implementations. Disabled routes are absent, including direct URLs.
 if (features.usage) children.push({ path: "usage", element: <Page title="Usage" /> });
 if (features.admin) children.push({ path: "admin/*", handle: { webOnly: true, bleed: true }, lazy: async () => { const { AdminLayout } = await import("./screens/admin/AdminLayout.js");return { Component: AdminLayout }; }, children: [/* One-plan C.9: Admin is five pages; its first page is Models and spending (the old overview repeated two of its numbers). */ { index: true, element: <PreviewRedirect to="/app/admin/money/budgets" /> }, { path: "money/budgets", lazy: async () => ({ Component: (await import("./screens/admin/BudgetsScreen.js")).BudgetsScreen }) }, { path: "money/limits", lazy: async () => ({ Component: (await import("./screens/admin/spend-limits/SpendLimitsScreen.js")).SpendLimitsScreen }) }, { path: "money/people", lazy: async () => ({ Component: (await import("./screens/admin/people-limits/PeopleLimitsScreen.js")).PeopleLimitsScreen }) }, g2("money/report", "money/report"), g2("money/report/features/:id", "money/report/features/:id"), g2("ai-spending/order", "ai-spending/order"), g1("settings"), g2("product-ai", "product-ai"),
 { path: "invites", lazy: async () => ({ Component: (await import("./screens/admin/InvitesScreen.js")).InvitesScreen }) }, { path: "people", lazy: async () => ({ Component: (await import("./screens/admin/MembersScreen.js")).MembersScreen }) }, { path: "people/roles", lazy: async () => ({ Component: (await import("./screens/admin/RolesScreen.js")).RolesScreen }) }, { path: "people/joining", lazy: async () => ({ Component: (await import("./screens/auth-p2/JoiningScreen.js")).JoiningScreen }) }, // Lane B: projects and working branches (Agents screens stay held: no route, deep link falls to NotFound).
  { path: "projects", lazy: async () => ({ Component: (await import("./screens/admin/projects/ProjectsScreen.js")).ProjectsScreen }) },
  { path: "projects/:name", lazy: async () => ({ Component: (await import("./screens/admin/projects/ProjectDetailScreen.js")).ProjectDetailScreen }) },
  // Lane C: read-only company models, connections and permitted waiting items.
 { path: "how-we-work", lazy: async () => ({ Component: (await import("./screens/rules-lessons-read/LazyPages.js")).CompanyRulesPage }) },
 { path: "how-we-work/recipes", lazy: async () => ({ Component: (await import("./screens/rules-lessons-read/LazyPages.js")).SetupRecipesPage }) }, { path: "connections", lazy: async () => ({ Component: (await import("./screens/admin/connections/ConnectionsScreen.js")).ConnectionsScreen }) },
 // Lane C2: read-only company audit.
 g1("audit"),
 // One-plan C.2 rule 8: no placeholder page in navigation. The five "coming later" tabs are gone; an old address opens the real page nearest to it.
 { path: "money/alerts", element: <PreviewRedirect to="/app/admin/money/budgets" /> }, { path: "people/teams", element: <PreviewRedirect to="/app/admin/people" /> }, { path: "people/sign-in", element: <PreviewRedirect to="/app/admin/people" /> },
 // API keys stay out of the product until the full keys lane ships (KEYS-0): the old address lands on Admin home.
 { path: "people/api-keys", element: <PreviewRedirect to="/app/admin" /> },
 { path: "audit/agent-runs", element: <PreviewRedirect to="/app/admin/audit" /> }, { path: "audit/export", element: <PreviewRedirect to="/app/admin/audit" /> },
 { path: "data", lazy: async () => ({ Component: (await import("./screens/admin/DataAndPrivacyScreen.js")).DataAndPrivacyScreen }) },
 { path: "*", element: <NotFound /> }] });
 children.push({ path: "*", element: <NotFound /> });
 return [{ path: "/t/:taskId", lazy: loadShell, errorElement: <RouteError />, children: [{ index: true, lazy: async () => ({ Component: (await import("./screens/session/OpenTaskScreen.js")).OpenTaskScreen }) }] }, { path: "/s/:id", lazy: loadShell, errorElement: <RouteError />, children: [{ index: true, lazy: async () => ({ Component: (await import("./screens/session/stream/SessionStreamScreen.js")).SessionStreamScreen }) }] }, { path: "/app/signup", lazy: async () => ({ Component: (await import("./screens/onboarding/SignupScreen.js")).SignupScreen }), errorElement: <RouteError /> }, /* AUTH-P1 (item 17): the second company-naming screen is gone (the company is named once, when it is created). An old address opens the app. */ { path: "/app/welcome", element: <Navigate to="/app" replace />, errorElement: <RouteError /> }, { path: "/app/signed-out", lazy: async () => ({ Component: (await import("./screens/signed-out/SignedOutRoute.js")).SignedOutRoute }), errorElement: <RouteError /> }, { path: "/app/sign-in", lazy: async () => ({ Component: (await import("./screens/signed-out/SignedOutRoute.js")).SignedOutRoute }), errorElement: <RouteError /> }, { path: "/app/sign-out", lazy: async () => ({ Component: (await import("./screens/signed-out/SignedOutRoute.js")).SignOutRoute }), errorElement: <RouteError /> }, { path: "/app/start", lazy: async () => ({ Component: (await import("./screens/onboarding/CompanyScreens.js")).StartScreen }), errorElement: <RouteError /> }, { path: "/app/no-company", element: <Navigate to="/app/start" replace />, errorElement: <RouteError /> }, { path: "/app/create-company", lazy: async () => ({ Component: (await import("./screens/onboarding/CompanyScreens.js")).CreateCompanyScreen }), errorElement: <RouteError /> }, { path: "/app/link-account", lazy: async () => ({ Component: (await import("./screens/auth-p2/LinkAccountScreen.js")).LinkAccountScreen }), errorElement: <RouteError /> }, { path: "/app/join-request", lazy: async () => ({ Component: (await import("./screens/auth-p2/JoinRequestScreen.js")).JoinRequestScreen }), errorElement: <RouteError /> }, { path: "/app/signed-in", lazy: async () => ({ Component: (await import("./screens/auth-p2/SignedInScreen.js")).SignedInScreen }), errorElement: <RouteError /> }, { path: "/app/join", lazy: async () => ({ Component: (await import("./screens/onboarding/CompanyScreens.js")).JoinScreen }), errorElement: <RouteError /> }, { path: "/app", lazy: loadShell, errorElement: <RouteError />, children }, { path: "*", element: <NotFound /> }];
}
