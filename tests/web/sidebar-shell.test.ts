// @vitest-environment jsdom
// The sidebar: no top bar on a wide screen, projects above the person's active work (newest first) under "Workspace",
// who is signed in at the foot with a menu of Settings and Sign out, and a collapse button whose choice this browser remembers.
import { expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, type AppNav } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { SIDEBAR_STORAGE_KEY } from "../../packages/ui/src/shell/AppShell.js";
import { initialsOf } from "../../packages/ui/src/shell/AccountMenu.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { TASKS, decisionsView } from "./support/work-fixture.js";

const features = { localAgents: true, usage: true, admin: true, chains: false, notices: false, describe: false };
const projects = ["web", "api", "billing", "search", "mobile", "docs", "infra"].map(name => ({ name, agents: [] }));
const nav: AppNav = AppNavSchema.parse({ me: { developerId: "a".repeat(64), name: "Priya Raman", orgRole: "owner" }, org: { name: "Acme" }, homeCount: 0, projects, shared: { agents: [], sessions: [] }, features });
function shell(options: { storage?: Record<string, string>; respond?: (r: ApiRequest) => ApiResponse; seed?: AppNav } = {}) {
 const f = fakeHost(async r => options.respond?.(r) ?? (r.path === "/v1/app/sessions" ? { status: 200, body: { tasks: TASKS } } : r.path === "/v1/app/nav" ? { status: 200, body: nav } : { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } }));
 for (const [key, value] of Object.entries(options.storage ?? {})) f.host.storage.set(key, value);
 const query = createQueryClient();query.setQueryData(["nav"], options.seed ?? nav);
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app/account"] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...ui, ...f, router, close: () => { ui.unmount();router.dispose();query.clear(); } };
}
const sidebar = () => screen.getByRole("complementary");
const section = (name: string) => within(sidebar()).getByRole("region", { name });
const runningSessions = () => within(section("Workspace")).queryAllByRole("link", { name: name => name !== "New session" });

it("puts Projects above Workspace and who is signed in at the foot, with no account button in a top bar", async () => {
 const f = shell();await screen.findByRole("navigation", { name: "Workspace" });
 const regions = within(sidebar()).getAllByRole("region").map(region => region.getAttribute("aria-labelledby") === null ? "" : document.getElementById(region.getAttribute("aria-labelledby")!)?.textContent);
 expect(regions.slice(0, 2)).toEqual(["Projects", "Workspace"]);
 expect(within(section("Workspace")).getByRole("link", { name: "New session" }).getAttribute("href")).toBe("/app/sessions/new");
 const projectLinks = within(section("Projects")).getAllByRole("link").filter(link => link.getAttribute("aria-label") !== "Onboard a project");
 expect(projectLinks.map(link => link.textContent)).toEqual(projects.map(project => project.name));
 expect(within(section("Projects")).getByRole("link", { name: "Onboard a project" }).getAttribute("href")).toBe("/app/onboard");
 const account = screen.getByTestId("account-menu");
 expect(within(account).getByText("Priya Raman")).toBeTruthy();expect(within(account).getByText("PR")).toBeTruthy();
 expect(sidebar().contains(account)).toBe(true);expect(document.querySelector(".rv-shell-header")?.contains(account)).toBe(false);
 // The empty "Shared with me" section is not drawn.
 expect(within(sidebar()).queryByRole("region", { name: "Shared with me" })).toBeNull();f.close();
});
it("lists the person's active work under Workspace, newest first, and leaves finished work out", async () => {
 const f = shell();
 const list = await waitFor(() => { const links = runningSessions();expect(links.length).toBeGreaterThan(0);return links; });
 const titles = list.map(link => link.querySelector(".rv-nav-task-title")?.textContent);
 expect(titles.slice(0, 5)).toEqual(["Add a retry to the billing webhook", "Speed up the search index", "Fix the README typo", "Add a toxicity eval to the release gate", "Document the router fallbacks"]);
 expect(titles).not.toContain("Add request IDs to eval logs");
 // A task with its own session opens there; the others open on the task id.
 expect(list[3]!.getAttribute("href")).toBe("/app/sessions/ses_qqqqqqqqqqqqqqqqqqqq");expect(list[0]!.getAttribute("href")).toBe("/app/sessions/11111111-1111-4111-8111-111111111111");f.close();
});
it("opens on a nav with no Home count, then shows how many things wait from Home's own read (and reads Home only then)", async () => {
 const bare: AppNav = { ...nav };delete bare.homeCount;
 const f = shell({ seed: bare, respond: r => r.path === "/v1/app/home" ? { status: 200, body: { cards: [], total: 2 } } : r.path === "/v1/app/nav" ? { status: 200, body: bare } : { status: 200, body: { tasks: TASKS } } });
 await screen.findByRole("navigation", { name: "Workspace" });
 // Code's Home counts 2 cards; two of the person's tasks (a stopped one and a plan to review) ask for them too, so Home, Inbox and this badge all say 4.
 expect(await within(sidebar()).findByRole("link", { name: "Home, 4 waiting" })).toBeTruthy();f.close();
});
it("G1204-77, G1204-78: Inbox stays in the menu while its count is read, and each badge says what it counts", async () => {
 const bare: AppNav = { ...nav };delete bare.homeCount;
 let release!: (answer: ApiResponse) => void;
 const pending = new Promise<ApiResponse>(resolve => { release = resolve; });
 const f = shell({ seed: bare, respond: r => r.path.startsWith("/v1/app/inbox") ? pending as unknown as ApiResponse : r.path === "/v1/app/home" ? { status: 200, body: { cards: [], total: 2 } } : r.path === "/v1/app/nav" ? { status: 200, body: bare } : { status: 200, body: { tasks: TASKS } } });
 await screen.findByRole("navigation", { name: "Workspace" });
 // The link is there before the inbox answers (no badge yet), so the menu does not change under the person's hand.
 const inbox = await within(sidebar()).findByRole("link", { name: "Inbox" });
 expect(inbox.getAttribute("href")).toBe("/app/inbox");expect(screen.getByTestId("inbox-badge").textContent).toBe("");
 const home = await within(sidebar()).findByRole("link", { name: "Home, 4 waiting" });
 // The badge says what it counts as its own accessible name (no hover, no title): a touch screen reads it the same way.
 expect(home.getAttribute("title")).toBeNull();expect(within(home).getByRole("img", { name: "4 things need you" }).textContent).toBe("4");
 release({ status: 200, body: { items: [], unread: 6 } });
 const counted = await within(sidebar()).findByRole("link", { name: "Inbox, 6 unread" });
 expect(counted.getAttribute("title")).toBeNull();expect(within(counted).getByRole("img", { name: "6 unread updates" })).toBe(screen.getByTestId("inbox-badge"));expect(screen.getByTestId("inbox-badge").textContent).toBe("6");f.close();
});
it("G1205: shows no Home number, never a made-up 0, until the reads behind it have answered", async () => {
 // The nav says 0 (a stale or unfilled count) and the task list is still on its way.
 let release!: (answer: ApiResponse) => void;
 const pending = new Promise<ApiResponse>(resolve => { release = resolve; });
 const f = shell({ respond: r => r.path === "/v1/app/sessions" ? pending as unknown as ApiResponse : r.path === "/v1/app/home" ? { status: 200, body: { cards: [], total: 0 } } : r.path === "/v1/app/nav" ? { status: 200, body: nav } : { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } } });
 await screen.findByRole("navigation", { name: "Workspace" });
 expect(await within(sidebar()).findByTestId("home-count-loading")).toBeTruthy();
 expect(within(sidebar()).getByRole("link", { name: "Home" })).toBeTruthy();
 expect(within(sidebar()).queryByRole("link", { name: /^Home, \d+ waiting/u })).toBeNull();
 release({ status: 200, body: { tasks: TASKS } });
 expect(await within(sidebar()).findByRole("link", { name: /^Home, [1-9]\d* waiting$/u })).toBeTruthy();
 expect(within(sidebar()).queryByTestId("home-count-loading")).toBeNull();f.close();
});
it("G1205: a real 0 still shows as 0 (not a skeleton, not a marker) once the reads have answered", async () => {
 const f = shell({ respond: r => r.path === "/v1/app/home" ? { status: 200, body: { cards: [], total: 0 } } : r.path === "/v1/app/nav" ? { status: 200, body: nav } : r.path === "/v1/app/decisions" ? { status: 200, body: decisionsView([]) } : r.path === "/v1/app/lessons/inbox" ? { status: 200, body: { state: "on", batches: [], unavailable: [] } } : { status: 200, body: { tasks: [] } } });
 await screen.findByRole("navigation", { name: "Workspace" });
 expect(await within(sidebar()).findByRole("link", { name: "Home, 0 waiting" })).toBeTruthy();
 expect(within(sidebar()).queryByTestId("home-count-loading")).toBeNull();expect(within(sidebar()).queryByRole("img", { name: "Couldn't check what needs you" })).toBeNull();f.close();
});
it("G1205: when the reads fail, Home shows no number and no skeleton, and the failure is logged", async () => {
 const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
 const bare: AppNav = { ...nav };delete bare.homeCount;
 const f = shell({ seed: bare, respond: r => r.path === "/v1/app/home" ? { status: 200, body: { cards: [], total: 0 } } : r.path === "/v1/app/nav" ? { status: 200, body: bare } : r.path === "/v1/app/sessions" ? { status: 403, body: { error: { code: "FORBIDDEN", message: "Read refused." } } } : r.path === "/v1/app/decisions" ? { status: 200, body: decisionsView([]) } : r.path === "/v1/app/lessons/inbox" ? { status: 200, body: { state: "on", batches: [], unavailable: [] } } : { status: 200, body: { tasks: [] } } });
 await screen.findByRole("navigation", { name: "Workspace" });
 expect(await within(sidebar()).findByRole("link", { name: "Home, couldn't check what needs you" })).toBeTruthy();
 expect(within(sidebar()).queryByTestId("home-count-loading")).toBeNull();expect(within(sidebar()).getByRole("link", { name: /^Home, couldn't/u }).textContent).not.toMatch(/\d/u);
 await waitFor(() => expect(warn).toHaveBeenCalledWith("rovara.home_count_unchecked", { reads: "tasks" }));
 f.close();warn.mockRestore();
});
it("shows a neutral marker, not a blank, when the reads behind the Home badge fail", async () => {
 const bare: AppNav = { ...nav };delete bare.homeCount;
 const f = shell({ seed: bare, respond: r => r.path === "/v1/app/home" ? { status: 200, body: { cards: [], total: 0 } } : r.path === "/v1/app/nav" ? { status: 200, body: bare } : r.path === "/v1/app/sessions" ? { status: 403, body: { error: { code: "FORBIDDEN", message: "Read refused." } } } : { status: 200, body: { tasks: [] } } });
 await screen.findByRole("navigation", { name: "Workspace" });
 expect(await within(sidebar()).findByRole("link", { name: "Home, couldn't check what needs you" })).toBeTruthy();
 expect(within(sidebar()).getByRole("img", { name: "Couldn't check what needs you" })).toBeTruthy();f.close();
});
it("keeps Workspace quiet when Code does not serve the task list", async () => {
 const f = shell({ respond: r => r.path === "/v1/app/sessions" ? { status: 501, body: { error: { code: "NOT_IMPLEMENTED", message: "Not available yet." } } } : { status: 200, body: nav } });
 await screen.findByRole("navigation", { name: "Workspace" });await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/sessions")).toBe(true));
 expect(runningSessions()).toHaveLength(0);expect(within(section("Workspace")).queryByRole("alert")).toBeNull();f.close();
});
it("opens a menu of Settings, the company pages and Sign out from the account at the foot", async () => {
 const f = shell();const user = userEvent.setup();
 await user.click(await screen.findByRole("button", { name: "Open account menu" }));
 const items = (await screen.findAllByRole("menuitem")).map(item => item.textContent);
 expect(items[0]).toBe("Settings");expect(items.at(-1)).toBe("Sign out");expect(items).toEqual(expect.arrayContaining(["Admin", "Usage"]));
 await user.click(screen.getByRole("menuitem", { name: "Admin" }));
 await waitFor(() => expect(f.router.state.location.pathname).toBe("/app/admin"));f.close();
});
it("collapses the sidebar to a rail, remembers it, and expands it again", async () => {
 const f = shell();const user = userEvent.setup();
 await user.click(await screen.findByRole("button", { name: "Collapse sidebar" }));
 expect(screen.queryByRole("navigation", { name: /^Workspace$/u })).toBeNull();expect(f.host.storage.get(SIDEBAR_STORAGE_KEY)).toBe("collapsed");
 const shortcuts = await screen.findByRole("navigation", { name: "Workspace shortcuts" });
 expect(within(shortcuts).getByRole("link", { name: "Work" }).getAttribute("href")).toBe("/app/live");
 expect(document.querySelector(".rv-app-shell")?.getAttribute("data-sidebar")).toBe("collapsed");
 await user.click(screen.getByRole("button", { name: "Expand sidebar" }));
 expect(await screen.findByRole("navigation", { name: "Workspace" })).toBeTruthy();expect(f.host.storage.get(SIDEBAR_STORAGE_KEY)).toBe("open");f.close();
 const again = shell({ storage: { [SIDEBAR_STORAGE_KEY]: "collapsed" } });
 expect(await screen.findByRole("button", { name: "Expand sidebar" })).toBeTruthy();expect(screen.queryByRole("navigation", { name: /^Workspace$/u })).toBeNull();again.close();
});
it("makes two-letter initials from a name", () => {
 expect(initialsOf("Priya Raman")).toBe("PR");expect(initialsOf("priya")).toBe("PR");expect(initialsOf("  Sam  O Okoye ")).toBe("SO");expect(initialsOf("")).toBe("");
});
