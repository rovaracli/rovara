import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";
import { HowWeWorkPage, PROJECT } from "./pages/index.js";
import { agentModelsView } from "../../../packages/cloud-server/src/agent-models-routes.js";

// How we work (lane 1): one page with the task pipeline on top, on the pretend Code (which serves a project that runs Rovara's built-in process with no rules of its own).
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

test("the page shows the seven steps of a task as a list, opens a step by link and by keyboard, and keeps the step in the address", async ({ page }) => {
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  await expect(hww.heading).toBeVisible();
  await expect(hww.steps).toHaveCount(7);
  await expect(hww.rail.getByRole("heading", { level: 3 })).toHaveText(["Understand", "Plan", "Plan check", "Build", "Check", "Review", "Pull request"]);
  await expect(hww.step("Plan")).toHaveAttribute("aria-current", "step");
  await hww.step("Build").click();
  await expect(page).toHaveURL(/step=build/u);
  await expect(hww.panel("4 · Build")).toBeVisible();
  await expect(hww.panel("4 · Build")).toContainText("No project rules yet.");
  await hww.step("Build").focus();
  await page.keyboard.press("ArrowRight");
  await expect(hww.step("Check")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(hww.panel("5 · Check")).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(/playbook\.yaml|\.rovara|Read at /u);
});

test("the old Rules, Models by stage and History addresses are rewritten to the page and its sections", async ({ page }) => {
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT, "?tab=how-we-work&view=rules");
  await expect(hww.heading).toBeVisible();
  await expect(page).toHaveURL(/\?tab=how-we-work$/u);
  await hww.open(PROJECT, "?tab=how-we-work&view=models");
  await expect(hww.heading).toBeVisible();
  await expect(page).toHaveURL(/\?tab=how-we-work#how-a-task-runs$/u);
  await hww.open(PROJECT, "?tab=how-we-work&view=history");
  await expect(hww.heading).toBeVisible();
  await expect(page).toHaveURL(/\?tab=how-we-work#history$/u);
});

test("the page has no accessibility violations, in light and dark", async ({ page }) => {
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  await expect(hww.steps).toHaveCount(7);
  await page.evaluate(axeSource);
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme);
    const found = await page.evaluate(async () => {
      const { axe } = window as unknown as { axe: { run(context: string): Promise<{ violations: { id: string }[] }> } };
      return (await axe.run("main")).violations.map(violation => violation.id);
    });
    expect(found, colorScheme).toEqual([]);
  }
});

// G1203-46: beta showed no AI model on any step. The pretend Code, like Code, says no model in its how-we-work view (stages carry none) and serves no per-project stage-models read, so
// the page must take each step's model from the company's step models (Code's own page, as Cloud projects it) when the company made no choice.
test("each AI step shows the model it runs on, tagged Rovara default, when the company made no choice", async ({ page }) => {
  const stages = ["understand", "plan", "plan_check", "build", "code_review", "security_review", "pull_request"];
  const codePage = {
    state: { revision: 0, steps: stages.map((stage) => ({ stage, setting: null, effective: { model: { provider: "anthropic", modelId: "claude-opus-5-5" }, reason: "BUILTIN_DEFAULT" } })) },
    offered: { version: 1, models: [{ model: "claude-opus-5-5" }, { model: "claude-sonnet-5" }] },
  };
  const projected = agentModelsView(codePage);
  expect(projected).toBeDefined();
  await page.route("**/v1/web/org/agent-models", (route) => route.request().method() === "GET"
    ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...projected, canChange: true }) })
    : route.fallback());
  await page.addInitScript(() => { try { localStorage.setItem("rovara.theme", "light"); } catch { /* none */ } });
  const hww = new HowWeWorkPage(page);
  await hww.open(PROJECT);
  await expect(hww.heading).toBeVisible();
  const models = hww.rail.locator(".hww-step-model");
  await expect(models).toHaveText(["Claude Opus 5.5", "Claude Opus 5.5", "Claude Opus 5.5", "Claude Opus 5.5", "Your commands", "Claude Opus 5.5"]);
  const plan = hww.panel("2 · Plan");
  await expect(plan.getByRole("heading", { name: "AI model" })).toBeVisible();
  await expect(plan.locator(".hww-model")).toContainText("Rovara default");
  await expect(plan.getByRole("link", { name: /Change in Administration/u })).toBeVisible();
  const dir = process.env["HWW_MODELS_SHOT"];
  if (dir !== undefined) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await hww.rail.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${dir}/how-we-work-models-1203.png` });
  }
});
