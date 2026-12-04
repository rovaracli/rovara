import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ProjectPage, WorkPage } from "./pages/index.js";

// Queue follow-ups, on the pretend Code: a project page with many running tasks shows the first six and "Show all N" (it opens in place, "Show fewer" folds it back, focus stays on the button), and a task that waited in line
// and started under a lowered limit says so on its page and on its card in Code's own words. The pretend Code starts a task whose text begins "[lowered]" that way. Set QUEUE_SHOTS_DIR to save a screenshot of each state there.
const SHOTS = process.env["QUEUE_SHOTS_DIR"];
async function shot(page: Page, name: string): Promise<void> {
  if (SHOTS === undefined) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: resolve(SHOTS, `${name}.png`), fullPage: true });
}
const stamp = (): string => String(Date.now());

test("many running tasks: the first six show, Show all N opens the rest in place, Show fewer folds it back and focus stays on the button", async ({ page }) => {
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  for (let n = 1; n <= 8; n += 1) { await project.startWork(`Crowd task ${String(n)} ${stamp()}`);await project.open(PROJECT); }
  const running = page.getByTestId("tasks-running");
  await expect(running.locator("article").first()).toBeVisible();
  const toggle = running.getByTestId("tiles-toggle");
  await expect(toggle).toHaveText(/^Show all \d+$/u);
  const total = Number((await toggle.innerText()).replace(/\D+/gu, ""));
  expect(total).toBeGreaterThanOrEqual(8);
  await expect(running.locator("article")).toHaveCount(6);
  await shot(page, "12-project-many-running-collapsed");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(running.locator("article")).toHaveCount(total);
  await expect(toggle).toHaveText("Show fewer");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await shot(page, "13-project-many-running-expanded");
  await page.keyboard.press("Space");
  await expect(running.locator("article")).toHaveCount(6);
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveText(`Show all ${String(total)}`);
});

test("a task that started under a limit lowered while it waited says so on its page and on its card", async ({ page }) => {
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  const title = `Lowered limit task ${stamp()}`;
  await project.startWork(`[lowered] ${title}`);
  await expect(page.getByTestId("task-limit-lowered")).toHaveText("The limit changed to $2.50 while it waited; it runs under $2.50.");
  await expect(page.getByTestId("task-queued-started")).toBeVisible();
  await shot(page, "14-task-page-limit-lowered");
  await project.open(PROJECT);
  // The card sits among the running ones (the group may fold it away, so open the group first).
  const running = page.getByTestId("tasks-running");
  const toggle = running.getByTestId("tiles-toggle");
  if (await toggle.count() > 0 && (await toggle.innerText()).startsWith("Show all")) await toggle.click();
  const card = running.locator("article", { hasText: title });
  await expect(card.getByTestId("tile-limit-lowered")).toHaveText("Limit lowered to $2.50 while it waited");
  await card.scrollIntoViewIfNeeded();
  await shot(page, "15-project-card-limit-lowered");
  // The other cards say nothing of a lowered limit.
  await expect(running.getByTestId("tile-limit-lowered")).toHaveCount(1);
});

test("a task that started under a limit lowered while it waited says so on its row in the Work list", async ({ page }) => {
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  const title = `Lowered limit row ${stamp()}`;
  await project.startWork(`[lowered] ${title}`);
  await expect(page.getByTestId("task-limit-lowered")).toBeVisible();
  const work = new WorkPage(page);
  await work.open();
  const row = work.rowByTitle(title);
  await expect(row).toBeVisible();
  await expect(row).toContainText("Limit lowered to $2.50 while it waited");
  // Only tasks that started under a lowered limit carry the line: the list has more rows than lines.
  expect(await work.rows.count()).toBeGreaterThan(await work.list.getByText(/Limit lowered/u).count());
  await shot(page, "16-work-list-limit-lowered");
});
