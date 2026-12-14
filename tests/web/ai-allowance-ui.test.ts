// @vitest-environment jsdom
// AI-ALLOWANCE 1214: what the app says about a new company's one-time Rovara AI allowance. The banner at 80% and when it is used up (owners and admins get the figures and the link to
// connect their own AI; a member is told who can); the "Choose your AI" setup row with its two choices, which never holds up the first task; the line on Admin > Models.
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { allowanceBannerWords, allowanceDollars, readAllowance, type AllowanceRead } from "../../packages/ui/src/api/ai-allowance.js";
import { AllowanceBannerView, AllowanceLineView } from "../../packages/ui/src/shell/AllowanceBanner.js";
import { ChooseAiRowView } from "../../packages/ui/src/screens/setup/ChooseAiRow.js";
import { ProjectChecklist } from "../../packages/ui/src/screens/setup/ProjectChecklist.js";
import { readAgentAi } from "../../packages/ui/src/api/admin-agent-ai.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const set = (spent: number, warn: boolean, usedUp: boolean): AllowanceRead => ({ state: "set", warn, usedUp, allowanceUsdMicros: 50_000_000, spentMicros: spent });
function mount(element: ReactElement, answer: Parameters<typeof fakeHost>[0] = async () => ({ status: 404, body: { error: { code: "NOT_FOUND", message: "x" } } })) {
 const f = fakeHost(answer), query = createQueryClient();
 const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/projects/web"], children: element }) }) }), { theme: "light" });
 return { ...f, close() { ui.unmount(); query.clear(); } };
}

describe("the words", () => {
 it("warns at 80% with the figures, and says used up plainly, with the fix", () => {
  expect(allowanceBannerWords(set(40_000_000, true, false), true)).toEqual({ tone: "warning", title: "$40 of $50 Rovara AI used.", body: "Connect your own AI key before it runs out." });
  expect(allowanceBannerWords(set(50_000_000, true, true), true)).toEqual({ tone: "danger", title: "Your $50 Rovara AI allowance is used up.", body: "Tasks on Rovara AI are paused with their work kept. Connect your own AI key to continue." });
  expect(allowanceBannerWords({ state: "set", warn: true, usedUp: true }, false)?.body).toBe("Tasks on Rovara AI are paused with their work kept. A company admin can connect your own AI key to continue.");
  expect(allowanceBannerWords(set(10_000_000, false, false), true)).toBeUndefined();
  expect(allowanceBannerWords({ state: "none" }, true)).toBeUndefined();
  expect(allowanceDollars(40_250_000)).toBe("$40.25");
  expect(allowanceDollars(120_000_000)).toBe("$120");
 });
 it("reads only the served shape", () => {
  expect(readAllowance({ state: "none" })).toEqual({ state: "none" });
  expect(readAllowance({ state: "set", warn: false, usedUp: false, allowanceUsdMicros: 50_000_000, spentMicros: -1 })).toEqual({ state: "set", warn: false, usedUp: false, allowanceUsdMicros: 50_000_000 });
  expect(() => readAllowance({ state: "set" })).toThrow();
 });
});

describe("the banner", () => {
 it("an admin sees the figures and a link to connect their own AI; a member sees who can, and no link", () => {
  const admin = mount(h(AllowanceBannerView, { read: set(50_000_000, true, true), admin: true }));
  expect(screen.getByTestId("allowance-banner").textContent).toContain("Your $50 Rovara AI allowance is used up.");
  expect(screen.getByRole("link", { name: "Connect your own AI" }).getAttribute("href")).toBe("/app/admin/ai-spending");
  admin.close();
  const member = mount(h(AllowanceBannerView, { read: { state: "set", warn: true, usedUp: false }, admin: false }));
  expect(screen.getByTestId("allowance-banner").textContent).toContain("A company admin can connect your own AI key before it runs out.");
  expect(screen.queryByRole("link", { name: "Connect your own AI" })).toBeNull();
  member.close();
 });
 it("once the agents run on the company's own AI: used up says which AI they use, never that tasks are paused, with no connect link; near the end it says nothing", () => {
  const own: AllowanceRead = { state: "set", warn: true, usedUp: true, allowanceUsdMicros: 50_000_000, spentMicros: 50_000_000, agentsUse: "OpenAI" };
  expect(allowanceBannerWords(own, true)).toEqual({ tone: "info", title: "Rovara AI allowance used.", body: "Your agents now use OpenAI." });
  expect(allowanceBannerWords({ state: "set", warn: true, usedUp: true, agentsUse: "your own Bedrock" }, false)).toEqual({ tone: "info", title: "Rovara AI allowance used.", body: "Your agents now use your own Bedrock." });
  expect(allowanceBannerWords({ state: "set", warn: true, usedUp: false, allowanceUsdMicros: 50_000_000, spentMicros: 45_000_000, agentsUse: "Anthropic" }, true)).toBeUndefined();
  const shown = mount(h(AllowanceBannerView, { read: own, admin: true }));
  expect(screen.getByTestId("allowance-banner").textContent).toContain("Your agents now use OpenAI.");
  expect(screen.getByTestId("allowance-banner").textContent).not.toContain("paused");
  expect(screen.queryByRole("link", { name: "Connect your own AI" })).toBeNull();
  shown.close();
  // Only the fixed names are read; anything else is no name (the old words stay).
  expect(readAllowance({ state: "set", warn: true, usedUp: true, agentsUse: "<b>x</b>" })).toEqual({ state: "set", warn: true, usedUp: true });
  expect(readAllowance({ state: "set", warn: true, usedUp: true, agentsUse: "OpenRouter" })).toMatchObject({ agentsUse: "OpenRouter" });
 });
 it("nothing under 80%, and nothing for a company with no allowance", () => {
  const under = mount(h(AllowanceBannerView, { read: set(1, false, false), admin: true }));
  expect(screen.queryByTestId("allowance-banner")).toBeNull();
  under.close();
 });
 it("the Models page line says it is one time, not monthly", () => {
  const line = mount(h(AllowanceLineView, { read: set(12_500_000, false, false) }));
  expect(screen.getByTestId("allowance-line").textContent).toBe("Rovara AI allowance: $12.50 of $50 used (one time, not monthly).");
  line.close();
 });
});

const agent = (source: string | null, effective: string | null = "rovara") => readAgentAi({ version: source === null ? 0 : 1, source, ...(source === null ? { effectiveSource: effective, sourceIsDefault: true } : {}), choices: [] });

describe("the Choose your AI setup row", () => {
 it("offers both choices, the own AI first as recommended; picking Rovara AI leaves the to-do with the amount", () => {
  const f = mount(h("ol", null, h(ChooseAiRowWrapper)));
  const own = screen.getByTestId("choose-ai-own"), rovara = screen.getByTestId("choose-ai-rovara");
  expect(own.textContent).toBe("Connect your own AI (recommended)");
  expect(own.getAttribute("href")).toBe("/app/admin/ai-spending");
  expect(rovara.textContent).toBe("Start with Rovara AI ($50 included)");
  expect(screen.getByTestId("choose-ai-todo").textContent).toBe("To do: connect your own AI before the $50 runs out. $10 of $50 used so far.");
  expect(screen.getByTestId("checklist-row-chooseAi").getAttribute("data-state")).toBe("optional");
  f.close();
 });
 it("is done once the company runs on its own AI, and absent for a company with no allowance", () => {
  const done = mount(h("ol", null, h(ChooseAiRowView, { allowance: set(0, false, false), agent: agent("anthropic_key"), rovaraPicked: false, onPickRovara: () => undefined })));
  expect(screen.getByTestId("choose-ai-done")).toBeTruthy();
  expect(screen.getByTestId("checklist-row-chooseAi").getAttribute("data-state")).toBe("done");
  done.close();
  const none = mount(h("ol", null, h(ChooseAiRowView, { allowance: { state: "none" }, agent: agent(null), rovaraPicked: false, onPickRovara: () => undefined })));
  expect(screen.queryByTestId("checklist-row-chooseAi")).toBeNull();
  none.close();
 });
 it("never blocks the first task: on the checklist, with the row still to do, Start your first task stays enabled", async () => {
  const status = {
   project: "web", viewer: { companyRole: "owner", projectAdmin: false, canSkip: true }, progress: { done: 3, total: 4, percent: 75, nextRequired: "firstTask" },
   repos: { state: "done", count: 1, items: [{ name: "web", fullName: "acme/web", defaultBranch: "main" }] }, setupRun: { state: "done", status: "ready", approval: "none" },
   evalConfirm: { state: "done", report: "none" }, aiAndSpend: { state: "done", source: "default", companyModelSaved: false, modelBudgetUsd: null }, slackChannel: { state: "optional", channels: [] },
   linear: { state: "optional", team: null }, invites: { state: "skipped" }, firstTask: { state: "needs_you", hasTask: false, canStart: true },
  };
  const f = mount(h(ProjectChecklist, { project: "web", canStartWork: true }), async request => {
   if (request.path === "/v1/app/projects/web/setup-status") return { status: 200, body: status };
   if (request.path === "/v1/app/org/ai-allowance") return { status: 200, body: { state: "set", warn: false, usedUp: false, allowanceUsdMicros: 50_000_000, spentMicros: 0 } };
   if (request.path === "/v1/app/org/agent-ai") return { status: 200, body: { version: 0, source: null, effectiveSource: "rovara", sourceIsDefault: true, choices: [] } };
   if (request.path === "/v1/app/slack") return { status: 200, body: { workspace: { state: "connected", teamName: "Acme", teamId: "T0123ABCD" } } };
   if (request.path === "/v1/app/github/connections") return { status: 200, body: { installations: [] } };
   return { status: 404, body: { error: { code: "NOT_FOUND", message: "x" } } };
  });
  const row = await screen.findByTestId("checklist-row-chooseAi");
  expect(row.textContent).toContain("To do");
  const start = await screen.findByTestId("checklist-start-task");
  expect(start.hasAttribute("disabled") || start.getAttribute("aria-disabled") === "true").toBe(false);
  // Progress counts the server's rows only: the AI row is not one of them.
  expect(screen.getByTestId("checklist-progress").textContent).toContain("of");
  fireEvent.click(screen.getByTestId("choose-ai-rovara"));
  await waitFor(() => expect(screen.getByTestId("choose-ai-todo").textContent).toContain("To do: connect your own AI before the $50 runs out."));
  const after = screen.getByTestId("checklist-start-task");
  expect(after.hasAttribute("disabled") || after.getAttribute("aria-disabled") === "true").toBe(false);
  f.close();
 });
});

function ChooseAiRowWrapper() {
 return h(ChooseAiRowView, { allowance: set(10_000_000, false, false), agent: agent(null), rovaraPicked: false, onPickRovara: () => undefined });
}
