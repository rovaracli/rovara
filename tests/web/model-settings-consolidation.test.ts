// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { h } from "./support/h.js";

beforeEach(() => localStorage.clear());
const SONNET = "claude-sonnet-5-5", HAIKU = "claude-haiku-5-5";
const orgId = "org_aaaaaaaaaaaaaaaaaaaa", developerId = "a".repeat(64);
const features = { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false };
const unavailable = { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Not available yet." } } };
function mount({ path = "/app/admin/ai-spending", role = "owner", width = 1280, overrides = {}, respond }: { path?: string; role?: "owner" | "admin" | "member"; width?: number; overrides?: Record<string, ApiResponse>; respond?: (r: ApiRequest) => ApiResponse | undefined } = {}) {
 const liveFeatures = { ...features, admin: role !== "member" };
 const identity = { developer: { id: developerId, name: "Priya", orgRole: role }, org: { orgId, name: "Acme", plan: "team" }, identities: [] };
 const nav = AppNavSchema.parse({ me: { developerId, name: "Priya", orgRole: role }, org: { name: "Acme" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features: liveFeatures });
 const steps = ["understand", "plan", "plan_check", "build", "code_review", "security_review", "pull_request"].map(stage => ({ stage, setting: null, refused: false, effective: { model: stage === "understand" ? HAIKU : SONNET, companyDefault: true } }));
 steps.find(step => step.stage === "security_review")!.refused = true;
 const bodies: Record<string, unknown> = {
  "/v1/app/me": identity, "/v1/app/nav": nav,
  "/v1/app/github/installations": { installations: [{ installationId: 7, accountLogin: "Acme", accountType: "Organization", repositorySelection: "all", status: "active" }] },
  "/v1/app/connections": { connections: [] },
  "/v1/app/org/model-policy": { revision: 1, canChange: role !== "member", migratesOnSave: false, rules: { sources: "all", rovaraAi: "fallback", makersAllowed: "all", minimumTier: "small" }, pins: {} },
  "/v1/app/org/agent-models": { revision: 1, steps, offered: [SONNET, HAIKU], canChange: true },
  "/v1/app/org/learning-model": { model: HAIKU, source: "install", offered: [SONNET, HAIKU], preselect: HAIKU, canChange: true },
  "/v1/app/org/agent-ai": { version: 1, source: "openrouter_key", choices: [{ source: "openrouter_key", available: true }] },
  "/v1/app/org/settings": { version: 1, modelGateway: { ready: true }, settings: { budgets: { companyMonthlyUsdMicros: 500_000_000 } } },
  "/v1/app/org/model-sources": { orgId, developerId, revision: 1, order: ["openrouter_key"], sources: [{ source: "openrouter_key", available: true, connected: true, inOrder: true }] },
 };
 const f = fakeHost(async (r: ApiRequest) => respond?.(r) ?? overrides[r.path] ?? (r.path in bodies ? { status: 200, body: bodies[r.path] } : unavailable));
 f.host.features.admin = liveFeatures.admin; f.host.kind = "web"; f.host.viewport = { width: () => width, subscribe: () => () => undefined };
 const query = createQueryClient(); query.setQueryData(["nav"], nav);
 const router = createMemoryRouter(appRoutes(liveFeatures), { initialEntries: [path] });
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...f, ...ui, query, router, identity, bodies, close() { ui.unmount(); router.dispose(); query.clear(); } };
}
// The one AI page (model system slice 7): at /app/admin/ai-spending an owner or admin changes the company's models, rules and pinned jobs; a member reads them. Setup (onboarding) keeps only
// who pays and the monthly limit, with a line saying Rovara picks the models.
async function loaded() { await waitFor(() => expect(screen.queryByRole("heading", { name: "Models Rovara can use" }) ?? screen.queryByTestId("ai-spend-step")).toBeTruthy(), { timeout: 5000 }); }
async function setupLoaded() { await screen.findByLabelText(/Company monthly limit/u, {}, { timeout: 5000 }); }

for (const path of ["/app/admin/ai-spending", "/app/onboard?step=ai"]) it(`uses the same connection controls and no second model picker at ${path}`, async () => {
 const g2 = path === "/app/admin/ai-spending";
 const f = mount({ path });
 try {
  if (g2) {
   await loaded();
   // One page: the sources section header keeps the one source-order control, the models are in their own sections, and there is no second settings stack or per-step table.
   expect(within(await screen.findByRole("region", { name: "Source inventory" })).getByRole("button", { name: "Change order" })).toBeTruthy();
   expect(screen.queryByRole("region", { name: "Company AI connections" })).toBeNull();
   expect(screen.queryByRole("region", { name: "AI models for each step" })).toBeNull();
   expect(screen.queryByRole("button", { name: "Change a model" })).toBeNull();
   for (const label of ["Plan model", "Plan check model", "Build model", "Code review model", "Pull request feedback model", "Learning model"]) expect(await screen.findByLabelText(label)).toBeTruthy();
   expect(screen.queryByLabelText("Company model")).toBeNull();
   expect(within(screen.getByRole("table", { name: "Models offered to the company" })).getByText("Claude Sonnet 5.5")).toBeTruthy();
  } else {
   await setupLoaded();
   const connections = screen.getByRole("region", { name: "Company AI connections" });
   expect(within(connections).getByRole("button", { name: "Change source order" })).toBeTruthy();
   expect(screen.getByText(/Rovara picks the models for each task/u)).toBeTruthy();
   expect(screen.queryByRole("combobox", { name: /model/iu })).toBeNull();
   expect(screen.queryByTestId("step-models")).toBeNull();
  }
  expect(f.request.mock.calls.every(([r]) => r.method === "GET")).toBe(true);
  await expectNoAxeViolations(f.container);
 } finally { f.close(); }
});

for (const [path, hash] of [
 ["/app/admin/models", "ai-models"], ["/app/admin/models/sources", "ai-connections"], ["/app/admin/models/available", "ai-models"], ["/app/admin/models/steps", "ai-models"], ["/app/admin/agent-ai", "ai-connections"], ["/app/admin/learning-ai", "ai-connections"], ["/app/admin/second-review", "ai-models"], ["/app/agents/new", "ai-models"], ["/app/agents/agt_aaaaaaaaaaaaaaaaaaaa/edit", "ai-models"],
] as const) for (const role of ["owner", "member"] as const) it(`redirects ${role} ${path} to its replacement section and focuses it after loading`, async () => {
 const scroll = vi.fn(); const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView"); HTMLElement.prototype.scrollIntoView = scroll;
 const f = mount({ path: path + "?project=web", role });
 try {
  await loaded(); expect(f.router.state.location).toMatchObject({ pathname: "/app/admin/ai-spending", search: "?project=web", hash: `#${hash}` });
  await waitFor(() => expect(document.activeElement).toBe(document.getElementById(hash)));
  expect(scroll).toHaveBeenCalled();
  expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/models")).toBe(false);
  if (role === "member") expect(screen.queryAllByRole("combobox").every(select => (select as HTMLSelectElement).disabled)).toBe(true);
 } finally { f.close(); if (original) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", original); else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView"); }
});

for (const role of ["owner", "admin", "member"] as const) it.each(["/app/admin/ai-spending", "/app/admin/models/steps"])(`${role} has the appropriate administration menu at %s`, async path => {
 const f = mount({ path, role });
 try {
  await loaded();
  expect(f.router.state.location.pathname).toBe("/app/admin/ai-spending");
  if (path === "/app/admin/models/steps") expect(f.router.state.location.hash).toBe("#ai-models");
  if (role === "member") {
   expect(screen.queryByRole("navigation", { name: "Administration" })).toBeNull();
   expect(screen.queryByRole("link", { name: "People and access" })).toBeNull();
  } else {
   const menu = screen.getByRole("navigation", { name: "Administration" });
   expect(within(menu).getByRole("link", { name: "People and access" }).getAttribute("href")).toBe("/app/admin/people");
  }
 } finally { f.close(); }
});

it("gives a narrow-screen member only the read-only page, even if a stale server response advertises edits", async () => {
 const f = mount({ role: "member", width: 375, overrides: { "/v1/app/org/model-policy": { status: 200, body: { revision: 1, canChange: true, migratesOnSave: false, rules: { sources: "all", rovaraAi: "fallback", makersAllowed: "all", minimumTier: "small" }, pins: {} } } } });
 try {
  await loaded(); await screen.findByLabelText("Build model");
  expect(screen.queryAllByRole("combobox").every(select => (select as HTMLSelectElement).disabled)).toBe(true);
  expect(screen.queryByRole("button", { name: /^(Save|Discard|Show the cost|Let Rovara pick)/u })).toBeNull();
  expect(screen.queryByRole("navigation", { name: "Administration" })).toBeNull();
  expect(f.request.mock.calls.map(([r]) => r.path).filter(path => path.startsWith("/v1/app/org/")).sort()).toEqual(["/v1/app/org/agent-models", "/v1/app/org/learning-model", "/v1/app/org/model-policy"]);
  await expectNoAxeViolations(f.container);
  await act(async () => { await f.router.navigate("/app/admin/people"); });
  await screen.findByRole("heading", { name: "Not found" });
  expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/org/members")).toBe(false);
 } finally { f.close(); }
});

it("drops an admin's drafts and privileged controls when their live role becomes member", async () => {
 const f = mount();
 try {
  await loaded(); fireEvent.change(await screen.findByLabelText("Build model"), { target: { value: HAIKU } });
  await screen.findByTestId("ai-save-bar");
  f.identity.developer.orgRole = "member";
  await act(async () => { await f.query.invalidateQueries({ queryKey: ["admin", "identity"] }); });
  await waitFor(() => expect(screen.queryByTestId("ai-save-bar")).toBeNull());
  await waitFor(() => expect(screen.queryAllByRole("combobox").every(select => (select as HTMLSelectElement).disabled)).toBe(true));
  expect(screen.queryByRole("region", { name: "Company AI connections" })).toBeNull();
  expect(f.query.getQueriesData({ queryKey: ["admin", "lane-c"] })).toEqual([]);
  expect(f.request.mock.calls.every(([r]) => r.method === "GET" || r.path.endsWith("/model-policy/preview"))).toBe(true);
 } finally { f.close(); }
});

it("keeps supported rows usable when learning is unavailable", async () => {
 const f = mount({ overrides: { "/v1/app/org/learning-model": unavailable } });
 try {
  await loaded(); await screen.findByTestId("learning-model-read-error");
  expect(await screen.findByLabelText("Build model")).toBeTruthy();
  expect(within(screen.getByTestId("learning-model-card")).queryByRole("button")).toBeNull();
 } finally { f.close(); }
});

for (const [path, row] of [["/v1/app/org/agent-ai", "source"], ["/v1/app/org/settings", "settings"]] as const) for (const status of [501, 403]) it(`says only the ${row} read failed with ${status} on setup, with the words fixed`, async () => {
 const f = mount({ path: "/app/onboard?step=ai", overrides: { [path]: { status, body: unavailable.body } } });
 try {
  const error = await screen.findByTestId(`ai-spend-${row}-read-error`);
  expect(screen.queryByLabelText(/Company monthly limit/u)).toBeNull();
  expect(within(error.parentElement!).queryByRole("button", { name: "Try again" }) !== null).toBe(status !== 501);
 } finally { f.close(); }
});

for (const path of ["/app/admin/ai-spending", "/app/onboard?step=ai"]) it(`refreshes source, payer and the models after a verified source-order save without submitting a draft at ${path}`, async () => {
 // The rebuilt company page has no payer radios; its "Change order" button is in the sources section header and the saved order and the models re-read in place.
 const g2 = path === "/app/admin/ai-spending";
 let revision = 1;
 const f = mount({ path, respond: r => {
  if (r.path === "/v1/app/org/model-sources-order") { revision = 2; return { status: 200, body: { revision, order: ["rovara", "openrouter_key"] } }; }
  if (r.path === "/v1/app/org/model-sources") return { status: 200, body: { orgId, developerId, revision, order: revision === 1 ? ["openrouter_key", "rovara"] : ["rovara", "openrouter_key"], sources: ["openrouter_key", "rovara"].map(source => ({ source, available: true, connected: true, inOrder: true })) } };
  if (r.path === "/v1/app/org/agent-ai") return { status: 200, body: { version: revision, source: revision === 1 ? "openrouter_key" : "rovara", choices: ["openrouter_key", "rovara"].map(source => ({ source, available: true })) } };
  return undefined;
 } });
 try {
  if (g2) await loaded(); else { await setupLoaded(); expect(screen.getByText(/Task source: Your OpenRouter key/)).toBeTruthy(); }
  fireEvent.click(await screen.findByRole("button", { name: g2 ? "Change order" : "Change source order" }));
  fireEvent.click(await screen.findByRole("button", { name: "Move up, Rovara's AI" }));
  fireEvent.click(screen.getByRole("button", { name: "Review order" }));
  fireEvent.click(await screen.findByRole("button", { name: "Confirm source order" }));
  await screen.findByText("Source order verified."); fireEvent.click(screen.getByRole("button", { name: "Close" }));
  if (g2) {
   const first = () => within(screen.getByRole("list", { name: "Sources in order" })).getAllByRole("listitem")[0]!.textContent;
   await waitFor(() => expect(first()).toContain("Rovara's AI"));
   // The models and the AI record are read again behind it.
   await waitFor(() => expect(f.request.mock.calls.filter(([r]) => r.path === "/v1/app/org/agent-models").length).toBeGreaterThan(1));
   await waitFor(() => expect(f.request.mock.calls.filter(([r]) => r.path === "/v1/app/org/model-policy").length).toBeGreaterThan(1));
  } else {
   await screen.findByText(/Task source: Rovara's AI/);
   expect(screen.getByTestId("ai-spend-rovara").querySelector("input")).toHaveProperty("checked", true);
  }
  expect(f.request.mock.calls.filter(([r]) => r.method !== "GET").map(([r]) => r.path)).toEqual(["/v1/app/org/model-sources-order"]);
 } finally { f.close(); }
});

for (const state of ["unusable-source", "pending-cap", "gateway-unready", "task-unready", "default-ready", "ready"] as const) it(`setup checks persisted required AI state: ${state}`, async () => {
 const f = mount({ path: "/app/onboard?step=ai", ...(state === "pending-cap" ? { respond: (r: ApiRequest) => r.path === "/v1/app/org/settings" && r.method === "PUT" ? { status: 200, body: { pending: { approvalId: "pending-limit" } } } : undefined } : {}) });
 const taskBody = f.bodies["/v1/app/org/agent-models"] as { steps: Array<{ refused: boolean }> };
 if (state !== "task-unready") taskBody.steps.forEach(step => { step.refused = false; });
 if (state === "gateway-unready") f.bodies["/v1/app/org/settings"] = { version: 1, modelGateway: { ready: false, reason: "blocked" }, settings: { budgets: { companyMonthlyUsdMicros: 500_000_000 } } };
 if (state === "default-ready") f.bodies["/v1/app/org/agent-ai"] = { version: 1, source: null, effectiveSource: "rovara", sourceIsDefault: true, choices: [{ source: "rovara", available: true }] };
 if (state === "unusable-source") f.bodies["/v1/app/org/agent-ai"] = { version: 1, source: "openrouter_key", choices: [] };
 try {
  await setupLoaded(); await waitFor(() => expect(screen.queryByTestId("ai-spend-step")).toBeTruthy());
  const next = await screen.findByTestId("onboard-continue-repos");
  if (state === "pending-cap") fireEvent.change(await screen.findByLabelText(/Company monthly limit/u), { target: { value: "600" } });
  await waitFor(() => expect(next).toHaveProperty("disabled", state !== "ready" && state !== "default-ready"), { timeout: 5000 });
  if (state === "pending-cap") {
   fireEvent.click(within(screen.getByTestId("ai-spend-step")).getByRole("button", { name: "Save" })); await screen.findByTestId("ai-spend-saved");
   // A nominal write response whose follow-up read still shows the old limit cannot advance.
   await waitFor(() => expect(within(screen.getByTestId("ai-spend-step")).getByRole("button", { name: "Save" })).toHaveProperty("disabled", false));
   expect(f.request.mock.calls.some(([r]) => r.method === "PUT" && r.path.endsWith("settings"))).toBe(true);
  }
  fireEvent.click(next);
  await waitFor(() => expect(f.router.state.location.search).toBe((state === "ready" || state === "default-ready") ? "?step=repositories" : "?step=ai"));
 } finally { f.close(); }
});

it("disables setup Continue for required unsaved edits until a save is confirmed by reads", async () => {
 const f = mount({ path: "/app/onboard?step=ai", respond: r => {
  if (r.path === "/v1/app/org/settings" && r.method === "PUT") { f.bodies[r.path] = { version: 2, modelGateway: { ready: true }, settings: (r.body as { settings: unknown }).settings }; return { status: 200, body: f.bodies[r.path] }; }
  return undefined;
 } });
 (f.bodies["/v1/app/org/agent-models"] as { steps: Array<{ refused: boolean }> }).steps.forEach(step => { step.refused = false; });
 try {
  await setupLoaded(); await waitFor(() => expect(screen.getByTestId("onboard-continue-repos")).toHaveProperty("disabled", false));
  fireEvent.change(screen.getByLabelText(/Company monthly limit/u), { target: { value: "600" } });
  expect(screen.getByTestId("onboard-continue-repos")).toHaveProperty("disabled", true);
  fireEvent.click(within(screen.getByTestId("ai-spend-step")).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(f.router.state.location.search).toBe("?step=repositories"));
 } finally { f.close(); }
});

it("a new company with no saved source and no default: Save writes the shown Rovara's AI and setup continues (#255)", async () => {
 const f = mount({ path: "/app/onboard?step=ai", respond: r => {
  if (r.method !== "PUT" || r.path !== "/v1/app/org/agent-ai") return undefined;
  f.bodies[r.path] = { version: 1, source: (r.body as { source: string }).source, choices: [{ source: "rovara", available: true }, { source: "anthropic_key", available: true }] };
  return { status: 200, body: f.bodies[r.path] };
 } });
 (f.bodies["/v1/app/org/agent-models"] as { steps: Array<{ refused: boolean }> }).steps.forEach(step => { step.refused = false; });
 // Not exempt: Cloud answers no saved choice and no effectiveSource (the gateway would not use Rovara's AI unless it is saved).
 f.bodies["/v1/app/org/agent-ai"] = { version: 0, source: null, choices: [{ source: "rovara", available: true }, { source: "anthropic_key", available: true }] };
 try {
  await setupLoaded();
  expect(within(screen.getByTestId("ai-spend-rovara")).getByRole("radio")).toHaveProperty("checked", true);
  expect(screen.getByTestId("onboard-continue-repos")).toHaveProperty("disabled", true);
  fireEvent.click(within(screen.getByTestId("ai-spend-step")).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(f.router.state.location.search).toBe("?step=repositories"));
  expect(f.request.mock.calls.filter(([r]) => r.method !== "GET").map(([r]) => [r.method, r.path, r.body])).toEqual([["PUT", "/v1/app/org/agent-ai", { expectedVersion: 0, source: "rovara" }]]);
 } finally { f.close(); }
});

it("shows a real member each step's model on the project page, read-only, with no link to change it", async () => {
 const { projectFixture } = await import("./support/project-fixture.js");
 const { howWeWorkView } = await import("./support/how-we-work-view.js");
 const f = mount({ role: "member", path: "/app/projects/payments?tab=how-we-work", respond: r => {
  if (r.path === "/v1/app/projects/payments/overview") return { status: 200, body: projectFixture({ you: { role: "viewer", canStartWork: false, canEditSettings: false, canViewSpend: false } }) };
  if (r.path === "/v1/app/projects/payments/how-we-work") return { status: 200, body: howWeWorkView() };
  return undefined;
 } });
 try {
  expect(await screen.findByRole("heading", { name: "How a task runs here" }, { timeout: 5000 })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "AI models for each step" })).toBeNull();
  expect(screen.queryByRole("link", { name: /Change in Administration/ })).toBeNull();
  expect(f.request.mock.calls.every(([r]) => r.method === "GET")).toBe(true);
 } finally { f.close(); }
});
