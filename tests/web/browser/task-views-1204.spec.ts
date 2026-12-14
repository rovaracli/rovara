
import { expect, test } from "./fixtures.js";
import { PROJECT, ProjectPage } from "./pages/index.js";

// Batch 1204U's per-document sections lived on the older details page, which is deleted (owner 12-13); the start box checks below remain.

test("the start box stays where it is while the options and the estimate open (G1204-119)", async ({ page }, testInfo) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await new ProjectPage(page).open(PROJECT);
  const box = page.getByTestId("start-work-text");
  await expect(box).toBeVisible();
  const before = await box.boundingBox();
  await box.fill("Add a retry to the billing webhook and keep the refund flow as it is");
  await expect(page.getByTestId("start-path")).toBeVisible();
  await page.waitForTimeout(2500);
  const after = await box.boundingBox();
  await page.screenshot({ path: testInfo.outputPath("start-box-after-estimate.png") });
  expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1);
});
