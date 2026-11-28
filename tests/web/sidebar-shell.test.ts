// @vitest-environment jsdom
// The sidebar (shell rework): no top bar on a wide screen; Projects (about five rows, the rest scroll), the person's active work newest first under "Workspace",
// who is signed in at the foot with a menu of Settings and Log out, and a collapse button whose choice this browser remembers.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, it } from "vitest";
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
import { TASKS } from "./support/work-fixture.js";

const features = { localAgents: true, usage: true, admin: true, chains: false, notices: false, describe: false };
const projects = ["web", "api", "billing", "search", "mobile", "docs", "infra"].map(name => ({ name, agents: [] }));
const nav: AppNav = AppNavSchema.parse({ me: { developerId: "a".repeat(64), name: "Priya Raman", orgRole: "owner" }, org: { name: "Acme" }, homeCount: 0, projects, shared: { agents: [], sessions: [] }, features });
function shell(options: { storage?: Record<string, string>; respond?: (r: ApiRequest) => ApiResponse } = {}) {
 const f = fakeHost(async r => options.respond?.(r) ?? (r.path === "/v1/app/sessions" ? { status: 200, body: { tasks: TASKS } } : r.path === "/v1/app/nav" ? { status: 200, body: nav } : { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } }));
 for (const [key, value] of Object.entries(options.storage ?? {})) f.host.storage.set(key, value);
 const query = createQueryClient();query.setQueryData(["nav"], nav);
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app/account"] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...ui, ...f, router, close: () => { ui.unmount();router.dispose();query.clear(); } };
}
const sidebar = () => screen.getByRole("complementary");
const section = (name: string) => within(sidebar()).getByRole("region", { name });

it("puts Projects above Workspace and who is signed in at the foot, with no account button in a top bar", async () => {
 const f = shell();await screen.findByRole("navigation", { name: "Workspace" });
 const regions = within(sidebar()).getAllByRole("region").map(region => region.getAttribute("aria-labelledby") === null ? "" : document.getElementById(region.getAttribute("aria-labelledby")!)?.textContent);
 expect(regions.slice(0, 2)).toEqual(["Projects", "Workspace"]);
 // Every project is listed; the list is the scroll box that shows about five of them.
 const list = section("Projects").querySelector<HTMLElement>(".rv-sidebar-projects-list")!;
 expect(within(list).getAllByRole("link").map(link => link.textContent)).toEqual(projects.map(project => project.name));
 expect(within(section("Projects")).getByRole("link", { name: "Onboard a project" }).getAttribute("href")).toBe("/app/onboard");
 const account = screen.getByTestId("account-menu");
 expect(within(account).getByText("Priya Raman")).toBeTruthy();expect(within(account).getByText("PR")).toBeTruthy();
 expect(sidebar().contains(account)).toBe(true);expect(document.querySelector(".rv-shell-header")?.contains(account)).toBe(false);
 // The empty "Shared with me" section is not drawn.
 expect(within(sidebar()).queryByRole("region", { name: "Shared with me" })).toBeNull();f.close();
});
it("lists the person's active work under Workspace, newest first, and leaves finished work out", async () => {
 const f = shell();
 const list = await waitFor(() => { const links = within(section("Workspace")).getAllByRole("link");expect(links.length).toBeGreaterThan(0);return links; });
 const titles = list.map(link => link.querySelector(".rv-nav-task-title")?.textContent);
 expect(titles.slice(0, 5)).toEqual(["Add a retry to the billing webhook", "Speed up the search index", "Fix the README typo", "Add a toxicity eval to the release gate", "Document the router fallbacks"]);
 expect(titles).not.toContain("Add request IDs to eval logs");
 // A task with its own session opens there; the others open on the task id.
 expect(list[3]!.getAttribute("href")).toBe("/app/sessions/ses_qqqqqqqqqqqqqqqqqqqq");expect(list[0]!.getAttribute("href")).toBe("/app/sessions/11111111-1111-4111-8111-111111111111");f.close();
});
it("keeps Workspace quiet when Code does not serve the task list", async () => {
 const f = shell({ respond: r => r.path === "/v1/app/sessions" ? { status: 501, body: { error: { code: "NOT_IMPLEMENTED", message: "Not available yet." } } } : { status: 200, body: nav } });
 await screen.findByRole("navigation", { name: "Workspace" });await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/sessions")).toBe(true));
 expect(within(section("Workspace")).queryAllByRole("link")).toHaveLength(0);expect(within(section("Workspace")).queryByRole("alert")).toBeNull();f.close();
});
it("opens a menu of Settings, the company pages and Log out from the account at the foot", async () => {
 const f = shell();const user = userEvent.setup();
 await user.click(await screen.findByRole("button", { name: "Open account menu" }));
 const items = (await screen.findAllByRole("menuitem")).map(item => item.textContent);
 expect(items[0]).toBe("Settings");expect(items.at(-1)).toBe("Log out");expect(items).toEqual(expect.arrayContaining(["Admin", "Usage"]));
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
it("keeps the projects list about five rows tall, with the rest scrolling", () => {
 const css = readFileSync(resolve(import.meta.dirname, "../../packages/ui/src/shell/shell.css"), "utf8");
 expect(css).toContain(".rv-sidebar-projects-list{max-height:calc(var(--rv-nav-row) * 5 + 2px)}");expect(css).toContain(".rv-sidebar-scroll{overflow-y:auto;");
});
