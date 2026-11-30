import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PROJECT, ProjectPage, SetupChecklistPage } from "./pages/index.js";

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
  const opened = page.waitForEvent("popup");
  await project.start.click();
  const tab = await opened;
  await expect(tab.getByTestId("session-stream")).toBeVisible();
  for (const view of VIEWS) for (const theme of THEMES) {
    await tab.setViewportSize({ width: view.width, height: view.height });
    await tab.emulateMedia({ colorScheme: theme });
    for (const screen of ["stream", "details"] as const) {
      await tab.goto(screen === "stream" ? new URL(tab.url()).pathname : `${new URL(tab.url()).pathname}?view=details`);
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

const STAGES = ["understand", "plan", "plan_check", "build", "code_review", "security_review", "pull_request"];
// Admin pages say "Open this on a larger screen" below tablet width, so they are drawn at desktop width only.
async function everyView(page: Page, name: string, check: () => Promise<void>, views: readonly (typeof VIEWS)[number][] = VIEWS): Promise<void> {
  for (const view of views) for (const theme of THEMES) {
    await page.setViewportSize({ width: view.width, height: view.height });
    await page.emulateMedia({ colorScheme: theme });
    await check();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await shot(page, `${name}-${view.name}-${theme}`);
  }
}

test("AI and spending says once why a step cannot run, beside Change a model", async ({ page }) => {
  await page.route("**/v1/web/org/model-sources", (route) => route.request().method() === "GET"
    ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ revision: 3, canChange: true, order: ["openai_key"], sources: [{ source: "openai_key", available: true, connected: true, inOrder: true }] }) })
    : route.fallback());
  await page.route("**/v1/web/org/agent-ai", (route) => route.request().method() === "GET"
    ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ source: "openai_key", effectiveSource: "openai_key", sourceIsDefault: false, version: 1, canChange: true, anthropicKeyConnected: false, bedrockConnected: false, openaiKeyConnected: true, choices: [{ source: "rovara", available: true }, { source: "openai_key", available: true }] }) })
    : route.fallback());
  await page.route("**/v1/web/org/agent-models", (route) => route.request().method() === "GET"
    ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ revision: 3, canChange: true, offered: ["gpt-5", "gpt-5-mini"], steps: STAGES.map((stage) => ({ stage, setting: null, effective: null, refused: true })) }) })
    : route.fallback());
  await page.goto("/app/admin/ai-spending");
  const section = page.getByRole("region", { name: "Effective step models" });
  const note = page.getByText("Your AI sources can't run the current models. Pick models they can run.");
  await everyView(page, "3-ai-step-note", async () => {
    await note.scrollIntoViewIfNeeded();
    await expect(note).toBeVisible();
    await expect(section.getByRole("button", { name: "Change a model" })).toBeVisible();
  }, [VIEWS[0]]);
});

test("an untouched optional row does not hold the checklist back", async ({ page }) => {
  const checklist = new SetupChecklistPage(page);
  await checklist.open(PROJECT);
  await expect(checklist.row("invites")).toHaveAttribute("data-state", "optional");
  await everyView(page, "7-checklist", async () => {
    await expect(checklist.progress).toContainText("(3 of 4)");
    await checklist.checklist.scrollIntoViewIfNeeded();
  });
});
