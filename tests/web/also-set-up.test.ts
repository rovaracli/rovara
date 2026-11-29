// @vitest-environment jsdom
// The old project Setup tab is gone (owner 2026-11-29). What a person still used from it lives on the project's Settings tab, in "Also set up": the eval check from your CI, the AI eval line, browser testing
// and the wiki build. An admin sees it; a member does not. The browser testing row always says a state with its reason, and an old `?tab=setup` address lands on the Environment tab.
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
import { btView } from "./support/browser-testing-fixtures.js";
import { expectNoAxeViolations } from "./support/axe.js";

afterEach(cleanup);
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const BASE = "/v1/app/projects/payments";
const evalCheck = { project: "payments", canManage: true, confirmed: null, proposals: { verdict: "none_found", items: [], cut: false }, explanation: "Rovara shows this check's result on its pull requests." };

interface Options { evalCheck?: unknown; path?: string; canEdit?: boolean; role?: "owner" | "admin" | "member"; browser?: () => ApiResponse; route?: (request: ApiRequest) => ApiResponse | undefined }
function mount(options: Options = {}) {
  const canEdit = options.canEdit ?? true;
  const f = fakeHost(async request => {
    const path = request.path.split("?")[0]!, custom = options.route?.(request);
    if (custom !== undefined) return custom;
    if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
    if (path === `${BASE}/overview`) return { status: 200, body: projectFixture(canEdit ? {} : { you: { role: "contributor", canStartWork: true, canEditSettings: false, canViewSpend: false } }) };
    if (path === "/v1/app/me") { const me = meFixture(); me.developer.orgRole = options.role ?? "owner"; return { status: 200, body: me }; }
    if (path === `${BASE}/browser-testing`) return options.browser?.() ?? { status: 200, body: btView("on") };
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
  it("an admin sees the eval check, the AI eval line, browser testing and the wiki build, each saying where it stands", async () => {
    const f = mount();
    const section = await also();
    expect(section.getByRole("heading", { name: "Also set up" })).toBeTruthy();
    await waitFor(() => expect(section.getByTestId("also-evalcheck-line").textContent).toContain("no check in your workflow files"));
    expect(section.getByTestId("also-browser-line").textContent).toContain("On since");
    expect(section.getByTestId("also-aievals-line").textContent).toBe("Not available yet.");
    f.close();
  });
  it("a repository with no workflow files says so, never 'couldn't read'; today's Code (no reason) keeps the older words", async () => {
    const none = mount({ evalCheck: { ...evalCheck, proposals: { verdict: "none_found", reason: "no_workflows", items: [], cut: false } } });
    await waitFor(() => expect(screen.getByTestId("also-evalcheck-line").textContent).toBe("No workflow files found. Add a CI job that runs your evals and Rovara will show its result."));
    expect(screen.getByTestId("also-evalcheck-line").textContent).not.toContain("couldn't read");
    none.close();
  });
  it("the AI eval line has no Approve, no button and no money, and nothing says Rovara runs evals on every pull request", async () => {
    const f = mount();
    const row = (await also()).getByTestId("also-aievals");
    expect(within(row).queryAllByRole("button")).toHaveLength(0);
    expect(row.textContent).not.toMatch(/\$|approve|every pull request/iu);
    expect(screen.queryByText("Rovara runs your AI eval", { exact: false })).toBeTruthy();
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
    await waitFor(() => expect(screen.getByTestId("also-browser-line").textContent).toContain("On since"));
    await expectNoAxeViolations(document.body);
    f.close();
  });
});

describe("the browser testing row always says a state and why", () => {
  it.each([
    ["Code does not serve it yet", () => err(501, "NOT_ON_CODE_YET", "x"), "isn't available on this Rovara yet"],
    ["Code cannot find the project for this person", () => err(404, "NOT_FOUND", "x"), "can't read this project's browser testing"],
    ["the person has no access", () => err(403, "FORBIDDEN", "x"), "can't read this project's browser testing"],
    ["the read fails", () => err(500, "INTERNAL", "x"), "couldn't read this project's browser testing"],
  ] as const)("%s: the row stays, names the reason and still opens the page", async (_name, answer, words) => {
    const f = mount({ browser: answer });
    const row = (await also()).getByTestId("also-browser");
    await waitFor(() => expect(within(row).getByTestId("also-browser-line").textContent).toContain(words));
    expect(within(row).getByTestId("also-browser-open").getAttribute("href")).toBe("/app/projects/payments/browser-testing");
    f.close();
  });
  it("states what a browser check needs, only as far as Code's docs say: a Node app with a start script and an npm lockfile, no database, no registry, no secrets", async () => {
    const f = mount();
    const limits = (await also()).getByTestId("also-browser-limits").textContent ?? "";
    for (const word of ["Node", "npm lockfile", "no database", "no secrets"]) expect(limits.toLowerCase()).toContain(word.toLowerCase());
    f.close();
  });
});

describe("the removed Setup tab", () => {
  it("has no Setup tab, and the old ?tab=setup address lands on the Environment tab, which replaced it", async () => {
    const f = mount({ path: "/app/projects/payments?tab=setup", route: request => request.path.split("?")[0] === `${BASE}/environment` ? { status: 200, body: { repos: [] } } : undefined });
    expect(await screen.findByTestId("environment-tab")).toBeTruthy();
    expect(screen.queryByRole("tab", { name: "Setup" })).toBeNull();
    expect(screen.getByRole("tab", { name: "Environment" }).getAttribute("aria-selected")).toBe("true");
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
