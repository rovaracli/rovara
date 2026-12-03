import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";
import { HowWeWorkPage, PROJECT } from "./pages/index.js";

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
