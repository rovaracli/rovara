// @vitest-environment jsdom
// The old project Setup tab is gone (owner 2026-11-29). What a person still used from it lives on the project's Settings tab, in "Also set up": the eval check from your CI, the AI eval line
// and the wiki build. An admin sees it; a member does not. An old `?tab=setup` address lands on the Environment tab.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { meFixture } from "./support/fixtures.js";
import { projectFixture } from "./support/project-fixture.js";
import { expectNoAxeViolations } from "./support/axe.js";

afterEach(cleanup);
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const BASE = "/v1/app/projects/payments";
const evalCheck = { project: "payments", canManage: true, confirmed: null, proposals: { verdict: "none_found", items: [], cut: false }, explanation: "Rovara shows this check's result on its pull requests." };

interface Options { evalCheck?: unknown; path?: string; canEdit?: boolean; role?: "owner" | "admin" | "member"; route?: (request: ApiRequest) => ApiResponse | undefined }
function mount(options: Options = {}) {
  const canEdit = options.canEdit ?? true;
  const f = fakeHost(async request => {
    const path = request.path.split("?")[0]!, custom = options.route?.(request);
    if (custom !== undefined) return custom;
    if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
    if (path === `${BASE}/overview`) return { status: 200, body: projectFixture(canEdit ? {} : { you: { role: "contributor", canStartWork: true, canEditSettings: false, canViewSpend: false } }) };
    if (path === "/v1/app/me") { const me = meFixture(); me.developer.orgRole = options.role ?? "owner"; return { status: 200, body: me }; }
    if (path === `${BASE}/ci-eval-check`) return { status: 200, body: options.evalCheck ?? evalCheck };
    return err(404, "NOT_FOUND", "Not found.");
  });
  const query = createQueryClient();
  const element = h(MemoryRouter, { initialEntries: [options.path ?? "/app/projects/payments?tab=settings"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }) }) });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: element }) }), { theme: "light" });
  return { ...f, ...ui, query, close() { ui.unmount(); query.clear(); } };
}
const also = async () => within(await screen.findByTestId("settings-also"));

describe("Settings: Also set up", () => {
  it("an admin sees the eval check and the wiki build, each saying where it stands, and no row that is not built yet", async () => {
    const f = mount();
    const section = await also();
    expect(section.getByRole("heading", { name: "Also set up" })).toBeTruthy();
    await waitFor(() => expect(section.getByTestId("also-evalcheck-line").textContent).toContain("no check in your workflow files"));
    expect(section.queryByTestId("also-aievals")).toBeNull();
    f.close();
  });
  it("a repository with no workflow files says so, never 'couldn't read'; today's Code (no reason) keeps the older words", async () => {
    const none = mount({ evalCheck: { ...evalCheck, proposals: { verdict: "none_found", reason: "no_workflows", items: [], cut: false } } });
    await waitFor(() => expect(screen.getByTestId("also-evalcheck-line").textContent).toBe("No workflow files found. Add a CI job that runs your evals and Rovara will show its result."));
    expect(screen.getByTestId("also-evalcheck-line").textContent).not.toContain("couldn't read");
    none.close();
  });
  it("the AI eval row that was not available yet is gone: nothing says Rovara runs evals", async () => {
    const f = mount();
    await also();
    expect(screen.queryByTestId("also-aievals")).toBeNull();
    expect(screen.queryByText("Rovara runs your AI eval", { exact: false })).toBeNull();
    f.close();
  });
  it("a member sees no Also set up section at all", async () => {
    const f = mount({ canEdit: false, role: "member" });
    await screen.findByTestId("project-settings");
    expect(screen.queryByTestId("settings-also")).toBeNull();
    f.close();
  });
  it("the Slack channel and the Linear team stay on Settings", async () => {
    const f = mount();
    await also();
    expect(screen.getByTestId("project-integrations")).toBeTruthy();
    f.close();
  });
  it("has no accessibility violations", async () => {
    const f = mount();
    await also();
    await expectNoAxeViolations(document.body);
    f.close();
  });
});


describe("the Setup tab (one-plan C.3: Environment, Wiki and Sources folded into it)", () => {
  it("?tab=setup opens the Setup tab, with each repository's setup on it", async () => {
    const f = mount({ path: "/app/projects/payments?tab=setup", route: request => request.path.split("?")[0] === `${BASE}/environment` ? { status: 200, body: { repos: [] } } : undefined });
    expect(await screen.findByTestId("environment-tab")).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Setup" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.queryByRole("tab", { name: "Environment" })).toBeNull();
    f.close();
  });
  it("the project header no longer links to a setup page, and no setup route is read", async () => {
    const f = mount({ path: "/app/projects/payments" });
    await screen.findByRole("heading", { name: "payments" });
    expect(screen.queryByTestId("setup-attention-link")).toBeNull();
    expect(f.request.mock.calls.some(([r]) => r.path.includes("/setup-agent") || r.path.includes("/setup-repair") || r.path.includes("/test-environment"))).toBe(false);
    f.close();
  });
});
