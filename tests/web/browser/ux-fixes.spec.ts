import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ProjectPage } from "./pages/index.js";

// The first-time admin path, fixed after the beta walk of 2026-11-29: what a person sees on the real pages, in both themes and at desktop and phone width.
// Set UX_SHOTS to a folder to keep a screenshot of each view; without it the specs only assert.
const VIEWS = [{ name: "desktop", width: 1440, height: 900 }, { name: "phone", width: 400, height: 860 }] as const;
const THEMES = ["light", "dark"] as const;
async function shot(page: Page, name: string): Promise<void> {
  const dir = process.env["UX_SHOTS"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`), fullPage: false });
}

test("Task actions is a visible, named button on the task's stream and full page, so Close task can be found", async ({ page }) => {
  const project = new ProjectPage(page);
  await project.open(PROJECT);
  await project.text.fill(`Find the close button ${String(Date.now())}`);
  await project.start.click();
  // Start opens the task in this same tab.
  const tab = page;
  await tab.waitForURL(/\/s\/ses_/u);
  await expect(tab.getByTestId("session-stream")).toBeVisible();
  for (const view of VIEWS) for (const theme of THEMES) {
    await tab.setViewportSize({ width: view.width, height: view.height });
    await tab.emulateMedia({ colorScheme: theme });
    for (const screen of ["stream", "details"] as const) {
      await tab.goto(screen === "stream" ? new URL(tab.url()).pathname : `${new URL(tab.url()).pathname}?view=details&legacy=1`);
      const actions = tab.getByRole("button", { name: "Task actions" });
      await expect(actions).toBeVisible();
      // A drawn word, not an empty box: it has width, its text is shown (not font-size 0), and nothing hides it.
      const drawn = await actions.evaluate((element) => {
        const style = getComputedStyle(element);
        const box = element.getBoundingClientRect();
        return { width: box.width, fontSize: parseFloat(style.fontSize), opacity: Number(style.opacity), text: (element as HTMLElement).innerText };
      });
      expect(drawn.text.trim()).toBe("Task actions");
      expect(drawn.fontSize).toBeGreaterThan(8);
      expect(drawn.opacity).toBe(1);
      expect(drawn.width).toBeGreaterThan(60);
      expect(await tab.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await shot(tab, `1-task-actions-${screen}-${view.name}-${theme}`);
      await actions.click();
      await expect(tab.getByRole("menuitem", { name: "Close task" })).toBeVisible();
      await shot(tab, `1-task-actions-open-${screen}-${view.name}-${theme}`);
      await tab.keyboard.press("Escape");
    }
  }
});
