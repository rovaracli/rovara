// @vitest-environment jsdom
// Mocks 12-11 lane MB, frames 09, 10 and 11: Admin Spending (one sentence for what is still being counted, the split by AI source and step), Admin Models (every connected source listed, four steps with a picker each)
// and the admin area on a phone (one picker for the side menu, tabs, stacked rows, and a wide editor that says why it needs a larger screen).
import { beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { AppNavSchema } from "@agentx/contracts/web";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { AppHostProvider, type ApiRequest, type ApiResponse } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readOrgSpend } from "../../packages/ui/src/api/admin-company.js";
import { readSpendSplit, splitSourceLabel, splitStepRows, stillCounting, whoBills } from "../../packages/ui/src/api/admin-spend-split.js";
import { stepRows } from "../../packages/ui/src/screens/admin/models/StepModelRows.js";
import { sourceRows, connectedCount } from "../../packages/ui/src/screens/company-money-ai-read/SourcesCard.js";
import { notOfferedNote, readAgentModels } from "../../packages/ui/src/api/agent-models.js";
import { STEP_NAMES, stepOfStage } from "../../packages/ui/src/text/step-names.js";
import { ThemeProvider } from "../../packages/ui/src/theme.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

beforeEach(() => { localStorage.clear(); });
const orgId = "org_aaaaaaaaaaaaaaaaaaaa", developerId = "a".repeat(64);
const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const NAMES = { "claude-sonnet-4-5": "Most capable", "claude-haiku-4-5": "Fast", "zai.glm-4.7": "Balanced" };
const step = (stage: string, model: string, setting: string | null) => ({ stage, setting, effective: { model, displayName: NAMES[model as keyof typeof NAMES], companyDefault: setting === null }, refused: false });
const SPEND = {
 month: "2026-12", spentThisMonthUsd: 412.6, heldUsd: 18.4, limitUsd: 1000, remainingUsd: 569, provisionalMicros: 6_200_000,
 byProject: [{ name: "Orders web", spentUsd: 228.4, mergedCount: 33 }, { name: "Reports API", spentUsd: 139.1, mergedCount: 17 }],
};
// Code's split (`report.spend.read`) as Cloud passes it on: each list adds up to spentUsd, and what Code did not record is one `other` entry with its note.
const SPLIT = {
 month: "2026-12", spentUsd: 412.6,
 bySource: [{ source: "rovara_ai:anthropic", spentUsd: 268.1 }, { source: "company_key:anthropic", spentUsd: 131.3, estimated: true }, { source: "company_key:bedrock", spentUsd: 13.2, estimated: true }],
 byStep: [{ step: "build", spentUsd: 263.9 }, { step: "other", spentUsd: 62.4, estimated: true, note: "Spend with no recorded step: calls made before the split was recorded." }, { step: "plan", spentUsd: 48 }, { step: "review", spentUsd: 28.1 }, { step: "plan_check", spentUsd: 10.2 }],
 byProject: [{ project: "Orders web", taskCount: 41 }, { project: "Reports API", taskCount: 22 }],
};
const MODELS = { revision: 3, canChange: true, offered: Object.keys(NAMES), displayNames: NAMES, steps: [
 step("understand", "claude-sonnet-4-5", "claude-sonnet-4-5"), step("plan", "claude-sonnet-4-5", "claude-sonnet-4-5"), step("plan_check", "claude-haiku-4-5", null), step("build", "zai.glm-4.7", null),
 step("code_review", "claude-sonnet-4-5", "claude-sonnet-4-5"), step("security_review", "claude-sonnet-4-5", "claude-sonnet-4-5"), step("pull_request", "zai.glm-4.7", null)] };
const SOURCES = { orgId, developerId, revision: 3, canChange: true, order: ["rovara", "anthropic_key"], sources: [
 { source: "rovara", available: true, connected: true, inOrder: true }, { source: "anthropic_key", available: true, connected: true, inOrder: true }, { source: "bedrock_byo", available: true, connected: true, inOrder: false }] };

function mount(path: string, respond: (r: ApiRequest) => ApiResponse | undefined = () => undefined, width = 1280) {
 const me = { developer: { id: developerId, name: "Priya", orgRole: "owner" }, org: { orgId, name: "Example Co", plan: "team" }, identities: [] };
 const nav = AppNavSchema.parse({ me: { developerId, name: "Priya", orgRole: "owner" }, org: { name: "Example Co" }, homeCount: 0, projects: [], shared: { agents: [], sessions: [] }, features: { localAgents: false, admin: true, usage: false, chains: false, describe: false, notices: false } });
 const f = fakeHost(async r => {
  const more = respond(r); if (more !== undefined) return more;
  if (r.path === "/v1/app/me") return ok(me); if (r.path === "/v1/app/nav") return ok(nav);
  if (r.path === "/v1/app/org/spend") return ok(SPEND);
  if (r.path === "/v1/app/org/report/spend") return ok(SPLIT);
  if (r.path === "/v1/app/org/model-sources") return ok(SOURCES);
  if (r.path === "/v1/app/org/agent-models") return ok(MODELS);
  if (r.path === "/v1/app/org/engine-model") return ok({ model: "claude-sonnet-4-5", source: "install", offered: Object.keys(NAMES), preselect: "claude-sonnet-4-5", canChange: true, displayNames: NAMES });
  if (r.path === "/v1/app/org/agent-ai") return ok({ source: null, effectiveSource: "rovara", sourceIsDefault: true, version: 1, canChange: true, anthropicKeyConnected: true, bedrockConnected: true, choices: [{ source: "rovara", available: true }] });
  if (r.path === "/v1/app/org/settings") return ok({ version: 1, settings: { budgets: { companyMonthlyUsdMicros: 1_000_000_000 } } });
  return ok({ cards: [], total: 0 });
 });
 f.host.kind = "web"; f.host.viewport = { width: () => width, subscribe: () => () => undefined };
 const query = createQueryClient(); query.setQueryData(["nav"], nav);
 const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: [path] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(ThemeProvider, { host: f.host, children: h(RouterProvider, { router }) }) }) }));
 return { ...f, router, close() { view.unmount(); router.dispose(); query.clear(); cleanup(); } };
}

describe("frame 09: Admin Spending", () => {
 it("says what is still being counted in one sentence and never says Unavailable", async () => {
  const f = mount("/app/admin/money/budgets");
  try {
   const line = await screen.findByTestId("unconfirmed-spend");
   expect(line.textContent).toBe("$6.20 of the $412.60 is still being counted and may change by a few cents. It is already in Spent.");
   expect(document.body.textContent).not.toMatch(/Unavailable|Not yet confirmed/u);
   expect(within(screen.getByRole("group", { name: "Spending in December" })).getByText("Monthly limit")).toBeTruthy();
  } finally { f.close(); }
 });
 it("says the part still being counted could not be read, with the time of the totals, when Code sends it as unreadable", async () => {
  const f = mount("/app/admin/money/budgets", r => r.path === "/v1/app/org/spend" ? ok({ ...SPEND, provisionalMicros: null }) : undefined);
  try {
   const line = await screen.findByTestId("unconfirmed-spend");
   expect(line.textContent).toMatch(/^Couldn't check the part still being counted\. The totals are right as of /u);
   expect(document.body.textContent).not.toMatch(/Unavailable/u);
  } finally { f.close(); }
 });
 it("draws no sentence when Code sends nothing about it", async () => {
  const f = mount("/app/admin/money/budgets", r => r.path === "/v1/app/org/spend" ? ok({ spentThisMonthUsd: 5, limitUsd: 10, remainingUsd: 5 }) : undefined);
  try { await screen.findByText("Left this month"); expect(screen.queryByTestId("unconfirmed-spend")).toBeNull(); } finally { f.close(); }
 });
 it("splits by AI source (who bills, about for worked-out amounts) and by step, Code's note as given, and by project with the tasks begun and the per merged change", async () => {
  const f = mount("/app/admin/money/budgets");
  try {
   const source = await screen.findByRole("table", { name: "Spending by AI source" });
   expect(within(source).getByText("Rovara's AI (Anthropic)")).toBeTruthy(); expect(within(source).getByText("Rovara, on your invoice")).toBeTruthy();
   expect(within(source).getByText("Your Bedrock")).toBeTruthy(); expect(within(source).getByText("AWS, directly")).toBeTruthy();
   expect(source.textContent).toContain("about $131.30"); expect(source.textContent).not.toContain("about $268.10");
   expect(screen.getAllByText("$412.60").length).toBeGreaterThan(1);
   const steps = screen.getByRole("table", { name: "Spending by step" });
   expect(within(steps).getAllByRole("row").slice(1).map(row => row.querySelector("td")?.textContent)).toEqual(["Plan", "Build", "Proof", "Not recordedSpend with no recorded step: calls made before the split was recorded."]);
   expect(steps.textContent).toContain("$58.20"); expect(steps.textContent).toContain("about $62.40"); expect(steps.textContent).toContain("$28.10");
   const projects = screen.getByRole("table", { name: "Spending by project" });
   expect(projects.textContent).toContain("$6.92"); expect(projects.textContent).toContain("41"); expect(projects.textContent).toContain("22");
  } finally { f.close(); }
 });
 it("keeps the totals and says once that the split could not be loaded, with Try again, when Code's split fails", async () => {
  const f = mount("/app/admin/money/budgets", r => r.path === "/v1/app/org/report/spend" ? { status: 503, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "The split of spending couldn't be read just now. Try again." } } } : undefined);
  try {
   const alert = await screen.findByTestId("spend-split-error");
   expect(alert.textContent).toContain("Couldn't load the split by AI source and step."); expect(alert.textContent).toContain("The totals above are right.");
   expect(within(alert).getByRole("button", { name: "Try again" })).toBeTruthy();
   expect(screen.queryByTestId("spend-split")).toBeNull();
   expect(screen.getByRole("table", { name: "Spending by project" }).textContent).not.toContain("41");
   expect(within(screen.getByRole("group", { name: "Spending in December" })).getByText("Monthly limit")).toBeTruthy();
  } finally { f.close(); }
 });
 it("draws nothing for the split when this Rovara does not serve it, and nothing when it is of another month than the totals", async () => {
  const f = mount("/app/admin/money/budgets", r => r.path === "/v1/app/org/report/spend" ? { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "The split of spending isn't available on this Rovara yet." } } } : undefined);
  try { await screen.findByRole("table", { name: "Spending by project" }); await waitFor(() => expect(screen.queryByTestId("spend-split-error")).toBeNull()); expect(screen.queryByTestId("spend-split")).toBeNull(); } finally { f.close(); }
  const g = mount("/app/admin/money/budgets", r => r.path === "/v1/app/org/report/spend" ? ok({ ...SPLIT, month: "2026-11" }) : undefined);
  try { await screen.findByRole("table", { name: "Spending by project" }); await waitFor(() => expect(screen.queryByTestId("spend-split")).toBeNull()); expect(screen.queryByTestId("spend-split-error")).toBeNull(); } finally { g.close(); }
 });
 it("reads Code's split without making anything up", () => {
  const read = readSpendSplit(SPLIT);
  expect(read.bySource.map(row => [row.name, row.spentUsd, row.estimated])).toEqual([["rovara_ai:anthropic", 268.1, false], ["company_key:anthropic", 131.3, true], ["company_key:bedrock", 13.2, true]]);
  expect(read.taskCounts.get("Orders web")).toBe(41);
  expect(splitStepRows(read.byStep).map(row => [row.step, row.spentUsd])).toEqual([["Plan", 58.2], ["Build", 263.9], ["Proof", 28.1], ["Not recorded", 62.4]]);
  expect(splitStepRows([{ name: "pr", spentUsd: 1, estimated: false }, { name: "Docs sweep", spentUsd: 2, estimated: false }]).map(row => row.step)).toEqual(["Pull request", "Docs sweep"]);
  expect(() => readSpendSplit({ ...SPLIT, bySource: [{ source: "rovara_ai:anthropic", spentUsd: "1" }] })).toThrow();
  expect(() => readSpendSplit({ ...SPLIT, month: "December" })).toThrow();
  expect(() => readSpendSplit({ ...SPLIT, byProject: [{ project: "web", taskCount: -1 }] })).toThrow();
  expect(["rovara_ai:anthropic", "company_key:openrouter", "company_key:bedrock", "other", "mystery"].map(splitSourceLabel)).toEqual(["Rovara's AI (Anthropic)", "Your OpenRouter key", "Your Bedrock", "Not recorded", "Another source"]);
  expect(["company_key:openrouter", "other", "mystery"].map(whoBills)).toEqual(["OpenRouter, directly", "Not known", "The provider, directly"]);
  expect(readOrgSpend({ spentThisMonthUsd: 1, bySource: [{ source: "rovara", spentUsd: 1 }] })).not.toHaveProperty("bySource");
  expect(readOrgSpend({ spentThisMonthUsd: 1, provisionalMicros: null }).provisionalUnread).toBe(true);
  expect(readOrgSpend({ spentThisMonthUsd: 1 }).provisionalUnread).toBeUndefined();
  expect(stillCounting(0, false)).toBeUndefined(); expect(stillCounting(undefined, true)).toEqual({ kind: "unread" });
  expect(whoBills("bedrock_byo")).toBe("AWS, directly");
 });
 it("has one list of four step names", () => {
  // Code's own step names (contracts `STAGE_LABEL`), the same four the task page says.
  expect(STEP_NAMES).toEqual(["Plan", "Build", "Proof", "Pull request"]);
  expect(["understand", "plan", "plan_check", "build", "verify", "code_review", "security_review", "pull_request", "pr", "merged", "mystery"].map(stage => stepOfStage(stage))).toEqual(["Plan", "Plan", "Plan", "Build", "Proof", "Proof", "Proof", "Pull request", "Pull request", undefined, undefined]);
 });
});

describe("frame 10: Admin Models", () => {
 it("lists every connected source, so the count matches the list", async () => {
  const f = mount("/app/admin/ai-spending");
  try {
   const table = await screen.findByRole("table", { name: "AI sources" });
   expect(screen.getByTestId("source-count").textContent).toBe("3 connected · 2 in your order");
   const rows = within(table).getAllByRole("row").slice(1);
   expect(rows.map(row => within(row).getAllByRole("cell")[0]!.textContent)).toEqual(["1st", "2nd", "Not used"]);
   expect(rows[2]!.textContent).toContain("Connected, but not in the order");
   expect(rows[0]!.textContent).toContain("Rovara, on your invoice");
  } finally { f.close(); }
 });
 it("has four step rows, each with a picker; a step with no pick says Pick a model and what tasks use meanwhile", async () => {
  const f = mount("/app/admin/ai-spending");
  try {
   const table = await screen.findByRole("table", { name: "Model for each step" });
   expect(within(table).getAllByRole("row").slice(1).map(row => row.querySelector("td")?.textContent)).toEqual(["Plan", "Build", "Proof", "Pull request"]);
   const build = within(screen.getByTestId("step-pick-build")).getByRole<HTMLSelectElement>("combobox");
   expect(build.options[build.selectedIndex]!.textContent).toBe("Pick a model");
   expect(screen.getByTestId("step-until-build").textContent).toBe("Until you pick, tasks use Rovara's choice: Balanced.");
   const plan = within(screen.getByTestId("step-pick-plan")).getByRole<HTMLSelectElement>("combobox");
   expect(plan.options[plan.selectedIndex]!.textContent).toBe("Most capable");
   expect(screen.queryByTestId("step-pick-understand")).toBeNull(); expect(screen.queryByTestId("step-pick-security_review")).toBeNull();
   expect(within(screen.getByTestId("step-pick-plan_check")).getByRole("combobox")).toBeTruthy();
   // Every step has a stage in this read (the code review stands for Proof, the pull request feedback for Pull request), so each row has its picker.
   expect(within(screen.getByTestId("step-pick-code_review")).getByRole("combobox")).toBeTruthy(); expect(within(screen.getByTestId("step-pick-pull_request")).getByRole("combobox")).toBeTruthy();
   expect(document.body.textContent).toContain("Each step has a picker."); expect(document.body.textContent).toContain("the security review is part of Proof");
   expect(document.body.textContent).not.toMatch(/Understand and plan|Review \(code and security\)/u);
  } finally { f.close(); }
 });
 it("saves a pick through the same request as the Change a model dialog", async () => {
  const f = mount("/app/admin/ai-spending", r => r.method === "POST" && r.path === "/v1/app/org/agent-models" ? ok({ revision: 4 }) : undefined);
  try {
   const build = within(await screen.findByTestId("step-pick-build")).getByRole("combobox");
   fireEvent.change(build, { target: { value: "claude-haiku-4-5" } });
   fireEvent.click(screen.getByRole("button", { name: "Save step models" }));
   await waitFor(() => expect(f.request.mock.calls.some(([r]) => r.method === "POST" && r.path === "/v1/app/org/agent-models")).toBe(true));
   const sent = f.request.mock.calls.map(([r]) => r).find(r => r.method === "POST")!;
   expect(sent.body).toEqual({ action: "set", stage: "build", model: "claude-haiku-4-5", expectedRevision: 3 });
  } finally { f.close(); }
 });
 it("groups Code's stages under Code's four step names and draws a step Code serves no pick for as a fixed one", () => {
  const data = readAgentModels(MODELS);
  const rows = stepRows(data);
  expect(rows.map(row => row.step)).toEqual(["Plan", "Build", "Proof", "Pull request"]);
  expect(rows.map(row => row.main?.stage)).toEqual(["plan", "build", "code_review", "pull_request"]);
  expect(rows[0]!.extras.map(extra => extra.stage)).toEqual(["plan_check"]);
  expect(rows[2]!.extras.map(extra => extra.stage)).toEqual([]);
  expect(stepRows({ ...data, steps: data.steps.filter(read => read.stage !== "pull_request") }).map(row => row.main?.stage)).toEqual(["plan", "build", "code_review", undefined]);
 });
 it("builds the source rows from the read alone", () => {
  expect(connectedCount(sourceRows(SOURCES as never))).toBe(3);
  expect(sourceRows({ order: [], sources: [{ source: "rovara", available: true, connected: true }, { source: "anthropic_key", available: true, connected: false }] })).toEqual([]);
 });
});

describe("a model the account cannot call", () => {
 const HELD = { ...MODELS, facts: { "claude-haiku-4-5": { access: "no_access" }, "zai.glm-4.7": { access: "no_quota" } } };
 it("is read with its verdict, listed on the Models page with it, and never offered in a picker", async () => {
  const read = readAgentModels(HELD);
  expect(read.offered).toEqual(["claude-sonnet-4-5"]); expect(read.listed).toEqual(Object.keys(NAMES));
  expect(read.facts).toEqual({ "claude-haiku-4-5": { access: "no_access" }, "zai.glm-4.7": { access: "no_quota" } });
  expect(() => readAgentModels({ ...MODELS, facts: { "claude-haiku-4-5": { access: "banned" } } })).toThrow();
  expect(readAgentModels(MODELS).offered).toEqual(readAgentModels(MODELS).listed);
  const f = mount("/app/admin/ai-spending", r => r.path === "/v1/app/org/agent-models" ? ok(HELD) : undefined);
  try {
   const plan = await screen.findByTestId("step-pick-plan");
   const options = [...within(plan).getByRole<HTMLSelectElement>("combobox").options].map(option => option.textContent);
   expect(options).toEqual(["Pick a model", "Most capable"]);
   // A step still set to one of them says why it is not in the list.
   const build = within(screen.getByTestId("step-pick-build")).getByRole<HTMLSelectElement>("combobox");
   expect([...build.options].map(option => option.textContent)).toEqual(["Pick a model", "Most capable"]);
   expect(await screen.findByTestId("model-access-claude-haiku-4-5")).toBeTruthy();
   expect(screen.getByTestId("model-access-claude-haiku-4-5").textContent).toBe("(no access)");
   expect(screen.getByTestId("model-access-zai.glm-4.7").textContent).toBe("(no quota)");
   expect(screen.queryByTestId("model-access-claude-sonnet-4-5")).toBeNull();
  } finally { f.close(); }
 });
 it("names the verdict on a step that is still set to such a model", () => {
  const read = readAgentModels({ ...HELD, steps: [step("plan", "claude-sonnet-4-5", "zai.glm-4.7")] });
  expect(notOfferedNote(read, "zai.glm-4.7")).toBe("no quota"); expect(notOfferedNote(read, "claude-haiku-4-5")).toBe("no access"); expect(notOfferedNote(read, "gone-model")).toBe("no longer offered");
 });
});

describe("frame 11: Admin on a phone", () => {
 it("shows the real page, not the larger-screen notice: one picker for the side menu, the tabs and the amounts", async () => {
  const f = mount("/app/admin/money/budgets", () => undefined, 390);
  try {
   const menu = await screen.findByTestId("admin-phone-menu");
   const picker = within(menu).getByRole<HTMLSelectElement>("combobox", { name: "Administration page" });
   expect(Array.from(picker.options).map(option => option.textContent).slice(0, 5)).toEqual(["Models and spending", "Policy", "People", "Integrations", "Audit"]);
   expect(menu.textContent).toContain("Policy, People, Integrations, Audit are in this picker.");
   expect(await screen.findByRole("group", { name: "Spending in December" })).toBeTruthy();
   expect(screen.getByRole("tab", { name: "Limits" })).toBeTruthy();
   expect(screen.queryByText(/Open this on a larger screen/)).toBeNull();
   expect(f.request.mock.calls.some(([r]) => r.path === "/v1/app/org/spend")).toBe(true);
  } finally { f.close(); }
 });
 it("goes to another section from the picker", async () => {
  const f = mount("/app/admin/money/budgets", () => undefined, 390);
  try {
   const picker = within(await screen.findByTestId("admin-phone-menu")).getByRole("combobox", { name: "Administration page" });
   fireEvent.change(picker, { target: { value: "audit" } });
   await waitFor(() => expect(f.router.state.location.pathname).toBe("/app/admin/audit"));
  } finally { f.close(); }
 });
 it("a wide editor says why it needs a larger screen, and the order is not editable on a phone", async () => {
  const f = mount("/app/admin/ai-spending", () => undefined, 390);
  try {
   expect((await screen.findByTestId("needs-larger-sources")).textContent).toMatch(/needs a larger screen/);
   expect(screen.queryByRole("button", { name: "Change order" })).toBeNull();
   expect(await screen.findByRole("table", { name: "AI sources" })).toBeTruthy();
  } finally { f.close(); }
 });
 it("tables carry their column names on each cell, so a phone can stack them", async () => {
  const f = mount("/app/admin/money/budgets", () => undefined, 390);
  try {
   await screen.findByTestId("spend-split");
   const projects = await screen.findByRole("table", { name: "Spending by project" });
   expect(Array.from(projects.querySelectorAll("tbody tr:first-child td")).map(cell => cell.getAttribute("data-label"))).toEqual(["Project", "Tasks", "Merged", "Spent", "Per merged change"]);
  } finally { f.close(); }
 });
});

describe("fields Code does not send yet hide cleanly", () => {
 it("spending: a month with nothing in the split draws no heading and no table", async () => {
  const f = mount("/app/admin/money/budgets", r => r.path === "/v1/app/org/report/spend" ? ok({ ...SPLIT, bySource: [], byStep: [], byProject: [] }) : undefined);
  try {
   await screen.findByRole("table", { name: "Spending by project" });
   await waitFor(() => expect(screen.queryByTestId("spend-split-error")).toBeNull());
   expect(screen.queryByTestId("spend-split")).toBeNull(); expect(screen.queryByText("By AI source")).toBeNull(); expect(screen.queryByText("By step")).toBeNull();
  } finally { f.close(); }
 });
 it("spending: a split Cloud could not read says so once and draws none of it", async () => {
  const f = mount("/app/admin/money/budgets", r => r.path === "/v1/app/org/report/spend" ? ok({ ...SPLIT, byStep: [{ step: "build", spentUsd: "3" }] }) : undefined);
  try {
   await screen.findByTestId("spend-split-error");
   expect(screen.queryByRole("table", { name: "Spending by AI source" })).toBeNull(); expect(screen.queryByRole("table", { name: "Spending by step" })).toBeNull();
  } finally { f.close(); }
 });
 it("spending: only the part Code sent is drawn, and no zero-filled step is made up", async () => {
  const f = mount("/app/admin/money/budgets", r => r.path === "/v1/app/org/report/spend" ? ok({ ...SPLIT, byStep: [] }) : undefined);
  try {
   await screen.findByRole("table", { name: "Spending by AI source" });
   expect(screen.queryByRole("table", { name: "Spending by step" })).toBeNull(); expect(screen.queryByText("By step")).toBeNull();
  } finally { f.close(); }
 });
 it("spending: a project with no task count has no Tasks column", async () => {
  const f = mount("/app/admin/money/budgets", r => r.path === "/v1/app/org/report/spend" ? ok({ ...SPLIT, byProject: [] }) : undefined);
  try {
   const projects = await screen.findByRole("table", { name: "Spending by project" });
   await screen.findByTestId("spend-split");
   expect(within(projects).queryByText("Tasks")).toBeNull();
  } finally { f.close(); }
 });
 it("models: no step models served draws no step table, and no effective model draws no Until you pick line", async () => {
  const none = mount("/app/admin/ai-spending", r => r.path === "/v1/app/org/agent-models" ? ok({ ...MODELS, steps: [] }) : undefined);
  try {
   expect(await screen.findByText("No step models were served.")).toBeTruthy();
   expect(screen.queryByRole("table", { name: "Model for each step" })).toBeNull();
  } finally { none.close(); }
  const bare = mount("/app/admin/ai-spending", r => r.path === "/v1/app/org/agent-models" ? ok({ ...MODELS, steps: MODELS.steps.map(read => ({ ...read, effective: null })) }) : undefined);
  try {
   await screen.findByTestId("step-pick-build");
   expect(screen.queryByTestId("step-until-build")).toBeNull();
  } finally { bare.close(); }
 });
 it("models: sources whose connected state Code left unanswered (null) make no count and no Not used row", async () => {
  const f = mount("/app/admin/ai-spending", r => r.path === "/v1/app/org/model-sources" ? ok({ ...SOURCES, sources: SOURCES.sources.map(source => ({ ...source, connected: null })) }) : undefined);
  try {
   await screen.findByRole("table", { name: "AI sources" });
   expect(screen.queryByTestId("source-count")).toBeNull();
   expect(screen.queryByText("Not used")).toBeNull();
  } finally { f.close(); }
 });
});
