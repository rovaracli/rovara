// @vitest-environment jsdom
// The account menu's "Agent directory" item (at the foot of the sidebar) is shown to a company owner or administrator only (owner decision 2026-11-17: the company-wide directory
// is theirs to read); a member never sees it. "Onboard a project" stays in the sidebar, beside the Projects heading.
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Sidebar } from "../../packages/ui/src/shell/Sidebar.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { AGENT_DIRECTORY_OFFERED } from "../../packages/ui/src/shell/agent-directory-gate.js";
import { fakeHost } from "./support/fake-host.js";
import { navFixture } from "./support/fixtures.js";
import { h } from "./support/h.js";
import { renderUi } from "./support/render.js";

function mount(role: "owner" | "admin" | "member", props: { agentDirectoryOffered?: boolean } = {}) {
 const f = fakeHost(async () => ({ status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } })), query = createQueryClient(), base = navFixture();
 const nav = { ...base, me: { ...base.me, orgRole: role } };
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h(Sidebar, { nav, ...props }) }) }) }));
 return { ...f, close() { view.unmount();query.clear(); } };
}
it("the gate is on: the route is served", () => { expect(AGENT_DIRECTORY_OFFERED).toBe(true); });
async function openAccountMenu(): Promise<void> {
 const user = userEvent.setup();await user.click(screen.getByRole("button", { name: /^Open account menu/u }));await screen.findByRole("menuitem", { name: "Settings" });
}
for (const role of ["owner", "admin"] as const) it("offers the Agent directory in the account menu to a company " + role, async () => {
 const f = mount(role);await openAccountMenu();
 expect(screen.getByRole("menuitem", { name: "Agent directory" })).toBeTruthy();f.close();
});
it("does not offer the Agent directory to a member, but keeps Onboard a project in the sidebar", async () => {
 const f = mount("member");
 expect((await screen.findByRole("link", { name: "Onboard a project" })).getAttribute("href")).toBe("/app/onboard");
 await openAccountMenu();expect(screen.queryByRole("menuitem", { name: "Agent directory" })).toBeNull();f.close();
});
it("hides the Agent directory from an owner when the gate is turned off", async () => {
 const f = mount("owner", { agentDirectoryOffered: false });
 expect(await screen.findByRole("link", { name: "Onboard a project" })).toBeTruthy();
 await openAccountMenu();expect(screen.queryByRole("menuitem", { name: "Agent directory" })).toBeNull();f.close();
});
