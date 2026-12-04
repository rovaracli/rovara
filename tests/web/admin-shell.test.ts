// @vitest-environment jsdom
// The Admin shell (setup redesign, mock "Admin"): nine sections in one side menu, tabs inside a section, and a member who sees only the waiting queue.
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema, AppMeResponseSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const me = "a".repeat(64);
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
function mount(path: string, role: "owner" | "admin" | "member", respond: (r: ApiRequest) => ApiResponse = () => ({ status: 200, body: {} })) {
 const nav = AppNavSchema.parse({ me: { developerId: me, name: "Priya", orgRole: role }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features });
 const identity = AppMeResponseSchema.parse({ developer: { id: me, name: "Priya", orgRole: role }, org: { orgId: "org_aaaaaaaaaaaaaaaaaaaa", name: "Acme", plan: "team" }, identities: [] });
 const f = fakeHost(async r => (r.path === "/v1/app/nav" ? { status: 200, body: nav } : r.path === "/v1/app/me" ? { status: 200, body: identity } : respond(r)));
 const query = createQueryClient(); query.setQueryData(["nav"], nav); f.storage.set("rovara.theme", "light");
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [path] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...f, router, close: () => { view.unmount(); router.dispose(); query.clear(); } };
}
const SECTIONS = ["Overview", "Spending", "People and access", "Rules", "Company settings", "Connections", "AI your app uses (for testing)", "Audit log", "Data and privacy"];

describe("Admin shell", () => {
 it("an owner sees the nine sections in order, and each opens its pages as tabs", async () => {
  const f = mount("/app/admin/money/budgets", "owner");
  try {
   const nav = await screen.findByRole("navigation", { name: "Administration" });
   expect(within(nav).getAllByRole("link").map(link => link.textContent)).toEqual([...SECTIONS, "Agents"]);
   expect(within(nav).getByRole("link", { name: "Spending" }).getAttribute("aria-current")).toBe("page");
   const tabs = await screen.findByRole("tablist", { name: "Spending" });
   expect(within(tabs).getAllByRole("tab").map(tab => tab.textContent)).toEqual(["Overview", "Limits", "People and limits", "Requests", "Reports", "Alerts"]);
   // The section title and its line sit above the tabs, as in the mock.
   // One visible title: the page's own h1 stays in the page for screen readers, and the shell's CSS hides it (see admin.css).
   expect(screen.getByRole("heading", { level: 1, name: "Spending" }).closest("[data-admin-tabbed]")).not.toBeNull();
   expect(screen.getByText("Money in one place: what was spent, the limits, and requests waiting on someone.")).toBeTruthy();
   // A tab opens its page; a tab with no page yet says so plainly.
   fireEvent.click(within(tabs).getByRole("tab", { name: "Alerts" }));
   expect(await screen.findByRole("heading", { name: "Alerts" })).toBeTruthy();
   expect(screen.getByText("This part of Administration is coming in a later update.")).toBeTruthy();
   expect(screen.getByText(/Alerts tell the right people/u)).toBeTruthy();
   expect(f.router.state.location.pathname).toBe("/app/admin/money/alerts");
   // Another section: People and access opens on Members; its tabs replace the Spending tabs.
   fireEvent.click(within(nav).getByRole("link", { name: "People and access" }));
   expect(await screen.findByRole("tablist", { name: "People and access" })).toBeTruthy();
   expect(screen.queryByRole("tablist", { name: "Spending" })).toBeNull();
   expect(f.router.state.location.pathname).toBe("/app/admin/people");
   fireEvent.click(within(screen.getByRole("tablist", { name: "People and access" })).getByRole("tab", { name: "Roles" }));
   await waitFor(() => { expect(f.router.state.location.pathname).toBe("/app/admin/people/roles"); });
   expect(await screen.findByRole("heading", { name: "Roles" })).toBeTruthy();
   // The moved data settings have a home of their own.
   fireEvent.click(within(nav).getByRole("link", { name: "Data and privacy" }));
   expect(await screen.findByRole("heading", { name: "Data and privacy", level: 1 })).toBeTruthy();
   expect(screen.queryByRole("tablist")).toBeNull();
  } finally { f.close(); }
 });
 it("an admin sees the same sections as an owner", async () => {
  const f = mount("/app/admin", "admin");
  try {
   const nav = await screen.findByRole("navigation", { name: "Administration" });
   expect(within(nav).getAllByRole("link").map(link => link.textContent)).toEqual([...SECTIONS, "Agents"]);
  } finally { f.close(); }
 });
 it("a member sees only the waiting queue, under Spending, and is refused every other section", async () => {
  const f = mount("/app/admin/waiting", "member");
  try {
   const nav = await screen.findByRole("navigation", { name: "Administration" });
   expect(within(nav).getAllByRole("link").map(link => link.textContent)).toEqual(["Spending"]);
   expect(await screen.findByRole("heading", { name: "Waiting for people" })).toBeTruthy();
   expect(screen.queryByRole("tablist")).toBeNull();
  } finally { f.close(); }
  // Every other address is refused, including the moved data settings and a placeholder tab; nothing of them is drawn or read.
  for (const path of ["/app/admin/people", "/app/admin/data", "/app/admin/money/alerts"]) {
   const other = mount(path, "member");
   try {
    expect(await screen.findByRole("heading", { name: "Administration unavailable" })).toBeTruthy();
    expect(screen.queryByRole("navigation", { name: "Administration" })).toBeNull();
    // Only the admin area is refused: the member keeps the normal app navigation.
    const app = await screen.findByRole("navigation", { name: "Workspace" });
    expect(within(app).getByRole("link", { name: /^Home/u })).toBeTruthy();
    expect(within(app).getByRole("link", { name: "Work" })).toBeTruthy();
    expect(screen.queryByTestId("knowledge-stays")).toBeNull();
    expect(screen.queryByTestId("outbound-addresses")).toBeNull();
    expect(screen.queryByText("This part of Administration is coming in a later update.")).toBeNull();
    expect(other.request.mock.calls.map(([r]) => r.path).filter(p => p.includes("knowledge") || p.includes("local-tools") || p.includes("egress"))).toEqual([]);
   } finally { other.close(); }
  }
 });
});
