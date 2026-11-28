import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";
import { PROJECT, ProjectPage, ShellPage } from "./pages/index.js";

const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

test("the desktop project and sidebar work under Cloud's content security policy", async ({ page }) => {
 const blockedStyles: string[] = [];
 await page.exposeFunction("recordProjectPolicyViolation", (directive: string) => { blockedStyles.push(directive); });
 await page.addInitScript(() => {
  const report = (window as unknown as { recordProjectPolicyViolation: (directive: string) => void }).recordProjectPolicyViolation;
  document.addEventListener("securitypolicyviolation", event => report(event.violatedDirective));
 });
 const project = new ProjectPage(page), shell = new ShellPage(page);
 await project.open(PROJECT);
 await expect(shell.accountMenu).toBeVisible();
 await shell.accountMenu.click();
 await expect(shell.accountSettings).toBeVisible();
 await page.keyboard.press("Escape");
 await project.newSession.click();
 await expect(project.sessionPicker).toBeVisible();
 await page.keyboard.press("Escape");
 await expect(project.newSession).toBeFocused();
 await shell.collapseSidebar.click();
 await expect(shell.workShortcut).toBeVisible();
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
 expect(blockedStyles).toEqual([]);
});
