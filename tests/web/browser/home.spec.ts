import { expect, test } from "./fixtures.js";
import { HomePage, PROJECT } from "./pages/index.js";

test("Today loads for a signed-in person without an error", async ({ page }) => {
  const home = new HomePage(page);
  await home.open();
  await home.expectLoaded();
});

test("Today offers a way to the person's project", async ({ page }) => {
  const home = new HomePage(page);
  await home.open();
  await home.expectLoaded();
  await expect(page.getByRole("link", { name: PROJECT, exact: true })).toBeVisible();
});
