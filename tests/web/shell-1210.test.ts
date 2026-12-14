// @vitest-environment jsdom
// One-plan shell lane: the project's three tabs and their old addresses, the Setup tab's capabilities (a gap is "Not checked", never a red stop), the five admin pages with no placeholder,
// the limit tree (each money number once, in plain words), and Rovara's pick in Give work (no Quick or Full).
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import type { ProjectProfile } from "@agentx/contracts/web";
import { resolveAddress } from "../../packages/ui/src/screens/project/project-address.js";
import { Capabilities, testDetailOf } from "../../packages/ui/src/screens/project/capabilities/Capabilities.js";
import { ADMIN_SECTIONS, visibleAdminSections } from "../../packages/ui/src/screens/admin/admin-nav.js";
import { LimitTree } from "../../packages/ui/src/screens/admin/spend-limits/LimitTree.js";
import { PICK_WORDS, PICK_UNSIZED_WORDS } from "../../packages/ui/src/screens/session/StartComposer.js";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { SidebarFallback } from "../../packages/ui/src/shell/SidebarFallback.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { navFixture } from "./support/fixtures.js";
import { renderUi } from "./support/render.js";
import { bannedWordsIn } from "./support/banned-words.js";

afterEach(cleanup);
const offered = { sources: false, skills: true };
const at = (search: string, hash = "") => resolveAddress(new URLSearchParams(search), hash, offered);

describe("the project page has three tabs; every old address opens the tab it folded into (Sources only where this install offers it)", () => {
 it.each([
  ["", "tasks", ""], ["?tab=setup", "setup", "?tab=setup"], ["?tab=environment", "setup", "?tab=setup"], ["?tab=environment&secret=NPM_TOKEN", "setup", "?tab=setup&secret=NPM_TOKEN"],
  ["?tab=setup&view=ask&page=p1", "setup", "?tab=setup"], ["?tab=sources", "tasks", ""], ["?tab=how-we-work&step=build", "settings", "?tab=settings&step=build"],
  ["?tab=lessons", "settings", "?tab=settings"], ["?tab=people", "settings", "?tab=settings"], ["?slack=connected", "settings", "?tab=settings&slack=connected"], ["?tab=nonsense", "tasks", ""],
 ])("%s", (search, tab, canonical) => {
  const address = at(search);
  expect(address.tab).toBe(tab);
  expect(address.search).toBe(canonical);
 });
 it("Lessons and People keep the section they opened", () => {
  expect(at("?tab=lessons").hash).toBe("#learned");
  expect(at("?tab=people").hash).toBe("#people");
 });
});

function mountWith(element: ReturnType<typeof h>, answer: (path: string) => ApiResponse) {
 const f = fakeHost(async request => answer(request.path));
 const query = createQueryClient();
 query.setQueryData(["nav"], navFixture());
 renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineAppearance, null, h(MemoryRouter, { initialEntries: ["/"], children: h(Routes, {}, h(Route, { path: "/", element })) })) }) }));
 return f;
}
const profile = (): ProjectProfile => ({ projectId: "orders", version: 2, updatedAt: new Date(Date.now() - 2 * 3_600_000).toISOString(), units: [
 { path: "orders-web", language: ["TypeScript"], read: { state: "verified", source: "scan" }, build: { state: "verified", source: "scan" },
  test: { state: "verified", source: "ci", value: { command: "npm test", tests: 312, minutes: 2, baselineRef: "b/1" } },
  app: { state: "missing", source: "scan", gap: { why: "DATABASE_URL is read at start (server/db.ts:4).", fix: { id: "add_secret", label: "Add DATABASE_URL", allowed: true } } }, ci: { state: "verified", source: "ci" } },
 { path: "orders-api", language: ["Python"], read: { state: "verified", source: "scan" }, app: { state: "not_needed", source: "agent" } },
] });

describe("Setup: what Rovara can check here", () => {
 it("each capability is Works, Not checked or Not needed; a missing secret is a gap with its fix, never a stop", async () => {
  mountWith(h(Capabilities, { project: "orders", canEdit: true }), path => path === "/v1/app/projects/orders/profile" ? { status: 200, body: profile() } : { status: 404, body: {} });
  const units = await screen.findAllByTestId("capabilities-unit");
  expect(within(units[0]!).getByTestId("capability-test").textContent).toContain("Works · npm test · 312 tests");
  expect(within(units[0]!).getByTestId("capability-app").textContent).toContain("Not checked");
  expect(within(units[0]!).getByTestId("capability-gap-app").textContent).toContain("DATABASE_URL is read at start");
  // The fix link goes to the project's secrets on the same tab (EnvironmentTab wraps them in #project-secrets), never to an empty anchor.
  expect(within(units[0]!).getByRole("link", { name: "Add DATABASE_URL" }).getAttribute("href")).toBe("#project-secrets");
  expect(within(units[1]!).getByTestId("capability-app").textContent).toContain("Not needed");
  expect(within(units[1]!).getByTestId("capability-build").textContent).toContain("Not checked yet");
  const text = document.body.textContent ?? "";
  expect(text).not.toMatch(/Stopped|Failed|Error/u);
  expect(bannedWordsIn(text)).toEqual([]);
 });
 it("a test run that passed clean with no countable report reads Ran clean, never 0 tests; a counted run keeps its count", async () => {
  const facts = profile();
  facts.units[0]!.test = { state: "verified", source: "scan", value: { command: "npm run test", tests: 0, minutes: 1, baselineRef: "" } };
  mountWith(h(Capabilities, { project: "orders", canEdit: true }), path => path === "/v1/app/projects/orders/profile" ? { status: 200, body: facts } : { status: 404, body: {} });
  const units = await screen.findAllByTestId("capabilities-unit");
  expect(within(units[0]!).getByTestId("capability-test").textContent).toContain("Works · npm run test · Ran clean");
  expect(within(units[0]!).getByTestId("capability-test").textContent).not.toContain("0 tests");
  expect(testDetailOf({ command: "npm test", tests: 312, baselineRef: "b/1" })).toBe("npm test · 312 tests");
  expect(testDetailOf({ command: "npm test", tests: 0, baselineRef: "" })).toBe("npm test · Ran clean");
 });
 it("draws the real facts: the test command, the app's start command and port, and each variable a person must add, with one link to the secrets", async () => {
  const facts = profile();
  facts.units[1]!.app = { state: "verified", source: "scan", value: { start: "npm run dev", port: 3000, health: "/health", pages: ["/"], services: [], env: [{ name: "SESSION_SECRET", kind: "rovara_makes" }, { name: "STRIPE_KEY", kind: "person" }, { name: "DATABASE_URL", kind: "person" }] } };
  mountWith(h(Capabilities, { project: "orders", canEdit: true }), path => path === "/v1/app/projects/orders/profile" ? { status: 200, body: facts } : { status: 404, body: {} });
  const units = await screen.findAllByTestId("capabilities-unit");
  expect(within(units[1]!).getByTestId("capability-app").textContent).toContain("Works · npm run dev on port 3000");
  expect(within(units[1]!).queryByTestId("capability-env-SESSION_SECRET")).toBeNull();
  for (const name of ["STRIPE_KEY", "DATABASE_URL"]) {
   expect(within(within(units[1]!).getByTestId("capability-env-" + name)).getByRole("link", { name: "Add it: " + name }).getAttribute("href")).toBe("#project-secrets");
  }
  // A reader who may not edit sees the names and no link.
  cleanup();
  mountWith(h(Capabilities, { project: "orders", canEdit: false }), path => path === "/v1/app/projects/orders/profile" ? { status: 200, body: facts } : { status: 404, body: {} });
  const readOnly = (await screen.findAllByTestId("capabilities-unit"))[1]!;
  expect(within(readOnly).getByTestId("capability-env-STRIPE_KEY").textContent).toContain("STRIPE_KEY");
  expect(within(readOnly).queryByRole("link", { name: /Add it/u })).toBeNull();
 });
 it("a Code that does not serve the profile yet: every capability Not checked yet, calmly", async () => {
  mountWith(h(Capabilities, { project: "orders", canEdit: true }), () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Rovara has not checked this project yet." } } }));
  expect((await screen.findByTestId("capabilities-never")).textContent).toContain("Nothing here stops a task");
  // The old line said Rovara checks "the first time a task runs here", which is not when it checks any more.
  expect(screen.getByTestId("capabilities-never").textContent).not.toContain("first time a task runs");
  expect(screen.getAllByText("Not checked yet")).toHaveLength(5);
  expect(screen.queryByRole("alert")).toBeNull();
 });
});

// Beta 12-14: after a clean Get ready the top card said "Test: Not checked ... Run Get ready" right under an Environment block that said "Check Tests ... passed". The card now reads Get ready's own result when it is newer than the profile.
describe("Setup: the Test card reads Get ready's result", () => {
 const baselineGap = { why: "The tests ran, but the failing tests were not saved as a baseline.", fix: { id: "run_setup", label: "Run Get ready", allowed: true } };
 const unproven = (): ProjectProfile => { const facts = profile();facts.updatedAt = "2026-12-14T07:00:00.000Z";facts.units[0]!.test = { state: "missing", source: "scan", gap: baselineGap };return facts; };
 const run = (over: Record<string, unknown> = {}) => ({ status: "done", startedAt: "2026-12-14T08:15:00.000Z", todos: [], cost: { aiCents: 0 }, repos: [{ repo: "orders", readiness: { key: "ready", words: "Ready", detail: "" }, asks: [], pending: [], notes: [], aiCents: 0 }],
  report: { headline: "Ready", validation: [{ repo: "orders", install: "passed", checks: { passed: 1, failed: 0, slow: 0, notRun: 0, total: 1 }, cleanCopy: "checked", sources: "" }], actionRequired: [] }, ...over });
 const answer = (facts: ProjectProfile, view: unknown) => (path: string): ApiResponse => path === "/v1/app/projects/orders/profile" ? { status: 200, body: facts } : path === "/v1/app/projects/orders/environment/session" ? (view === undefined ? { status: 404, body: { error: { code: "NOT_FOUND", message: "no" } } } : { status: 200, body: view }) : { status: 404, body: {} };
 it("says Works, and drops the baseline gap, when a newer Get ready passed the tests cleanly", async () => {
  mountWith(h(Capabilities, { project: "orders", canEdit: true }), answer(unproven(), run()));
  const unit = (await screen.findAllByTestId("capabilities-unit"))[0]!;
  await waitFor(() => { expect(within(unit).getByTestId("capability-test").textContent).toContain("Works"); });
  expect(within(unit).getByTestId("capability-test").textContent).toContain("passed in Get ready");
  expect(within(unit).queryByTestId("capability-gap-test")).toBeNull();
  expect(document.body.textContent).not.toContain("not saved as a baseline");
  // The other rows are the profile's own.
  expect(within(unit).getByTestId("capability-app").textContent).toContain("Not checked");
 });
 it("keeps the profile's own row when Get ready is older than the profile, still going, failed, or had a failing check", async () => {
  const cases: Array<[string, unknown]> = [
   ["older", run({ startedAt: "2026-12-14T06:00:00.000Z" })], ["running", run({ status: "running" })], ["no run", undefined],
   ["needs you", run({ repos: [{ repo: "orders", readiness: { key: "needs_you", words: "Needs you", detail: "" }, asks: [], pending: [], notes: [], aiCents: 0 }] })],
   ["failing check", run({ report: { headline: "", validation: [{ repo: "orders", install: "passed", checks: { passed: 1, failed: 1, slow: 0, notRun: 0, total: 2 }, cleanCopy: "checked", sources: "" }], actionRequired: [] } })],
  ];
  for (const [name, view] of cases) {
   mountWith(h(Capabilities, { project: "orders", canEdit: true }), answer(unproven(), view));
   const unit = (await screen.findAllByTestId("capabilities-unit"))[0]!;
   await new Promise(resolve => setTimeout(resolve, 20));
   expect(within(unit).getByTestId("capability-test").textContent, name).toContain("Not checked");
   expect(within(unit).getByTestId("capability-gap-test").textContent, name).toContain("not saved as a baseline");
   cleanup();
  }
 });
});

describe("Admin is five pages", () => {
 it("five sections, no placeholder, models and data inside the pages that own them", () => {
  expect(ADMIN_SECTIONS.map(section => section.label)).toEqual(["Models and spending", "Policy", "People", "Integrations", "Audit"]);
  const tabs = ADMIN_SECTIONS.flatMap(section => section.tabs.map(tab => tab.to));
  for (const gone of ["/app/admin/money/alerts", "/app/admin/people/teams", "/app/admin/people/sign-in", "/app/admin/audit/agent-runs", "/app/admin/audit/export"]) expect(tabs).not.toContain(gone);
  expect(tabs).toContain("/app/admin/ai-spending");
  expect(tabs).toContain("/app/admin/data");
  expect(visibleAdminSections("member").flatMap(section => section.tabs.map(tab => tab.label))).toEqual(["Asks"]);
 });
 it("the old placeholder addresses open real pages", () => {
  const admin = appRoutes({ ...navFixture().features, admin: true }).find(route => route.path === "/app")!.children!.find(route => route.path === "admin/*")!;
  const redirects: Record<string, string> = Object.fromEntries((admin.children ?? []).filter(route => route.element !== undefined && route.path !== undefined).map((route): [string, string] => [route.path ?? "", (route.element as { props: { to: string } }).props.to]));
  expect(redirects).toMatchObject({ "money/alerts": "/app/admin/money/budgets", "people/teams": "/app/admin/people", "people/sign-in": "/app/admin/people", "audit/agent-runs": "/app/admin/audit", "audit/export": "/app/admin/audit" });
 });
});

function themed(element: ReturnType<typeof h>) { renderUi(h(MantineAppearance, null, element)); }
describe("one limit tree: each number once, plain words, no 'No limit'", () => {
 const limits = { defaults: { companyMonthlyUsd: 500, memberMonthlyUsd: null, projectMonthlyUsd: null, taskUsd: null, upkeepMonthlyUsd: 25, answersMonthlyUsd: 20 }, companyId: "org_aaaaaaaaaaaaaaaaaaaa", lists: { projects: [{ id: "orders", monthlyUsd: 100, version: 1 }], people: [] }, partial: false, max: {} };
 it("draws the company, the task, the overrides and background work, and what happens at each", () => {
  themed(h(MemoryRouter, {}, h(LimitTree, { limits, task: { version: 1, canChange: true, defaultUsd: 5, ceilingUsd: 5, keepGoingStepUsd: 2.5, hardCapUsd: null } })));
  const tree = screen.getByTestId("limit-tree"), text = tree.textContent ?? "";
  expect(within(screen.getByTestId("limit-company")).getByText("$500.00")).toBeTruthy();
  // The company limit holds new work AND stops what is running; the project and person limits are hard stops an admin raises (no "Keep going" past them).
  expect(screen.getByTestId("limit-company").textContent).toContain("New work waits, and running tasks stop");
  expect(screen.getByTestId("limit-project").textContent).toContain("Stops; an admin raises it");
  expect(screen.getByTestId("limit-person").textContent).toContain("Stops; an admin raises it");
  expect(screen.getByTestId("limit-project").textContent).not.toContain("Pauses and asks");
  expect(screen.getByTestId("limit-task").textContent).toContain("$5.00");
  expect(screen.getByTestId("limit-task").textContent).toContain("Pauses and asks once");
  expect(screen.getByTestId("limit-project").textContent).toContain("1 with their own limit");
  expect(screen.queryByTestId("limit-cap")).toBeNull();
  expect(text).not.toMatch(/No limit/u);
  for (const amount of ["$500.00", "$5.00", "$25.00", "$20.00"]) expect(text.split(amount).length - 1).toBe(1);
 });
 it("the hard cap per task shows only when there is one, saying no raise passes it", () => {
  themed(h(MemoryRouter, {}, h(LimitTree, { limits, task: { version: 1, canChange: false, defaultUsd: null, ceilingUsd: 10, keepGoingStepUsd: 5, hardCapUsd: 50 } })));
  expect(screen.getByTestId("limit-cap").textContent).toContain("No raise or Keep going goes past it.");
  // The cap is the company's own setting, not Rovara's: it says who sets it, and nothing on the tree claims a limit is "Set by Rovara".
  expect(within(screen.getByTestId("limit-cap")).getByTestId("company-cap").textContent).toBe("Company cap: an admin sets it");
  expect(screen.getByTestId("limit-tree").textContent).not.toContain("Set by Rovara");
  expect(screen.getByTestId("limit-cap").textContent).toContain("$50.00");
 });
});

describe("Give work: Rovara's pick, never Quick or Full", () => {
 it("the words say what Start will do and why, and both ask before building", () => {
  expect(bannedWordsIn([PICK_UNSIZED_WORDS, ...Object.values(PICK_WORDS).flatMap(words => [words.name, words.line, words.why, words.switchTo])].join(" "))).toEqual([]);
  expect(PICK_WORDS.full.line).toContain("ask you to approve");
  expect(PICK_WORDS.quick.line).toContain("for you to approve");
 });
});

// Cloud's page policy (Trusted Types) blocks the style tag Mantine writes by innerHTML for responsive style props and SimpleGrid; the page then fails to draw (found on the Setup tab in a real browser).
describe("the new screens use no responsive Mantine style props", () => {
 it.each(["packages/ui/src/screens/today/TodayScreen.tsx", "packages/ui/src/screens/project/capabilities/Capabilities.tsx", "packages/ui/src/screens/admin/spend-limits/LimitTree.tsx"])("%s", file => {
  const code = readFileSync(file, "utf8").split("\n").filter(line => !/^\s*(\/\/|\{\/\*)/u.test(line)).join("\n");
  expect(code).not.toMatch(/<SimpleGrid\b|=\{\{\s*base:/u);
 });
});

describe("the sidebar while its code loads", () => {
 it("draws the daily places and the projects from the nav already read, never an empty column", async () => {
  const nav = navFixture();
  renderUi(h(MantineAppearance, { children: h(MemoryRouter, { initialEntries: ["/app"], children: h(SidebarFallback, { nav }) }) }));
  const menu = screen.getByRole("navigation", { name: "Workspace, loading" });
  expect(within(menu).getByRole("link", { name: "Today" }).getAttribute("href")).toBe("/app");
  expect(within(menu).getByRole("link", { name: "Tasks" }).getAttribute("href")).toBe("/app/live");
  for (const project of nav.projects) expect(within(menu).getByText(project.name)).toBeTruthy();
 });
});
