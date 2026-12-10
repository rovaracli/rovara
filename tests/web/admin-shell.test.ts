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
// One-plan C.9: five pages, no placeholder.
const SECTIONS = ["Models and spending", "Policy", "People", "Integrations", "Audit"];

describe("Admin shell", () => {
 it("an owner sees the five sections in order, each opens its pages as tabs, and no tab is a placeholder", async () => {
  const f = mount("/app/admin/money/budgets", "owner");
  try {
   const nav = await screen.findByRole("navigation", { name: "Administration" });
   expect(within(nav).getAllByRole("link").map(link => link.textContent)).toEqual([...SECTIONS, "Agents"]);
   expect(within(nav).getByRole("link", { name: "Models and spending" }).getAttribute("aria-current")).toBe("page");
   const tabs = await screen.findByRole("tablist", { name: "Models and spending" });
   expect(within(tabs).getAllByRole("tab").map(tab => tab.textContent)).toEqual(["Spending", "Limits", "Limits by person", "Asks", "Models", "Reports"]);
   // The section title and its line sit above the tabs, as in the mock.
   // One visible title: the page's own h1 stays in the page for screen readers, and the shell's CSS hides it (see admin.css).
   expect(screen.getByRole("heading", { level: 1, name: "Spending" }).closest("[data-admin-tabbed]")).not.toBeNull();
   expect(screen.getByText("What was spent, the one limit tree, asks for more, and the AI models tasks use.")).toBeTruthy();
   expect(document.body.textContent).not.toMatch(/coming in a later update/u);
   // Another section: People opens on Members; its tabs replace the spending tabs.
   fireEvent.click(within(nav).getByRole("link", { name: "People" }));
   expect(await screen.findByRole("tablist", { name: "People" })).toBeTruthy();
   expect(screen.queryByRole("tablist", { name: "Models and spending" })).toBeNull();
   expect(f.router.state.location.pathname).toBe("/app/admin/people");
   expect(within(screen.getByRole("tablist", { name: "People" })).getAllByRole("tab").map(tab => tab.textContent)).toEqual(["Members", "Invites", "Joining", "Roles"]);
   fireEvent.click(within(screen.getByRole("tablist", { name: "People" })).getByRole("tab", { name: "Roles" }));
   await waitFor(() => { expect(f.router.state.location.pathname).toBe("/app/admin/people/roles"); });
   expect(await screen.findByRole("heading", { name: "Roles" })).toBeTruthy();
   // Data and privacy is a page of Policy.
   fireEvent.click(within(nav).getByRole("link", { name: "Policy" }));
   const policy = await screen.findByRole("tablist", { name: "Policy" });
   fireEvent.click(within(policy).getByRole("tab", { name: "Data and privacy" }));
   expect(await screen.findByRole("heading", { name: "Data and privacy", level: 1 })).toBeTruthy();
   expect(f.router.state.location.pathname).toBe("/app/admin/data");
  } finally { f.close(); }
 });
 it("an admin sees the same sections as an owner", async () => {
  const f = mount("/app/admin", "admin");
  try {
   const nav = await screen.findByRole("navigation", { name: "Administration" });
   expect(within(nav).getAllByRole("link").map(link => link.textContent)).toEqual([...SECTIONS, "Agents"]);
  } finally { f.close(); }
 });
 it("a member sees only the waiting queue, under Models and spending, and is refused every other section", async () => {
  const f = mount("/app/admin/waiting", "member");
  try {
   const nav = await screen.findByRole("navigation", { name: "Administration" });
   expect(within(nav).getAllByRole("link").map(link => link.textContent)).toEqual(["Models and spending"]);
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
    expect(within(app).getByRole("link", { name: /^Today/u })).toBeTruthy();
    expect(within(app).getByRole("link", { name: "Tasks" })).toBeTruthy();
    expect(screen.queryByTestId("knowledge-stays")).toBeNull();
    expect(screen.queryByTestId("outbound-addresses")).toBeNull();
    expect(screen.queryByText("This part of Administration is coming in a later update.")).toBeNull();
    expect(other.request.mock.calls.map(([r]) => r.path).filter(p => p.includes("knowledge") || p.includes("local-tools") || p.includes("egress"))).toEqual([]);
   } finally { other.close(); }
  }
 });
});
