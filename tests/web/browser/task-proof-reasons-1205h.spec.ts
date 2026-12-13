// Batch 1205H in the browser, on the pretend Code: the Environment repo table stacks at phone width
// (G1205-239). (The task-page checks of this batch were driven on the older details page, which is deleted.) Screens go to $SHOTS_1205H (1280 and 390 wide) when it is set.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "./fixtures.js";
import { EnvironmentPage, savedRow, setEnvironment, setProjectSecrets } from "./pages/index.js";

const SIZES = [["1280", 1280, 900], ["390", 390, 844]] as const;
async function shot(page: Page, target: Locator, name: string): Promise<void> {
  const dir = process.env["SHOTS_1205H"];
  if (dir === undefined) return;
  mkdirSync(dir, { recursive: true });
  for (const [label, width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(250);
    await target.scrollIntoViewIfNeeded();
    await target.screenshot({ path: join(dir, `${name}-${label}.png`) });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}
/** Nothing in the box scrolls sideways at 390 wide, the table's own wrapper included. */
async function expectNoSidewaysScroll(page: Page, testId: string): Promise<void> {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  const wide = await page.evaluate((id) => {
    const found: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth + 1) found.push("page scrolls sideways");
    for (let el = document.querySelector(`[data-testid="${id}"]`); el !== null && el !== document.body; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== "visible") found.push(`${el.tagName.toLowerCase()} scrolls sideways (${String(el.scrollWidth)} > ${String(el.clientWidth)})`);
    return found;
  }, testId);
  expect(wide).toEqual([]);
  await page.setViewportSize({ width: 1280, height: 900 });
}

test.afterEach(async ({ page }) => { await setEnvironment(page); await setProjectSecrets(page); });

test("the Environment repo table stacks at 390 wide: Detail wraps and nothing scrolls sideways", async ({ page }) => {
  const detail = "Saved as revision 12 with 4 install lines and 3 checks, and it is waiting for a package token from GitHub Packages before it can run";
  await setEnvironment(page, { repos: [savedRow("web", 12, ["npm ci", "npm run build", "npm run lint", "npm run typecheck"]), { repo: "an-unusually-long-repository-name-for-phone-width", state: "not_set_up", words: detail }] });
  const env = new EnvironmentPage(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await env.open();
  const table = page.getByTestId("environment-table");
  await expect(table).toBeVisible();
  // Wide: still a table with its header.
  await expect(table.locator("thead")).toBeVisible();
  await shot(page, table, "repo-table");
  await expectNoSidewaysScroll(page, "environment-table");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(table.locator("thead")).toBeHidden();
  for (const row of await table.locator("tbody tr").all()) {
    const box = await row.boundingBox();
    expect(box!.width).toBeLessThanOrEqual(390);
  }
  await expect(page.getByTestId("environment-detail-web")).toBeVisible();
});
