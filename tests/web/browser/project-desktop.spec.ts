import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";
import { NewSessionPage, PROJECT, ProjectPage, ROUTES, ShellPage, startsInNewTab } from "./pages/index.js";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

test("the desktop project and sidebar work under Cloud's content security policy", async ({ page }) => {
 const blockedStyles: string[] = [];
 await page.exposeFunction("recordProjectPolicyViolation", (directive: string) => { blockedStyles.push(directive); });
 await page.addInitScript(() => {
  const report = (window as unknown as { recordProjectPolicyViolation: (directive: string) => void }).recordProjectPolicyViolation;
  document.addEventListener("securitypolicyviolation", event => report(event.violatedDirective));
 });
 const project = new ProjectPage(page), shell = new ShellPage(page), composer = new NewSessionPage(page);
 await project.open(PROJECT);
 await expect(shell.accountMenu).toBeVisible();
 await shell.accountMenu.click();
 await expect(shell.accountSettings).toBeVisible();
 await page.keyboard.press("Escape");
 await shell.collapseSidebar.click();
 await expect(shell.workShortcut).toBeVisible();
 await shell.newSession.click();
 await expect(composer.heading).toBeVisible();
 await expect(composer.project).toHaveValue(PROJECT);
 await expect(composer.machine).toHaveValue("Remote machine");
 await composer.machine.click();
 await expect(composer.localMachine).toBeDisabled();
 await page.keyboard.press("ArrowDown");
 await page.keyboard.press("Enter");
 await expect(composer.machine).toHaveValue("Remote machine");
 await shell.expandSidebar.click();
 await expect(shell.accountMenu).toBeVisible();
 await page.evaluate(axeSource);
 for (const colorScheme of ["light", "dark"] as const) {
  await page.emulateMedia({ colorScheme });
  await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", colorScheme);
  const violations = await page.evaluate(async () => {
   const { axe } = window as unknown as { axe: { run(): Promise<{ violations: { id: string }[] }> } };
   return (await axe.run()).violations.map(violation => violation.id);
  });
  expect(violations).toEqual([]);
 }
 await page.setViewportSize({ width: 390, height: 800 });
 await expect(shell.newSession).toBeVisible();
 await expect(composer.machine).toHaveValue("Remote machine");
 expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
 expect(blockedStyles).toEqual([]);
});

test("the workspace compose icon starts a remote session on the selected project", async ({ page }) => {
 await page.goto(ROUTES.home);
 const composer = new NewSessionPage(page);
 await new ShellPage(page).newSession.click();
 await expect(composer.project).toHaveValue("");
 const title = "Check the selected project's logs";
 await composer.request.fill(title);
 await expect(composer.start).toBeDisabled();
 await composer.selectProject("api");
 await expect(composer.start).toBeEnabled();
 const request = page.waitForRequest(value => value.method() === "POST" && new URL(value.url()).pathname === "/v1/web/projects/api/code");
 await startsInNewTab(page, () => composer.start.click());
 expect((await request).postDataJSON()).toMatchObject({ input: { text: title } });
});
